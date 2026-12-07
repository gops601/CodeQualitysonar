import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm] = useState({ studentId: '', name: '', email: '', password: '', batchNo: '', domain: '' });

  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();
  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data);
      toast.success('Account created! Welcome 🎉');
      navigate('/student/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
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
          <h2>Student Registration</h2>
          <p className="subtitle">Join the Quality Analysis Portal</p>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Student ID</label>
              <input className="form-input" placeholder="S2024001" value={form.studentId} onChange={set('studentId')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" placeholder="John Doe" value={form.name} onChange={set('name')} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" placeholder="student@college.edu" value={form.email} onChange={set('email')} required />
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Batch No</label>
              <input className="form-input" placeholder="e.g. Batch 2024-A" value={form.batchNo} onChange={set('batchNo')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Domain / Stream</label>
              <input className="form-input" placeholder="e.g. Full Stack Development" value={form.domain} onChange={set('domain')} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="Minimum 6 characters" value={form.password} onChange={set('password')} required minLength={6} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '0.75rem' }}>
            {loading ? <><span className="spinner spinner-sm" /> Creating account…</> : '✓ Create Account'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--accent)' }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}
