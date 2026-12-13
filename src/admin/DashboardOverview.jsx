import React from 'react';
import { adminApiRequest } from './adminApi';

export default function DashboardOverview() {
  const [stats, setStats] = React.useState({
    routes: 0,
    vehicles: 0,
    schedules: 0,
    announcements: 0,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let active = true;

    Promise.all([
      adminApiRequest('/transportation/routes'),
      adminApiRequest('/transportation/vehicles'),
      adminApiRequest('/transportation/schedules'),
      adminApiRequest('/announcements/admin'),
    ])
      .then(([routes, vehicles, schedules, announcements]) => {
        if (!active) return;
        const announcementList = announcements.data || [];
        setStats({
          routes: (routes.data || []).length,
          vehicles: (vehicles.data || []).length,
          schedules: (schedules.data || []).length,
          announcements: announcementList.filter(item =>
            item.status === 'published'
          ).length,
        });
      })
      .catch(err => {
        if (active) setError(err.message || 'Unable to load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const cards = [
    ['Total Routes', stats.routes],
    ['Total Vehicles', stats.vehicles],
    ['Total Schedules', stats.schedules],
    ['Published Announcements', stats.announcements],
  ];

  return (
    <>
      <div className="admin-page-header">
        <div><h1>Dashboard Overview</h1><p>SakayTime system summary</p></div>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="admin-stats-grid">
        {cards.map(([label, value]) => (
          <article className="admin-stat-card" key={label}>
            <div><p>{label}</p><h2>{loading ? '...' : value}</h2></div>
          </article>
        ))}
      </div>
    </>
  );
}
