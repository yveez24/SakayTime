
import React from 'react';

const TOKEN_KEY = 'sakaytime_token';

export default function CommuterPage({ user, onHome, onLogout }) {
    const [savedRoutes, setSavedRoutes] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState('');

    const loadSavedRoutes = React.useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const token = localStorage.getItem(TOKEN_KEY);
            const response = await fetch('/api/saved-routes', {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/json'
                }
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Unable to load saved routes.');
            }

            setSavedRoutes(Array.isArray(result.data) ? result.data : []);
        } catch (err) {
            setError(err.message || 'Unable to load saved routes.');
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadSavedRoutes();
    }, [loadSavedRoutes]);

    async function removeSavedRoute(routeId) {
        if (!window.confirm('Remove this saved route?')) return;

        try {
            const token = localStorage.getItem(TOKEN_KEY);
            const response = await fetch(`/api/saved-routes/${routeId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/json'
                }
            });

            const result = await response.json();

            if (!response.ok || result.success === false) {
                throw new Error(result.message || 'Unable to remove route.');
            }

            setSavedRoutes(previous =>
                previous.filter(route => route.route_id !== routeId)
            );
        } catch (err) {
            setError(err.message || 'Unable to remove route.');
        }
    }

    return (
        <main className="commuter-shell">
            <div className="commuter-heading">
                <span className="eyebrow">COMMUTER ACCOUNT</span>
                <h1>Welcome, {user?.full_name?.split(' ')[0] || 'Commuter'}.</h1>
                <p>Your SakayTime account is ready.</p>
            </div>

            <section className="profile-panel">
                <h2>My Profile</h2>
                <p><strong>Name:</strong> {user?.full_name}</p>
                <p><strong>Email:</strong> {user?.email}</p>
                <p><strong>Account type:</strong> Commuter</p>

                <button className="button button-outline" onClick={onHome}>
                    Back to home
                </button>
                <button className="button button-primary" onClick={onLogout}>
                    Log out
                </button>
            </section>

            <section className="profile-panel">
                <h2>My Saved Routes</h2>

                {loading && <p role="status">Loading saved routes...</p>}

                {error && (
                    <div role="alert">
                        <p>{error}</p>
                        <button onClick={loadSavedRoutes}>Retry</button>
                    </div>
                )}

                {!loading && !error && savedRoutes.length === 0 && (
                    <p>You have no saved routes yet. Explore Routes to save one.</p>
                )}

                {!loading && savedRoutes.map(route => (
                    <article key={route.saved_route_id}>
                        <h3>{route.route_name}</h3>
                        <p>
                            {route.origin_town} → {route.destination_town}
                        </p>
                        <p>
                            Transport: {route.transport_type || 'Not specified'}
                        </p>
                        <p>
                            Duration: {route.estimated_duration || 'Not specified'}
                        </p>
                        <button
                            className="button button-outline"
                            onClick={() => removeSavedRoute(route.route_id)}
                        >
                            Remove Saved Route
                        </button>
                    </article>
                ))}
            </section>

            <p className="commuter-note">
                Routes, terminals and fare information are available through
                the commuter navigation.
            </p>
        </main>
    );
}
