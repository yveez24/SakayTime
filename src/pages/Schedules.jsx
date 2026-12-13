
import React from 'react';

export default function Schedules({ onHome }) {
    const [schedules, setSchedules] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState('');

    React.useEffect(() => {
        let active = true;

        async function loadSchedules() {
            try {
                const response = await fetch('/api/transportation/schedules');
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'Unable to load schedules.');
                }

                if (active) {
                    setSchedules(Array.isArray(result.data) ? result.data : []);
                }
            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        }

        loadSchedules();

        return () => {
            active = false;
        };
    }, []);

    return (
        <main className="page-container">
            <button type="button" onClick={onHome}>← Home</button>
            <h1>Transportation Schedules</h1>
            <p>Check available departure times and operating days.</p>

            {loading && <p>Loading schedules...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && !error && schedules.length === 0 && (
                <p>No schedules are currently available.</p>
            )}

            {!loading && !error && schedules.length > 0 && (
                <div className="schedule-list">
                    {schedules.map((schedule) => (
                        <article key={schedule.id} className="schedule-card">
                            <h2>{schedule.route_name || `Route ${schedule.route_id}`}</h2>
                            <p><strong>Vehicle:</strong> {schedule.vehicle_name || schedule.vehicle_id || '—'}</p>
                            <p><strong>Departure:</strong> {schedule.departure_time || '—'}</p>
                            <p><strong>Arrival:</strong> {schedule.arrival_time || '—'}</p>
                            <p>
                                <strong>Operating days:</strong>{' '}
                                {Array.isArray(schedule.operating_days)
                                    ? schedule.operating_days.join(', ')
                                    : schedule.operating_days || '—'}
                            </p>
                            <p><strong>Status:</strong> {schedule.status || 'Active'}</p>
                        </article>
                    ))}
                </div>
            )}
        </main>
    );
}
