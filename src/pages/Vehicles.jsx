import React, { useEffect, useState } from 'react';
export default function Vehicles({ onHome }) {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        async function loadVehicles() {
            try {
                const response = await fetch('/api/transportation/vehicles');
                const result = await response.json();
                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'Unable to load vehicles.');
                }
                if (active) setVehicles(Array.isArray(result.data) ? result.data : []);
            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        }
        loadVehicles();
        return () => { active = false; };
    }, []);
    return (
        <main className="content-page">
            <button className="button button-outline" onClick={onHome}>
                ← Home
            </button>
            <h1>Available Vehicles</h1>
            <p>View active buses and vans in the SakayTime transportation system.</p>
            {loading && <p>Loading vehicles...</p>}
            {error && <p role="alert">{error}</p>}
            {!loading && !error && vehicles.length === 0 && (
                <p>No active vehicles are currently available.</p>
            )}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '16px',
                marginTop: '20px'
            }}>
                {vehicles.map(vehicle => (
                    <article key={vehicle.id} style={{
                        padding: '20px',
                        border: '1px solid #dbe3ee',
                        borderRadius: '12px',
                        background: '#fff'
                    }}>
                        <h3>{vehicle.plate_number}</h3>
                        <p>{vehicle.vehicle_type.toUpperCase()}</p>
                        <p>Capacity: {vehicle.capacity ?? 'Not specified'} seats</p>
                        <p>{vehicle.description || 'No additional details'}</p>
                    </article>
                ))}
            </div>
        </main>
    );
}