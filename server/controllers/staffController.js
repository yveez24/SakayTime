const db = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
// Staff: view assigned routes
const getAssignedRoutes = (req, res, next) => {
    db.all(`
        SELECT r.id, r.route_name, r.transport_type, r.estimated_duration
        FROM staff_route_assignments a
        JOIN routes r ON r.id = a.route_id
        WHERE a.staff_id = ?
        ORDER BY r.route_name
    `, [req.user.id], (err, rows) => {
        if (err) return next(err);
        return successResponse(res, 'Assigned routes retrieved successfully.', rows);
    });
};
// Staff: view schedules for assigned routes
const getAssignedSchedules = (req, res, next) => {
    db.all(`
        SELECT
            s.id AS schedule_id,
            s.route_id,
            r.route_name,
            r.transport_type,
            s.vehicle_id,
            v.plate_number,
            s.departure_time,
            s.arrival_time,
            s.status,
            GROUP_CONCAT(sd.day_of_week, ', ') AS operating_days
        FROM staff_route_assignments a
        JOIN routes r ON r.id = a.route_id
        JOIN schedules s ON s.route_id = r.id
        LEFT JOIN vehicles v ON v.id = s.vehicle_id
        LEFT JOIN schedule_days sd ON sd.schedule_id = s.id
        WHERE a.staff_id = ?
        GROUP BY s.id
        ORDER BY s.departure_time
    `, [req.user.id], (err, rows) => {
        if (err) return next(err);
        return successResponse(res, 'Assigned schedules retrieved successfully.', rows);
    });
};
// Staff: submit an update only for an assigned route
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
    db.get(`
        SELECT s.id
        FROM schedules s
        JOIN staff_route_assignments a ON a.route_id = s.route_id
        WHERE s.id = ? AND a.staff_id = ?
    `, [scheduleId, req.user.id], (err, schedule) => {
        if (err) return next(err);
        if (!schedule) {
            return errorResponse(res, 'You are not assigned to this schedule.', 403);
        }
        db.run(`
            INSERT INTO trip_updates (schedule_id, status, message, created_by)
            VALUES (?, ?, ?, ?)
        `, [scheduleId, status, message || null, req.user.id], function (insertErr) {
            if (insertErr) return next(insertErr);
            return successResponse(res, 'Trip update submitted successfully.', {
                id: this.lastID,
                schedule_id: scheduleId,
                status,
                message: message || null
            }, 201);
        });
    });
};
// Admin: view all staff route assignments
const getAssignments = (req, res, next) => {
    db.all(`
        SELECT
            a.id AS assignment_id,
            a.staff_id,
            u.full_name AS staff_name,
            u.email AS staff_email,
            a.route_id,
            r.route_name,
            a.assigned_at
        FROM staff_route_assignments a
        JOIN users u ON u.id = a.staff_id
        JOIN routes r ON r.id = a.route_id
        ORDER BY a.assigned_at DESC
    `, [], (err, rows) => {
        if (err) return next(err);
        return successResponse(res, 'Staff assignments retrieved successfully.', rows);
    });
};
// Admin: assign an existing staff account to a route
const createAssignment = (req, res, next) => {
    const staffId = Number(req.body.staff_id);
    const routeId = Number(req.body.route_id);
    if (!Number.isInteger(staffId) || staffId <= 0 ||
        !Number.isInteger(routeId) || routeId <= 0) {
        return errorResponse(res, 'Valid staff_id and route_id are required.', 400);
    }
    db.get('SELECT id FROM users WHERE id = ? AND role = ?', [staffId, 'staff'], (err, staff) => {
        if (err) return next(err);
        if (!staff) return errorResponse(res, 'Staff account not found.', 404);
        db.get('SELECT id FROM routes WHERE id = ?', [routeId], (routeErr, route) => {
            if (routeErr) return next(routeErr);
            if (!route) return errorResponse(res, 'Route not found.', 404);
            db.run(`
                INSERT INTO staff_route_assignments (staff_id, route_id)
                VALUES (?, ?)
            `, [staffId, routeId], function (insertErr) {
                if (insertErr) {
                    if (insertErr.code === 'SQLITE_CONSTRAINT') {
                        return errorResponse(res, 'This staff member is already assigned to that route.', 409);
                    }
                    return next(insertErr);
                }
                return successResponse(res, 'Staff assigned to route successfully.', {
                    assignment_id: this.lastID,
                    staff_id: staffId,
                    route_id: routeId
                }, 201);
            });
        });
    });
};
// Admin: remove an assignment
const deleteAssignment = (req, res, next) => {
    const assignmentId = Number(req.params.id);
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
        return errorResponse(res, 'Invalid assignment ID.', 400);
    }
    db.run('DELETE FROM staff_route_assignments WHERE id = ?', [assignmentId], function (err) {
        if (err) return next(err);
        if (this.changes === 0) return errorResponse(res, 'Assignment not found.', 404);
        return successResponse(res, 'Staff assignment removed successfully.');
    });
};
// Admin: view all trip updates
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
            u.full_name AS staff_name,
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
module.exports = {
    getAssignedRoutes,
    getAssignedSchedules,
    createTripUpdate,
    getAssignments,
    createAssignment,
    deleteAssignment,
    getTripUpdates
};
