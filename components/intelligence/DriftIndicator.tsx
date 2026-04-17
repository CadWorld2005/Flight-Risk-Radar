import type { RiskDriftResult } from '@/types'
import { cn } from '@/lib/utils'

// ─── Drift Indicator ────────────────────────────────────────────────────────
//
// Compact card showing risk drift direction + magnitude.
// Server Component safe.

interface DriftIndicatorProps {
  drift: RiskDriftResult
  className?: string
}

export function DriftIndicator({ drift, className = '' }: DriftIndicatorProps) {
  const isUp = drift.direction === 'increased'
  const isDown = drift.direction === 'decreased'
  const isStable = drift.direction === 'stable'

  const iconBg = isUp
    ? 'bg-red-500/15'
    : isDown
      ? 'bg-emerald-500/15'
      : 'bg-neutral-700/50'

  const valColor = isUp
    ? 'text-red-400'
    : isDown
      ? 'text-emerald-400'
      : 'text-neutral-400'

  const arrow = isUp ? '↑' : isDown ? '↓' : '→'

  return (
    <div className={cn('rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5', className)}>
      <div className="flex items-center gap-4">
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl text-xl', iconBg)}>
          <span className={valColor}>{arrow}</span>
        </div>
        <div className="flex-1">
          <div className="flex items-baseline gap-2">
            <span className={cn('text-2xl font-extrabold tabular-nums', valColor)}>
              {isStable ? '—' : `${isUp ? '+' : '−'}${drift.drift}`}
            </span>
            <span className="text-xs font-medium text-neutral-500">pts</span>
          </div>
          <p className="mt-0.5 text-xs text-neutral-400">{drift.explanation}</p>
        </div>
      </div>
    </div>
  )
}
