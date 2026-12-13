import React, { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = "/api/transportation";

async function fetchTowns(signal) {
  const response = await fetch(`${API_URL}/towns`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    signal,
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message || `Unable to load towns (${response.status}).`
    );
  }

  return Array.isArray(result?.data) ? result.data : [];
}

export default function Town() {
  const [towns, setTowns] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTowns = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchTowns(signal);
      setTowns(data);
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError(err?.message || "Unable to load towns.");
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadTowns(controller.signal);

    return () => controller.abort();
  }, [loadTowns]);

  const filteredTowns = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return towns;
    }

    return towns.filter((town) =>
      `${town.town_name || ""} ${town.province || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [towns, search]);

  return (
    <div className="commuter-data-page">
      <header className="commuter-page-heading">
        <span>TRANSPORTATION DIRECTORY</span>
        <h1>Towns</h1>
        <p>
          Explore towns covered by the SakayTime transportation system in Aklan.
        </p>
      </header>

      <section className="commuter-data-panel" aria-label="Town directory">
        <div className="commuter-data-toolbar">
          <label className="commuter-data-field" htmlFor="townSearch">
            <span>Search town</span>
            <input
              id="townSearch"
              type="search"
              placeholder="Enter town or province..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        <div className="commuter-data-table-wrap">
          <table className="commuter-data-table">
            <thead>
              <tr>
                <th>Town</th>
                <th>Province</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td className="commuter-data-empty" colSpan="2">
                    Loading towns...
                  </td>
                </tr>
              )}

              {!loading && error && (
                <tr>
                  <td className="commuter-data-empty" colSpan="2">
                    <p>{error}</p>
                    <button type="button" onClick={() => loadTowns()}>
                      Retry
                    </button>
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                filteredTowns.map((town, index) => (
                  <tr
                    key={town.id ?? `${town.town_name || "town"}-${index}`}
                  >
                    <td>
                      <strong>{town.town_name || "Unnamed Town"}</strong>
                    </td>
                    <td>{town.province || "Not provided"}</td>
                  </tr>
                ))}

              {!loading && !error && filteredTowns.length === 0 && (
                <tr>
                  <td className="commuter-data-empty" colSpan="2">
                    No towns found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}