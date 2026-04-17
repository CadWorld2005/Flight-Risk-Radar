import type { ArrivalReadinessResult } from '@/types'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'

// ─── Arrival Readiness Card ─────────────────────────────────────────────────
//
// Compact gauge + advisory for the arrival experience.
// Server Component safe.

interface ArrivalReadinessCardProps {
  arrival: ArrivalReadinessResult
  className?: string
}

export function ArrivalReadinessCard({ arrival, className = '' }: ArrivalReadinessCardProps) {
  const color =
    arrival.readinessScore >= 70
      ? 'text-emerald-400'
      : arrival.readinessScore >= 40
        ? 'text-amber-400'
        : 'text-red-400'

  const ringColor =
    arrival.readinessScore >= 70
      ? 'stroke-emerald-400'
      : arrival.readinessScore >= 40
        ? 'stroke-amber-400'
        : 'stroke-red-400'

  const badgeVariant =
    arrival.status === 'Smooth'
      ? 'success'
      : arrival.status === 'Moderate'
        ? 'warning'
        : ('danger' as const)

  const radius = 40
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (arrival.readinessScore / 100) * circumference

  return (
    <div className={cn('rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5', className)}>
      <div className="mb-4 flex items-center gap-2">
        <span className="text-sm" aria-hidden="true">🛬</span>
        <h3 className="text-sm font-semibold text-neutral-200">Arrival Readiness</h3>
      </div>

      <div className="flex items-center gap-6">
        {/* Mini gauge */}
        <div className="relative flex h-24 w-24 flex-shrink-0 items-center justify-center">
          <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="#262626" strokeWidth="7" />
            <circle
              cx="50" cy="50" r={radius} fill="none"
              className={ringColor} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={circumference} strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className={cn('text-xl font-extrabold tabular-nums', color)}>
              {arrival.readinessScore}
            </span>
          </div>
        </div>

        {/* Advisory */}
        <div className="flex-1">
          <Badge variant={badgeVariant} dot className="mb-2">
            {arrival.status}
          </Badge>
          <p className="text-xs leading-relaxed text-neutral-400">{arrival.advisory}</p>
        </div>
      </div>
    </div>
  )
}
