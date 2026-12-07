import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import QualityGateBadge from '../../components/QualityGateBadge';
import api from '../../api/axios';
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

const SVGIcons = {
  Folder: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 22, height: 22, display: 'inline-block', verticalAlign: 'middle', marginRight: 8 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-19.5 0A2.25 2.25 0 0 0 4.5 15h15a2.25 2.25 0 0 0 2.25-2.25m-19.5 0v.228c0 .245.083.483.233.674l.078.1a.75.75 0 0 0 .58.24h13.714c.211 0 .416-.09.56-.248a.75.75 0 0 0 .103-.895l-.078-.1a2.25 2.25 0 0 0-1.802-.87H4.5m10.5-6H4.5a2.25 2.25 0 0 0-2.25 2.25v.75m18.75-3H16.5a2.25 2.25 0 0 0-2.25 2.25v.75" />
    </svg>
  ),
  Chart: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 22, height: 22, display: 'inline-block', verticalAlign: 'middle', marginRight: 8 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v5.625c0 .621-.504 1.125-1.125 1.125h-2.25A1.125 1.125 0 0 1 3 18.75v-5.625ZM13.5 9.75c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v9c0 .621-.504 1.125-1.125 1.125h-2.25A1.125 1.125 0 0 1 13.5 18.75v-9ZM6.75 20.25H21M8.25 9.75H6v2.25h2.25v-2.25ZM6 8.25h2.25V6H6v2.25Z" />
    </svg>
  ),
  Doc: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 14, height: 14, marginRight: 4, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  )
};

const statusBadge = s => ({
  done: <span className="badge badge-green">Done</span>,
  failed: <span className="badge badge-red">Failed</span>,
  scanning: <span className="badge badge-blue">Scanning</span>,
  cloning: <span className="badge badge-blue">Cloning</span>,
  pdf_ready: <span className="badge badge-blue">PDF Ready</span>,
}[s] || <span className="badge badge-muted">{s}</span>);


export default function ReportHistory() {
  const [reports, setReports] = useState([]);
  const [loading, setL]       = useState(true);
  const [selectedProject, setSelectedProject] = useState('ALL');
  const navigate               = useNavigate();

  useEffect(() => {
    api.get('/student/reports').then(r => setReports(r.data)).catch(console.error).finally(() => setL(false));
  }, []);

  const { uniqueProjects, filteredReports, chartData } = useMemo(() => {
    const unique = [...new Set(reports.map(r => r.projectName))];
    const filtered = selectedProject === 'ALL' 
      ? reports 
      : reports.filter(r => r.projectName === selectedProject);

    const chartData = [...filtered]
      .filter(r => r.status === 'done')
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((r, i) => ({
        label: selectedProject === 'ALL' ? `${r.projectName} (#${i + 1})` : `Scan ${i + 1}`,
        bugs: r.sonarMetrics?.bugs || 0,
        vulnerabilities: r.sonarMetrics?.vulnerabilities || 0,
        codeSmells: r.sonarMetrics?.codeSmells || 0,
        coverage: r.sonarMetrics?.coverage || 0,
        date: new Date(r.createdAt).toLocaleDateString(),
      }));

    return { uniqueProjects: unique, filteredReports: filtered, chartData };
  }, [reports, selectedProject]);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 style={{ display: 'flex', alignItems: 'center' }}>{SVGIcons.Folder} My Reports</h1>
            <p>All your submitted project analyses</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            {uniqueProjects.length > 0 && (
              <select 
                className="form-select" 
                value={selectedProject} 
                onChange={e => setSelectedProject(e.target.value)}
                style={{ width: '220px', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.6rem 1rem' }}
              >
                <option value="ALL">All Projects Overview</option>
                {uniqueProjects.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            )}
            <button className="btn btn-primary" onClick={() => navigate('/submit')}>+ Submit New</button>
          </div>
        </div>

        {/* Self-Analysis Skill Improvement Line Chart */}
        {chartData.length > 0 && (
          <div className="card" style={{ marginBottom: '2rem' }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center' }}>{SVGIcons.Chart} Code Quality Skill & Improvement Analytics</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Track your skill development and defect remediation progress. A downward slope in Bugs/Vulnerabilities and an upward slope in Coverage indicates quality improvements.
            </p>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      background: 'var(--bg-surface)', 
                      border: '1px solid var(--border)', 
                      borderRadius: '8px', 
                      boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                      color: 'var(--text-primary)'
                    }} 
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)', paddingTop: '0.5rem' }} />
                  <Line type="monotone" dataKey="bugs" stroke="#ef4444" strokeWidth={2.5} name="Bugs" dot={{ r: 3, fill: '#ef4444' }} />
                  <Line type="monotone" dataKey="vulnerabilities" stroke="#f59e0b" strokeWidth={2.5} name="Vulnerabilities" dot={{ r: 3, fill: '#f59e0b' }} />
                  <Line type="monotone" dataKey="codeSmells" stroke="#3b82f6" strokeWidth={2.5} name="Code Smells" dot={{ r: 3, fill: '#3b82f6' }} />
                  <Line type="monotone" dataKey="coverage" stroke="#10b981" strokeWidth={2} strokeDasharray="3 3" name="Coverage (%)" dot={{ r: 2, fill: '#10b981' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="card">
          {filteredReports.length === 0
            ? <div className="empty-state"><div className="icon" style={{ fill: 'var(--text-muted)' }}>{SVGIcons.Folder}</div><p style={{ marginTop: '0.5rem' }}>No reports matching current filter selection.</p></div>
            : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Project</th><th>Repo</th><th>Status</th><th>Quality Gate</th><th>Bugs</th><th>Vuln</th><th>Coverage</th><th>Date</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredReports.map(r => (
                      <tr key={r._id}>
                        <td><strong>{r.projectName}</strong></td>
                        <td>
                          <span className="badge badge-muted">
                            {{
                              public: 'GitHub Public',
                              private: 'GitHub Private',
                              bitbucket_public: 'Bitbucket Public',
                              bitbucket_private: 'Bitbucket Private',
                              local: 'Local Git',
                            }[r.repoType] || r.repoType}
                          </span>
                        </td>
                        <td>{statusBadge(r.status)}</td>
                        <td><QualityGateBadge gate={r.sonarMetrics?.qualityGate} /></td>
                        <td style={{ color: r.sonarMetrics?.bugs > 0 ? 'var(--danger)' : 'var(--success)' }}>{r.sonarMetrics?.bugs ?? '—'}</td>
                        <td style={{ color: r.sonarMetrics?.vulnerabilities > 0 ? 'var(--danger)' : 'var(--success)' }}>{r.sonarMetrics?.vulnerabilities ?? '—'}</td>
                        <td>{r.sonarMetrics?.coverage != null ? `${r.sonarMetrics.coverage}%` : '—'}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                        <td>
                          {r.status === 'done' && (
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/student/reports/${r._id}`)}>View</button>
                              <button className="btn btn-secondary btn-sm" title="Download PDF" style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={() => {
                                api.get(`/student/reports/${r._id}/pdf`, { responseType: 'blob' })
                                  .then(res => {
                                    const url = window.URL.createObjectURL(new Blob([res.data]));
                                    const link = document.createElement('a');
                                    link.href = url;
                                    link.setAttribute('download', `${r.projectName}_Analysis.pdf`);
                                    document.body.appendChild(link);
                                    link.click();
                                  });
                              }}>{SVGIcons.Doc} PDF</button>
                            </div>
                          )}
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
