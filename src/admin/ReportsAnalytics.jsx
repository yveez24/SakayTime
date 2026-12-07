import React from 'react';
import { PageHeader, useAdmin } from './AdminContext';

export default function ReportsAnalytics() {
  const { cancelled, notify } = useAdmin();

  return (
    <>
      <PageHeader title="Reports & Analytics" action="Generate Report" onAction={() => notify('Report generated')} />
      <div className="admin-stats-grid report-grid">
        <article className="admin-stat-card"><div className="admin-stat-icon blue">₱</div><div><p>Monthly Revenue</p><h2>₱0</h2></div></article>
        <article className="admin-stat-card"><div className="admin-stat-icon green">✓</div><div><p>Completed Trips</p><h2>0</h2></div></article>
        <article className="admin-stat-card"><div className="admin-stat-icon purple">▤</div><div><p>Average Occupancy</p><h2>0%</h2></div></article>
        <article className="admin-stat-card"><div className="admin-stat-icon orange">×</div><div><p>Cancelled Bookings</p><h2>{cancelled.length}</h2></div></article>
      </div>
      <article className="admin-panel report-panel"><div className="admin-card-heading"><div><p>Revenue</p><h3>Monthly Performance</h3></div></div><div className="admin-bar-chart analytics-chart">{[0,0,0,0,0,0,0,0,0,0,0,0].map((height, index) => <div className="admin-chart-column" key={index}><div style={{ height: `${height}%` }} /><span>{index + 1}</span></div>)}</div></article>
    </>
  );
}
