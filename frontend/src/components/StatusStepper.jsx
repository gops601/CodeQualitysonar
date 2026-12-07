const STAGES = [
  { key: 'cloning',       label: 'Clone Repository', icon: '📥', color: '#0056b3' },
  { key: 'scanning',      label: 'SonarQube Analysis', icon: '🔍', color: '#f59e0b' },
  { key: 'done',          label: 'Scan Complete',     icon: '✅', color: '#10b981' },
];

const ORDER = ['pending','cloning','scanning','done','failed'];

const stageIndex = (status) => {
  const map = { cloning: 0, scanning: 1, done: 2, failed: -1 };
  return map[status] ?? -1;
};

export default function StatusStepper({ status, progress }) {
  const currentStageIdx = stageIndex(status);
  const isDone          = status === 'done';
  const isFailed        = status === 'failed';

  // Progress bar % for current stage
  const progressPct = progress?.total > 0
    ? Math.round((progress.current / progress.total) * 100)
    : null;

  return (
    <div className="stepper-container">
      {/* ── Step Indicators ── */}
      <div className="stepper" style={{ display: 'flex', position: 'relative', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2.5rem', padding: '0 60px' }}>
        {/* Background Line */}
        <div style={{
          position: 'absolute',
          top: '22px', // Half of 44px circle height to center vertically
          left: '60px', // Matches the padding left
          right: '60px', // Matches the padding right
          height: '4px',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          borderRadius: '2px',
          zIndex: 1
        }}>
          {/* Active Progress Line */}
          <div style={{
            height: '100%',
            background: isFailed ? '#ef4444' : `linear-gradient(90deg, ${STAGES[0].color} 0%, ${STAGES[currentStageIdx >= 0 ? currentStageIdx : 0].color} 100%)`,
            width: `${isDone ? 100 : currentStageIdx <= 0 ? 0 : (currentStageIdx / (STAGES.length - 1)) * 100}%`,
            transition: 'width 0.5s ease',
            borderRadius: '2px'
          }} />
        </div>

        {STAGES.map((stage, i) => {
          const isCompleted = isDone || i < currentStageIdx;
          const isActive    = !isDone && i === currentStageIdx;
          const isFail      = isFailed && i === currentStageIdx;

          return (
            <div key={stage.key} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '120px',
              zIndex: 2,
              position: 'relative'
            }}>
              {/* Circle */}
              <div className={`step-circle ${isCompleted ? 'done' : isActive ? 'active' : isFail ? 'failed' : ''}`}
                style={{
                  background: isCompleted ? stage.color :
                              isActive    ? stage.color + '22' :
                              isFail      ? '#ef444422' : 'var(--bg-elevated)',
                  border: `2px solid ${isCompleted ? stage.color : isActive ? stage.color : isFail ? '#ef4444' : 'var(--border)'}`,
                  color: isCompleted ? '#fff' : isActive ? stage.color : isFail ? '#ef4444' : 'var(--text-muted)',
                  fontSize: '1.1rem',
                  width: 44, height: 44, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: isActive ? `0 0 0 4px ${stage.color}33` : 'none',
                  transition: 'all 0.4s',
                  flexShrink: 0,
                  cursor: 'default'
                }}>
                {isCompleted ? '✓' : isFail ? '✗' : isActive && status !== 'scanned'
                  ? <span style={{ animation: 'spin 2s linear infinite', display: 'inline-block' }}>{stage.icon}</span>
                  : stage.icon}
              </div>

              {/* Label */}
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textAlign: 'center',
                lineHeight: 1.25,
                marginTop: '0.5rem',
                color: isCompleted || isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                transition: 'color 0.4s',
              }}>
                {stage.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Progress Detail Card ── */}
      {progress?.message && !isDone && !isFailed && (
        <div className="progress-detail card fade-up" style={{
          marginTop: '1.25rem', padding: '1rem 1.25rem',
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        }}>
          {/* Stage label + percentage */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {STAGES[currentStageIdx]?.label || status}
            </span>
            {progressPct !== null && (
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: STAGES[currentStageIdx]?.color }}>
                {progressPct}%
              </span>
            )}
          </div>

          {/* Progress bar */}
          {progressPct !== null && (
            <div style={{
              height: 6, background: 'var(--bg-card)', borderRadius: 99, overflow: 'hidden', marginBottom: '0.75rem',
            }}>
              <div style={{
                height: '100%', borderRadius: 99,
                background: STAGES[currentStageIdx]?.color || '#58a6ff',
                width: `${progressPct}%`,
                transition: 'width 0.5s ease',
              }} />
            </div>
          )}

          {/* Scrolling message */}
          <div style={{
            fontSize: '0.82rem', color: 'var(--text-secondary)',
            fontFamily: 'var(--font-mono)',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {progress.message}
          </div>
        </div>
      )}

      {/* ── Done / Failed Summary ── */}
      {isDone && progress?.message && (
        <div className="card fade-up" style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: '#3fb95022', border: '1px solid #3fb950', textAlign: 'center' }}>
          <span style={{ color: '#3fb950', fontSize: '0.85rem', fontWeight: 600 }}>{progress.message}</span>
        </div>
      )}
      {isFailed && progress?.message && (
        <div className="card fade-up" style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: '#f8514922', border: '1px solid #f85149', textAlign: 'center' }}>
          <span style={{ color: '#f85149', fontSize: '0.85rem', fontWeight: 600 }}>{progress.message}</span>
        </div>
      )}
    </div>
  );
}
