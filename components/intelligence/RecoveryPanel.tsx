import type { RecoveryResult } from '@/types'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'

// ─── Recovery Panel ─────────────────────────────────────────────────────────
//
// Displays disruption recovery status + prioritised recommendations.
// Server Component safe.

interface RecoveryPanelProps {
  recovery: RecoveryResult
  className?: string
}

const statusStyles: Record<RecoveryResult['status'], {
  badge: 'success' | 'warning' | 'danger'
  icon: string
  ring: string
}> = {
  Stable:   { badge: 'success', icon: '✅', ring: 'border-emerald-500/30' },
  Elevated: { badge: 'warning', icon: '⚠️', ring: 'border-amber-500/30' },
  Critical: { badge: 'danger',  icon: '🚨', ring: 'border-red-500/30' },
}

export function RecoveryPanel({ recovery, className = '' }: RecoveryPanelProps) {
  const style = statusStyles[recovery.status]

  return (
    <div className={cn('rounded-2xl border bg-neutral-900/80 p-5', style.ring, className)}>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base" aria-hidden="true">{style.icon}</span>
          <h3 className="text-sm font-semibold text-neutral-200">Disruption Recovery</h3>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={style.badge} dot>
            {recovery.status}
          </Badge>
          <span className="rounded-full bg-neutral-700/60 px-2 py-0.5 text-[10px] font-medium text-neutral-400">
            P{recovery.priorityLevel}
          </span>
        </div>
      </div>

      <ul className="space-y-2">
        {recovery.recommendations.map((rec, i) => (
          <li
            key={i}
            className="flex items-start gap-3 rounded-xl bg-neutral-800/60 px-4 py-3"
          >
            <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-neutral-700 text-[10px] font-bold text-neutral-300">
              {i + 1}
            </span>
            <span className="text-xs leading-relaxed text-neutral-300">{rec}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
