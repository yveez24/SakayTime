import React, { useEffect, useMemo, useRef, useState } from "react";

const API_URL = "/api/transportation";

const DISCOUNT_TYPES = [
  { key: "senior_citizen", label: "Senior Citizen" },
  { key: "student", label: "Student" },
  { key: "pwd", label: "PWD" },
];

const BREAKDOWN_LABELS = [
  { key: "regular", label: "Regular Passenger" },
  { key: "senior_citizen", label: "Senior Citizen" },
  { key: "student", label: "Student" },
  { key: "pwd", label: "PWD" },
];

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function normalizeQuantity(value) {
  if (value === "" || value === null || value === undefined) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function QuantityControl({ label, value, onChange, id }) {
  const quantity = normalizeQuantity(value);

  return (
    <div className="fare-quantity-control">
      <span className="fare-quantity-label">{label}</span>

      <div className="fare-quantity-actions">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(Math.max(0, (Number(quantity) || 0) - 1))}
          disabled={!Number.isFinite(quantity) || quantity <= 0}
        >
          −
        </button>

        <input
          id={id}
          type="number"
          min="0"
          step="1"
          value={value}
          onChange={(event) =>
            onChange(event.target.value === "" ? "" : Number(event.target.value))
          }
          aria-label={label}
        />

        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange((Number(quantity) || 0) + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function Fare() {
  const [routes, setRoutes] = useState([]);
  const [selectedOrigin, setSelectedOrigin] = useState("");
  const [selectedDestination, setSelectedDestination] = useState("");
  const [selectedRouteId, setSelectedRouteId] = useState("");

  const [fareOptions, setFareOptions] = useState([]);
  const [selectedOptionId, setSelectedOptionId] = useState("");

  const [regularQuantity, setRegularQuantity] = useState(1);
  const [discountType, setDiscountType] = useState("");
  const [discountQuantity, setDiscountQuantity] = useState(0);

  const [fareResult, setFareResult] = useState(null);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState("");

  const quoteControllerRef = useRef(null);

  const origins = useMemo(
    () => [...new Set(routes.map((route) => route.origin).filter(Boolean))],
    [routes]
  );

  const destinations = useMemo(
    () =>
      [
        ...new Set(
          routes
            .filter((route) => route.origin === selectedOrigin)
            .map((route) => route.destination)
            .filter(Boolean)
        ),
      ],
    [routes, selectedOrigin]
  );

  const selectedRoute = useMemo(
    () => routes.find((route) => String(route.id) === String(selectedRouteId)),
    [routes, selectedRouteId]
  );

  const selectedOption = useMemo(
    () =>
      fareOptions.find(
        (option) => String(option.route_option_id) === String(selectedOptionId)
      ),
    [fareOptions, selectedOptionId]
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadRoutes() {
      try {
        setLoadingRoutes(true);
        setError("");

        const response = await fetch(`${API_URL}/routes`, {
          signal: controller.signal,
        });

        const result = await parseJsonSafe(response);

        if (!response.ok || result?.success === false) {
          throw new Error(result?.message || "Unable to load routes.");
        }

        setRoutes(Array.isArray(result?.data) ? result.data : []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load routes.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRoutes(false);
        }
      }
    }

    loadRoutes();

    return () => {
      controller.abort();
      quoteControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    quoteControllerRef.current?.abort();

    if (!selectedRouteId) {
      setFareOptions([]);
      setSelectedOptionId("");
      setFareResult(null);
      setLoadingOptions(false);
      return;
    }

    const controller = new AbortController();

    async function loadFareOptions() {
      try {
        setLoadingOptions(true);
        setError("");
        setFareOptions([]);
        setSelectedOptionId("");
        setFareResult(null);

        const response = await fetch(
          `${API_URL}/routes/${encodeURIComponent(selectedRouteId)}/fares`,
          { signal: controller.signal }
        );

        const result = await parseJsonSafe(response);

        if (!response.ok || result?.success === false) {
          throw new Error(result?.message || "Unable to load fare options.");
        }

        const options = Array.isArray(result?.data) ? result.data : [];
        setFareOptions(options);

        if (!options.length) {
          setError("No active transport options are available for this route.");
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load fare options.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingOptions(false);
        }
      }
    }

    loadFareOptions();

    return () => controller.abort();
  }, [selectedRouteId]);

  function clearResult() {
    quoteControllerRef.current?.abort();
    setCalculating(false);
    setFareResult(null);
    setError("");
  }

  function handleOriginChange(value) {
    clearResult();
    setSelectedOrigin(value);
    setSelectedDestination("");
    setSelectedRouteId("");
  }

  function handleDestinationChange(value) {
    clearResult();
    setSelectedDestination(value);

    const matchingRoute = routes.find(
      (route) =>
        route.origin === selectedOrigin && route.destination === value
    );

    setSelectedRouteId(matchingRoute ? String(matchingRoute.id) : "");
  }

  function formatCurrency(value) {
    return Number(value || 0).toLocaleString("en-PH", {
      style: "currency",
      currency: "PHP",
    });
  }

  async function calculateFare() {
    if (!selectedRouteId || !selectedOptionId) {
      setError("Please select your origin, destination, and transport type.");
      return;
    }

    const regQty = normalizeQuantity(regularQuantity);
    const discQty = normalizeQuantity(discountQuantity);

    if (
      !Number.isSafeInteger(regQty) ||
      regQty < 0 ||
      !Number.isSafeInteger(discQty) ||
      discQty < 0
    ) {
      setError("Please enter valid whole-number passenger quantities.");
      return;
    }

    if (discQty > 0 && !discountType) {
      setError("Please select the discounted passenger type.");
      return;
    }

    if (regQty + discQty < 1) {
      setError("Please enter at least one passenger.");
      return;
    }

    const passengers = {
      regular: regQty,
      senior_citizen: 0,
      student: 0,
      pwd: 0,
    };

    if (discountType && discQty > 0) {
      passengers[discountType] = discQty;
    }

    quoteControllerRef.current?.abort();

    const controller = new AbortController();
    quoteControllerRef.current = controller;

    try {
      setCalculating(true);
      setError("");
      setFareResult(null);

      const response = await fetch(
        `${API_URL}/routes/${encodeURIComponent(selectedRouteId)}/fare-quote`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            route_option_id: Number(selectedOptionId),
            passengers,
          }),
          signal: controller.signal,
        }
      );

      const result = await parseJsonSafe(response);

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Unable to calculate fare.");
      }

      setFareResult(result?.data ?? null);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Fare calculation failed.");
      }
    } finally {
      if (!controller.signal.aborted) {
        setCalculating(false);
      }
    }
  }

  return (
    <main className="commuter-data-page fare-page">
      <header className="commuter-page-heading fare-page-heading">
        <span>SAKAYTIME</span>
        <h1>Fare Inquiry</h1>
        <p>Check your estimated fare before your trip.</p>
      </header>

      <section className="commuter-fare-card fare-main-card">
        <div className="fare-section-heading">
          <span className="fare-section-number">01</span>
          <div>
            <h2>Trip Details</h2>
            <p>Select your starting point and destination.</p>
          </div>
        </div>

        <div className="fare-location-grid">
          <label className="fare-field" htmlFor="fare-origin">
            <span>Origin</span>
            <select
              id="fare-origin"
              value={selectedOrigin}
              disabled={loadingRoutes}
              onChange={(event) => handleOriginChange(event.target.value)}
            >
              <option value="">
                {loadingRoutes ? "Loading locations..." : "Select origin"}
              </option>
              {origins.map((origin) => (
                <option key={origin} value={origin}>
                  {origin}
                </option>
              ))}
            </select>
          </label>

          <label className="fare-field" htmlFor="fare-destination">
            <span>Destination</span>
            <select
              id="fare-destination"
              value={selectedDestination}
              disabled={!selectedOrigin}
              onChange={(event) =>
                handleDestinationChange(event.target.value)
              }
            >
              <option value="">Select destination</option>
              {destinations.map((destination) => (
                <option key={destination} value={destination}>
                  {destination}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedRoute && (
          <p className="fare-route-name">{selectedRoute.route_name}</p>
        )}

        <label className="fare-field fare-transport-field" htmlFor="fare-transport">
          <span>Transport Type</span>
          <select
            id="fare-transport"
            value={selectedOptionId}
            disabled={!selectedRouteId || loadingOptions}
            onChange={(event) => {
              clearResult();
              setSelectedOptionId(event.target.value);
            }}
          >
            <option value="">
              {loadingOptions ? "Loading options..." : "Select Bus or Van"}
            </option>
            {fareOptions.map((option) => (
              <option
                key={option.route_option_id}
                value={option.route_option_id}
                disabled={!option.fare_configured}
              >
                {option.transport_type}
                {!option.fare_configured ? " (Fare unavailable)" : ""}
              </option>
            ))}
          </select>
        </label>

        {selectedOption?.fare_configured && (
          <div className="commuter-fare-trip-info fare-trip-info">
            <div>
              <span>Travel Distance</span>
              <strong>{selectedOption.distance_km} km</strong>
            </div>
            <div>
              <span>Estimated Travel Time</span>
              <strong>
                {selectedOption.estimated_duration || "Not available"}
              </strong>
            </div>
          </div>
        )}

        <div className="fare-divider" />

        <div className="fare-section-heading">
          <span className="fare-section-number">02</span>
          <div>
            <h2>Passenger Details</h2>
            <p>Enter the number of passengers for your trip.</p>
          </div>
        </div>

        <div className="fare-passenger-card">
          <div className="fare-passenger-description">
            <strong>Regular Passenger</strong>
            <span>Standard fare</span>
          </div>
          <QuantityControl
            id="regular-quantity"
            label="Regular passenger quantity"
            value={regularQuantity}
            onChange={(value) => {
              clearResult();
              setRegularQuantity(value);
            }}
          />
        </div>

        <div className="fare-passenger-card fare-discount-card">
          <div className="fare-passenger-description">
            <strong>Discounted Passenger</strong>
            <span>20% discount</span>
          </div>

          <label className="fare-field" htmlFor="discount-type">
            <span>Passenger Category</span>
            <select
              id="discount-type"
              value={discountType}
              onChange={(event) => {
                clearResult();
                setDiscountType(event.target.value);
                if (!event.target.value) setDiscountQuantity(0);
              }}
            >
              <option value="">Select passenger type</option>
              {DISCOUNT_TYPES.map((type) => (
                <option key={type.key} value={type.key}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>

          <QuantityControl
            id="discount-quantity"
            label="Discounted passenger quantity"
            value={discountQuantity}
            onChange={(value) => {
              clearResult();
              setDiscountQuantity(value);
            }}
          />
        </div>

        <button
          className="commuter-primary-button fare-calculate-button"
          type="button"
          onClick={calculateFare}
          disabled={
            calculating ||
            loadingRoutes ||
            loadingOptions ||
            !selectedOption?.fare_configured
          }
        >
          {calculating ? "Calculating Fare..." : "Calculate Fare"}
        </button>

        {error && (
          <p className="commuter-fare-result fare-error" role="alert">
            {error}
          </p>
        )}

        {fareResult && (
          <section className="commuter-fare-result fare-summary" aria-live="polite">
            <div className="fare-section-heading">
              <span className="fare-section-number">03</span>
              <div>
                <h2>Fare Summary</h2>
                <p>Your estimated trip cost.</p>
              </div>
            </div>

            <div className="fare-summary-trip">
              <span>{fareResult.transport_type}</span>
              <strong>
                {selectedRoute?.origin} → {selectedRoute?.destination}
              </strong>
              <span>{fareResult.distance_km} km</span>
            </div>

            <div className="fare-summary-passengers">
              <strong>Passenger Breakdown</strong>

              {BREAKDOWN_LABELS.map(({ key, label }) => {
                const item = fareResult.passenger_breakdown?.[key];

                if (!item || Number(item.quantity) === 0) return null;

                return (
                  <div className="fare-breakdown-row" key={key}>
                    <div>
                      <strong>{label}</strong>
                      <span>
                        {item.quantity} × {formatCurrency(item.fare_per_passenger)}
                      </span>
                    </div>
                    <strong>{formatCurrency(item.subtotal)}</strong>
                  </div>
                );
              })}
            </div>

            <div className="fare-summary-discount">
              <span>Total Discount</span>
              <strong>{formatCurrency(fareResult.total_discount)}</strong>
            </div>

            <div className="fare-grand-total">
              <span>Estimated Total Fare</span>
              <strong>{formatCurrency(fareResult.grand_total)}</strong>
            </div>
          </section>
        )}

        <p className="commuter-fare-note fare-disclaimer">
          Discounted passengers must select their applicable passenger type.
          Fares are based on configured route information.
        </p>
      </section>
    </main>
  );
}