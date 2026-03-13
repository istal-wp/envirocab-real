import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { sbGet, sbPost, sbPatch } from '../../lib/supabase';

const IcoBook = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const IcoCheck = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoBar = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
const IcoAlert = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const SOP_ICONS = { book: <IcoBook />, check: <IcoCheck />, bar: <IcoBar />, alert: <IcoAlert /> };

const SEV_CLASS = { Critical: 'sx', High: 'sx', Medium: 'sp', Low: 'sk' };
const STATUS_CLASS = { Open: 'sx', 'Under Review': 'sp', Resolved: 'sk', Closed: 'sk', 'Pending Review': 'sc' };

export default function SOPCompliance() {
  const [reports, setReports] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [tab, setTab] = useState('reports');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sevFilter, setSevFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [showAddVisitor, setShowAddVisitor] = useState(false);
  const [visitorForm, setVisitorForm] = useState({ visitor_name: '', purpose: '', contact_number: '', company: '' });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [rpts, vis] = await Promise.all([
      sbGet('core2_reports', { select: 'report_id,report_type,severity,status,description,reported_at,resolved_at,driver_id,customer_id,ride_id,booking_id', order: 'reported_at.desc', limit: '200' }),
      sbGet('administrative_walkin_visitors', { select: 'id,visitor_name,purpose,status,check_in_time,check_out_time,contact_number,company,created_at', order: 'created_at.desc', limit: '200' }),
    ]);
    setReports(rpts); setVisitors(vis); setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateReport = async (id, status) => {
    await sbPatch('core2_reports', { report_id: `eq.${id}` }, { status, ...(status === 'Resolved' ? { resolved_at: new Date().toISOString() } : {}) });
    setSelected(null); load();
  };

  const updateVisitor = async (id, status) => {
    const patch = { status };
    if (status === 'Checked Out') patch.check_out_time = new Date().toISOString();
    await sbPatch('administrative_walkin_visitors', { id: `eq.${id}` }, patch);
    load();
  };

  const addVisitor = async () => {
    if (!visitorForm.visitor_name || !visitorForm.purpose) { setMsg('Name and purpose are required.'); return; }
    await sbPost('administrative_walkin_visitors', { ...visitorForm, status: 'Checked In', check_in_time: new Date().toISOString() });
    setShowAddVisitor(false); setVisitorForm({ visitor_name: '', purpose: '', contact_number: '', company: '' });
    setMsg('Visitor logged!'); load(); setTimeout(() => setMsg(''), 3000);
  };

  const critical = reports.filter(r => r.severity === 'Critical').length;
  const open = reports.filter(r => r.status === 'Open' || r.status === 'Under Review').length;
  const resolved = reports.filter(r => r.status === 'Resolved' || r.status === 'Closed').length;
  const checkedIn = visitors.filter(v => v.status === 'Checked In').length;
  const compRate = visitors.length > 0 ? Math.round(visitors.filter(v => v.status === 'Completed' || v.status === 'Checked Out').length / visitors.length * 100) : 0;

  const filteredReports = reports.filter(r =>
    (sevFilter === 'all' || r.severity === sevFilter) &&
    (!search || r.report_type?.toLowerCase().includes(search.toLowerCase()) || r.description?.toLowerCase().includes(search.toLowerCase()))
  );
  const filteredVis = visitors.filter(v => !search || v.visitor_name?.toLowerCase().includes(search.toLowerCase()) || v.purpose?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app-layout">
      <AdminSidebar />
      <div className="main-wrap">
        <header className="topbar"><div className="tb-title">SOP Compliance</div></header>
        <div className="page-scroll">
          {msg && <div className="alert alert-success">{msg}</div>}
          <div className="g4">
            {[
              { label: 'Critical Issues', val: critical, icon: 'alert', color: 'var(--red)' },
              { label: 'Open Reports', val: open, icon: 'book', color: 'var(--yellow)' },
              { label: 'Resolved', val: resolved, icon: 'check', color: '#10B981' },
              { label: 'Compliance Rate', val: `${compRate}%`, icon: 'bar', color: 'var(--g)' },
            ].map(s => (
              <div className="kpi" key={s.label}>
                <div style={{ fontSize: 26 }}>{SOP_ICONS[s.icon]}</div>
                <div className="kpi-val" style={{ color: s.color, fontSize: 28 }}>{s.val}</div>
                <div className="kpi-lbl">{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
            <button className={`btn btn-sm ${tab === 'reports' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('reports')}>Incident Reports ({reports.length})</button>
            <button className={`btn btn-sm ${tab === 'visitors' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('visitors')}>Walk-in Visitors ({visitors.length})</button>
          </div>

          <div className="panel">
            <div className="search-row">
              <input className="search-input" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
              {tab === 'reports' && (
                <select className="filter-sel" value={sevFilter} onChange={e => setSevFilter(e.target.value)}>
                  <option value="all">All Severity</option>
                  {['Critical', 'High', 'Medium', 'Low'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              )}
              {tab === 'visitors' && <button className="btn btn-primary btn-sm" onClick={() => setShowAddVisitor(true)}>+ Log Visitor</button>}
              <button className="btn btn-secondary btn-sm" onClick={load}>↺ Refresh</button>
            </div>
            {loading ? <div className="loading-center"><div className="spinner" /></div> : (
              <>
                {tab === 'reports' && (
                  <div className="tbl-wrap">
                    <table>
                      <thead><tr><th>Type</th><th>Severity</th><th>Status</th><th>Description</th><th>Reported</th><th>Actions</th></tr></thead>
                      <tbody>
                        {filteredReports.length === 0 && <tr><td colSpan="6" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No reports found.</td></tr>}
                        {filteredReports.map(r => (
                          <tr key={r.report_id}>
                            <td><strong>{r.report_type}</strong></td>
                            <td><span className={`pill ${SEV_CLASS[r.severity] || 'sp'}`}>{r.severity}</span></td>
                            <td><span className={`pill ${STATUS_CLASS[r.status] || 'sp'}`}>{r.status}</span></td>
                            <td style={{ maxWidth: 200 }} className="trunc">{r.description || '—'}</td>
                            <td style={{ fontSize: 11, color: 'var(--txt3)' }}>{r.reported_at ? new Date(r.reported_at).toLocaleDateString('en-PH') : '—'}</td>
                            <td><button className="btn btn-secondary btn-sm" onClick={() => setSelected(r)}>Manage</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {tab === 'visitors' && (
                  <div className="tbl-wrap">
                    <table>
                      <thead><tr><th>Name</th><th>Company</th><th>Purpose</th><th>Contact</th><th>Status</th><th>Check-in</th><th>Actions</th></tr></thead>
                      <tbody>
                        {filteredVis.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No visitors found.</td></tr>}
                        {filteredVis.map(v => (
                          <tr key={v.id}>
                            <td><strong>{v.visitor_name}</strong></td>
                            <td>{v.company || '—'}</td>
                            <td>{v.purpose}</td>
                            <td>{v.contact_number || '—'}</td>
                            <td><span className={`pill ${v.status === 'Checked In' ? 'sc' : v.status === 'Completed' || v.status === 'Checked Out' ? 'sk' : 'sp'}`}>{v.status}</span></td>
                            <td style={{ fontSize: 11, color: 'var(--txt3)' }}>{v.check_in_time ? new Date(v.check_in_time).toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : '—'}</td>
                            <td>
                              {v.status === 'Checked In' && (
                                <button className="btn btn-primary btn-sm" onClick={() => updateVisitor(v.id, 'Checked Out')}>Check Out</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>

          {selected && (
            <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
              <div className="modal">
                <div className="modal-title">Report #{selected.report_id} <button className="modal-close" onClick={() => setSelected(null)}>✕</button></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                  {[['Type', selected.report_type], ['Severity', selected.severity], ['Status', selected.status], ['Reported', selected.reported_at ? new Date(selected.reported_at).toLocaleDateString('en-PH') : '—'], ['Description', selected.description]].map(([k, v]) => v ? (
                    <div key={k}><div style={{ fontSize: 11, color: 'var(--txt3)' }}>{k}</div><div style={{ fontWeight: 600, fontSize: 13 }}>{v}</div></div>
                  ) : null)}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['Under Review', 'Resolved', 'Closed'].filter(s => s !== selected.status).map(s => (
                    <button key={s} className={`btn btn-sm ${s === 'Resolved' || s === 'Closed' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => updateReport(selected.report_id, s)}>{s}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {showAddVisitor && (
            <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowAddVisitor(false)}>
              <div className="modal">
                <div className="modal-title">Log Walk-in Visitor <button className="modal-close" onClick={() => setShowAddVisitor(false)}>✕</button></div>
                {[['visitor_name', 'Full Name', 'text'], ['company', 'Company', 'text'], ['purpose', 'Purpose of Visit', 'text'], ['contact_number', 'Contact Number', 'tel']].map(([key, label, type]) => (
                  <div className="form-group" key={key}>
                    <label className="form-label">{label}</label>
                    <input className="form-input" type={type} value={visitorForm[key]} onChange={e => setVisitorForm(p => ({ ...p, [key]: e.target.value }))} />
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary" onClick={addVisitor}>Log Visitor</button>
                  <button className="btn btn-secondary" onClick={() => setShowAddVisitor(false)}>Cancel</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
