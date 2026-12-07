import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function BugTrendChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <defs>
          <linearGradient id="bugGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#0056b3" stopOpacity={0.1} />
            <stop offset="95%" stopColor="#0056b3" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="smellGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#64748b" stopOpacity={0.1} />
            <stop offset="95%" stopColor="#64748b" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="project" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} dy={10} />
        <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
          cursor={{ stroke: '#cbd5e1' }}
        />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: '#64748b', paddingTop: '1rem' }} />
        <Area type="monotone" dataKey="bugs" stroke="#0056b3" fill="url(#bugGrad)" strokeWidth={3} dot={{ r: 4, fill: '#0056b3', strokeWidth: 2, stroke: '#fff' }} name="Bugs" />
        <Area type="monotone" dataKey="codeSmells" stroke="#64748b" fill="url(#smellGrad)" strokeWidth={3} dot={{ r: 4, fill: '#64748b', strokeWidth: 2, stroke: '#fff' }} name="Code Smells" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
