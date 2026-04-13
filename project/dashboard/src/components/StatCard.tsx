interface StatCardProps {
  label: string
  value: string | number
  unit?: string
  sub?: string
  status?: 'ok' | 'warn' | 'critical' | 'neutral'
  large?: boolean
}

const statusColors = {
  ok: 'text-emerald-400',
  warn: 'text-amber-400',
  critical: 'text-red-400',
  neutral: 'text-sky-400',
}

const statusBorder = {
  ok: 'border-emerald-500/20 bg-emerald-500/5',
  warn: 'border-amber-500/20 bg-amber-500/5',
  critical: 'border-red-500/20 bg-red-500/5',
  neutral: 'border-sky-500/20 bg-sky-500/5',
}

export function StatCard({ label, value, unit, sub, status = 'neutral', large }: StatCardProps) {
  return (
    <div className={`rounded-xl border p-5 flex flex-col gap-1 ${statusBorder[status]}`}>
      <span className="text-xs font-medium tracking-widest uppercase text-slate-400">{label}</span>
      <div className="flex items-baseline gap-1.5 mt-1">
        <span className={`font-bold ${large ? 'text-4xl' : 'text-3xl'} ${statusColors[status]}`}>
          {value}
        </span>
        {unit && <span className="text-sm text-slate-400 font-medium">{unit}</span>}
      </div>
      {sub && <span className="text-xs text-slate-500 mt-0.5">{sub}</span>}
    </div>
  )
}
