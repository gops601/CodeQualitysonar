import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import KPICard from '../../components/KPICard';
import IssuePieChart from '../../components/charts/IssuePieChart';
import ProjectTrendChart from '../../components/charts/ProjectTrendChart';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const SVGIcons = {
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
  ),
  Key: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 16, height: 16, marginRight: 6, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
    </svg>
  ),
  Users: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 16, height: 16, marginRight: 6, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
    </svg>
  ),
  Doc: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 14, height: 14, marginRight: 4, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  )
};

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [reports, setReports] = useState([]);
  const [filters, setFilters] = useState({ batchNo: '', domain: '', studentId: '' });
  const [loading, setL] = useState(true);
  const [errorModalReport, setErrorModalReport] = useState(null);
  const navigate = useNavigate();

  const isMainAdmin = user?.role === 'admin' || user?.username === 'superadmin';

  const fetchData = async () => {
    try {
      const query = new URLSearchParams(filters).toString();
      const [dashRes, reportsRes] = await Promise.all([
        api.get(`/faculty/public-dashboard?${query}`),
        api.get(`/faculty/all-reports?${query}`)
      ]);
      setDashboard(dashRes.data);
      setReports(reportsRes.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load faculty data');
    } finally {
      setL(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filters]);

  const handleDownload = async (id, name) => {
    try {
      const url = `/faculty/reports/${id}/pdf`;
      const { data } = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `Audit_Report_${name}.pdf`;
      link.click();
    } catch (err) {
      toast.error('Download failed');
    }
  };

  if (loading && !dashboard) return <div className="page-loading"><div className="spinner" /></div>;

  const { kpis, trendData, studentRankings, qualityGatePie, filterOptions } = dashboard || {};

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>{SVGIcons.Dashboard} Software Testing Dashboard</h1>
            <p>Comprehensive code quality insights and student improvement tracking.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center' }} onClick={() => navigate('/faculty/change-password')}>{SVGIcons.Key} Change Password</button>
            {isMainAdmin && <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center' }} onClick={() => navigate('/faculty/students')}>{SVGIcons.Users} Manage Students</button>}
          </div>
        </div>

        {/* Filters Section */}
        <div className="card" style={{ marginBottom: '2rem', padding: '1.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem' }}>Filter by Batch</label>
              <select className="form-input" value={filters.batchNo} onChange={e => setFilters({...filters, batchNo: e.target.value})}>
                <option value="">All Batches</option>
                {filterOptions?.batches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem' }}>Filter by Domain</label>
              <select className="form-input" value={filters.domain} onChange={e => setFilters({...filters, domain: e.target.value})}>
                <option value="">All Domains</option>
                {filterOptions?.domains.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.75rem' }}>Individual Student</label>
              <select className="form-input" value={filters.studentId} onChange={e => setFilters({...filters, studentId: e.target.value})}>
                <option value="">All Students</option>
                {filterOptions?.studentIds.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <button className="btn btn-secondary" style={{ height: '42px' }} onClick={() => setFilters({ batchNo: '', domain: '', studentId: '' })}>
              Reset Filters
            </button>
          </div>
        </div>

        {/* KPI Row */}
        <div className="kpi-grid">
          <KPICard label="Total Projects"   value={kpis?.totalSubmissions} variant="blue"   icon={SVGIcons.Folder} />
          <KPICard label="Passed Gate"      value={kpis?.passCount}        variant="green"  icon={SVGIcons.CheckCircle} />
          <KPICard label="Failed Gate"      value={kpis?.failCount}        variant="red"    icon={SVGIcons.Warning} />
          <KPICard label="Avg Coverage"     value={`${kpis?.avgCoverage}%`} variant="amber"  icon={SVGIcons.Shield} />
          <KPICard label="Total Issues"     value={kpis?.totalBugs}        variant="purple" icon={SVGIcons.Bug} />
        </div>

        <div className="charts-grid">
          {/* Improvement Trend Chart */}
          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div className="card-title" style={{ display: 'flex', alignItems: 'center' }}>{SVGIcons.Chart} Student Improvement Graph (Cross-Project)</div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Historical trend of average bug density. A downward slope indicates improving code quality.
            </p>
            <div className="chart-wrapper">
              <ProjectTrendChart data={trendData} />
            </div>
          </div>

          {/* Quality Distribution */}
          <div className="card">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center' }}>{SVGIcons.CheckCircle} Compliance Ratio</div>
            <div className="chart-wrapper">
              <IssuePieChart data={qualityGatePie} />
            </div>
          </div>
        </div>

        {/* Student Performance */}
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center' }}>{SVGIcons.Chart} Top Performers & Improvement Tracking</div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student Info</th>
                  <th>Pass Rate</th>
                  <th>Recent Issues</th>
                  <th>Current Status</th>
                </tr>
              </thead>
              <tbody>
                {studentRankings?.map((s, i) => (
                  <tr key={s.studentId}>
                    <td><span className={`rank-badge ${i < 3 ? 'rank-' + (i + 1) : 'rank-n'}`}>{i + 1}</span></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: {s.studentId}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ flex: 1, height: 6, background: '#f1f5f9', borderRadius: 3 }}>
                          <div style={{ width: `${s.passRate}%`, height: '100%', background: 'var(--success)', borderRadius: 3 }} />
                        </div>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{s.passRate}%</span>
                      </div>
                    </td>
                    <td>{s.latestBugs} bugs (avg)</td>
                    <td>
                      <span className={`badge ${s.qualityGate === 'OK' ? 'badge-green' : 'badge-red'}`}>
                        {s.qualityGate === 'OK' ? 'COMPLIANT' : 'NON-COMPLIANT'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* All Project Reports */}
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center' }}>{SVGIcons.Folder} Filtered Project Audit History</div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student / Batch</th>
                  <th>Project Name</th>
                  <th>Bugs</th>
                  <th>Coverage</th>
                  <th>Status</th>
                  <th>Report</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(r => (
                  <tr key={r._id}>
                    <td style={{ fontSize: '0.85rem' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{r.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.batchNo || 'N/A'} • {r.domain || 'General'}</div>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{r.projectName}</td>
                    <td>
                      {r.status === 'failed' ? (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      ) : (
                        <span style={{ color: (r.sonarMetrics?.bugs || 0) > 0 ? 'var(--danger)' : 'inherit' }}>{r.sonarMetrics?.bugs || 0}</span>
                      )}
                    </td>
                    <td>
                      {r.status === 'failed' ? (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      ) : (
                        <span>{r.sonarMetrics?.coverage || 0}%</span>
                      )}
                    </td>
                    <td>
                      {r.status === 'failed' ? (
                        <span className="badge badge-red">FAILED</span>
                      ) : (
                        <span className={`badge ${r.sonarMetrics?.qualityGate === 'OK' ? 'badge-green' : 'badge-red'}`}>
                          {r.sonarMetrics?.qualityGate === 'OK' ? 'PASS' : 'FAIL'}
                        </span>
                      )}
                    </td>
                    <td>
                      {r.status === 'failed' ? (
                        <button className="btn btn-sm btn-secondary" style={{ color: 'var(--danger)', borderColor: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={() => setErrorModalReport(r)}>
                          {SVGIcons.Warning} Error
                        </button>
                      ) : (
                        <button className="btn btn-sm btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={() => handleDownload(r._id, r.projectName)}>
                          {SVGIcons.Doc} PDF
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No reports found matching the filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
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
                <span>⚠️</span> Submission Analysis Failure Report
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
                <div><strong>Student Name:</strong> {errorModalReport.name} ({errorModalReport.studentId})</div>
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

      <style>{`
        .table-responsive { overflow-x: auto; margin-top: 1rem; }
        .data-table { width: 100%; border-collapse: collapse; text-align: left; }
        .data-table th { padding: 0.75rem 1rem; border-bottom: 2px solid var(--border); color: var(--text-muted); font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; }
        .data-table td { padding: 1rem; border-bottom: 1px solid var(--border); font-size: 0.9rem; }
        .rank-badge { width: 24px; height: 24px; border-radius: 12px; display: flex; alignItems: center; justifyContent: center; font-size: 0.75rem; font-weight: 800; }
        .rank-1 { background: #ffd700; color: #856404; }
        .rank-2 { background: #c0c0c0; color: #383d41; }
        .rank-3 { background: #cd7f32; color: #721c24; }
        .rank-n { background: #f1f5f9; color: #64748b; }
      `}</style>
    </div>
  );
}
