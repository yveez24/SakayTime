import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';

export default function BookingManagement() {
  const [search, setSearch] = React.useState('');
  const { bookings, setBookings, setCancelled, confirmDelete, setModal, notify } = useAdmin();
  const filtered = bookings.filter((item) => `${item.passenger} ${item.route} ${item.id}`.toLowerCase().includes(search.toLowerCase()));

  const cancelBooking = (booking) => confirmDelete(`Cancel booking ST-${booking.id}?`, () => {
    setBookings((current) => current.filter((item) => item.id !== booking.id));
    setCancelled((current) => [{ id: booking.id, passenger: booking.passenger, route: booking.route, reason: 'Cancelled by administrator', date: booking.date }, ...current]);
    setModal(null);
    notify('Booking cancelled successfully');
  });

  return (
    <>
      <PageHeader title="Booking Management" action="New Booking" onAction={() => notify('Booking form ready')} />
      <article className="admin-panel"><div className="admin-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search bookings..." /><select defaultValue="All"><option>All statuses</option><option>Confirmed</option><option>Pending</option></select></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Passenger</th><th>Route</th><th>Travel Date</th><th>Seats</th><th>Status</th><th>Action</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td><b>ST-{item.id}</b></td><td><b>{item.passenger}</b><small>{item.email}</small></td><td>{item.route}</td><td>{item.date}</td><td>{item.seats}</td><td><Status value={item.status} /></td><td><button className="admin-icon-btn" type="button" onClick={() => { setBookings((current) => current.map((row) => row.id === item.id ? { ...row, status: 'Confirmed' } : row)); notify('Booking confirmed'); }}>Confirm</button><button className="admin-delete-btn" type="button" onClick={() => cancelBooking(item)}>Cancel</button></td></tr>)}</tbody></table></div></article>
    </>
  );
}
