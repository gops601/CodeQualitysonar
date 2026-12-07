import { useProgress } from '../context/ProgressContext';
import { useNavigate } from 'react-router-dom';

export default function GlobalStatusHeader() {
  const { activeReport } = useProgress();
  const navigate = useNavigate();

  if (!activeReport) return null;

  const { status, projectName, progress } = activeReport;

  // Don't show header if we are already explicitly on the submit page viewing it.
  
  let label = '';
  let color = '#0056b3'; // ICTAK Blue

  if (status === 'cloning') { label = 'Cloning Repo...'; }
  else if (status === 'scanning') { label = 'SonarQube Analysis...'; color = '#d29922'; }
  else if (status === 'done') { return null; } // Hide when done

  // Calculate percentage
  const pct = progress?.total > 0 ? Math.round((progress.current / progress.total) * 100) : null;

  return (
    <div 
      onClick={() => navigate('/submit')}
      style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'var(--bg-elevated)', borderBottom: `2px solid ${color}`,
        padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        boxShadow: '0 4px 12px rgba(0,0,0,0.2)', cursor: 'pointer'
      }}
      title="Click to view progress"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{
          width: 12, height: 12, borderRadius: '50%', background: color,
          boxShadow: `0 0 8px ${color}`, animation: 'pulse 1.5s infinite'
        }} />
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Active Analysis: {projectName}
          </div>
          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {label} {pct !== null && <span style={{ color }}>{pct}%</span>}
          </div>
        </div>
      </div>
      
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
        {progress?.message || 'Processing...'}
      </div>
    </div>
  );
}
