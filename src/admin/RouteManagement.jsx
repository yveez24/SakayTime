import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';
import { adminApiRequest } from './adminApi';

const emptyForm = {
    route_name: '',
    origin_town_id: '',
    destination_town_id: '',
    transport_type: 'bus',
    estimated_duration: '',
    description: '',
    stops: []
};

export default function RouteManagement() {
    const [routes, setRoutes] = React.useState([]);
    const [towns, setTowns] = React.useState([]);
    const [terminals, setTerminals] = React.useState([]);
    const [search, setSearch] = React.useState('');
    const [form, setForm] = React.useState(emptyForm);
    const [editingId, setEditingId] = React.useState(null);
    const [showForm, setShowForm] = React.useState(false);
    const [optionRoute, setOptionRoute] = React.useState(null);
    const [optionType, setOptionType] = React.useState('bus');
    const [optionDuration, setOptionDuration] = React.useState('');
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState('');
    const { confirmDelete, setModal, notify } = useAdmin();

    const loadData = React.useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [routeResult, townResult, terminalResult] = await Promise.all([
                adminApiRequest('/transportation/routes'),
                adminApiRequest('/transportation/towns'),
                adminApiRequest('/transportation/terminals')
            ]);
            setRoutes(Array.isArray(routeResult.data) ? routeResult.data : []);
            setTowns(Array.isArray(townResult.data) ? townResult.data : []);
            setTerminals(Array.isArray(terminalResult.data) ? terminalResult.data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => { loadData(); }, [loadData]);

    const filtered = routes.filter((route) =>
        `${route.route_name || ''} ${route.origin_town_name || ''} ${route.destination_town_name || ''} ${route.transport_type || ''}`
            .toLowerCase().includes(search.toLowerCase())
    );

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setError('');
        setShowForm(true);
    };

    const openEdit = (route) => {
        const existingStops = route.stops || route.route_stops || [];
        setEditingId(route.id);
        setForm({
            route_name: route.route_name || '',
            origin_town_id: String(route.origin_town_id || ''),
            destination_town_id: String(route.destination_town_id || ''),
            transport_type: route.transport_type || 'bus',
            estimated_duration: route.estimated_duration || '',
            description: route.description || '',
            stops: existingStops
                .slice()
                .sort((a, b) => a.stop_order - b.stop_order)
                .map((stop) => String(stop.terminal_id || stop.id))
        });
        setError('');
        setShowForm(true);
    };

    const updateField = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const addStop = (event) => {
        const terminalId = event.target.value;
        if (!terminalId || form.stops.includes(terminalId)) return;
        setForm((current) => ({ ...current, stops: [...current.stops, terminalId] }));
        event.target.value = '';
    };

    const removeStop = (terminalId) => {
        setForm((current) => ({
            ...current,
            stops: current.stops.filter((id) => id !== terminalId)
        }));
    };

    const moveStop = (index, direction) => {
        setForm((current) => {
            const stops = [...current.stops];
            const target = index + direction;
            if (target < 0 || target >= stops.length) return current;
            [stops[index], stops[target]] = [stops[target], stops[index]];
            return { ...current, stops };
        });
    };

    const submitRoute = async (event) => {
        event.preventDefault();
        setError('');

        if (!form.route_name.trim() || !form.origin_town_id || !form.destination_town_id) {
            setError('Route name, origin town, and destination town are required.');
            return;
        }
        if (form.origin_town_id === form.destination_town_id) {
            setError('Origin and destination towns must be different.');
            return;
        }
        if (form.stops.length < 2) {
            setError('Add at least two terminal stops.');
            return;
        }

        const selectedStops = form.stops.map((id, index) => ({
            terminal_id: Number(id),
            stop_order: index + 1
        }));
        const firstTerminal = terminals.find((item) => String(item.id) === form.stops[0]);
        const lastTerminal = terminals.find((item) => String(item.id) === form.stops[form.stops.length - 1]);

        if (!firstTerminal || String(firstTerminal.town_id) !== form.origin_town_id) {
            setError('The first stop must belong to the selected origin town.');
            return;
        }
        if (!lastTerminal || String(lastTerminal.town_id) !== form.destination_town_id) {
            setError('The last stop must belong to the selected destination town.');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                route_name: form.route_name.trim(),
                origin_town_id: Number(form.origin_town_id),
                destination_town_id: Number(form.destination_town_id),
                transport_type: form.transport_type,
                estimated_duration: form.estimated_duration.trim() || null,
                description: form.description.trim() || null,
                stops: selectedStops
            };

            if (editingId) {
                await adminApiRequest(`/transportation/routes/${editingId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                notify('Route updated successfully.');
            } else {
                const result = await adminApiRequest('/transportation/routes', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                const newRouteId = result.data?.id || result.data?.route?.id;

                if (newRouteId) {
                    try {
                        await adminApiRequest(`/transportation/routes/${newRouteId}/options`, {
                            method: 'POST',
                            body: JSON.stringify({
                                transport_type: form.transport_type,
                                estimated_duration: form.estimated_duration.trim() || null
                            })
                        });
                        notify('Route and transport option created successfully.');
                    } catch (optionError) {
                        notify(`Route created, but its transport option needs to be added: ${optionError.message}`);
                    }
                } else {
                    notify('Route created. Add its transport option separately.');
                }
            }

            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
            await loadData();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteRoute = (route) => {
        confirmDelete(`Delete ${route.route_name}? Dependent records may prevent deletion.`, async () => {
            try {
                await adminApiRequest(`/transportation/routes/${route.id}`, {
                    method: 'DELETE'
                });
                setModal(null);
                await loadData();
                notify('Route deleted successfully.');
            } catch (err) {
                setModal(null);
                setError(err.message);
            }
        });
    };

    const addTransportOption = async (event) => {
        event.preventDefault();
        setError('');
        setSaving(true);
        try {
            await adminApiRequest(`/transportation/routes/${optionRoute.id}/options`, {
                method: 'POST',
                body: JSON.stringify({
                    transport_type: optionType,
                    estimated_duration: optionDuration.trim() || null
                })
            });
            setOptionRoute(null);
            setOptionDuration('');
            await loadData();
            notify(`${optionType.toUpperCase()} option added successfully.`);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const terminalName = (id) =>
        terminals.find((item) => String(item.id) === id)?.terminal_name || `Terminal ${id}`;

    return (
        <>
            <PageHeader title="Route Management" action="Add Route" onAction={openCreate} />
            <div className="admin-toolbar">
                <SearchBox value={search} onChange={setSearch} placeholder="Search routes..." />
            </div>

            {error && !showForm && <p className="admin-form-error">{error}</p>}

            {loading ? <p>Loading routes...</p> : (
                <div className="admin-panel admin-recent">
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Route</th><th>Origin</th><th>Destination</th>
                                    <th>Type</th><th>Duration</th><th>Status</th><th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((route) => (
                                    <tr key={route.id}>
                                        <td>{route.route_name}</td>
                                        <td>{route.origin_town_name || route.origin_town_id}</td>
                                        <td>{route.destination_town_name || route.destination_town_id}</td>
                                        <td>{route.transport_type || '—'}</td>
                                        <td>{route.estimated_duration || '—'}</td>
                                        <td><Status value={route.status || 'Active'} /></td>
                                        <td>
                                            <button className="admin-icon-btn" type="button" onClick={() => openEdit(route)}>Edit</button>
                                            <button className="admin-icon-btn" type="button" onClick={() => {
                                                setOptionRoute(route);
                                                setOptionType('bus');
                                                setOptionDuration(route.estimated_duration || '');
                                                setError('');
                                            }}>Add Option</button>
                                            <button className="admin-delete-btn" type="button" onClick={() => deleteRoute(route)}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                                {!filtered.length && <tr><td className="admin-empty" colSpan="7">No routes found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showForm && (
                <div className="admin-modal-backdrop">
                    <form className="admin-modal admin-form-modal" onSubmit={submitRoute}>
                        <h3>{editingId ? 'Edit Route' : 'Create Route'}</h3>

                        <label>Route Name
                            <input name="route_name" value={form.route_name} onChange={updateField} required />
                        </label>

                        <label>Origin Town
                            <select name="origin_town_id" value={form.origin_town_id} onChange={updateField} required>
                                <option value="">Select origin town</option>
                                {towns.map((town) => <option key={town.id} value={town.id}>{town.town_name}</option>)}
                            </select>
                        </label>

                        <label>Destination Town
                            <select name="destination_town_id" value={form.destination_town_id} onChange={updateField} required>
                                <option value="">Select destination town</option>
                                {towns.map((town) => <option key={town.id} value={town.id}>{town.town_name}</option>)}
                            </select>
                        </label>

                        <label>Initial Transport Type
                            <select name="transport_type" value={form.transport_type} onChange={updateField}>
                                <option value="bus">Bus</option>
                                <option value="van">Van</option>
                            </select>
                        </label>

                        <label>Estimated Duration
                            <input name="estimated_duration" value={form.estimated_duration} onChange={updateField} placeholder="e.g. 1 hour 30 minutes" />
                        </label>

                        <label>Description
                            <textarea name="description" value={form.description} onChange={updateField} rows="2" />
                        </label>

                        <label>Add Terminal Stop
                            <select defaultValue="" onChange={addStop}>
                                <option value="">Select a terminal to add</option>
                                {terminals.map((terminal) => (
                                    <option key={terminal.id} value={terminal.id}>
                                        {terminal.terminal_name} — {terminal.town_name || `Town ${terminal.town_id}`}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <div>
                            <strong>Ordered Stops</strong>
                            {form.stops.length === 0 && <p>No stops added yet.</p>}
                            {form.stops.map((id, index) => (
                                <div key={id} className="admin-route-stop-row">
                                    <span>{index + 1}. {terminalName(id)}</span>
                                    <button type="button" onClick={() => moveStop(index, -1)} disabled={index === 0}>Up</button>
                                    <button type="button" onClick={() => moveStop(index, 1)} disabled={index === form.stops.length - 1}>Down</button>
                                    <button type="button" onClick={() => removeStop(id)}>Remove</button>
                                </div>
                            ))}
                        </div>

                        {error && <p className="admin-form-error">{error}</p>}
                        <div className="admin-form-actions">
                            <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
                            <button className="primary" type="submit" disabled={saving}>
                                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Route'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {optionRoute && (
                <div className="admin-modal-backdrop">
                    <form className="admin-modal admin-form-modal" onSubmit={addTransportOption}>
                        <h3>Add Transport Option</h3>
                        <p>{optionRoute.route_name}</p>
                        <label>Transport Type
                            <select value={optionType} onChange={(event) => setOptionType(event.target.value)}>
                                <option value="bus">Bus</option>
                                <option value="van">Van</option>
                            </select>
                        </label>
                        <label>Estimated Duration
                            <input value={optionDuration} onChange={(event) => setOptionDuration(event.target.value)} placeholder="Optional" />
                        </label>
                        {error && <p className="admin-form-error">{error}</p>}
                        <div className="admin-form-actions">
                            <button type="button" onClick={() => setOptionRoute(null)}>Cancel</button>
                            <button className="primary" type="submit" disabled={saving}>
                                {saving ? 'Saving...' : 'Add Option'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
