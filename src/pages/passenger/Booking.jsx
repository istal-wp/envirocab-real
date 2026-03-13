import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import { sbGet, sbPost, peso } from '../../lib/supabase';

const IcoBack = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoHome = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IcoCar = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const IcoList = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IcoUser = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IcoMap = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const IcoCheck = () => <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#00A86B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>;

export default function Booking() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({ service_id: '', booking_date: '', booking_time: '', pickup: '', dropoff: '', notes: '' });
  const [selectedService, setSelectedService] = useState(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    sbGet('core2_services', { status: 'eq.Active', select: 'service_id,service_name,service_category,unit_price,description', order: 'service_name.asc' }).then(setServices);
  }, []);

  const bookingRef = () => {
    const d = new Date();
    return `BK-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${String(Math.floor(Math.random()*99999)).padStart(5,'0')}`;
  };

  const handleBook = async () => {
    if (!form.service_id || !form.booking_date || !form.pickup || !form.dropoff) { setError('Please fill in all required fields.'); return; }
    if (!selectedService) { setError('Please select a service.'); return; }
    setLoading(true); setError('');
    try {
      const bk = await sbPost('core2_bookings', {
        booking_reference: bookingRef(),
        customer_id: user.customer_id,
        service_id: parseInt(form.service_id),
        booking_date: form.booking_date,
        booking_time: form.booking_time || '08:00:00',
        booking_status: 'Pending',
        payment_status: 'Unpaid',
        total_amount: selectedService.unit_price,
        special_requirements: form.notes || null,
        created_at: new Date().toISOString(),
      });
      if (bk?.booking_id) {
        await sbPost('core2_rides', {
          booking_id: bk.booking_id,
          customer_id: user.customer_id,
          start_location: form.pickup,
          end_location: form.dropoff,
          ride_status: 'Pending',
        });
        await sbPost('core2_payment_authorization', {
          booking_id: bk.booking_id,
          amount: selectedService.unit_price,
          payment_status: 'Pending',
          created_at: new Date().toISOString(),
        });
        setSuccess(bk); setStep(3);
      } else {
        setError('Booking failed. Please try again.');
      }
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mob-layout">
      <div className="mob-header">
        <Link to="/passenger"><IcoBack /></Link>
        <span style={{ fontWeight: 800, fontSize: 16 }}>Book a Ride</span>
        <div style={{ width: 36 }} />
      </div>
      <div className="mob-body">
        {/* Step indicator */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
          {['Select Service', 'Trip Details', 'Confirmed'].map((s, i) => (
            <div key={s} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: step > i ? 'var(--g)' : step === i + 1 ? 'var(--g)' : 'var(--bdr)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: step >= i + 1 ? '#fff' : 'var(--txt3)', transition: 'all .3s' }}>{i + 1}</div>
              <div style={{ fontSize: 9, fontWeight: 600, color: step === i + 1 ? 'var(--g)' : 'var(--txt3)', textAlign: 'center' }}>{s}</div>
            </div>
          ))}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {step === 1 && (
          <div className="mob-card slide-up">
            <div className="mob-card-title">Choose Service</div>
            {services.length === 0 ? <div className="loading-center"><div className="spinner" /></div> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {services.map(s => (
                  <div key={s.service_id} onClick={() => { setSelectedService(s); setForm(f => ({ ...f, service_id: s.service_id })); }}
                    style={{ padding: 14, borderRadius: 14, border: `2px solid ${form.service_id === s.service_id ? 'var(--g)' : 'var(--bdr)'}`, background: form.service_id === s.service_id ? 'rgba(0,208,132,.06)' : '#fff', cursor: 'pointer', transition: 'all .2s' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{s.service_name}</div>
                        {s.service_category && <div style={{ fontSize: 11, color: 'var(--txt3)', marginTop: 2 }}>{s.service_category}</div>}
                        {s.description && <div style={{ fontSize: 12, color: 'var(--txt2)', marginTop: 4 }}>{s.description}</div>}
                      </div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--g)', whiteSpace: 'nowrap', marginLeft: 10 }}>{peso(s.unit_price)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button className="btn btn-primary btn-full" style={{ marginTop: 16 }} disabled={!form.service_id} onClick={() => setStep(2)}>Next: Trip Details →</button>
          </div>
        )}

        {step === 2 && (
          <div className="mob-card slide-up">
            <div className="mob-card-title">Trip Details</div>
            <div style={{ background: 'rgba(0,208,132,.08)', borderRadius: 12, padding: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><div style={{ fontWeight: 700, fontSize: 13 }}>{selectedService?.service_name}</div><div style={{ fontSize: 11, color: 'var(--txt3)' }}>Selected service</div></div>
              <div style={{ fontWeight: 800, color: 'var(--g)', fontSize: 16 }}>{peso(selectedService?.unit_price)}</div>
            </div>
            <div className="form-group"><label className="form-label">Pickup Location *</label><input className="form-input" placeholder="Enter pickup address" value={form.pickup} onChange={e => setForm(f => ({ ...f, pickup: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Dropoff Location *</label><input className="form-input" placeholder="Enter destination" value={form.dropoff} onChange={e => setForm(f => ({ ...f, dropoff: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Date *</label><input className="form-input" type="date" min={today} value={form.booking_date} onChange={e => setForm(f => ({ ...f, booking_date: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Preferred Time</label><input className="form-input" type="time" value={form.booking_time} onChange={e => setForm(f => ({ ...f, booking_time: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Special Requirements</label><textarea className="form-input" placeholder="Any notes for the driver…" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} /></div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleBook} disabled={loading}>{loading ? <><span className="spinner spinner-sm" /> Booking…</> : 'Confirm Booking'}</button>
            </div>
          </div>
        )}

        {step === 3 && success && (
          <div style={{ textAlign: 'center', padding: '20px 0' }} className="slide-up">
            <div style={{ marginBottom: 16 }}><IcoCheck /></div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--g)', marginBottom: 6 }}>Booking Confirmed!</div>
            <div style={{ fontSize: 14, color: 'var(--txt3)', marginBottom: 24 }}>Your ride has been booked successfully</div>
            <div className="mob-card" style={{ textAlign: 'left' }}>
              {[['Reference', success.booking_reference], ['Status', 'Pending (Awaiting Driver)'], ['Date', form.booking_date], ['From', form.pickup], ['To', form.dropoff], ['Amount', peso(selectedService?.unit_price)]].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--bdr)' }}>
                  <span style={{ fontSize: 13, color: 'var(--txt3)' }}>{k}</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <Link to="/passenger/trips" className="btn btn-secondary" style={{ flex: 1 }}>View Trips</Link>
              <Link to="/passenger/tracking" className="btn btn-primary" style={{ flex: 1 }}>Track Ride</Link>
            </div>
          </div>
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
