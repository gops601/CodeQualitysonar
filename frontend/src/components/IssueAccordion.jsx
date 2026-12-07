import { useState } from 'react';

const SEVERITY_COLOR = {
  BLOCKER:  '#f85149', CRITICAL: '#f85149',
  MAJOR:    '#d29922', MINOR:    '#58a6ff', INFO: '#8b949e',
};
const TYPE_ICON   = { BUG: '🐛', VULNERABILITY: '🔒', CODE_SMELL: '🌫️' };
const SEV_ICON    = { BLOCKER:'🔴', CRITICAL:'🔴', MAJOR:'🟠', MINOR:'🟡', INFO:'🔵' };

export default function IssueAccordion({ issues = [], reportId = null, filter: propFilter, onFilterChange }) {
  const [open,       setOpen]       = useState(null);
  const [localFilter, setLocalFilter] = useState('ALL');
  const [sevFilter,  setSev]        = useState('ALL');

  const filter = onFilterChange ? propFilter : localFilter;
  const setFilter = onFilterChange ? onFilterChange : setLocalFilter;

  const types = ['ALL','BUG','VULNERABILITY','CODE_SMELL'];
  const sevs  = ['ALL','BLOCKER','CRITICAL','MAJOR','MINOR','INFO'];

  // Keep track of original indices after filtering
  const filteredWithIdx = issues
    .map((issue, originalIdx) => ({ issue, originalIdx }))
    .filter(({ issue }) =>
      (filter === 'ALL' || issue.type === filter) &&
      (sevFilter === 'ALL' || issue.severity === sevFilter)
    );

  return (
    <div>
      {/* ── Filter Bar ── */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        {types.map(t => (
          <button key={t} onClick={() => setFilter(t)}
            className={`btn btn-sm ${filter === t ? 'btn-primary' : 'btn-secondary'}`}>
            {t === 'ALL' ? `All (${issues.length})` : TYPE_ICON[t] + ' ' + t.replace('_',' ')}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {sevs.map(s => (
          <button key={s} onClick={() => setSev(s)}
            className={`btn btn-sm ${sevFilter === s ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: '0.7rem' }}>
            {s === 'ALL' ? 'All Severity' : `${SEV_ICON[s]} ${s}`}
          </button>
        ))}
      </div>

      {/* ── Result count ── */}
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
        Showing <strong style={{ color: 'var(--text-primary)' }}>{filteredWithIdx.length}</strong> of {issues.length} issues
      </div>

      {filteredWithIdx.length === 0 && (
        <div className="empty-state"><div className="icon">✅</div><p>No issues in this category.</p></div>
      )}

      {filteredWithIdx.map(({ issue, originalIdx }, displayIdx) => {
        const sColor = SEVERITY_COLOR[issue.severity] || '#8b949e';
        const lineRange = issue.endLine && issue.endLine !== issue.line
          ? `Lines ${issue.line}–${issue.endLine}` : `Line ${issue.line}`;

        return (
          <div className="issue-accordion" key={originalIdx}>
            {/* ── Header ── */}
            <div className={`issue-header ${open === displayIdx ? 'open' : ''}`}
              onClick={() => setOpen(open === displayIdx ? null : displayIdx)}>
              <span style={{ fontSize: '1.1rem' }}>{TYPE_ICON[issue.type] || '⚠️'}</span>

              <span className="badge" style={{ background: sColor + '22', color: sColor, flexShrink: 0 }}>
                {SEV_ICON[issue.severity]} {issue.severity}
              </span>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {issue.ruleName || issue.message}
                </div>
                <div className="issue-header-sub" style={{ fontSize: '0.72rem', marginTop: '0.1rem' }}>
                  📄 {issue.component} · {lineRange}
                  {issue.effort && <span style={{ marginLeft: '0.5rem' }}>⏱ {issue.effort}</span>}
                </div>
              </div>

              {/* Tags */}
              {issue.tags?.length > 0 && (
                <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                  {issue.tags.slice(0, 2).map(t => (
                    <span key={t} className="badge badge-muted" style={{ fontSize: '0.65rem' }}>{t}</span>
                  ))}
                </div>
              )}

              <span className="chevron">▼</span>
            </div>

            {/* ── Body ── */}
            {open === displayIdx && (
              <div className="issue-body fade-up">

                {/* Issue meta row */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem', padding: '0.75rem', background: 'var(--bg-elevated)', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Rule: </span>
                    <code style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{issue.rule}</code>
                  </div>
                  <div style={{ fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>File: </span>
                    <code style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{issue.component}</code>
                  </div>
                  <div style={{ fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Location: </span>
                    <code style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{lineRange}</code>
                  </div>
                  {issue.effort && (
                    <div style={{ fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Fix effort: </span>
                      <span style={{ color: 'var(--warning)', fontWeight: 600 }}>{issue.effort}</span>
                    </div>
                  )}
                  {issue.status && (
                    <div style={{ fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Status: </span>
                      <span className="badge badge-muted" style={{ fontSize: '0.65rem' }}>{issue.status}</span>
                    </div>
                  )}
                </div>

                {/* SonarQube message */}
                <div className="ai-section">
                  <div className="ai-section-title">🔎 SonarQube Finding</div>
                  <div className="ai-section-body">{issue.message}</div>
                </div>

                {/* Code Snippet */}
                {issue.codeSnippet && (
                  <div className="ai-section">
                    <div className="ai-section-title">📋 Code Snippet</div>
                    <div className="code-block">{issue.codeSnippet}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

