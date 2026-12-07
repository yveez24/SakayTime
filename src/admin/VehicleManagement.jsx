import React from 'react';
import { PageHeader, SearchBox, Status, useAdmin } from './AdminContext';

export default function VehicleManagement() {
  const [search, setSearch] = React.useState('');
  const { vehicles, setVehicles, confirmDelete, setModal, notify } = useAdmin();
  const filtered = vehicles.filter((item) => `${item.name} ${item.type} ${item.plate} ${item.route}`.toLowerCase().includes(search.toLowerCase()));

  const deleteVehicle = (id) => confirmDelete('Delete this vehicle?', () => {
    setVehicles((current) => current.filter((item) => item.id !== id));
    setModal(null);
    notify('Vehicle deleted successfully');
  });

  return (
    <>
      <PageHeader title="Vehicle Management" action="Add Vehicle" onAction={() => notify('Vehicle form ready')} />
      <div className="admin-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search vehicles..." /></div>
      <div className="admin-vehicle-grid">{filtered.map((item) => <article className="admin-vehicle-card" key={item.id}><div className="admin-vehicle-icon">▰</div><div className="admin-vehicle-title"><div><h3>{item.name}</h3><p>{item.type} · {item.capacity} seats</p></div><Status value={item.status} /></div><div className="admin-vehicle-details"><span>Route<b>{item.route}</b></span><span>Plate<b>{item.plate}</b></span></div><div className="admin-card-actions"><button className="admin-icon-btn" type="button" onClick={() => notify('Vehicle edit form opened')}>Edit</button><button className="admin-delete-btn" type="button" onClick={() => deleteVehicle(item.id)}>Delete</button></div></article>)}</div>
    </>
  );
}
