import type { ExplainableFactor } from '@/types'
import { cn } from '@/lib/utils'

// ─── Explainable AI Panel ───────────────────────────────────────────────────
//
// Displays weighted contributions with visual bars for each factor.
// Clear positive vs negative indicators. Dark SaaS theme.
// Server Component safe.

interface ExplainablePanelProps {
  factors: ExplainableFactor[]
  title?: string
  className?: string
}

export function ExplainablePanel({
  factors,
  title = 'AI Explanation',
  className = '',
}: ExplainablePanelProps) {
  if (factors.length === 0) return null

  const maxContribution = Math.max(...factors.map(f => Math.abs(f.contribution)), 1)

  return (
    <div className={cn('rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5', className)}>
      <div className="mb-4 flex items-center gap-2">
        <span className="text-sm" aria-hidden="true">🧠</span>
        <h3 className="text-sm font-semibold text-neutral-200">{title}</h3>
      </div>

      <ul className="space-y-3" role="list">
        {factors.map((factor) => {
          const barWidth = Math.round((Math.abs(factor.contribution) / maxContribution) * 100)
          const isPositive = factor.direction === 'positive'
          const isNegative = factor.direction === 'negative'

          return (
            <li key={factor.label} className="rounded-xl bg-neutral-800/60 p-4">
              {/* Header row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-base" aria-hidden="true">{factor.icon}</span>
                  <span className="text-sm font-medium text-neutral-200">{factor.label}</span>
                  <span className="rounded-full bg-neutral-700/60 px-2 py-0.5 text-[10px] font-medium text-neutral-400">
                    {Math.round(factor.weight * 100)}% weight
                  </span>
                </div>
                <span
                  className={cn(
                    'text-sm font-bold tabular-nums',
                    isPositive && 'text-emerald-400',
                    isNegative && 'text-red-400',
                    !isPositive && !isNegative && 'text-neutral-400',
                  )}
                >
                  {isPositive ? '+' : isNegative ? '−' : ''}{Math.abs(factor.contribution)}
                </span>
              </div>

              {/* Description */}
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">{factor.description}</p>

              {/* Bar */}
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-700/50">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    isPositive && 'bg-emerald-400',
                    isNegative && 'bg-red-400',
                    !isPositive && !isNegative && 'bg-neutral-500',
                  )}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
