
import React from 'react';
import { adminApiRequest } from './adminApi';

export default function FareConfiguration() {
    const [configurations, setConfigurations] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [savingId, setSavingId] = React.useState(null);
    const [error, setError] = React.useState('');
    const [message, setMessage] = React.useState('');

    const loadConfigurations = React.useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const result = await adminApiRequest(
                '/transportation/admin/fare-configurations'
            );

            setConfigurations(
                Array.isArray(result.data) ? result.data : []
            );
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadConfigurations();
    }, [loadConfigurations]);

    const updateField = (optionId, field, value) => {
        setConfigurations(current =>
            current.map(item =>
                item.route_option_id === optionId
                    ? { ...item, [field]: value }
                    : item
            )
        );
    };

    const saveFare = async (item) => {
        const distance = Number(item.distance_km);
        const rate = Number(item.rate_per_km);
        const base = Number(item.base_fare);

        if (
            !Number.isFinite(distance) || distance <= 0 ||
            !Number.isFinite(rate) || rate <= 0 ||
            item.base_fare === '' ||
            !Number.isFinite(base) || base < 0
        ) {
            setError('Enter a valid distance, rate per kilometer, and base fare.');
            return;
        }

        setSavingId(item.route_option_id);
        setError('');
        setMessage('');

        try {
            await adminApiRequest(
                `/transportation/route-options/${item.route_option_id}/fare`,
                {
                    method: 'PUT',
                    body: JSON.stringify({
                        distance_km: distance,
                        rate_per_km: rate,
                        base_fare: base
                    })
                }
            );

            setMessage(`Fare saved for ${item.route_name}.`);
            await loadConfigurations();
        } catch (err) {
            setError(err.message);
        } finally {
            setSavingId(null);
        }
    };

    const formatFare = (value) =>
        `₱${Number(value).toFixed(2)}`;

    return (
        <section>
            <div className="admin-page-header">
                <div>
                    <h2>Fare Configuration</h2>
                    <p>Manage fare estimates for active transportation routes.</p>
                </div>
                <button type="button" onClick={loadConfigurations}>
                    Refresh
                </button>
            </div>

            {error && <p role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}

            {loading ? (
                <p>Loading fare configurations...</p>
            ) : configurations.length === 0 ? (
                <p>No active route options are available.</p>
            ) : (
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Route</th>
                                <th>Transport</th>
                                <th>Distance (km)</th>
                                <th>Rate/km (₱)</th>
                                <th>Base Fare (₱)</th>
                                <th>Estimated Fare</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {configurations.map(item => {
                                const distance = Number(item.distance_km);
                                const rate = Number(item.rate_per_km);
                                const base = Number(item.base_fare);

                                const validPreview =
                                    item.distance_km !== null &&
                                    item.distance_km !== '' &&
                                    item.rate_per_km !== null &&
                                    item.rate_per_km !== '' &&
                                    item.base_fare !== null &&
                                    item.base_fare !== '' &&
                                    Number.isFinite(distance) &&
                                    distance > 0 &&
                                    Number.isFinite(rate) &&
                                    rate > 0 &&
                                    Number.isFinite(base) &&
                                    base >= 0;

                                const preview = validPreview
                                    ? base + distance * rate
                                    : null;

                                return (
                                    <tr key={item.route_option_id}>
                                        <td>
                                            <strong>{item.route_name}</strong>
                                            <br />
                                            <small>
                                                {item.origin} – {item.destination}
                                            </small>
                                        </td>

                                        <td>
                                            {String(item.transport_type).toUpperCase()}
                                        </td>

                                        <td>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={item.distance_km ?? ''}
                                                onChange={e => updateField(
                                                    item.route_option_id,
                                                    'distance_km',
                                                    e.target.value
                                                )}
                                                aria-label="Distance in kilometers"
                                            />
                                        </td>

                                        <td>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={item.rate_per_km ?? ''}
                                                onChange={e => updateField(
                                                    item.route_option_id,
                                                    'rate_per_km',
                                                    e.target.value
                                                )}
                                                aria-label="Rate per kilometer"
                                            />
                                        </td>

                                        <td>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={item.base_fare ?? ''}
                                                onChange={e => updateField(
                                                    item.route_option_id,
                                                    'base_fare',
                                                    e.target.value
                                                )}
                                                aria-label="Base fare"
                                            />
                                        </td>

                                        <td>
                                            {preview === null
                                                ? '—'
                                                : formatFare(preview)}
                                        </td>

                                        <td>
                                            {item.fare_configured
                                                ? 'Configured'
                                                : 'Not configured'}
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="primary"
                                                disabled={savingId === item.route_option_id}
                                                onClick={() => saveFare(item)}
                                            >
                                                {savingId === item.route_option_id
                                                    ? 'Saving...'
                                                    : 'Save'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <p>
                <small>
                    Estimated fare = Base fare + (Distance × Rate per kilometer).
                    Enter verified fare values before saving.
                </small>
            </p>
        </section>
    );
}
