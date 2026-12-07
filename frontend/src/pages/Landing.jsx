import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SVGIcons = {
  SignIn: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" style={{ width: 18, height: 18, marginRight: 8, display: 'inline-block', verticalAlign: 'middle' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
    </svg>
  ),
  Search: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="#0056b3" style={{ width: 44, height: 44, margin: '0 auto 1rem', display: 'block' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.608 10.608Z" />
    </svg>
  ),
  Document: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="#0056b3" style={{ width: 44, height: 44, margin: '0 auto 1rem', display: 'block' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  ),
  Chart: (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="#0056b3" style={{ width: 44, height: 44, margin: '0 auto 1rem', display: 'block' }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v5.625c0 .621-.504 1.125-1.125 1.125h-2.25A1.125 1.125 0 0 1 3 18.75v-5.625ZM13.5 9.75c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v9c0 .621-.504 1.125-1.125 1.125h-2.25A1.125 1.125 0 0 1 13.5 18.75v-9ZM6.75 20.25H21M8.25 9.75H6v2.25h2.25v-2.25ZM6 8.25h2.25V6H6v2.25Z" />
    </svg>
  )
};

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const go = () => {
    if (!user) navigate('/login');
    else if (user.role === 'faculty' || user.role === 'admin') navigate('/faculty/dashboard');
    else navigate('/student/dashboard');
  };

  const logoUrl = "https://ictkerala.org/uploads/2024/05/LOGO_ICTAK-ENG-Black-Text.png";

  return (
    <div style={{ minHeight: '100vh', background: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', color: '#1a1a1a' }}>
      <div style={{ marginBottom: '2rem' }}>
        <img src={logoUrl} alt="ICTAK Logo" style={{ height: '80px', objectFit: 'contain' }} />
      </div>
      
      <h1 style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 800, color: '#0056b3', marginBottom: '1rem' }}>
        CodeQuality Analyzer
      </h1>
      <p style={{ fontSize: '1.25rem', color: '#4b5563', maxWidth: 600, marginBottom: '0.5rem', fontWeight: 500 }}>
        Professional code quality analysis powered by <strong style={{ color: '#0056b3' }}>SonarQube</strong>.
      </p>
      <p style={{ fontSize: '1rem', color: '#6b7280', maxWidth: 500, marginBottom: '3rem' }}>
        Submit your GitHub project, get a full static analysis, and receive a professional PDF report explaining every issue with code examples.
      </p>

      <div style={{ display: 'flex', gap: '1.2rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '4rem' }}>
        <button className="btn btn-primary" style={{ padding: '0.9rem 2.5rem', fontSize: '1.05rem', backgroundColor: '#0056b3', borderColor: '#0056b3', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }} onClick={go}>
          {SVGIcons.SignIn} Portal Sign In
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: '2rem', maxWidth: 900, width: '100%' }}>
        {[
          { icon: SVGIcons.Search, title: 'SonarQube Analysis', desc: 'Full static analysis of your code and quality gate verification' },
          { icon: SVGIcons.Document, title: 'PDF Reports',        desc: 'Professional downloadable reports for your projects' },
          { icon: SVGIcons.Chart, title: 'Live Dashboard',     desc: 'Visual KPIs and charts to track your coding progress' },
        ].map(f => (
          <div key={f.title} className="card" style={{ textAlign: 'center', padding: '2rem', background: '#f8fafc', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
            {f.icon}
            <div style={{ fontWeight: 700, fontSize: '1.15rem', color: '#0056b3', marginBottom: '0.5rem' }}>{f.title}</div>
            <div style={{ fontSize: '0.95rem', color: '#4b5563', lineHeight: 1.5 }}>{f.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

