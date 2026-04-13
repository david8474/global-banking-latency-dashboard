interface SlaStatusBadgeProps {
  ok: boolean
  breachPct: number
}

export function SlaStatusBadge({ ok, breachPct }: SlaStatusBadgeProps) {
  return (
    <div
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border ${
        ok
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
          : 'bg-red-500/10 border-red-500/30 text-red-400'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full animate-pulse-slow ${ok ? 'bg-emerald-400' : 'bg-red-400'}`}
      />
      {ok ? 'SLA MET' : 'SLA BREACH'}
      <span className="opacity-70 font-normal">· {breachPct}% violations</span>
    </div>
  )
}
