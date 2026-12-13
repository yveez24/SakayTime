
import React from 'react';

export default function Announcements({ onHome }) {
    const [announcements, setAnnouncements] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState('');

    React.useEffect(() => {
        let active = true;

        async function loadAnnouncements() {
            try {
                const response = await fetch('/api/announcements');
                const result = await response.json();

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'Unable to load announcements.');
                }

                if (active) {
                    setAnnouncements(Array.isArray(result.data) ? result.data : []);
                }
            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        }

        loadAnnouncements();

        return () => {
            active = false;
        };
    }, []);

    return (
        <main className="page-container">
            <button type="button" onClick={onHome}>← Home</button>
            <h1>Announcements</h1>
            <p>Read the latest transportation updates.</p>

            {loading && <p>Loading announcements...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && !error && announcements.length === 0 && (
                <p>There are no published announcements right now.</p>
            )}

            {!loading && !error && announcements.length > 0 && (
                <div className="announcement-list">
                    {announcements.map((item) => (
                        <article key={item.id} className="announcement-card">
                            <h2>{item.title}</h2>
                            <p>{item.message}</p>
                            <small>
                                {item.created_at || item.date
                                    ? new Date(item.created_at || item.date).toLocaleDateString()
                                    : ''}
                            </small>
                        </article>
                    ))}
                </div>
            )}
        </main>
    );
}
