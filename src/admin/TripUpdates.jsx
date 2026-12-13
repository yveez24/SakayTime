
import React from 'react';
import { PageHeader, Status, useAdmin } from './AdminContext';
import { adminApiRequest } from './adminApi';

const emptyForm = {
    schedule_id: '',
    status: 'on_time',
    message: '',
};

const statusLabels = {
    on_time: 'On Time',
    delayed: 'Delayed',
    cancelled: 'Cancelled',
};

export default function TripUpdates() {
    const [updates, setUpdates] = React.useState([]);
    const [schedules, setSchedules] = React.useState([]);
    const [form, setForm] = React.useState(emptyForm);
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState('');
    const [showForm, setShowForm] = React.useState(false);
    const { notify } = useAdmin();

    const loadData = React.useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const [updatesResult, schedulesResult] = await Promise.all([
                adminApiRequest('/trip-updates'),
                adminApiRequest('/transportation/schedules'),
            ]);

            setUpdates(Array.isArray(updatesResult.data) ? updatesResult.data : []);
            setSchedules(Array.isArray(schedulesResult.data) ? schedulesResult.data : []);
        } catch (err) {
            setError(err.message || 'Unable to load trip updates.');
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadData();
    }, [loadData]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.schedule_id) {
            setError('Please select a schedule.');
            return;
        }

        setSaving(true);
        setError('');

        try {
            await adminApiRequest('/trip-updates', {
                method: 'POST',
                body: JSON.stringify({
                    schedule_id: Number(form.schedule_id),
                    status: form.status,
                    message: form.message.trim(),
                }),
            });

            setForm(emptyForm);
            setShowForm(false);
            await loadData();
            notify('Trip update created successfully.');
        } catch (err) {
            setError(err.message || 'Unable to create trip update.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <PageHeader
                title="Trip Updates"
                action="Create Trip Update"
                onAction={() => {
                    setError('');
                    setShowForm(true);
                }}
            />

            <section className="admin-panel">
                <div className="admin-toolbar">
                    <strong>Recent Trip Updates</strong>
                    <button type="button" onClick={loadData}>
                        Refresh
                    </button>
                </div>

                {loading && <p>Loading trip updates...</p>}

                {!loading && error && !showForm && (
                    <p className="admin-form-error" role="alert">{error}</p>
                )}

                {!loading && !error && updates.length === 0 && (
                    <p className="admin-empty">No trip updates recorded yet.</p>
                )}

                {!loading && updates.length > 0 && (
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Route</th>
                                    <th>Departure</th>
                                    <th>Status</th>
                                    <th>Message</th>
                                    <th>Updated By</th>
                                </tr>
                            </thead>
                            <tbody>
                                {updates.map((item) => (
                                    <tr key={item.id}>
                                        <td><strong>{item.route_name || 'Route'}</strong></td>
                                        <td>{item.departure_time || 'Not specified'}</td>
                                        <td>
                                            <Status value={statusLabels[item.status] || item.status} />
                                        </td>
                                        <td>{item.message || '—'}</td>
                                        <td>{item.created_by_name || 'Administrator'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {showForm && (
                <div className="admin-modal-backdrop">
                    <form className="admin-modal admin-form-modal" onSubmit={handleSubmit}>
                        <h3>Create Trip Update</h3>

                        <label>
                            Schedule
                            <select
                                value={form.schedule_id}
                                onChange={(event) => setForm({
                                    ...form,
                                    schedule_id: event.target.value,
                                })}
                                required
                            >
                                <option value="">Select a schedule</option>
                                {schedules.map((schedule) => (
                                    <option key={schedule.id} value={schedule.id}>
                                        {schedule.route_name || `Schedule #${schedule.id}`}
                                        {' — '}
                                        {schedule.departure_time || 'Departure time unavailable'}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {schedules.length === 0 && (
                            <p>No schedules are available. Add schedules before creating trip updates.</p>
                        )}

                        <label>
                            Trip Status
                            <select
                                value={form.status}
                                onChange={(event) => setForm({
                                    ...form,
                                    status: event.target.value,
                                })}
                            >
                                <option value="on_time">On Time</option>
                                <option value="delayed">Delayed</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                        </label>

                        <label>
                            Message (optional)
                            <textarea
                                value={form.message}
                                maxLength={1000}
                                rows={4}
                                placeholder="Enter details for commuters..."
                                onChange={(event) => setForm({
                                    ...form,
                                    message: event.target.value,
                                })}
                            />
                        </label>

                        {error && <p className="admin-form-error" role="alert">{error}</p>}

                        <div className="admin-form-actions">
                            <button type="button" onClick={() => {
                                setShowForm(false);
                                setError('');
                            }}>
                                Cancel
                            </button>
                            <button
                                className="primary"
                                type="submit"
                                disabled={saving || schedules.length === 0}
                            >
                                {saving ? 'Saving...' : 'Publish Update'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
