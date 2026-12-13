import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';
import { adminApiRequest } from './adminApi';

const emptyForm = {
    title: '',
    message: '',
    status: 'draft'
};

function formatDate(value) {
    if (!value) return 'Date unavailable';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date unavailable';

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

export default function Announcements() {
    const [announcements, setAnnouncements] = React.useState([]);
    const [search, setSearch] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState('all');
    const [showForm, setShowForm] = React.useState(false);
    const [editingId, setEditingId] = React.useState(null);
    const [form, setForm] = React.useState(emptyForm);
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState('');

    const { confirmDelete, notify } = useAdmin();

    const loadAnnouncements = React.useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const result = await adminApiRequest('/announcements/admin');
            setAnnouncements(Array.isArray(result.data) ? result.data : []);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadAnnouncements();
    }, [loadAnnouncements]);

    const filtered = announcements.filter((item) => {
        const itemStatus = String(item.status || '').toLowerCase();
        const matchesSearch =
            `${item.title || ''} ${item.message || ''} ${itemStatus}`
                .toLowerCase()
                .includes(search.toLowerCase());

        const matchesStatus =
            statusFilter === 'all' || itemStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setError('');
        setShowForm(true);
    };

    const openEdit = (item) => {
        setEditingId(item.id);
        setForm({
            title: item.title || '',
            message: item.message || '',
            status: String(item.status || 'draft').toLowerCase()
        });
        setError('');
        setShowForm(true);
    };

    const updateForm = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setError('');
    };

    const submitAnnouncement = async (event) => {
        event.preventDefault();
        setError('');

        if (!form.title.trim() || !form.message.trim()) {
            setError('Title and message are required.');
            return;
        }

        setSaving(true);

        try {
            const payload = {
                title: form.title.trim(),
                message: form.message.trim(),
                status: form.status
            };

            await adminApiRequest(
                editingId
                    ? `/announcements/${editingId}`
                    : '/announcements',
                {
                    method: editingId ? 'PUT' : 'POST',
                    body: JSON.stringify(payload)
                }
            );

            await loadAnnouncements();
            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);

            notify(
                editingId
                    ? 'Announcement updated successfully.'
                    : 'Announcement created successfully.'
            );
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteAnnouncement = (item) => {
        confirmDelete(
            `Deactivate announcement "${item.title}"?`,
            async () => {
                try {
                    await adminApiRequest(`/announcements/${item.id}`, {
                        method: 'DELETE'
                    });

                    await loadAnnouncements();
                    notify('Announcement deactivated successfully.');
                } catch (requestError) {
                    setError(requestError.message);
                }
            }
        );
    };

    const toggleStatus = async (item) => {
        const currentStatus = String(item.status || '').toLowerCase();

        if (currentStatus !== 'draft' && currentStatus !== 'published') {
            setError('This announcement cannot be published or unpublished.');
            return;
        }

        const nextStatus =
            currentStatus === 'published' ? 'draft' : 'published';

        setError('');

        try {
            await adminApiRequest(`/announcements/${item.id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    title: item.title,
                    message: item.message,
                    status: nextStatus
                })
            });

            await loadAnnouncements();
            notify(
                nextStatus === 'published'
                    ? 'Announcement published.'
                    : 'Announcement moved to draft.'
            );
        } catch (requestError) {
            setError(requestError.message);
        }
    };

    return (
        <>
            <PageHeader
                title="Announcements"
                action="Create Announcement"
                onAction={openCreate}
            />

            <article className="admin-panel">
                <div className="admin-toolbar">
                    <SearchBox
                        value={search}
                        onChange={setSearch}
                        placeholder="Search announcements..."
                    />

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                    >
                        <option value="all">All statuses</option>
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>

                {error && !showForm && (
                    <p className="admin-form-error">{error}</p>
                )}

                {loading ? (
                    <p>Loading announcements...</p>
                ) : (
                    <div className="announcement-grid">
                        {filtered.length ? filtered.map((item) => {
                            const itemStatus =
                                String(item.status || 'draft').toLowerCase();

                            return (
                                <article
                                    className="announcement-card"
                                    key={item.id}
                                >
                                    <div className="announcement-card-top">
                                        <Status value={itemStatus} />
                                        <span>
                                            {formatDate(
                                                item.created_at || item.date
                                            )}
                                        </span>
                                    </div>

                                    <h3>{item.title}</h3>
                                    <p>{item.message}</p>

                                    <div className="announcement-actions">
                                        <button
                                            className="admin-icon-btn"
                                            type="button"
                                            onClick={() => openEdit(item)}
                                        >
                                            Edit
                                        </button>

                                        {itemStatus !== 'inactive' && (
                                            <button
                                                className="admin-icon-btn"
                                                type="button"
                                                onClick={() => toggleStatus(item)}
                                            >
                                                {itemStatus === 'published'
                                                    ? 'Unpublish'
                                                    : 'Publish'}
                                            </button>
                                        )}

                                        {itemStatus !== 'inactive' && (
                                            <button
                                                className="admin-delete-btn"
                                                type="button"
                                                onClick={() => deleteAnnouncement(item)}
                                            >
                                                Deactivate
                                            </button>
                                        )}
                                    </div>
                                </article>
                            );
                        }) : (
                            <div className="announcement-empty">
                                <div>▱</div>
                                <h3>No announcements found</h3>
                                <p>
                                    No announcements match the selected filter.
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </article>

            {showForm && (
                <div className="admin-modal-backdrop">
                    <form
                        className="admin-modal admin-form-modal announcement-form"
                        onSubmit={submitAnnouncement}
                    >
                        <h3>
                            {editingId
                                ? 'Edit Announcement'
                                : 'Create Announcement'}
                        </h3>

                        <label>
                            Title
                            <input
                                name="title"
                                value={form.title}
                                onChange={updateForm}
                                placeholder="Announcement title"
                                required
                            />
                        </label>

                        <label>
                            Message
                            <textarea
                                name="message"
                                value={form.message}
                                onChange={updateForm}
                                placeholder="Write announcement details..."
                                required
                            />
                        </label>

                        <label>
                            Status
                            <select
                                name="status"
                                value={form.status}
                                onChange={updateForm}
                            >
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </label>

                        {error && (
                            <p className="admin-form-error">{error}</p>
                        )}

                        <div className="admin-form-actions">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setError('');
                                }}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                className="primary"
                                type="submit"
                                disabled={saving}
                            >
                                {saving
                                    ? 'Saving...'
                                    : editingId
                                        ? 'Save Changes'
                                        : 'Create'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}