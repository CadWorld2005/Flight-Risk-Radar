import type { Metadata } from 'next'
import { getAuthenticatedUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { DashboardChat } from '@/components/chat/DashboardChat'
import { DashboardOverview } from '@/components/dashboard/DashboardOverview'
import { ItineraryConnector } from '@/components/dashboard/ItineraryConnector'

export const metadata: Metadata = { title: 'Dashboard — FlightRiskRadar' }

// ── Helpers ──────────────────────────────────────────────────────────────────

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

function formatDate(): string {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function nameFromEmail(email: string): string {
  const local = email.split('@')[0]
  return local.charAt(0).toUpperCase() + local.slice(1)
}

// ── Feature badges shown in the "powered by" strip ──────────────────────────

const TECH_BADGES = [
  { label: 'TBO Air API',     color: 'bg-indigo-500/15 text-indigo-400 ring-indigo-500/20' },
  { label: 'AeroDataBox',     color: 'bg-sky-500/15 text-sky-400 ring-sky-500/20' },
  { label: 'Groq Llama 3.3',  color: 'bg-violet-500/15 text-violet-400 ring-violet-500/20' },
  { label: 'OpenWeather',     color: 'bg-amber-500/15 text-amber-400 ring-amber-500/20' },
  { label: 'Voice Companion', color: 'bg-rose-500/15 text-rose-400 ring-rose-500/20' },
]

// ── Feature highlight cards shown below the overview ────────────────────────

const HIGHLIGHTS = [
  {
    title: 'AI Risk Analysis',
    body: 'Every flight gets a 0–100 score built from historical delay rates, live weather, route congestion and airline performance — explained in plain English by Groq AI.',
    icon: '🧠',
    href: '/flight-intelligence',
    cta: 'Analyse a flight',
  },
  {
    title: 'Live Flight Tracking',
    body: 'Real-time GPS position with 4-tier fallback: live AeroDataBox data → schedule interpolation → on-ground → landed. Refreshes every 20 seconds.',
    icon: '📡',
    href: '/live-intelligence',
    cta: 'Track a flight',
  },
  {
    title: 'Destination Intelligence',
    body: 'Safety scores, emergency contacts, local transport reliability and travel advisories for any city — all delivered as an AI-generated briefing.',
    icon: '🗺️',
    href: '/destination-intelligence',
    cta: 'Check a destination',
  },
]

// ── Page ─────────────────────────────────────────────────────────────────────

export default async function DashboardHome() {
  const user = await getAuthenticatedUser()
  if (!user) redirect('/login')

  const name = nameFromEmail(user.email)

  return (
    <div className="space-y-10">

      {/* ── Hero greeting ── */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-heading font-bold text-neutral-100">
            {greeting()}, {name} 👋
          </h1>
          <p className="mt-1 text-body text-neutral-400">{formatDate()}</p>
        </div>
        {/* "Powered by" strip */}
        <div className="flex flex-wrap gap-1.5 sm:justify-end">
          {TECH_BADGES.map(b => (
            <span
              key={b.label}
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${b.color}`}
            >
              {b.label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Itinerary connector ── */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
          Connect an itinerary
        </h2>
        <ItineraryConnector />
      </section>

      {/* ── AI Chat ── */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
          Ask the AI assistant
        </h2>
        <DashboardChat />
      </section>

      {/* ── Stats + quick actions + recent flights ── */}
      <DashboardOverview />

      {/* ── Feature highlights ── */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
          What makes this different
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {HIGHLIGHTS.map(h => (
            <div
              key={h.title}
              className="flex flex-col gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-5"
            >
              <span className="text-2xl">{h.icon}</span>
              <div>
                <p className="text-sm font-semibold text-neutral-200">{h.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">{h.body}</p>
              </div>
              <Link
                href={h.href}
                className="mt-auto text-xs font-medium text-indigo-400 transition-colors hover:text-indigo-300"
              >
                {h.cta} →
              </Link>
            </div>
          ))}
        </div>
      </section>

    </div>
  )
}
