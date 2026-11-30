const db = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const validTypes = ['bus', 'van'];
const getRouteOptions = (req, res, next) => {
    const routeId = Number(req.params.id);
    if (!Number.isInteger(routeId) || routeId <= 0) {
        return errorResponse(res, 'Invalid route ID.', 400);
    }
    db.get(
        "SELECT id FROM routes WHERE id = ? AND status = 'active'",
        [routeId],
        (routeError, route) => {
            if (routeError) return next(routeError);
            if (!route) return errorResponse(res, 'Route not found.', 404);
            db.all(
                `SELECT id, route_id, transport_type, estimated_duration, status
                 FROM route_options
                 WHERE route_id = ? AND status = 'active'
                 ORDER BY transport_type`,
                [routeId],
                (error, options) => {
                    if (error) return next(error);
                    return successResponse(
                        res,
                        'Route options retrieved successfully.',
                        options
                    );
                }
            );
        }
    );
};
const createRouteOption = (req, res, next) => {
    const routeId = Number(req.params.id);
    const transportType = String(req.body.transport_type || '')
        .trim()
        .toLowerCase();
    const duration = req.body.estimated_duration;
    if (!Number.isInteger(routeId) || routeId <= 0) {
        return errorResponse(res, 'Invalid route ID.', 400);
    }
    if (!validTypes.includes(transportType)) {
        return errorResponse(res, 'Transport type must be bus or van.', 400);
    }
    if (duration != null && typeof duration !== 'string') {
        return errorResponse(res, 'Estimated duration must be a string.', 400);
    }
    db.get(
        "SELECT id FROM routes WHERE id = ? AND status = 'active'",
        [routeId],
        (routeError, route) => {
            if (routeError) return next(routeError);
            if (!route) return errorResponse(res, 'Active route not found.', 404);
            db.run(
                `INSERT INTO route_options (
                    route_id, transport_type, estimated_duration, status
                 ) VALUES (?, ?, ?, 'active')`,
                [
                    routeId,
                    transportType,
                    duration ? duration.trim() : null
                ],
                function (insertError) {
                    if (insertError) {
                        if (insertError.code === 'SQLITE_CONSTRAINT') {
                            return errorResponse(
                                res,
                                'This transport option already exists for the route.',
                                409
                            );
                        }
                        return next(insertError);
                    }
                    return successResponse(
                        res,
                        'Route option created successfully.',
                        {
                            id: this.lastID,
                            route_id: routeId,
                            transport_type: transportType,
                            estimated_duration: duration ? duration.trim() : null,
                            status: 'active'
                        },
                        201
                    );
                }
            );
        }
    );
};
const updateRouteOption = (req, res, next) => {
    const optionId = Number(req.params.id);
    const { estimated_duration, status } = req.body;
    if (!Number.isInteger(optionId) || optionId <= 0) {
        return errorResponse(res, 'Invalid route option ID.', 400);
    }
    if (estimated_duration === undefined && status === undefined) {
        return errorResponse(
            res,
            'Provide estimated_duration or status to update.',
            400
        );
    }
    if (
        estimated_duration !== undefined &&
        estimated_duration !== null &&
        typeof estimated_duration !== 'string'
    ) {
        return errorResponse(res, 'Estimated duration must be a string or null.', 400);
    }
    if (status !== undefined && !['active', 'inactive'].includes(status)) {
        return errorResponse(res, 'Status must be active or inactive.', 400);
    }
    db.get(
        'SELECT id, route_id, transport_type, estimated_duration, status FROM route_options WHERE id = ?',
        [optionId],
        (findError, option) => {
            if (findError) return next(findError);
            if (!option) return errorResponse(res, 'Route option not found.', 404);
            const saveUpdate = () => {
                const newDuration = estimated_duration === undefined
                    ? option.estimated_duration
                    : (estimated_duration ? estimated_duration.trim() : null);
                const newStatus = status === undefined ? option.status : status;
                db.run(
                    `UPDATE route_options
                     SET estimated_duration = ?, status = ?
                     WHERE id = ?`,
                    [newDuration, newStatus, optionId],
                    function (updateError) {
                        if (updateError) return next(updateError);
                        return successResponse(
                            res,
                            'Route option updated successfully.',
                            {
                                id: optionId,
                                route_id: option.route_id,
                                transport_type: option.transport_type,
                                estimated_duration: newDuration,
                                status: newStatus
                            }
                        );
                    }
                );
            };
            if (status === 'inactive' && option.status !== 'inactive') {
                return db.get(
                    `SELECT COUNT(*) AS total
                     FROM schedules s
                     JOIN vehicles v ON v.id = s.vehicle_id
                     WHERE s.route_id = ?
                       AND LOWER(TRIM(v.vehicle_type)) = ?
                       AND s.status != 'inactive'`,
                    [option.route_id, option.transport_type],
                    (scheduleError, result) => {
                        if (scheduleError) return next(scheduleError);
                        if (result.total > 0) {
                            return errorResponse(
                                res,
                                'Cannot deactivate this option while active schedules use it.',
                                409
                            );
                        }
                        saveUpdate();
                    }
                );
            }
            saveUpdate();
        }
    );
};
const deactivateRouteOption = (req, res, next) => {
    const optionId = Number(req.params.id);
    if (!Number.isInteger(optionId) || optionId <= 0) {
        return errorResponse(res, 'Invalid route option ID.', 400);
    }
    db.get(
        'SELECT id, route_id, transport_type, status FROM route_options WHERE id = ?',
        [optionId],
        (findError, option) => {
            if (findError) return next(findError);
            if (!option) return errorResponse(res, 'Route option not found.', 404);
            if (option.status === 'inactive') {
                return successResponse(
                    res,
                    'Route option is already inactive.',
                    { id: optionId, status: 'inactive' }
                );
            }
            db.get(
                `SELECT COUNT(*) AS total
                 FROM schedules s
                 JOIN vehicles v ON v.id = s.vehicle_id
                 WHERE s.route_id = ?
                   AND LOWER(TRIM(v.vehicle_type)) = ?
                   AND s.status != 'inactive'`,
                [option.route_id, option.transport_type],
                (scheduleError, result) => {
                    if (scheduleError) return next(scheduleError);
                    if (result.total > 0) {
                        return errorResponse(
                            res,
                            'Cannot deactivate this option while active schedules use it.',
                            409
                        );
                    }
                    db.run(
                        "UPDATE route_options SET status = 'inactive' WHERE id = ?",
                        [optionId],
                        function (updateError) {
                            if (updateError) return next(updateError);
                            return successResponse(
                                res,
                                'Route option deactivated successfully.',
                                { id: optionId, status: 'inactive' }
                            );
                        }
                    );
                }
            );
        }
    );
};
module.exports = {
    getRouteOptions,
    createRouteOption,
    updateRouteOption,
    deactivateRouteOption
};
