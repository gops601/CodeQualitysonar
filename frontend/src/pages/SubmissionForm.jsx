import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import Sidebar from '../components/Sidebar';
import StatusStepper from '../components/StatusStepper';
import api from '../api/axios';
import toast from 'react-hot-toast';

const SVGIcons = {
  Submit: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" style={{ width: 22, height: 22, display: 'inline-block', verticalAlign: 'middle', marginRight: 8 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  ),
  Globe: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16, marginRight: 6, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A8.982 8.982 0 0 1 12 21c-2.485 0-4.5-4.03-4.5-9" />
    </svg>
  ),
  Lock: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 16, height: 16, marginRight: 6, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
    </svg>
  ),
  Help: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" style={{ width: 14, height: 14, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z" />
    </svg>
  ),
  Lightning: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 18, height: 18, marginRight: 6, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
    </svg>
  ),
  Info: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 18, height: 18, marginRight: 6, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 1 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.852l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
    </svg>
  ),
  Key: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" style={{ width: 18, height: 18, marginRight: 6, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
    </svg>
  ),
  ErrorCircle: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 60, height: 60, color: 'var(--danger)', margin: '0 auto 1.5rem', display: 'block' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  )
};

export default function SubmissionForm() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm] = useState({
    studentId: user?.studentId || '', name: user?.name || '', email: user?.email || '',
    gitAccount: '', projectName: '', repoType: 'public', gitUsername: '', gitPassword: '',
  });
  const [status, setStatus]     = useState(null); // null, 'polling', 'failed'
  const [reportStatus, setRS]   = useState('pending');
  const [progress, setProgress] = useState(null);
  const [reportId, setReportId] = useState(null);
  const [loading, setLoading]   = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  
  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const { activeReport } = useProgress();

  useEffect(() => {
    if (!status && activeReport) {
      setReportId(activeReport._id);
      if (['cloning', 'scanning', 'pending'].includes(activeReport.status)) {
        setStatus('polling');
        pollStatus(activeReport._id);
      } else if (activeReport.status === 'done') {
        navigate(`/student/reports/${activeReport._id}`);
      }
    }
  }, [activeReport, status, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/submit', form);
      setReportId(data.reportId);
      setStatus('polling');
      toast.success('Analysis started! This may take a few minutes.');
      pollStatus(data.reportId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
      setLoading(false);
    }
  };

  const pollStatus = (id) => {
    const interval = setInterval(async () => {
      try {
        const { data } = await api.get(`/status/${id}`);
        setRS(data.status);
        if (data.progress) setProgress(data.progress);
        
        if (data.status === 'done') {
          clearInterval(interval);
          setLoading(false);
          toast.success('🎉 Analysis complete! Redirecting...');
          setTimeout(() => {
            navigate(`/student/reports/${id}`);
          }, 1500);
        } else if (data.status === 'failed') {
          clearInterval(interval);
          setStatus('failed');
          setLoading(false);
          toast.error('Analysis failed: ' + (data.errorMessage || 'Unknown error'));
        }
      } catch { 
        clearInterval(interval); 
        setLoading(false); 
      }
    }, 3000);
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 style={{ display: 'flex', alignItems: 'center' }}>{SVGIcons.Submit} Submit Project</h1>
            <p>Enter your Git repository details to trigger a professional code quality scan.</p>
          </div>
        </div>

        {status === null && (
          <div className="card fade-up" style={{ maxWidth: 720 }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Student ID</label>
                  <input className="form-input" value={form.studentId} onChange={set('studentId')} placeholder="S2024001" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={form.name} onChange={set('name')} placeholder="John Doe" required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" type="email" value={form.email} onChange={set('email')} placeholder="student@college.edu" required />
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Git Account Name</label>
                  <input className="form-input" value={form.gitAccount} onChange={set('gitAccount')} placeholder="github-username" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Project / Repository Name</label>
                  <input className="form-input" value={form.projectName} onChange={set('projectName')} placeholder="my-awesome-project" required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Repository Type</label>
                <div className="radio-group">
                  {[
                    ['public', <>{SVGIcons.Globe} GitHub Public</>],
                    ['private', <>{SVGIcons.Lock} GitHub Private</>],
                  ].map(([val,lbl]) => (
                    <label key={val} className={`radio-card ${form.repoType === val ? 'selected' : ''}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <input type="radio" name="repoType" value={val} checked={form.repoType === val} onChange={set('repoType')} style={{ display: 'none' }} />
                      {lbl}
                    </label>
                  ))}
                </div>
              </div>

              {(form.repoType === 'private' || form.repoType === 'bitbucket_private') && (
                <div className="form-grid-2 fade-up" style={{ marginBottom: '0.5rem' }}>
                  <div className="form-group">
                    <label className="form-label">
                      {form.repoType.startsWith('bitbucket') ? 'Bitbucket Username' : 'GitHub Username'}
                    </label>
                    <input 
                      className="form-input" 
                      value={form.gitUsername} 
                      onChange={set('gitUsername')} 
                      placeholder={form.repoType.startsWith('bitbucket') ? 'your-bitbucket-user' : 'your-github-user'} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      {form.repoType.startsWith('bitbucket') ? 'App Password / Token' : 'Password / Token'}
                    </label>
                    <input 
                      className="form-input" 
                      type="password" 
                      value={form.gitPassword} 
                      onChange={set('gitPassword')} 
                      placeholder={form.repoType.startsWith('bitbucket') ? 'App Password' : 'ghp_xxxxxxxxxxxx'} 
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Need help linking this repository type?
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowGuide(!showGuide)}
                    style={{
                      border: 'none',
                      background: showGuide ? 'var(--accent)' : 'var(--bg-elevated)',
                      color: showGuide ? '#ffffff' : 'var(--text-muted)',
                      cursor: 'pointer',
                      borderRadius: '4px',
                      padding: '0.25rem 0.5rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.75rem',
                      fontWeight: 'bold',
                      transition: 'all var(--transition)',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                    }}
                    title="Toggle connection guide"
                  >
                    {SVGIcons.Help} Setup Help
                  </button>
                </div>

                {showGuide && (
                  <div className="fade-up" style={{
                    padding: '1.25rem',
                    background: 'var(--bg-elevated)',
                    border: '1px dashed var(--bg-border)',
                    borderRadius: 'var(--radius)',
                    fontSize: '0.85rem',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                    lineHeight: '1.5'
                  }}>
                    {form.repoType === 'public' && (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', color: 'var(--accent)' }}>
                          {SVGIcons.Globe} GitHub Public Repository Guide
                        </div>
                        <div style={{ color: 'var(--text-muted)' }}>
                          To scan a public GitHub repository, provide:
                          <ul style={{ paddingLeft: '1.25rem', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            <li><strong>Git Account Name</strong>: The GitHub username or organization name.</li>
                            <li><strong>Project / Repository Name</strong>: The repository name.</li>
                          </ul>
                          <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-mono)', background: 'var(--bg-surface)', padding: '0.5rem', borderRadius: '6px', fontSize: '0.75rem', border: '1px solid var(--bg-border)' }}>
                            URL Format: https://github.com/{"<username>"}/{"<repository>"}.git
                          </div>
                        </div>
                      </>
                    )}
                    {form.repoType === 'private' && (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', color: 'var(--accent)' }}>
                          {SVGIcons.Key} GitHub Private Connection Setup (Token Required)
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-muted)' }}>
                          <p>To clone a private GitHub repository, you must generate a <strong>Personal Access Token (classic)</strong>:</p>
                          <ol style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            <li>Log in to your <strong>GitHub</strong> account and go to <strong>Settings</strong>.</li>
                            <li>Scroll down and click <strong>Developer Settings</strong> (left sidebar).</li>
                            <li>Select <strong>Personal access tokens</strong> &gt; <strong>Tokens (classic)</strong>.</li>
                            <li>Click <strong>Generate new token (classic)</strong>, name it (e.g., <code>CodeQuality Scanner</code>).</li>
                            <li>Select the <strong>repo</strong> scope checkbox (allows cloning private repos).</li>
                            <li>Click <strong>Generate token</strong> and copy it immediately.</li>
                          </ol>
                          <p style={{ marginTop: '0.25rem' }}>
                            Enter your GitHub username and paste the Personal Access Token in the credentials fields above.
                          </p>
                        </div>
                      </>
                    )}
                    {form.repoType === 'bitbucket_public' && (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', color: 'var(--accent)' }}>
                          {SVGIcons.Globe} Bitbucket Public Repository Guide
                        </div>
                        <div style={{ color: 'var(--text-muted)' }}>
                          To scan a public Bitbucket repository, provide:
                          <ul style={{ paddingLeft: '1.25rem', marginTop: '0.25rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            <li><strong>Git Account Name</strong>: The Bitbucket Workspace ID or Username.</li>
                            <li><strong>Project / Repository Name</strong>: The repository slug.</li>
                          </ul>
                          <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-mono)', background: 'var(--bg-surface)', padding: '0.5rem', borderRadius: '6px', fontSize: '0.75rem', border: '1px solid var(--bg-border)' }}>
                            URL Format: https://bitbucket.org/{"<workspace>"}/{"<repository>"}.git
                          </div>
                        </div>
                      </>
                    )}
                    {form.repoType === 'bitbucket_private' && (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', color: 'var(--accent)' }}>
                          {SVGIcons.Key} Bitbucket Private Connection Setup (App Password Required)
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-muted)' }}>
                          <p>To clone a private Bitbucket repository, you must generate an <strong>App Password</strong>:</p>
                          <ol style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            <li>Log in to your <strong>Bitbucket</strong> account.</li>
                            <li>Click your profile avatar (bottom-left) and select <strong>Personal settings</strong>.</li>
                            <li>Under Access management on the left sidebar, select <strong>App passwords</strong>.</li>
                            <li>Click <strong>Create app password</strong>, label it (e.g., <code>CodeQuality Scanner</code>).</li>
                            <li>Select <strong>Repositories: Read</strong> permission (required to clone).</li>
                            <li>Click <strong>Create</strong> and copy the generated password.</li>
                          </ol>
                          <p style={{ marginTop: '0.25rem' }}>
                            Enter your Bitbucket username and paste the app password in the credentials fields above.
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '0.9rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {loading ? <><span className="spinner spinner-sm" /> Starting…</> : <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>{SVGIcons.Lightning} Start Scan & Analysis</span>}
              </button>
            </form>
          </div>
        )}

        {status === 'polling' && (
          <div className="card fade-up" style={{ maxWidth: 720 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="spinner" style={{ width: 40, height: 40 }}></div>
              <div>
                <h2 style={{ marginBottom: '0.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>{SVGIcons.Submit} Analysis in Progress</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  Please stay on this page while we scan your code.
                </p>
              </div>
            </div>
            
            <StatusStepper status={reportStatus} progress={progress} />

            <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--bg-elevated)', borderRadius: 12, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="pulse-dot"></span>
                {progress?.message || 'Initialising pipeline...'}
              </div>
            </div>
          </div>
        )}

        {status === 'failed' && (
          <div className="card fade-up" style={{ maxWidth: 720, textAlign: 'center' }}>
            {SVGIcons.ErrorCircle}
            <h2 style={{ color: 'var(--danger)', marginBottom: '0.5rem' }}>Analysis Failed</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Check your repository URL, credentials, or contact your administrator.</p>
            <button className="btn btn-secondary" onClick={() => { setStatus(null); setRS('pending'); setLoading(false); }}>Try Again</button>
          </div>
        )}
      </main>
      
      <style>{`
        .pulse-dot {
          width: 8px; height: 8px; background: var(--accent); border-radius: 50%;
          display: inline-block; animation: pulse 1.5s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.5); opacity: 0.5; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
