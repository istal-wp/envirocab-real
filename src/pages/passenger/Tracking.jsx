import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { sbGet } from '../../lib/supabase';

const IcoBack = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoHome = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IcoCar = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const IcoList = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IcoUser = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IcoMap = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoPhone = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.58 3.4 2 2 0 0 1 3.54 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.54a16 16 0 0 0 6.09 6.09l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;
const IcoRefresh = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;
const IcoClock = () => <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--txt3)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;

export default function Tracking() {
  const { user } = useAuth();
  const [activeRide, setActiveRide] = useState(null);
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef(null);

  const load = async () => {
    const bks = await sbGet('core2_bookings', { customer_id: `eq.${user.customer_id}`, booking_status: 'in.(Confirmed,In Progress)', select: 'booking_id,booking_reference,booking_status,booking_date', order: 'created_at.desc', limit: '1' });
    if (bks.length) {
      const bk = bks[0];
      setActiveRide(bk);
      const rides = await sbGet('core2_rides', { booking_id: `eq.${bk.booking_id}`, select: 'ride_id,driver_id,start_location,end_location,ride_status', limit: '1' });
      if (rides.length && rides[0].driver_id) {
        const drvs = await sbGet('core1_drivers', { core2_driver_id: `eq.${rides[0].driver_id}`, select: 'id,driver_name,phone,current_lat,current_lng,location_updated_at,status', limit: '1' });
        if (drvs.length) setDriver({ ...drvs[0], ...rides[0] });
        else {
          const drvs2 = await sbGet('core1_drivers', { id: `eq.${rides[0].driver_id}`, select: 'id,driver_name,phone,current_lat,current_lng,location_updated_at', limit: '1' });
          if (drvs2.length) setDriver({ ...drvs2[0], ...rides[0] });
        }
      }
    } else setActiveRide(null);
    setLoading(false);
  };

  useEffect(() => {
    load();
    timerRef.current = setInterval(load, 10000);
    return () => clearInterval(timerRef.current);
  }, []);

  return (
    <div className="mob-layout">
      <div className="mob-header"><Link to="/passenger"><IcoBack /></Link><span style={{ fontWeight: 800, fontSize: 16 }}>Live Tracking</span><button style={{ fontSize: 11, padding: '4px 10px', borderRadius: 8, background: 'rgba(0,208,132,.1)', color: 'var(--g)', border: 'none', fontWeight: 700, cursor: 'pointer' }} onClick={load}></button></div>
      <div className="mob-body">
        {loading ? <div className="loading-center"><div className="spinner" /></div> : !activeRide ? (
          <div style={{ textAlign: 'center', paddingTop: 60 }}>
            <div style={{ marginBottom: 16, display:"flex", justifyContent:"center", color:"var(--txt3)" }}><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
            <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>No Active Ride</div>
            <div style={{ color: 'var(--txt3)', fontSize: 14, marginBottom: 24 }}>You don't have any active or confirmed bookings right now.</div>
            <Link to="/passenger/book" className="btn btn-primary">Book a Ride</Link>
          </div>
        ) : (
          <>
            <div className="mob-hero slide-up" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{ color: "var(--g)" }}><IcoCar /></div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: '#fff' }}>Your Ride Is {activeRide.booking_status}!</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,.8)' }}>{activeRide.booking_reference}</div>
                </div>
                <div className="live-pill" style={{ marginLeft: 'auto' }}><div className="live-dot" /> LIVE</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {[['Status', activeRide.booking_status], ['Date', activeRide.booking_date]].map(([k, v]) => (
                  <div key={k} className="mhs" style={{ textAlign: 'left', padding: '10px 14px' }}>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,.7)', marginBottom: 2 }}>{k}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#fff' }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>

            {driver ? (
              <div className="mob-card slide-up">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                  <div style={{ width: 54, height: 54, borderRadius: 16, background: 'linear-gradient(135deg,var(--g),var(--gd))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><IcoUser /></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{driver.driver_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--txt3)' }}>Your Driver</div>
                  </div>
                  <a href={`tel:${driver.phone}`} className="btn btn-primary btn-sm" style={{display:'inline-flex',alignItems:'center',gap:6}}>< IcoPhone /> Call</a>
                </div>
                {[['From', driver.start_location], ['To', driver.end_location]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: k === 'From' ? 'var(--g)' : 'var(--red)', marginTop: 5, flexShrink: 0 }} />
                    <div><div style={{ fontSize: 11, color: 'var(--txt3)', fontWeight: 600 }}>{k}</div><div style={{ fontSize: 13, fontWeight: 600 }}>{v}</div></div>
                  </div>
                ))}
                {driver.current_lat && driver.current_lng ? (
                  <a href={`https://maps.google.com/?q=${driver.current_lat},${driver.current_lng}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-full" style={{ marginTop: 10 }}>Open Driver Location in Maps</a>
                ) : (
                  <div style={{ padding: 16, background: 'var(--surf2)', borderRadius: 12, textAlign: 'center', marginTop: 10, fontSize: 13, color: 'var(--txt3)' }}>Driver GPS location updating…</div>
                )}
              </div>
            ) : (
              <div className="mob-card" style={{ textAlign: 'center', padding: 30 }}>
                <div style={{ marginBottom: 10 }}><IcoClock /></div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>Waiting for Driver</div>
                <div style={{ fontSize: 13, color: 'var(--txt3)' }}>Your booking is confirmed. A driver will be assigned shortly.</div>
              </div>
            )}

            <div style={{ fontSize: 11, color: 'var(--txt3)', textAlign: 'center', marginTop: 8 }}>Auto-refreshing every 10 seconds</div>
          </>
        )}
      </div>
      <nav className="mob-nav">
        {[{ to: '/passenger', icon: <IcoHome />, label: 'Home' }, { to: '/passenger/book', icon: <IcoCar />, label: 'Book' }, { to: '/passenger/trips', icon: <IcoList />, label: 'Trips' }, { to: '/passenger/profile', icon: <IcoUser />, label: 'Profile' }].map(n => (
          <Link key={n.to} to={n.to} className={`mn ${location.pathname === n.to ? 'active' : ''}`}><div className="mn-ico">{n.icon}</div><div className="mn-lbl">{n.label}</div></Link>
        ))}
      </nav>
    </div>
  );
}
