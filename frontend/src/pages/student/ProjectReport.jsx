import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import QualityGateBadge from '../../components/QualityGateBadge';
import IssueAccordion   from '../../components/IssueAccordion';
import MetricsRadarChart from '../../components/charts/MetricsRadarChart';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function ProjectReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setL] = useState(true);
  const [activeTab, setActiveTab] = useState('web');
  const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [issueTypeFilter, setIssueTypeFilter] = useState(null);

  useEffect(() => {
    api.get(`/student/reports/${id}`)
      .then(r => setReport(r.data))
      .catch(() => toast.error('Report not found'))
      .finally(() => setL(false));
  }, [id]);

  const loadPdfBlob = async () => {
    if (pdfBlobUrl) return;
    setPdfLoading(true);
    try {
      const res = await api.get(`/student/reports/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      setPdfBlobUrl(url);
    } catch (err) {
      toast.error('Failed to generate/load PDF report');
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

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;
  if (!report) return null;

  const m = report.sonarMetrics || {};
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
            <p>{report.gitAccount} • {new Date(report.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => {
              toast.loading('Generating PDF...', { id: 'pdf' });
              api.get(`/student/reports/${id}/pdf`, { responseType: 'blob' })
                .then(res => {
                  const url = window.URL.createObjectURL(new Blob([res.data]));
                  const link = document.createElement('a');
                  link.href = url;
                  link.setAttribute('download', `${report.projectName}_Analysis.pdf`);
                  document.body.appendChild(link);
                  link.click();
                  toast.success('PDF Downloaded', { id: 'pdf' });
                })
                .catch(() => toast.error('Failed to download PDF', { id: 'pdf' }));
            }}>📥 Download PDF</button>
            <button className="btn btn-primary" onClick={() => navigate('/student/reports')}>📋 View All Reports</button>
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
            {/* Quality Gate Banner */}
            <div className={`gate-banner ${m.qualityGate === 'OK' ? 'gate-pass' : 'gate-fail'}`}>
              {m.qualityGate === 'OK' ? '✅ Quality Gate PASSED' : '❌ Quality Gate FAILED'}
              <span style={{ fontWeight: 400, fontSize: '0.9rem', marginLeft: 'auto', color: 'inherit' }}>
                {report.name} ({report.studentId})
              </span>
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

            {/* Radar Chart */}
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <div className="card-title">🔰 Quality Metrics Overview</div>
              <div style={{ height: 280 }}><MetricsRadarChart metrics={m} /></div>
            </div>

            {/* Issues */}
            <div id="issues-section" className="card">
              <div className="card-title" style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>⚠️ Issues Found ({filteredIssues.length})</span>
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
                  reportId={report._id} 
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
