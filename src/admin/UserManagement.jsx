import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';

export default function UserManagement() {
  const [search, setSearch] = React.useState('');
  const [showForm, setShowForm] = React.useState(false);
  const [formError, setFormError] = React.useState('');
  const [form, setForm] = React.useState({ name: '', email: '', role: 'Dispatcher', status: 'Active' });
  const { users, setUsers, confirmDelete, notify } = useAdmin();
  const filtered = users.filter((item) => `${item.name} ${item.email} ${item.role}`.toLowerCase().includes(search.toLowerCase()));

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError('');
  };

  const addUser = (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setFormError('Name and email are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (users.some((user) => user.email.toLowerCase() === form.email.trim().toLowerCase())) {
      setFormError('A user with this email already exists.');
      return;
    }

    setUsers((current) => [{
      id: Date.now(),
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      status: form.status,
    }, ...current]);
    setForm({ name: '', email: '', role: 'Dispatcher', status: 'Active' });
    setShowForm(false);
    notify('User added successfully');
  };

  const deleteUser = (id) => confirmDelete('Delete this user account?', () => {
    setUsers((current) => current.filter((item) => item.id !== id));
    notify('User deleted successfully');
  });

  return (
    <>
      <PageHeader title="User Management" action="Add User" onAction={() => { setFormError(''); setShowForm(true); }} />
      <article className="admin-panel">
        <div className="admin-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search users..." />
          <select defaultValue="All"><option>All roles</option><option>Dispatcher</option><option>Driver</option><option>Administrator</option></select>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {filtered.length ? filtered.map((item) => (
                <tr key={item.id}>
                  <td><b>{item.name}</b></td><td>{item.email}</td><td>{item.role}</td><td><Status value={item.status} /></td>
                  <td><button className="admin-icon-btn" type="button" onClick={() => notify('User edit form opened')}>Edit</button><button className="admin-delete-btn" type="button" onClick={() => deleteUser(item.id)}>Delete</button></td>
                </tr>
              )) : <tr><td className="admin-empty" colSpan="5">No users found</td></tr>}
            </tbody>
          </table>
        </div>
      </article>

      {showForm && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal admin-form-modal" onSubmit={addUser}>
            <h3>Add New User</h3>
            <label>Full name<input name="name" value={form.name} onChange={updateForm} placeholder="Enter full name" /></label>
            <label>Email address<input name="email" type="email" value={form.email} onChange={updateForm} placeholder="name@example.com" /></label>
            <div className="admin-form-row">
              <label>Role<select name="role" value={form.role} onChange={updateForm}><option>Dispatcher</option><option>Driver</option><option>Administrator</option></select></label>
              <label>Status<select name="status" value={form.status} onChange={updateForm}><option>Active</option><option>Inactive</option></select></label>
            </div>
            {formError && <p className="admin-form-error">{formError}</p>}
            <div className="admin-form-actions"><button type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="primary" type="submit">Add User</button></div>
          </form>
        </div>
      )}
    </>
  );
}
