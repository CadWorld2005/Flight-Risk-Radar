'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

// ─── Types ───────────────────────────────────────────────

interface SavedTrip {
  id: string
  flightNumber: string
  origin: string
  destination: string
  date: string
  riskScore: number
  riskLevel: 'Low' | 'Medium' | 'High'
  airline: string
  savedAt: string
}

interface RiskHistoryEntry {
  date: string
  score: number
  label: string
}

interface TrendAnalysis {
  averageRisk: number
  highestRisk: { score: number; flightNumber: string; date: string }
  lowestRisk: { score: number; flightNumber: string; date: string }
  totalTrips: number
  trendDirection: 'improving' | 'worsening' | 'stable'
  recentAverage: number
  overallAverage: number
  riskDistribution: Record<string, number>
}

interface TripsData {
  trips: SavedTrip[]
  history: RiskHistoryEntry[]
  trends: TrendAnalysis
}

// ─── Helper components ───────────────────────────────────

function RiskBar({ entries }: { entries: RiskHistoryEntry[] }) {
  if (entries.length === 0) return null
  const max = Math.max(...entries.map(e => e.score), 100)

  return (
    <div className="flex items-end gap-1" style={{ height: 160 }}>
      {entries.map((entry, i) => {
        const height = (entry.score / max) * 140
        const color =
          entry.score >= 70 ? 'bg-red-500' :
          entry.score >= 40 ? 'bg-amber-500' :
          'bg-emerald-500'
        return (
          <div key={i} className="group relative flex flex-1 flex-col items-center justify-end">
            <div
              className={cn('w-full min-w-[8px] max-w-[32px] rounded-t-md transition-all', color)}
              style={{ height }}
            />
            <span className="mt-1 text-[9px] text-neutral-400 truncate max-w-[40px]">{entry.label}</span>
            {/* Tooltip */}
            <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded-md bg-neutral-800 px-2 py-1 text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
              {entry.score}% — {entry.date}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function StatCard({ label, value, sub, className }: { label: string; value: string; sub?: string; className?: string }) {
  return (
    <div className={cn('rounded-xl border border-neutral-800 bg-neutral-800/70 p-4', className)}>
      <p className="text-xs text-neutral-400">{label}</p>
      <p className="mt-1 text-xl font-bold text-neutral-100">{value}</p>
      {sub && <p className="mt-0.5 text-[10px] text-neutral-400">{sub}</p>}
    </div>
  )
}

// ─── Main page ───────────────────────────────────────────

export default function SavedTripsPage() {
  const [data, setData] = useState<TripsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('all')

  const fetchTrips = useCallback(async () => {
    try {
      const res = await fetch('/api/saved-trips')
      const json = await res.json()
      if (json.success) setData(json.data)
    } catch {
      /* silent */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTrips() }, [fetchTrips])

  async function handleDelete(id: string) {
    setDeleting(id)
    try {
      const res = await fetch(`/api/saved-trips?id=${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (json.success) await fetchTrips()
    } catch {
      /* silent */
    } finally {
      setDeleting(null)
    }
  }

  const filteredTrips = data?.trips.filter(t => {
    if (filter === 'all') return true
    return t.riskLevel === filter
  }) ?? []

  const trendIcon = data?.trends.trendDirection === 'improving' ? '↓' : data?.trends.trendDirection === 'worsening' ? '↑' : '→'
  const trendColor = data?.trends.trendDirection === 'improving' ? 'text-emerald-400' : data?.trends.trendDirection === 'worsening' ? 'text-red-400' : 'text-neutral-400'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-heading font-bold text-neutral-100">Saved Trips & History</h1>
        <p className="mt-1.5 text-body text-neutral-400">
          Track your travel risk over time. View trends, identify patterns, and make smarter booking decisions.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : data ? (
        <>
          {/* ─── Trend overview ──────────────────────────── */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Total Trips" value={String(data.trends.totalTrips)} />
            <StatCard label="Average Risk" value={`${data.trends.averageRisk}%`} sub="Across all trips" />
            <StatCard
              label="Highest Risk"
              value={`${data.trends.highestRisk.score}%`}
              sub={`${data.trends.highestRisk.flightNumber} · ${data.trends.highestRisk.date}`}
            />
            <StatCard
              label="Lowest Risk"
              value={`${data.trends.lowestRisk.score}%`}
              sub={`${data.trends.lowestRisk.flightNumber} · ${data.trends.lowestRisk.date}`}
            />
            <div className="rounded-xl border border-neutral-800 bg-neutral-800/70 p-4">
              <p className="text-xs text-neutral-400">Trend</p>
              <p className={cn('mt-1 text-xl font-bold capitalize', trendColor)}>
                {trendIcon} {data.trends.trendDirection}
              </p>
              <p className="mt-0.5 text-[10px] text-neutral-400">
                Recent avg {data.trends.recentAverage}% vs overall {data.trends.overallAverage}%
              </p>
            </div>
          </div>

          {/* ─── Risk distribution ───────────────────────── */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Chart */}
            <Card variant="default" className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Risk History</CardTitle>
                <CardDescription>Score per trip over time</CardDescription>
              </CardHeader>
              <CardContent>
                {data.history.length > 0 ? (
                  <RiskBar entries={data.history} />
                ) : (
                  <p className="text-sm text-neutral-400 text-center py-8">No history yet</p>
                )}
              </CardContent>
            </Card>

            {/* Distribution + donut-style breakdown */}
            <Card variant="default">
              <CardHeader>
                <CardTitle>Risk Distribution</CardTitle>
                <CardDescription>Trips by risk level</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {Object.entries(data.trends.riskDistribution).map(([level, count]) => {
                    const pct = data.trends.totalTrips > 0 ? Math.round((count / data.trends.totalTrips) * 100) : 0
                    const color =
                      level === 'critical' ? 'bg-red-500' :
                      level === 'high' ? 'bg-orange-500' :
                      level === 'medium' ? 'bg-amber-500' :
                      'bg-emerald-500'
                    return (
                      <li key={level}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium capitalize text-neutral-300">{level}</span>
                          <span className="text-xs text-neutral-400">{count} ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-neutral-800">
                          <div className={cn('h-2 rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* ─── Trip list ───────────────────────────────── */}
          <Card variant="default">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Saved Trips</CardTitle>
                  <CardDescription>{filteredTrips.length} trips</CardDescription>
                </div>
                <div className="flex items-center gap-1">
                  {['all', 'Low', 'Medium', 'High'].map(f => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={cn(
                        'rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors',
                        filter === f
                          ? 'bg-indigo-600 text-white'
                          : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {filteredTrips.length === 0 ? (
                <p className="text-center py-8 text-sm text-neutral-400">No trips match the selected filter.</p>
              ) : (
                <div className="space-y-2">
                  {filteredTrips.map(trip => {
                    const riskColor =
                      trip.riskLevel === 'High' ? 'text-orange-400' :
                      trip.riskLevel === 'Medium' ? 'text-amber-400' :
                      'text-emerald-400'
                    const badgeVariant =
                      trip.riskLevel === 'High' ? 'warning' as const :
                      trip.riskLevel === 'Medium' ? 'warning' as const :
                      'success' as const
                    return (
                      <div
                        key={trip.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-neutral-800 p-4 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition"
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn('text-2xl font-extrabold tabular-nums', riskColor)}>
                            {trip.riskScore}%
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-neutral-100">{trip.flightNumber}</p>
                              <Badge variant={badgeVariant} className="text-[10px] capitalize">{trip.riskLevel}</Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-neutral-400">
                              {trip.origin} → {trip.destination} · {trip.airline}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-xs font-medium text-neutral-300">{trip.date}</p>
                            <p className="text-[10px] text-neutral-400">Saved {new Date(trip.savedAt).toLocaleDateString()}</p>
                          </div>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleDelete(trip.id)}
                            disabled={deleting === trip.id}
                            className="text-red-400 hover:bg-red-500/15 hover:text-red-300"
                          >
                            {deleting === trip.id ? '…' : 'Delete'}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card variant="default">
          <CardContent className="py-10 text-center">
            <p className="text-sm text-neutral-400">Unable to load saved trips. Please try again later.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
