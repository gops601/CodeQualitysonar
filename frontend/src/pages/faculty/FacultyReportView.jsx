import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import QualityGateBadge from '../../components/QualityGateBadge';
import IssueAccordion   from '../../components/IssueAccordion';
import MetricsRadarChart from '../../components/charts/MetricsRadarChart';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function FacultyReportView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setL] = useState(true);
  const [downloading, setD] = useState(false);
  const [activeTab, setActiveTab] = useState('web');
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [issueTypeFilter, setIssueTypeFilter] = useState(null);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [liveGitData, setLiveGitData] = useState(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [auditSubTab, setAuditSubTab] = useState('timeline');

  const getTimelineEvents = () => {
    if (!liveGitData) return [];
    const events = [];

    // Add Commits
    if (liveGitData.commits) {
      liveGitData.commits.forEach(c => {
        const emailIsMatch = c.authorEmail?.toLowerCase() === report?.email?.toLowerCase();
        const nameIsMatch = c.authorName?.toLowerCase().includes(report?.name?.toLowerCase()) || report?.name?.toLowerCase().includes(c.authorName?.toLowerCase());
        const matched = emailIsMatch || nameIsMatch;
        
        events.push({
          type: 'commit',
          date: c.date ? new Date(c.date) : new Date(),
          actor: c.authorName,
          actorEmail: c.authorEmail,
          detail: c.message,
          matched,
          sha: c.sha
        });
      });
    }

    // Add Pushes
    if (liveGitData.pushes) {
      liveGitData.pushes.forEach(p => {
        events.push({
          type: 'push',
          date: p.createdAt ? new Date(p.createdAt) : new Date(),
          actor: p.pusher,
          detail: `Pushed ${p.commitsCount} commit(s) to branch ${p.ref.replace('refs/heads/', '')}`,
          commits: p.commits
        });
      });
    }

    // Add Pulls
    if (liveGitData.pulls) {
      liveGitData.pulls.forEach(pr => {
        events.push({
          type: 'pr_create',
          date: pr.createdAt ? new Date(pr.createdAt) : new Date(),
          actor: pr.user,
          detail: `Opened Pull Request #${pr.number}: ${pr.title}`,
          state: pr.state
        });
        if (pr.mergedAt) {
          events.push({
            type: 'pr_merge',
            date: pr.mergedAt ? new Date(pr.mergedAt) : new Date(),
            actor: pr.user,
            detail: `Merged Pull Request #${pr.number}: ${pr.title}`
          });
        }
      });
    }

    return events.sort((a, b) => b.date - a.date);
  };

  const getInvolvementMetrics = (events) => {
    const commits = events.filter(e => e.type === 'commit');
    const studentCommits = commits.filter(c => c.matched);
    
    const uniqueAuthors = new Set(commits.map(c => c.actor));
    const studentDates = studentCommits.map(c => new Date(c.date).toDateString());
    const uniqueStudentDays = new Set(studentDates).size;
    
    const commitTimes = commits.map(c => new Date(c.date).getTime());
    let durationDays = 0;
    let firstCommitDate = null;
    let lastCommitDate = null;
    
    if (commitTimes.length > 0) {
      const minTime = Math.min(...commitTimes);
      const maxTime = Math.max(...commitTimes);
      firstCommitDate = new Date(minTime);
      lastCommitDate = new Date(maxTime);
      durationDays = Math.max(1, Math.ceil((maxTime - minTime) / (1000 * 60 * 60 * 24)));
    }

    let statusText = 'Low Student Involvement';
    let statusColor = 'var(--danger)';
    
    const ratio = commits.length > 0 ? (studentCommits.length / commits.length) : 0;
    
    if (ratio > 0.75 && durationDays > 3) {
      statusText = '✅ High & Consistent Involvement';
      statusColor = 'var(--success)';
    } else if (ratio > 0.40) {
      statusText = '⚠️ Moderate Involvement';
      statusColor = 'var(--warning)';
    } else if (durationDays === 1 && commits.length > 0) {
      statusText = '⚠️ Single-Day Active Session';
      statusColor = 'var(--warning)';
    } else if (commits.length > 0 && ratio > 0.75) {
      statusText = '✅ High Solo Contributor';
      statusColor = 'var(--success)';
    }

    return {
      uniqueAuthorsCount: uniqueAuthors.size,
      uniqueStudentDays,
      durationDays,
      firstCommitDate,
      lastCommitDate,
      statusText,
      statusColor,
      studentCommitsCount: studentCommits.length,
      totalCommitsCount: commits.length
    };
  };

  useEffect(() => {
    if (showAuditModal) {
      setLiveLoading(true);
      api.get(`/faculty/reports/${id}/git-live`)
        .then(res => {
          setLiveGitData(res.data);
        })
        .catch(() => {
          toast.error('Failed to load real-time Git data');
        })
        .finally(() => {
          setLiveLoading(false);
        });
    }
  }, [showAuditModal, id]);

  useEffect(() => {
    api.get(`/faculty/reports/${id}`).then(r => setReport(r.data)).catch(() => toast.error('Report not found')).finally(() => setL(false));
  }, [id]);

  const loadPdfBlob = async () => {
    if (pdfBlobUrl) return;
    setPdfLoading(true);
    try {
      const res = await api.get(`/faculty/reports/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      setPdfBlobUrl(url);
    } catch (err) {
      toast.error('Failed to load PDF report');
    } finally {
      setPdfLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'pdf') {
      loadPdfBlob();
    }
  }, [activeTab]);

  const handleKpiClick = (type) => {
    if (activeTab !== 'web') setActiveTab('web');
    if (issueTypeFilter === type) {
      setIssueTypeFilter(null);
    } else {
      setIssueTypeFilter(type);
      setTimeout(() => {
        document.getElementById('issues-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const downloadPdf = async () => {
    setD(true);
    try {
      const res = await api.get(`/faculty/reports/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = `${report.studentId}_${report.projectName}_report.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('PDF not available yet'); }
    finally { setD(false); }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!report) return null;

  const m = report.sonarMetrics || {};
  const student = report.student;
  const filteredIssues = issueTypeFilter 
    ? (report.issues || []).filter(i => i.type === issueTypeFilter)
    : (report.issues || []);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
            <h1>📋 {report.projectName}</h1>
            <p>{student?.name} ({student?.studentId}) • {report.gitAccount} • {new Date(report.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {report.gitMetadata && (
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowAuditModal(true)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.4rem', 
                  border: report.gitMetadata.auditSummary?.status !== 'PASS' ? '1px solid var(--danger)' : '1px solid var(--border)',
                  color: report.gitMetadata.auditSummary?.status !== 'PASS' ? 'var(--danger)' : 'var(--text-primary)',
                  background: report.gitMetadata.auditSummary?.status !== 'PASS' ? 'var(--danger-dim)' : 'transparent'
                }}
              >
                <span>🛡️</span> Git Integrity: {report.gitMetadata.auditSummary?.status || 'UNKNOWN'}
              </button>
            )}
            <button className="btn btn-secondary" onClick={downloadPdf} disabled={downloading}>
              {downloading ? '📥 Downloading...' : '📥 Download PDF'}
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/faculty/students')}>👥 Back to Students List</button>
          </div>
        </div>

        {/* Tab Toggle Navigation */}
        <div style={{ 
          display: 'flex', 
          gap: '0.5rem', 
          marginBottom: '1.5rem', 
          borderBottom: '1px solid var(--border)', 
          paddingBottom: '0.5rem' 
        }}>
          <button 
            className="btn" 
            onClick={() => setActiveTab('web')}
            style={{
              background: activeTab === 'web' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'web' ? 'white' : 'var(--text)',
              border: activeTab === 'web' ? '1px solid var(--primary)' : '1px solid var(--border)',
              padding: '0.5rem 1.25rem',
              fontWeight: 600,
              fontSize: '0.9rem'
            }}
          >
            📊 Web Dashboard View
          </button>
          <button 
            className="btn" 
            onClick={() => setActiveTab('pdf')}
            style={{
              background: activeTab === 'pdf' ? 'var(--primary)' : 'transparent',
              color: activeTab === 'pdf' ? 'white' : 'var(--text)',
              border: activeTab === 'pdf' ? '1px solid var(--primary)' : '1px solid var(--border)',
              padding: '0.5rem 1.25rem',
              fontWeight: 600,
              fontSize: '0.9rem'
            }}
          >
            📄 PDF Report View
          </button>
        </div>

        {activeTab === 'web' && (
          <>
            <div className={`gate-banner ${m.qualityGate === 'OK' ? 'gate-pass' : 'gate-fail'}`}>
              {m.qualityGate === 'OK' ? '✅ Quality Gate PASSED' : '❌ Quality Gate FAILED'}
            </div>

            {/* KPI Row (Interactive) */}
            <div className="kpi-grid">
              <div 
                className={`kpi-card kpi-red clickable-kpi ${issueTypeFilter === 'BUG' ? 'active-kpi-red' : ''}`}
                onClick={() => handleKpiClick('BUG')}
              >
                <div className="kpi-label">🐛 Bugs</div>
                <div className="kpi-value">{m.bugs}</div>
                <div className="kpi-hint">Click to filter</div>
              </div>
              <div 
                className={`kpi-card kpi-amber clickable-kpi ${issueTypeFilter === 'VULNERABILITY' ? 'active-kpi-amber' : ''}`}
                onClick={() => handleKpiClick('VULNERABILITY')}
              >
                <div className="kpi-label">🔒 Vulnerabilities</div>
                <div className="kpi-value">{m.vulnerabilities}</div>
                <div className="kpi-hint">Click to filter</div>
              </div>
              <div 
                className={`kpi-card kpi-blue clickable-kpi ${issueTypeFilter === 'CODE_SMELL' ? 'active-kpi-blue' : ''}`}
                onClick={() => handleKpiClick('CODE_SMELL')}
              >
                <div className="kpi-label">🌫️ Code Smells</div>
                <div className="kpi-value">{m.codeSmells}</div>
                <div className="kpi-hint">Click to filter</div>
              </div>
              <div className="kpi-card kpi-green"> <div className="kpi-label">🧪 Coverage</div>        <div className="kpi-value">{m.coverage}%</div></div>
              <div className="kpi-card kpi-purple"><div className="kpi-label">📏 Lines of Code</div>   <div className="kpi-value">{m.ncloc?.toLocaleString()}</div></div>
              <div className="kpi-card kpi-blue">  <div className="kpi-label">🔄 Duplications</div>   <div className="kpi-value">{m.duplications}%</div></div>
            </div>

            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <div className="card-title">🔰 Quality Metrics Radar</div>
              <div style={{ height: 280 }}><MetricsRadarChart metrics={m} /></div>
            </div>

            <div id="issues-section" className="card">
              <div className="card-title" style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>⚠️ Issues ({filteredIssues.length})</span>
                {issueTypeFilter && (
                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setIssueTypeFilter(null)}
                    style={{ fontSize: '0.8rem', padding: '0.25rem 0.75rem' }}
                  >
                    ✕ Clear Filter ({issueTypeFilter})
                  </button>
                )}
              </div>
              {!report.issues || report.issues.length === 0 ? (
                <div className="empty-state"><div className="icon">✅</div><p>No issues found in this project.</p></div>
              ) : (
                <IssueAccordion 
                  issues={report.issues || []} 
                  filter={issueTypeFilter || 'ALL'}
                  onFilterChange={(t) => setIssueTypeFilter(t === 'ALL' ? null : t)}
                />
              )}
            </div>
          </>
        )}

        {activeTab === 'pdf' && (
          <div className="card" style={{ padding: '0.5rem', minHeight: '600px', background: '#f8fafc', border: '1px solid var(--border)' }}>
            {pdfLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '550px', flexDirection: 'column', gap: '1rem' }}>
                <div className="spinner" />
                <p style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Generating and loading PDF Report...</p>
              </div>
            ) : pdfBlobUrl ? (
              <iframe 
                src={pdfBlobUrl} 
                title="Industrial PDF Report" 
                width="100%" 
                height="800px" 
                style={{ border: 'none', borderRadius: 'var(--radius)', background: 'white', display: 'block' }}
              />
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '550px', color: 'var(--text-muted)', fontWeight: 500 }}>
                ❌ Failed to load PDF report.
              </div>
            )}
          </div>
        )}
      </main>

      {showAuditModal && report.gitMetadata && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '2rem'
        }}>
          <div className="modal-container fade-up" style={{
            background: 'var(--bg-surface)', border: '1px solid var(--bg-border)',
            borderRadius: 'var(--radius-lg)', width: '90vw', maxWidth: '1050px',
            maxHeight: '90vh', display: 'flex', flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--bg-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'var(--bg-elevated)'
            }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <span>🛡️</span> Git Integrity & Malpractice Audit Logs
              </h2>
              <button 
                onClick={() => setShowAuditModal(false)}
                style={{
                  border: 'none', background: 'transparent', fontSize: '1.5rem',
                  cursor: 'pointer', color: 'var(--text-muted)', fontWeight: 'bold'
                }}
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1 }}>
              
              {/* Audit Status Banner */}
              {(() => {
                const status = report.gitMetadata.auditSummary?.status || 'WARNING';
                const isPass = status === 'PASS';
                const isFail = status === 'FAIL';
                
                let bannerClass = 'gate-pass';
                let bannerText = '✅ GIT AUDIT: AUTHENTICITY VERIFIED';
                let bannerDesc = 'The repository matches the student profile and is structurally clean.';
                
                if (status === 'WARNING') {
                  bannerClass = 'gate-fail'; 
                  bannerText = '⚠️ GIT AUDIT: AUDIT WARNINGS DETECTED';
                  bannerDesc = 'Potential ownership anomalies or collaborative contribution warnings detected. Review below.';
                } else if (isFail) {
                  bannerClass = 'gate-fail';
                  bannerText = '❌ GIT AUDIT: CRITICAL ANOMALIES DETECTED';
                  bannerDesc = 'Zero matching commits found for this student. High probability of plagiarism or outsourced work.';
                }

                return (
                  <div 
                    className={`gate-banner ${bannerClass}`}
                    style={status === 'WARNING' ? { background: 'var(--warning-dim)', border: '1px solid var(--warning)', color: 'var(--warning)' } : {}}
                  >
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '1.1rem' }}>{bannerText}</div>
                      <div style={{ fontWeight: '400', fontSize: '0.85rem', marginTop: '0.1rem', color: 'inherit' }}>
                        {bannerDesc}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Malpractice Warning Details (Faculty Only) */}
              {report.gitMetadata.auditSummary?.status !== 'PASS' && (
                <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.02)' }}>
                  <div className="card-title" style={{ color: 'var(--danger)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span>🚨</span> Instructor Malpractice Investigation Notes
                  </div>
                  <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--text-primary)' }}>
                    {report.gitMetadata.isFork && (
                      <li>
                        <strong>Forked Repository Detected:</strong> This project was cloned or forked from an external parent repository 
                        (<a href={report.gitMetadata.parentRepoUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
                          {report.gitMetadata.parentRepoUrl || 'parent link'}
                        </a>). The student may have copied code or templates.
                      </li>
                    )}
                    {(report.gitMetadata.auditSummary?.externalContributorsCount || 0) > 0 && (
                      <li>
                        <strong>Multi-Author Contribution:</strong> Found <strong>{report.gitMetadata.auditSummary.externalContributorsCount}</strong> contributor email(s) that do not match the registered student email. This implies external collaboration or outsourced code.
                      </li>
                    )}
                    {(report.gitMetadata.auditSummary?.studentCommitRatio || 0) < 0.50 && (
                      <li>
                        <strong>Low Student Contribution Ratio:</strong> The student is credited with only <strong>{Math.round((report.gitMetadata.auditSummary.studentCommitRatio || 0) * 100)}%</strong> of the commits in this project.
                      </li>
                    )}
                    {!report.gitMetadata.auditSummary?.studentEmailMatched && (
                      <li>
                        <strong>Email Address Mismatch:</strong> None of the commits in the repository logs were made using the student's registered email (<code>{report.email}</code>).
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Audit Metrics Cards */}
              <div className="kpi-grid">
                <div className="kpi-card kpi-blue">
                  <div className="kpi-label">👤 Student Commits</div>
                  <div className="kpi-value">
                    {Math.round((report.gitMetadata.auditSummary?.studentCommitRatio || 0) * 100)}%
                  </div>
                  <div className="kpi-sub">Matching student profile</div>
                </div>
                <div className="kpi-card kpi-purple">
                  <div className="kpi-label">📂 Fork Status</div>
                  <div className="kpi-value" style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0.5rem 0' }}>
                    {report.gitMetadata.isFork ? 'Forked Repo' : 'Original Repo'}
                  </div>
                  <div className="kpi-sub">
                    {report.gitMetadata.isFork ? 'Cloned from external parent' : 'Created fresh/original'}
                  </div>
                </div>
                <div className="kpi-card kpi-green">
                  <div className="kpi-label">👥 Other Contributors</div>
                  <div className="kpi-value">
                    {report.gitMetadata.auditSummary?.externalContributorsCount || 0}
                  </div>
                  <div className="kpi-sub">External authors found</div>
                </div>
                <div className="kpi-card kpi-amber">
                  <div className="kpi-label">📅 Repo Age</div>
                  <div className="kpi-value">
                    {report.gitMetadata.auditSummary?.repoAgeDays || 0}d
                  </div>
                  <div className="kpi-sub">Days since creation</div>
                </div>
              </div>

              {/* Core Repository Info */}
              <div className="form-grid-2">
                <div className="card" style={{ boxShadow: 'none' }}>
                  <div className="card-title">🔍 Metadata Summary</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Owner Account:</span>
                      <span style={{ fontWeight: 600 }}>{report.gitMetadata.ownerName}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Project / Slug:</span>
                      <span style={{ fontWeight: 600 }}>{report.gitMetadata.projectName}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Created On:</span>
                      <span>{report.gitMetadata.createdAt ? new Date(report.gitMetadata.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Last Pushed:</span>
                      <span>{report.gitMetadata.updatedAt ? new Date(report.gitMetadata.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ boxShadow: 'none' }}>
                  <div className="card-title">🛡️ Student Verification</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Registered Email:</span>
                      <span>{report.email}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Email Match Status:</span>
                      {report.gitMetadata.auditSummary?.studentEmailMatched ? (
                        <span className="badge badge-green">Match Confirmed</span>
                      ) : (
                        <span className="badge badge-red">No Match Found</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Registered Name:</span>
                      <span>{report.name}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--bg-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Name Match Status:</span>
                      {report.gitMetadata.auditSummary?.studentNameMatched ? (
                        <span className="badge badge-green">Match Confirmed</span>
                      ) : (
                        <span className="badge badge-red">No Match Found</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Collaborators Access List (Faculty Only) */}
              {report.gitMetadata.collaborators && report.gitMetadata.collaborators.length > 0 && (
                <div className="card" style={{ boxShadow: 'none' }}>
                  <div className="card-title">👥 Repository Collaborators & Roles</div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>GitHub Username</th>
                          <th>Admin Access</th>
                          <th>Push (Write)</th>
                          <th>Pull (Read)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.gitMetadata.collaborators.map((c, idx) => (
                          <tr key={c.username || idx}>
                            <td style={{ fontWeight: 600 }}>{c.username}</td>
                            <td>{c.permissions?.admin ? '✅ Yes' : '❌ No'}</td>
                            <td>{c.permissions?.push ? '✅ Yes' : '❌ No'}</td>
                            <td>{c.permissions?.pull ? '✅ Yes' : '❌ No'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Live Git Logs & Event Streams */}
              <div className="card" style={{ boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: 0 }}>
                  <span>🔄 Live Git Activity Stream (Direct Query)</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Not stored in local DB</span>
                </div>

                {liveLoading ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem', gap: '1rem' }}>
                    <div className="spinner" />
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>Fetching live commits, pushes, and pulls from remote Git API...</p>
                  </div>
                ) : (
                  <>
                    {/* Sub-Tab navigation inside modal */}
                    <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
                      <button 
                        className="btn btn-sm"
                        onClick={() => setAuditSubTab('timeline')}
                        style={{
                          background: auditSubTab === 'timeline' ? 'var(--primary)' : 'transparent',
                          color: auditSubTab === 'timeline' ? 'white' : 'var(--text)',
                          border: '1px solid var(--border)',
                          padding: '0.25rem 0.75rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        📊 Involvement & Collaboration Timeline
                      </button>
                      <button 
                        className="btn btn-sm"
                        onClick={() => setAuditSubTab('commits')}
                        style={{
                          background: auditSubTab === 'commits' ? 'var(--primary)' : 'transparent',
                          color: auditSubTab === 'commits' ? 'white' : 'var(--text)',
                          border: '1px solid var(--border)',
                          padding: '0.25rem 0.75rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        📝 All Commits ({liveGitData?.commits?.length || 0})
                      </button>
                      <button 
                        className="btn btn-sm"
                        onClick={() => setAuditSubTab('pushes')}
                        style={{
                          background: auditSubTab === 'pushes' ? 'var(--primary)' : 'transparent',
                          color: auditSubTab === 'pushes' ? 'white' : 'var(--text)',
                          border: '1px solid var(--border)',
                          padding: '0.25rem 0.75rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        🚀 Push Events ({liveGitData?.pushes?.length || 0})
                      </button>
                      <button 
                        className="btn btn-sm"
                        onClick={() => setAuditSubTab('pulls')}
                        style={{
                          background: auditSubTab === 'pulls' ? 'var(--primary)' : 'transparent',
                          color: auditSubTab === 'pulls' ? 'white' : 'var(--text)',
                          border: '1px solid var(--border)',
                          padding: '0.25rem 0.75rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        🔀 Pull Requests ({liveGitData?.pulls?.length || 0})
                      </button>
                    </div>

                    {/* Sub-Tab content */}
                    {auditSubTab === 'timeline' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0.5rem 0' }}>
                        {(() => {
                          const events = getTimelineEvents();
                          const m = getInvolvementMetrics(events);
                          return (
                            <>
                              <div className="kpi-grid" style={{ marginBottom: '1rem' }}>
                                <div className="kpi-card" style={{ borderLeft: `4px solid ${m.statusColor}` }}>
                                  <div className="kpi-label">👤 Student Engagement</div>
                                  <div className="kpi-value" style={{ fontSize: '1.05rem', color: m.statusColor, margin: '0.4rem 0', fontWeight: 'bold' }}>
                                    {m.statusText}
                                  </div>
                                  <div className="kpi-sub">{m.studentCommitsCount} of {m.totalCommitsCount} commits</div>
                                </div>
                                <div className="kpi-card">
                                  <div className="kpi-label">📅 Project Span</div>
                                  <div className="kpi-value" style={{ fontSize: '1.2rem', margin: '0.4rem 0', fontWeight: 'bold' }}>
                                    {m.durationDays} Active Days
                                  </div>
                                  <div className="kpi-sub">
                                    {m.firstCommitDate ? m.firstCommitDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'N/A'} - {m.lastCommitDate ? m.lastCommitDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'N/A'}
                                  </div>
                                </div>
                                <div className="kpi-card">
                                  <div className="kpi-label">📅 Student Active Days</div>
                                  <div className="kpi-value" style={{ fontSize: '1.2rem', margin: '0.4rem 0', fontWeight: 'bold' }}>
                                    {m.uniqueStudentDays} Work Days
                                  </div>
                                  <div className="kpi-sub">Unique days student committed</div>
                                </div>
                                <div className="kpi-card">
                                  <div className="kpi-label">👥 Collaboration</div>
                                  <div className="kpi-value" style={{ fontSize: '1.2rem', margin: '0.4rem 0', fontWeight: 'bold' }}>
                                    {m.uniqueAuthorsCount} Contributor(s)
                                  </div>
                                  <div className="kpi-sub">Active authors in repository</div>
                                </div>
                              </div>

                              {/* Vertical Timeline List */}
                              <div style={{ 
                                display: 'flex', 
                                flexDirection: 'column', 
                                gap: '1.25rem', 
                                borderLeft: '2px solid var(--border)', 
                                paddingLeft: '1.5rem', 
                                marginLeft: '0.75rem',
                                maxHeight: '400px',
                                overflowY: 'auto',
                                paddingRight: '0.5rem'
                              }}>
                                {events.length === 0 ? (
                                  <div className="text-center" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
                                    No live repository activity events detected.
                                  </div>
                                ) : (
                                  events.map((e, idx) => {
                                    let icon = '📝';
                                    let typeLabel = 'Commit';
                                    let typeColor = 'var(--text-muted)';
                                    
                                    if (e.type === 'push') {
                                      icon = '🚀';
                                      typeLabel = 'Push';
                                      typeColor = 'var(--primary)';
                                    } else if (e.type === 'pr_create') {
                                      icon = '🔀';
                                      typeLabel = 'PR Opened';
                                      typeColor = 'var(--warning)';
                                    } else if (e.type === 'pr_merge') {
                                      icon = '✅';
                                      typeLabel = 'PR Merged';
                                      typeColor = 'var(--success)';
                                    } else if (e.type === 'commit') {
                                      typeLabel = e.matched ? 'Student Commit' : 'External Commit';
                                      typeColor = e.matched ? 'var(--success)' : 'var(--text-muted)';
                                    }

                                    return (
                                      <div key={idx} style={{ position: 'relative' }}>
                                        {/* Node Bullet Icon */}
                                        <div style={{
                                          position: 'absolute',
                                          left: '-2.15rem',
                                          top: '0.2rem',
                                          background: 'var(--bg-surface)',
                                          border: '1px solid var(--border)',
                                          borderRadius: '50%',
                                          width: '1.5rem',
                                          height: '1.5rem',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          fontSize: '0.8rem',
                                          zIndex: 10
                                        }}>
                                          {icon}
                                        </div>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '0.8rem', color: typeColor, fontWeight: 'bold' }}>
                                              {typeLabel}
                                            </span>
                                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                              {e.date ? new Date(e.date).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                            </span>
                                          </div>
                                          <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                            {e.detail}
                                          </div>
                                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                            Actor: <strong style={{ color: 'var(--text-primary)' }}>{e.actor}</strong> {e.actorEmail ? `(${e.actorEmail})` : ''}
                                            {e.sha && (
                                              <span style={{ fontFamily: 'var(--font-mono)', marginLeft: '0.5rem', background: 'var(--bg-elevated)', padding: '0.1rem 0.3rem', borderRadius: '4px', fontSize: '0.75rem' }}>
                                                {e.sha.slice(0, 7)}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}

                    {auditSubTab === 'commits' && (
                      <div className="table-wrap" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                        {!liveGitData?.commits || liveGitData.commits.length === 0 ? (
                          <div className="text-center" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
                            No commits found in live history.
                          </div>
                        ) : (
                          <table>
                            <thead>
                              <tr>
                                <th>Commit</th>
                                <th>Author</th>
                                <th>Email</th>
                                <th>Date</th>
                                <th>Verification</th>
                              </tr>
                            </thead>
                            <tbody>
                              {liveGitData.commits.map((commit, idx) => {
                                const emailIsMatch = commit.authorEmail?.toLowerCase() === report.email?.toLowerCase();
                                const nameIsMatch = commit.authorName?.toLowerCase().includes(report.name?.toLowerCase()) || report.name?.toLowerCase().includes(commit.authorName?.toLowerCase());
                                const matched = emailIsMatch || nameIsMatch;

                                return (
                                  <tr key={commit.sha || idx}>
                                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                                      <span title={commit.sha}>{commit.sha ? commit.sha.slice(0, 7) : `C${idx}`}</span>
                                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem', fontFamily: 'inherit', fontWeight: 'bold' }}>
                                        {commit.message}
                                      </div>
                                    </td>
                                    <td>{commit.authorName}</td>
                                    <td>{commit.authorEmail}</td>
                                    <td>{commit.date ? new Date(commit.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A'}</td>
                                    <td>
                                      {matched ? (
                                        <span className="badge badge-green" style={{ fontSize: '0.65rem' }}>Student Match</span>
                                      ) : (
                                        <span className="badge badge-muted" style={{ fontSize: '0.65rem' }}>External Author</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}

                    {auditSubTab === 'pushes' && (
                      <div style={{ maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.8rem', padding: '0.2rem' }}>
                        {!liveGitData?.pushes || liveGitData.pushes.length === 0 ? (
                          <div className="text-center" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
                            No push events detected in repository activity stream.
                          </div>
                        ) : (
                          liveGitData.pushes.map((p, idx) => (
                            <div key={p.id || idx} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '1rem', background: 'var(--bg-elevated)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--primary)' }}>
                                  🚀 Pushed by: {p.pusher}
                                </span>
                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                  {p.createdAt ? new Date(p.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                                Target Branch: <code style={{ color: 'var(--primary)', fontWeight: 'bold', fontFamily: 'var(--font-mono)' }}>{p.ref.replace('refs/heads/', '')}</code> | Contains <strong>{p.commitsCount}</strong> commit(s)
                              </div>
                              {p.commits && p.commits.length > 0 && (
                                <div style={{ background: 'var(--bg-surface)', borderRadius: '6px', padding: '0.5rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                  {p.commits.map((c, cIdx) => (
                                    <div key={c.sha || cIdx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: '0.75rem' }}>{c.sha ? c.sha.slice(0, 7) : ''}</span>
                                      <span style={{ fontWeight: 600 }}>{c.message}</span>
                                      {c.authorEmail && <span style={{ color: 'var(--text-muted)', marginLeft: 'auto', fontSize: '0.75rem' }}>({c.authorEmail})</span>}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {auditSubTab === 'pulls' && (
                      <div className="table-wrap" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                        {!liveGitData?.pulls || liveGitData.pulls.length === 0 ? (
                          <div className="text-center" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
                            No pull requests found for this repository.
                          </div>
                        ) : (
                          <table>
                            <thead>
                              <tr>
                                <th>PR #</th>
                                <th>Title</th>
                                <th>Status</th>
                                <th>Creator</th>
                                <th>Timeline</th>
                              </tr>
                            </thead>
                            <tbody>
                              {liveGitData.pulls.map((pr, idx) => (
                                <tr key={pr.number || idx}>
                                  <td style={{ fontWeight: 'bold', color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>#{pr.number}</td>
                                  <td style={{ fontWeight: 600 }}>{pr.title}</td>
                                  <td>
                                    <span 
                                      className={`badge ${pr.state === 'open' ? 'badge-amber' : 'badge-green'}`} 
                                      style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', borderRadius: '4px' }}
                                    >
                                      {pr.state.toUpperCase()}
                                    </span>
                                  </td>
                                  <td>{pr.user}</td>
                                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                    <div>Created: {pr.createdAt ? new Date(pr.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'N/A'}</div>
                                    {pr.mergedAt && <div style={{ color: 'var(--success)' }}>Merged: {new Date(pr.mergedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '1rem 1.5rem', borderTop: '1px solid var(--bg-border)',
              display: 'flex', justifyContent: 'flex-end', background: 'var(--bg-elevated)'
            }}>
              <button className="btn btn-secondary" onClick={() => setShowAuditModal(false)}>
                Close Audit logs
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .clickable-kpi {
          cursor: pointer;
          position: relative;
          transition: all 0.2s ease-in-out;
        }
        .clickable-kpi:hover {
          transform: translateY(-3px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .kpi-hint {
          font-size: 0.65rem;
          color: var(--text-muted);
          margin-top: 0.25rem;
          opacity: 0.7;
        }
        .active-kpi-red {
          border: 2px solid #ef4444 !important;
          box-shadow: 0 0 12px rgba(239, 68, 68, 0.3) !important;
        }
        .active-kpi-amber {
          border: 2px solid #f59e0b !important;
          box-shadow: 0 0 12px rgba(245, 158, 11, 0.3) !important;
        }
        .active-kpi-blue {
          border: 2px solid #3b82f6 !important;
          box-shadow: 0 0 12px rgba(59, 130, 246, 0.3) !important;
        }
      `}</style>
    </div>
  );
}
