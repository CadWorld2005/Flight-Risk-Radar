import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-neutral-950" aria-labelledby="hero-heading">
      {/* Subtle gradient backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute left-1/2 top-0 h-[800px] w-[1200px] -translate-x-1/2 -translate-y-1/4 rounded-full bg-gradient-to-br from-indigo-950/60 via-violet-950/40 to-transparent blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {/* Top spacer + content */}
        <div className="mx-auto max-w-3xl pb-20 pt-24 text-center lg:pb-28 lg:pt-32">
          {/* Pill badge */}
          <div className="mb-8 flex justify-center animate-fadeIn">
            <Badge variant="brand" dot className="px-4 py-1.5 text-detail">
              Now in public beta — Try it free
            </Badge>
          </div>

          {/* Headline */}
          <h1
            id="hero-heading"
            className="text-display-sm font-bold tracking-tight text-neutral-100 sm:text-display animate-slideUp"
          >
            Travel with{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-400 bg-clip-text text-transparent bg-[length:200%_auto] animate-[shimmer_3s_linear_infinite]">
              intelligence
            </span>
            <br />
            not just hope.
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-6 max-w-xl text-body-lg text-neutral-400 animate-slideUp [animation-delay:100ms]">
            FlightRiskRadar analyzes thousands of signals in real time — weather, delays,
            airport congestion, and more — so you always know what&apos;s ahead.
          </p>

          {/* CTA buttons */}
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row animate-slideUp [animation-delay:200ms]">
            <Link
              href="/dashboard"
              className="btn-primary-lg group w-full sm:w-auto"
            >
              Start for free
              <svg className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
            <a
              href="#how-it-works"
              className="btn-secondary-lg w-full sm:w-auto"
            >
              See how it works
            </a>
          </div>

          {/* Social proof stats */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 animate-slideUp [animation-delay:300ms]">
            {[
              { stat: '2,400+', label: 'Travelers' },
              { stat: '87',     label: 'Countries' },
              { stat: '99.7%',  label: 'Uptime' },
              { stat: '<2s',    label: 'Analysis time' },
            ].map(({ stat, label }) => (
              <div key={label} className="flex items-center gap-2">
                <span className="text-title font-bold text-neutral-100">{stat}</span>
                <span className="text-detail text-neutral-500">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dashboard preview */}
        <div className="relative -mt-4 mb-20 animate-slideUp [animation-delay:400ms]">
          <div className="rounded-2xl bg-white/[0.02] p-2.5 ring-1 ring-white/[0.06] lg:rounded-3xl lg:p-4">
            <div className="relative overflow-hidden rounded-xl bg-neutral-900 shadow-float ring-1 ring-white/5 lg:rounded-2xl">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 border-b border-white/5 bg-neutral-800/60 px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-neutral-600" />
                  <div className="h-2.5 w-2.5 rounded-full bg-neutral-600" />
                  <div className="h-2.5 w-2.5 rounded-full bg-neutral-600" />
                </div>
                <div className="mx-auto flex h-6 w-64 items-center justify-center rounded-md bg-neutral-700/40 text-micro text-neutral-500">
                  <svg className="mr-1.5 h-2.5 w-2.5 text-emerald-400" fill="currentColor" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" /></svg>
                  app.flightriskradar.com/dashboard
                </div>
              </div>

              {/* Dashboard mock */}
              <div className="grid h-72 grid-cols-4 gap-0 p-4 sm:h-96">
                {/* Sidebar */}
                <div className="col-span-1 hidden flex-col gap-2 border-r border-white/5 pr-4 sm:flex">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="h-5 w-5 rounded-md bg-indigo-500/30" />
                    <div className="h-2.5 w-16 rounded bg-neutral-700/40" />
                  </div>
                  {['Dashboard', 'Flights', 'Destinations', 'Support'].map((item, i) => (
                    <div key={item} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${i === 1 ? 'bg-indigo-500/10' : ''}`}>
                      <div className={`h-2.5 w-2.5 rounded ${i === 1 ? 'bg-indigo-400/80' : 'bg-neutral-700/40'}`} />
                      <span className={`text-micro ${i === 1 ? 'text-indigo-300/90 font-medium' : 'text-neutral-600'}`}>{item}</span>
                    </div>
                  ))}
                </div>

                {/* Main */}
                <div className="col-span-4 pl-0 sm:col-span-3 sm:pl-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="h-4 w-36 rounded bg-neutral-700/40" />
                    <div className="flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2 py-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-micro text-emerald-400/90">Live</span>
                    </div>
                  </div>

                  {/* Stat cards */}
                  <div className="mb-4 grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Risk Score', value: '34', color: 'amber', width: '34%' },
                      { label: 'Delay Prob.', value: '12%', color: 'emerald', width: '12%' },
                      { label: 'Confidence', value: '94%', color: 'indigo', width: '94%' },
                    ].map(({ label, value, color, width }) => (
                      <div key={label} className={`rounded-lg bg-${color}-500/10 p-2.5`}>
                        <div className={`mb-1 text-micro font-medium text-${color}-400/60`}>{label}</div>
                        <div className="text-base font-bold text-white/80">{value}</div>
                        <div className="mt-1.5 h-0.5 rounded-full bg-white/5">
                          <div className={`h-0.5 rounded-full bg-${color}-400/60`} style={{ width }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Flight rows */}
                  <div className="space-y-1.5">
                    {[
                      { code: 'EK203', route: 'DXB → DEL', risk: 'Low', riskColor: 'emerald' },
                      { code: 'AI115', route: 'DEL → LHR', risk: 'Low', riskColor: 'emerald' },
                      { code: 'BA178', route: 'LHR → JFK', risk: 'Moderate', riskColor: 'amber' },
                    ].map((flight) => (
                      <div key={flight.code} className="flex items-center gap-3 rounded-lg bg-white/[0.03] px-3 py-2">
                        <div className="flex h-5 w-5 items-center justify-center rounded bg-neutral-700/50 text-micro font-bold text-neutral-400">
                          {flight.code.slice(0, 2)}
                        </div>
                        <div className="flex-1 flex items-center gap-2">
                          <span className="text-micro font-semibold text-neutral-300">{flight.code}</span>
                          <span className="text-micro text-neutral-600">{flight.route}</span>
                        </div>
                        <div className={`rounded-full bg-${flight.riskColor}-500/10 px-2 py-0.5 text-micro font-medium text-${flight.riskColor}-400/80`}>
                          {flight.risk}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Featured-in logos */}
        <div className="border-t border-neutral-800 py-12 text-center animate-fadeIn [animation-delay:600ms]">
          <p className="mb-6 text-micro font-medium uppercase tracking-widest text-neutral-500">Featured in</p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
            {['TechCrunch', 'Forbes', 'Wired', 'Bloomberg'].map((name) => (
              <span key={name} className="text-base font-semibold tracking-tight text-neutral-600 transition-colors hover:text-neutral-400">
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
