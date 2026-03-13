import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: <HomeIcon />, exact: true },
  { to: '/admin/bookings', label: 'Booking System', icon: <BookIcon /> },
  { to: '/admin/payments', label: 'Payment & Fares', icon: <PayIcon /> },
  { to: '/admin/crm', label: 'CRM', icon: <CrmIcon /> },
  { to: '/admin/gps', label: 'GPS Tracking', icon: <GpsIcon /> },
];
const nav2 = [
  { to: '/admin/analytics', label: 'Analytics & KPIs', icon: <BarIcon /> },
  { to: '/admin/sop', label: 'SOP Compliance', icon: <DocIcon /> },
];

export default function AdminSidebar({ pendingCount = 0, activeTrips = 0 }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initial = (user?.full_name || 'A')[0].toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sb-logo">
        <img src="/envirocab_logo.png" alt="EnviroCab" onError={e => e.target.style.display = 'none'} />
        <span className="sb-brand">Enviro<span>Cab</span></span>
      </div>
      <nav className="sb-nav">
        <div className="sb-label">Main</div>
        {nav.map(n => (
          <NavLink key={n.to} to={n.to} end={n.exact} className={({ isActive }) => `sb-item${isActive ? ' active' : ''}`}>
            <div className="sb-icon">{n.icon}</div>
            <span>{n.label}</span>
            {n.to === '/admin/bookings' && pendingCount > 0 && <span className="sb-badge">{pendingCount}</span>}
            {n.to === '/admin/gps' && activeTrips > 0 && <span className="sb-badge">{activeTrips}</span>}
          </NavLink>
        ))}
        <div className="sb-label">Analytics</div>
        {nav2.map(n => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `sb-item${isActive ? ' active' : ''}`}>
            <div className="sb-icon">{n.icon}</div>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sb-foot">
        <div className="sb-avatar">{initial}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="sb-uname trunc">{user?.full_name || 'Admin'}</div>
          <div className="sb-urole">Administrator</div>
        </div>
        <button className="sb-logout" title="Logout" onClick={() => { logout(); navigate('/login'); }}>
          <LogoutIcon />
        </button>
      </div>
    </aside>
  );
}

function HomeIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>; }
function BookIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>; }
function PayIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>; }
function CrmIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>; }
function GpsIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>; }
function BarIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>; }
function DocIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>; }
function LogoutIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>; }
