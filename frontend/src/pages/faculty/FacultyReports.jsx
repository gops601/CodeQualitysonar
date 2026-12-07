import { useState, useEffect, useMemo } from 'react';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import StudentAnalyticsModal from './StudentAnalyticsModal';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';

export default function FacultyReports() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [loading, setL] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  const fetchStudents = async () => {
    try {
      const { data } = await api.get('/faculty/students');
      setStudents(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load student reports index');
    } finally {
      setL(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const batches = useMemo(() => {
    const list = students.map(s => s.batchNo).filter(Boolean);
    return [...new Set(list)];
  }, [students]);

  const filtered = students.filter(s => {
    const matchesSearch = 
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId?.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase());

    const matchesBatch = selectedBatch === 'ALL' || s.batchNo === selectedBatch;

    return matchesSearch && matchesBatch;
  });

  const chartData = useMemo(() => {
    const data = filtered.map(s => {
      const passRate = s.totalScans > 0 ? Math.round((s.passedScans / s.totalScans) * 100) : 0;
      return {
        name: s.name,
        studentId: s.studentId,
        passRate: passRate,
        passedScans: s.passedScans || 0,
        totalScans: s.totalScans || 0,
      };
    });
    // Sort descending: highest compliance and volume first (left), lowest last (right)
    return data.sort((a, b) => b.passRate - a.passRate || b.passedScans - a.passedScans);
  }, [filtered]);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1>📁 Student Code Quality Reports</h1>
            <p>Auditing dashboard. Analyze code quality metrics, progress trends, and QA charts for {students.length} students.</p>
          </div>
        </div>

        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="filter-bar">
            <input 
              className="form-input" 
              placeholder="🔍 Filter reports by student name, ID or email…" 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
              style={{ flex: 1 }}
            />
            {batches.length > 0 && (
              <select 
                className="form-select"
                value={selectedBatch}
                onChange={e => setSelectedBatch(e.target.value)}
                style={{ width: '220px' }}
              >
                <option value="ALL">🌐 All Batches</option>
                {batches.map(b => (
                  <option key={b} value={b}>🎓 {b}</option>
                ))}
              </select>
            )}
          </div>

          {/* Analytical Progress Line Chart */}
          <div className="chart-section-wrapper" style={{ marginTop: '1.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-primary)' }}>📈 Student Progress & Quality Compliance Analytics</h3>
            
            {chartData.length > 0 ? (
              <div style={{ width: '100%', height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 15, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis 
                      dataKey="studentId" 
                      stroke="var(--text-muted)" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <YAxis 
                      yAxisId="left"
                      stroke="var(--text-muted)" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={false} 
                      domain={[0, 100]}
                      tickFormatter={v => `${v}%`}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      stroke="var(--text-muted)" 
                      fontSize={11} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <Tooltip 
                      contentStyle={{ 
                        background: '#fff', 
                        border: '1px solid #e2e8f0', 
                        borderRadius: '8px', 
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' 
                      }}
                      labelFormatter={(value) => {
                        const student = filtered.find(s => s.studentId === value);
                        return student ? `${student.name} (${value})` : value;
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: '10px' }} />
                    <Line 
                      yAxisId="left"
                      type="monotone" 
                      dataKey="passRate" 
                      stroke="#0056b3" 
                      strokeWidth={3} 
                      name="Compliance Pass Rate (%)"
                      dot={{ r: 4, fill: '#0056b3' }}
                      activeDot={{ r: 6 }}
                    />
                    <Line 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="passedScans" 
                      stroke="#10b981" 
                      strokeWidth={2} 
                      name="Passed Scans"
                      dot={{ r: 3, fill: '#10b981' }}
                    />
                    <Line 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="totalScans" 
                      stroke="#64748b" 
                      strokeWidth={1.5} 
                      strokeDasharray="4 4"
                      name="Total Scans"
                      dot={{ r: 2, fill: '#64748b' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <div className="icon">📊</div>
                <p>No student reports matching the filters to display in the chart.</p>
              </div>
            )}

            {/* Explanation Note Component */}
            <div className="analytics-note">
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '1.25rem', lineHeight: '1' }}>💡</span>
                <div>
                  <h4 style={{ margin: '0 0 0.35rem 0', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 700 }}>About This Analytics Chart & Methodology</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                    This analytical line chart tracks <strong>student code quality compliance</strong> and active progress:
                  </p>
                  <ul style={{ margin: '0.4rem 0 0 0', paddingLeft: '1.2rem', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                    <li><strong>Compliance Pass Rate (%)</strong> (Left Axis, Blue line): The percentage of total analysis scans that successfully met all SonarQube Quality Gate rules. Higher means cleaner code.</li>
                    <li><strong>Passed & Total Scans</strong> (Right Axis, Green & Gray lines): Visualizes the volume of audit attempts and successes. Rising passed scans show continuous student progress and learning engagement.</li>
                    <li><strong>Finding High Performers:</strong> The best students appear as peaks where high Pass Rates (ideally 100%) align with a high volume of scans.</li>
                    <li><strong>Implementation Note:</strong> Calculated in real-time on the client side from the filtered database records currently displayed in the table below. No modifications are written to the database.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name / Email</th>
                  <th>Batch / Domain</th>
                  <th>Projects</th>
                  <th>Total Scans</th>
                  <th>Passed Scans</th>
                  <th>Failed Scans</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s._id} style={{ opacity: s.isBlocked ? 0.7 : 1 }}>
                    <td><code style={{ color: 'var(--primary)', fontWeight: 700 }}>{s.studentId}</code></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.email}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>{s.batchNo || '—'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.domain || '—'}</div>
                    </td>
                    <td><span className="badge badge-muted">{s.totalScannedProjects ?? 0} projects</span></td>
                    <td><span className="badge badge-blue">{s.totalScans ?? 0} scans</span></td>
                    <td><span className="badge badge-green">{s.passedScans ?? 0} passed</span></td>
                    <td><span className="badge badge-red">{s.failedScans ?? 0} failed</span></td>
                    <td>
                      <button 
                        className="btn btn-sm btn-primary" 
                        onClick={() => setSelectedStudentId(s.studentId)}
                      >
                        📊 View Analytics
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No reports found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {selectedStudentId && (
        <StudentAnalyticsModal 
          studentId={selectedStudentId} 
          onClose={() => setSelectedStudentId(null)} 
        />
      )}

      <style>{`
        .table-responsive { overflow-x: auto; margin-top: 1rem; }
        .data-table { width: 100%; border-collapse: collapse; text-align: left; }
        .data-table th { padding: 0.75rem 1rem; border-bottom: 2px solid var(--border); color: var(--text-muted); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; }
        .data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.9rem; vertical-align: middle; }
        
        .analytics-note {
          background: #f8fafc;
          border-left: 4px solid var(--primary);
          padding: 1rem;
          border-radius: 6px;
          margin-top: 1.25rem;
          border: 1px solid #e2e8f0;
          border-left: 4px solid #0056b3;
        }
      `}</style>
    </div>
  );
}
