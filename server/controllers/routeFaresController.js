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
const getAdminFareConfigurations = (req, res, next) => {
    const query = `
        SELECT
            r.id AS route_id,
            r.route_name,
            r.origin_town_id,
            origin.town_name AS origin,
            r.destination_town_id,
            destination.town_name AS destination,
            ro.id AS route_option_id,
            ro.transport_type,
            ro.estimated_duration,
            rf.distance_km,
            rf.rate_per_km,
            rf.base_fare,
            rf.updated_at
        FROM routes r
        JOIN towns origin ON origin.id = r.origin_town_id
        JOIN towns destination ON destination.id = r.destination_town_id
        JOIN route_options ro ON ro.route_id = r.id
        LEFT JOIN route_fares rf ON rf.route_option_id = ro.id
        WHERE r.status = 'active'
          AND ro.status = 'active'
        ORDER BY r.route_name, ro.transport_type
    `;
    db.all(query, [], (error, rows) => {
        if (error) return next(error);
        const configurations = rows.map(row => {
            const configured =
                row.distance_km !== null &&
                row.rate_per_km !== null &&
                row.base_fare !== null;
            return {
                ...row,
                fare_configured: configured,
                estimated_fare: configured
                    ? Math.round((
                        Number(row.base_fare) +
                        Number(row.distance_km) * Number(row.rate_per_km)
                    ) * 100) / 100
                    : null
            };
        });
        return successResponse(
            res,
            'Admin fare configurations retrieved successfully.',
            configurations
        );
    });
};const saveRouteOptionFare = (req, res, next) => {
    const optionId = Number(req.params.id);
    const distanceKm = Number(req.body.distance_km);
    const ratePerKm = Number(req.body.rate_per_km);
    if (
        req.body.base_fare === undefined ||
        req.body.base_fare === null ||
        req.body.base_fare === ''
    ) {
        return errorResponse(res, 'Base fare is required.', 400);
    }
    const baseFare = Number(req.body.base_fare);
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
const calculateFareQuote = (req, res, next) => {
    const routeId = Number(req.params.id);
    const routeOptionId = Number(req.body?.route_option_id);
    const passengers = req.body?.passengers;
    const passengerTypes = {
        regular: { label: 'Regular', discount: 0 },
        senior_citizen: { label: 'Senior Citizen', discount: 20 },
        student: { label: 'Student', discount: 20 },
        pwd: { label: 'PWD', discount: 20 }
    };
    if (!Number.isInteger(routeId) || routeId <= 0) {
        return errorResponse(res, 'Invalid route ID.', 400);
    }
    if (!Number.isInteger(routeOptionId) || routeOptionId <= 0) {
        return errorResponse(res, 'A valid route_option_id is required.', 400);
    }
    if (
        !passengers ||
        typeof passengers !== 'object' ||
        Array.isArray(passengers)
    ) {
        return errorResponse(res, 'Passenger quantities are required.', 400);
    }
    const unknownTypes = Object.keys(passengers).filter(
        type => !Object.prototype.hasOwnProperty.call(passengerTypes, type)
    );
    if (unknownTypes.length > 0) {
        return errorResponse(res, 'Invalid passenger type supplied.', 400);
    }
    const quantities = {};
    for (const type of Object.keys(passengerTypes)) {
        const quantity = passengers[type] === undefined
            ? 0
            : passengers[type];
        if (!Number.isSafeInteger(quantity) || quantity < 0) {
            return errorResponse(
                res,
                `Quantity for ${type} must be a non-negative integer.`,
                400
            );
        }
        quantities[type] = quantity;
    }
    const totalPassengers = Object.values(quantities)
        .reduce((sum, quantity) => sum + quantity, 0);
    if (!Number.isSafeInteger(totalPassengers) || totalPassengers <= 0) {
        return errorResponse(res, 'At least one passenger is required.', 400);
    }
    db.get(
        `SELECT
            ro.id AS route_option_id,
            ro.route_id,
            ro.transport_type,
            rf.distance_km,
            rf.rate_per_km,
            rf.base_fare
         FROM route_options ro
         JOIN routes r ON r.id = ro.route_id
         JOIN route_fares rf ON rf.route_option_id = ro.id
         WHERE ro.id = ?
           AND ro.route_id = ?
           AND ro.status = 'active'
           AND r.status = 'active'`,
        [routeOptionId, routeId],
        (error, option) => {
            if (error) return next(error);
            if (!option) {
                return errorResponse(
                    res,
                    'Active route option or fare configuration not found.',
                    404
                );
            }
            const baseFareCents = Math.round(
                (
                    Number(option.base_fare) +
                    Number(option.distance_km) * Number(option.rate_per_km)
                ) * 100
            );
            if (!Number.isSafeInteger(baseFareCents) || baseFareCents < 0) {
                return errorResponse(res, 'Invalid configured fare.', 500);
            }
            let grandTotalCents = 0;
            let totalDiscountCents = 0;
            const breakdown = {};
            for (const [type, details] of Object.entries(passengerTypes)) {
                const quantity = quantities[type];
                const discountCents = Math.round(
                    baseFareCents * details.discount / 100
                );
                const passengerFareCents = baseFareCents - discountCents;
                const subtotalCents = passengerFareCents * quantity;
                totalDiscountCents += discountCents * quantity;
                grandTotalCents += subtotalCents;
                breakdown[type] = {
                    label: details.label,
                    quantity,
                    discount_percent: details.discount,
                    base_fare_per_passenger: baseFareCents / 100,
                    discount_per_passenger: discountCents / 100,
                    fare_per_passenger: passengerFareCents / 100,
                    subtotal: subtotalCents / 100
                };
            }
            return successResponse(
                res,
                'Fare quote calculated successfully.',
                {
                    route_id: routeId,
                    route_option_id: option.route_option_id,
                    transport_type: option.transport_type,
                    distance_km: Number(option.distance_km),
                    base_fare: baseFareCents / 100,
                    total_passengers: totalPassengers,
                    passenger_breakdown: breakdown,
                    total_discount: totalDiscountCents / 100,
                    grand_total: grandTotalCents / 100
                }
            );
        }
    );
};
module.exports = {
    getRouteFares,
    getAdminFareConfigurations,
    calculateFareQuote,
    saveRouteOptionFare,
    deleteRouteOptionFare
};
