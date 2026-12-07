import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function SonarConfig() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('settings');
  const [loading, setLoading] = useState(true);
  const [testLoading, setTestLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [config, setConfig] = useState({
    sonarHost: '',
    sonarToken: '',
    globalExclusions: [],
    testInclusions: [],
    qualityGateEnabled: false,
    minCoverage: 0,
    maxBugs: 10,
    maxVulnerabilities: 0,
    maxCodeSmells: 30,
    maxDuplicationDensity: 5.0
  });
  const [testResult, setTestResult] = useState(null);

  // Access Control: Only admin allowed
  useEffect(() => {
    if (user && user.role !== 'admin' && user.username !== 'superadmin') {
      toast.error('Access denied. Administrator privileges required.');
      navigate('/faculty/dashboard');
    }
  }, [user, navigate]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/faculty/sonar-config');
      setConfig({
        ...data,
        globalExclusions: Array.isArray(data.globalExclusions) ? data.globalExclusions : [],
        testInclusions: Array.isArray(data.testInclusions) ? data.testInclusions : []
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to load SonarQube settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && (user.role === 'admin' || user.username === 'superadmin')) {
      fetchData();
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleExclusionsChange = (e) => {
    const { name, value } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: value.split('\n').map(s => s.trim()).filter(Boolean)
    }));
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    try {
      const { data } = await api.post('/faculty/sonar-config', config);
      setConfig({
        ...data.config,
        globalExclusions: Array.isArray(data.config.globalExclusions) ? data.config.globalExclusions : [],
        testInclusions: Array.isArray(data.config.testInclusions) ? data.config.testInclusions : []
      });
      toast.success('SonarQube configurations saved successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save configuration');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTestLoading(true);
    setTestResult(null);
    try {
      const { data } = await api.post('/faculty/sonar-config/test-connection', {
        sonarHost: config.sonarHost,
        sonarToken: config.sonarToken
      });
      setTestResult(data);
      if (data.success) {
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error('An error occurred during connection testing.');
      setTestResult({
        success: false,
        message: err.message
      });
    } finally {
      setTestLoading(false);
    }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {/* Page Header */}
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 28, height: 28, color: 'var(--accent)' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
              SonarQube Settings & Quality Gates
            </h1>
            <p>Administer connections, file scanning exclusions, and enforce strict custom Quality Gate thresholds.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span className={`badge ${config.qualityGateEnabled ? 'badge-amber' : 'badge-green'}`} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 14, height: 14 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z" />
              </svg>
              {config.qualityGateEnabled ? 'Custom Quality Gates Enforced' : 'SonarQube Default Gates'}
            </span>
          </div>
        </div>

        {/* Tab Selection Header */}
        <div className="tabs-header" style={{ display: 'flex', borderBottom: '2px solid var(--bg-border)', marginBottom: '1.5rem', gap: '0.5rem' }}>
          <button 
            className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'settings' ? '3px solid var(--accent)' : '3px solid transparent',
              padding: '0.75rem 1.25rem',
              fontSize: '0.95rem',
              fontWeight: '600',
              color: activeTab === 'settings' ? 'var(--accent)' : 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 16, height: 16 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
            </svg>
            Server Connections
          </button>
          <button 
            className={`tab-btn ${activeTab === 'filters' ? 'active' : ''}`}
            onClick={() => setActiveTab('filters')}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'filters' ? '3px solid var(--accent)' : '3px solid transparent',
              padding: '0.75rem 1.25rem',
              fontSize: '0.95rem',
              fontWeight: '600',
              color: activeTab === 'filters' ? 'var(--accent)' : 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 16, height: 16 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z" />
            </svg>
            Analysis Filters & Glob Exclusions
          </button>
          <button 
            className={`tab-btn ${activeTab === 'gates' ? 'active' : ''}`}
            onClick={() => setActiveTab('gates')}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === 'gates' ? '3px solid var(--accent)' : '3px solid transparent',
              padding: '0.75rem 1.25rem',
              fontSize: '0.95rem',
              fontWeight: '600',
              color: activeTab === 'gates' ? 'var(--accent)' : 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 16, height: 16 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z" />
            </svg>
            Strict Quality Gates
          </button>
        </div>

        {/* Tab Body */}
        <div className="card fade-up" style={{ padding: '2rem', minHeight: '380px' }}>
          
          {/* TAB 1: SERVER CONNECTIONS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveConfig}>
              <div style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
                SonarQube Connection Credentials
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                Set up connection endpoints and authentication tokens to allow the scanner API calls to run and index scans.
              </p>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>SonarQube Host URL</label>
                <input 
                  className="form-input" 
                  type="url" 
                  name="sonarHost" 
                  value={config.sonarHost} 
                  onChange={handleChange} 
                  placeholder="e.g. http://sonarqube:9000"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Access Token</label>
                <input 
                  className="form-input" 
                  type="password" 
                  name="sonarToken" 
                  value={config.sonarToken} 
                  onChange={handleChange} 
                  placeholder="Enter SonarQube Access Token (token authentication)"
                  required
                />
              </div>

              {/* Connection Tester */}
              <div style={{ background: 'var(--bg-elevated)', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--bg-border)', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '2rem' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>Connection Diagnostic Test</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pings SonarQube to test configuration reachability and auth token validation.</div>
                </div>
                <button 
                  type="button"
                  className="btn btn-secondary" 
                  onClick={handleTestConnection}
                  disabled={testLoading || !config.sonarHost}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem' }}
                >
                  {testLoading ? (
                    <>
                      <div className="spinner spinner-sm" /> Testing...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 16, height: 16 }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.3 16.204a2.25 2.25 0 0 1-2.223 1.843H12a2.25 2.25 0 0 1-2.25-2.25V13.5m0-3V9a2.25 2.25 0 0 1 2.25-2.25h.75a2.25 2.25 0 0 1 2.25 2.25v1.5m0 3v1.5m0-4.5h3m-3 3h3" />
                      </svg>
                      Test Connection
                    </>
                  )}
                </button>
              </div>

              {testResult && (
                <div style={{
                  padding: '1.25rem',
                  borderRadius: '8px',
                  marginBottom: '1.5rem',
                  borderLeft: '4px solid',
                  backgroundColor: testResult.success ? 'var(--success-dim)' : 'var(--danger-dim)',
                  borderColor: testResult.success ? 'var(--success)' : 'var(--danger)',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }} className="fade-up">
                  {testResult.success ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 20, height: 20, color: 'var(--success)', flexShrink: 0 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 20, height: 20, color: 'var(--danger)', flexShrink: 0 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                  )}
                  <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>{testResult.message}</span>
                </div>
              )}

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={saveLoading}
                style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '0.5rem', height: '45px' }}
              >
                {saveLoading ? <div className="spinner spinner-sm" /> : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Save Configurations
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 2: ANALYSIS FILTERS & GLOB EXCLUSIONS */}
          {activeTab === 'filters' && (
            <form onSubmit={handleSaveConfig}>
              <div style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
                Exclusions & Inclusions Paths Configuration
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                Determine which file paths are ignored in general scanning, and define the glob matching paths for unit test exclusions. Format exclusions with one path pattern per line.
              </p>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Global File Exclusions (Glob)</label>
                <textarea 
                  className="form-input" 
                  name="globalExclusions" 
                  value={config.globalExclusions.join('\n')} 
                  onChange={handleExclusionsChange}
                  placeholder="e.g.&#10;**/node_modules/**&#10;**/dist/**&#10;**/build/**"
                  rows={8}
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem', resize: 'vertical', lineHeight: '1.4' }}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                  These directories are skipped during standard project parsing.
                </span>
              </div>

              <div className="form-group" style={{ marginBottom: '2rem' }}>
                <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Unit Test File Inclusions (Glob)</label>
                <textarea 
                  className="form-input" 
                  name="testInclusions" 
                  value={config.testInclusions.join('\n')} 
                  onChange={handleExclusionsChange}
                  placeholder="e.g.&#10;**/*.test.js&#10;**/*.spec.js&#10;**/test/**"
                  rows={6}
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem', resize: 'vertical', lineHeight: '1.4' }}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                  Determines which files count as unit tests for test coverage calculations.
                </span>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={saveLoading}
                style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '0.5rem', height: '45px' }}
              >
                {saveLoading ? <div className="spinner spinner-sm" /> : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Save Configurations
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 3: STRICT QUALITY GATES */}
          {activeTab === 'gates' && (
            <form onSubmit={handleSaveConfig}>
              <div style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
                System-Enforced Quality Gates
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                Enforce custom pass/fail guidelines on static scans. When strict gates are enabled, the project will automatically get an <code>ERROR</code> status if metrics exceed these limits.
              </p>

              <div style={{
                background: 'var(--bg-elevated)',
                padding: '1rem 1.25rem',
                borderRadius: '8px',
                border: '1px solid var(--bg-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1.75rem'
              }}>
                <div>
                  <div style={{ fontWeight: 'bold', fontSize: '0.95rem', color: 'var(--text-primary)' }}>Enforce Strict Quality Gates</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Overloads standard SonarQube quality gate statuses with local rule thresholds.</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <input 
                    type="checkbox"
                    id="qualityGateEnabled"
                    name="qualityGateEnabled"
                    checked={config.qualityGateEnabled}
                    onChange={handleChange}
                    style={{
                      width: '44px',
                      height: '24px',
                      borderRadius: '12px',
                      appearance: 'none',
                      backgroundColor: config.qualityGateEnabled ? 'var(--accent)' : 'var(--bg-border)',
                      position: 'relative',
                      outline: 'none',
                      cursor: 'pointer',
                      transition: 'background-color 0.2s',
                    }}
                  />
                  <style>{`
                    #qualityGateEnabled::before {
                      content: '';
                      position: absolute;
                      width: 20px;
                      height: 20px;
                      border-radius: 50%;
                      top: 2px;
                      left: ${config.qualityGateEnabled ? '22px' : '2px'};
                      background-color: white;
                      transition: left 0.2s;
                      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
                    }
                  `}</style>
                </div>
              </div>

              {config.qualityGateEnabled && (
                <div className="form-grid-3 fade-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Minimum Test Coverage %</label>
                    <input 
                      className="form-input" 
                      type="number" 
                      name="minCoverage" 
                      min="0"
                      max="100"
                      value={config.minCoverage} 
                      onChange={handleChange} 
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Maximum Permitted Bugs</label>
                    <input 
                      className="form-input" 
                      type="number" 
                      name="maxBugs" 
                      min="0"
                      value={config.maxBugs} 
                      onChange={handleChange} 
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Maximum Vulnerabilities</label>
                    <input 
                      className="form-input" 
                      type="number" 
                      name="maxVulnerabilities" 
                      min="0"
                      value={config.maxVulnerabilities} 
                      onChange={handleChange} 
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Maximum Code Smells</label>
                    <input 
                      className="form-input" 
                      type="number" 
                      name="maxCodeSmells" 
                      min="0"
                      value={config.maxCodeSmells} 
                      onChange={handleChange} 
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Max Line Duplication %</label>
                    <input 
                      className="form-input" 
                      type="number" 
                      name="maxDuplicationDensity" 
                      min="0"
                      max="100"
                      step="0.1"
                      value={config.maxDuplicationDensity} 
                      onChange={handleChange} 
                      required
                    />
                  </div>
                </div>
              )}

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={saveLoading}
                style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '0.5rem', height: '45px' }}
              >
                {saveLoading ? <div className="spinner spinner-sm" /> : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 18, height: 18 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Save Configurations
                  </>
                )}
              </button>
            </form>
          )}

        </div>
      </main>
    </div>
  );
}
