/**
 * app/(dashboard)/live-intelligence/page.tsx
 *
 * Live flight-tracking page.
 * - Flight number input → calls /api/live-tracking
 * - Shows Leaflet map (dynamic import, SSR false) with aircraft position
 * - Side panel with telemetry data + status badge
 * - Auto-polls every 20 seconds while tracking
 */

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import type { FlightTrackData, Coordinate } from '@/types'

// ─── API response shape ─────────────────────────────────────────────────────

interface TrackingResponse {
  success: boolean
  data?: FlightTrackData
  route?: {
    origin:      { code: string; name?: string; lat: number; lng: number }
    destination: { code: string; name?: string; lat: number; lng: number }
  }
  source?: 'opensky' | 'aerodatabox' | 'simulation'
  callsign?: string | null
  icao24?: string
  airline?: string | null
  scheduledDep?: string | null
  scheduledArr?: string | null
  actualDep?: string | null
  aircraftType?: string
  aircraftReg?: string
  distanceKm?: number
  error?: string
}

// Dynamically import map to avoid SSR window errors from Leaflet
const FlightTrackMap = dynamic(
  () => import('@/components/intelligence/FlightTrackMap').then(m => m.FlightTrackMap),
  { ssr: false, loading: () => <div className="h-[450px] rounded-2xl bg-neutral-900 animate-pulse" /> },
)

// ─── Known airports (must match API route) ──────────────────────────────────

// Route info now comes from the API response — no hardcoded map needed

// ─── Quick presets ──────────────────────────────────────────────────────────

const PRESETS = [
  { flight: 'EK203', label: 'DXB → DEL' },
  { flight: 'AI115', label: 'DEL → LHR' },
  { flight: 'BA178', label: 'LHR → JFK' },
  { flight: 'SQ321', label: 'SIN → LHR' },
]

// ─── Helpers ────────────────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, { variant: 'success' | 'brand' | 'warning' | 'danger' | 'neutral'; label: string }> = {
  'on-ground': { variant: 'neutral', label: 'On Ground' },
  'departed': { variant: 'brand', label: 'Departed' },
  'en-route': { variant: 'success', label: 'En Route' },
  'approaching': { variant: 'warning', label: 'Approaching' },
  'landed': { variant: 'success', label: 'Landed' },
  'unknown': { variant: 'neutral', label: 'Unknown' },
}

function formatTime(epoch: number): string {
  return new Date(epoch).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function formatScheduleTime(iso: string | null | undefined): string | null {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
  } catch {
    return null
  }
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function LiveIntelligencePage() {
  const [flightInput, setFlightInput] = useState('')
  const [activeFlightNumber, setActiveFlightNumber] = useState<string | null>(null)
  const [trackData, setTrackData] = useState<FlightTrackData | null>(null)
  const [routeInfo, setRouteInfo] = useState<TrackingResponse['route'] | null>(null)
  const [dataSource, setDataSource] = useState<string | null>(null)
  const [callsign, setCallsign] = useState<string | null>(null)
  const [airline, setAirline] = useState<string | null>(null)
  const [scheduledDep, setScheduledDep] = useState<string | null>(null)
  const [scheduledArr, setScheduledArr] = useState<string | null>(null)
  const [actualDep, setActualDep] = useState<string | null>(null)
  const [aircraftType, setAircraftType] = useState<string | null>(null)
  const [aircraftReg, setAircraftReg] = useState<string | null>(null)
  const [distanceKm, setDistanceKm] = useState<number | null>(null)
  const [briefing, setBriefing] = useState<string | null>(null)
  const [briefingLoading, setBriefingLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const briefingFlightRef = useRef<string | null>(null)

  // Fetch flight track
  const fetchTrack = useCallback(async (fn: string) => {
    try {
      setError(null)
      const res = await fetch('/api/live-tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flightNumber: fn }),
      })
      const json = await res.json() as TrackingResponse
      if (!json.success) {
        setError(json.error ?? 'Failed to fetch tracking data.')
        return
      }
      setTrackData(json.data ?? null)
      setRouteInfo(json.route ?? null)
      setDataSource(json.source ?? null)
      setCallsign(json.callsign ?? null)
      setAirline(json.airline ?? null)
      setScheduledDep(json.scheduledDep ?? null)
      setScheduledArr(json.scheduledArr ?? null)
      setActualDep(json.actualDep ?? null)
      setAircraftType(json.aircraftType ?? null)
      setAircraftReg(json.aircraftReg ?? null)
      setDistanceKm(json.distanceKm ?? null)
    } catch {
      setError('Network error. Please try again.')
    }
  }, [])

  // Start tracking
  const startTracking = useCallback((fn?: string) => {
    const flight = (fn ?? flightInput).trim().toUpperCase()
    if (!flight) return
    // Clear previous data when switching flights
    setTrackData(null)
    setRouteInfo(null)
    setDataSource(null)
    setCallsign(null)
    setAirline(null)
    setScheduledDep(null)
    setScheduledArr(null)
    setActualDep(null)
    setAircraftType(null)
    setAircraftReg(null)
    setDistanceKm(null)
    setBriefing(null)
    briefingFlightRef.current = null
    setActiveFlightNumber(flight)
    setLoading(true)
    fetchTrack(flight).finally(() => setLoading(false))
  }, [flightInput, fetchTrack])

  // Auto-poll
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (!activeFlightNumber || !autoRefresh) return
    intervalRef.current = setInterval(() => {
      fetchTrack(activeFlightNumber)
    }, 20_000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [activeFlightNumber, autoRefresh, fetchTrack])

  // Fetch AI briefing once per flight (re-fetch when status changes to airborne)
  const fetchBriefing = useCallback(async (fn: string, track: FlightTrackData, route: TrackingResponse['route']) => {
    if (briefingFlightRef.current === fn + track.status) return
    briefingFlightRef.current = fn + track.status
    setBriefingLoading(true)
    try {
      const res = await fetch('/api/live-briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flightNumber: fn,
          airline,
          origin:  route ? { code: route.origin.code, name: route.origin.name } : undefined,
          dest:    route ? { code: route.destination.code, name: route.destination.name } : undefined,
          status:  track.status,
          positionType: track.positionType,
          altitude: track.altitude,
          speed:    track.speed,
          heading:  track.heading,
          scheduledDep, scheduledArr, actualDep,
          distanceKm, aircraftType, aircraftReg,
        }),
      })
      const json = await res.json()
      if (json.success) setBriefing(json.data.briefing)
    } catch { /* silently fail */ }
    finally { setBriefingLoading(false) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [airline, scheduledDep, scheduledArr, actualDep, distanceKm, aircraftType, aircraftReg])

  useEffect(() => {
    if (activeFlightNumber && trackData && routeInfo) {
      fetchBriefing(activeFlightNumber, trackData, routeInfo)
    }
  }, [activeFlightNumber, trackData?.status, routeInfo, fetchBriefing])

  // Derived values
  const origin      = routeInfo ? { lat: routeInfo.origin.lat,      lng: routeInfo.origin.lng }      : undefined
  const destination = routeInfo ? { lat: routeInfo.destination.lat, lng: routeInfo.destination.lng } : undefined

  const badge = trackData ? STATUS_BADGE[trackData.status] ?? STATUS_BADGE.unknown : null

  // Delay in minutes
  const delayMinutes = scheduledDep && actualDep
    ? Math.round((new Date(actualDep).getTime() - new Date(scheduledDep).getTime()) / 60000)
    : null

  // Scheduled flight duration
  const scheduledDurationMin = scheduledDep && scheduledArr
    ? Math.round((new Date(scheduledArr).getTime() - new Date(scheduledDep).getTime()) / 60000)
    : null

  // Time remaining
  const minsToArrival = scheduledArr
    ? Math.round((new Date(scheduledArr).getTime() + (delayMinutes && delayMinutes > 0 ? delayMinutes * 60000 : 0) - Date.now()) / 60000)
    : null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-neutral-100 sm:text-2xl">Live Intelligence</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Real-time flight tracking via AeroDataBox — live GPS when airborne, schedule-interpolation otherwise. Groq AI generates a live briefing for every flight.
        </p>
      </div>

      {/* Search bar */}
      <Card variant="outlined" padding="md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="flight-input" className="mb-1.5 block text-xs font-medium text-neutral-400">
              Flight Number or ICAO24 Hex
            </label>
            <input
              id="flight-input"
              type="text"
              placeholder="e.g. EK203 or 4079CC"
              value={flightInput}
              onChange={(e) => setFlightInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') startTracking() }}
              className="input w-full uppercase"
            />
          </div>
          <button
            onClick={() => startTracking()}
            disabled={loading || !flightInput.trim()}
            className="btn btn-primary flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            )}
            Track Flight
          </button>
        </div>

        {/* Quick presets */}
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-xs text-neutral-500 self-center">Quick:</span>
          {PRESETS.map((p) => (
            <button
              key={p.flight}
              onClick={() => { setFlightInput(p.flight); startTracking(p.flight) }}
              className="rounded-lg border border-neutral-700 bg-neutral-800/50 px-2.5 py-1 text-xs font-medium text-neutral-300 hover:bg-neutral-700 hover:text-neutral-100 transition-colors"
            >
              {p.flight} <span className="text-neutral-500">{p.label}</span>
            </button>
          ))}
        </div>
      </Card>

      {/* Error */}
      {error && (
        <Card variant="outlined" padding="sm">
          <p className="text-sm text-red-400">{error}</p>
        </Card>
      )}

      {/* Main content grid */}
      {activeFlightNumber && (
        <>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Map */}
          <Card variant="default" padding="none" className="overflow-hidden">
            <FlightTrackMap
              trackData={trackData}
              origin={origin}
              destination={destination}
              flightNumber={activeFlightNumber}
              className="h-[450px] lg:h-[540px]"
            />
          </Card>

          {/* Side panel */}
          <div className="space-y-4">
            {/* Flight info card */}
            <Card variant="outlined" padding="md">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-neutral-100">{activeFlightNumber}</h2>
                {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
              </div>
              {airline && (
                <p className="mt-0.5 text-xs text-neutral-400 font-medium">{airline}</p>
              )}
              {callsign && (
                <p className="mt-0.5 text-xs font-mono text-neutral-500">Callsign: {callsign}</p>
              )}
              {routeInfo && (
                <div className="mt-1">
                  <p className="text-sm font-semibold text-neutral-200">
                    {routeInfo.origin.code} → {routeInfo.destination.code}
                  </p>
                  {(routeInfo.origin.name || routeInfo.destination.name) && (
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {routeInfo.origin.name} → {routeInfo.destination.name}
                    </p>
                  )}
                </div>
              )}
              {(scheduledDep || scheduledArr) && (
                <div className="mt-2 space-y-1">
                  {scheduledDep && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-500">Sched. Dep</span>
                      <span className="font-mono text-neutral-300">{formatScheduleTime(scheduledDep)}</span>
                    </div>
                  )}
                  {actualDep && actualDep !== scheduledDep && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-500">Actual Dep</span>
                      <span className="font-mono text-amber-400">{formatScheduleTime(actualDep)}</span>
                    </div>
                  )}
                  {scheduledArr && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-500">Sched. Arr</span>
                      <span className="font-mono text-neutral-300">{formatScheduleTime(scheduledArr)}</span>
                    </div>
                  )}
                </div>
              )}
              {delayMinutes !== null && (
                <div className="mt-2">
                  {Math.abs(delayMinutes) < 5 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">✓ On time</span>
                  ) : delayMinutes > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-400">⚠ +{delayMinutes} min delay</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">↑ {Math.abs(delayMinutes)} min early</span>
                  )}
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {trackData?.positionType === 'live-gps' && (
                  <Badge variant="success" className="text-[10px]">• Live GPS · AeroDataBox</Badge>
                )}
                {trackData?.positionType === 'schedule-interpolated' && (
                  <Badge variant="brand" className="text-[10px]">~ Schedule-based · AeroDataBox</Badge>
                )}
                {trackData?.positionType === 'on-ground' && (
                  <Badge variant="neutral" className="text-[10px]">▤ On Ground · AeroDataBox</Badge>
                )}
                {(trackData?.positionType === 'simulated' || trackData?.isSimulated) && (
                  <Badge variant="warning" className="text-[10px]">△ Simulated</Badge>
                )}
                {/* Legacy source badges if positionType not set */}
                {!trackData?.positionType && dataSource === 'opensky' && (
                  <Badge variant="success" className="text-[10px]">Live · OpenSky ADS-B</Badge>
                )}
              </div>
            </Card>

            {/* AI Live Briefing */}
            {(briefing || briefingLoading) && (
              <Card variant="outlined" padding="md">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm">🤖</span>
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-neutral-500">AI Briefing</h3>
                    <Badge variant="brand" className="text-[10px]">Groq</Badge>
                  </div>
                  {!briefingLoading && briefing && (
                    <button
                      onClick={() => { briefingFlightRef.current = null; setBriefing(null); if (activeFlightNumber && trackData && routeInfo) fetchBriefing(activeFlightNumber, trackData, routeInfo) }}
                      className="text-[10px] text-neutral-600 hover:text-indigo-400 transition-colors">
                      ↺ Refresh
                    </button>
                  )}
                </div>
                {briefingLoading ? (
                  <div className="space-y-2">
                    {[90, 75, 100, 65].map((w, i) => (
                      <div key={i} className="h-2.5 rounded-full bg-neutral-800 animate-pulse" style={{ width: `${w}%` }} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {briefing?.split('\n\n').filter(Boolean).map((para, i) => (
                      <p key={i} className="text-xs leading-relaxed text-neutral-300">{para}</p>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {/* Telemetry */}
            {trackData && trackData.latitude !== 0 && (
              <Card variant="outlined" padding="md">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
                  Telemetry
                </h3>
                <div className="space-y-3">
                  <TelemetryRow label="Altitude" value={`${trackData.altitude.toLocaleString()} ft`} />
                  <TelemetryRow label="Speed" value={`${trackData.speed} kts`} />
                  <TelemetryRow label="Heading" value={`${trackData.heading}°`} />
                  <TelemetryRow label="Latitude" value={trackData.latitude.toFixed(4)} />
                  <TelemetryRow label="Longitude" value={trackData.longitude.toFixed(4)} />
                  <TelemetryRow label="Updated" value={formatTime(trackData.updatedAt)} />
                </div>
              </Card>
            )}

            {/* Controls */}
            <Card variant="outlined" padding="md">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
                Controls
              </h3>
              <div className="space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-neutral-300">Auto-refresh (20s)</span>
                  <button
                    onClick={() => setAutoRefresh((v) => !v)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${autoRefresh ? 'bg-indigo-600' : 'bg-neutral-700'
                      }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${autoRefresh ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                    />
                  </button>
                </label>
                <button
                  onClick={() => fetchTrack(activeFlightNumber)}
                  className="btn w-full justify-center border border-neutral-700 bg-neutral-800 text-sm text-neutral-200 hover:bg-neutral-700"
                >
                  Refresh Now
                </button>
              </div>
            </Card>

            {/* Altitude gauge (mini) */}
            {trackData && trackData.altitude > 0 && (
              <Card variant="outlined" padding="md">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">
                  Altitude Profile
                </h3>
                <AltitudeBar altitude={trackData.altitude} maxAlt={42000} />
              </Card>
            )}
          </div>
        </div>

        {/* Intelligence strip - full width below grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {/* Route stats */}
          {(distanceKm || scheduledDurationMin || (minsToArrival !== null && trackData?.status !== 'landed')) && (
            <Card variant="outlined" padding="md">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">Route Stats</h3>
              <div className="space-y-3">
                {distanceKm ? <TelemetryRow label="Great-circle dist." value={`${Math.round(distanceKm).toLocaleString()} km`} /> : null}
                {scheduledDurationMin ? (
                  <TelemetryRow label="Scheduled duration"
                    value={`${Math.floor(scheduledDurationMin / 60)}h ${scheduledDurationMin % 60}m`} />
                ) : null}
                {minsToArrival !== null && minsToArrival > 0 && trackData?.status !== 'landed' ? (
                  <TelemetryRow label="Est. time to arrival"
                    value={minsToArrival >= 60 ? `${Math.floor(minsToArrival / 60)}h ${minsToArrival % 60}m` : `${minsToArrival} min`} />
                ) : null}
                {minsToArrival !== null && minsToArrival <= 0 && trackData?.status !== 'landed' ? (
                  <TelemetryRow label="Overdue by" value={`${Math.abs(minsToArrival)} min`} />
                ) : null}
                {distanceKm ? (
                  <TelemetryRow label="CO₂ est. (per pax)" value={`~${Math.round(distanceKm * 0.255)} kg`} />
                ) : null}
              </div>
            </Card>
          )}

          {/* Aircraft intel */}
          {(aircraftType || aircraftReg || airline) && (
            <Card variant="outlined" padding="md">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">Aircraft Intel</h3>
              <div className="space-y-3">
                {aircraftType ? <TelemetryRow label="Type" value={aircraftType} /> : null}
                {aircraftReg  ? <TelemetryRow label="Registration" value={aircraftReg} /> : null}
                {airline      ? <TelemetryRow label="Operator" value={airline} /> : null}
                {callsign     ? <TelemetryRow label="Callsign" value={callsign} /> : null}
              </div>
            </Card>
          )}

          {/* Flight assessment */}
          {trackData && (
            <Card variant="outlined" padding="md">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">Flight Assessment</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-500">Data source</span>
                  <span className="text-xs font-medium text-neutral-300 capitalize">{dataSource ?? 'Unknown'}</span>
                </div>
                {delayMinutes !== null && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-500">Departure</span>
                    {Math.abs(delayMinutes) < 5 ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">On time</span>
                    ) : delayMinutes > 0 ? (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-400">+{delayMinutes} min</span>
                    ) : (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">{Math.abs(delayMinutes)} min early</span>
                    )}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-500">Position type</span>
                  <span className="text-xs font-medium text-neutral-300 capitalize">
                    {(trackData.positionType ?? 'simulated').replace(/-/g, ' ')}
                  </span>
                </div>
                {trackData.speed > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-500">Speed ratio</span>
                    <span className="text-xs font-medium text-neutral-300">
                      {Math.round((trackData.speed / 490) * 100)}% of typical cruise
                    </span>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
        </>
      )}
      {!activeFlightNumber && (
        <Card variant="muted" padding="lg" className="flex flex-col items-center justify-center py-20 text-center">
          <svg className="mb-4 h-12 w-12 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
          <h3 className="text-base font-semibold text-neutral-300">No Flight Selected</h3>
          <p className="mt-1 max-w-sm text-sm text-neutral-500">
            Enter a flight number above or choose a quick preset to start live tracking.
          </p>
        </Card>
      )}
    </div>
  )
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function TelemetryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-neutral-500">{label}</span>
      <span className="font-mono text-sm text-neutral-200">{value}</span>
    </div>
  )
}

function AltitudeBar({ altitude, maxAlt }: { altitude: number; maxAlt: number }) {
  const pct = Math.min(100, (altitude / maxAlt) * 100)
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-neutral-500">0 ft</span>
        <span className="font-mono text-neutral-200">{altitude.toLocaleString()} ft</span>
        <span className="text-neutral-500">{maxAlt.toLocaleString()} ft</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-neutral-800">
        <div
          className="h-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-indigo-400 transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
