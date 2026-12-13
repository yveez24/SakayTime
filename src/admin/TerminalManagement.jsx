import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';
import { adminApiRequest } from './adminApi';

const emptyForm = {
    terminal_name: '',
    town_id: '',
    address: '',
    contact_number: ''
};

export default function TerminalManagement() {
    const [terminals, setTerminals] = React.useState([]);
    const [towns, setTowns] = React.useState([]);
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
            const [terminalResult, townResult] = await Promise.all([
                adminApiRequest('/transportation/terminals'),
                adminApiRequest('/transportation/towns')
            ]);
            setTerminals(Array.isArray(terminalResult.data) ? terminalResult.data : []);
            setTowns(Array.isArray(townResult.data) ? townResult.data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => { loadData(); }, [loadData]);

    const filtered = terminals.filter((item) =>
        `${item.terminal_name} ${item.address || ''} ${item.contact_number || ''} ${item.town_name || ''}`
            .toLowerCase().includes(search.toLowerCase())
    );

    const openCreate = () => {
        setEditingId(null);
        setForm({ ...emptyForm, town_id: towns[0] ? String(towns[0].id) : '' });
        setError('');
        setShowForm(true);
    };

    const openEdit = (item) => {
        setEditingId(item.id);
        setForm({
            terminal_name: item.terminal_name || '',
            town_id: String(item.town_id || ''),
            address: item.address || '',
            contact_number: item.contact_number || ''
        });
        setError('');
        setShowForm(true);
    };

    const updateForm = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const submitTerminal = async (event) => {
        event.preventDefault();
        setError('');

        if (!form.terminal_name.trim() || !form.town_id) {
            setError('Terminal name and town are required.');
            return;
        }

        setSaving(true);
        try {
            await adminApiRequest(
                editingId
                    ? `/transportation/terminals/${editingId}`
                    : '/transportation/terminals',
                {
                    method: editingId ? 'PUT' : 'POST',
                    body: JSON.stringify({
                        terminal_name: form.terminal_name.trim(),
                        town_id: Number(form.town_id),
                        address: form.address.trim() || null,
                        contact_number: form.contact_number.trim() || null
                    })
                }
            );

            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
            await loadData();
            notify(editingId ? 'Terminal updated successfully.' : 'Terminal added successfully.');
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteTerminal = (item) => {
        confirmDelete(`Delete ${item.terminal_name}?`, async () => {
            try {
                await adminApiRequest(`/transportation/terminals/${item.id}`, {
                    method: 'DELETE'
                });
                setModal(null);
                await loadData();
                notify('Terminal deleted successfully.');
            } catch (err) {
                setModal(null);
                setError(err.message);
            }
        });
    };

    return (
        <>
            <PageHeader title="Terminal Management" action="Add Terminal" onAction={openCreate} />
            <div className="admin-toolbar">
                <SearchBox value={search} onChange={setSearch} placeholder="Search terminal, town, address..." />
            </div>

            {error && !showForm && <p className="admin-form-error">{error}</p>}

            {loading ? <p>Loading terminals...</p> : (
                <div className="admin-panel admin-recent">
                    <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr><th>Terminal</th><th>Town</th><th>Address</th><th>Contact</th><th>Status</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                {filtered.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.terminal_name}</td>
                                        <td>{item.town_name || item.town_id}</td>
                                        <td>{item.address || '—'}</td>
                                        <td>{item.contact_number || '—'}</td>
                                        <td><Status value={item.status || 'Active'} /></td>
                                        <td>
                                            <button className="admin-icon-btn" type="button" onClick={() => openEdit(item)}>Edit</button>
                                            <button className="admin-delete-btn" type="button" onClick={() => deleteTerminal(item)}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                                {!filtered.length && <tr><td className="admin-empty" colSpan="6">No terminals found.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showForm && (
                <div className="admin-modal-backdrop">
                    <form className="admin-modal admin-form-modal" onSubmit={submitTerminal}>
                        <h3>{editingId ? 'Edit Terminal' : 'Add Terminal'}</h3>
                        <label>
                            Terminal Name
                            <input name="terminal_name" value={form.terminal_name} onChange={updateForm} required />
                        </label>
                        <label>
                            Town
                            <select name="town_id" value={form.town_id} onChange={updateForm} required>
                                <option value="">Select town</option>
                                {towns.map((town) => <option key={town.id} value={town.id}>{town.town_name}, {town.province}</option>)}
                            </select>
                        </label>
                        <label>
                            Address
                            <input name="address" value={form.address} onChange={updateForm} />
                        </label>
                        <label>
                            Contact Number
                            <input name="contact_number" value={form.contact_number} onChange={updateForm} />
                        </label>
                        {error && <p className="admin-form-error">{error}</p>}
                        <div className="admin-form-actions">
                            <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
                            <button className="primary" type="submit" disabled={saving || towns.length === 0}>
                                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Terminal'}
                            </button>
                        </div>
                        {towns.length === 0 && <p className="admin-form-error">Add a town before creating a terminal.</p>}
                    </form>
                </div>
            )}
        </>
    );
}
