import React from 'react';
import { AdminProvider, useAdmin } from './AdminContext';
import DashboardOverview from './DashboardOverview';
import UserManagement from './UserManagement';
import CancelledManagement from './CancelledManagement';
import VehicleManagement from './VehicleManagement';
import BookingManagement from './BookingManagement';
import ReportsAnalytics from './ReportsAnalytics';
import Announcements from './Announcements';

const navItems = [
  ['Dashboard Overview', '▦'],
  ['User Management', '♙'],
  ['Cancelled Management', '×'],
  ['Vehicle Management', '▰'],
  ['Booking Management', '▤'],
  ['Reports & Analytics', '▥'],
  ['Announcements', '◌'],
];

function AdminShell() {
  const [activeView, setActiveView] = React.useState('Dashboard Overview');
  const { notification, modal, setModal } = useAdmin();

  const views = {
    'Dashboard Overview': <DashboardOverview />,
    'User Management': <UserManagement />,
    'Cancelled Management': <CancelledManagement />,
    'Vehicle Management': <VehicleManagement />,
    'Booking Management': <BookingManagement />,
    'Reports & Analytics': <ReportsAnalytics />,
    'Announcements': <Announcements />,
  };

  return (
    <div className="admin-shell">
      {notification && <div className="admin-toast">✓ {notification}</div>}
      <aside className="admin-sidebar">
        <div className="admin-brand"><div className="admin-bus">🚌</div><div><strong>SakayTime</strong><span>Admin Portal</span></div></div>
        <nav className="admin-nav">
          {navItems.map(([label, icon]) => (
            <button key={label} type="button" className={activeView === label ? 'active' : ''} onClick={() => setActiveView(label)}>
              <span>{icon}</span>{label}
            </button>
          ))}
        </nav>
        <button className="admin-logout" type="button">↪ <span>Logout</span></button>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-global-search">⌕<input placeholder="Search dashboard..." /></div>
          <div className="admin-profile"><div className="admin-notification">♢<i /></div><div className="admin-avatar">A</div><div><strong>Administrator</strong><span>Super Admin</span></div></div>
        </header>
        <div className="admin-content">{views[activeView]}</div>
      </main>
      {modal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal" role="dialog" aria-modal="true">
            <div className="admin-modal-icon">!</div><h3>Confirm action</h3><p>{modal.message}</p>
            <div><button type="button" onClick={() => setModal(null)}>Keep</button><button className="danger" type="button" onClick={modal.onConfirm}>Delete</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  return <AdminProvider><AdminShell /></AdminProvider>;
}
