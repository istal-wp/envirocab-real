import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { sbGet, peso } from '../../lib/supabase';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, CartesianGrid, Legend } from 'recharts';

const COLORS_PIE = ['#00D084','#3B8EF0','#8B6FE8','#F07830','#E84040','#E8A020'];
const IcoPeso = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
const IcoBook = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const IcoCheck = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoX = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const STAT_ICONS = { peso: <IcoPeso />, book: <IcoBook />, check: <IcoCheck />, xmark: <IcoX /> };


export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState(30);
  const [drivers, setDrivers] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    const fromDate = new Date(Date.now() - range * 86400000).toISOString().slice(0, 10);
    const today = new Date().toISOString().slice(0, 10);

    const [bks, rides, ratings, svcs] = await Promise.all([
      sbGet('core2_bookings', { select: 'booking_id,booking_date,booking_status,payment_status,total_amount,service_id,customer_id', booking_date: `gte.${fromDate}`, order: 'booking_date.asc', limit: '1000' }),
      sbGet('core2_rides', { select: 'ride_id,driver_id,booking_id,ride_status,created_at', created_at: `gte.${fromDate}T00:00:00`, limit: '1000' }),
      sbGet('core2_ratings', { select: 'driver_id,rating_value,created_at', created_at: `gte.${fromDate}T00:00:00`, limit: '1000' }),
      sbGet('core2_services', { select: 'service_id,service_name', limit: '100' }),
    ]);

    // Daily revenue
    const byDate = {};
    bks.forEach(b => {
      if (b.booking_status !== 'Completed') return;
      const d = b.booking_date?.slice(0, 10);
      if (d) { byDate[d] = (byDate[d] || 0) + parseFloat(b.total_amount || 0); }
    });
    const dailyRevenue = Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).map(([d, r]) => ({ d: d.slice(5), r: parseFloat(r.toFixed(2)) }));

    // Stats
    const total = bks.length;
    const completed = bks.filter(b => b.booking_status === 'Completed').length;
    const cancelled = bks.filter(b => b.booking_status === 'Cancelled').length;
    const revenue = bks.filter(b => b.booking_status === 'Completed').reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);
    const compRate = total > 0 ? (completed / total * 100).toFixed(1) : 0;
    const cancRate = total > 0 ? (cancelled / total * 100).toFixed(1) : 0;

    // Service breakdown
    const svcMap = Object.fromEntries(svcs.map(s => [s.service_id, s.service_name]));
    const byService = {};
    bks.filter(b => b.booking_status === 'Completed').forEach(b => {
      const name = svcMap[b.service_id] || `Service #${b.service_id}`;
      byService[name] = (byService[name] || 0) + parseFloat(b.total_amount || 0);
    });
    const serviceBreakdown = Object.entries(byService).sort(([, a], [, b]) => b - a).slice(0, 6).map(([name, amt]) => ({ name, amt: parseFloat(amt.toFixed(2)) }));

    // Driver leaderboard
    const driverStats = {};
    const earnMap = Object.fromEntries(bks.filter(b => b.booking_status === 'Completed').map(b => [b.booking_id, parseFloat(b.total_amount || 0)]));
    rides.forEach(r => {
      const did = r.driver_id;
      if (!did) return;
      if (!driverStats[did]) driverStats[did] = { trips: 0, completed: 0, revenue: 0 };
      driverStats[did].trips++;
      if (r.ride_status === 'Completed') { driverStats[did].completed++; driverStats[did].revenue += earnMap[r.booking_id] || 0; }
    });
    const ratMap = {};
    ratings.forEach(r => { const d = r.driver_id; if (!ratMap[d]) ratMap[d] = { s: 0, c: 0 }; ratMap[d].s += parseFloat(r.rating_value); ratMap[d].c++; });

    const driverIds = Object.keys(driverStats).map(Number);
    let drvNames = {};
    if (driverIds.length) {
      const drvsRaw = await sbGet('core1_drivers', { select: 'id,driver_name,core2_driver_id', core2_driver_id: `in.(${driverIds.join(',')})`, limit: '100' });
      drvsRaw.forEach(d => { drvNames[d.core2_driver_id] = d.driver_name; });
      if (!drvsRaw.length) {
        const drvsRaw2 = await sbGet('core1_drivers', { select: 'id,driver_name', id: `in.(${driverIds.join(',')})`, limit: '100' });
        drvsRaw2.forEach(d => { drvNames[d.id] = d.driver_name; });
      }
    }

    const leaderboard = Object.entries(driverStats).map(([did, st]) => ({
      name: drvNames[did] || `Driver #${did}`,
      trips: st.trips, completed: st.completed, revenue: st.revenue,
      rating: ratMap[did] ? (ratMap[did].s / ratMap[did].c).toFixed(1) : 0,
      compRate: st.trips > 0 ? Math.round(st.completed / st.trips * 100) : 0
    })).sort((a, b) => b.revenue - a.revenue).slice(0, 10);

    setData({ dailyRevenue, total, completed, cancelled, revenue, compRate, cancRate, serviceBreakdown });
    setDrivers(leaderboard); setLoading(false);
  }, [range]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="app-layout">
      <AdminSidebar />
      <div className="main-wrap">
        <header className="topbar">
          <div className="tb-title">Analytics & KPIs</div>
          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
            {[7, 14, 30, 90].map(d => <button key={d} className={`btn btn-sm ${range === d ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setRange(d)}>Last {d}d</button>)}
          </div>
        </header>
        <div className="page-scroll">
          {loading ? <div className="loading-center"><div className="spinner" /></div> : (
            <>
              <div className="g4">
                {[
                  { label: 'Total Revenue', val: peso(data.revenue), icon: 'peso', color: 'var(--g)' },
                  { label: 'Total Bookings', val: data.total, icon: 'book', color: 'var(--blue)' },
                  { label: 'Completion Rate', val: `${data.compRate}%`, icon: 'check', color: '#10B981' },
                  { label: 'Cancellation Rate', val: `${data.cancRate}%`, icon: 'xmark', color: 'var(--red)' },
                ].map(s => (
                  <div className="kpi" key={s.label}>
                    <div className="kpi-ico" style={{ background: 'var(--surf2)', fontSize: 22, width: 40, height: 40, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{STAT_ICONS[s.icon]}</div>
                    <div className="kpi-val" style={{ fontSize: 26, color: s.color }}>{s.val}</div>
                    <div className="kpi-lbl">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="g2">
                <div className="panel">
                  <div className="panel-h">Daily Revenue (₱)</div>
                  {data.dailyRevenue.length === 0 ? <div className="empty"><p>No revenue data</p></div> : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={data.dailyRevenue}><CartesianGrid strokeDasharray="3 3" stroke="var(--bdr)" /><XAxis dataKey="d" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip formatter={v => [`₱${v.toLocaleString()}`, 'Revenue']} /><Bar dataKey="r" fill="#00D084" radius={[4, 4, 0, 0]} /></BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <div className="panel">
                  <div className="panel-h">Revenue by Service</div>
                  {data.serviceBreakdown.length === 0 ? <div className="empty"><p>No service data</p></div> : (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart><Pie data={data.serviceBreakdown} dataKey="amt" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name.slice(0, 10)}: ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        {data.serviceBreakdown.map((_, i) => <Cell key={i} fill={COLORS_PIE[i % COLORS_PIE.length]} />)}
                      </Pie><Tooltip formatter={v => [`₱${v.toLocaleString()}`, 'Revenue']} /></PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="panel">
                <div className="panel-h">Driver Leaderboard</div>
                <div className="tbl-wrap">
                  <table>
                    <thead><tr><th>#</th><th>Driver</th><th>Trips</th><th>Completed</th><th>Comp Rate</th><th>Revenue</th><th>Rating</th></tr></thead>
                    <tbody>
                      {drivers.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No driver data.</td></tr>}
                      {drivers.map((d, i) => (
                        <tr key={i}>
                          <td><strong style={{ color: i === 0 ? '#F59E0B' : i === 1 ? '#9CA3AF' : i === 2 ? '#CD7C2F' : 'var(--txt3)' }}>{i === 0 ? '#1' : i === 1 ? '#2' : i === 2 ? '#3' : `#${i + 1}`}</strong></td>
                          <td><strong>{d.name}</strong></td>
                          <td>{d.trips}</td>
                          <td>{d.completed}</td>
                          <td><span style={{ color: d.compRate >= 80 ? '#10B981' : d.compRate >= 60 ? '#F59E0B' : '#EF4444', fontWeight: 700 }}>{d.compRate}%</span></td>
                          <td><strong>{peso(d.revenue)}</strong></td>
                          <td>{d.rating > 0 ? <span style={{display:'inline-flex',alignItems:'center',gap:3}}>{d.rating} <svg width="12" height="12" viewBox="0 0 24 24" fill="#F59E0B"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></span> : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
