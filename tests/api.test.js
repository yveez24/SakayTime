const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const PORT = 5002;
const BASE_URL = `http://127.0.0.1:${PORT}/api`;
const PASSWORD = 'TestPass123!';
function openDatabase(file) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(file, error => {
            if (error) reject(error);
            else resolve(db);
        });
    });
}
function execSql(db, sql) {
    return new Promise((resolve, reject) => {
        db.exec(sql, error => error ? reject(error) : resolve());
    });
}
async function request(endpoint, options = {}) {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...(options.token
                ? { Authorization: `Bearer ${options.token}` }
                : {}),
            ...options.headers
        },
        body: options.body ? JSON.stringify(options.body) : undefined
    });
    const text = await response.text();
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        data = text;
    }
    return { status: response.status, data };
}
test('SakayTime API integration suite', async t => {
    const tempDirectory = fs.mkdtempSync(
        path.join(os.tmpdir(), 'sakaytime-api-test-')
    );
    const databasePath = path.join(tempDirectory, 'test.db');
    let server;
    let serverOutput = '';
    try {
        // Create a completely isolated database.
        const db = await openDatabase(databasePath);
        try {
            await execSql(
                db,
                fs.readFileSync(
                    path.join(process.cwd(), 'database', 'schema.sql'),
                    'utf8'
                )
            );
            const passwordHash = bcrypt.hashSync(PASSWORD, 8);
            await execSql(
                db,
                `
                INSERT INTO users (full_name, email, password_hash, role)
                VALUES
                    ('Test Commuter', 'commuter@test.local', '${passwordHash}', 'commuter'),
                    ('Test Admin', 'admin@test.local', '${passwordHash}', 'admin');
                INSERT INTO towns (town_name, province)
                VALUES ('Test Origin', 'Iloilo'), ('Test Destination', 'Iloilo');
                INSERT INTO terminals (terminal_name, town_id, address)
                VALUES ('Test Origin Terminal', 1, 'Test Address');
                INSERT INTO routes (
                    route_name, origin_town_id, destination_town_id,
                    transport_type, estimated_duration, status
                )
                VALUES (
                    'Test Route', 1, 2, 'bus', '1 hour', 'active'
                );
                INSERT INTO vehicles (
                    vehicle_type, plate_number, capacity, status
                )
                VALUES ('bus', 'TEST-123', 40, 'active');
                INSERT INTO schedules (
                    route_id, vehicle_id, departure_time, arrival_time, status
                )
                VALUES (1, 1, '08:00', '09:00', 'scheduled');
                INSERT INTO schedule_days (schedule_id, day_of_week)
                VALUES (1, 'Monday');
                INSERT INTO announcements (
                    title, message, route_id, status, created_by
                )
                VALUES (
                    'Test Announcement',
                    'Test service notice',
                    1,
                    'published',
                    2
                );
                `
            );
        } finally {
            await new Promise(resolve => db.close(resolve));
        }
        // Apply the real project migration to the temporary database.
        execFileSync(
            process.execPath,
            [
                path.join(
                    process.cwd(),
                    'server',
                    'migrations',
                    '001_route_options_and_fares.js'
                ),
                databasePath
            ],
            { stdio: 'pipe' }
        );
        // Start a separate API process using only the temporary database.
        server = spawn(
            process.execPath,
            ['server/server.js'],
            {
                cwd: process.cwd(),
                env: {
                    ...process.env,
                    PORT: String(PORT),
                    SAKAYTIME_DB_PATH: databasePath,
                    JWT_SECRET: 'sakaytime-automated-test-secret'
                },
                stdio: ['ignore', 'pipe', 'pipe']
            }
        );
        server.stdout.on('data', chunk => {
            serverOutput += chunk.toString();
        });
        server.stderr.on('data', chunk => {
            serverOutput += chunk.toString();
        });
        // Wait for the isolated server and database to become available.
        let ready = false;
        for (let attempt = 0; attempt < 60; attempt++) {
            if (server.exitCode !== null) {
                throw new Error(
                    `Test server exited early.\n${serverOutput}`
                );
            }
            try {
                const health = await fetch(`${BASE_URL}/db-test`);
                if (health.ok) {
                    ready = true;
                    break;
                }
            } catch {
                // Server is still starting.
            }
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        assert.equal(
            ready,
            true,
            `Test server did not become ready.\n${serverOutput}`
        );
        const commuterLogin = await request('/auth/login', {
            method: 'POST',
            body: {
                email: 'commuter@test.local',
                password: PASSWORD
            }
        });
        const adminLogin = await request('/auth/login', {
            method: 'POST',
            body: {
                email: 'admin@test.local',
                password: PASSWORD
            }
        });
        assert.equal(commuterLogin.status, 200, 'Commuter login failed: ' + JSON.stringify(commuterLogin.data));
        assert.equal(adminLogin.status, 200, 'Admin login failed');
        const commuterToken = commuterLogin.data.data.token;
        const adminToken = adminLogin.data.data.token;
        await t.test('API and database health checks', async () => {
            const api = await request('/test');
            const database = await request('/db-test');
            assert.equal(api.status, 200);
            assert.equal(api.data.success, true);
            assert.equal(database.status, 200);
            assert.equal(database.data.success, true);
        });
        await t.test('Public transportation endpoints', async () => {
            for (const endpoint of [
                '/transportation/towns',
                '/transportation/terminals',
                '/transportation/routes',
                '/transportation/vehicles',
                '/transportation/schedules'
            ]) {
                const result = await request(endpoint);
                assert.equal(result.status, 200, `${endpoint} failed`);
                assert.equal(result.data.success, true);
            }
            const announcements = await request('/announcements');
            assert.equal(announcements.status, 200);
            assert.equal(announcements.data.success, true);
        });
        await t.test('Authentication and profile protection', async () => {
            const unauthorized = await request('/auth/me');
            assert.equal(unauthorized.status, 401);
            const invalidLogin = await request('/auth/login', {
                method: 'POST',
                body: {
                    email: 'commuter@test.local',
                    password: 'WrongPassword123'
                }
            });
            assert.equal(invalidLogin.status, 401);
            const profile = await request('/auth/me', {
                token: commuterToken
            });
            assert.equal(profile.status, 200);
            assert.equal(profile.data.data.user.role, 'commuter');
            const registration = await request('/auth/register', {
                method: 'POST',
                body: {
                    full_name: 'New Test Commuter',
                    email: 'new-commuter@test.local',
                    password: PASSWORD
                }
            });
            assert.equal(registration.status, 201);
            const duplicate = await request('/auth/register', {
                method: 'POST',
                body: {
                    full_name: 'Duplicate Commuter',
                    email: 'new-commuter@test.local',
                    password: PASSWORD
                }
            });
            assert.equal(duplicate.status, 409);
        });
        await t.test('Admin-only trip update management', async () => {
            const unauthorized = await request('/trip-updates');
            assert.equal(unauthorized.status, 401);
            const commuterDenied = await request('/trip-updates', {
                token: commuterToken
            });
            assert.equal(commuterDenied.status, 403);
            const oldStaffEndpoint = await request('/staff/assignments');
            assert.equal(oldStaffEndpoint.status, 404);
            const created = await request('/trip-updates', {
                method: 'POST',
                token: adminToken,
                body: {
                    schedule_id: 1,
                    status: 'delayed',
                    message: 'Test delay notice'
                }
            });
            assert.equal(created.status, 201, JSON.stringify(created.data));
            assert.equal(created.data.data.status, 'delayed');
            const listed = await request('/trip-updates', {
                token: adminToken
            });
            assert.equal(listed.status, 200);
            assert.equal(listed.data.data.length, 1);
            assert.equal(listed.data.data[0].created_by, 2);
            const invalidStatus = await request('/trip-updates', {
                method: 'POST',
                token: adminToken,
                body: { schedule_id: 1, status: 'unknown' }
            });
            assert.equal(invalidStatus.status, 400);
            const missingSchedule = await request('/trip-updates', {
                method: 'POST',
                token: adminToken,
                body: { schedule_id: 9999, status: 'on_time' }
            });
            assert.equal(missingSchedule.status, 404);
        });
        await t.test('Saved Routes commuter workflow', async () => {
            const unauthorized = await request('/saved-routes');
            assert.equal(unauthorized.status, 401);
            const initial = await request('/saved-routes', {
                token: commuterToken
            });
            assert.equal(initial.status, 200);
            const saved = await request('/saved-routes/1', {
                method: 'POST',
                token: commuterToken
            });
            assert.equal(saved.status, 201);
            const duplicate = await request('/saved-routes/1', {
                method: 'POST',
                token: commuterToken
            });
            assert.equal(duplicate.status, 409);
            const removed = await request('/saved-routes/1', {
                method: 'DELETE',
                token: commuterToken
            });
            assert.equal(removed.status, 200);
        });
        await t.test('Route fare configuration and fare quote', async () => {
            const optionFares = await request(
                '/transportation/routes/1/fares'
            );
            assert.equal(optionFares.status, 200);
            const saveFare = await request(
                '/transportation/route-options/1/fare',
                {
                    method: 'PUT',
                    token: adminToken,
                    body: {
                        distance_km: 10,
                        rate_per_km: 2,
                        base_fare: 36
                    }
                }
            );
            assert.equal(saveFare.status, 200);
            assert.equal(saveFare.data.data.estimated_fare, 56);
            const commuterDenied = await request(
                '/transportation/route-options/1/fare',
                {
                    method: 'PUT',
                    token: commuterToken,
                    body: {
                        distance_km: 10,
                        rate_per_km: 2,
                        base_fare: 36
                    }
                }
            );
            assert.equal(commuterDenied.status, 403);
            const quote = await request(
                '/transportation/routes/1/fare-quote',
                {
                    method: 'POST',
                    body: {
                        route_option_id: 1,
                        passengers: {
                            regular: 1,
                            senior_citizen: 1,
                            student: 1,
                            pwd: 1
                        }
                    }
                }
            );
            assert.equal(quote.status, 200);
            assert.equal(quote.data.success, true);
            assert.equal(quote.data.data.base_fare, 56);
            assert.equal(quote.data.data.total_passengers, 4);
            assert.equal(quote.data.data.grand_total, 190.4);
        });
        await t.test('Invalid route and fare input validation', async () => {
            const invalidRoute = await request(
                '/transportation/routes/invalid/fares'
            );
            assert.equal(invalidRoute.status, 400);
            const invalidFare = await request(
                '/transportation/route-options/1/fare',
                {
                    method: 'PUT',
                    token: adminToken,
                    body: {
                        distance_km: -1,
                        rate_per_km: 2,
                        base_fare: 36
                    }
                }
            );
            assert.equal(invalidFare.status, 400);
        });
    } finally {
        if (server && server.exitCode === null) {
            server.kill();
            await new Promise(resolve => {
                if (server.exitCode !== null) return resolve();
                server.once('exit', resolve);
                setTimeout(resolve, 3000);
            });
        }
        fs.rmSync(tempDirectory, { recursive: true, force: true });
    }
});


