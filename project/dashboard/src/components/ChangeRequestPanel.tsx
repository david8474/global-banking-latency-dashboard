import { TriangleAlert as AlertTriangle, CircleCheck as CheckCircle, Clock } from 'lucide-react'
import type { ChangeRequest } from '../types/metrics'

interface ChangeRequestPanelProps {
  cr: ChangeRequest | null
}

const PRIORITY_STYLES: Record<string, string> = {
  HIGH: 'text-red-400 bg-red-500/10 border-red-500/30',
  MEDIUM: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  LOW: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
}

function formatRelative(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return `${Math.round(diff)}s ago`
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`
  return `${Math.round(diff / 3600)}h ago`
}

export function ChangeRequestPanel({ cr }: ChangeRequestPanelProps) {
  if (!cr) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <CheckCircle className="w-10 h-10 text-emerald-500/40 mb-3" />
        <p className="text-slate-400 text-sm">No active change requests</p>
        <p className="text-slate-600 text-xs mt-1">SLA is within threshold</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-100 font-mono">{cr.request_id}</span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[cr.priority] ?? PRIORITY_STYLES['LOW']}`}>
              {cr.priority}
            </span>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3" /> {formatRelative(cr.created_at)}
            </span>
          </div>
          <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">{cr.reason}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'P50', value: cr.metrics?.p50 },
          { label: 'P95', value: cr.metrics?.p95 },
          { label: 'P99', value: cr.metrics?.p99 },
        ].map(({ label, value }) => (
          <div key={label} className="bg-slate-800/60 rounded-lg py-2.5">
            <div className="text-lg font-bold font-mono text-amber-400">{value ?? '—'}ms</div>
            <div className="text-xs text-slate-500 uppercase tracking-widest mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mb-2">Proposed Actions</p>
        <ul className="space-y-1.5">
          {cr.proposed_actions.map((action, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
              <span className="text-sky-500 mt-0.5 shrink-0">›</span>
              {action}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <span className="text-xs text-slate-500">Approval required:</span>
        <span className={`text-xs font-medium ${cr.approval_required ? 'text-amber-400' : 'text-emerald-400'}`}>
          {cr.approval_required ? 'Yes' : 'No'}
        </span>
        <span className="text-slate-700 mx-1">·</span>
        <span className="text-xs text-slate-500">by {cr.created_by}</span>
      </div>
    </div>
  )
}
