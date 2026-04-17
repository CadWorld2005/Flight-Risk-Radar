'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { RiskBreakdownPanel, ConfidenceGauge } from '@/components/intelligence/RiskBreakdownPanel'
import { WhatIfSimulator } from '@/components/intelligence/WhatIfSimulator'
import { ExplainablePanel } from '@/components/intelligence/ExplainablePanel'
import { DriftIndicator } from '@/components/intelligence/DriftIndicator'
import { ConfidenceTimeline } from '@/components/intelligence/ConfidenceTimeline'
import { RecoveryPanel } from '@/components/intelligence/RecoveryPanel'
import { ArrivalReadinessCard } from '@/components/intelligence/ArrivalReadinessCard'
import type {
  RiskImpactItem,
  TripConfidenceResult,
  RiskDriftResult,
  TimelineStep,
  RecoveryResult,
  ArrivalReadinessResult,
  ExplainableFactor,
} from '@/types'

// ─── Types ────────────────────────────────────────────────

interface FactorBreakdown {
  name: string
  score: number
  maxScore: number
  icon: string
  description: string
  category: 'core' | 'supplementary'
}

interface RiskResult {
  overallScore: number
  riskLevel: 'Low' | 'Medium' | 'High'
  recommendation: string
  summary: string
  factorBreakdown: FactorBreakdown[]
  refundabilityRisk: number
  layoverRisk: number
  fatigueScore: number
  redEyePenalty: number
  congestionMultiplier: number
  insuranceRecommendation: { recommended: boolean; reason: string }
}

interface FlightLookupData {
  flightNumber: string
  airline: string
  airlineIata: string
  status: string
  aircraft: string
  origin: { iata: string; name: string; city: string; country: string }
  destination: { iata: string; name: string; city: string; country: string }
  scheduledDeparture: string
  scheduledArrival: string
  revisedDeparture: string | null
  terminal: string | null
  distanceKm: number
}

interface TBOFlight {
  airline: string
  airlineCode: string
  flightNumber: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  duration: number
  price: number
  currency: string
  stops: number
  isRefundable: boolean
  resultIndex: string
  traceId?: string
  riskScore?: number
  riskLevel?: string
}

interface CalendarFare {
  date: string
  price: number | null
  available: boolean
  currency: string
}

interface GroqBriefing {
  verdict: string
  briefing: string
  keyRisks: string[]
  actionItems: string[]
}

interface FareQuoteResult {
  resultIndex: string
  traceId: string
  isPriceChanged: boolean
  publishedFare: number
  offeredFare: number
  currency: string
  baseFare: number
  tax: number
  isRefundable: boolean
  lastTicketDate: string | null
  miniFareRules: { RuleType: string; Rules: { FromRange: number; ToRange: number; Unit: string; Details: string }[] }[][]
}

// ─── Helpers ──────────────────────────────────────────────

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch { return iso }
}

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function todayISO(): string {
  return new Date().toISOString().split('T')[0]
}

function tomorrowISO(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0]
}

const STATUS_CONFIG: Record<string, { color: string; dot: string; label: string }> = {
  'scheduled':  { color: 'bg-blue-500/15 text-blue-400',    dot: 'bg-blue-400',    label: 'Scheduled' },
  'active':     { color: 'bg-emerald-500/15 text-emerald-400', dot: 'bg-emerald-400', label: 'In Flight' },
  'en-route':   { color: 'bg-emerald-500/15 text-emerald-400', dot: 'bg-emerald-400', label: 'En Route' },
  'landed':     { color: 'bg-neutral-700 text-neutral-300',  dot: 'bg-neutral-400', label: 'Landed' },
  'cancelled':  { color: 'bg-red-500/15 text-red-400',       dot: 'bg-red-400',     label: 'Cancelled' },
  'delayed':    { color: 'bg-amber-500/15 text-amber-400',   dot: 'bg-amber-400',   label: 'Delayed' },
}

function statusBadge(status: string) {
  const key = status.toLowerCase().replace(/[-\s]/g, '')
  const cfg = STATUS_CONFIG[key] ?? STATUS_CONFIG['scheduled']
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', cfg.color)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} />
      {cfg.label}
    </span>
  )
}

function riskBadge(score: number) {
  if (score >= 70) return <Badge variant="danger">{score} High Risk</Badge>
  if (score >= 40) return <Badge variant="warning">{score} Moderate</Badge>
  return <Badge variant="success">{score} Low Risk</Badge>
}

// ─── Sub-components ──────────────────────────────────────

function RiskMeter({ score }: { score: number }) {
  const color = score >= 70 ? 'text-red-400' : score >= 40 ? 'text-amber-400' : 'text-emerald-400'
  const bgArc = score >= 70 ? 'stroke-red-400' : score >= 40 ? 'stroke-amber-400' : 'stroke-emerald-400'
  const label = score >= 70 ? 'High Risk' : score >= 40 ? 'Moderate' : 'Low Risk'
  const variant: 'danger' | 'warning' | 'success' = score >= 70 ? 'danger' : score >= 40 ? 'warning' : 'success'

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex h-40 w-40 items-center justify-center">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#262626" strokeWidth="8" />
          <circle
            cx="50" cy="50" r="40" fill="none"
            className={bgArc} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${(score / 100) * 251.2} 251.2`}
          />
        </svg>
        <div className="text-center">
          <div className={cn('text-4xl font-extrabold', color)}>{score}</div>
          <div className="text-xs font-medium text-neutral-400">/ 100</div>
        </div>
      </div>
      <Badge variant={variant} dot className="text-sm px-3 py-1">
        {label}
      </Badge>
    </div>
  )
}

function FactorBar({ factor }: { factor: FactorBreakdown }) {
  const pct = Math.round((factor.score / factor.maxScore) * 100)
  const barColor = pct >= 70 ? 'bg-red-400' : pct >= 40 ? 'bg-amber-400' : 'bg-emerald-400'
  const scoreColor = pct >= 70 ? 'text-red-400' : pct >= 40 ? 'text-amber-400' : 'text-emerald-400'

  return (
    <div className="flex items-start gap-4 rounded-2xl border border-neutral-800 bg-neutral-800/70 p-5 transition-all duration-200 hover:shadow-card">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-neutral-800 text-lg" aria-hidden="true">
        {factor.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-neutral-100">{factor.name}</p>
            {factor.category === 'supplementary' && (
              <span className="rounded-full bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-medium text-violet-400">Enhanced</span>
            )}
          </div>
          <span className={cn('text-xs font-bold', scoreColor)}>{factor.score}/{factor.maxScore}</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-neutral-400">{factor.description}</p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
          <div className={cn('h-full rounded-full transition-all duration-500', barColor)} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  )
}

// ─── TBO Flight Card ──────────────────────────────────────

function TBOFlightCard({
  flight,
  onAnalyze,
  analyzing,
  fareQuoteLoading,
}: {
  flight: TBOFlight
  onAnalyze: (f: TBOFlight) => void
  analyzing: boolean
  fareQuoteLoading?: boolean
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-neutral-800 bg-neutral-800/50 p-4 transition-all hover:border-neutral-700 sm:flex-row sm:items-center sm:gap-6">
      {/* Airline + flight number */}
      <div className="min-w-[120px]">
        <p className="text-xs text-neutral-500">{flight.airlineCode}</p>
        <p className="text-sm font-bold text-neutral-100">{flight.airline}</p>
        <p className="text-xs font-mono text-indigo-400">{flight.flightNumber}</p>
      </div>

      {/* Route + times */}
      <div className="flex flex-1 items-center gap-3">
        <div className="text-center">
          <p className="text-lg font-bold text-neutral-100">{formatTime(flight.departureTime)}</p>
          <p className="text-xs text-neutral-500">{flight.origin}</p>
        </div>
        <div className="flex flex-1 flex-col items-center gap-1">
          <p className="text-[10px] text-neutral-500">{formatDuration(flight.duration)}</p>
          <div className="relative h-px w-full bg-neutral-700">
            <div className="absolute inset-0 flex items-center justify-center">
              {flight.stops === 0
                ? <span className="rounded-full bg-neutral-900 px-1.5 text-[9px] text-neutral-500">direct</span>
                : <span className="rounded-full bg-amber-500/20 px-1.5 text-[9px] text-amber-400">{flight.stops} stop</span>
              }
            </div>
          </div>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-neutral-100">{formatTime(flight.arrivalTime)}</p>
          <p className="text-xs text-neutral-500">{flight.destination}</p>
        </div>
      </div>

      {/* Price */}
      <div className="min-w-[80px] text-right">
        <p className="text-lg font-bold text-neutral-100">
          {flight.currency === 'INR' ? '₹' : flight.currency + ' '}
          {flight.price.toLocaleString()}
        </p>
        <p className="text-[10px] text-neutral-500">{flight.isRefundable ? 'refundable' : 'non-refund'}</p>
      </div>

      {/* Risk badge */}
      <div className="min-w-[110px] text-center">
        {flight.riskScore !== undefined
          ? riskBadge(flight.riskScore)
          : <span className="text-xs text-neutral-600">—</span>
        }
      </div>

      {/* Analyze button */}
      <button
        onClick={() => onAnalyze(flight)}
        disabled={analyzing || fareQuoteLoading}
        className="whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
      >
        {fareQuoteLoading ? 'Confirming…' : analyzing ? 'Analyzing…' : 'Deep Analysis'}
      </button>
    </div>
  )
}

// ─── Price Calendar Grid ──────────────────────────────

function PriceCalendarGrid({
  fares,
  cheapestDate,
  currency,
  onDateSelect,
  selectedDate,
}: {
  fares: CalendarFare[]
  cheapestDate: string | null
  currency: string
  onDateSelect: (date: string) => void
  selectedDate: string
}) {
  if (fares.length === 0) return null

  const currSign = currency === 'INR' ? '₹' : currency + ' '

  // Find min/max prices for relative coloring
  const available = fares.filter(f => f.available && f.price)
  const prices = available.map(f => f.price as number)
  const minPrice = prices.length ? Math.min(...prices) : 0
  const maxPrice = prices.length ? Math.max(...prices) : 1

  function cellColor(f: CalendarFare) {
    if (!f.available || !f.price) return 'text-neutral-700 border-neutral-800 bg-transparent cursor-default'
    if (f.date === cheapestDate) return 'border-emerald-500 bg-emerald-500/15 text-emerald-300 font-semibold cursor-pointer hover:bg-emerald-500/25'
    const ratio = (f.price - minPrice) / (maxPrice - minPrice + 1)
    if (ratio < 0.33) return 'border-emerald-800 bg-emerald-900/20 text-emerald-400 cursor-pointer hover:border-emerald-500'
    if (ratio < 0.66) return 'border-amber-800 bg-amber-900/20 text-amber-400 cursor-pointer hover:border-amber-500'
    return 'border-red-900 bg-red-900/10 text-red-400 cursor-pointer hover:border-red-600'
  }

  // Pad so grid starts on correct weekday
  const firstDay = new Date(fares[0].date).getDay()
  const padded: (CalendarFare | null)[] = Array(firstDay).fill(null).concat(fares)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-7 gap-1 text-center">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
          <div key={d} className="text-[10px] font-semibold text-neutral-600 uppercase py-1">{d}</div>
        ))}
        {padded.map((f, i) => {
          if (!f) return <div key={`pad-${i}`} />
          const day = new Date(f.date).getDate()
          const isSelected = f.date === selectedDate
          return (
            <button
              key={f.date}
              disabled={!f.available}
              onClick={() => f.available && onDateSelect(f.date)}
              className={cn(
                'flex flex-col items-center rounded-lg border p-1.5 transition-all text-xs',
                cellColor(f),
                isSelected && 'ring-2 ring-indigo-500',
              )}
            >
              <span className="text-[11px] font-medium">{day}</span>
              {f.available && f.price
                ? <span className="text-[9px] leading-tight mt-0.5">{currSign}{(f.price / 1000).toFixed(1)}k</span>
                : <span className="text-[9px] text-neutral-700">-</span>
              }
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-4 text-[10px] text-neutral-500">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-emerald-500/40" />Lowest</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-amber-500/40" />Mid</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-red-500/30" />Highest</span>
        {cheapestDate && <span className="ml-auto text-emerald-400">★ Best: {cheapestDate}</span>}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────

export default function FlightIntelligencePage() {
  // Tab state
  const [mode, setMode] = useState<'flight' | 'route'>('flight')

  // Auto-fill from ?flight= query param (set by ItineraryConnector)
  const searchParams = useSearchParams()

  // Flight number mode
  const [flightInput, setFlightInput] = useState(
    () => searchParams.get('flight')?.toUpperCase() ?? ''
  )
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupData, setLookupData] = useState<FlightLookupData | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)

  // Route search mode
  const [origin, setOrigin] = useState('DEL')
  const [destination, setDestination] = useState('DXB')
  const [flightDate, setFlightDate] = useState(tomorrowISO())
  const [tboLoading, setTboLoading] = useState(false)
  const [tboFlights, setTboFlights] = useState<TBOFlight[]>([])
  const [tboError, setTboError] = useState<string | null>(null)
  const [tboMessage, setTboMessage] = useState('')

  // Price calendar
  const [showCalendar, setShowCalendar] = useState(false)
  const [calendarLoading, setCalendarLoading] = useState(false)
  const [calendarData, setCalendarData] = useState<{
    fares: CalendarFare[]
    cheapestDate: string | null
    cheapestPrice: number | null
    currency: string
  } | null>(null)

  // Fare quote (confirmed price before deep analysis)
  const [fareQuote, setFareQuote] = useState<FareQuoteResult | null>(null)
  const [fareQuoteLoading, setFareQuoteLoading] = useState(false)

  // Risk analysis (shared)
  const [analyzeTarget, setAnalyzeTarget] = useState<{
    flightNumber: string
    origin: string
    destination: string
    durationMinutes: number
    refundability: 'full' | 'partial' | 'none'
    isRedEye: boolean
  } | null>(null)
  const [result, setResult] = useState<RiskResult | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState<string | null>(null)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const [confidence, setConfidence] = useState<TripConfidenceResult | null>(null)
  const [intel, setIntel] = useState<{
    drift: RiskDriftResult
    timeline: TimelineStep[]
    recovery: RecoveryResult
    arrival: ArrivalReadinessResult
    explainableFactors: ExplainableFactor[]
  } | null>(null)
  const [prevScore, setPrevScore] = useState(0)
  const [groqBriefing, setGroqBriefing] = useState<GroqBriefing | null>(null)
  const [briefingLoading, setBriefingLoading] = useState(false)

  // Tracks which TBO flight card currently has an expanded inline analysis
  const [activeTBOFlightKey, setActiveTBOFlightKey] = useState<string | null>(null)

  // ── Flight number lookup ──────────────────────────────

  // Auto-run lookup when arriving from ItineraryConnector
  useEffect(() => {
    const preflight = searchParams.get('flight')
    if (preflight) {
      void handleFlightLookup(preflight.trim().toUpperCase())
    }
    // Run once on mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFlightLookup = useCallback(async (override?: string) => {
    const num = (override ?? flightInput).trim().toUpperCase()
    if (!num) return
    setLookupLoading(true)
    setLookupError(null)
    setLookupData(null)
    setResult(null)
    setIntel(null)
    setConfidence(null)
    setGroqBriefing(null)

    try {
      const res = await fetch(`/api/lookup-flight?number=${encodeURIComponent(num)}`)
      const json = await res.json()

      if (!json.success || !json.data) {
        setLookupError(json.error ?? 'Flight not found. Try a different flight number.')
        return
      }

      const d = json.data as FlightLookupData
      setLookupData(d)

      // Auto-run risk analysis after lookup
      await runAnalysis({
        flightNumber: d.flightNumber,
        origin: d.origin.iata,
        destination: d.destination.iata,
        durationMinutes: d.distanceKm > 0 ? Math.round(d.distanceKm / 10) : 210,
        refundability: 'partial',
        isRedEye: false,
      })
    } catch {
      setLookupError('Unable to look up flight. Check your connection and try again.')
    } finally {
      setLookupLoading(false)
    }
  }, [flightInput]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Route search via TBO ──────────────────────────────

  const handleRouteSearch = useCallback(async () => {
    if (!origin || !destination || !flightDate) return
    setTboLoading(true)
    setTboError(null)
    setTboFlights([])
    setTboMessage('')
    setResult(null)
    setIntel(null)
    setConfidence(null)
    setGroqBriefing(null)
    setActiveTBOFlightKey(null)

    try {
      const res = await fetch('/api/tbo-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ origin, destination, date: flightDate }),
      })
      const json = await res.json()

      if (!json.success) {
        setTboError(json.error ?? 'Search failed. Please try again.')
        return
      }

      const flights: TBOFlight[] = (json.data.flights ?? []).map((f: TBOFlight & { riskScore?: number; riskLevel?: string }) => ({
        ...f,
        riskScore: f.riskScore,
        riskLevel: f.riskLevel,
      }))

      setTboFlights(flights)
      setTboMessage(json.data.message ?? '')
    } catch {
      setTboError('Unable to reach the search service. Please try again.')
    } finally {
      setTboLoading(false)
    }
  }, [origin, destination, flightDate])

  // ── Price calendar fetch ──────────────────────────────

  const handleCalendarFetch = useCallback(async () => {
    if (!origin || !destination) return
    setCalendarLoading(true)
    setCalendarData(null)
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    try {
      const res = await fetch(
        `/api/tbo-calendar?origin=${origin}&destination=${destination}&year=${year}&month=${month}`
      )
      const json = await res.json()
      if (json.success) {
        setCalendarData({
          fares: json.data.fares,
          cheapestDate: json.data.cheapestDate,
          cheapestPrice: json.data.cheapestPrice,
          currency: json.data.currency,
        })
      }
    } catch { /* silent */ }
    finally { setCalendarLoading(false) }
  }, [origin, destination])

  // ── Run risk analysis ─────────────────────────────────

  const runAnalysis = useCallback(async (target: {
    flightNumber: string
    origin: string
    destination: string
    durationMinutes: number
    refundability: 'full' | 'partial' | 'none'
    isRedEye: boolean
  }) => {
    setAnalyzeTarget(target)
    setAnalyzing(true)
    setAnalyzeError(null)
    setResult(null)
    setIntel(null)
    setConfidence(null)
    setSavedMsg(null)
    setGroqBriefing(null)
    setBriefingLoading(false)

    try {
      const res = await fetch('/api/flight-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: target.origin,
          destination: target.destination,
          flightNumber: target.flightNumber,
          refundability: target.refundability,
          durationMinutes: target.durationMinutes,
          layoverMinutes: 0,
          isRedEye: target.isRedEye,
        }),
      })

      const json = await res.json()
      if (!json.success) { setAnalyzeError(json.error ?? 'Analysis failed'); return }

      const a = json.data.riskAssessment
      setResult({
        overallScore: a.overallScore,
        riskLevel: a.riskLevel,
        recommendation: a.recommendation,
        summary: a.summary,
        factorBreakdown: a.factorBreakdown,
        refundabilityRisk: a.refundabilityRisk,
        layoverRisk: a.layoverRisk,
        fatigueScore: a.fatigueScore,
        redEyePenalty: a.redEyePenalty,
        congestionMultiplier: a.congestionMultiplier,
        insuranceRecommendation: a.insuranceRecommendation,
      })

      // ── Groq AI briefing (fire after setResult so it doesn't block) ──────────
      setBriefingLoading(true)
      fetch('/api/groq-briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flightNumber: target.flightNumber,
          origin: target.origin,
          destination: target.destination,
          overallScore: a.overallScore,
          riskLevel: a.riskLevel,
          recommendation: a.recommendation,
          summary: a.summary,
          factorBreakdown: a.factorBreakdown,
          insuranceRecommendation: a.insuranceRecommendation,
          refundabilityRisk: a.refundabilityRisk,
          layoverRisk: a.layoverRisk,
          fatigueScore: a.fatigueScore,
          redEyePenalty: a.redEyePenalty,
          congestionMultiplier: a.congestionMultiplier,
        }),
      })
        .then(r => r.json())
        .then(j => { if (j.success) setGroqBriefing(j.data as GroqBriefing) })
        .catch(() => { /* silent — briefing is supplementary */ })
        .finally(() => setBriefingLoading(false))

      try {
        const intelRes = await fetch('/api/intelligence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flightRiskScore: a.overallScore,
            congestionScore: Math.round((a.congestionMultiplier - 1) * 50),
            layoverMinutes: 0,
            refundability: target.refundability,
            destinationSafetyScore: 70,
            transportReliability: 65,
            arrivalHour: 14,
            previousRiskScore: prevScore || a.overallScore,
            congestionChanged: a.congestionMultiplier > 1.05,
            weatherChanged: false,
          }),
        })
        const intelJson = await intelRes.json()
        if (intelJson.success) {
          setConfidence(intelJson.data.confidence)
          setIntel({
            drift: intelJson.data.drift,
            timeline: intelJson.data.timeline,
            recovery: intelJson.data.recovery,
            arrival: intelJson.data.arrival,
            explainableFactors: intelJson.data.explainableFactors,
          })
        }
        setPrevScore(a.overallScore)
      } catch { /* supplementary */ }
    } catch {
      setAnalyzeError('Unable to reach the analysis service. Please try again.')
    } finally {
      setAnalyzing(false)
    }
  }, [prevScore])

  const handleTBOAnalyze = useCallback(async (flight: TBOFlight) => {
    setFareQuote(null)
    setActiveTBOFlightKey(flight.resultIndex ?? flight.flightNumber)
    // Step 1: confirm fare via FareQuote before deep analysis
    if (flight.traceId && flight.resultIndex) {
      setFareQuoteLoading(true)
      try {
        const res = await fetch('/api/tbo-farequote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ traceId: flight.traceId, resultIndex: flight.resultIndex }),
        })
        const json = await res.json()
        if (json.success) setFareQuote(json.data as FareQuoteResult)
      } catch { /* proceed without quote */ }
      finally { setFareQuoteLoading(false) }
    }
    // Step 2: run full risk analysis
    runAnalysis({
      flightNumber: flight.flightNumber,
      origin: flight.origin,
      destination: flight.destination,
      durationMinutes: flight.duration,
      refundability: flight.isRefundable ? 'full' : 'none',
      isRedEye: false,
    })
  }, [runAnalysis])

  async function handleSaveTrip() {
    if (!result || !analyzeTarget) return
    setSavedMsg(null)
    try {
      const res = await fetch('/api/saved-trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flightNumber: analyzeTarget.flightNumber,
          origin: analyzeTarget.origin,
          destination: analyzeTarget.destination,
          date: flightDate,
          riskScore: result.overallScore,
          riskLevel: result.riskLevel,
          airline: analyzeTarget.flightNumber.slice(0, 2),
        }),
      })
      const json = await res.json()
      if (json.success) setSavedMsg('Trip saved to your history.')
    } catch { /* silent */ }
  }

  // ─────────────────────────────────────────────────────

  return (
    <div className="space-y-8">

      {/* Page header */}
      <div>
        <h1 className="text-heading font-bold text-neutral-100">Flight Intelligence</h1>
        <p className="mt-1.5 text-body text-neutral-400">
          Real-time flight data from TBO + AeroDataBox — with AI-powered risk analysis that goes beyond basic tracking.
        </p>
      </div>

      {/* ── Search card ── */}
      <Card variant="default">
        {/* Tabs */}
        <div className="flex border-b border-neutral-800">
          <button
            onClick={() => { setMode('flight'); setResult(null); setIntel(null); setLookupData(null); setLookupError(null) }}
            className={cn(
              'flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors',
              mode === 'flight'
                ? 'border-b-2 border-indigo-500 text-indigo-400'
                : 'text-neutral-500 hover:text-neutral-300',
            )}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Track by Flight №
          </button>
          <button
            onClick={() => { setMode('route'); setResult(null); setIntel(null); setTboFlights([]); setTboError(null) }}
            className={cn(
              'flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors',
              mode === 'route'
                ? 'border-b-2 border-indigo-500 text-indigo-400'
                : 'text-neutral-500 hover:text-neutral-300',
            )}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            Search Route + Compare
          </button>
        </div>

        <CardContent className="pt-6">

          {/* ── Flight number mode ── */}
          {mode === 'flight' && (
            <div className="space-y-4">
              <div>
                <p className="mb-3 text-sm text-neutral-400">
                  Enter any flight number — we'll pull live schedule data from AeroDataBox and run a full risk analysis instantly.
                </p>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <input
                      className="input w-full text-lg font-mono uppercase tracking-widest"
                      placeholder="e.g. EK203, AI101, 6E2341"
                      value={flightInput}
                      onChange={e => setFlightInput(e.target.value.toUpperCase())}
                      onKeyDown={e => { if (e.key === 'Enter') handleFlightLookup() }}
                    />
                  </div>
                  <Button
                    onClick={() => handleFlightLookup()}
                    loading={lookupLoading || analyzing}
                    size="md"
                    className="whitespace-nowrap"
                  >
                    {lookupLoading ? 'Looking up…' : analyzing ? 'Analyzing…' : 'Analyze Risk'}
                  </Button>
                </div>
                {lookupError && (
                  <p className="mt-2 text-sm text-red-400">{lookupError}</p>
                )}
              </div>

              {/* Quick presets */}
              <div className="flex flex-wrap gap-2">
                <span className="self-center text-xs text-neutral-600">Try:</span>
                {['EK203', 'AI101', '6E2341', 'BA178', 'SQ321', 'QR572'].map(f => (
                  <button
                    key={f}
                    onClick={() => { setFlightInput(f); }}
                    className="rounded-lg border border-neutral-700 bg-neutral-800/50 px-2.5 py-1 text-xs font-mono text-neutral-400 hover:border-indigo-600 hover:text-indigo-400 transition-colors"
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Route search mode ── */}
          {mode === 'route' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Search live fares from TBO's global inventory — every result gets an instant risk score powered by AeroDataBox + OpenWeather data.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-400">Origin</label>
                  <input
                    className="input w-full font-mono uppercase text-sm"
                    value={origin}
                    onChange={e => setOrigin(e.target.value.toUpperCase())}
                    maxLength={3}
                    placeholder="DEL"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-400">Destination</label>
                  <input
                    className="input w-full font-mono uppercase text-sm"
                    value={destination}
                    onChange={e => setDestination(e.target.value.toUpperCase())}
                    maxLength={3}
                    placeholder="DXB"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-400">Date</label>
                  <input
                    type="date"
                    className="input w-full text-sm"
                    value={flightDate}
                    min={todayISO()}
                    onChange={e => setFlightDate(e.target.value)}
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button onClick={handleRouteSearch} loading={tboLoading} size="md" className="flex-1">
                    {tboLoading ? 'Searching…' : 'Search Flights'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCalendar(v => !v)
                      if (!showCalendar && !calendarData) handleCalendarFetch()
                    }}
                    title="Price Calendar"
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl border text-base transition-colors',
                      showCalendar
                        ? 'border-indigo-500 bg-indigo-600/20 text-indigo-400'
                        : 'border-neutral-700 bg-neutral-800/50 text-neutral-400 hover:border-indigo-600 hover:text-indigo-400',
                    )}
                  >
                    📅
                  </button>
                </div>
              </div>

              {/* Price Calendar panel */}
              {showCalendar && (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold text-neutral-300">
                      📅 Price Calendar — {origin} → {destination}
                    </p>
                    <button
                      onClick={handleCalendarFetch}
                      disabled={calendarLoading}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
                    >
                      {calendarLoading ? 'Loading…' : '↻ Refresh'}
                    </button>
                  </div>
                  {calendarLoading && (
                    <div className="flex items-center justify-center py-6">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      <p className="ml-3 text-xs text-neutral-500">Fetching fares for each day…</p>
                    </div>
                  )}
                  {!calendarLoading && calendarData && (
                    <PriceCalendarGrid
                      fares={calendarData.fares}
                      cheapestDate={calendarData.cheapestDate}
                      currency={calendarData.currency}
                      selectedDate={flightDate}
                      onDateSelect={(date) => {
                        setFlightDate(date)
                      }}
                    />
                  )}
                  {!calendarLoading && !calendarData && (
                    <p className="py-4 text-center text-xs text-neutral-600">Enter valid origin &amp; destination, then click ↻ Refresh.</p>
                  )}
                </div>
              )}

              {/* Quick route presets */}
              <div className="flex flex-wrap gap-2">
                <span className="self-center text-xs text-neutral-600">Popular routes:</span>
                {[
                  { o: 'DEL', d: 'DXB', label: 'Delhi→Dubai' },
                  { o: 'DXB', d: 'DEL', label: 'Dubai→Delhi' },
                  { o: 'LHR', d: 'DEL', label: 'London→Delhi' },
                  { o: 'DEL', d: 'BOM', label: 'Delhi→Mumbai' },
                ].map(r => (
                  <button
                    key={r.o + r.d}
                    onClick={() => { setOrigin(r.o); setDestination(r.d) }}
                    className="rounded-lg border border-neutral-700 bg-neutral-800/50 px-2.5 py-1 text-xs text-neutral-400 hover:border-indigo-600 hover:text-indigo-400 transition-colors"
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Flight header (after lookup) ── */}
      {lookupData && mode === 'flight' && (
        <Card variant="default" padding="md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Airline initial */}
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/20 text-xl font-bold text-indigo-400">
                {lookupData.airlineIata}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-neutral-100">{lookupData.flightNumber}</h2>
                  <span className="text-sm text-neutral-400">{lookupData.airline}</span>
                  {lookupData.aircraft && (
                    <span className="rounded-md bg-neutral-800 px-2 py-0.5 text-[10px] text-neutral-500">
                      {lookupData.aircraft}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-neutral-300">
                  <span className="font-mono font-semibold">{lookupData.origin.iata}</span>
                  <span className="text-neutral-600">{lookupData.origin.city}</span>
                  <svg className="h-3.5 w-3.5 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                  <span className="font-mono font-semibold">{lookupData.destination.iata}</span>
                  <span className="text-neutral-600">{lookupData.destination.city}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="text-center">
                <p className="text-xs text-neutral-500">Departs</p>
                <p className="font-mono text-sm font-semibold text-neutral-200">
                  {lookupData.revisedDeparture ? (
                    <>
                      <span className="text-amber-400">{formatTime(lookupData.revisedDeparture)}</span>
                      <span className="ml-1 text-xs line-through text-neutral-600">{formatTime(lookupData.scheduledDeparture)}</span>
                    </>
                  ) : formatTime(lookupData.scheduledDeparture)}
                </p>
                {lookupData.terminal && (
                  <p className="text-[10px] text-neutral-600">Terminal {lookupData.terminal}</p>
                )}
              </div>
              <div className="text-center">
                <p className="text-xs text-neutral-500">Arrives</p>
                <p className="font-mono text-sm font-semibold text-neutral-200">{formatTime(lookupData.scheduledArrival)}</p>
              </div>
              {statusBadge(lookupData.status)}
            </div>
          </div>
          <p className="mt-3 text-[11px] text-neutral-600">Source: AeroDataBox · Times shown in local departure timezone</p>
        </Card>
      )}

      {/* ── TBO route search results ── */}
      {mode === 'route' && (tboError || tboFlights.length > 0) && (
        <div className="space-y-3">
          {tboError && (
            <Card variant="outlined" padding="sm">
              <p className="text-sm text-red-400">{tboError}</p>
            </Card>
          )}

          {tboFlights.length > 0 && (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-neutral-300">
                  {tboFlights.length} flights found · {origin} → {destination} · {flightDate}
                </h2>
                {tboMessage && (
                  <span className={cn(
                    'text-xs',
                    tboMessage.includes('high') ? 'text-amber-400' : 'text-neutral-500',
                  )}>
                    {tboMessage}
                  </span>
                )}
              </div>

              {/* Column headers */}
              <div className="hidden sm:grid sm:grid-cols-[1fr_2fr_1fr_1fr_120px] gap-4 px-4 text-[10px] font-semibold uppercase tracking-widest text-neutral-600">
                <span>Airline</span><span>Schedule</span><span>Price</span><span>Risk</span><span></span>
              </div>

              <div className="space-y-2">
                {tboFlights.map((flight, i) => {
                  const flightKey = flight.resultIndex ?? String(i)
                  const isActive = activeTBOFlightKey === flightKey
                  return (
                    <div key={flightKey}>
                      <div className={cn(
                        'rounded-2xl transition-all',
                        isActive && 'ring-2 ring-indigo-500/50',
                      )}>
                        <TBOFlightCard
                          flight={flight}
                          onAnalyze={handleTBOAnalyze}
                          analyzing={analyzing}
                          fareQuoteLoading={fareQuoteLoading && isActive}
                        />
                      </div>

                      {/* ── Inline analysis results for this flight ── */}
                      {isActive && (
                        <div className="mt-1 overflow-hidden rounded-b-2xl border border-t-0 border-indigo-500/20 bg-neutral-900/80 px-5 pb-5 pt-4 space-y-4">
                          {/* Analyzing spinner */}
                          {analyzing && (
                            <div className="flex items-center gap-3 py-4">
                              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent flex-shrink-0" />
                              <div>
                                <p className="text-sm font-semibold text-neutral-200">Running risk analysis…</p>
                                <p className="text-xs text-neutral-500">AeroDataBox · OpenWeather · FAA · State Dept · GPSJam</p>
                              </div>
                            </div>
                          )}

                          {/* Error */}
                          {analyzeError && !analyzing && (
                            <p className="rounded-lg border border-red-800 bg-red-500/10 px-3 py-2 text-sm text-red-400">{analyzeError}</p>
                          )}

                          {/* Fare quote */}
                          {fareQuote && !analyzing && (
                            <div className={cn(
                              'rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3',
                              fareQuote.isPriceChanged ? 'border-amber-700 bg-amber-500/10' : 'border-emerald-800 bg-emerald-500/10',
                            )}>
                              <div className="flex items-center gap-3">
                                <span className="text-lg">{fareQuote.isPriceChanged ? '⚠️' : '✅'}</span>
                                <div>
                                  <p className={cn('text-xs font-semibold', fareQuote.isPriceChanged ? 'text-amber-400' : 'text-emerald-400')}>
                                    {fareQuote.isPriceChanged ? 'Price changed since search' : 'Fare confirmed — price held'}
                                  </p>
                                  <p className="text-[11px] text-neutral-400 mt-0.5">
                                    {fareQuote.isRefundable ? '✓ Refundable' : '✗ Non-refundable'}
                                    {fareQuote.lastTicketDate && ` · Book by ${fareQuote.lastTicketDate}`}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-6">
                                <div className="text-right">
                                  <p className="text-[10px] text-neutral-500 uppercase tracking-wide">Base fare</p>
                                  <p className="text-sm font-semibold text-neutral-200">{fareQuote.currency === 'INR' ? '₹' : fareQuote.currency + ' '}{fareQuote.baseFare.toLocaleString()}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10px] text-neutral-500 uppercase tracking-wide">Taxes</p>
                                  <p className="text-sm font-semibold text-neutral-200">{fareQuote.currency === 'INR' ? '₹' : fareQuote.currency + ' '}{fareQuote.tax.toLocaleString()}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-[10px] text-neutral-500 uppercase tracking-wide">Total</p>
                                  <p className={cn('text-base font-bold', fareQuote.isPriceChanged ? 'text-amber-300' : 'text-emerald-300')}>
                                    {fareQuote.currency === 'INR' ? '₹' : fareQuote.currency + ' '}{fareQuote.offeredFare.toLocaleString()}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Groq AI Briefing */}
                          {(briefingLoading || groqBriefing) && !analyzing && (
                            <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 to-neutral-900 p-5">
                              <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600/25 text-base">🤖</div>
                                <div>
                                  <p className="text-sm font-semibold text-neutral-100">AI Risk Briefing</p>
                                  <p className="text-[11px] text-neutral-500">Groq · Llama 3.3 70B</p>
                                </div>
                                <span className="ml-auto rounded-full bg-indigo-600/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-400">Groq AI</span>
                              </div>
                              {briefingLoading && !groqBriefing && (
                                <div className="space-y-2 animate-pulse">
                                  <div className="h-4 w-3/4 rounded bg-neutral-800" />
                                  <div className="h-3 w-full rounded bg-neutral-800" />
                                  <div className="h-3 w-5/6 rounded bg-neutral-800" />
                                </div>
                              )}
                              {groqBriefing && (
                                <div className="space-y-4">
                                  <div className="rounded-xl border border-indigo-500/20 bg-indigo-600/10 px-4 py-2.5">
                                    <p className="text-sm font-semibold leading-snug text-indigo-200">{groqBriefing.verdict}</p>
                                  </div>
                                  <p className="text-sm leading-relaxed text-neutral-300">{groqBriefing.briefing}</p>
                                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {groqBriefing.keyRisks?.length > 0 && (
                                      <div>
                                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Key Risks</p>
                                        <div className="flex flex-wrap gap-1.5">
                                          {groqBriefing.keyRisks.map((r, ri) => (
                                            <span key={ri} className="rounded-full border border-red-800/50 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-300">{r}</span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    {groqBriefing.actionItems?.length > 0 && (
                                      <div>
                                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Action Items</p>
                                        <ul className="space-y-1">
                                          {groqBriefing.actionItems.map((item, ai) => (
                                            <li key={ai} className="flex items-start gap-2 text-[12px] text-neutral-300">
                                              <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[9px] font-bold text-emerald-400">{ai + 1}</span>
                                              {item}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Full risk results */}
                          {result && !analyzing && analyzeTarget && (
                            <div className="space-y-5">
                              {/* Context strip */}
                              <div className="flex items-center justify-between rounded-xl bg-indigo-600/10 border border-indigo-500/20 px-4 py-2.5 flex-wrap gap-2">
                                <div className="flex items-center gap-3 text-sm">
                                  <span className="font-mono font-bold text-indigo-400">{analyzeTarget.flightNumber}</span>
                                  <span className="text-neutral-400">{analyzeTarget.origin}</span>
                                  <span className="text-neutral-600">→</span>
                                  <span className="text-neutral-400">{analyzeTarget.destination}</span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-neutral-500">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                  Live · AeroDataBox + OpenWeather + FAA + GPSJam + Groq AI
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                                {/* Score card */}
                                <Card variant="default" padding="lg">
                                  <CardHeader>
                                    <CardTitle>Risk Score</CardTitle>
                                    <CardDescription>{analyzeTarget.flightNumber} · {analyzeTarget.origin} → {analyzeTarget.destination}</CardDescription>
                                  </CardHeader>
                                  <CardContent>
                                    <RiskMeter score={result.overallScore} />
                                    <div className={cn('mt-5 space-y-2 rounded-xl p-4', result.overallScore >= 70 ? 'bg-red-500/15' : result.overallScore >= 40 ? 'bg-amber-500/15' : 'bg-emerald-500/15')}>
                                      <p className={cn('text-xs font-semibold', result.overallScore >= 70 ? 'text-red-400' : result.overallScore >= 40 ? 'text-amber-400' : 'text-emerald-400')}>AI Recommendation</p>
                                      <p className={cn('text-sm', result.overallScore >= 70 ? 'text-red-300' : result.overallScore >= 40 ? 'text-amber-300' : 'text-emerald-300')}>{result.recommendation}</p>
                                    </div>
                                    {result.insuranceRecommendation && (
                                      <div className="mt-4 rounded-xl border border-neutral-800 p-4">
                                        <div className="flex items-center gap-2">
                                          <span className="text-sm">🛡️</span>
                                          <p className="text-xs font-semibold text-neutral-300">Insurance: {result.insuranceRecommendation.recommended ? 'Recommended' : 'Optional'}</p>
                                        </div>
                                        <p className="mt-1 text-xs text-neutral-400">{result.insuranceRecommendation.reason}</p>
                                      </div>
                                    )}
                                    {result.congestionMultiplier > 1 && (
                                      <div className="mt-3 flex items-center gap-2 rounded-lg bg-violet-500/15 px-3 py-2 text-xs text-violet-400">
                                        <span>📡</span>
                                        Live congestion ×{result.congestionMultiplier.toFixed(2)}
                                      </div>
                                    )}
                                    <div className="mt-5 flex flex-col gap-2">
                                      <Button variant="secondary" size="sm" onClick={handleSaveTrip}>Save to trip history</Button>
                                      {savedMsg && <p className="text-xs text-emerald-400">{savedMsg}</p>}
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* Factors */}
                                <div className="space-y-3 lg:col-span-2">
                                  <h2 className="text-detail font-semibold text-neutral-300">Core risk factors</h2>
                                  {result.factorBreakdown.filter(f => f.category === 'core').map(factor => <FactorBar key={factor.name} factor={factor} />)}
                                  <h2 className="mt-5 text-detail font-semibold text-neutral-300">Enhanced analysis</h2>
                                  {result.factorBreakdown.filter(f => f.category === 'supplementary').map(factor => <FactorBar key={factor.name} factor={factor} />)}
                                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {[{label:'Refund Risk',value:result.refundabilityRisk,icon:'💳'},{label:'Layover Risk',value:result.layoverRisk,icon:'⏱️'},{label:'Fatigue',value:result.fatigueScore,icon:'😴'},{label:'Red-Eye',value:result.redEyePenalty,icon:'🌙'}].map(stat => (
                                      <div key={stat.label} className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-800/70 p-3">
                                        <span className="text-lg">{stat.icon}</span>
                                        <div>
                                          <p className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider">{stat.label}</p>
                                          <p className={cn('text-lg font-bold', stat.value >= 50 ? 'text-amber-400' : 'text-neutral-100')}>{stat.value}</p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Confidence + What-If */}
                              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                {confidence && (
                                  <Card variant="default" padding="lg">
                                    <CardHeader>
                                      <CardTitle>Trip Confidence Score</CardTitle>
                                      <CardDescription>How confident should you feel about this trip?</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                      <ConfidenceGauge score={confidence.confidenceScore} level={confidence.level} className="mb-5" />
                                      <p className="text-xs leading-relaxed text-neutral-400">{confidence.summary}</p>
                                      <RiskBreakdownPanel className="mt-5" title="Confidence Breakdown" items={buildImpactItems(result, confidence)} />
                                    </CardContent>
                                  </Card>
                                )}
                                <WhatIfSimulator baseFlightRisk={result.overallScore} baseCongestion={Math.round((result.congestionMultiplier - 1) * 50)} destinationSafety={70} />
                              </div>

                              {/* Travel Intelligence */}
                              {intel && (
                                <div className="space-y-5">
                                  <h2 className="text-detail font-semibold text-neutral-300">Travel Intelligence</h2>
                                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                    <DriftIndicator drift={intel.drift} />
                                    <ArrivalReadinessCard arrival={intel.arrival} />
                                  </div>
                                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                    <RecoveryPanel recovery={intel.recovery} />
                                    <ConfidenceTimeline steps={intel.timeline} />
                                  </div>
                                  <ExplainablePanel factors={intel.explainableFactors} title="How we calculated your scores" />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Analysis in progress (flight-number mode only) ── */}
      {mode === 'flight' && analyzing && (
        <Card variant="default" padding="lg">
          <div className="flex flex-col items-center justify-center gap-4 py-8">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <div className="text-center">
              <p className="text-sm font-semibold text-neutral-200">Running risk analysis…</p>
              <p className="mt-1 text-xs text-neutral-500">
                Fetching AeroDataBox · OpenWeather · FAA status · State Dept advisories · GPSJam
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* ── Analysis error (flight-number mode only) ── */}
      {mode === 'flight' && analyzeError && (
        <div className="rounded-xl border border-red-800 bg-red-500/10 p-4 text-sm text-red-400">
          {analyzeError}
        </div>
      )}

      {/* ── Confirmed Fare Quote (flight-number mode only) ── */}
      {mode === 'flight' && fareQuote && !analyzing && (
        <div className={cn(
          'rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3',
          fareQuote.isPriceChanged
            ? 'border-amber-700 bg-amber-500/10'
            : 'border-emerald-800 bg-emerald-500/10',
        )}>
          <div className="flex items-center gap-3">
            <span className="text-lg">{fareQuote.isPriceChanged ? '⚠️' : '✅'}</span>
            <div>
              <p className={cn('text-xs font-semibold', fareQuote.isPriceChanged ? 'text-amber-400' : 'text-emerald-400')}>
                {fareQuote.isPriceChanged ? 'Price changed since search' : 'Fare confirmed — price held'}
              </p>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                {fareQuote.isRefundable ? '✓ Refundable' : '✗ Non-refundable'}
                {fareQuote.lastTicketDate && ` · Book by ${fareQuote.lastTicketDate}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-[10px] text-neutral-500 uppercase tracking-wide">Base fare</p>
              <p className="text-sm font-semibold text-neutral-200">
                {fareQuote.currency === 'INR' ? '₹' : fareQuote.currency + ' '}
                {fareQuote.baseFare.toLocaleString()}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-neutral-500 uppercase tracking-wide">Taxes</p>
              <p className="text-sm font-semibold text-neutral-200">
                {fareQuote.currency === 'INR' ? '₹' : fareQuote.currency + ' '}
                {fareQuote.tax.toLocaleString()}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-neutral-500 uppercase tracking-wide">Total</p>
              <p className={cn('text-base font-bold', fareQuote.isPriceChanged ? 'text-amber-300' : 'text-emerald-300')}>
                {fareQuote.currency === 'INR' ? '₹' : fareQuote.currency + ' '}
                {fareQuote.offeredFare.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── AI Risk Briefing (Groq) — flight-number mode only ── */}
      {mode === 'flight' && (briefingLoading || groqBriefing) && !analyzing && (
        <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 to-neutral-900 p-6 shadow-lg">
          {/* Header */}
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/25 text-lg">🤖</div>
            <div>
              <h2 className="text-sm font-semibold text-neutral-100">AI Risk Briefing</h2>
              <p className="text-[11px] text-neutral-500">Generated by Groq · Llama 3.3 70B</p>
            </div>
            <span className="ml-auto rounded-full bg-indigo-600/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-400">
              Groq AI
            </span>
          </div>

          {/* Loading skeleton */}
          {briefingLoading && !groqBriefing && (
            <div className="space-y-3 animate-pulse">
              <div className="h-5 w-3/4 rounded-lg bg-neutral-800" />
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded bg-neutral-800" />
                <div className="h-3.5 w-11/12 rounded bg-neutral-800" />
                <div className="h-3.5 w-5/6 rounded bg-neutral-800" />
              </div>
              <div className="flex gap-2 pt-1">
                <div className="h-6 w-24 rounded-full bg-neutral-800" />
                <div className="h-6 w-32 rounded-full bg-neutral-800" />
                <div className="h-6 w-28 rounded-full bg-neutral-800" />
              </div>
            </div>
          )}

          {/* Content */}
          {groqBriefing && (
            <div className="space-y-5">
              {/* Verdict headline */}
              <div className="rounded-xl border border-indigo-500/20 bg-indigo-600/10 px-4 py-3">
                <p className="text-sm font-semibold leading-snug text-indigo-200">{groqBriefing.verdict}</p>
              </div>

              {/* Main briefing */}
              <p className="text-sm leading-relaxed text-neutral-300">{groqBriefing.briefing}</p>

              {/* Key risks + action items row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Key risks */}
                {groqBriefing.keyRisks?.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Key Risks</p>
                    <div className="flex flex-wrap gap-2">
                      {groqBriefing.keyRisks.map((r, i) => (
                        <span
                          key={i}
                          className="rounded-full border border-red-800/50 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-300"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action items */}
                {groqBriefing.actionItems?.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Action Items</p>
                    <ul className="space-y-1.5">
                      {groqBriefing.actionItems.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-[12px] text-neutral-300">
                          <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[9px] font-bold text-emerald-400">
                            {i + 1}
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Risk results (flight-number mode only) ── */}
      {mode === 'flight' && result && !analyzing && analyzeTarget && (
        <>
          {/* Context banner */}
          <div className="rounded-xl bg-indigo-600/10 border border-indigo-500/20 px-4 py-3 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3 text-sm">
              <span className="font-mono font-bold text-indigo-400">{analyzeTarget.flightNumber}</span>
              <span className="text-neutral-400">{analyzeTarget.origin}</span>
              <span className="text-neutral-600">→</span>
              <span className="text-neutral-400">{analyzeTarget.destination}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live data · AeroDataBox + OpenWeather + FAA + State Dept + GPSJam + Groq AI
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Risk score card */}
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Risk Score</CardTitle>
                <CardDescription>
                  {analyzeTarget.flightNumber} · {analyzeTarget.origin} → {analyzeTarget.destination}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RiskMeter score={result.overallScore} />

                <div className={cn(
                  'mt-6 space-y-2 rounded-xl p-4',
                  result.overallScore >= 70 ? 'bg-red-500/15' : result.overallScore >= 40 ? 'bg-amber-500/15' : 'bg-emerald-500/15',
                )}>
                  <p className={cn(
                    'text-xs font-semibold',
                    result.overallScore >= 70 ? 'text-red-400' : result.overallScore >= 40 ? 'text-amber-400' : 'text-emerald-400',
                  )}>
                    AI Recommendation
                  </p>
                  <p className={cn(
                    'text-sm',
                    result.overallScore >= 70 ? 'text-red-300' : result.overallScore >= 40 ? 'text-amber-300' : 'text-emerald-300',
                  )}>
                    {result.recommendation}
                  </p>
                </div>

                {result.insuranceRecommendation && (
                  <div className="mt-4 rounded-xl border border-neutral-800 p-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">🛡️</span>
                      <p className="text-xs font-semibold text-neutral-300">
                        Insurance: {result.insuranceRecommendation.recommended ? 'Recommended' : 'Optional'}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-neutral-400">{result.insuranceRecommendation.reason}</p>
                  </div>
                )}

                {result.congestionMultiplier > 1 && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-violet-500/15 px-3 py-2 text-xs text-violet-400">
                    <span>📡</span>
                    Live congestion ×{result.congestionMultiplier.toFixed(2)}
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-2">
                  <Button variant="secondary" size="sm" onClick={handleSaveTrip}>
                    Save to trip history
                  </Button>
                  {savedMsg && <p className="text-xs text-emerald-400">{savedMsg}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Risk factors */}
            <div className="space-y-4 lg:col-span-2">
              <h2 className="text-detail font-semibold text-neutral-300">Core risk factors</h2>
              {result.factorBreakdown.filter(f => f.category === 'core').map(factor => (
                <FactorBar key={factor.name} factor={factor} />
              ))}

              <h2 className="mt-6 text-detail font-semibold text-neutral-300">Enhanced analysis</h2>
              {result.factorBreakdown.filter(f => f.category === 'supplementary').map(factor => (
                <FactorBar key={factor.name} factor={factor} />
              ))}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Refund Risk', value: result.refundabilityRisk, icon: '💳' },
                  { label: 'Layover Risk', value: result.layoverRisk, icon: '⏱️' },
                  { label: 'Fatigue', value: result.fatigueScore, icon: '😴' },
                  { label: 'Red-Eye', value: result.redEyePenalty, icon: '🌙' },
                ].map(stat => (
                  <div key={stat.label} className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-800/70 p-3">
                    <span className="text-lg">{stat.icon}</span>
                    <div>
                      <p className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider">{stat.label}</p>
                      <p className={cn('text-lg font-bold', stat.value >= 50 ? 'text-amber-400' : 'text-neutral-100')}>
                        {stat.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── Confidence + What-If (flight-number mode only) ── */}
      {mode === 'flight' && result && !analyzing && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {confidence && (
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Trip Confidence Score</CardTitle>
                <CardDescription>How confident should you feel about this trip?</CardDescription>
              </CardHeader>
              <CardContent>
                <ConfidenceGauge score={confidence.confidenceScore} level={confidence.level} className="mb-5" />
                <p className="text-xs leading-relaxed text-neutral-400">{confidence.summary}</p>
                <RiskBreakdownPanel
                  className="mt-5"
                  title="Confidence Breakdown"
                  items={buildImpactItems(result, confidence)}
                />
              </CardContent>
            </Card>
          )}
          <WhatIfSimulator
            baseFlightRisk={result.overallScore}
            baseCongestion={Math.round((result.congestionMultiplier - 1) * 50)}
            destinationSafety={70}
          />
        </div>
      )}

      {/* ── Full Intelligence Panel (flight-number mode only) ── */}
      {mode === 'flight' && result && !analyzing && intel && (
        <div className="space-y-6">
          <h2 className="text-detail font-semibold text-neutral-300">Travel Intelligence</h2>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <DriftIndicator drift={intel.drift} />
            <ArrivalReadinessCard arrival={intel.arrival} />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RecoveryPanel recovery={intel.recovery} />
            <ConfidenceTimeline steps={intel.timeline} />
          </div>
          <ExplainablePanel factors={intel.explainableFactors} title="How we calculated your scores" />
        </div>
      )}
    </div>
  )
}

// ─── Impact items builder ────────────────────────────────

function buildImpactItems(result: RiskResult, confidence: TripConfidenceResult): RiskImpactItem[] {
  return [
    { label: 'Flight risk impact', value: confidence.breakdown.flightRiskImpact, type: result.overallScore >= 50 ? 'negative' : 'positive', icon: '✈️' },
    { label: 'Congestion impact', value: confidence.breakdown.congestionImpact, type: result.congestionMultiplier > 1.1 ? 'negative' : 'positive', icon: '📡' },
    { label: 'Layover impact', value: confidence.breakdown.layoverImpact, type: result.layoverRisk >= 40 ? 'negative' : 'positive', icon: '⏱️' },
    { label: 'Refundability bonus', value: confidence.breakdown.refundabilityBonus, type: 'positive', icon: '💳' },
    { label: 'Destination safety', value: confidence.breakdown.destinationImpact, type: confidence.breakdown.destinationImpact >= 15 ? 'positive' : 'negative', icon: '🗺️' },
  ]
}
