import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { sbGet, peso, greeting } from '../../lib/supabase';

// SVG Icon components
const IconUser = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IconLogout = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const IconCar = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const IconBook = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const IconMap = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IconClock = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IconCard = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;
const IconStar = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const IconList = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IconHome = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IconLive = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="2"/><path d="M4.93 4.93a10 10 0 0 0 0 14.14"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M7.76 7.76a6 6 0 0 0 0 8.49"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/></svg>;

const STATUS_CLASS = { Pending: 'sp', Confirmed: 'sc', Completed: 'sk', Cancelled: 'sx', 'In Progress': 'si' };

export default function PassengerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const cid = user?.customer_id;
    if (!cid) return;
    const [bks, allBks] = await Promise.all([
      sbGet('core2_bookings', { customer_id: `eq.${cid}`, select: 'booking_id,booking_reference,booking_status,booking_date,total_amount,payment_status,created_at', order: 'created_at.desc', limit: '5' }),
      sbGet('core2_bookings', { customer_id: `eq.${cid}`, select: 'booking_id,booking_status,total_amount,payment_status', limit: '500' }),
    ]);
    const totalSpent = (allBks || []).filter(b => b.payment_status === 'Paid' || b.booking_status === 'Completed').reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
    const activeBooking = (allBks || []).find(b => b.booking_status === 'In Progress' || b.booking_status === 'Confirmed');
    setData({ recentBookings: bks || [], totalTrips: (allBks || []).length, completedTrips: (allBks || []).filter(b => b.booking_status === 'Completed').length, totalSpent, activeBooking });
    setLoading(false);
  }, [user?.customer_id]);

  useEffect(() => { load(); }, [load]);

  const greet = greeting();
  const quickActions = [
    { to: '/passenger/book', icon: <IconCar />, label: 'Book a Ride', bg: 'linear-gradient(135deg,#00D084,#00A86B)' },
    { to: '/passenger/trips', icon: <IconList />, label: 'My Trips', bg: 'linear-gradient(135deg,#60A5FA,#3B82F6)' },
    { to: '/passenger/tracking', icon: <IconLive />, label: 'Live Tracking', bg: 'linear-gradient(135deg,#A78BFA,#7C3AED)' },
    { to: '/passenger/history', icon: <IconClock />, label: 'History', bg: 'linear-gradient(135deg,#34D399,#059669)' },
    { to: '/passenger/payments', icon: <IconCard />, label: 'Payments', bg: 'linear-gradient(135deg,#F472B6,#DB2777)' },
    { to: '/passenger/feedback', icon: <IconStar />, label: 'Feedback', bg: 'linear-gradient(135deg,#FBBF24,#D97706)' },
  ];
  const navItems = [
    { to: '/passenger', icon: <IconHome />, label: 'Home' },
    { to: '/passenger/book', icon: <IconCar />, label: 'Book' },
    { to: '/passenger/trips', icon: <IconList />, label: 'Trips' },
    { to: '/passenger/profile', icon: <IconUser />, label: 'Profile' },
  ];

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <img src="/envirocab_logo.png" alt="EnviroCab" onError={e => e.target.style.display = 'none'} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/passenger/profile" className="mob-hbtn"><IconUser /></Link>
          <button className="mob-hbtn" onClick={() => { logout(); navigate('/login'); }}><IconLogout /></button>
        </div>
      </div>

      <div className="mob-body">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : (
          <>
            <div className="mob-hero slide-up">
              <div className="mob-hero-greet">{greet}</div>
              <div className="mob-hero-title">{user?.full_name?.split(' ')[0] || 'Passenger'}!</div>
              <div className="mob-hero-amount">{peso(data?.totalSpent || 0)}</div>
              <div className="mob-hero-label">Total Amount Spent</div>
              <div className="mob-hero-stats">
                <div className="mhs"><div className="mhs-v">{data?.totalTrips || 0}</div><div className="mhs-l">Total Trips</div></div>
                <div className="mhs"><div className="mhs-v">{data?.completedTrips || 0}</div><div className="mhs-l">Completed</div></div>
              </div>
            </div>

            {data?.activeBooking && (
              <Link to="/passenger/tracking" className="tracking-banner slide-up">
                <div style={{ fontSize: 28 }}><IconCar /></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, color: '#fff', fontSize: 15 }}>Your Ride is Active!</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,.85)' }}>{data.activeBooking.booking_reference}</div>
                  <div className="live-pill"><div className="live-dot" /> LIVE</div>
                </div>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.8)" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
              </Link>
            )}

            <div className="mob-card">
              <div className="mob-card-title">Quick Actions</div>
              <div className="mob-actions">
                {quickActions.map(a => (
                  <Link key={a.to} to={a.to} className="mqa">
                    <div className="mqa-ico" style={{ background: a.bg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{a.icon}</div>
                    <div className="mqa-lbl">{a.label}</div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mob-card">
              <div className="mob-card-title">Recent Bookings <Link to="/passenger/trips">See all →</Link></div>
              {!data?.recentBookings?.length ? (
                <div className="empty">
                  <p>No bookings yet. Book your first ride!</p>
                  <Link to="/passenger/book" className="btn btn-primary btn-sm" style={{ marginTop: 10, display: 'inline-flex' }}>Book Now</Link>
                </div>
              ) : data.recentBookings.map(b => (
                <div key={b.booking_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #F0F4F2' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: '#F0F9F5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00A86B' }}><IconCar /></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{b.booking_reference}</div>
                    <div style={{ fontSize: 11, color: '#7A9A8E', marginTop: 2 }}>{b.booking_date}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>₱{parseFloat(b.total_amount || 0).toLocaleString()}</div>
                    <span className={`pill ${STATUS_CLASS[b.booking_status] || 'sp'}`}>{b.booking_status}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <nav className="mob-nav">
        {navItems.map(n => (
          <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}>
            <div className="mn-ico">{n.icon}</div>
            <div className="mn-lbl">{n.label}</div>
          </Link>
        ))}
      </nav>
    </div>
  );
}
