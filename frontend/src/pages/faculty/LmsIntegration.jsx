import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function LmsIntegration() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('settings');
  const [loading, setLoading] = useState(true);
  const [testLoading, setTestLoading] = useState(false);
  const [config, setConfig] = useState({
    protocol: 'oauth2',
    lmsName: '',
    issuerUrl: '',
    clientId: '',
    clientSecret: '',
    authEndpoint: '',
    tokenEndpoint: '',
    userinfoEndpoint: '',
    attributeEmail: 'email',
    attributeName: 'name',
    attributeRole: 'role',
    attributeStudentId: 'studentId',
    appTrustToken: '',
    isEnabled: true
  });
  const [stats, setStats] = useState({
    totalLogins: 0,
    studentLogins: 0,
    facultyLogins: 0,
    lastSyncTime: null,
    isEnabled: true,
    userDatabase: { totalUsers: 0, students: 0, faculty: 0 },
    recentLogs: []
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
      const [configRes, statsRes] = await Promise.all([
        api.get('/lms/config'),
        api.get('/lms/stats')
      ]);
      setConfig(configRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load LMS integration settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && (user.role === 'admin' || user.username === 'superadmin')) {
      fetchData();
    }
  }, [user]);

  const handleConfigChange = (e) => {
    const { name, value, type, checked } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/lms/config', config);
      setConfig(data.config);
      toast.success('SSO Configuration saved successfully!');
      // Refresh stats in case enabled state changed
      const statsRes = await api.get('/lms/stats');
      setStats(statsRes.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save configuration');
    }
  };

  const handleTestConnection = async () => {
    setTestLoading(true);
    setTestResult(null);
    try {
      const { data } = await api.post('/lms/test-connection', {
        issuerUrl: config.issuerUrl,
        protocol: config.protocol
      });
      setTestResult(data);
      if (data.success) {
        toast.success('Connection handshake passed!');
      } else {
        toast.error('Connection handshake failed.');
      }
    } catch (err) {
      toast.error('An error occurred during connection testing.');
      setTestResult({
        success: false,
        latency: 0,
        details: err.message,
        certificateTrusted: false
      });
    } finally {
      setTestLoading(false);
    }
  };

  const handleRotateTrustToken = async () => {
    if (!window.confirm('Warning: Rotating the trust token will invalidate any existing API widgets reading from this application. Are you sure you want to proceed?')) return;
    try {
      const { data } = await api.post('/lms/generate-trust-token');
      setConfig(prev => ({
        ...prev,
        appTrustToken: data.appTrustToken
      }));
      toast.success('Application Trust Token rotated successfully!');
    } catch (err) {
      toast.error('Failed to rotate token');
    }
  };

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {/* Page Header */}
        <div className="page-header">
          <div>
            <h1>🔌 LMS Single Sign-On Integration</h1>
            <p>Administer external LMS integration, authenticate accounts via SSO, and configure data-sharing metrics widgets.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span className={`badge ${config.isEnabled ? 'badge-green' : 'badge-red'}`}>
              {config.isEnabled ? '● Active' : '○ Offline'}
            </span>
          </div>
        </div>

        {/* Statistical Overview Grid */}
        <div className="kpi-grid">
          <div className="kpi-card kpi-blue">
            <span className="kpi-label">Total SSO Logins</span>
            <div className="kpi-value">{stats.totalLogins}</div>
            <span className="kpi-sub">Combined sign-ins</span>
          </div>
          <div className="kpi-card kpi-green">
            <span className="kpi-label">Student SSO Syncs</span>
            <div className="kpi-value">{stats.studentLogins}</div>
            <span className="kpi-sub">Total students provisioned</span>
          </div>
          <div className="kpi-card kpi-amber">
            <span className="kpi-label">Faculty SSO Syncs</span>
            <div className="kpi-value">{stats.facultyLogins}</div>
            <span className="kpi-sub">Total faculty matched</span>
          </div>
          <div className="kpi-card kpi-purple">
            <span className="kpi-label">System Health</span>
            <div className="kpi-value" style={{ fontSize: '1.5rem', margin: '0.5rem 0', fontWeight: 'bold' }}>
              {config.isEnabled ? 'OPERATIONAL' : 'DISABLED'}
            </div>
            <span className="kpi-sub">SSO callback listener active</span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="tabs-header">
          <button 
            className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            ⚙️ Protocol Configurations
          </button>
          <button 
            className={`tab-btn ${activeTab === 'trust' ? 'active' : ''}`}
            onClick={() => setActiveTab('trust')}
          >
            🔒 Connection & Application Trust
          </button>
          <button 
            className={`tab-btn ${activeTab === 'guide' ? 'active' : ''}`}
            onClick={() => setActiveTab('guide')}
          >
            📖 Integration API Guide
          </button>
          <button 
            className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit')}
          >
            📋 SSO Sync Audit Trail
          </button>
        </div>

        {/* Tab Body */}
        <div className="card fade-up" style={{ minHeight: '350px' }}>
          
          {/* TAB 1: PROTOCOL CONFIGURATIONS */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveConfig}>
              <div className="section-title">Single Sign-On Settings</div>
              <p className="section-desc">Manage standard attributes and SSO protocols for automatic user synchronization.</p>
              
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">SSO Protocol</label>
                  <select 
                    className="form-select" 
                    name="protocol" 
                    value={config.protocol} 
                    onChange={handleConfigChange}
                  >
                    <option value="oauth2">OAuth 2.0 / OpenID Connect (OIDC)</option>
                    <option value="saml2">SAML 2.0 Identity Assertion</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">LMS System Name</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="lmsName" 
                    value={config.lmsName} 
                    onChange={handleConfigChange} 
                    placeholder="e.g. Moodle College LMS"
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '1.25rem' }}>
                <label className="form-label">LMS Server Base (Issuer URL)</label>
                <input 
                  className="form-input" 
                  type="url" 
                  name="issuerUrl" 
                  value={config.issuerUrl} 
                  onChange={handleConfigChange} 
                  placeholder="https://lms.college.edu"
                  required
                />
              </div>

              <div className="form-grid-2" style={{ marginTop: '1.25rem' }}>
                <div className="form-group">
                  <label className="form-label">Client ID / Entity Provider ID</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="clientId" 
                    value={config.clientId} 
                    onChange={handleConfigChange} 
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Client Secret / Certificate Secret</label>
                  <input 
                    className="form-input" 
                    type="password" 
                    name="clientSecret" 
                    value={config.clientSecret} 
                    onChange={handleConfigChange}
                    required
                  />
                </div>
              </div>

              <div className="section-subtitle" style={{ marginTop: '2rem' }}>OIDC Endpoint Mapping</div>
              <div className="form-grid-3">
                <div className="form-group">
                  <label className="form-label">SSO Authorization Endpoint</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="authEndpoint" 
                    value={config.authEndpoint} 
                    onChange={handleConfigChange} 
                    placeholder="/oauth2/authorize"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Token Exchange Endpoint</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="tokenEndpoint" 
                    value={config.tokenEndpoint} 
                    onChange={handleConfigChange} 
                    placeholder="https://lms.college.edu/oauth2/token"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">User Information Endpoint</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="userinfoEndpoint" 
                    value={config.userinfoEndpoint} 
                    onChange={handleConfigChange} 
                    placeholder="https://lms.college.edu/oauth2/userinfo"
                  />
                </div>
              </div>

              <div className="section-subtitle" style={{ marginTop: '2rem' }}>User Attribute Mapping</div>
              <p className="section-desc">Map names of fields returned in LMS SAML assertions or OIDC token claims into application fields.</p>
              <div className="form-grid-4">
                <div className="form-group">
                  <label className="form-label">Email Attribute</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="attributeEmail" 
                    value={config.attributeEmail} 
                    onChange={handleConfigChange} 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Full Name Attribute</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="attributeName" 
                    value={config.attributeName} 
                    onChange={handleConfigChange} 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role Attribute</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="attributeRole" 
                    value={config.attributeRole} 
                    onChange={handleConfigChange} 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Student ID Attribute</label>
                  <input 
                    className="form-input" 
                    type="text" 
                    name="attributeStudentId" 
                    value={config.attributeStudentId} 
                    onChange={handleConfigChange} 
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '0.75rem' }}>
                <input 
                  type="checkbox" 
                  id="isEnabled" 
                  name="isEnabled" 
                  checked={config.isEnabled} 
                  onChange={handleConfigChange}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="isEnabled" style={{ fontWeight: '600', cursor: 'pointer' }}>
                  Enable single-window SSO login options on standard authorization interfaces
                </label>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <button className="btn btn-primary" type="submit" style={{ flex: 1, justifyContent: 'center' }}>
                  💾 Save Configuration
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: CONNECTION & APPLICATION TRUST */}
          {activeTab === 'trust' && (
            <div>
              {/* Connection Tester */}
              <div className="section-title">LMS Connection Tester</div>
              <p className="section-desc">Validate reachability, network latency, and SSL certificate trust details of the target LMS server.</p>
              
              <div className="connection-panel">
                <div className="conn-input-wrap">
                  <div style={{ fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>TARGET ISSUER URL</div>
                  <div style={{ fontSize: '1.1rem', fontFamily: 'monospace', padding: '0.5rem', background: 'var(--bg-elevated)', borderRadius: '6px', border: '1px solid var(--bg-border)' }}>
                    {config.issuerUrl || '(No URL configured)'}
                  </div>
                </div>
                <button 
                  className="btn btn-primary" 
                  onClick={handleTestConnection}
                  disabled={testLoading || !config.issuerUrl}
                  style={{ minWidth: '180px', justifyContent: 'center' }}
                >
                  {testLoading ? <><span className="spinner spinner-sm" /> Running Test...</> : '⚡ Run Connection Test'}
                </button>
              </div>

              {testResult && (
                <div className={`test-result-box fade-up ${testResult.success ? 'success-box' : 'error-box'}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                      {testResult.success ? '✓ Handshake Succeeded' : '✗ Handshake Failed'}
                    </div>
                    <span className="badge badge-muted">{testResult.latency} ms latency</span>
                  </div>
                  <div className="result-detail-grid">
                    <div><strong>Server Reachability:</strong> {testResult.success ? 'ONLINE' : 'OFFLINE'}</div>
                    <div><strong>SSL Certificates:</strong> {testResult.certificateTrusted ? 'TRUSTED / VALID HTTPS' : 'UNTRUSTED / LOCALHOST BYPASS'}</div>
                    <div><strong>Diagnostics:</strong> <code>{testResult.details}</code></div>
                    <div><strong>Timestamp:</strong> {new Date(testResult.timestamp).toLocaleString()}</div>
                  </div>
                </div>
              )}

              <hr className="divider" />

              {/* Two-way application trust */}
              <div className="section-title" style={{ marginTop: '2rem' }}>Integrated Application Trust</div>
              <p className="section-desc">
                Establish trust with the LMS. Generate a secure Trust Token so that your LMS Portal can securely make queries 
                and display this application's analysis graphs, quality gates, and code grades directly inside students' profiles.
              </p>

              <div className="trust-token-box">
                <div className="form-group">
                  <label className="form-label">Application Trust Token (API Key)</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input 
                      className="form-input" 
                      type="text" 
                      value={config.appTrustToken} 
                      readOnly 
                      style={{ fontFamily: 'monospace', background: 'var(--bg-elevated)' }}
                    />
                    <button className="btn btn-secondary" onClick={handleRotateTrustToken}>
                      🔄 Rotate Key
                    </button>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Send this token in the header of API requests from your LMS Server: <code>Authorization: Bearer &lt;Token&gt;</code>
                  </span>
                </div>
              </div>

              <div className="section-subtitle" style={{ marginTop: '2rem' }}>LMS Integration Endpoint Guide</div>
              <p className="section-desc">Copy this HTTP integration request to pull real-time quality gate feeds into your LMS developer portal:</p>
              <div className="code-block" style={{ color: '#abb2bf', background: '#282c34', padding: '1rem', border: 'none' }}>
                <span style={{ color: '#c678dd' }}>curl</span> -X GET <span style={{ color: '#98c379' }}>"http://localhost:5000/api/lms/portal-data"</span> \<br />
                &nbsp;&nbsp;-H <span style={{ color: '#98c379' }}>"Authorization: Bearer {config.appTrustToken || 'YOUR_TRUST_TOKEN'}"</span>
              </div>
            </div>
          )}

          {/* TAB 3: SSO SYNC AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div>
              <div className="section-title">SSO Sync History & Audit Trail</div>
              <p className="section-desc">Audit the last 10 logins synchronized and provisioned through Single Sign-On window.</p>
              
              <div className="table-wrap" style={{ marginTop: '1rem' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Identifier</th>
                      <th>Mapped Email</th>
                      <th>Role Synced</th>
                      <th>Status</th>
                      <th>Log Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentLogs && stats.recentLogs.length > 0 ? (
                      stats.recentLogs.map((log, i) => (
                        <tr key={i}>
                          <td>{new Date(log.timestamp).toLocaleString()}</td>
                          <td><strong>{log.username}</strong></td>
                          <td><code>{log.email}</code></td>
                          <td>
                            <span className={`badge ${log.role === 'admin' || log.role === 'faculty' ? 'badge-amber' : 'badge-blue'}`}>
                              {log.role}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${log.status === 'success' ? 'badge-green' : 'badge-red'}`}>
                              {log.status}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{log.details}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                          No SSO transactions recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: INTEGRATION API GUIDE */}
          {activeTab === 'guide' && (
            <div>
              <div className="section-title">📖 LMS API Integration & Redirection Guide</div>
              <p className="section-desc">
                Follow this architectural reference to connect students and faculty directly from your LMS portal using single window authentication.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem', marginTop: '1.5rem' }}>
                
                {/* Student Integration Card */}
                <div className="card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', margin: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>👨‍🎓</span>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Student Single-Window Login</h3>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.4' }}>
                    Create a launch button or link inside the LMS course homepage. Clicking it initiates authentication and logs the student straight into their assessment dashboard.
                  </p>
                  
                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)', borderRadius: '6px', padding: '0.75rem', fontSize: '0.8rem' }}>
                    <div style={{ marginBottom: '0.5rem' }}><strong>SSO Initiate URL:</strong></div>
                    <code style={{ display: 'block', wordBreak: 'break-all', color: 'var(--accent)', background: 'var(--bg-elevated)', padding: '0.4rem', borderRadius: '4px', marginBottom: '0.5rem' }}>
                      {window.location.origin}/api/lms/sso-login
                    </code>
                    <div style={{ marginBottom: '0.25rem' }}><strong>Required LMS Attributes:</strong></div>
                    <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <li><code>email</code> - Student primary email (unique key)</li>
                      <li><code>name</code> - Student full name</li>
                      <li><code>role</code> - Set to <code>'student'</code></li>
                      <li><code>studentId</code> - Unique identifier claim</li>
                      <li><code>batchNo</code> - Group/Batch (e.g. <code>'Batch 1'</code>)</li>
                    </ul>
                  </div>
                </div>

                {/* Faculty Integration Card */}
                <div className="card" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', margin: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>👩‍🏫</span>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Faculty Single-Window Login</h3>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: '1.4' }}>
                    Integrate a portal dashboard shortcut for faculty. They will bypass password entries and immediately access their assigned academic batches and student details.
                  </p>

                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)', borderRadius: '6px', padding: '0.75rem', fontSize: '0.8rem' }}>
                    <div style={{ marginBottom: '0.5rem' }}><strong>SSO Initiate URL:</strong></div>
                    <code style={{ display: 'block', wordBreak: 'break-all', color: 'var(--accent)', background: 'var(--bg-elevated)', padding: '0.4rem', borderRadius: '4px', marginBottom: '0.5rem' }}>
                      {window.location.origin}/api/lms/sso-login
                    </code>
                    <div style={{ marginBottom: '0.25rem' }}><strong>Required LMS Attributes:</strong></div>
                    <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <li><code>email</code> - Faculty primary email (unique key)</li>
                      <li><code>name</code> - Faculty display name</li>
                      <li><code>role</code> - Set to <code>'faculty'</code></li>
                      <li><code>batchNo</code> - Comma-separated assigned groups (e.g. <code>'Batch 1, Batch 2'</code>)</li>
                    </ul>
                  </div>
                </div>

              </div>

              {/* API Endpoints Catalog */}
              <div className="section-subtitle">Integrated Application API Catalog</div>
              <p className="section-desc">
                The application exposes the following endpoints for Single Sign-On and two-way metrics synchronization with the LMS portal:
              </p>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '15%' }}>Endpoint</th>
                      <th style={{ width: '10%' }}>Method</th>
                      <th style={{ width: '25%' }}>Access Level</th>
                      <th>Description & Parameters</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><code>/api/lms/sso-login</code></td>
                      <td><span className="badge badge-blue">GET</span></td>
                      <td>Public (LMS Gateway)</td>
                      <td>
                        Initiates the SSO authorization sequence. Redirects user session to LMS authorization server, which routes back to the callback.
                      </td>
                    </tr>
                    <tr>
                      <td><code>/api/lms/sso-callback</code></td>
                      <td><span className="badge badge-blue">GET</span></td>
                      <td>Public (Identity Provider)</td>
                      <td>
                        Processes authenticated attribute tokens. Performs auto-syncing/provisioning. 
                        Query Params: <code>email</code>, <code>name</code>, <code>role</code>, <code>studentId</code>, <code>batchNo</code>, <code>domain</code>.
                      </td>
                    </tr>
                    <tr>
                      <td><code>/api/lms/portal-data</code></td>
                      <td><span className="badge badge-green">GET</span></td>
                      <td>App Trust (Bearer Auth)</td>
                      <td>
                        Allows external LMS dashboards to read metrics and recent submissions. 
                        Requires header: <code>Authorization: Bearer &lt;Trust Token&gt;</code>.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Step-by-Step Integration Checklist & Deployment Notes */}
              <div className="section-subtitle" style={{ marginTop: '2.5rem' }}>📋 Step-by-Step LMS Setup & Deployment Checklist</div>
              
              <div className="steps-container">
                <div className="step-item-card">
                  <div className="step-num">1</div>
                  <div className="step-content">
                    <div className="step-item-title">Select Authentication Protocol</div>
                    <div className="step-item-desc">
                      Configure OAuth 2.0 / OIDC or SAML 2.0 on <strong>Protocol Configurations</strong> (Tab 1). 
                      Save issuer endpoints, client credentials, and attributes mapping.
                    </div>
                  </div>
                </div>

                <div className="step-item-card">
                  <div className="step-num">2</div>
                  <div className="step-content">
                    <div className="step-item-title">Add Link on LMS Site</div>
                    <div className="step-item-desc">
                      Create an external redirection hyperlink or navigation item on the LMS portal pointing to:
                      <br />
                      <code>{window.location.origin}/api/lms/sso-login</code>
                    </div>
                  </div>
                </div>

                <div className="step-item-card">
                  <div className="step-num">3</div>
                  <div className="step-content">
                    <div className="step-item-title">Configure Attribute Mapping & Syncing</div>
                    <div className="step-item-desc">
                      Ensure your LMS release claims match the mapped attributes. User accounts are matched by lowercase email.
                      If they don't exist, they are automatically provisioned.
                    </div>
                  </div>
                </div>

                <div className="step-item-card">
                  <div className="step-num">4</div>
                  <div className="step-content">
                    <div className="step-item-title">Manage Groups / Batches Mappings</div>
                    <div className="step-item-desc">
                      LMS should release the group/batch mapping inside the <code>batchNo</code> attribute.
                      For students, this gives dashboard report access. For faculty, comma-separated lists (e.g. <code>Batch 1, Batch 2</code>) grant access to manage those student lists.
                    </div>
                  </div>
                </div>

                <div className="step-item-card">
                  <div className="step-num">5</div>
                  <div className="step-content">
                    <div className="step-item-title">Enable Bidirectional Widgets</div>
                    <div className="step-item-desc">
                      To display CodeQuality metrics directly on LMS user profile widgets, configure your LMS plugin/theme 
                      to fetch <code>/api/lms/portal-data</code> using the <strong>Application Trust Token</strong> as a Bearer auth header.
                    </div>
                  </div>
                </div>
              </div>

              <div className="security-notes-box">
                <div style={{ fontWeight: 'bold', fontSize: '1rem', color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                  ⚠️ Critical Security & Deployment Notes
                </div>
                <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', lineHeight: '1.5', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <li>
                    <strong>SSL Requirement:</strong> In production deployments, OIDC/OAuth2 state exchanges require secure HTTPS endpoints. Double-check that your LMS URL starts with <code>https://</code>.
                  </li>
                  <li>
                    <strong>Trust Token Secrecy:</strong> The Application Trust Token behaves as a super-administrative key to read system metrics. Never expose this key in public client repositories or logs.
                  </li>
                  <li>
                    <strong>JIT Provisioning Rules:</strong> Just-In-Time provisioning creates passwordless users. They can access the portal directly using single-window redirects. Standard credentials log in remains unaffected.
                  </li>
                  <li>
                    <strong>Rotating Keys:</strong> If you rotate the trust token, any widgets or services configured inside your LMS calling <code>/api/lms/portal-data</code> will instantly throw <code>403 Forbidden</code> errors until updated.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .tabs-header {
          display: flex;
          border-bottom: 2px solid var(--bg-border);
          margin-bottom: 1.5rem;
          gap: 0.5rem;
        }
        .tab-btn {
          background: transparent;
          border: none;
          border-bottom: 3px solid transparent;
          padding: 0.75rem 1.25rem;
          font-size: 0.95rem;
          font-weight: 600;
          color: var(--text-muted);
          cursor: pointer;
          transition: all var(--transition);
        }
        .tab-btn:hover {
          color: var(--accent);
        }
        .tab-btn.active {
          color: var(--accent);
          border-bottom-color: var(--accent);
        }
        .section-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 0.25rem;
        }
        .section-subtitle {
          font-size: 1.1rem;
          font-weight: 700;
          color: var(--text-primary);
          border-bottom: 1px solid var(--bg-border);
          padding-bottom: 0.5rem;
          margin-bottom: 1rem;
        }
        .section-desc {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 1.25rem;
        }
        .form-grid-3 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1rem;
        }
        .form-grid-4 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }
        .connection-panel {
          display: flex;
          align-items: flex-end;
          gap: 1rem;
          background: var(--bg-elevated);
          padding: 1.25rem;
          border-radius: var(--radius);
          border: 1px solid var(--bg-border);
          margin-bottom: 1.25rem;
          flex-wrap: wrap;
        }
        .conn-input-wrap {
          flex: 1;
          min-width: 250px;
        }
        .test-result-box {
          padding: 1.25rem;
          border-radius: var(--radius);
          margin-bottom: 1.5rem;
          border-left: 5px solid;
        }
        .success-box {
          background: var(--success-dim);
          border-color: var(--success);
          color: var(--text-primary);
        }
        .error-box {
          background: var(--danger-dim);
          border-color: var(--danger);
          color: var(--text-primary);
        }
        .result-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.5rem;
          margin-top: 0.5rem;
          font-size: 0.85rem;
        }
        @media(max-width: 600px) {
          .result-detail-grid {
            grid-template-columns: 1fr;
          }
        }
        .trust-token-box {
          background: var(--bg-elevated);
          padding: 1.25rem;
          border-radius: var(--radius);
          border: 1px solid var(--bg-border);
        }
        .divider {
          border: 0;
          height: 1px;
          background: var(--bg-border);
          margin: 2rem 0;
        }
        .steps-container {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          margin-top: 1rem;
        }
        .step-item-card {
          display: flex;
          gap: 1rem;
          padding: 1rem;
          border-radius: 8px;
          border: 1px solid var(--bg-border);
          background: var(--bg-surface);
          align-items: flex-start;
          transition: border-color var(--transition);
        }
        .step-item-card:hover {
          border-color: var(--accent);
        }
        .step-num {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--accent);
          color: white;
          font-weight: 800;
          font-size: 0.85rem;
          flex-shrink: 0;
          margin-top: 0.1rem;
        }
        .step-content {
          flex: 1;
        }
        .step-item-title {
          font-weight: 700;
          font-size: 0.92rem;
          color: var(--text-primary);
        }
        .step-item-desc {
          font-size: 0.82rem;
          color: var(--text-muted);
          margin-top: 0.2rem;
          line-height: 1.4;
        }
        .security-notes-box {
          background: #fff5f5;
          border: 1px solid #fed7d7;
          padding: 1.25rem;
          border-radius: 8px;
          margin-top: 2rem;
          border-left: 4px solid #e53e3e;
          color: #9b2c2c;
        }
      `}</style>
    </div>
  );
}
