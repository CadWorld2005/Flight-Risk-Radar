import { SectionContainer, SectionHeading } from '@/components/ui/SectionContainer'

const steps = [
  {
    number: '01',
    title: 'Connect your itinerary',
    description:
      'Paste a flight number, forward a booking confirmation, or link your travel inbox. FlightRiskRadar ingests your trip automatically.',
    visual: (
      <div className="flex flex-col gap-2 rounded-xl border border-neutral-700 bg-neutral-800/70 p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15">
            <svg className="h-4 w-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <div className="h-2 w-32 rounded bg-neutral-700" />
            <div className="mt-1 h-2 w-20 rounded bg-neutral-800" />
          </div>
        </div>
        <div className="rounded-lg bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-400">
          ✓ Itinerary detected — EK203 DXB → DEL · Mar 15
        </div>
      </div>
    ),
  },
  {
    number: '02',
    title: 'AI analyses every signal',
    description:
      'Within seconds, our models scan weather systems, airport congestion, airline operations, and historical data to compute your risk score.',
    visual: (
      <div className="flex flex-col gap-3 rounded-xl border border-neutral-700 bg-neutral-800/70 p-4 shadow-soft">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-300">AI Analysis</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live
          </span>
        </div>
        {['Weather systems', 'ATC congestion', 'Airline reliability', 'Historical delays'].map((item, i) => (
          <div key={item} className="flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-neutral-700">
              <div
                className="h-1.5 rounded-full bg-indigo-400"
                style={{ width: `${[85, 60, 92, 74][i]}%`, transition: 'width 1s ease' }}
              />
            </div>
            <span className="w-24 truncate text-xs text-neutral-500">{item}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    number: '03',
    title: 'Get your risk briefing',
    description:
      'Receive a plain-English risk briefing with the overall score, key risk drivers, and AI-recommended actions — before you head to the airport.',
    visual: (
      <div className="rounded-xl border border-neutral-700 bg-neutral-800/70 p-4 shadow-soft">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-200">Risk Briefing</span>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">Low · 18/100</span>
        </div>
        <p className="text-xs leading-relaxed text-neutral-400">
          Your flight has a{' '}
          <strong className="text-neutral-200">12% chance of delay</strong>.
          Minor weather activity at DXB is expected but should clear before departure. No action required.
        </p>
        <div className="mt-3 flex gap-2">
          <div className="rounded-lg bg-neutral-700/50 px-2.5 py-1 text-xs font-medium text-neutral-300">View details</div>
          <div className="rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-400">Set alert</div>
        </div>
      </div>
    ),
  },
]

export function HowItWorks() {
  return (
    <SectionContainer id="how-it-works">
      <SectionHeading
        eyebrow="How it works"
        title="Three steps to total clarity"
        description="From itinerary to insight in under 30 seconds. No setup required."
      />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-8">
        {steps.map((step, index) => (
          <div key={step.number} className="relative flex flex-col gap-6">
            {/* Connector line */}
            {index < steps.length - 1 && (
              <div className="absolute left-5 top-10 hidden h-px w-[calc(100%+2rem)] border-t border-dashed border-neutral-700 lg:block" aria-hidden="true" />
            )}

            {/* Step number */}
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-detail font-bold text-white shadow-glow-sm">
              {step.number}
            </div>

            {/* Text */}
            <div>
              <h3 className="text-title font-semibold text-neutral-100">{step.title}</h3>
              <p className="mt-2 text-body leading-relaxed text-neutral-400">{step.description}</p>
            </div>

            {/* Visual */}
            {step.visual}
          </div>
        ))}
      </div>
    </SectionContainer>
  )
}
