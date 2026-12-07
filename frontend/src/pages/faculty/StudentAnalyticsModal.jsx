import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import QualityGateBadge from '../../components/QualityGateBadge';
import KPICard from '../../components/KPICard';

export default function StudentAnalyticsModal({ studentId, onClose }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState('ALL');
  const [activeTab, setActiveTab] = useState('defects'); // 'defects' | 'coverage'
  const [errorModalReport, setErrorModalReport] = useState(null);

  useEffect(() => {
    if (!studentId) return;
    setLoading(true);
    api.get(`/faculty/students/${studentId}/reports`)
      .then(res => {
        setData(res.data);
      })
      .catch(err => {
        console.error(err);
        toast.error('Failed to load student reports data');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [studentId]);

  const { student, reports, uniqueProjects, filteredReports, trendData, stats } = useMemo(() => {
    if (!data) return { reports: [], uniqueProjects: [], filteredReports: [], trendData: [], stats: {} };
    
    const reps = data.reports || [];
    const unique = [...new Set(reps.filter(r => r.status === 'done').map(r => r.projectName))];
    const filtered = selectedProject === 'ALL' ? reps : reps.filter(r => r.projectName === selectedProject);

    // Calculate stats
    const totalScans = reps.length;
    const passedScans = reps.filter(r => r.status === 'done' && r.sonarMetrics?.qualityGate === 'OK').length;
    const failedScans = reps.filter(r => r.status === 'failed' || (r.status === 'done' && r.sonarMetrics?.qualityGate === 'ERROR')).length;
    const totalScannedProjects = unique.length;
    
    const doneReportsForChart = [...reps]
      .filter(r => r.status === 'done')
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // Oldest first for progress trend

    const chartFiltered = selectedProject === 'ALL' 
      ? doneReportsForChart 
      : doneReportsForChart.filter(r => r.projectName === selectedProject);

    const trendData = chartFiltered.map((r, index) => {
      const dateStr = new Date(r.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return {
        label: selectedProject === 'ALL' ? `${r.projectName} (#${index + 1})` : `Scan ${index + 1}`,
        fullLabel: `${r.projectName} (Scan #${index + 1} - ${dateStr})`,
        projectName: r.projectName,
        date: dateStr,
        bugs: r.sonarMetrics?.bugs || 0,
        vulnerabilities: r.sonarMetrics?.vulnerabilities || 0,
        codeSmells: r.sonarMetrics?.codeSmells || 0,
        coverage: r.sonarMetrics?.coverage || 0,
        complexity: r.sonarMetrics?.complexity || 0,
        duplications: r.sonarMetrics?.duplications || 0,
      };
    });

    const avgCoverage = reps.filter(r => r.status === 'done').length
      ? (reps.filter(r => r.status === 'done').reduce((acc, r) => acc + (r.sonarMetrics?.coverage || 0), 0) / reps.filter(r => r.status === 'done').length).toFixed(1)
      : 0;

    return {
      student: data.student,
      reports: reps,
      uniqueProjects: unique,
      filteredReports: filtered,
      trendData,
      stats: {
        totalScans,
        passedScans,
        failedScans,
        totalScannedProjects,
        avgCoverage
      }
    };
  }, [data, selectedProject]);

  if (!studentId) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="modal-header">
          <div className="modal-header-profile">
            <h2>📊 Code Quality Audit: {loading ? 'Loading...' : student?.name}</h2>
            {!loading && (
              <p>
                Student ID: <strong>{student?.studentId}</strong> • Email: {student?.email} • Batch: {student?.batchNo} • Domain: {student?.domain}
              </p>
            )}
          </div>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        {/* Modal Body */}
        {loading ? (
          <div className="modal-body-loading">
            <div className="spinner" />
            <p>Analyzing database logs and quality records...</p>
          </div>
        ) : (
          <div className="modal-body">
            
            {/* KPI Grid */}
            <div className="kpi-grid">
              <KPICard label="Total Projects" value={stats.totalScannedProjects} variant="blue" icon="📁" sub="Unique applications" />
              <KPICard label="Total Scans" value={stats.totalScans} variant="purple" icon="🔄" sub="Total analysis cycles" />
              <KPICard label="Passed Scans" value={stats.passedScans} variant="green" icon="✓" sub="Quality gate met" />
              <KPICard label="Failed Scans" value={stats.failedScans} variant="red" icon="✗" sub="Critical defects found" />
              <KPICard label="Avg Test Coverage" value={`${stats.avgCoverage}%`} variant="amber" icon="🎯" sub="Overall test robustness" />
            </div>

            {/* Filter and Chart Controls */}
            <div className="control-bar">
              <div className="form-group" style={{ flex: 1, minWidth: '240px' }}>
                <label className="form-label">Select Project Scope</label>
                <select 
                  className="form-select"
                  value={selectedProject} 
                  onChange={e => setSelectedProject(e.target.value)}
                >
                  <option value="ALL">🌐 All Projects Analysis</option>
                  <optgroup label="Individually Tracked Projects">
                    {uniqueProjects.map(p => (
                      <option key={p} value={p}>📁 {p}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {trendData.length > 0 && (
                <div className="chart-tabs-wrapper">
                  <div className="form-label" style={{ marginBottom: '0.4rem' }}>Analytical View</div>
                  <div className="chart-tabs">
                    <button 
                      className={`chart-tab-btn ${activeTab === 'defects' ? 'active' : ''}`}
                      onClick={() => setActiveTab('defects')}
                    >
                      🛡️ Code Defects & Security
                    </button>
                    <button 
                      className={`chart-tab-btn ${activeTab === 'coverage' ? 'active' : ''}`}
                      onClick={() => setActiveTab('coverage')}
                    >
                      📈 Test Coverage vs Complexity
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Chart Area */}
            {trendData.length === 0 ? (
              <div className="empty-state-card">
                <div className="icon">📈</div>
                <h3>No Quality Trend Available</h3>
                <p>Ensure the student has completed at least one successful code analysis scan to view progress trends.</p>
              </div>
            ) : (
              <div className="chart-container-card">
                <div className="chart-title">
                  {activeTab === 'defects' 
                    ? `Defect Remediation Trend — ${selectedProject === 'ALL' ? 'All Projects' : selectedProject}` 
                    : `QA Metrics Evolution (Dual-Axis) — ${selectedProject === 'ALL' ? 'All Projects' : selectedProject}`}
                </div>
                
                <div className="chart-wrapper">
                  {activeTab === 'defects' ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                        <defs>
                          <linearGradient id="bugsGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="vulnGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15}/>
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="smellsGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0056b3" stopOpacity={0.15}/>
                            <stop offset="95%" stopColor="#0056b3" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', fontSize: '0.8rem' }}
                          labelFormatter={(value, items) => items[0]?.payload?.fullLabel || value}
                        />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 11, color: '#64748b', paddingTop: '0.5rem' }} />
                        <Area type="monotone" dataKey="bugs" stroke="#ef4444" fillOpacity={1} fill="url(#bugsGrad)" strokeWidth={2.5} name="Bugs" dot={{ r: 3, fill: '#ef4444' }} />
                        <Area type="monotone" dataKey="vulnerabilities" stroke="#f59e0b" fillOpacity={1} fill="url(#vulnGrad)" strokeWidth={2.5} name="Vulnerabilities" dot={{ r: 3, fill: '#f59e0b' }} />
                        <Area type="monotone" dataKey="codeSmells" stroke="#0056b3" fillOpacity={1} fill="url(#smellsGrad)" strokeWidth={2.5} name="Code Smells" dot={{ r: 3, fill: '#0056b3' }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                        
                        {/* Left Y Axis for Test Coverage */}
                        <YAxis 
                          yAxisId="left" 
                          tick={{ fill: '#10b981', fontSize: 10 }} 
                          tickLine={false} 
                          axisLine={false} 
                          domain={[0, 100]}
                        />
                        
                        {/* Right Y Axis for Code Complexity */}
                        <YAxis 
                          yAxisId="right" 
                          orientation="right" 
                          tick={{ fill: '#8b5cf6', fontSize: 10 }} 
                          tickLine={false} 
                          axisLine={false} 
                        />
                        
                        <Tooltip
                          contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', fontSize: '0.8rem' }}
                          labelFormatter={(value, items) => items[0]?.payload?.fullLabel || value}
                        />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 11, color: '#64748b', paddingTop: '0.5rem' }} />
                        
                        <Line 
                          yAxisId="left" 
                          type="monotone" 
                          dataKey="coverage" 
                          stroke="#10b981" 
                          strokeWidth={3} 
                          name="Test Coverage (%)" 
                          dot={{ r: 4, fill: '#10b981' }} 
                        />
                        <Line 
                          yAxisId="right" 
                          type="monotone" 
                          dataKey="complexity" 
                          stroke="#8b5cf6" 
                          strokeWidth={3} 
                          name="Cognitive Complexity" 
                          dot={{ r: 4, fill: '#8b5cf6' }} 
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            )}

            {/* Reports List */}
            <div className="reports-section">
              <div className="section-title">📁 Project Code Quality Audit Records</div>
              
              {filteredReports.length === 0 ? (
                <div className="empty-state-card">
                  <div className="icon">📭</div>
                  <p>No project analysis records match the selected scope.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Project Name</th>
                        <th>Scan Status</th>
                        <th>Quality Gate</th>
                        <th>Bugs</th>
                        <th>Vulnerabilities</th>
                        <th>Code Smells</th>
                        <th>Test Coverage</th>
                        <th>Scanned On</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.map((r, index) => (
                        <tr key={r._id}>
                          <td style={{ color: 'var(--text-muted)' }}>{index + 1}</td>
                          <td><strong>{r.projectName}</strong></td>
                          <td>
                            <span className={`badge ${
                              r.status === 'done' ? 'badge-muted' : 
                              r.status === 'failed' ? 'badge-red' : 'badge-blue'
                            }`}>
                              {r.status}
                            </span>
                          </td>
                          <td><QualityGateBadge gate={r.status === 'failed' ? 'ERROR' : r.sonarMetrics?.qualityGate} /></td>
                          <td style={{ fontWeight: 600, color: r.status === 'failed' ? 'var(--text-muted)' : (r.sonarMetrics?.bugs || 0) > 0 ? 'var(--danger)' : 'var(--success)' }}>
                            {r.status === 'failed' ? '—' : (r.sonarMetrics?.bugs ?? '—')}
                          </td>
                          <td style={{ fontWeight: 600, color: r.status === 'failed' ? 'var(--text-muted)' : (r.sonarMetrics?.vulnerabilities || 0) > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
                            {r.status === 'failed' ? '—' : (r.sonarMetrics?.vulnerabilities ?? '—')}
                          </td>
                          <td>{r.status === 'failed' ? '—' : (r.sonarMetrics?.codeSmells ?? '—')}</td>
                          <td>{r.status === 'failed' ? '—' : r.sonarMetrics?.coverage != null ? `${r.sonarMetrics.coverage}%` : '—'}</td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {new Date(r.createdAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                          </td>
                          <td>
                            {r.status === 'failed' ? (
                              <button 
                                className="btn btn-secondary btn-sm" 
                                style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                                onClick={() => setErrorModalReport(r)}
                              >
                                ⚠️ Error
                              </button>
                            ) : (
                              ['scanned', 'ai_generating', 'pdf_ready', 'done'].includes(r.status) && (
                                <button 
                                  className="btn btn-secondary btn-sm" 
                                  onClick={() => {
                                    onClose();
                                    navigate(`/faculty/reports/${r._id}`);
                                  }}
                                >
                                  Audit Report
                                </button>
                              )
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}

        {/* Modal Footer */}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close Portal</button>
        </div>

        {errorModalReport && (
          <div className="modal-overlay" style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 2000, padding: '2rem'
          }} onClick={() => setErrorModalReport(null)}>
            <div className="modal-container fade-up" style={{
              background: 'var(--bg-surface)', border: '1px solid var(--bg-border)',
              borderRadius: 'var(--radius-lg)', width: '90vw', maxWidth: '600px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden'
            }} onClick={e => e.stopPropagation()}>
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
          .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(15, 23, 42, 0.65);
            backdrop-filter: blur(8px);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
            padding: 1.5rem;
            animation: fadeIn 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          }

          .modal-container {
            background: var(--bg-surface);
            border: 1px solid var(--bg-border);
            border-radius: 16px;
            width: 90vw;
            max-width: 90vw;
            max-height: 92vh;
            display: flex;
            flex-direction: column;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
            animation: slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
            overflow: hidden;
          }

          .modal-header {
            padding: 1.25rem 1.5rem;
            border-bottom: 1px solid var(--bg-border);
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #f8fafc;
          }

          .modal-header-profile h2 {
            font-size: 1.25rem;
            font-weight: 800;
            color: var(--text-primary);
          }

          .modal-header-profile p {
            font-size: 0.8rem;
            color: var(--text-muted);
            margin-top: 0.2rem;
          }

          .btn-close {
            background: none;
            border: none;
            color: var(--text-muted);
            font-size: 1.2rem;
            cursor: pointer;
            padding: 0.5rem;
            transition: color var(--transition);
          }
          .btn-close:hover {
            color: var(--danger);
          }

          .modal-body-loading {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 6rem 2rem;
            gap: 1rem;
            color: var(--text-muted);
          }

          .modal-body {
            padding: 1.5rem;
            overflow-y: auto;
            flex: 1;
          }

          .control-bar {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            gap: 1.5rem;
            margin-bottom: 1.5rem;
            border-bottom: 1px solid var(--bg-border);
            padding-bottom: 1rem;
            flex-wrap: wrap;
          }

          .chart-tabs-wrapper {
            display: flex;
            flex-direction: column;
          }

          .chart-tabs {
            display: flex;
            background: var(--bg-elevated);
            padding: 0.25rem;
            border-radius: var(--radius);
            border: 1px solid var(--bg-border);
          }

          .chart-tab-btn {
            padding: 0.5rem 1rem;
            background: none;
            border: none;
            font-size: 0.82rem;
            font-weight: 700;
            color: var(--text-muted);
            cursor: pointer;
            border-radius: calc(var(--radius) - 2px);
            transition: all var(--transition);
          }

          .chart-tab-btn:hover {
            color: var(--text-primary);
          }

          .chart-tab-btn.active {
            background: var(--bg-surface);
            color: var(--accent);
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
          }

          .chart-container-card {
            background: var(--bg-surface);
            border: 1px solid var(--bg-border);
            border-radius: var(--radius-lg);
            padding: 1.25rem;
            margin-bottom: 1.5rem;
            box-shadow: 0 4px 6px rgba(0,0,0,0.01);
          }

          .chart-title {
            font-size: 0.9rem;
            font-weight: 700;
            color: var(--text-primary);
            margin-bottom: 1rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }

          .chart-wrapper {
            width: 100%;
            height: 260px;
          }

          .reports-section {
            margin-top: 1.5rem;
          }

          .section-title {
            font-size: 0.95rem;
            font-weight: 700;
            color: var(--text-primary);
            margin-bottom: 1rem;
          }

          .empty-state-card {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 3rem 2rem;
            border: 2px dashed var(--bg-border);
            border-radius: var(--radius-lg);
            color: var(--text-muted);
            gap: 0.5rem;
            text-align: center;
          }
          .empty-state-card .icon {
            font-size: 2rem;
          }
          .empty-state-card h3 {
            font-size: 1rem;
            font-weight: 700;
            color: var(--text-primary);
          }

          .modal-footer {
            padding: 1rem 1.5rem;
            border-top: 1px solid var(--bg-border);
            display: flex;
            justify-content: flex-end;
            background: #f8fafc;
          }

          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    </div>
  );
}
