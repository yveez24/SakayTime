import React from 'react';

const initialUsers = [];

const initialVehicles = [
  { id: 1, name: 'BUS-08', type: 'Bus', route: 'Iloilo → Passi', plate: 'KAB 1208', capacity: 40, status: 'Active' },
  { id: 2, name: 'BUS-09', type: 'Bus', route: 'Iloilo → Oton', plate: 'KAB 2209', capacity: 40, status: 'Active' },
  { id: 3, name: 'VAN-11', type: 'Van', route: 'Iloilo → Miagao', plate: 'KAB 1111', capacity: 18, status: 'Maintenance' },
];

const initialBookings = [];

const initialCancelled = [];

const AdminContext = React.createContext(null);

export function AdminProvider({ children }) {
  const [users, setUsers] = React.useState(initialUsers);
  const [vehicles, setVehicles] = React.useState(initialVehicles);
  const [bookings, setBookings] = React.useState(initialBookings);
  const [cancelled, setCancelled] = React.useState(initialCancelled);
  const [notification, setNotification] = React.useState('');
  const [modal, setModal] = React.useState(null);

  const notify = (message) => {
    setNotification(message);
    window.setTimeout(() => setNotification(''), 2600);
  };

  const confirmDelete = (message, onConfirm) => setModal({ message, onConfirm });

  const value = {
    users, setUsers, vehicles, setVehicles, bookings, setBookings, cancelled, setCancelled,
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
