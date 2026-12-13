import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';
import { adminApiRequest } from './adminApi';

const emptyForm = { town_name: '', province: 'Aklan' };

export default function TownManagement() {
    const [towns, setTowns] = React.useState([]);
    const [search, setSearch] = React.useState('');
    const [form, setForm] = React.useState(emptyForm);
    const [editingId, setEditingId] = React.useState(null);
    const [showForm, setShowForm] = React.useState(false);
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState('');
    const { confirmDelete, setModal, notify } = useAdmin();

    const loadTowns = React.useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const result = await adminApiRequest('/transportation/towns');
            setTowns(Array.isArray(result.data) ? result.data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => { loadTowns(); }, [loadTowns]);

    const filtered = towns.filter((town) =>
        `${town.town_name} ${town.province}`.toLowerCase().includes(search.toLowerCase())
    );

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setError('');
        setShowForm(true);
    };

    const openEdit = (town) => {
        setEditingId(town.id);
        setForm({
            town_name: town.town_name || '',
            province: town.province || 'Aklan'
        });
        setError('');
        setShowForm(true);
    };

    const updateForm = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const submitTown = async (event) => {
        event.preventDefault();
        setError('');

        if (!form.town_name.trim() || !form.province.trim()) {
            setError('Town name and province are required.');
            return;
        }

        setSaving(true);
        try {
            await adminApiRequest(
                editingId
                    ? `/transportation/towns/${editingId}`
                    : '/transportation/towns',
                {
                    method: editingId ? 'PUT' : 'POST',
                    body: JSON.stringify({
                        town_name: form.town_name.trim(),
                        province: form.province.trim()
                    })
                }
            );

            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
            await loadTowns();
            notify(editingId ? 'Town updated successfully.' : 'Town added successfully.');
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteTown = (town) => {
        confirmDelete(`Delete ${town.town_name}? Dependent records may prevent deletion.`, async () => {
            try {
                await adminApiRequest(`/transportation/towns/${town.id}`, {
                    method: 'DELETE'
                });
                setModal(null);
                await loadTowns();
                notify('Town deleted successfully.');
            } catch (err) {
                setModal(null);
                setError(err.message);
            }
        });
    };

    return (
        <>
            <PageHeader title="Town Management" action="Add Town" onAction={openCreate} />
            <div className="admin-toolbar">
                <SearchBox value={search} onChange={setSearch} placeholder="Search town or province..." />
            </div>

            {error && !showForm && <p className="admin-form-error">{error}</p>}

            {loading ? <p>Loading towns...</p> : (
                <div className="admin-panel admin-recent">
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr><th>Town</th><th>Province</th><th>Status</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {filtered.map((town) => (
                                    <tr key={town.id}>
                                        <td>{town.town_name}</td>
                                        <td>{town.province}</td>
                                        <td><Status value={town.status || 'Active'} /></td>
                                        <td>
                                            <button className="admin-icon-btn" type="button" onClick={() => openEdit(town)}>Edit</button>
                                            <button className="admin-delete-btn" type="button" onClick={() => deleteTown(town)}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                                {!filtered.length && <tr><td className="admin-empty" colSpan="4">No towns found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showForm && (
                <div className="admin-modal-backdrop">
                    <form className="admin-modal admin-form-modal" onSubmit={submitTown}>
                        <h3>{editingId ? 'Edit Town' : 'Add Town'}</h3>
                        <label>
                            Town Name
                            <input name="town_name" value={form.town_name} onChange={updateForm} placeholder="Enter town or city name" required />
                        </label>
                        <label>
                            Province
                            <input name="province" value={form.province} onChange={updateForm} required />
                        </label>
                        {error && <p className="admin-form-error">{error}</p>}
                        <div className="admin-form-actions">
                            <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
                            <button className="primary" type="submit" disabled={saving}>
                                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Town'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
