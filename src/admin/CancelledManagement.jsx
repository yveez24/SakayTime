import React from 'react';
import { PageHeader, SearchBox, useAdmin } from './AdminContext';

export default function CancelledManagement() {
  const [search, setSearch] = React.useState('');
  const { cancelled, setCancelled, confirmDelete, setModal, notify } = useAdmin();
  const filtered = cancelled.filter((item) => `${item.passenger} ${item.route} ${item.reason}`.toLowerCase().includes(search.toLowerCase()));

  const removeCancelled = (id) => confirmDelete('Remove this cancelled booking record?', () => {
    setCancelled((current) => current.filter((item) => item.id !== id));
    setModal(null);
    notify('Cancelled record removed');
  });

  return (
    <>
      <PageHeader title="Cancelled Management" action="Export List" />
      <article className="admin-panel">
        <div className="admin-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search cancelled bookings..." /></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Passenger</th><th>Route</th><th>Reason</th><th>Date</th><th>Action</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><b>ST-{item.id}</b></td><td>{item.passenger}</td><td>{item.route}</td><td>{item.reason}</td><td>{item.date}</td><td><button className="admin-delete-btn" type="button" onClick={() => removeCancelled(item.id)}>Remove</button></td></tr>)}</tbody></table></div>
      </article>
    </>
  );
}
