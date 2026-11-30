const db = require('../config/database');
const { successResponse, errorResponse } = require('../utils/response');
const getRouteFares = (req, res, next) => {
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
                `SELECT
                    ro.id AS route_option_id,
                    ro.route_id,
                    ro.transport_type,
                    ro.estimated_duration,
                    rf.distance_km,
                    rf.rate_per_km,
                    rf.base_fare,
                    rf.updated_at
                 FROM route_options ro
                 LEFT JOIN route_fares rf
                    ON rf.route_option_id = ro.id
                 WHERE ro.route_id = ?
                   AND ro.status = 'active'
                 ORDER BY ro.transport_type`,
                [routeId],
                (error, options) => {
                    if (error) return next(error);
                    const fares = options.map(option => {
                        const configured = option.distance_km !== null;
                        return {
                            ...option,
                            fare_configured: configured,
                            estimated_fare: configured
                                ? Math.round((
                                    Number(option.base_fare) +
                                    Number(option.distance_km) *
                                    Number(option.rate_per_km)
                                ) * 100) / 100
                                : null
                        };
                    });
                    return successResponse(
                        res,
                        'Route fares retrieved successfully.',
                        fares
                    );
                }
            );
        }
    );
};
const saveRouteOptionFare = (req, res, next) => {
    const optionId = Number(req.params.id);
    const distanceKm = Number(req.body.distance_km);
    const ratePerKm = Number(req.body.rate_per_km);
    const baseFare = req.body.base_fare === undefined
        ? 0
        : Number(req.body.base_fare);
    if (!Number.isInteger(optionId) || optionId <= 0) {
        return errorResponse(res, 'Invalid route option ID.', 400);
    }
    if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
        return errorResponse(res, 'Distance must be greater than zero.', 400);
    }
    if (!Number.isFinite(ratePerKm) || ratePerKm <= 0) {
        return errorResponse(res, 'Rate per kilometer must be greater than zero.', 400);
    }
    if (!Number.isFinite(baseFare) || baseFare < 0) {
        return errorResponse(res, 'Base fare cannot be negative.', 400);
    }
    db.get(
        'SELECT id FROM route_options WHERE id = ?',
        [optionId],
        (findError, option) => {
            if (findError) return next(findError);
            if (!option) {
                return errorResponse(res, 'Route option not found.', 404);
            }
            db.run(
                `INSERT INTO route_fares (
                    route_option_id, distance_km, rate_per_km, base_fare
                 ) VALUES (?, ?, ?, ?)
                 ON CONFLICT(route_option_id) DO UPDATE SET
                    distance_km = excluded.distance_km,
                    rate_per_km = excluded.rate_per_km,
                    base_fare = excluded.base_fare,
                    updated_at = CURRENT_TIMESTAMP`,
                [optionId, distanceKm, ratePerKm, baseFare],
                function (saveError) {
                    if (saveError) return next(saveError);
                    const estimatedFare = Math.round(
                        (baseFare + distanceKm * ratePerKm) * 100
                    ) / 100;
                    return successResponse(
                        res,
                        'Route fare saved successfully.',
                        {
                            route_option_id: optionId,
                            distance_km: distanceKm,
                            rate_per_km: ratePerKm,
                            base_fare: baseFare,
                            estimated_fare: estimatedFare
                        }
                    );
                }
            );
        }
    );
};
const deleteRouteOptionFare = (req, res, next) => {
    const optionId = Number(req.params.id);
    if (!Number.isInteger(optionId) || optionId <= 0) {
        return errorResponse(res, 'Invalid route option ID.', 400);
    }
    db.run(
        'DELETE FROM route_fares WHERE route_option_id = ?',
        [optionId],
        function (deleteError) {
            if (deleteError) return next(deleteError);
            if (this.changes === 0) {
                return errorResponse(res, 'No fare configuration found.', 404);
            }
            return successResponse(
                res,
                'Route fare configuration deleted successfully.',
                { route_option_id: optionId }
            );
        }
    );
};
module.exports = {
    getRouteFares,
    saveRouteOptionFare,
    deleteRouteOptionFare
};
