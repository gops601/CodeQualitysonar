import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import KPICard from '../../components/KPICard';
import QualityGateBadge from '../../components/QualityGateBadge';
import BugTrendChart    from '../../components/charts/BugTrendChart';
import IssuePieChart    from '../../components/charts/IssuePieChart';
import MetricsRadarChart from '../../components/charts/MetricsRadarChart';
import CoverageAreaChart from '../../components/charts/CoverageAreaChart';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const statusBadge = s => ({
  done:         <span className="badge badge-green">Done</span>,
  failed:       <span className="badge badge-red">Failed</span>,
  pending:      <span className="badge badge-muted">Pending</span>,
  scanning:     <span className="badge badge-blue">Scanning</span>,
  scanned:      <span className="badge badge-amber">Scanned</span>,
  cloning:      <span className="badge badge-blue">Cloning</span>,
  pdf_ready:    <span className="badge badge-blue">PDF Ready</span>,
}[s] || <span className="badge badge-muted">{s}</span>);

const DashboardIcons = {
  Dashboard: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" style={{ width: 22, height: 22, display: 'inline-block', verticalAlign: 'middle', marginRight: 8 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z" />
    </svg>
  ),
  Folder: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18, display: 'inline-block', verticalAlign: 'middle', marginRight: 6 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-19.5 0A2.25 2.25 0 0 0 4.5 15h15a2.25 2.25 0 0 0 2.25-2.25m-19.5 0v.228c0 .245.083.483.233.674l.078.1a.75.75 0 0 0 .58.24h13.714c.211 0 .416-.09.56-.248a.75.75 0 0 0 .103-.895l-.078-.1a2.25 2.25 0 0 0-1.802-.87H4.5m10.5-6H4.5a2.25 2.25 0 0 0-2.25 2.25v.75m18.75-3H16.5a2.25 2.25 0 0 0-2.25 2.25v.75" />
    </svg>
  ),
  CheckCircle: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18, display: 'inline-block', verticalAlign: 'middle', marginRight: 6 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  ),
  Bug: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18, display: 'inline-block', verticalAlign: 'middle', marginRight: 6 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
    </svg>
  ),
  Shield: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18, display: 'inline-block', verticalAlign: 'middle', marginRight: 6 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
    </svg>
  ),
  Warning: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18, display: 'inline-block', verticalAlign: 'middle', marginRight: 6 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
    </svg>
  ),
  Chart: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18, display: 'inline-block', verticalAlign: 'middle', marginRight: 6 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v5.625c0 .621-.504 1.125-1.125 1.125h-2.25A1.125 1.125 0 0 1 3 18.75v-5.625ZM13.5 9.75c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v9c0 .621-.504 1.125-1.125 1.125h-2.25A1.125 1.125 0 0 1 13.5 18.75v-9ZM6.75 20.25H21M8.25 9.75H6v2.25h2.25v-2.25ZM6 8.25h2.25V6H6v2.25Z" />
    </svg>
  )
};

export default function StudentDashboard() {
  const [data, setData]   = useState(null);
  const [loading, setL]   = useState(true);
  const [selectedProject, setSelectedProject] = useState('ALL');
  const [errorModalReport, setErrorModalReport] = useState(null);
  const navigate           = useNavigate();

  useEffect(() => {
    api.get('/student/dashboard')
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setL(false));
  }, []);

  const {
    reports, uniqueProjects, filteredReports, analyzed,
    kpis, bugTrend, issueDistribution, latest
  } = useMemo(() => {
    if (!data?.reports) return {};

    const reps = data.reports || [];
    const unique = [...new Set(reps.map(r => r.projectName))];
    const filtered = selectedProject === 'ALL' 
      ? reps 
      : reps.filter(r => r.projectName === selectedProject);

    const analyzedReps = filtered.filter(r => ['done', 'scanned', 'pdf_ready'].includes(r.status));

    const kpis = {
      totalSubmissions: filtered.length,
      qualityGatePass: analyzedReps.length ? Math.round((analyzedReps.filter(r => r.qualityGate === 'OK').length / analyzedReps.length) * 100) : 0,
      avgBugs: analyzedReps.length ? Math.round(analyzedReps.reduce((s, r) => s + (r.bugs || 0), 0) / analyzedReps.length) : 0,
      avgCoverage: analyzedReps.length ? parseFloat((analyzedReps.reduce((s, r) => s + (r.coverage || 0), 0) / analyzedReps.length).toFixed(1)) : 0,
      totalIssues: analyzedReps.reduce((s, r) => s + (r.issuesCount || 0), 0)
    };

    const bugTrend = analyzedReps.map((r, i) => ({
      project: selectedProject === 'ALL' ? `${r.projectName}` : `Scan ${i+1}`,
      bugs: r.bugs || 0,
      vulnerabilities: r.vulnerabilities || 0,
      codeSmells: r.codeSmells || 0,
      coverage: r.coverage || 0,
      date: r.createdAt,
    }));

    const latest = analyzedReps[analyzedReps.length - 1];
    const issueDistribution = latest ? [
      { name: 'Bugs', value: latest.bugs || 0 },
      { name: 'Vulnerabilities', value: latest.vulnerabilities || 0 },
      { name: 'Code Smells', value: latest.codeSmells || 0 },
    ] : [];

    return { reports: reps, uniqueProjects: unique, filteredReports: filtered, analyzed: analyzedReps, kpis, bugTrend, issueDistribution, latest };
  }, [data, selectedProject]);

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header" style={{ alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ display: 'flex', alignItems: 'center' }}>{DashboardIcons.Dashboard} My Dashboard</h1>
            <p>Track your code quality improvements over time</p>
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
            <button className="btn btn-primary" onClick={() => navigate('/submit')}>+ Submit Project</button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="kpi-grid">
          <KPICard label="Total Submissions"  value={kpis?.totalSubmissions} sub={selectedProject === 'ALL' ? "across all projects" : "for this project"} variant="blue"   icon={DashboardIcons.Folder} />
          <KPICard label="Quality Gate Pass"  value={`${kpis?.qualityGatePass ?? 0}%`} sub="of analyzed" variant="green"  icon={DashboardIcons.CheckCircle} />
          <KPICard label="Avg Bugs"           value={kpis?.avgBugs}         sub="per scan" variant="red"    icon={DashboardIcons.Bug} />
          <KPICard label="Avg Coverage"       value={`${kpis?.avgCoverage ?? 0}%`}    sub="test coverage" variant="amber"  icon={DashboardIcons.Shield} />
          <KPICard label="Total Issues"       value={kpis?.totalIssues}     sub="in analyzed scans" variant="purple" icon={DashboardIcons.Warning} />
        </div>

        {/* Charts Row 1 */}
        <div className="charts-grid">
          <div className="card">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>{DashboardIcons.Chart} {selectedProject === 'ALL' ? 'Overall Bug Trend' : 'Bug Improvement Trend'}</div>
            <div className="chart-wrapper">
              {bugTrend?.length ? <BugTrendChart data={bugTrend} /> : <div className="empty-state"><div className="icon">{DashboardIcons.Chart}</div><p>No data yet</p></div>}
            </div>
          </div>
          <div className="card">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>{DashboardIcons.Bug} Issue Distribution (Latest Scan)</div>
            <div className="chart-wrapper">
              {issueDistribution?.some(d => d.value > 0)
                ? <IssuePieChart data={issueDistribution} />
                : <div className="empty-state"><div className="icon">{DashboardIcons.CheckCircle}</div><p>No issues found</p></div>}
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="charts-grid">
          <div className="card">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>{DashboardIcons.Shield} Quality Metrics Radar (Latest Scan)</div>
            <div className="chart-wrapper">
              {latest ? <MetricsRadarChart metrics={latest} /> : <div className="empty-state"><div className="icon">{DashboardIcons.Warning}</div><p>No completed analysis yet</p></div>}
            </div>
          </div>
          <div className="card">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>{DashboardIcons.Chart} Test Coverage Trend</div>
            <div className="chart-wrapper">
              {bugTrend?.length ? <CoverageAreaChart data={bugTrend} /> : <div className="empty-state"><div className="icon">{DashboardIcons.Chart}</div><p>No data yet</p></div>}
            </div>
          </div>
        </div>

        {/* Reports Table */}
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>{DashboardIcons.Folder} {selectedProject === 'ALL' ? 'All Submissions History' : `${selectedProject} Scan History`}</div>
          {filteredReports?.length === 0
            ? <div className="empty-state"><div className="icon">{DashboardIcons.Folder}</div><p>No projects submitted yet. <a href="/submit" style={{ color: 'var(--accent)' }}>Submit your first project!</a></p></div>
            : (
              <div className="table-wrap">
                <table>
                  <thead><tr>
                    <th>Project</th><th>Status</th><th>Quality Gate</th>
                    <th>Bugs</th><th>Coverage</th><th>Date</th><th>Actions</th>
                  </tr></thead>
                  <tbody>
                    {filteredReports.map(r => (
                      <tr key={r._id}>
                        <td><strong>{r.projectName}</strong></td>
                        <td>{statusBadge(r.status)}</td>
                        <td><QualityGateBadge gate={r.status === 'failed' ? 'ERROR' : r.qualityGate} /></td>
                        <td>
                          {r.status === 'failed' ? (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          ) : (
                            <span style={{ color: r.bugs > 0 ? 'var(--danger)' : 'var(--success)' }}>{r.bugs}</span>
                          )}
                        </td>
                        <td>
                          {r.status === 'failed' ? (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          ) : (
                            <span style={{ color: (r.coverage || 0) >= 60 ? 'var(--success)' : 'var(--warning)' }}>{r.coverage}%</span>
                          )}
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            {['done', 'scanned', 'pdf_ready'].includes(r.status) && (
                              <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/student/reports/${r._id}`)}>View Report</button>
                            )}
                            {r.status === 'failed' && (
                              <button className="btn btn-secondary btn-sm" style={{ color: 'var(--danger)', borderColor: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={() => setErrorModalReport(r)}>
                                {DashboardIcons.Warning} View Error
                              </button>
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

      {errorModalReport && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '2rem'
        }}>
          <div className="modal-container fade-up" style={{
            background: 'var(--bg-surface)', border: '1px solid var(--bg-border)',
            borderRadius: 'var(--radius-lg)', width: '90vw', maxWidth: '600px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden'
          }}>
            <div style={{
              padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--bg-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'var(--bg-elevated)'
            }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                {DashboardIcons.Warning} Submission Analysis Failure Report
              </h2>
              <button 
                onClick={() => setErrorModalReport(null)}
                style={{
                  border: 'none', background: 'transparent', fontSize: '1.5rem',
                  cursor: 'pointer', color: 'var(--text-muted)', fontWeight: 'bold'
                }}
              >
                &times;
              </button>
            </div>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div><strong>Project Name:</strong> {errorModalReport.projectName}</div>
                <div><strong>Repository URL:</strong> <code style={{ fontSize: '0.82rem', wordBreak: 'break-all' }}>{errorModalReport.repoUrl}</code></div>
                <div><strong>Submitted At:</strong> {new Date(errorModalReport.createdAt).toLocaleString()}</div>
              </div>
              <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'var(--bg-elevated)', padding: '1rem', margin: 0 }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--danger)', marginBottom: '0.5rem' }}>Error Details:</div>
                <pre style={{
                  margin: 0, fontSize: '0.82rem', fontFamily: 'var(--font-mono)',
                  whiteSpace: 'pre-wrap', wordBreak: 'break-all', color: 'var(--text-primary)',
                  maxHeight: '200px', overflowY: 'auto'
                }}>
                  {errorModalReport.errorMessage || 'No error details provided.'}
                </pre>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                Please check your repository URL, branch access credentials (username/PAT), or make sure the code contains no syntax errors preventing a successful build.
              </p>
            </div>
            <div style={{
              padding: '1rem 1.5rem', borderTop: '1px solid var(--bg-border)',
              display: 'flex', justifyContent: 'flex-end', background: 'var(--bg-elevated)'
            }}>
              <button className="btn btn-secondary" onClick={() => setErrorModalReport(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
