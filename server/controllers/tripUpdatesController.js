const db = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const getTripUpdates = (req, res, next) => {
    db.all(`
        SELECT
            t.id,
            t.schedule_id,
            r.route_name,
            s.departure_time,
            t.status,
            t.message,
            t.created_by,
            u.full_name AS created_by_name,
            t.created_at
        FROM trip_updates t
        JOIN schedules s ON s.id = t.schedule_id
        JOIN routes r ON r.id = s.route_id
        JOIN users u ON u.id = t.created_by
        ORDER BY t.created_at DESC
    `, [], (err, rows) => {
        if (err) return next(err);
        return successResponse(res, 'Trip updates retrieved successfully.', rows);
    });
};
const createTripUpdate = (req, res, next) => {
    const scheduleId = Number(req.body.schedule_id);
    const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : null;
    if (!Number.isInteger(scheduleId) || scheduleId <= 0 || !status) {
        return errorResponse(res, 'A valid schedule_id and status are required.', 400);
    }
    const allowedStatuses = new Set(['on_time', 'delayed', 'cancelled']);
    if (!allowedStatuses.has(status)) {
        return errorResponse(res, 'Status must be on_time, delayed, or cancelled.', 400);
    }
    if (status.length > 50 || (message && message.length > 1000)) {
        return errorResponse(res, 'Status or message exceeds the allowed length.', 400);
    }
    db.get('SELECT id FROM schedules WHERE id = ?', [scheduleId], (err, schedule) => {
        if (err) return next(err);
        if (!schedule) return errorResponse(res, 'Schedule not found.', 404);
        db.run(`
            INSERT INTO trip_updates (schedule_id, status, message, created_by)
            VALUES (?, ?, ?, ?)
        `, [scheduleId, status, message || null, req.user.id], function (insertErr) {
            if (insertErr) return next(insertErr);
            return successResponse(res, 'Trip update created successfully.', {
                id: this.lastID,
                schedule_id: scheduleId,
                status,
                message: message || null,
                created_by: req.user.id
            }, 201);
        });
    });
};
module.exports = { getTripUpdates, createTripUpdate };
