import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import QualityGateBadge from '../../components/QualityGateBadge';
import BugTrendChart    from '../../components/charts/BugTrendChart';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function StudentReportDetail() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setL] = useState(true);
  const [selectedProject, setSelectedProject] = useState('ALL');

  useEffect(() => {
    api.get(`/faculty/students/${studentId}/reports`).then(r => setData(r.data)).catch(console.error).finally(() => setL(false));
  }, [studentId]);

  const { student, reports, uniqueProjects, filteredReports, trendData } = useMemo(() => {
    if (!data) return {};
    const reps = data.reports || [];
    const unique = [...new Set(reps.map(r => r.projectName))];
    const filtered = selectedProject === 'ALL' ? reps : reps.filter(r => r.projectName === selectedProject);
    
    const analyzed = filtered.filter(r => ['scanned', 'ai_generating', 'pdf_ready', 'done'].includes(r.status));
    const trendData = analyzed.map((r, i) => ({ 
      project: selectedProject === 'ALL' ? r.projectName : `Scan ${i+1}`, 
      bugs: r.sonarMetrics?.bugs || 0, 
      coverage: r.sonarMetrics?.coverage || 0 
    }));

    return { student: data.student, reports: reps, uniqueProjects: unique, filteredReports: filtered, trendData };
  }, [data, selectedProject]);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!data) return null;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header" style={{ alignItems: 'flex-start' }}>
          <div>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/faculty/students')} style={{ marginBottom: '0.5rem' }}>← Back to Students</button>
            <h1>📋 {student?.name}</h1>
            <p>{student?.studentId} • {student?.email} • {reports.length} submission(s)</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            {uniqueProjects?.length > 0 && (
              <select 
                className="form-select" 
                value={selectedProject} 
                onChange={e => setSelectedProject(e.target.value)}
                style={{ width: '220px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.6rem 1rem' }}
              >
                <option value="ALL">🌐 All Projects Overview</option>
                <optgroup label="Specific Projects">
                  {uniqueProjects.map(p => <option key={p} value={p}>📁 {p}</option>)}
                </optgroup>
              </select>
            )}
          </div>
        </div>

        {/* Trend Chart */}
        {trendData?.length > 1 && (
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-title">📈 Quality Trend — {selectedProject === 'ALL' ? 'Overall Bug & Coverage Trend' : 'Project Bug & Coverage Improvement'}</div>
            <div style={{ height: 240 }}><BugTrendChart data={trendData} /></div>
          </div>
        )}

        {/* Reports Table */}
        <div className="card">
          <div className="card-title">📁 {selectedProject === 'ALL' ? 'All Submissions' : `${selectedProject} Submissions`}</div>
          {filteredReports?.length === 0
            ? <div className="empty-state"><div className="icon">📭</div><p>No reports submitted yet</p></div>
            : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>#</th><th>Project</th><th>Status</th><th>Quality Gate</th><th>Bugs</th><th>Vuln</th><th>Smells</th><th>Coverage</th><th>Date</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredReports.map((r, i) => (
                      <tr key={r._id}>
                        <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                        <td><strong>{r.projectName}</strong></td>
                        <td><span className="badge badge-muted">{r.status}</span></td>
                        <td><QualityGateBadge gate={r.sonarMetrics?.qualityGate} /></td>
                        <td style={{ color: (r.sonarMetrics?.bugs || 0) > 0 ? 'var(--danger)' : 'var(--success)' }}>{r.sonarMetrics?.bugs ?? '—'}</td>
                        <td>{r.sonarMetrics?.vulnerabilities ?? '—'}</td>
                        <td>{r.sonarMetrics?.codeSmells ?? '—'}</td>
                        <td>{r.sonarMetrics?.coverage != null ? `${r.sonarMetrics.coverage}%` : '—'}</td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            {['scanned', 'ai_generating', 'pdf_ready', 'done'].includes(r.status) && (
                              <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/faculty/reports/${r._id}`)}>View Report</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      </main>
    </div>
  );
}
