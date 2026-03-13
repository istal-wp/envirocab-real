import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';


const LoginIcons = {
  shield: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  mobile: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>,
  clock: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
};

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async e => {
    e.preventDefault();
    if (!username || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    const res = await login(username, password);
    setLoading(false);
    if (res.success) {
      navigate(res.role === 'admin' ? '/admin' : '/passenger', { replace: true });
    } else {
      setError(res.error || 'Invalid credentials.');
    }
  };

  return (
    <div className="auth-bg">
      <div style={{ width: '100%', maxWidth: 420 }} className="slide-up">
        <div className="auth-logo">
          <img src="/envirocab_logo.png" alt="EnviroCab" onError={e => e.target.style.display = 'none'} />
        </div>
        <div className="auth-card">
          <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Welcome Back!</div>
          <div style={{ fontSize: 14, color: '#718096', marginBottom: 28 }}>Sign in to access your dashboard</div>

          {error && (
            <div className="alert alert-error">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email / Phone</label>
              <input className="form-input" type="text" placeholder="Enter email or phone" value={username} onChange={e => setUsername(e.target.value)} autoFocus autoComplete="username" />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
            </div>
            <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: 8 }} disabled={loading}>
              {loading ? <><span className="spinner spinner-sm" /> Signing In…</> : 'Sign In'}
            </button>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 28, paddingTop: 28, borderTop: '1px solid #E2E8F0' }}>
            {[
              { icon: 'shield', label: 'Secure Login', color: 'rgba(0,208,132,.1)' },
              { icon: 'mobile', label: 'Mobile Ready', color: 'rgba(96,165,250,.1)' },
              { icon: 'clock', label: '24/7 Access', color: 'rgba(192,132,252,.1)' }
            ].map(f => (
              <div key={f.label} style={{ textAlign: 'center' }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px' }}>{LoginIcons[f.icon]}</div>
                <div style={{ fontSize: 11, color: '#718096', fontWeight: 500 }}>{f.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#718096' }}>
          Don't have an account? <Link to="/register" style={{ color: '#00D084', fontWeight: 600 }}>Sign up as Passenger</Link>
        </div>
      </div>
    </div>
  );
}
