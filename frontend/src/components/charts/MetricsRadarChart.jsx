import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function MetricsRadarChart({ metrics }) {
  if (!metrics) return null;
  const maxBugs  = Math.max(metrics.bugs || 0, 20);
  const data = [
    { metric: 'Bugs',        value: Math.min((metrics.bugs || 0) / maxBugs * 100, 100) },
    { metric: 'Vuln',        value: Math.min((metrics.vulnerabilities || 0) * 10, 100) },
    { metric: 'Code Smells', value: Math.min((metrics.codeSmells || 0) / 2, 100) },
    { metric: 'Coverage',    value: metrics.coverage || 0 },
    { metric: 'Complexity',  value: Math.min((metrics.complexity || 0) / 2, 100) },
  ];

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data}>
        <PolarGrid stroke="#e2e8f0" />
        <PolarAngleAxis dataKey="metric" tick={{ fill: '#64748b', fontSize: 11 }} />
        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 9 }} />
        <Radar name="Metrics" dataKey="value" stroke="#0056b3" fill="#0056b3" fillOpacity={0.15} strokeWidth={2} />
        <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
