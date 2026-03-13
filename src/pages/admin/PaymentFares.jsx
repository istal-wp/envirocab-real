import { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '../../components/AdminSidebar';
import { sbGet, sbPatch, peso } from '../../lib/supabase';

const IcoPeso = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;

const PAY_STATUS = { Captured: 'sk', Paid: 'sk', Pending: 'sp', Unpaid: 'sx', Partial: 'si', Refunded: 'sc' };

export default function PaymentFares() {
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [fares, setFares] = useState([]);
  const [tab, setTab] = useState('payments');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [pays, bks, svcs] = await Promise.all([
      sbGet('core2_payment_authorization', { select: 'payment_auth_id,booking_id,amount,payment_method,payment_status,created_at,updated_at', order: 'created_at.desc', limit: '200' }),
      sbGet('core2_bookings', { select: 'booking_id,booking_reference,total_amount,payment_status,booking_status,customer_id,core2_customers(name)', order: 'created_at.desc', limit: '200' }),
      sbGet('core2_services', { select: 'service_id,service_name,service_category,unit_price,description,status' }),
    ]);
    // map booking ref onto payments
    const bMap = Object.fromEntries(bks.map(b => [b.booking_id, b]));
    pays.forEach(p => { const b = bMap[p.booking_id] || {}; p.booking_reference = b.booking_reference || '—'; p.customer_name = b.core2_customers?.name || 'Guest'; });
    setPayments(pays); setBookings(bks); setFares(svcs); setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updatePayment = async (id, status) => {
    const ok = await sbPatch('core2_payment_authorization', { payment_auth_id: `eq.${id}` }, { payment_status: status, updated_at: new Date().toISOString() });
    if (ok) { setMsg('Payment updated!'); load(); setTimeout(() => setMsg(''), 3000); setSelected(null); }
  };

  const totalRevenue = payments.filter(p => p.payment_status === 'Captured' || p.payment_status === 'Paid').reduce((s, p) => s + parseFloat(p.amount || 0), 0);

  const filteredPays = payments.filter(p => !search || p.booking_reference?.toLowerCase().includes(search.toLowerCase()) || p.customer_name?.toLowerCase().includes(search.toLowerCase()));
  const filteredBks = bookings.filter(b => !search || b.booking_reference?.toLowerCase().includes(search.toLowerCase()) || b.core2_customers?.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="app-layout">
      <AdminSidebar />
      <div className="main-wrap">
        <header className="topbar"><div className="tb-title">Payment & Fares</div></header>
        <div className="page-scroll">
          {msg && <div className="alert alert-success">{msg}</div>}

          {/* Summary */}
          <div className="g4">
            {[
              { label: 'Total Revenue', val: peso(totalRevenue), color: 'var(--g)', bg: 'rgba(0,208,132,.1)' },
              { label: 'Captured Payments', val: payments.filter(p => p.payment_status === 'Captured' || p.payment_status === 'Paid').length, color: '#10B981', bg: 'rgba(16,185,129,.1)' },
              { label: 'Pending Payments', val: payments.filter(p => p.payment_status === 'Pending').length, color: '#F59E0B', bg: 'rgba(245,158,11,.1)' },
              { label: 'Services Listed', val: fares.length, color: 'var(--blue)', bg: 'rgba(59,142,240,.1)' },
            ].map(s => (
              <div className="kpi" key={s.label}>
                <div className="kpi-ico" style={{ background: s.bg, fontSize: 20, width: 40, height: 40, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcoPeso /></div>
                <div className="kpi-val" style={{ fontSize: 24, color: s.color }}>{s.val}</div>
                <div className="kpi-lbl">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
            {['payments', 'bookings', 'fares'].map(t => (
              <button key={t} className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>{t}</button>
            ))}
          </div>

          <div className="panel">
            <div className="search-row">
              <input className="search-input" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
              <button className="btn btn-secondary btn-sm" onClick={load}>↺ Refresh</button>
            </div>
            {loading ? <div className="loading-center"><div className="spinner" /></div> : (
              <>
                {tab === 'payments' && (
                  <div className="tbl-wrap">
                    <table>
                      <thead><tr><th>Booking Ref</th><th>Customer</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th><th>Action</th></tr></thead>
                      <tbody>
                        {filteredPays.length === 0 && <tr><td colSpan="7" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No payments found.</td></tr>}
                        {filteredPays.map(p => (
                          <tr key={p.payment_auth_id}>
                            <td><strong>{p.booking_reference}</strong></td>
                            <td>{p.customer_name}</td>
                            <td><strong>{peso(p.amount)}</strong></td>
                            <td>{p.payment_method || 'Cash'}</td>
                            <td><span className={`pill ${PAY_STATUS[p.payment_status] || 'sp'}`}>{p.payment_status}</span></td>
                            <td style={{ fontSize: 12, color: 'var(--txt3)' }}>{new Date(p.created_at).toLocaleDateString('en-PH')}</td>
                            <td><button className="btn btn-secondary btn-sm" onClick={() => setSelected(p)}>Update</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {tab === 'bookings' && (
                  <div className="tbl-wrap">
                    <table>
                      <thead><tr><th>Reference</th><th>Customer</th><th>Amount</th><th>Booking Status</th><th>Payment Status</th></tr></thead>
                      <tbody>
                        {filteredBks.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No bookings found.</td></tr>}
                        {filteredBks.map(b => (
                          <tr key={b.booking_id}>
                            <td><strong>{b.booking_reference}</strong></td>
                            <td>{b.core2_customers?.name || 'Guest'}</td>
                            <td><strong>{peso(b.total_amount)}</strong></td>
                            <td><span className={`pill ${b.booking_status === 'Completed' ? 'sk' : b.booking_status === 'Cancelled' ? 'sx' : b.booking_status === 'Pending' ? 'sp' : 'sc'}`}>{b.booking_status}</span></td>
                            <td><span style={{ fontWeight: 600, fontSize: 12, color: b.payment_status === 'Paid' ? '#10B981' : '#F59E0B' }}>{b.payment_status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {tab === 'fares' && (
                  <div className="tbl-wrap">
                    <table>
                      <thead><tr><th>Service Name</th><th>Category</th><th>Unit Price</th><th>Status</th><th>Description</th></tr></thead>
                      <tbody>
                        {fares.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', padding: 24, color: 'var(--txt3)' }}>No services found.</td></tr>}
                        {fares.map(s => (
                          <tr key={s.service_id}>
                            <td><strong>{s.service_name}</strong></td>
                            <td>{s.service_category || '—'}</td>
                            <td><strong>{peso(s.unit_price)}</strong></td>
                            <td><span className={`pill ${s.status === 'Active' ? 'sk' : 'sx'}`}>{s.status}</span></td>
                            <td style={{ fontSize: 12, color: 'var(--txt3)', maxWidth: 200 }} className="trunc">{s.description || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Update Payment Modal */}
          {selected && (
            <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
              <div className="modal">
                <div className="modal-title">Update Payment <button className="modal-close" onClick={() => setSelected(null)}>✕</button></div>
                <div style={{ marginBottom: 16 }}><strong>Booking:</strong> {selected.booking_reference} | <strong>Amount:</strong> {peso(selected.amount)}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['Pending', 'Captured', 'Paid', 'Refunded'].filter(s => s !== selected.payment_status).map(s => (
                    <button key={s} className={`btn btn-sm ${s === 'Captured' || s === 'Paid' ? 'btn-primary' : s === 'Refunded' ? 'btn-danger' : 'btn-secondary'}`} onClick={() => updatePayment(selected.payment_auth_id, s)}>{s}</button>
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
