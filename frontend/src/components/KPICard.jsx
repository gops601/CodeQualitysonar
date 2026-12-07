export default function KPICard({ label, value, sub, variant = 'blue', icon }) {
  return (
    <div className={`kpi-card kpi-${variant} fade-up`}>
      <div className="kpi-label">{icon} {label}</div>
      <div className="kpi-value">{value ?? '—'}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}
