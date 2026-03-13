import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const strength = pw => {
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[a-z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  };
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strength(form.password)] || '';
  const strengthColor = ['', '#EF4444', '#F59E0B', '#3B82F6', '#10B981', '#00D084'][strength(form.password)] || '#E2E8F0';

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.full_name || !form.email || !form.phone || !form.password) { setError('All fields are required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError('Invalid email address.'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (strength(form.password) < 5) { setError('Password must contain uppercase, lowercase, number, and special character.'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    setLoading(true); setError('');
    const res = await register({ full_name: form.full_name, email: form.email, phone: form.phone, password: form.password });
    setLoading(false);
    if (res.success) navigate('/passenger', { replace: true });
    else setError(res.error || 'Registration failed.');
  };

  return (
    <div className="auth-bg">
      <div style={{ width: '100%', maxWidth: 420 }} className="slide-up">
        <div className="auth-logo">
          <img src="/envirocab_logo.png" alt="EnviroCab" onError={e => e.target.style.display = 'none'} />
        </div>
        <div className="auth-card">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(0,208,132,.12)', color: '#00A86B', fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 20, marginBottom: 14, textTransform: 'uppercase', letterSpacing: '.5px' }}>New Passenger</div>
          <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Create Account</div>
          <div style={{ fontSize: 14, color: '#718096', marginBottom: 24 }}>Register to start booking your rides</div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {[
              { label: 'Full Name', key: 'full_name', type: 'text', placeholder: 'Enter your full name' },
              { label: 'Email Address', key: 'email', type: 'email', placeholder: 'Enter your email' },
              { label: 'Phone Number', key: 'phone', type: 'tel', placeholder: 'e.g. 09171234567' },
            ].map(f => (
              <div className="form-group" key={f.key}>
                <label className="form-label">{f.label}</label>
                <input className="form-input" type={f.type} placeholder={f.placeholder} value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} required />
              </div>
            ))}
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="Create a password (min. 8 chars)" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
              {form.password && (
                <div style={{ marginTop: 6 }}>
                  <div style={{ height: 4, background: '#E2E8F0', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${strength(form.password) * 20}%`, background: strengthColor, borderRadius: 4, transition: 'all .3s' }} />
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: strengthColor, marginTop: 4 }}>{strengthLabel}</div>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input className="form-input" type="password" placeholder="Re-enter your password" value={form.confirm}
                onChange={e => setForm(p => ({ ...p, confirm: e.target.value }))}
                style={{ borderColor: form.confirm && form.confirm !== form.password ? '#EF4444' : '' }} required />
              {form.confirm && form.confirm !== form.password && <div style={{ fontSize: 12, color: '#EF4444', marginTop: 4 }}>✗ Passwords do not match</div>}
              {form.confirm && form.confirm === form.password && <div style={{ fontSize: 12, color: '#10B981', marginTop: 4 }}>✓ Passwords match</div>}
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={loading || strength(form.password) < 5}>
              {loading ? <><span className="spinner spinner-sm" /> Creating…</> : 'Create Account'}
            </button>
          </form>
        </div>
        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#718096' }}>
          Already have an account? <Link to="/login" style={{ color: '#00D084', fontWeight: 600 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
