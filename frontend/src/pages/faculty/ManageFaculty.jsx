import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function ManageFaculty() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    assignedBatchesText: ''
  });

  // Access Control: Only admin allowed
  useEffect(() => {
    if (user && user.username !== 'superadmin') {
      toast.error('Access denied. Administrator privileges required.');
      navigate('/faculty/dashboard');
    }
  }, [user, navigate]);

  const fetchFaculty = async () => {
    try {
      const { data } = await api.get('/faculty/manage');
      setFacultyList(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load faculty list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.username === 'superadmin') {
      fetchFaculty();
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const batches = form.assignedBatchesText
      .split(',')
      .map(b => b.trim())
      .filter(Boolean);

    const payload = {
      name: form.name,
      email: form.email,
      assignedBatches: batches
    };

    if (form.password) {
      payload.password = form.password;
    }

    try {
      if (editingId) {
        await api.put(`/faculty/manage/${editingId}`, payload);
        toast.success('Faculty updated successfully!');
      } else {
        if (!form.password) {
          toast.error('Password is required for new accounts');
          return;
        }
        await api.post('/faculty/manage', payload);
        toast.success('Faculty account created successfully!');
      }
      resetForm();
      fetchFaculty();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleEdit = (f) => {
    setEditingId(f._id);
    setForm({
      name: f.name,
      email: f.email,
      password: '', // Leave empty to keep unchanged
      assignedBatchesText: (f.assignedBatches || []).join(', ')
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this faculty account? This action cannot be undone.')) return;
    try {
      await api.delete(`/faculty/manage/${id}`);
      toast.success('Faculty account deleted successfully');
      fetchFaculty();
    } catch (err) {
      toast.error('Deletion failed');
    }
  };

  const resetForm = () => {
    setForm({ name: '', email: '', password: '', assignedBatchesText: '' });
    setEditingId(null);
    setShowForm(false);
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1>🛠️ Faculty Account Management</h1>
            <p>Administer faculty accounts, assign academic batches, and auditting configuration.</p>
          </div>
          <button className="btn btn-primary" onClick={() => { if (showForm) resetForm(); else setShowForm(true); }}>
            {showForm ? '✕ Close Form' : '➕ Register Faculty'}
          </button>
        </div>

        {showForm && (
          <div className="card fade-up" style={{ marginBottom: '2rem', background: 'var(--ghost)', border: '2px solid var(--primary-light)' }}>
            <div className="card-title">
              {editingId ? 'Edit Faculty Account Details' : 'Register New Faculty Account'}
            </div>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" placeholder="Dr. Jane Smith" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" placeholder="faculty@college.edu" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Password {editingId && '(Leave blank to keep current)'}</label>
                <input className="form-input" type="password" placeholder="Minimum 6 characters" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required={!editingId} minLength={6} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Batches (comma-separated)</label>
                <input className="form-input" placeholder="e.g. Batch 1, Batch 2" value={form.assignedBatchesText} onChange={e => setForm({...form, assignedBatchesText: e.target.value})} />
              </div>
              <div style={{ gridColumn: 'span 2', display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button className="btn btn-primary" type="submit" style={{ flex: 1 }}>
                  {editingId ? 'Save Faculty Details' : 'Create Account'}
                </button>
                <button className="btn btn-secondary" type="button" onClick={resetForm} style={{ flex: 1 }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Faculty Name</th>
                  <th>Email</th>
                  <th>Assigned Batches</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {facultyList.map(f => (
                  <tr key={f._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{f.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Registered Faculty</div>
                    </td>
                    <td><code>{f.email}</code></td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                        {f.assignedBatches && f.assignedBatches.length > 0 ? (
                          f.assignedBatches.map((b, index) => (
                            <span key={index} className="badge badge-blue">{b}</span>
                          ))
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No batches assigned</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(f)}>Edit</button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(f._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {facultyList.length === 0 && (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No faculty members registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <style>{`
        .table-responsive { overflow-x: auto; margin-top: 1rem; }
        .data-table { width: 100%; border-collapse: collapse; text-align: left; }
        .data-table th { padding: 0.75rem 1rem; border-bottom: 2px solid var(--border); color: var(--text-muted); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; }
        .data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.9rem; vertical-align: middle; }
        .btn-danger { background: var(--danger); border-color: var(--danger); color: white; }
        .btn-danger:hover { background: #b91c1c; }
      `}</style>
    </div>
  );
}
