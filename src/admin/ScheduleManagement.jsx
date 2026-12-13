import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';
import { adminApiRequest } from './adminApi';

const weekdays = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday',
    'Friday', 'Saturday', 'Sunday'
];

const emptyForm = {
    route_id: '',
    vehicle_id: '',
    departure_time: '',
    arrival_time: '',
    operating_days: []
};

export default function ScheduleManagement() {
    const [schedules, setSchedules] = React.useState([]);
    const [routes, setRoutes] = React.useState([]);
    const [vehicles, setVehicles] = React.useState([]);
    const [options, setOptions] = React.useState([]);
    const [search, setSearch] = React.useState('');
    const [form, setForm] = React.useState(emptyForm);
    const [editingId, setEditingId] = React.useState(null);
    const [showForm, setShowForm] = React.useState(false);
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState('');
    const { confirmDelete, setModal, notify } = useAdmin();

    const loadData = React.useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [scheduleResult, routeResult, vehicleResult] = await Promise.all([
                adminApiRequest('/transportation/schedules'),
                adminApiRequest('/transportation/routes'),
                adminApiRequest('/transportation/vehicles')
            ]);

            setSchedules(Array.isArray(scheduleResult.data) ? scheduleResult.data : []);
            setRoutes(Array.isArray(routeResult.data) ? routeResult.data : []);
            setVehicles(Array.isArray(vehicleResult.data) ? vehicleResult.data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => { loadData(); }, [loadData]);

    const loadRouteOptions = async (routeId) => {
        if (!routeId) {
            setOptions([]);
            return;
        }
        try {
            const result = await adminApiRequest(`/transportation/routes/${routeId}/options`);
            console.log('SakayTime route options:', result.data);
            setOptions(Array.isArray(result.data) ? result.data : []);
        } catch (err) {
            setOptions([]);
            setError(err.message);
        }
    };

    const updateField = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({
            ...current,
            [name]: value,
            ...(name === 'route_id' ? { vehicle_id: '' } : {})
        }));
        if (name === 'route_id') loadRouteOptions(value);
    };

    const toggleDay = (day) => {
        setForm((current) => ({
            ...current,
            operating_days: current.operating_days.includes(day)
                ? current.operating_days.filter((item) => item !== day)
                : [...current.operating_days, day]
        }));
    };

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setOptions([]);
        setError('');
        setShowForm(true);
    };

    const openEdit = async (schedule) => {
        setEditingId(schedule.id);
        setForm({
            route_id: String(schedule.route_id || ''),
            vehicle_id: String(schedule.vehicle_id || ''),
            departure_time: schedule.departure_time || '',
            arrival_time: schedule.arrival_time || '',
            operating_days: Array.isArray(schedule.operating_days)
                ? schedule.operating_days
                : typeof schedule.operating_days === 'string'
                    ? schedule.operating_days.split(',').map((day) => day.trim()).filter(Boolean)
                    : []
        });
        setError('');
        setShowForm(true);
        await loadRouteOptions(String(schedule.route_id || ''));
    };

    const selectedRoute = routes.find((route) => String(route.id) === form.route_id);
    const activeOptionTypes = options
        .filter((option) => option.status === 'active')
        .map((option) => option.transport_type);

    const compatibleVehicles = vehicles.filter((vehicle) =>
        vehicle.status === 'active' &&
        activeOptionTypes.includes(vehicle.vehicle_type)
    );

    const filtered = schedules.filter((schedule) =>
        `${schedule.route_name || ''} ${schedule.vehicle_name || ''} ${schedule.departure_time || ''} ${schedule.arrival_time || ''} ${schedule.operating_days || ''}`
            .toLowerCase().includes(search.toLowerCase())
    );

    const submitSchedule = async (event) => {
        event.preventDefault();
        setError('');

        if (!form.route_id || !form.vehicle_id || !form.departure_time) {
            setError('Route, vehicle, and departure time are required.');
            return;
        }
        if (form.operating_days.length === 0) {
            setError('Select at least one operating day.');
            return;
        }

        const chosenVehicle = vehicles.find((vehicle) => String(vehicle.id) === form.vehicle_id);
        if (!chosenVehicle || chosenVehicle.status !== 'active') {
            setError('Select an active vehicle.');
            return;
        }
        if (!activeOptionTypes.includes(chosenVehicle.vehicle_type)) {
            setError('The selected vehicle type does not have an active option for this route.');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                route_id: Number(form.route_id),
                vehicle_id: Number(form.vehicle_id),
                departure_time: form.departure_time,
                arrival_time: form.arrival_time || null,
                operating_days: form.operating_days
            };

            await adminApiRequest(
                editingId
                    ? `/transportation/schedules/${editingId}`
                    : '/transportation/schedules',
                {
                    method: editingId ? 'PUT' : 'POST',
                    body: JSON.stringify(payload)
                }
            );

            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
            await loadData();
            notify(editingId ? 'Schedule updated successfully.' : 'Schedule created successfully.');
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteSchedule = (schedule) => {
        confirmDelete(`Delete this schedule?`, async () => {
            try {
                await adminApiRequest(`/transportation/schedules/${schedule.id}`, {
                    method: 'DELETE'
                });
                setModal(null);
                await loadData();
                notify('Schedule deleted successfully.');
            } catch (err) {
                setModal(null);
                setError(err.message);
            }
        });
    };

    return (
        <>
            <PageHeader title="Schedule Management" action="Add Schedule" onAction={openCreate} />
            <div className="admin-toolbar">
                <SearchBox value={search} onChange={setSearch} placeholder="Search schedules..." />
            </div>

            {error && !showForm && <p className="admin-form-error">{error}</p>}

            {loading ? <p>Loading schedules...</p> : (
                <div className="admin-panel admin-recent">
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Route</th><th>Vehicle</th><th>Departure</th>
                                    <th>Arrival</th><th>Operating Days</th><th>Status</th><th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((schedule) => (
                                    <tr key={schedule.id}>
                                        <td>{schedule.route_name || schedule.route_id}</td>
                                        <td>{schedule.vehicle_name || schedule.vehicle_id}</td>
                                        <td>{schedule.departure_time}</td>
                                        <td>{schedule.arrival_time || '—'}</td>
                                        <td>{Array.isArray(schedule.operating_days)
                                            ? schedule.operating_days.join(', ')
                                            : schedule.operating_days}</td>
                                        <td><Status value={schedule.status || 'Active'} /></td>
                                        <td>
                                            <button className="admin-icon-btn" type="button" onClick={() => openEdit(schedule)}>Edit</button>
                                            <button className="admin-delete-btn" type="button" onClick={() => deleteSchedule(schedule)}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                                {!filtered.length && <tr><td className="admin-empty" colSpan="7">No schedules found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showForm && (
                <div className="admin-modal-backdrop">
                    <form className="admin-modal admin-form-modal" onSubmit={submitSchedule}>
                        <h3>{editingId ? 'Edit Schedule' : 'Create Schedule'}</h3>

                        <label>Route
                            <select name="route_id" value={form.route_id} onChange={updateField} required>
                                <option value="">Select route</option>
                                {routes.filter((route) => route.status === 'active').map((route) => {
                                    const routeOptions = route.options || [];
                                    const transportTypes = routeOptions
                                        .filter((option) => option.status === 'active')
                                        .map((option) => option.transport_type);

                                    const transportLabel = transportTypes.length
                                        ? transportTypes.map((type) =>
                                            type.charAt(0).toUpperCase() + type.slice(1)
                                        ).join(' / ')
                                        : 'No active transport';

                                    return (
                                        <option key={route.id} value={route.id}>
                                            {route.route_name} — {transportLabel} (Route ID: {route.id})
                                        </option>
                                    );
                                })}
                            </select>
                        </label>

                        <label>Vehicle
                            <select name="vehicle_id" value={form.vehicle_id} onChange={updateField} required>
                                <option value="">Select compatible active vehicle</option>
                                {compatibleVehicles.map((vehicle) => (
                                    <option key={vehicle.id} value={vehicle.id}>
                                        {vehicle.vehicle_name || vehicle.name || vehicle.plate_number || `Vehicle ${vehicle.id}`}
                                        {' '}({vehicle.vehicle_type})
                                    </option>
                                ))}
                            </select>
                        </label>

                        {selectedRoute && compatibleVehicles.length === 0 && (
                            <p className="admin-form-error">
                                No compatible active vehicle is available. Check active route options and vehicle records.
                            </p>
                        )}

                        <label>Departure Time
                            <input type="time" name="departure_time" value={form.departure_time} onChange={updateField} required />
                        </label>

                        <label>Arrival Time
                            <input type="time" name="arrival_time" value={form.arrival_time} onChange={updateField} />
                        </label>

                        <div>
                            <strong>Operating Days</strong>
                            <div className="admin-form-row schedule-days-row">
                                {weekdays.map((day) => (
                                    <label key={day}>
                                        <input
                                            type="checkbox"
                                            checked={form.operating_days.includes(day)}
                                            onChange={() => toggleDay(day)}
                                        />
                                        {day.slice(0, 3)}
                                    </label>
                                ))}
                            </div>
                        </div>

                        {error && <p className="admin-form-error">{error}</p>}
                        <div className="admin-form-actions">
                            <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
                            <button className="primary" type="submit" disabled={saving || compatibleVehicles.length === 0}>
                                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Schedule'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
