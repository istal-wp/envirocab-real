import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AdminSidebar from '../../components/AdminSidebar';
import { useAuth } from '../../lib/AuthContext';
import { sbParallel, peso, greeting } from '../../lib/supabase';

const STATUS_CLASS = { Pending: 'sp', Confirmed: 'sc', Completed: 'sk', Cancelled: 'sx', 'In Progress': 'si' };
const COLORS = [['rgba(0,208,132,.12)','#00A86B'],['rgba(74,158,255,.12)','#4A9EFF'],['rgba(255,138,74,.12)','#FF8A4A'],['rgba(155,127,255,.12)','#9B7FFF'],['rgba(255,80,85,.12)','#FF5055']];

// SVG Icons
const IcoBell = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;
const IcoBook = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const IcoPay = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;
const IcoMap = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoBar = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
const IcoDoc = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
const IcoUsers = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IcoUser = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  const load = useCallback(async () => {
    const raw = await sbParallel({
      bookings_today: { table: 'core2_bookings', params: { booking_date: `eq.${today}`, booking_status: 'neq.Cancelled', select: 'booking_id,booking_status,total_amount,payment_status,created_at' } },
      bookings_yesterday: { table: 'core2_bookings', params: { booking_date: `eq.${yesterday}`, booking_status: 'neq.Cancelled', select: 'booking_id' } },
      all_bookings: { table: 'core2_bookings', params: { select: 'booking_id,booking_status,booking_reference,total_amount,payment_status,created_at,booking_date,customer_id,core2_customers(name)', order: 'created_at.desc' } },
      recent_bookings: { table: 'core2_bookings', params: { select: 'booking_reference,booking_status,total_amount,created_at,customer_id,core2_customers(name)', order: 'created_at.desc', limit: '5' } },
      payments_month: { table: 'core2_payment_authorization', params: { created_at: `gte.${monthAgo}T00:00:00`, payment_status: 'in.(Captured,Paid)', select: 'amount' } },
      customers: { table: 'core2_customers', params: { status: 'eq.Active', select: 'customer_id' } },
      rides_active: { table: 'core2_rides', params: { ride_status: 'in.(Accepted,In Progress)', select: 'ride_id' } },
      rides_today: { table: 'core2_rides', params: { start_time: `gte.${today}T00:00:00`, select: 'ride_id' } },
      ratings: { table: 'core2_ratings', params: { created_at: `gte.${monthAgo}T00:00:00`, select: 'rating_value' } },
      visitors: { table: 'administrative_walkin_visitors', params: { created_at: `gte.${monthAgo}T00:00:00`, select: 'id,status' } },
    });
    const todayEarnings = (raw.bookings_today || []).filter(b => b.payment_status === 'Paid').reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
    const totalBookings = (raw.bookings_today || []).length;
    const yb = (raw.bookings_yesterday || []).length;
    const bookingChange = yb > 0 ? Math.round((totalBookings - yb) / yb * 100) : 0;
    const all = raw.all_bookings || [];
    const pendingBookings = all.filter(b => b.booking_status === 'Pending').length;
    const confirmedBookings = all.filter(b => b.booking_status === 'Confirmed').length;
    const completedBookings = all.filter(b => b.booking_status === 'Completed' && b.booking_date >= weekAgo).length;
    const totalPayments = (raw.payments_month || []).reduce((s, p) => s + parseFloat(p.amount || 0), 0);
    const totalCustomers = (raw.customers || []).length;
    const activeTrips = (raw.rides_active || []).length;
    const todayTrips = (raw.rides_today || []).length;
    const ratings = raw.ratings || [];
    const avgRating = ratings.length > 0 ? ratings.reduce((s, r) => s + parseFloat(r.rating_value || 0), 0) / ratings.length : 0;
    const visitors = raw.visitors || [];
    const completedVisits = visitors.filter(v => v.status === 'Completed').length;
    const openIssues = visitors.filter(v => v.status === 'Checked In').length;
    const complianceRate = visitors.length > 0 ? Math.round(completedVisits / visitors.length * 100) : 0;
    const recentBookings = (raw.recent_bookings || []).map(b => ({ ...b, customer_name: b.core2_customers?.name || 'Guest' }));
    setData({ todayEarnings, totalBookings, bookingChange, pendingBookings, confirmedBookings, completedBookings, totalPayments, totalCustomers, activeTrips, todayTrips, avgRating, complianceRate, completedVisits, openIssues, sopTotal: visitors.length, recentBookings });
    setLoading(false);
  }, [today, yesterday, monthAgo, weekAgo]);

  useEffect(() => { load(); }, [load]);

  const greet = greeting();
  const userName = user?.full_name || 'Admin';
  const compRate = data?.complianceRate || 0;
  const circ = (2 * Math.PI * 46 * compRate / 100).toFixed(1);

  const modules = [
    { to: '/admin/bookings', ico: <IcoBook />, label: 'Booking System', sub: `${data?.pendingBookings || 0} pending`, bg: 'linear-gradient(135deg,#00D084,#007A4E)' },
    { to: '/admin/payments', ico: <IcoPay />, label: 'Payment & Fares', sub: `₱${((data?.totalPayments || 0) / 1000).toFixed(1)}K`, bg: 'linear-gradient(135deg,#60A5FA,#3B82F6)' },
    { to: '/admin/crm', ico: <IcoUsers />, label: 'CRM', sub: `${data?.totalCustomers || 0} customers`, bg: 'linear-gradient(135deg,#10B981,#059669)' },
    { to: '/admin/gps', ico: <IcoMap />, label: 'GPS Tracking', sub: `${data?.activeTrips || 0} active`, bg: 'linear-gradient(135deg,#C084FC,#A855F7)' },
    { to: '/admin/analytics', ico: <IcoBar />, label: 'Analytics & KPIs', sub: 'Performance', bg: 'linear-gradient(135deg,#FB923C,#F97316)' },
    { to: '/admin/sop', ico: <IcoDoc />, label: 'SOP Compliance', sub: `${compRate}% rate`, bg: 'linear-gradient(135deg,#F59E0B,#D97706)' },
  ];

  return (
    <div className="app-layout">
      <AdminSidebar pendingCount={data?.pendingBookings} activeTrips={data?.activeTrips} />
      <div className="main-wrap">
        <header className="topbar">
          <div className="tb-title">Dashboard</div>
          <div className="tb-date">{new Date().toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
          <div className="tb-sep" />
          <div style={{ position: 'relative' }}>
            <button style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--surf2)', border: '1px solid var(--bdr)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--txt2)' }}>
              <IcoBell />
              {data?.pendingBookings > 0 && <span style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: '50%', background: 'var(--red)', border: '2px solid #fff' }} />}
            </button>
          </div>
        </header>

        <div className="page-scroll">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <>
              <div className="g4">
                <div className="hero-card">
                  <div className="hc-greet">{greet}</div>
                  <div className="hc-name">{userName}</div>
                  <div className="hc-elabel">Today's Revenue</div>
                  <div className="hc-amount"><span style={{ fontSize: '.7em', fontWeight: 700, verticalAlign: 2 }}>₱</span>{data.todayEarnings.toLocaleString('en-PH', { minimumFractionDigits: 2 })}</div>
                  <div className="hc-stats">
                    <div className="hcs"><div className="hcs-v">{data.todayTrips}</div><div className="hcs-l">Rides Today</div></div>
                    <div className="hcs"><div className="hcs-v">{data.avgRating.toFixed(1)}★</div><div className="hcs-l">Rating</div></div>
                    <div className="hcs"><div className="hcs-v">{data.activeTrips}</div><div className="hcs-l">Active</div></div>
                  </div>
                </div>
                <div className="kpi fade-up">
                  <div className="kpi-top"><div className="kpi-ico" style={{ background: 'rgba(0,208,132,.12)', color: '#00A86B' }}><IcoBook /></div><div className={`kpi-trend ${data.bookingChange >= 0 ? 'tu' : 'td'}`}>{data.bookingChange >= 0 ? '↑' : '↓'}{Math.abs(data.bookingChange)}%</div></div>
                  <div className="kpi-val">{data.totalBookings}</div>
                  <div className="kpi-lbl">Bookings Today</div>
                </div>
                <div className="kpi fade-up">
                  <div className="kpi-top"><div className="kpi-ico" style={{ background: 'rgba(74,158,255,.12)', color: '#3B8EF0' }}><IcoPay /></div><div className="kpi-trend tn">30 days</div></div>
                  <div className="kpi-val"><span style={{ fontSize: '0.8em' }}>₱</span>{(data.totalPayments / 1000).toFixed(1)}K</div>
                  <div className="kpi-lbl">Payments Processed</div>
                </div>
                <div className="kpi fade-up">
                  <div className="kpi-top"><div className="kpi-ico" style={{ background: 'rgba(155,127,255,.12)', color: '#8B6FE8' }}><IcoUsers /></div><div className="kpi-trend tn">Active</div></div>
                  <div className="kpi-val">{data.totalCustomers}</div>
                  <div className="kpi-lbl">Customers</div>
                </div>
              </div>

              <div className="g3">
                <div className="panel fade-up">
                  <div className="panel-h">Quick Actions</div>
                  <div className="qa-grid">
                    <Link to="/admin/bookings" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#10B981,#059669)', display:'flex',alignItems:'center',justifyContent:'center',color:'#fff' }}><IcoBook /></div><div><div className="qa-t">New Booking</div><div className="qa-s">{data.pendingBookings} pending</div></div></Link>
                    <Link to="/admin/payments" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#60A5FA,#3B82F6)', display:'flex',alignItems:'center',justifyContent:'center',color:'#fff' }}><IcoPay /></div><div><div className="qa-t">Payments</div><div className="qa-s">₱{(data.totalPayments / 1000).toFixed(1)}K</div></div></Link>
                    <Link to="/admin/gps" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#C084FC,#A855F7)', display:'flex',alignItems:'center',justifyContent:'center',color:'#fff' }}><IcoMap /></div><div><div className="qa-t">GPS Track</div><div className="qa-s">{data.activeTrips} active</div></div></Link>
                    <Link to="/admin/analytics" className="qa"><div className="qa-ico" style={{ background: 'linear-gradient(135deg,#FB923C,#F97316)', display:'flex',alignItems:'center',justifyContent:'center',color:'#fff' }}><IcoBar /></div><div><div className="qa-t">Analytics</div><div className="qa-s">View reports</div></div></Link>
                  </div>
                  <div className="bstat-row">
                    <div className="bstat" style={{ background: 'rgba(255,202,74,.12)' }}><div className="bstat-v" style={{ color: '#9A6A00' }}>{data.pendingBookings}</div><div className="bstat-l" style={{ color: '#9A6A00' }}>Pending</div></div>
                    <div className="bstat" style={{ background: 'rgba(74,158,255,.12)' }}><div className="bstat-v" style={{ color: '#1460AA' }}>{data.confirmedBookings}</div><div className="bstat-l" style={{ color: '#1460AA' }}>Confirmed</div></div>
                    <div className="bstat" style={{ background: 'rgba(0,208,132,.12)' }}><div className="bstat-v" style={{ color: '#00A86B' }}>{data.completedBookings}</div><div className="bstat-l" style={{ color: '#00A86B' }}>Completed</div></div>
                  </div>
                </div>

                <div className="panel fade-up">
                  <div className="panel-h">Recent Bookings <Link to="/admin/bookings">View all →</Link></div>
                  <div className="act-list">
                    {data.recentBookings.length === 0 ? <div className="empty"><p>No recent bookings</p></div> :
                      data.recentBookings.map((b, i) => {
                        const [bg] = COLORS[i % COLORS.length];
                        return (
                          <div className="act" key={b.booking_reference}>
                            <div className="act-ico" style={{ background: bg, display:'flex',alignItems:'center',justifyContent:'center',color:'#00A86B' }}><IcoUser /></div>
                            <div className="act-info">
                              <div className="act-name trunc">{b.customer_name}</div>
                              <div className="act-meta">{b.booking_reference} <span className={`pill ${STATUS_CLASS[b.booking_status] || 'sp'}`}>{b.booking_status}</span></div>
                            </div>
                            <div className="act-amt">₱{parseFloat(b.total_amount || 0).toLocaleString()}</div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                <div className="panel fade-up">
                  <div className="panel-h">SOP Compliance</div>
                  <div className="ring-wrap">
                    <svg width="110" height="110" viewBox="0 0 110 110">
                      <circle cx="55" cy="55" r="46" fill="none" stroke="var(--bdr)" strokeWidth="10" />
                      <circle cx="55" cy="55" r="46" fill="none" stroke="url(#cg)" strokeWidth="10"
                        strokeDasharray={`${circ} 289`} strokeDashoffset="72" strokeLinecap="round" />
                      <defs><linearGradient id="cg" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#00D084" /><stop offset="100%" stopColor="#007A4E" /></linearGradient></defs>
                      <text x="55" y="50" textAnchor="middle" fontFamily="DM Sans,sans-serif" fontSize="18" fontWeight="800" fill="var(--txt)">{compRate}%</text>
                      <text x="55" y="64" textAnchor="middle" fontFamily="DM Sans,sans-serif" fontSize="10" fill="var(--txt3)">Score</text>
                    </svg>
                    <div className="ring-label">Visitor Compliance</div>
                    <div className="ring-sub">Last 30 days</div>
                  </div>
                  <div className="c-rows">
                    <div className="c-row"><div className="c-row-l"><div className="c-dot" style={{ background: 'var(--yellow)' }} />Total Visitors</div><div className="c-row-v">{data.sopTotal}</div></div>
                    <div className="c-row"><div className="c-row-l"><div className="c-dot" style={{ background: 'var(--red)' }} />Checked In</div><div className="c-row-v" style={{ color: data.openIssues > 0 ? 'var(--red)' : 'inherit' }}>{data.openIssues}</div></div>
                    <div className="c-row"><div className="c-row-l"><div className="c-dot" style={{ background: 'var(--g)' }} />Completed</div><div className="c-row-v">{data.completedVisits}</div></div>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 13 }}>Core Modules</div>
                <div className="g6">
                  {modules.map(m => (
                    <Link key={m.to} to={m.to} className="mod fade-up">
                      <div className="mod-ico" style={{ background: m.bg, display:'flex',alignItems:'center',justifyContent:'center',color:'#fff' }}>{m.ico}</div>
                      <div className="mod-t">{m.label}</div>
                      <div className="mod-s">{m.sub}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
