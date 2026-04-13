import type { RegionStats } from '../types/metrics'

interface RegionTableProps {
  data: Record<string, RegionStats>
  threshold: number
}

function LatencyBar({ value, max, threshold }: { value: number; max: number; threshold: number }) {
  const pct = Math.min((value / max) * 100, 100)
  const color = value > threshold ? 'bg-red-500' : value > threshold * 0.8 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function RegionTable({ data, threshold }: RegionTableProps) {
  const entries = Object.entries(data).sort((a, b) => b[1].p95 - a[1].p95)
  const maxP95 = Math.max(...entries.map(([, v]) => v.p95), threshold)

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-800">
            {['Region', 'P50', 'P95', 'P99', 'Samples', 'Status'].map((h) => (
              <th key={h} className="text-left py-2.5 px-3 text-xs font-medium tracking-widest uppercase text-slate-500">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map(([region, stats]) => {
            const breaching = stats.p95 > threshold
            return (
              <tr key={region} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-3">
                  <span className="font-mono text-xs font-medium text-slate-200">{region}</span>
                </td>
                <td className="py-3 px-3">
                  <span className="font-mono text-sky-400">{stats.p50}ms</span>
                </td>
                <td className="py-3 px-3 min-w-[120px]">
                  <div className="flex items-center gap-2">
                    <span className={`font-mono font-semibold ${breaching ? 'text-red-400' : 'text-emerald-400'}`}>
                      {stats.p95}ms
                    </span>
                    <LatencyBar value={stats.p95} max={maxP95} threshold={threshold} />
                  </div>
                </td>
                <td className="py-3 px-3">
                  <span className="font-mono text-slate-300">{stats.p99}ms</span>
                </td>
                <td className="py-3 px-3">
                  <span className="font-mono text-slate-400 text-xs">{stats.count.toLocaleString()}</span>
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                      breaching
                        ? 'text-red-400 bg-red-500/10 border-red-500/20'
                        : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                    }`}
                  >
                    {breaching ? 'BREACH' : 'OK'}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
