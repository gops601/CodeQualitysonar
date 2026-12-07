import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  // Listen for Single Sign-On callback parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ssoToken = params.get('sso_token');
    const ssoUserRaw = params.get('sso_user');
    const ssoError = params.get('sso_error');

    if (ssoToken && ssoUserRaw) {
      try {
        const user = JSON.parse(decodeURIComponent(ssoUserRaw));
        login({ token: ssoToken, user });
        toast.success(`SSO Connected! Welcome, ${user.name}`);
        navigate(user.role === 'student' ? '/student/dashboard' : '/faculty/dashboard');
      } catch (err) {
        toast.error('Identity parsing error during SSO synchronization');
      }
    } else if (ssoError) {
      toast.error(`SSO Authentication failure: ${ssoError}`);
    }
  }, [login, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate((data.user.role === 'faculty' || data.user.role === 'admin') ? '/faculty/dashboard' : '/student/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-card card fade-up">
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <img 
            src="https://ictkerala.org/uploads/2024/05/LOGO_ICTAK-ENG-Black-Text.png" 
            alt="ICTAK Logo" 
            style={{ height: 50, marginBottom: '1rem' }} 
          />
          <h2>Sign In</h2>
          <p className="subtitle">Quality Analysis Portal</p>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Email or Username</label>
            <input className="form-input" type="text" placeholder="e.g. admin or student@ictak.org" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '0.75rem' }}>
            {loading ? <><span className="spinner spinner-sm" /> Signing in…</> : '→ Sign In'}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', margin: '1.25rem 0', gap: '0.75rem' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--bg-border)' }} />
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>or SSO gateway</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--bg-border)' }} />
        </div>

        <button 
          className="btn btn-secondary" 
          onClick={() => window.location.href = '/api/lms/sso-login'}
          style={{ 
            width: '100%', 
            justifyContent: 'center', 
            padding: '0.75rem', 
            borderColor: '#ff7c24', 
            color: '#ff7c24', 
            background: 'rgba(255, 124, 36, 0.04)', 
            fontWeight: 700,
            transition: 'all var(--transition)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 124, 36, 0.08)';
            e.currentTarget.style.boxShadow = '0 0 12px rgba(255, 124, 36, 0.15)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 124, 36, 0.04)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          🔌 Sign In with LMS SSO
        </button>
        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Authorized access only. Contact your faculty for an account.
        </p>

      </div>
    </div>
  );
}
