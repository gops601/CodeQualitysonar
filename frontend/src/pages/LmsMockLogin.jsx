import { useState } from 'react';

export default function LmsMockLogin() {
  const [mode, setMode] = useState('persona'); // 'persona' or 'custom'
  const [selectedPersona, setSelectedPersona] = useState('student');
  const [customUser, setCustomUser] = useState({
    name: 'Alex Mercer',
    email: 'alex.mercer@ictak.edu.in',
    role: 'student',
    studentId: 'STU-100293',
    batchNo: 'Batch 2',
    domain: 'Cyber Security'
  });
  const [authorizing, setAuthorizing] = useState(false);
  const [authStep, setAuthStep] = useState(0);

  const personas = {
    student: {
      name: 'John Doe (Student)',
      email: 'john.doe@ictak.edu.in',
      role: 'student',
      studentId: 'STU-987654',
      batchNo: 'Batch 1',
      domain: 'AI & Data Science'
    },
    faculty: {
      name: 'Dr. Jane Smith (Faculty)',
      email: 'jane.smith@ictak.org',
      role: 'faculty',
      studentId: '',
      batchNo: 'Batch 1',
      domain: 'Full Stack Development'
    }
  };

  const handleAuthorize = () => {
    setAuthorizing(true);
    const user = mode === 'persona' ? personas[selectedPersona] : customUser;
    
    // Simulate interactive OAuth authentication stages
    setTimeout(() => {
      setAuthStep(1); // Exchanging OIDC tokens
      setTimeout(() => {
        setAuthStep(2); // Redirecting...
        setTimeout(() => {
          // Send request back to callback endpoint
          const params = new URLSearchParams({
            email: user.email,
            name: user.name.replace(/ \(Student\)|\/ Faculty\)/g, ''),
            role: user.role,
            studentId: user.role === 'student' ? user.studentId : '',
            batchNo: user.batchNo || 'Batch 1',
            domain: user.domain || 'AI & Data Science',
            protocol: 'oauth2'
          });
          
          window.location.href = `/api/lms/sso-callback?${params.toString()}`;
        }, 800);
      }, 800);
    }, 800);
  };

  return (
    <div className="lms-auth-container">
      <div className="lms-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="lms-logo-badge">LMS</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1rem', letterSpacing: '0.05em' }}>ICTAK LEARNING PLATFORM</div>
            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.6)' }}>SINGLE WINDOW IDENTITY PROVIDER</div>
          </div>
        </div>
        <div className="lms-secure-lock">🔒 SECURED OIDC INTERFACE</div>
      </div>

      <div className="lms-auth-card">
        {authorizing ? (
          <div className="lms-loading-flow">
            <div className="lms-pulse-circle">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 40, height: 40 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
            </div>
            <h3>SSO Authorization Handshake</h3>
            
            <div className="flow-steps">
              <div className={`flow-step ${authStep >= 0 ? 'active' : ''}`}>
                <div className="step-dot" /> Verified Client App ID
              </div>
              <div className={`flow-step ${authStep >= 1 ? 'active' : ''}`}>
                <div className="step-dot" /> Exchanged OAuth2 Grant Tokens
              </div>
              <div className={`flow-step ${authStep >= 2 ? 'active' : ''}`}>
                <div className="step-dot" /> Redirecting to CodeQuality Analyzer...
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="lms-auth-title">
              <h2>Authorize CodeQuality</h2>
              <p>The application <strong>CodeQuality Analyzer</strong> is requesting access to verify your academic profile identity.</p>
            </div>

            <div className="toggle-container">
              <button 
                className={`toggle-btn ${mode === 'persona' ? 'active' : ''}`}
                onClick={() => setMode('persona')}
              >
                👥 Choose Demo Persona
              </button>
              <button 
                className={`toggle-btn ${mode === 'custom' ? 'active' : ''}`}
                onClick={() => setMode('custom')}
              >
                ✏️ Custom Identity Data
              </button>
            </div>

            {mode === 'persona' ? (
              <div className="persona-selection">
                <div 
                  className={`persona-card ${selectedPersona === 'student' ? 'selected' : ''}`}
                  onClick={() => setSelectedPersona('student')}
                >
                  <div className="persona-icon">👨‍🎓</div>
                  <div>
                    <div className="persona-name">John Doe</div>
                    <div className="persona-email">john.doe@ictak.edu.in</div>
                    <span className="persona-badge student-badge">STUDENT</span>
                  </div>
                </div>

                <div 
                  className={`persona-card ${selectedPersona === 'faculty' ? 'selected' : ''}`}
                  onClick={() => setSelectedPersona('faculty')}
                >
                  <div className="persona-icon">👩‍🏫</div>
                  <div>
                    <div className="persona-name">Dr. Jane Smith</div>
                    <div className="persona-email">jane.smith@ictak.org</div>
                    <span className="persona-badge faculty-badge">FACULTY</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="custom-form">
                <div className="form-group-lms">
                  <label>Full Name</label>
                  <input 
                    type="text" 
                    value={customUser.name} 
                    onChange={e => setCustomUser({...customUser, name: e.target.value})} 
                  />
                </div>
                <div className="form-group-lms">
                  <label>Email Address</label>
                  <input 
                    type="email" 
                    value={customUser.email} 
                    onChange={e => setCustomUser({...customUser, email: e.target.value})} 
                  />
                </div>
                <div className="form-row-lms">
                  <div className="form-group-lms">
                    <label>Role</label>
                    <select 
                      value={customUser.role} 
                      onChange={e => setCustomUser({...customUser, role: e.target.value})}
                    >
                      <option value="student">Student</option>
                      <option value="faculty">Faculty</option>
                    </select>
                  </div>
                  {customUser.role === 'student' && (
                    <div className="form-group-lms">
                      <label>Student ID</label>
                      <input 
                        type="text" 
                        value={customUser.studentId} 
                        onChange={e => setCustomUser({...customUser, studentId: e.target.value})} 
                      />
                    </div>
                  )}
                </div>
                <div className="form-row-lms">
                  <div className="form-group-lms">
                    <label>Academic Batch</label>
                    <input 
                      type="text" 
                      value={customUser.batchNo} 
                      onChange={e => setCustomUser({...customUser, batchNo: e.target.value})} 
                    />
                  </div>
                  <div className="form-group-lms">
                    <label>Course Domain</label>
                    <input 
                      type="text" 
                      value={customUser.domain} 
                      onChange={e => setCustomUser({...customUser, domain: e.target.value})} 
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="consent-clause">
              By clicking Authorize, you consent to sharing your full name, email address, academic role, batch number, and domain credentials with the CodeQuality assessment suite.
            </div>

            <div className="action-buttons">
              <button className="btn-lms btn-lms-primary" onClick={handleAuthorize}>
                ✓ Authorize & Log In
              </button>
              <button 
                className="btn-lms btn-lms-secondary" 
                onClick={() => window.location.href = '/login'}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .lms-auth-container {
          min-height: 100vh;
          background: linear-gradient(135deg, #101c30 0%, #070d18 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          font-family: 'Inter', -apple-system, sans-serif;
          color: #ffffff;
          padding: 2rem;
        }
        .lms-header-bar {
          width: 100%;
          max-width: 480px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }
        .lms-logo-badge {
          background: #ff7c24;
          color: white;
          font-weight: 900;
          font-size: 1rem;
          padding: 0.35rem 0.6rem;
          border-radius: 8px;
          letter-spacing: 0.05em;
        }
        .lms-secure-lock {
          font-size: 0.72rem;
          font-weight: 700;
          color: #10b981;
          background: rgba(16,185,129,0.1);
          border: 1px solid rgba(16,185,129,0.2);
          padding: 0.25rem 0.5rem;
          border-radius: 20px;
        }
        .lms-auth-card {
          width: 100%;
          max-width: 480px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(12px);
          border-radius: 16px;
          padding: 2rem;
          box-shadow: 0 20px 40px rgba(0,0,0,0.4);
        }
        .lms-auth-title {
          text-align: center;
          margin-bottom: 1.5rem;
        }
        .lms-auth-title h2 {
          font-size: 1.5rem;
          font-weight: 800;
          margin-bottom: 0.5rem;
          background: linear-gradient(90deg, #ff7c24, #ffb574);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .lms-auth-title p {
          font-size: 0.85rem;
          color: #a0aec0;
          line-height: 1.5;
        }
        .toggle-container {
          display: flex;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.05);
          border-radius: 8px;
          padding: 0.25rem;
          margin-bottom: 1.5rem;
        }
        .toggle-btn {
          flex: 1;
          background: transparent;
          border: none;
          color: #a0aec0;
          padding: 0.5rem;
          font-size: 0.82rem;
          font-weight: 600;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .toggle-btn.active {
          background: rgba(255, 124, 36, 0.15);
          color: #ff7c24;
          border: 1px solid rgba(255, 124, 36, 0.2);
        }
        .persona-selection {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          margin-bottom: 1.5rem;
        }
        .persona-card {
          display: flex;
          align-items: center;
          gap: 1rem;
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.06);
          padding: 0.85rem 1.25rem;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .persona-card:hover {
          background: rgba(255,255,255,0.04);
          border-color: rgba(255,255,255,0.1);
        }
        .persona-card.selected {
          background: rgba(255, 124, 36, 0.05);
          border-color: #ff7c24;
        }
        .persona-icon {
          font-size: 1.75rem;
        }
        .persona-name {
          font-weight: 700;
          font-size: 0.95rem;
        }
        .persona-email {
          font-size: 0.8rem;
          color: #a0aec0;
          margin-top: 0.1rem;
        }
        .persona-badge {
          display: inline-block;
          font-size: 0.65rem;
          font-weight: 700;
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
          margin-top: 0.35rem;
        }
        .student-badge {
          background: rgba(66, 153, 225, 0.15);
          color: #4299e1;
        }
        .faculty-badge {
          background: rgba(159, 122, 234, 0.15);
          color: #9f7aec;
        }
        .custom-form {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          margin-bottom: 1.5rem;
        }
        .form-group-lms {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }
        .form-group-lms label {
          font-size: 0.75rem;
          font-weight: 700;
          color: #a0aec0;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .form-group-lms input, .form-group-lms select {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          padding: 0.55rem 0.75rem;
          color: white;
          font-size: 0.875rem;
          outline: none;
          transition: all 0.2s;
        }
        .form-group-lms input:focus {
          border-color: #ff7c24;
          background: rgba(255,255,255,0.07);
        }
        .form-row-lms {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.75rem;
        }
        .consent-clause {
          font-size: 0.7rem;
          color: #718096;
          line-height: 1.4;
          margin-bottom: 1.5rem;
          background: rgba(0,0,0,0.1);
          padding: 0.75rem;
          border-radius: 6px;
          border: 1px solid rgba(255,255,255,0.02);
        }
        .action-buttons {
          display: flex;
          gap: 0.75rem;
        }
        .btn-lms {
          flex: 1;
          padding: 0.75rem;
          border-radius: 8px;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          border: none;
        }
        .btn-lms-primary {
          background: #ff7c24;
          color: white;
        }
        .btn-lms-primary:hover {
          background: #f56a0d;
          transform: translateY(-1px);
        }
        .btn-lms-secondary {
          background: rgba(255,255,255,0.08);
          color: #e2e8f0;
          border: 1px solid rgba(255,255,255,0.04);
        }
        .btn-lms-secondary:hover {
          background: rgba(255,255,255,0.12);
        }
        .lms-loading-flow {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 2rem 0;
        }
        .lms-pulse-circle {
          color: #ff7c24;
          background: rgba(255, 124, 36, 0.1);
          width: 80px;
          height: 80px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: lmsPulse 1.5s infinite;
          margin-bottom: 1.5rem;
        }
        @keyframes lmsPulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 124, 36, 0.4); }
          70% { transform: scale(1); box-shadow: 0 0 0 15px rgba(255, 124, 36, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 124, 36, 0); }
        }
        .flow-steps {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          margin-top: 1.5rem;
          align-self: flex-start;
          width: 100%;
        }
        .flow-step {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-size: 0.85rem;
          color: #4a5568;
          transition: color 0.4s;
        }
        .flow-step.active {
          color: #e2e8f0;
        }
        .step-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #4a5568;
          transition: background 0.4s;
        }
        .flow-step.active .step-dot {
          background: #ff7c24;
          box-shadow: 0 0 8px #ff7c24;
        }
      `}</style>
    </div>
  );
}
