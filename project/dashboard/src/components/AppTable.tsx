import type { RegionStats } from '../types/metrics'

interface AppTableProps {
  data: Record<string, RegionStats>
  threshold: number
}

const APP_LABELS: Record<string, string> = {
  BANK_APP_CORE: 'Core Banking',
  BANK_APP_MOBILE: 'Mobile',
  BANK_APP_WEB: 'Web Portal',
  BANK_APP_TRADING: 'Trading',
}

export function AppTable({ data, threshold }: AppTableProps) {
  const entries = Object.entries(data).sort((a, b) => b[1].p95 - a[1].p95)

  return (
    <div className="space-y-2">
      {entries.map(([app, stats]) => {
        const breaching = stats.p95 > threshold
        const pct = Math.min((stats.p95 / (threshold * 1.5)) * 100, 100)
        return (
          <div key={app} className="flex items-center gap-4 py-2.5 px-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/60 transition-colors">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-200 truncate">
                  {APP_LABELS[app] ?? app}
                </span>
                <div className="flex items-center gap-3 ml-4 shrink-0">
                  <span className="text-xs text-slate-500 font-mono">p50: {stats.p50}ms</span>
                  <span className={`text-sm font-semibold font-mono ${breaching ? 'text-red-400' : 'text-emerald-400'}`}>
                    p95: {stats.p95}ms
                  </span>
                </div>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    breaching ? 'bg-red-500' : stats.p95 > threshold * 0.8 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
