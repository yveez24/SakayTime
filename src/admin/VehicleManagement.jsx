import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';
import { adminApiRequest } from './adminApi';

const emptyForm = {
    vehicle_type: 'bus',
    plate_number: '',
    capacity: '',
    description: ''
};

export default function VehicleManagement() {
    const [vehicles, setVehicles] = React.useState([]);
    const [search, setSearch] = React.useState('');
    const [form, setForm] = React.useState(emptyForm);
    const [editingId, setEditingId] = React.useState(null);
    const [showForm, setShowForm] = React.useState(false);
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState('');
    const { confirmDelete, setModal, notify } = useAdmin();

    const loadVehicles = React.useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const result = await adminApiRequest('/transportation/vehicles');
            setVehicles(Array.isArray(result.data) ? result.data : []);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadVehicles();
    }, [loadVehicles]);

    const filtered = vehicles.filter((item) =>
        `${item.vehicle_type} ${item.plate_number} ${item.description || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setError('');
        setShowForm(true);
    };

    const openEdit = (item) => {
        setEditingId(item.id);
        setForm({
            vehicle_type: item.vehicle_type,
            plate_number: item.plate_number,
            capacity: item.capacity ?? '',
            description: item.description || ''
        });
        setError('');
        setShowForm(true);
    };

    const updateForm = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const submitVehicle = async (event) => {
        event.preventDefault();
        setError('');

        if (!form.plate_number.trim()) {
            setError('Plate number is required.');
            return;
        }

        if (form.capacity !== '' && (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) <= 0)) {
            setError('Capacity must be a positive whole number.');
            return;
        }

        const payload = {
            vehicle_type: form.vehicle_type,
            plate_number: form.plate_number.trim(),
            capacity: form.capacity === '' ? null : Number(form.capacity),
            description: form.description.trim() || null
        };

        setSaving(true);

        try {
            await adminApiRequest(
                editingId
                    ? `/transportation/vehicles/${editingId}`
                    : '/transportation/vehicles',
                {
                    method: editingId ? 'PUT' : 'POST',
                    body: JSON.stringify(payload)
                }
            );

            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
            await loadVehicles();
            notify(editingId ? 'Vehicle updated successfully.' : 'Vehicle added successfully.');
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSaving(false);
        }
    };

    const deactivateVehicle = (item) => {
        confirmDelete(
            `Deactivate vehicle ${item.plate_number}?`,
            async () => {
                try {
                    await adminApiRequest(`/transportation/vehicles/${item.id}`, {
                        method: 'DELETE'
                    });
                    setModal(null);
                    await loadVehicles();
                    notify('Vehicle deactivated successfully.');
                } catch (requestError) {
                    setModal(null);
                    setError(requestError.message);
                }
            }
        );
    };

    return (
        <>
            <PageHeader
                title="Vehicle Management"
                action="Add Vehicle"
                onAction={openCreate}
            />

            <div className="admin-toolbar">
                <SearchBox
                    value={search}
                    onChange={setSearch}
                    placeholder="Search vehicle type, plate number..."
                />
            </div>

            {error && !showForm && <p className="admin-form-error">{error}</p>}

            {loading ? (
                <p>Loading vehicles...</p>
            ) : filtered.length ? (
                <div className="admin-vehicle-grid">
                    {filtered.map((item) => (
                        <article className="admin-vehicle-card" key={item.id}>
                            <div className="admin-vehicle-icon">▰</div>
                            <div className="admin-vehicle-title">
                                <div>
                                    <h3>{item.plate_number}</h3>
                                    <p>{item.vehicle_type.toUpperCase()} · {item.capacity ?? 'Not specified'} seats</p>
                                </div>
                                <Status value={item.status} />
                            </div>
                            <div className="admin-vehicle-details">
                                <span>
                                    Description
                                    <b>{item.description || 'No description'}</b>
                                </span>
                                <span>
                                    Vehicle ID
                                    <b>#{item.id}</b>
                                </span>
                            </div>
                            <div className="admin-card-actions">
                                <button
                                    className="admin-icon-btn"
                                    type="button"
                                    onClick={() => openEdit(item)}
                                >
                                    Edit
                                </button>
                                <button
                                    className="admin-delete-btn"
                                    type="button"
                                    onClick={() => deactivateVehicle(item)}
                                >
                                    Deactivate
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="announcement-empty">
                    <h3>No vehicles found</h3>
                    <p>No active vehicle records match your search.</p>
                </div>
            )}

            {showForm && (
                <div className="admin-modal-backdrop">
                    <form
                        className="admin-modal admin-form-modal"
                        onSubmit={submitVehicle}
                    >
                        <h3>{editingId ? 'Edit Vehicle' : 'Add Vehicle'}</h3>

                        <label>
                            Vehicle Type
                            <select name="vehicle_type" value={form.vehicle_type} onChange={updateForm}>
                                <option value="bus">Bus</option>
                                <option value="van">Van</option>
                            </select>
                        </label>

                        <label>
                            Plate Number
                            <input
                                name="plate_number"
                                value={form.plate_number}
                                onChange={updateForm}
                                placeholder="Enter plate number"
                                required
                            />
                        </label>

                        <label>
                            Capacity
                            <input
                                name="capacity"
                                type="number"
                                min="1"
                                step="1"
                                value={form.capacity}
                                onChange={updateForm}
                                placeholder="Number of seats"
                            />
                        </label>

                        <label>
                            Description
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={updateForm}
                                placeholder="Optional vehicle details"
                            />
                        </label>

                        {error && <p className="admin-form-error">{error}</p>}

                        <div className="admin-form-actions">
                            <button type="button" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button className="primary" type="submit" disabled={saving}>
                                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Vehicle'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}