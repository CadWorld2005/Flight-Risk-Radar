import type { RiskImpactItem } from '@/types'

// ─── Risk Breakdown Panel ───────────────────────────────────────────────────
//
// Reusable component that displays individual risk/confidence factors
// as a transparent list with positive/negative visual indicators.
// Server Component safe — no 'use client' needed.

interface RiskBreakdownPanelProps {
  items: RiskImpactItem[]
  title?: string
  className?: string
}

export function RiskBreakdownPanel({
  items,
  title = 'Risk Breakdown',
  className = '',
}: RiskBreakdownPanelProps) {
  if (items.length === 0) return null

  return (
    <div className={`rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5 ${className}`}>
      <h3 className="mb-4 text-sm font-semibold text-neutral-200">{title}</h3>
      <ul className="space-y-2.5" role="list">
        {items.map((item) => (
          <li
            key={item.label}
            className="flex items-center justify-between rounded-xl bg-neutral-800/60 px-4 py-2.5"
          >
            <div className="flex items-center gap-3">
              <span className="text-base" aria-hidden="true">
                {item.icon}
              </span>
              <span className="text-sm text-neutral-300">{item.label}</span>
            </div>
            <span
              className={`text-sm font-semibold tabular-nums ${
                item.type === 'negative'
                  ? 'text-red-400'
                  : 'text-emerald-400'
              }`}
            >
              {item.type === 'negative' ? '+' : '−'}{Math.abs(item.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ─── Confidence Gauge ───────────────────────────────────────────────────────

interface ConfidenceGaugeProps {
  score: number
  level: string
  className?: string
}

export function ConfidenceGauge({ score, level, className = '' }: ConfidenceGaugeProps) {
  const color =
    score >= 70
      ? 'text-emerald-400'
      : score >= 40
        ? 'text-amber-400'
        : 'text-red-400'

  const ringColor =
    score >= 70
      ? 'stroke-emerald-400'
      : score >= 40
        ? 'stroke-amber-400'
        : 'stroke-red-400'

  // SVG ring parameters
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="relative h-36 w-36">
        <svg className="h-36 w-36 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
          {/* Background ring */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-neutral-800"
          />
          {/* Score ring */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className={ringColor}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-extrabold tabular-nums ${color}`}>
            {score}
          </span>
          <span className="text-xs font-medium text-neutral-500">/100</span>
        </div>
      </div>
      <span className={`mt-2 text-sm font-semibold ${color}`}>{level} Confidence</span>
    </div>
  )
}
