import React from 'react';
import { AdminProvider, useAdmin } from './AdminContext';
import DashboardOverview from './DashboardOverview';
import VehicleManagement from './VehicleManagement';
import Announcements from './Announcements';
import TripUpdates from './TripUpdates';
import TownManagement from './TownManagement';
import TerminalManagement from './TerminalManagement';
import RouteManagement from './RouteManagement';
import ScheduleManagement from './ScheduleManagement';
import FareConfiguration from './FareConfiguration';

const navItems = [
  'Dashboard Overview',
  'Vehicle Management',
  'Announcements',
  'Trip Updates',
  'Town Management',
  'Terminal Management',
  'Route Management',
  'Fare Configuration',
  'Schedule Management',
];  

function AdminShell({ onLogout }) {
  const [activeView, setActiveView] = React.useState('Dashboard Overview');
  const { notification, modal, setModal } = useAdmin();

  const views = {
    'Dashboard Overview': <DashboardOverview />,
    'Vehicle Management': <VehicleManagement />,
    'Announcements': <Announcements />,
    'Trip Updates': <TripUpdates />,
    'Town Management': <TownManagement />,
    'Terminal Management': <TerminalManagement />,
    'Route Management': <RouteManagement />,
    'Fare Configuration': <FareConfiguration />,
    'Schedule Management': <ScheduleManagement />,    
  };

  return (
    <div className="admin-shell">
      {notification && <div className="admin-toast">{notification}</div>}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-bus">🚌</div>
          <div><strong>SakayTime</strong><span>Admin Portal</span></div>
        </div>
        <nav className="admin-nav">
          {navItems.map(label => (
            <button key={label} type="button"
              className={activeView === label ? 'active' : ''}
              onClick={() => setActiveView(label)}>
              {label}
            </button>
          ))}
        </nav>
        <button className="admin-logout" type="button" onClick={onLogout}>
          Logout
        </button>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-global-search">
            <input placeholder="Search dashboard..." />
          </div>
          <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div><strong>Administrator</strong><span>Admin</span></div>
          </div>
        </header>
        <div className="admin-content">{views[activeView]}</div>
      </main>
      {modal && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal" role="dialog" aria-modal="true">
            <div className="admin-modal-icon">!</div>
            <h3>Confirm action</h3>
            <p>{modal.message}</p>
            <div>
              <button type="button" onClick={() => setModal(null)}>Keep</button>
              <button className="danger" type="button"
                onClick={modal.onConfirm}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard({ onLogout }) {
  return <AdminProvider><AdminShell onLogout={onLogout} /></AdminProvider>;
}




