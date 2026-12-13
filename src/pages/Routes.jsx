
import React, { useEffect, useRef, useState } from "react";

const API_URL = "/api/transportation";
const TOKEN_KEY = "sakaytime_token";

async function fetchApiData(url, signal) {
    const response = await fetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal,
    });

    const result = await response.json().catch(() => null);

    if (!response.ok || result?.success === false) {
        throw new Error(result?.message || `Request failed (${response.status}).`);
    }

    if (!result || !Object.prototype.hasOwnProperty.call(result, "data")) {
        throw new Error("The server returned an unexpected response.");
    }

    return result.data;
}

function getTransportOptions(route) {
    if (Array.isArray(route?.options) && route.options.length > 0) {
        return route.options;
    }

    return route?.transport_type
        ? [{ transport_type: route.transport_type }]
        : [];
}

export default function Routes() {
    const [routes, setRoutes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [expandedRouteId, setExpandedRouteId] = useState(null);
    const [routeDetails, setRouteDetails] = useState({});
    const [detailsLoading, setDetailsLoading] = useState(null);
    const [detailsErrors, setDetailsErrors] = useState({});

    const [savedRouteIds, setSavedRouteIds] = useState(new Set());
    const [savedRoutesLoading, setSavedRoutesLoading] = useState(true);
    const [savingRouteId, setSavingRouteId] = useState(null);
    const [savedRoutesError, setSavedRoutesError] = useState("");

    const detailsControllerRef = useRef(null);

    async function loadRoutes(signal) {
        setLoading(true);
        setError("");

        try {
            const data = await fetchApiData(`${API_URL}/routes`, signal);

            if (!Array.isArray(data)) {
                throw new Error("Invalid route data received from the server.");
            }

            setRoutes(data);
        } catch (err) {
            if (err?.name !== "AbortError") {
                setError(err?.message || "Unable to load routes.");
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }

    async function loadSavedRoutes() {
        const token = localStorage.getItem(TOKEN_KEY);

        if (!token) {
            setSavedRouteIds(new Set());
            setSavedRoutesLoading(false);
            return;
        }

        setSavedRoutesLoading(true);
        setSavedRoutesError("");

        try {
            const response = await fetch("/api/saved-routes", {
                headers: {
                    Accept: "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

            const result = await response.json().catch(() => null);

            if (!response.ok || result?.success === false) {
                throw new Error(result?.message || "Unable to load saved routes.");
            }

            const saved = Array.isArray(result?.data) ? result.data : [];

            setSavedRouteIds(
                new Set(saved.map((item) => Number(item.route_id)))
            );
        } catch (err) {
            setSavedRoutesError(err?.message || "Unable to load saved routes.");
        } finally {
            setSavedRoutesLoading(false);
        }
    }

    useEffect(() => {
        const controller = new AbortController();

        loadRoutes(controller.signal);
        loadSavedRoutes();

        return () => {
            controller.abort();
            detailsControllerRef.current?.abort();
        };
    }, []);

    async function handleToggleSavedRoute(routeId) {
        const token = localStorage.getItem(TOKEN_KEY);

        if (!token) {
            setSavedRoutesError("Please sign in as a commuter to save routes.");
            return;
        }

        const isSaved = savedRouteIds.has(Number(routeId));

        setSavingRouteId(routeId);
        setSavedRoutesError("");

        try {
            const response = await fetch(
                `/api/saved-routes/${encodeURIComponent(routeId)}`,
                {
                    method: isSaved ? "DELETE" : "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const result = await response.json().catch(() => null);

            if (!response.ok || result?.success === false) {
                throw new Error(
                    result?.message ||
                    (isSaved ? "Unable to remove saved route." : "Unable to save route.")
                );
            }

            setSavedRouteIds((previous) => {
                const updated = new Set(previous);

                if (isSaved) {
                    updated.delete(Number(routeId));
                } else {
                    updated.add(Number(routeId));
                }

                return updated;
            });
        } catch (err) {
            setSavedRoutesError(err?.message || "Unable to update saved route.");
        } finally {
            setSavingRouteId(null);
        }
    }

    async function fetchRouteDetails(routeId) {
        if (!routeId) return;

        if (routeDetails[routeId]) return;

        detailsControllerRef.current?.abort();

        const controller = new AbortController();
        detailsControllerRef.current = controller;

        setDetailsLoading(routeId);
        setDetailsErrors((previous) => ({
            ...previous,
            [routeId]: "",
        }));

        try {
            const data = await fetchApiData(
                `${API_URL}/routes/${encodeURIComponent(routeId)}`,
                controller.signal
            );

            if (!data || typeof data !== "object") {
                throw new Error("Invalid route details received.");
            }

            setRouteDetails((previous) => ({
                ...previous,
                [routeId]: data,
            }));
        } catch (err) {
            if (err?.name !== "AbortError") {
                setDetailsErrors((previous) => ({
                    ...previous,
                    [routeId]: err?.message || "Unable to load route details.",
                }));
            }
        } finally {
            if (!controller.signal.aborted) {
                setDetailsLoading((current) =>
                    current === routeId ? null : current
                );
            }
        }
    }

    async function handleViewDetails(routeId) {
        if (expandedRouteId === routeId) {
            detailsControllerRef.current?.abort();
            setExpandedRouteId(null);
            setDetailsLoading(null);
            return;
        }

        setExpandedRouteId(routeId);
        await fetchRouteDetails(routeId);
    }

    async function handleRetryDetails(routeId) {
        setRouteDetails((previous) => {
            const updated = { ...previous };
            delete updated[routeId];
            return updated;
        });

        await fetchRouteDetails(routeId);
    }

    return (
        <div className="commuter-data-page">
            <header className="commuter-page-heading">
                <span>PLAN YOUR JOURNEY</span>
                <h1>Available Routes</h1>
                <p>View available bus and passenger van routes.</p>
            </header>

            <section
                className="commuter-data-panel"
                aria-label="Available routes"
            >
                {loading && (
                    <p role="status">Loading available routes...</p>
                )}

                {!loading && error && (
                    <div role="alert">
                        <p>{error}</p>
                        <button type="button" onClick={() => loadRoutes()}>
                            Retry
                        </button>
                    </div>
                )}

                {savedRoutesError && (
                    <p role="alert">{savedRoutesError}</p>
                )}

                {!loading && !error && routes.length === 0 && (
                    <p className="commuter-data-empty">
                        No routes are currently available.
                    </p>
                )}

                {!loading && !error && routes.length > 0 && (
                    <div>
                        <p>Total available routes: {routes.length}</p>

                        {savedRoutesLoading && (
                            <p role="status">Checking saved routes...</p>
                        )}

                        <ol>
                            {routes.map((route, index) => {
                                const routeId = route.id;
                                const options = getTransportOptions(route);
                                const details = routeDetails[routeId];
                                const isExpanded = expandedRouteId === routeId;
                                const isSaved = savedRouteIds.has(Number(routeId));
                                const isSaving = savingRouteId === routeId;

                                const transportTypes = options
                                    .map((option) => option.transport_type)
                                    .filter(Boolean)
                                    .join(", ");

                                return (
                                    <li key={routeId ?? index}>
                                        <p>
                                            <strong>
                                                {route.route_name || "Unnamed Route"}
                                            </strong>
                                        </p>

                                        <p>
                                            Origin: {route.origin || "Not specified"}
                                        </p>

                                        <p>
                                            Destination: {route.destination || "Not specified"}
                                        </p>

                                        <p>
                                            Transport: {transportTypes || "Not specified"}
                                        </p>

                                        <p>
                                            Estimated duration:{" "}
                                            {route.estimated_duration || "Not specified"}
                                        </p>

                                        {routeId && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleViewDetails(routeId)}
                                                    aria-expanded={isExpanded}
                                                >
                                                    {isExpanded ? "Hide Stops" : "View Stops"}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleSavedRoute(routeId)}
                                                    disabled={isSaving || savedRoutesLoading}
                                                >
                                                    {isSaving
                                                        ? "Updating..."
                                                        : isSaved
                                                            ? "Remove Saved Route"
                                                            : "Save Route"}
                                                </button>
                                            </>
                                        )}

                                        {isExpanded && (
                                            <div>
                                                {detailsLoading === routeId && (
                                                    <p role="status">
                                                        Loading route stops...
                                                    </p>
                                                )}

                                                {detailsErrors[routeId] && (
                                                    <div role="alert">
                                                        <p>{detailsErrors[routeId]}</p>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRetryDetails(routeId)}
                                                        >
                                                            Retry
                                                        </button>
                                                    </div>
                                                )}

                                                {details && detailsLoading !== routeId && (
                                                    <div>
                                                        <strong>Route Stops</strong>

                                                        {Array.isArray(details.stops) &&
                                                        details.stops.length > 0 ? (
                                                            <ol>
                                                                {details.stops.map((stop, stopIndex) => (
                                                                    <li key={stop.id ?? stopIndex}>
                                                                        {stop.terminal_name || "Unnamed Stop"}
                                                                        {stop.town_name
                                                                            ? ` - ${stop.town_name}`
                                                                            : ""}
                                                                    </li>
                                                                ))}
                                                            </ol>
                                                        ) : (
                                                            <p>
                                                                No stops have been recorded for this route.
                                                            </p>
                                                        )}

                                                        {details.description && (
                                                            <p>{details.description}</p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        <hr />
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                )}
            </section>
        </div>
    );
}
