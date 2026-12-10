import React, { useEffect, useState } from "react";

const API_URL = "/api/transportation";

async function fetchApiData(endpoint, signal) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal,
    });

    const result = await response.json().catch(() => null);

    if (!response.ok || result?.success === false) {
        throw new Error(
            result?.message || `Unable to load terminals (${response.status}).`
        );
    }

    if (!result || !Object.prototype.hasOwnProperty.call(result, "data")) {
        throw new Error("The server returned an unexpected response.");
    }

    return result.data;
}

export default function Terminal() {
    const [terminals, setTerminals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadTerminals(signal) {
        setLoading(true);
        setError("");

        try {
            const data = await fetchApiData("/terminals", signal);

            if (!Array.isArray(data)) {
                throw new Error("Invalid terminal data received.");
            }

            setTerminals(data);
        } catch (err) {
            if (err?.name !== "AbortError") {
                setError(err?.message || "Unable to load terminals.");
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }

    useEffect(() => {
        const controller = new AbortController();
        loadTerminals(controller.signal);

        return () => controller.abort();
    }, []);

    return (
        <div className="commuter-data-page">
            <header className="commuter-page-heading">
                <span>TRANSPORTATION DIRECTORY</span>
                <h1>Available Terminals</h1>
                <p>
                    View transportation terminals and their locations across Aklan.
                </p>
            </header>

            <section
                className="commuter-data-panel"
                aria-label="Available terminals"
            >
                {loading && (
                    <p role="status">Loading terminals...</p>
                )}

                {!loading && error && (
                    <div role="alert">
                        <p>{error}</p>
                        <button type="button" onClick={() => loadTerminals()}>
                            Retry
                        </button>
                    </div>
                )}

                {!loading && !error && terminals.length === 0 && (
                    <p className="commuter-data-empty">
                        No terminals are currently available.
                    </p>
                )}

                {!loading && !error && terminals.length > 0 && (
                    <div>
                        <p>Total available terminals: {terminals.length}</p>

                        <ol>
                            {terminals.map((terminal, index) => (
                                <li key={terminal.id ?? index}>
                                    <p>
                                        <strong>
                                            {terminal.terminal_name || "Unnamed Terminal"}
                                        </strong>
                                    </p>

                                    <p>
                                        Town: {terminal.town_name || "Not provided"}
                                    </p>

                                    <p>
                                        Address: {terminal.address || "Not provided"}
                                    </p>

                                    <p>
                                        Contact Number: {terminal.contact_number || "Not provided"}
                                    </p>

                                    <hr />
                                </li>
                            ))}
                        </ol>
                    </div>
                )}
            </section>
        </div>
    );
}