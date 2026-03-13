import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { sbGet, sbPatch, peso } from '../../lib/supabase';

const STATUS_CLASS = { Pending: 'sp', Confirmed: 'sc', Completed: 'sk', Cancelled: 'sx', 'In Progress': 'si' };
const STATUSES = ['all', 'Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'];

export default function BookingSystem() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const params = { select: 'booking_id,booking_reference,booking_status,booking_date,booking_time,total_amount,payment_status,special_requirements,created_at,customer_id,service_id,core2_customers(name,phone,email)', order: 'created_at.desc', limit: '200' };
    if (filter !== 'all') params.booking_status = `eq.${filter}`;
    const bks = await sbGet('core2_bookings', params);
    // Enrich with rides
    if (bks.length > 0) {
      const bids = bks.map(b => b.booking_id).join(',');
      const rides = await sbGet('core2_rides', { booking_id: `in.(${bids})`, select: 'booking_id,start_location,end_location,ride_status' });
      const rideMap = Object.fromEntries(rides.map(r => [r.booking_id, r]));
      bks.forEach(b => {
        const r = rideMap[b.booking_id] || {};
        b.pickup_location = r.start_location || '';
        b.dropoff_location = r.end_location || '';
        b.ride_status = r.ride_status || '';
        b.customer_name = b.core2_customers?.name || 'Guest';
        b.customer_phone = b.core2_customers?.phone || '';
        b.customer_email = b.core2_customers?.email || '';
      });
    }
    setBookings(bks); setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (bookingId, status) => {
    setUpdating(true);
    const ok = await sbPatch('core2_bookings', { booking_id: `eq.${bookingId}` }, { booking_status: status, ...(status === 'Confirmed' ? { confirmed_at: new Date().toISOString() } : {}) });
    if (ok) { setMsg('Status updated!'); load(); setTimeout(() => setMsg(''), 3000); setSelected(null); }
    setUpdating(false);
  };

  const filtered = bookings.filter(b =>
    !search || b.booking_reference?.toLowerCase().includes(search.toLowerCase()) || b.customer_name?.toLowerCase().includes(search.toLowerCase())
  );

  const pending = bookings.filter(b => b.booking_status === 'Pending').length;

  return (
    <div className="app-layout">
      <AdminSidebar pendingCount={pending} />
      <div className="main-wrap">
        <header className="topbar"><div className="tb-title">Booking System</div><div className="tb-date">{new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}</div></header>
        <div className="page-scroll">
          {msg && <div className="alert alert-success">{msg}</div>}
          <div className="panel">
            <div className="search-row">
              <input className="search-input" placeholder="Search bookings or customers…" value={search} onChange={e => setSearch(e.target.value)} />
              <select className="filter-sel" value={filter} onChange={e => setFilter(e.target.value)}>
                {STATUSES.map(s => <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s}</option>)}
              </select>
              <button className="btn btn-primary btn-sm" onClick={load}>↺ Refresh</button>
            </div>
            {loading ? <div className="loading-center"><div className="spinner" /></div> : (
              <div className="tbl-wrap">
                <table>
                  <thead><tr><th>Reference</th><th>Customer</th><th>Date</th><th>Pickup</th><th>Dropoff</th><th>Amount</th><th>Status</th><th>Payment</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filtered.length === 0 && <tr><td colSpan="9" style={{ textAlign: 'center', padding: 30, color: 'var(--txt3)' }}>No bookings found.</td></tr>}
                    {filtered.map(b => (
                      <tr key={b.booking_id}>
                        <td><strong>{b.booking_reference}</strong></td>
                        <td><div>{b.customer_name}</div><div style={{ fontSize: 11, color: 'var(--txt3)' }}>{b.customer_phone}</div></td>
                        <td>{b.booking_date} {b.booking_time ? b.booking_time.slice(0, 5) : ''}</td>
                        <td style={{ maxWidth: 120 }} className="trunc">{b.pickup_location || '—'}</td>
                        <td style={{ maxWidth: 120 }} className="trunc">{b.dropoff_location || '—'}</td>
                        <td><strong>₱{parseFloat(b.total_amount || 0).toLocaleString()}</strong></td>
                        <td><span className={`pill ${STATUS_CLASS[b.booking_status] || 'sp'}`}>{b.booking_status}</span></td>
                        <td><span style={{ fontSize: 11, fontWeight: 600, color: b.payment_status === 'Paid' ? '#10B981' : b.payment_status === 'Unpaid' ? '#EF4444' : '#F59E0B' }}>{b.payment_status}</span></td>
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => setSelected(b)}>View</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Booking Detail Modal */}
          {selected && (
            <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
              <div className="modal">
                <div className="modal-title">Booking: {selected.booking_reference} <button className="modal-close" onClick={() => setSelected(null)}>✕</button></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  {[
                    ['Customer', selected.customer_name], ['Phone', selected.customer_phone], ['Email', selected.customer_email],
                    ['Date', selected.booking_date], ['Status', selected.booking_status], ['Payment', selected.payment_status],
                    ['Amount', peso(selected.total_amount)], ['Pickup', selected.pickup_location], ['Dropoff', selected.dropoff_location],
                    ['Notes', selected.special_requirements]
                  ].map(([k, v]) => v ? (
                    <div key={k}><div style={{ fontSize: 11, color: 'var(--txt3)', marginBottom: 2 }}>{k}</div><div style={{ fontSize: 13, fontWeight: 600 }}>{v}</div></div>
                  ) : null)}
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Update Status</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].filter(s => s !== selected.booking_status).map(s => (
                      <button key={s} className={`btn btn-sm ${s === 'Cancelled' ? 'btn-danger' : s === 'Completed' ? 'btn-primary' : 'btn-secondary'}`}
                        disabled={updating} onClick={() => updateStatus(selected.booking_id, s)}>{s}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
