import { RefreshCw, Activity, Server, GitBranch, CircleAlert as AlertCircle } from 'lucide-react'
import { useMetrics } from './hooks/useMetrics'
import { StatCard } from './components/StatCard'
import { SlaStatusBadge } from './components/SlaStatusBadge'
import { LatencyChart } from './components/LatencyChart'
import { RegionTable } from './components/RegionTable'
import { AppTable } from './components/AppTable'
import { ChangeRequestPanel } from './components/ChangeRequestPanel'

function Card({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-xl p-5 ${className}`}>
      <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-4">{title}</h2>
      {children}
    </div>
  )
}

function LoadingOverlay() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-400 text-sm">Connecting to metrics API…</p>
      </div>
    </div>
  )
}

function OfflineBanner() {
  return (
    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3 flex items-center gap-3 text-sm">
      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
      <span className="text-amber-300">
        Metrics API offline — start the platform with{' '}
        <code className="font-mono bg-amber-500/10 px-1.5 py-0.5 rounded text-amber-200">
          ./scripts/local_up.sh
        </code>
      </span>
    </div>
  )
}

export default function App() {
  const { summary, regions, apps, timeseries, changeRequest, loading, lastRefresh, apiOnline, refresh } = useMetrics()

  if (loading) return <LoadingOverlay />

  const threshold = summary?.sla_threshold ?? 200

  function p95Status() {
    if (!summary) return 'neutral'
    if (summary.p95 > threshold) return 'critical'
    if (summary.p95 > threshold * 0.85) return 'warn'
    return 'ok'
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-screen-xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center">
              <Activity className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <span className="text-sm font-semibold text-slate-100 tracking-tight">
                Bank Latency &amp; Stability Platform
              </span>
              <span className="hidden sm:inline text-slate-600 mx-2">·</span>
              <span className="hidden sm:inline text-xs text-slate-500">Operations Dashboard</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {summary && <SlaStatusBadge ok={summary.sla_ok} breachPct={summary.sla_breach_pct} />}
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <Server className="w-3.5 h-3.5" />
              <span className={apiOnline ? 'text-emerald-400' : 'text-red-400'}>
                {apiOnline ? 'API Online' : 'API Offline'}
              </span>
            </div>
            {lastRefresh && (
              <span className="hidden md:block text-xs text-slate-600 font-mono">
                {lastRefresh.toLocaleTimeString()}
              </span>
            )}
            <button
              onClick={() => void refresh()}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
              title="Refresh now"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-screen-xl mx-auto px-6 py-6 space-y-6">
        {!apiOnline && <OfflineBanner />}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            label="P50 Latency"
            value={summary?.p50 ?? '—'}
            unit="ms"
            sub="Median response time"
            status="neutral"
          />
          <StatCard
            label="P95 Latency"
            value={summary?.p95 ?? '—'}
            unit="ms"
            sub={`SLA threshold: ${threshold}ms`}
            status={p95Status()}
          />
          <StatCard
            label="P99 Latency"
            value={summary?.p99 ?? '—'}
            unit="ms"
            sub="99th percentile"
            status={summary && summary.p99 > threshold * 2 ? 'critical' : 'neutral'}
          />
          <StatCard
            label="Samples"
            value={summary ? summary.count.toLocaleString() : '—'}
            sub={`${summary?.sla_breach_count ?? 0} SLA breaches`}
            status="neutral"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card title="Latency Percentile Trends (P50 / P95 / P99)" className="lg:col-span-2">
            {timeseries && timeseries.buckets.length > 0 ? (
              <LatencyChart buckets={timeseries.buckets} threshold={threshold} />
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-600 text-sm">
                Collecting data… check back in ~30 seconds
              </div>
            )}
          </Card>

          <Card title="Active Change Request">
            <ChangeRequestPanel cr={changeRequest} />
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Latency by Region">
            {regions && Object.keys(regions.regions).length > 0 ? (
              <RegionTable data={regions.regions} threshold={threshold} />
            ) : (
              <p className="text-slate-600 text-sm text-center py-6">No region data yet</p>
            )}
          </Card>

          <Card title="Latency by Application">
            {apps && Object.keys(apps.apps).length > 0 ? (
              <AppTable data={apps.apps} threshold={threshold} />
            ) : (
              <p className="text-slate-600 text-sm text-center py-6">No application data yet</p>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            label="Min Latency"
            value={summary?.min ?? '—'}
            unit="ms"
            sub="Best observed"
            status="ok"
          />
          <StatCard
            label="Mean Latency"
            value={summary ? Math.round(summary.mean) : '—'}
            unit="ms"
            sub="Average"
            status="neutral"
          />
          <StatCard
            label="Max Latency"
            value={summary?.max ?? '—'}
            unit="ms"
            sub="Worst observed"
            status={summary && summary.max > 500 ? 'critical' : 'warn'}
          />
          <StatCard
            label="SLA Threshold"
            value={threshold}
            unit="ms"
            sub="P95 target"
            status="neutral"
          />
        </div>

        <footer className="flex items-center justify-between text-xs text-slate-700 pt-2 border-t border-slate-800/60 pb-4">
          <div className="flex items-center gap-2">
            <GitBranch className="w-3 h-3" />
            <span>bank-latency-stability-platform</span>
            <span className="text-slate-800">·</span>
            <span>Auto-refreshes every 15s</span>
          </div>
          <span>Environment: DEV · Mock Mode</span>
        </footer>
      </main>
    </div>
  )
}
