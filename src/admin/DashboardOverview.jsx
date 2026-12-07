import React from 'react';
import { PageHeader, Status, useAdmin } from './AdminContext';

export default function DashboardOverview() {
  const { users, vehicles, bookings, cancelled } = useAdmin();
  const stats = [
    ['Total Users', users.length, '♙', 'blue'],
    ['Total Vehicles', vehicles.length, '▰', 'green'],
    ['Active Bookings', bookings.length, '▤', 'purple'],
    ['Cancelled', cancelled.length, '×', 'orange'],
  ];

  return (
    <>
      <PageHeader title="Dashboard Overview" action="Generate Report" />
      <div className="admin-stats-grid">
        {stats.map(([label, value, icon, tone]) => (
          <article className="admin-stat-card" key={label}>
            <div className={`admin-stat-icon ${tone}`}>{icon}</div>
            <div><p>{label}</p><h2>{value}</h2><span className="admin-stat-trend">↗ 12.5% <em>this month</em></span></div>
          </article>
        ))}
      </div>
      <div className="admin-dashboard-grid">
        <article className="admin-panel">
          <div className="admin-card-heading"><div><p>Bookings</p><h3>Daily Booking Statistics</h3></div><span>Last 7 days</span></div>
          <div className="admin-bar-chart">{[48,62,52,78,70,88,96].map((height, index) => <div className="admin-chart-column" key={index}><div style={{ height: `${height}%` }} /><span>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index]}</span></div>)}</div>
        </article>
        <article className="admin-panel">
          <div className="admin-card-heading"><div><p>Routes</p><h3>Popular Routes</h3></div></div>
          {[['Iloilo → Roxas','78%'],['Iloilo → San Jose','64%'],['Iloilo → Kalibo','51%']].map(([name, value]) => <div className="admin-route-progress" key={name}><div><span>{name}</span><b>{value}</b></div><div><i style={{ width: value }} /></div></div>)}
        </article>
      </div>
      <article className="admin-panel admin-recent">
        <div className="admin-card-heading"><div><p>Latest activity</p><h3>Recent Bookings</h3></div></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Passenger</th><th>Route</th><th>Date</th><th>Status</th></tr></thead><tbody>{bookings.map((item) => <tr key={item.id}><td><b>ST-{item.id}</b></td><td>{item.passenger}</td><td>{item.route}</td><td>{item.date}</td><td><Status value={item.status} /></td></tr>)}</tbody></table></div>
      </article>
    </>
  );
}
