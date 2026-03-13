import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { useState, useEffect } from 'react';
import { sbGet, sbPost, peso } from '../../lib/supabase';

// SVG Icons
const IconHome = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IconCar = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const IconList = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IconUser = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IconCheck = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>;
const IconCard = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;
const IconStar = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const IconLogout = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const IconPhone = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.58 3.4 2 2 0 0 1 3.54 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.54a16 16 0 0 0 6.09 6.09l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;
const IconMail = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>;
const IconBack = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;

const MobNav = () => {
  const location = useLocation();
  return (
    <nav className="mob-nav">
      {[
        { to: '/passenger', icon: <IconHome />, label: 'Home' },
        { to: '/passenger/book', icon: <IconCar />, label: 'Book' },
        { to: '/passenger/trips', icon: <IconList />, label: 'Trips' },
        { to: '/passenger/profile', icon: <IconUser />, label: 'Profile' },
      ].map(n => (
        <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}>
          <div className="mn-ico">{n.icon}</div>
          <div className="mn-lbl">{n.label}</div>
        </Link>
      ))}
    </nav>
  );
};

export function History() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sbGet('core2_bookings', {
      customer_id: `eq.${user.customer_id}`, booking_status: 'eq.Completed',
      select: 'booking_id,booking_reference,booking_date,total_amount,payment_status,created_at,core2_services(service_name)',
      order: 'booking_date.desc', limit: '200',
    }).then(d => { setHistory(d || []); setLoading(false); });
  }, [user.customer_id]);

  const totalSpent = history.reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <Link to="/passenger" style={{ fontSize: 22 }}><IconBack /></Link>
        <span style={{ fontWeight: 800, fontSize: 16 }}>Trip History</span>
        <div style={{ width: 36 }} />
      </div>
      <div className="mob-body">
        <div className="mob-hero slide-up" style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)' }}>All Time</div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#fff' }}>{peso(totalSpent)}</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)', marginTop: 4 }}>Total Spent</div>
          <div className="mob-hero-stats">
            <div className="mhs"><div className="mhs-v">{history.length}</div><div className="mhs-l">Total Trips</div></div>
            <div className="mhs"><div className="mhs-v">{history.length > 0 ? peso(totalSpent / history.length) : '₱0'}</div><div className="mhs-l">Avg per Trip</div></div>
          </div>
        </div>
        {loading ? <div className="loading-center"><div className="spinner" /></div> : history.length === 0 ? (
          <div className="empty"><p>No completed trips yet.</p></div>
        ) : history.map(b => (
          <div key={b.booking_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--bdr)' }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(0,208,132,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00A86B' }}><IconCheck /></div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{b.booking_reference}</div>
              <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{b.core2_services?.service_name || 'Service'} • {b.booking_date}</div>
            </div>
            <div style={{ fontWeight: 800, color: 'var(--g)', fontSize: 14 }}>{peso(b.total_amount)}</div>
          </div>
        ))}
      </div>
      <MobNav />
    </div>
  );
}

export function Payments() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sbGet('core2_bookings', {
      customer_id: `eq.${user.customer_id}`,
      select: 'booking_id,booking_reference,total_amount,payment_status,booking_status,booking_date,core2_services(service_name)',
      order: 'created_at.desc', limit: '100',
    }).then(d => { setPayments(d || []); setLoading(false); });
  }, [user.customer_id]);

  const totalPaid = payments.filter(p => p.payment_status === 'Paid' || p.booking_status === 'Completed').reduce((s, p) => s + parseFloat(p.total_amount || 0), 0);
  const unpaid = payments.filter(p => p.payment_status === 'Unpaid' && p.booking_status !== 'Cancelled').length;

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <Link to="/passenger" style={{ fontSize: 22 }}><IconBack /></Link>
        <span style={{ fontWeight: 800, fontSize: 16 }}>Payments</span>
        <div style={{ width: 36 }} />
      </div>
      <div className="mob-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          <div className="mst">
            <div className="mst-ico" style={{ background: 'rgba(0,208,132,.12)', color: 'var(--g)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IconCard /></div>
            <div className="mst-v" style={{ color: 'var(--g)' }}>{peso(totalPaid)}</div>
            <div className="mst-l">Total Paid</div>
          </div>
          <div className="mst">
            <div className="mst-ico" style={{ background: 'rgba(245,158,11,.12)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IconCard /></div>
            <div className="mst-v" style={{ color: '#F59E0B' }}>{unpaid}</div>
            <div className="mst-l">Unpaid</div>
          </div>
        </div>
        {loading ? <div className="loading-center"><div className="spinner" /></div> : payments.map(p => (
          <div key={p.booking_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--bdr)' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: p.payment_status === 'Paid' ? 'rgba(0,208,132,.1)' : 'rgba(245,158,11,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: p.payment_status === 'Paid' ? 'var(--g)' : '#F59E0B' }}>
              <IconCard />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{p.booking_reference}</div>
              <div style={{ fontSize: 12, color: 'var(--txt3)' }}>{p.core2_services?.service_name} • {p.booking_date}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{peso(p.total_amount)}</div>
              <span style={{ fontSize: 10, fontWeight: 700, color: p.payment_status === 'Paid' ? 'var(--g)' : '#F59E0B' }}>{p.payment_status}</span>
            </div>
          </div>
        ))}
      </div>
      <MobNav />
    </div>
  );
}

export function Profile() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!user?.customer_id) return;
    sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, select: 'booking_id,booking_status,total_amount,payment_status', limit: '500' })
      .then(bks => {
        const total = (bks || []).length;
        const completed = (bks || []).filter(b => b.booking_status === 'Completed').length;
        const spent = (bks || []).filter(b => b.payment_status === 'Paid' || b.booking_status === 'Completed').reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
        setStats({ total, completed, spent });
      });
  }, [user?.customer_id]);

  const initial = (user?.full_name || 'P')[0].toUpperCase();

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <Link to="/passenger" style={{ fontSize: 22 }}><IconBack /></Link>
        <span style={{ fontWeight: 800, fontSize: 16 }}>My Profile</span>
        <div style={{ width: 36 }} />
      </div>
      <div className="mob-body">
        {/* Avatar card */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 16px', background: '#fff', borderRadius: 20, marginBottom: 14, boxShadow: '0 2px 8px rgba(0,0,0,.04)', border: '1px solid #E2EDE8' }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg,#00D084,#006B45)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900, color: '#fff', marginBottom: 12 }}>{initial}</div>
          <div style={{ fontWeight: 800, fontSize: 20, color: '#0E1E17' }}>{user?.full_name || 'Passenger'}</div>
          <div style={{ fontSize: 13, color: '#7A9A8E', marginTop: 4 }}>Passenger Account</div>
        </div>

        {/* Contact info */}
        <div className="mob-card">
          <div className="mob-card-title">Contact Info</div>
          {user?.email && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #F0F4F2' }}>
              <div style={{ color: '#00A86B' }}><IconMail /></div>
              <div>
                <div style={{ fontSize: 11, color: '#7A9A8E' }}>Email</div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{user.email}</div>
              </div>
            </div>
          )}
          {user?.phone && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
              <div style={{ color: '#00A86B' }}><IconPhone /></div>
              <div>
                <div style={{ fontSize: 11, color: '#7A9A8E' }}>Phone</div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{user.phone}</div>
              </div>
            </div>
          )}
        </div>

        {/* Stats */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 14 }}>
            {[
              { label: 'Total Trips', value: stats.total },
              { label: 'Completed', value: stats.completed },
              { label: 'Total Spent', value: peso(stats.spent) },
            ].map(s => (
              <div key={s.label} style={{ background: '#fff', borderRadius: 16, padding: '14px 10px', textAlign: 'center', border: '1px solid #E2EDE8' }}>
                <div style={{ fontWeight: 800, fontSize: 18, color: '#0E1E17' }}>{s.value}</div>
                <div style={{ fontSize: 11, color: '#7A9A8E', marginTop: 3 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => { logout(); window.location.href = '/login'; }}
          style={{ width: '100%', padding: '14px', borderRadius: 14, background: 'rgba(232,64,64,.08)', border: '1.5px solid rgba(232,64,64,.2)', color: '#E84040', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}
        >
          <IconLogout /> Sign Out
        </button>
      </div>
      <MobNav />
    </div>
  );
}

export function Feedback() {
  const { user } = useAuth();
  const [completedTrips, setCompletedTrips] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState('');
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, booking_status: 'eq.Completed', select: 'booking_id,booking_reference,booking_date', order: 'booking_date.desc', limit: '50' })
      .then(d => setCompletedTrips(d || []));
  }, [user.customer_id]);

  const handleBookingSelect = async (bid) => {
    setSelectedBooking(bid);
    setRating(0);
    setError('');
  };

  const submit = async () => {
    if (!rating || !selectedBooking) { setError('Please select a trip and rating.'); return; }
    setLoading(true); setError('');
    try {
      const booking = completedTrips.find(b => String(b.booking_id) === String(selectedBooking));
      const rides = await sbGet('core2_rides', { booking_id: `eq.${selectedBooking}`, select: 'driver_id', limit: '1' });
      const driverId = rides?.[0]?.driver_id || null;
      await sbPost('core2_ratings', {
        customer_id: user.customer_id, booking_id: parseInt(selectedBooking),
        driver_id: driverId, rating_value: rating, review_text: comment || null,
        created_at: new Date().toISOString(),
      });
      setSuccess(true);
    } catch (e) { setError(e.message || 'Failed to submit.'); }
    setLoading(false);
  };

  const labels = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!'];

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <Link to="/passenger" style={{ fontSize: 22 }}><IconBack /></Link>
        <span style={{ fontWeight: 800, fontSize: 16 }}>Give Feedback</span>
        <div style={{ width: 36 }} />
      </div>
      <div className="mob-body">
        {success ? (
          <div style={{ textAlign: 'center', paddingTop: 40 }} className="slide-up">
            <div style={{ marginBottom: 0 }}><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#00A86B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div>
            <div style={{ fontWeight: 800, fontSize: 20, marginTop: 12, color: 'var(--g)' }}>Thank You!</div>
            <div style={{ fontSize: 14, color: 'var(--txt3)', marginTop: 8 }}>Your feedback has been submitted.</div>
            <Link to="/passenger" className="btn btn-primary" style={{ marginTop: 24, display: 'inline-flex' }}>Back to Home</Link>
          </div>
        ) : (
          <div className="mob-card slide-up">
            {error && <div className="alert alert-error">{error}</div>}
            <div className="form-group">
              <label className="form-label">Select Trip</label>
              <select className="form-select" value={selectedBooking} onChange={e => handleBookingSelect(e.target.value)}>
                <option value="">Choose a completed trip…</option>
                {completedTrips.map(b => <option key={b.booking_id} value={b.booking_id}>{b.booking_reference} — {b.booking_date}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Rating</label>
              <div style={{ display: 'flex', gap: 8, fontSize: 40 }}>
                {[1, 2, 3, 4, 5].map(s => (
                  <span key={s} style={{ cursor: 'pointer', color: (hover || rating) >= s ? '#F59E0B' : '#E2E8F0', transition: 'color .15s' }}
                    onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)} onClick={() => setRating(s)}>★</span>
                ))}
              </div>
              {rating > 0 && <div style={{ fontSize: 13, color: '#F59E0B', fontWeight: 700, marginTop: 4 }}>{labels[rating]}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Comment (Optional)</label>
              <textarea className="form-input" placeholder="Tell us about your experience…" value={comment} onChange={e => setComment(e.target.value)} rows={4} />
            </div>
            <button className="btn btn-primary btn-full" onClick={submit} disabled={loading || !rating || !selectedBooking}>
              {loading ? <><span className="spinner spinner-sm" /> Submitting…</> : 'Submit Feedback'}
            </button>
          </div>
        )}
      </div>
      <MobNav />
    </div>
  );
}

export function Ratings() {
  const { user } = useAuth();
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    sbGet('core2_ratings', { customer_id: `eq.${user.customer_id}`, select: 'rating_id,driver_id,rating_value,review_text,created_at', order: 'created_at.desc', limit: '100' })
      .then(async (rts) => {
        const dids = [...new Set((rts || []).map(r => r.driver_id).filter(Boolean))];
        let dmap = {};
        if (dids.length) {
          const drvs = await sbGet('core1_drivers', { core2_driver_id: `in.(${dids.join(',')})`, select: 'id,driver_name,core2_driver_id' });
          (drvs || []).forEach(d => { dmap[d.core2_driver_id] = d.driver_name; });
          if (!Object.keys(dmap).length) {
            const drvs2 = await sbGet('core1_drivers', { id: `in.(${dids.join(',')})`, select: 'id,driver_name' });
            (drvs2 || []).forEach(d => { dmap[d.id] = d.driver_name; });
          }
        }
        setRatings((rts || []).map(r => ({ ...r, driver_name: dmap[r.driver_id] || `Driver #${r.driver_id}` })));
        setLoading(false);
      });
  }, [user.customer_id]);

  const avg = ratings.length ? (ratings.reduce((s, r) => s + parseFloat(r.rating_value), 0) / ratings.length).toFixed(1) : 0;

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <Link to="/passenger" style={{ fontSize: 22 }}><IconBack /></Link>
        <span style={{ fontWeight: 800, fontSize: 16 }}>Rated Drivers</span>
        <div style={{ width: 36 }} />
      </div>
      <div className="mob-body">
        {ratings.length > 0 && (
          <div className="mob-hero slide-up" style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)' }}>Average Rating</div>
            <div style={{ fontSize: 42, fontWeight: 900, color: '#fff' }}>{avg} <svg width="32" height="32" viewBox="0 0 24 24" fill="#F59E0B" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)', marginTop: 4 }}>{ratings.length} reviews given</div>
          </div>
        )}
        {loading ? <div className="loading-center"><div className="spinner" /></div> : ratings.length === 0 ? (
          <div className="empty">
            <p>No ratings given yet.</p>
            <Link to="/passenger/feedback" className="btn btn-primary btn-sm" style={{ marginTop: 10, display: 'inline-flex' }}>Give Feedback</Link>
          </div>
        ) : ratings.map(r => (
          <div className="mob-card" key={r.rating_id} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{r.driver_name}</div>
              <div style={{ fontSize: 18, color: '#F59E0B' }}>{'★'.repeat(parseInt(r.rating_value))}{'☆'.repeat(5 - parseInt(r.rating_value))}</div>
            </div>
            {r.review_text && <div style={{ fontSize: 13, color: 'var(--txt2)', fontStyle: 'italic' }}>"{r.review_text}"</div>}
            <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 6 }}>{new Date(r.created_at).toLocaleDateString('en-PH')}</div>
          </div>
        ))}
      </div>
      <MobNav />
    </div>
  );
}
