const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.SAKAYTIME_DB_PATH || path.join(__dirname, '../../database/sakaytime.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Database connection failed:', err.message);
    } else {
        console.log('Connected to SakayTime database!');

        db.run('PRAGMA foreign_keys = ON');
    }
});



module.exports = db;
