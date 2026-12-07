import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';

const initialAnnouncements = [];

export default function Announcements() {
  const [announcements, setAnnouncements] = React.useState(initialAnnouncements);
  const [search, setSearch] = React.useState('');
  const [showForm, setShowForm] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);
  const [error, setError] = React.useState('');
  const [form, setForm] = React.useState({ title: '', message: '', status: 'Draft' });
  const { confirmDelete, notify } = useAdmin();

  const filtered = announcements.filter((item) =>
    `${item.title} ${item.message} ${item.status}`.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({ title: '', message: '', status: 'Draft' });
    setError('');
    setShowForm(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({ title: item.title, message: item.message, status: item.status });
    setError('');
    setShowForm(true);
  };

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
  };

  const submitAnnouncement = (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      setError('Title and message are required.');
      return;
    }

    if (editingId) {
      setAnnouncements((current) => current.map((item) =>
        item.id === editingId
          ? { ...item, title: form.title.trim(), message: form.message.trim(), status: form.status }
          : item
      ));
      notify('Announcement updated successfully');
    } else {
      setAnnouncements((current) => [{
        id: Date.now(),
        title: form.title.trim(),
        message: form.message.trim(),
        status: form.status,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      }, ...current]);
      notify('Announcement created successfully');
    }

    setShowForm(false);
    setEditingId(null);
  };

  const deleteAnnouncement = (item) => {
    confirmDelete(`Delete announcement “${item.title}”?`, () => {
      setAnnouncements((current) => current.filter((announcement) => announcement.id !== item.id));
      notify('Announcement deleted successfully');
    });
  };

  const toggleStatus = (item) => {
    const nextStatus = item.status === 'Published' ? 'Draft' : 'Published';
    setAnnouncements((current) => current.map((announcement) =>
      announcement.id === item.id ? { ...announcement, status: nextStatus } : announcement
    ));
    notify(nextStatus === 'Published' ? 'Announcement published' : 'Announcement moved to draft');
  };

  return (
    <>
      <PageHeader title="Announcements" action="Create Announcement" onAction={openCreate} />

      <article className="admin-panel">
        <div className="admin-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search announcements..." />
          <select defaultValue="All"><option>All statuses</option><option>Published</option><option>Draft</option></select>
        </div>

        <div className="announcement-grid">
          {filtered.length ? filtered.map((item) => (
            <article className="announcement-card" key={item.id}>
              <div className="announcement-card-top">
                <Status value={item.status} />
                <span>{item.date}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.message}</p>
              <div className="announcement-actions">
                <button className="admin-icon-btn" type="button" onClick={() => openEdit(item)}>Edit</button>
                <button className="admin-icon-btn" type="button" onClick={() => toggleStatus(item)}>
                  {item.status === 'Published' ? 'Unpublish' : 'Publish'}
                </button>
                <button className="admin-delete-btn" type="button" onClick={() => deleteAnnouncement(item)}>Delete</button>
              </div>
            </article>
          )) : (
            <div className="announcement-empty"><div>▱</div><h3>No announcements yet</h3><p>Create an announcement to notify users.</p></div>
          )}
        </div>
      </article>

      {showForm && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal admin-form-modal announcement-form" onSubmit={submitAnnouncement}>
            <h3>{editingId ? 'Edit Announcement' : 'Create Announcement'}</h3>
            <label>Title<input name="title" value={form.title} onChange={updateForm} placeholder="Announcement title" /></label>
            <label>Message<textarea name="message" value={form.message} onChange={updateForm} placeholder="Write announcement details..." /></label>
            <label>Status<select name="status" value={form.status} onChange={updateForm}><option>Draft</option><option>Published</option></select></label>
            {error && <p className="admin-form-error">{error}</p>}
            <div className="admin-form-actions">
              <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="primary" type="submit">{editingId ? 'Save Changes' : 'Create'}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
