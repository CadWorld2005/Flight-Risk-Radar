import type { TimelineStep } from '@/types'
import { cn } from '@/lib/utils'

// ─── Confidence Timeline ────────────────────────────────────────────────────
//
// Vertical timeline of actionable pre-departure steps.
// Server Component safe.

interface ConfidenceTimelineProps {
  steps: TimelineStep[]
  title?: string
  className?: string
}

const urgencyColors: Record<TimelineStep['urgency'], string> = {
  low: 'border-emerald-500 bg-emerald-500',
  medium: 'border-amber-500 bg-amber-500',
  high: 'border-red-500 bg-red-500',
}

const urgencyLine: Record<TimelineStep['urgency'], string> = {
  low: 'bg-emerald-500/30',
  medium: 'bg-amber-500/30',
  high: 'bg-red-500/30',
}

export function ConfidenceTimeline({
  steps,
  title = 'Confidence Timeline',
  className = '',
}: ConfidenceTimelineProps) {
  if (steps.length === 0) return null

  return (
    <div className={cn('rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5', className)}>
      <div className="mb-5 flex items-center gap-2">
        <span className="text-sm" aria-hidden="true">🗓️</span>
        <h3 className="text-sm font-semibold text-neutral-200">{title}</h3>
      </div>

      <div className="relative space-y-0">
        {steps.map((step, i) => {
          const isLast = i === steps.length - 1
          return (
            <div key={step.day} className="relative flex gap-4 pb-6 last:pb-0">
              {/* Vertical line */}
              {!isLast && (
                <div
                  className={cn(
                    'absolute left-[15px] top-8 h-[calc(100%-16px)] w-0.5',
                    urgencyLine[step.urgency],
                  )}
                />
              )}

              {/* Dot */}
              <div className="relative z-10 flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center">
                <div className={cn('h-3 w-3 rounded-full border-2', urgencyColors[step.urgency])} />
              </div>

              {/* Content */}
              <div className="flex-1 rounded-xl bg-neutral-800/60 p-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm" aria-hidden="true">{step.icon}</span>
                  <span className="text-xs font-semibold text-neutral-200">{step.day}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">{step.action}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
