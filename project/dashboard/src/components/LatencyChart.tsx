import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts'
import type { TimeseriesBucket } from '../types/metrics'

interface LatencyChartProps {
  buckets: TimeseriesBucket[]
  threshold: number
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

interface TooltipProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-xl text-xs">
      <p className="text-slate-400 mb-2 font-mono">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-300 uppercase tracking-wide">{p.name}</span>
          <span className="font-semibold ml-auto pl-4" style={{ color: p.color }}>
            {p.value}ms
          </span>
        </div>
      ))}
    </div>
  )
}

export function LatencyChart({ buckets, threshold }: LatencyChartProps) {
  const data = buckets.map((b) => ({ ...b, time: formatTime(b.time) }))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="gradP99" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradP95" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradP50" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="time"
          tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono' }}
          axisLine={false}
          tickLine={false}
          unit="ms"
          width={52}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: 11, paddingTop: 12, fontFamily: 'Inter' }}
          formatter={(v) => <span className="text-slate-400 uppercase tracking-wide text-xs">{v}</span>}
        />
        <ReferenceLine
          y={threshold}
          stroke="#ef4444"
          strokeDasharray="4 4"
          strokeWidth={1.5}
          label={{ value: `SLA ${threshold}ms`, fill: '#ef4444', fontSize: 10, fontFamily: 'Inter' }}
        />
        <Area type="monotone" dataKey="p99" name="p99" stroke="#f43f5e" strokeWidth={1.5} fill="url(#gradP99)" dot={false} />
        <Area type="monotone" dataKey="p95" name="p95" stroke="#f97316" strokeWidth={2} fill="url(#gradP95)" dot={false} />
        <Area type="monotone" dataKey="p50" name="p50" stroke="#38bdf8" strokeWidth={2} fill="url(#gradP50)" dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
