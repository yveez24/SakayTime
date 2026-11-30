
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const suppliedPath = process.argv[2];

if (!suppliedPath) {
    console.error(
        'Usage: node 001_route_options_and_fares.js <database-path>'
    );
    process.exit(1);
}

const dbPath = path.resolve(suppliedPath);

if (!fs.existsSync(dbPath)) {
    console.error('Database file not found:', dbPath);
    process.exit(1);
}

const db = new sqlite3.Database(dbPath);

const run = (sql, params = []) =>
    new Promise((resolve, reject) => {
        db.run(sql, params, function (error) {
            if (error) return reject(error);

            resolve({
                changes: this.changes,
                lastID: this.lastID
            });
        });
    });

const get = (sql, params = []) =>
    new Promise((resolve, reject) => {
        db.get(sql, params, (error, row) => {
            if (error) return reject(error);
            resolve(row);
        });
    });

const all = sql =>
    new Promise((resolve, reject) => {
        db.all(sql, (error, rows) => {
            if (error) return reject(error);
            resolve(rows);
        });
    });

async function main() {
    let transactionStarted = false;

    try {
        await run('PRAGMA foreign_keys = ON');

        await run('BEGIN IMMEDIATE TRANSACTION');
        transactionStarted = true;

        await run(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);

        const previous = await get(
            'SELECT version FROM schema_migrations WHERE version = ?',
            ['001_route_options_and_fares']
        );

        if (previous) {
            throw new Error(
                'This migration has already been applied.'
            );
        }

        const invalidRoutes = await get(`
            SELECT COUNT(*) AS total
            FROM routes
            WHERE transport_type IS NULL
               OR LOWER(TRIM(transport_type)) NOT IN ('bus', 'van')
        `);

        if (invalidRoutes.total > 0) {
            throw new Error(
                `${invalidRoutes.total} routes have an invalid transport type.`
            );
        }

        await run(`
            CREATE TABLE IF NOT EXISTS route_options (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                route_id INTEGER NOT NULL,
                transport_type TEXT NOT NULL
                    CHECK (transport_type IN ('bus', 'van')),
                estimated_duration TEXT,
                status TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'inactive')),
                FOREIGN KEY (route_id) REFERENCES routes(id),
                UNIQUE (route_id, transport_type)
            )
        `);

        await run(`
            CREATE TABLE IF NOT EXISTS route_fares (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                route_option_id INTEGER NOT NULL UNIQUE,
                distance_km REAL NOT NULL
                    CHECK (distance_km > 0),
                rate_per_km REAL NOT NULL
                    CHECK (rate_per_km > 0),
                base_fare REAL NOT NULL DEFAULT 0
                    CHECK (base_fare >= 0),
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (route_option_id)
                    REFERENCES route_options(id)
            )
        `);

        await run(`
            INSERT INTO route_options (
                route_id,
                transport_type,
                estimated_duration,
                status
            )
            SELECT
                id,
                LOWER(TRIM(transport_type)),
                estimated_duration,
                CASE
                    WHEN status = 'active' THEN 'active'
                    ELSE 'inactive'
                END
            FROM routes
        `);

        const mismatches = await get(`
            SELECT COUNT(*) AS total
            FROM schedules s
            JOIN vehicles v ON v.id = s.vehicle_id
            LEFT JOIN route_options ro
                ON ro.route_id = s.route_id
               AND ro.transport_type = LOWER(TRIM(v.vehicle_type))
            WHERE ro.id IS NULL
        `);

        if (mismatches.total > 0) {
            throw new Error(
                `${mismatches.total} schedules have no matching route option and vehicle type.`
            );
        }

        const routeCount = await get(
            'SELECT COUNT(*) AS total FROM routes'
        );

        const optionCount = await get(
            'SELECT COUNT(*) AS total FROM route_options'
        );

        if (routeCount.total !== optionCount.total) {
            throw new Error(
                `Route/option count mismatch: ${routeCount.total} routes, ${optionCount.total} options.`
            );
        }

        await run(
            'INSERT INTO schema_migrations (version) VALUES (?)',
            ['001_route_options_and_fares']
        );

        const fareCount = await get(
            'SELECT COUNT(*) AS total FROM route_fares'
        );

        // Verify database integrity before committing.
        const integrity = await get('PRAGMA integrity_check');
        const foreignKeys = await all('PRAGMA foreign_key_check');

        if (
            integrity.integrity_check !== 'ok' ||
            foreignKeys.length > 0
        ) {
            throw new Error(
                'Pre-commit integrity verification failed.'
            );
        }

        await run('COMMIT');
        transactionStarted = false;

        console.log('\n===== MIGRATION RESULTS =====');
        console.log('Database:', dbPath);
        console.log('Existing routes:', routeCount.total);
        console.log('Created route options:', optionCount.total);
        console.log('Configured fares:', fareCount.total);
        console.log('Integrity:', integrity.integrity_check);
        console.log('Foreign key violations:', foreignKeys.length);

        console.log('\nSUCCESS: Migration test completed.');
    } catch (error) {
        if (transactionStarted) {
            await run('ROLLBACK').catch(() => {});
        }

        console.error('\nMIGRATION FAILED:', error.message);
        process.exitCode = 1;
    } finally {
        db.close();
    }
}

main();
