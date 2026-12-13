import React from 'react';

const initialUsers = [];

const initialVehicles = [];

const AdminContext = React.createContext(null);

export function AdminProvider({ children }) {
  const [users, setUsers] = React.useState(initialUsers);
  const [vehicles, setVehicles] = React.useState(initialVehicles);
  const [notification, setNotification] = React.useState('');
  const [modal, setModal] = React.useState(null);

  const notify = (message) => {
    setNotification(message);
    window.setTimeout(() => setNotification(''), 2600);
  };

  const confirmDelete = (message, onConfirm) => setModal({ message, onConfirm });

  const value = {
    users, setUsers, vehicles, setVehicles,
    notification, notify, modal, setModal, confirmDelete,
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  return React.useContext(AdminContext);
}

export function Status({ value }) {
  const tone = value.toLowerCase().replace(/[^a-z]/g, '-');
  return <span className={`admin-status status-${tone}`}>{value}</span>;
}

export function PageHeader({ title, action, onAction }) {
  return (
    <div className="admin-page-header">
      <div><p>Administration</p><h1>{title}</h1></div>
      {action && <button className="admin-primary-btn" type="button" onClick={onAction}><span>＋</span>{action}</button>}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search...' }) {
  return <label className="admin-search-box"><span>⌕</span><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}
