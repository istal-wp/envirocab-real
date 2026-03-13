import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { sbGet, peso } from '../../lib/supabase';

const IcoBack = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoHome = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IcoCar = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const IcoList = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IcoUser = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IcoMap = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoStar = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;

// Passenger Trips

const SC = { Pending: 'sp', Confirmed: 'sc', Completed: 'sk', Cancelled: 'sx', 'In Progress': 'si' };

export default function Trips() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, select: 'booking_id,booking_reference,booking_status,booking_date,booking_time,total_amount,payment_status,created_at,service_id,core2_services(service_name)', order: 'created_at.desc', limit: '100' }).then(d => { setBookings(d); setLoading(false); });
  }, [user.customer_id]);

  const cancelBooking = async (id) => {
    if (!confirm('Cancel this booking?')) return;
    await sbPatch('core2_bookings', { booking_id: `eq.${id}` }, { booking_status: 'Cancelled' });
    setBookings(b => b.map(x => x.booking_id === id ? { ...x, booking_status: 'Cancelled' } : x));
    setMsg('Booking cancelled.'); setTimeout(() => setMsg(''), 3000);
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.booking_status === filter);

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger"><IcoBack /></Link><span style={{ fontWeight: 800, fontSize: 16 }}>My Trips</span><div style={{ width: 36 }} /></div>
      <div className="mob-body">
        {msg && <div className="alert alert-success">{msg}</div>}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, overflowX: 'auto', paddingBottom: 4 }}>
          {['all', 'Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'].map(f => (
            <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(f)} style={{ whiteSpace: 'nowrap' }}>{f === 'all' ? 'All' : f}</button>
          ))}
        </div>
        {loading ? <div className="loading-center"><div className="spinner" /></div> : filtered.length === 0 ? (
          <div className="empty"><p>No trips found.</p><Link to="/passenger/book" className="btn btn-primary btn-sm" style={{ marginTop: 10, display: 'inline-flex' }}>Book a Ride</Link></div>
        ) : filtered.map(b => (
          <div className="mob-card" key={b.booking_id} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div><div style={{ fontWeight: 800, fontSize: 14 }}>{b.booking_reference}</div><div style={{ fontSize: 12, color: 'var(--txt3)' }}>{b.core2_services?.service_name || '—'}</div></div>
              <span className={`pill ${SC[b.booking_status] || 'sp'}`}>{b.booking_status}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <div style={{ color: 'var(--txt3)' }}>{b.booking_date} {b.booking_time?.slice(0, 5)}</div>
              <div style={{ fontWeight: 800, color: 'var(--g)' }}>{peso(b.total_amount)}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              {(b.booking_status === 'In Progress' || b.booking_status === 'Confirmed') && (
                <Link to="/passenger/tracking" className="btn btn-primary btn-sm" style={{display:'inline-flex',alignItems:'center',gap:4}}><IcoMap /> Track</Link>
              )}
              {b.booking_status === 'Pending' && (
                <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(b.booking_id)}>Cancel</button>
              )}
              {b.booking_status === 'Completed' && (
                <Link to="/passenger/feedback" className="btn btn-secondary btn-sm" style={{display:'inline-flex',alignItems:'center',gap:4}}><IcoStar /> Rate</Link>
              )}
            </div>
          </div>
        ))}
      </div>
      <nav className="mob-nav">
        {[{ to: '/passenger', icon: <IcoHome />, label: 'Home' }, { to: '/passenger/book', icon: <IcoCar />, label: 'Book' }, { to: '/passenger/trips', icon: <IcoList />, label: 'Trips' }, { to: '/passenger/profile', icon: <IcoUser />, label: 'Profile' }].map(n => (
          <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}><div className="mn-ico">{n.icon}</div><div className="mn-lbl">{n.label}</div></Link>
        ))}
      </nav>
    </div>
  );
}
