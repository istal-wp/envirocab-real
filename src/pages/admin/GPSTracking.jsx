import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { sbGet } from '../../lib/supabase';

const IcoCar = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const IcoUser = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IcoMap = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoBar = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
const IcoPin = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const GPS_ICONS = { car: <IcoCar />, user: <IcoUser />, map: <IcoMap />, bar: <IcoBar /> };


const STATUS_CLASS = { Accepted: 'sc', 'In Progress': 'si', Completed: 'sk', Cancelled: 'sx', Pending: 'sp' };

export default function GPSTracking() {
  const [rides, setRides] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('active');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const timerRef = useRef(null);

  const load = useCallback(async () => {
    const params = { select: 'ride_id,booking_id,driver_id,customer_id,start_location,end_location,ride_status,start_time,end_time,created_at', order: 'created_at.desc', limit: '200' };
    if (filter === 'active') params.ride_status = 'in.(Accepted,In Progress)';
    else if (filter !== 'all') params.ride_status = `eq.${filter}`;

    const [ridesRaw, drvsRaw] = await Promise.all([
      sbGet('core2_rides', params),
      sbGet('core1_drivers', { select: 'id,driver_name,phone,status,current_lat,current_lng,location_updated_at,core2_driver_id', limit: '200' }),
    ]);

    const drvMap = Object.fromEntries(drvsRaw.map(d => [d.core2_driver_id, d]));
    ridesRaw.forEach(r => {
      const d = drvMap[r.driver_id] || {};
      r.driver_name = d.driver_name || `Driver #${r.driver_id}`;
      r.driver_phone = d.phone || '';
      r.driver_status = d.status || '';
      r.current_lat = d.current_lat;
      r.current_lng = d.current_lng;
      r.location_updated_at = d.location_updated_at;
    });

    setRides(ridesRaw); setDrivers(drvsRaw); setLoading(false);
  }, [filter]);

  useEffect(() => {
    load();
    if (autoRefresh) {
      timerRef.current = setInterval(load, 15000);
      return () => clearInterval(timerRef.current);
    }
  }, [load, autoRefresh]);

  const updateRideStatus = async (rideId, status) => {
    await sbPatch('core2_rides', { ride_id: `eq.${rideId}` }, { ride_status: status, ...(status === 'Completed' ? { end_time: new Date().toISOString() } : {}) });
    load(); setSelected(null);
  };

  const activeRides = rides.filter(r => r.ride_status === 'Accepted' || r.ride_status === 'In Progress');
  const filtered = rides.filter(r => !search || r.driver_name?.toLowerCase().includes(search.toLowerCase()) || r.start_location?.toLowerCase().includes(search.toLowerCase()));
  const onlineDrivers = drivers.filter(d => d.status === 'online' || d.status === 'on_trip').length;

  return (
    <div className="app-layout">
      <AdminSidebar activeTrips={activeRides.length} />
      <div className="main-wrap">
        <header className="topbar">
          <div className="tb-title">GPS Tracking</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: autoRefresh ? 'var(--g)' : 'var(--txt3)' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: autoRefresh ? 'var(--g)' : 'var(--txt3)', animation: autoRefresh ? 'livePulse 1.5s ease-in-out infinite' : 'none' }} />
              {autoRefresh ? 'Live (15s)' : 'Paused'}
            </div>
            <button className={`btn btn-sm ${autoRefresh ? 'btn-secondary' : 'btn-primary'}`} onClick={() => setAutoRefresh(a => !a)}>{autoRefresh ? '⏸ Pause' : '▶ Resume'}</button>
            <button className="btn btn-secondary btn-sm" onClick={load}>↺ Refresh Now</button>
          </div>
        </header>
        <div className="page-scroll">
          <div className="g4">
            {[
              { label: 'Active Rides', val: activeRides.length, icon: 'car', color: 'var(--g)', bg: 'rgba(0,208,132,.1)' },
              { label: 'Online Drivers', val: onlineDrivers, icon: 'user', color: 'var(--blue)', bg: 'rgba(59,142,240,.1)' },
              { label: 'Total Drivers', val: drivers.length, icon: 'map', color: 'var(--purple)', bg: 'rgba(139,111,232,.1)' },
              { label: "Today's Rides", val: rides.filter(r => r.start_time?.startsWith(new Date().toISOString().slice(0, 10))).length, icon: 'bar', color: 'var(--orange)', bg: 'rgba(240,120,48,.1)' },
            ].map(s => (
              <div className="kpi" key={s.label}>
                <div className="kpi-ico" style={{ background: s.bg, fontSize: 20, width: 40, height: 40, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{GPS_ICONS[s.icon]}</div>
                <div className="kpi-val" style={{ fontSize: 28, color: s.color }}>{s.val}</div>
                <div className="kpi-lbl">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Map placeholder */}
          <div className="panel" style={{ minHeight: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#E8F5F1,#F0F9FF)', border: '2px dashed var(--bdr)' }}>
            <div style={{ fontSize: 48, marginBottom: 12, color: "var(--txt3)" }}><IcoMap /></div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt2)', marginBottom: 6 }}>Live Map View</div>
            <div style={{ fontSize: 13, color: 'var(--txt3)', textAlign: 'center', maxWidth: 400 }}>
              {activeRides.length} active ride(s) currently in progress. Driver GPS coordinates are tracked via the core1_drivers table (current_lat / current_lng).
            </div>
            {activeRides.length > 0 && (
              <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                {activeRides.map(r => (
                  <div key={r.ride_id} style={{ background: 'var(--g)', color: '#fff', padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                    {r.driver_name} — {r.ride_status}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-h">Rides</div>
            <div className="search-row">
              <input className="search-input" placeholder="Search driver or location…" value={search} onChange={e => setSearch(e.target.value)} />
              <select className="filter-sel" value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="all">All Rides</option>
                <option value="active">Active Only</option>
                <option value="Accepted">Accepted</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            {loading ? <div className="loading-center"><div className="spinner" /></div> : (
              <div className="tbl-wrap">
                <table>
                  <thead><tr><th>Ride ID</th><th>Driver</th><th>Status</th><th>From</th><th>To</th><th>Start Time</th><th>Location</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filtered.length === 0 && <tr><td colSpan="8" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No rides found.</td></tr>}
                    {filtered.map(r => (
                      <tr key={r.ride_id}>
                        <td style={{ fontSize: 11 }}>#{r.ride_id}</td>
                        <td><div style={{ fontWeight: 600 }}>{r.driver_name}</div><div style={{ fontSize: 11, color: 'var(--txt3)' }}>{r.driver_phone}</div></td>
                        <td><span className={`pill ${STATUS_CLASS[r.ride_status] || 'sp'}`}>{r.ride_status}</span></td>
                        <td style={{ maxWidth: 120 }} className="trunc">{r.start_location || '—'}</td>
                        <td style={{ maxWidth: 120 }} className="trunc">{r.end_location || '—'}</td>
                        <td style={{ fontSize: 11 }}>{r.start_time ? new Date(r.start_time).toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : '—'}</td>
                        <td style={{ fontSize: 11 }}>
                          {r.current_lat && r.current_lng
                            ? <a href={`https://maps.google.com/?q=${r.current_lat},${r.current_lng}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--g)', fontWeight: 600 }}><IcoPin /> View</a>
                            : <span style={{ color: 'var(--txt3)' }}>No GPS</span>}
                        </td>
                        <td><button className="btn btn-secondary btn-sm" onClick={() => setSelected(r)}>Manage</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selected && (
            <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
              <div className="modal">
                <div className="modal-title">Ride #{selected.ride_id} <button className="modal-close" onClick={() => setSelected(null)}>✕</button></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                  {[['Driver', selected.driver_name], ['Status', selected.ride_status], ['From', selected.start_location], ['To', selected.end_location], ['Phone', selected.driver_phone], ['Driver Status', selected.driver_status]].map(([k, v]) => v ? (
                    <div key={k}><div style={{ fontSize: 11, color: 'var(--txt3)' }}>{k}</div><div style={{ fontWeight: 600, fontSize: 13 }}>{v}</div></div>
                  ) : null)}
                </div>
                {selected.current_lat && selected.current_lng && (
                  <a href={`https://maps.google.com/?q=${selected.current_lat},${selected.current_lng}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm" style={{ marginBottom: 12, display: 'inline-flex' }}><IcoPin /> Open in Maps</a>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['Accepted', 'In Progress', 'Completed', 'Cancelled'].filter(s => s !== selected.ride_status).map(s => (
                    <button key={s} className={`btn btn-sm ${s === 'Completed' ? 'btn-primary' : s === 'Cancelled' ? 'btn-danger' : 'btn-secondary'}`} onClick={() => updateRideStatus(selected.ride_id, s)}>{s}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
