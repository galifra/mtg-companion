import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ManaCurveBucket } from '../../lib/legality'

export function ManaCurveChart({ data }: { data: ManaCurveBucket[] }) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2e2a3a" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#9c96ad', fontSize: 12 }} axisLine={{ stroke: '#2e2a3a' }} />
          <YAxis allowDecimals={false} tick={{ fill: '#9c96ad', fontSize: 12 }} axisLine={{ stroke: '#2e2a3a' }} />
          <Tooltip
            contentStyle={{ background: '#1a1822', border: '1px solid #3a3448', borderRadius: 6, fontSize: 12 }}
            labelStyle={{ color: '#e6e2f0' }}
            cursor={{ fill: 'rgba(251,191,36,0.08)' }}
          />
          <Bar dataKey="count" fill="#f5b942" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
