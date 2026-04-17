'use client'

/**
 * DashboardOverview
 *
 * Fetches and renders:
 *   - Stats cards (flights monitored, avg risk score, active alerts, upcoming trips)
 *   - Quick action cards for the 4 main features
 *   - Recent flights table
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

// ─── Types ───────────────────────────────────────────────────────────────────

interface Stats {
  flightsMonitored: number
  avgRiskScore: number
  activeAlerts: number
  uniqueRoutes: number
  upcomingTrips: number
}

interface Flight {
  id: string
  airline: string
  code: string
  origin: string
  destination: string
  date: string
  time: string
  risk: number | null
  riskLabel: string
  riskVariant: 'success' | 'warning' | 'danger' | 'neutral'
  price: number | null
  currency: string | null
  liveStatus: string | null
  depDelay: number | null
  source: 'analysis'
}

// ─── Quick actions ────────────────────────────────────────────────────────────

const QUICK_ACTIONS = [
  {
    label: 'Flight Intelligence',
    description: 'Deep-dive risk analysis for any flight',
    href: '/flight-intelligence',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    color: 'text-indigo-400',
  },
  {
    label: 'Live Intelligence',
    description: 'Real-time position & telemetry tracking',
    href: '/live-intelligence',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'text-emerald-400',
  },
  {
    label: 'Destination Intel',
    description: 'Safety scores & travel advisories',
    href: '/destination-intelligence',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    color: 'text-amber-400',
  },
  {
    label: 'Saved Trips',
    description: 'Your monitored and upcoming trips',
    href: '/saved-trips',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    ),
    color: 'text-rose-400',
  },
]

// ─── Risk colour helper ───────────────────────────────────────────────────────

function riskColor(score: number): string {
  if (score <= 25) return 'text-emerald-400'
  if (score <= 60) return 'text-amber-400'
  return 'text-red-400'
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, accent }: {
  label: string
  value: string | number
  sub?: string
  accent?: string
}) {
  return (
    <Card variant="outlined" padding="md" className="flex flex-col gap-1">
      <span className="text-xs font-medium text-neutral-500 uppercase tracking-widest">{label}</span>
      <span className={`text-2xl font-bold ${accent ?? 'text-neutral-100'}`}>{value}</span>
      {sub && <span className="text-xs text-neutral-500">{sub}</span>}
    </Card>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

export function DashboardOverview() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [flights, setFlights] = useState<Flight[]>([])
  const [flightNotice, setFlightNotice] = useState<string | null>(null)
  const [hasData, setHasData] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, flightsRes] = await Promise.all([
          fetch('/api/user/stats'),
          fetch('/api/user/recent-flights'),
        ])
        const statsJson = await statsRes.json()
        const flightsJson = await flightsRes.json()
        if (statsJson.success) {
          setStats(statsJson.data.stats)
          setHasData(statsJson.data.hasData ?? true)
        }
        if (flightsJson.success) {
          setFlights(flightsJson.data.flights ?? [])
          setFlightNotice(flightsJson.data.notice ?? null)
        }
      } catch {
        // non-fatal
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="space-y-8">
      {/* ── Stats row ── */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
          Your Overview
        </h2>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-xl bg-neutral-800" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Flights Monitored"
              value={stats?.flightsMonitored ?? '—'}
              sub="all time"
            />
            <StatCard
              label="Avg Risk Score"
              value={stats ? `${stats.avgRiskScore}` : '—'}
              sub="out of 100"
              accent={stats ? riskColor(stats.avgRiskScore) : undefined}
            />
            <StatCard
              label="Active Alerts"
              value={stats?.activeAlerts ?? '—'}
              sub="require attention"
              accent={stats && stats.activeAlerts > 0 ? 'text-amber-400' : undefined}
            />
            <StatCard
              label="Unique Routes"
              value={stats?.uniqueRoutes ?? '—'}
              sub="distinct routes"
              accent="text-indigo-400"
            />
          </div>
        )}
      </section>

      {/* ── Quick actions ── */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((action) => (
            <Link key={action.href} href={action.href} className="group block">
              <Card
                variant="outlined"
                padding="md"
                className="h-full transition-colors hover:border-neutral-600 hover:bg-neutral-800/70"
              >
                <div className={`mb-2 ${action.color}`}>{action.icon}</div>
                <p className="text-sm font-semibold text-neutral-200 group-hover:text-white">
                  {action.label}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">{action.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Recent flights ── */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-500">
            Recent Analysed Flights
          </h2>
          <Link
            href="/saved-trips"
            className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            View all →
          </Link>
        </div>

        {flightNotice && (
          <p className="mb-3 rounded-lg bg-indigo-950/40 px-3 py-2 text-xs text-indigo-300 border border-indigo-900/60">
            {flightNotice}
          </p>
        )}

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-neutral-800" />
            ))}
          </div>
        ) : flights.length === 0 ? (
          <Card variant="muted" padding="md" className="text-center text-sm text-neutral-500">
            No recent flights. Use Flight Intelligence to analyse a route.
          </Card>
        ) : (
          <Card variant="outlined" padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-800">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-neutral-500">Flight</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-neutral-500">Route</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-neutral-500 hidden sm:table-cell">Date</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-neutral-500 hidden md:table-cell">Airline</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-neutral-500">Status / Risk</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-neutral-500 hidden lg:table-cell">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {flights.map((f) => (
                    <tr key={f.id} className="hover:bg-neutral-800/30 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-semibold text-neutral-200">{f.code}</span>
                      </td>
                      <td className="px-4 py-3 text-neutral-300">
                        {f.origin} → {f.destination}
                      </td>
                      <td className="px-4 py-3 text-neutral-400 hidden sm:table-cell">
                        {f.date} <span className="text-neutral-600">{f.time}</span>
                      </td>
                      <td className="px-4 py-3 text-neutral-400 hidden md:table-cell">{f.airline}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {f.source === 'analysis' && f.risk !== null ? (
                            <Badge variant={f.riskVariant === 'neutral' ? 'warning' : f.riskVariant} className="text-[10px]">
                              {f.riskLabel} · {f.risk}
                            </Badge>
                          ) : null}
                          {f.liveStatus && (
                            <Badge
                              variant={
                                f.liveStatus === 'active' ? 'success'
                                : f.liveStatus === 'cancelled' ? 'danger'
                                : f.liveStatus === 'landed' ? 'neutral'
                                : 'warning'
                              }
                              className="text-[10px] capitalize"
                            >
                              {f.liveStatus}
                            </Badge>
                          )}
                          {f.depDelay !== null && f.depDelay > 0 && (
                            <Badge variant="warning" className="text-[10px]">
                              +{f.depDelay}m delay
                            </Badge>
                          )}
                          {!f.liveStatus && f.risk === null && (
                            <span className="text-xs text-neutral-600">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-neutral-400 hidden lg:table-cell">
                        {f.price ? `${f.currency ?? ''} ${f.price.toLocaleString()}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>
    </div>
  )
}
