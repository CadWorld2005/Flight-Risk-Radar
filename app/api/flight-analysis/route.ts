/**
 * app/api/flight-analysis/route.ts
 *
 * POST /api/flight-analysis
 *
 * When origin + destination are provided, fetches REAL data from:
 *   - AeroDataBox: live airport delay index → historicalDelayRate, routeFrequencyScore
 *   - AeroDataBox: per-flight delay stats → airlinePerformanceScore
 *   - OpenWeather: live weather at origin → weatherScore, weatherDetails
 *
 * Falls back to caller-supplied values if APIs are unavailable.
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  calculateEnhancedRisk,
  type EnhancedRiskInput,
  type EnhancedRiskAssessment,
  type RefundabilityLevel,
} from '@/lib/riskEngine'
import { getAirportDelays, getFlightDelayStats, getAirportRouteStats } from '@/lib/aerodatabox'
import { getAirportWeather, calculateWeatherRisk } from '@/lib/openweather'
import { getFAAStatus, faaStatusToScore } from '@/lib/faaStatus'
import { getTravelAdvisory, advisoryToScore, advisoryDescription } from '@/lib/travelAdvisory'
import { getGPSJamLevel, combineGPSJamScores, gpsJamDescription as buildGPSJamDesc } from '@/lib/gpsJam'
import { AIRPORTS } from '@/lib/airports'
import { saveAnalysis } from '@/lib/analysisStore'

// ─────────────────────────────────────────────────────────
// Request / Response types
// ─────────────────────────────────────────────────────────

interface FlightAnalysisRequest {
  /** When origin + destination are provided, real data is fetched automatically */
  origin?: string
  destination?: string
  flightNumber?: string
  /** Fallback values used when APIs are unavailable */
  historicalDelayRate?: number
  weatherScore?: number
  routeFrequencyScore?: number
  airlinePerformanceScore?: number
  weatherDetails?: string
  boundingBox?: unknown
  /** Enhanced fields */
  refundability?: RefundabilityLevel
  durationMinutes?: number
  layoverMinutes?: number
  isRedEye?: boolean
}

interface FlightAnalysisResponse {
  success: true;
  data: {
    riskAssessment: EnhancedRiskAssessment
    openSkyAvailable: boolean
    resolvedInputs?: {
      historicalDelayRate: number
      weatherScore: number
      routeFrequencyScore: number
      airlinePerformanceScore: number
      weatherDetails?: string
    }
  }
  timestamp: string
}

interface FlightAnalysisErrorResponse {
  success: false;
  error: string;
  timestamp: string;
}

// ─────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────

function validateRequest(
  body: unknown,
): { valid: true; data: FlightAnalysisRequest } | { valid: false; error: string } {
  if (typeof body !== 'object' || body === null) {
    return { valid: false, error: 'Request body must be a JSON object.' }
  }

  const obj = body as Record<string, unknown>

  // Accept either real-data mode (origin + destination) or legacy mode (historicalDelayRate + weatherScore)
  const hasRoute = typeof obj.origin === 'string' && typeof obj.destination === 'string'
  const hasLegacy =
    typeof obj.historicalDelayRate === 'number' &&
    obj.historicalDelayRate >= 0 &&
    obj.historicalDelayRate <= 1 &&
    typeof obj.weatherScore === 'number' &&
    obj.weatherScore >= 0 &&
    obj.weatherScore <= 100

  if (!hasRoute && !hasLegacy) {
    return {
      valid: false,
      error:
        'Provide either { origin, destination } for live data, or { historicalDelayRate, weatherScore } for manual entry.',
    }
  }

  if (obj.refundability !== undefined) {
    if (!['full', 'partial', 'none'].includes(obj.refundability as string)) {
      return { valid: false, error: "refundability must be 'full', 'partial', or 'none'." }
    }
  }

  if (obj.durationMinutes !== undefined) {
    if (typeof obj.durationMinutes !== 'number' || obj.durationMinutes < 0) {
      return { valid: false, error: 'durationMinutes must be a non-negative number.' }
    }
  }

  if (obj.layoverMinutes !== undefined) {
    if (typeof obj.layoverMinutes !== 'number' || obj.layoverMinutes < 0) {
      return { valid: false, error: 'layoverMinutes must be a non-negative number.' }
    }
  }

  return { valid: true, data: obj as unknown as FlightAnalysisRequest }
}

// ─────────────────────────────────────────────────────────
// Route handler
// ─────────────────────────────────────────────────────────

export async function POST(
  request: NextRequest,
): Promise<NextResponse<FlightAnalysisResponse | FlightAnalysisErrorResponse>> {
  try {
    const body: unknown = await request.json()
    const validation = validateRequest(body)

    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error, timestamp: new Date().toISOString() },
        { status: 400 },
      )
    }

    const {
      origin,
      destination,
      flightNumber,
      refundability,
      durationMinutes,
      layoverMinutes,
      isRedEye,
    } = validation.data

    // ── Defaults (used as fallback if APIs fail) ──────────────────────────────
    let resolvedDelayRate: number = (validation.data.historicalDelayRate as number | undefined) ?? 0.3
    let resolvedWeatherScore: number = (validation.data.weatherScore as number | undefined) ?? 50
    let resolvedRouteFreq: number = (validation.data.routeFrequencyScore as number | undefined) ?? 0.5
    let resolvedAirlinePerf: number = (validation.data.airlinePerformanceScore as number | undefined) ?? 0.7
    let resolvedWeatherDetails: string | undefined = validation.data.weatherDetails

    // Intelligence scores populated inside real-data block
    const extraIntelligence: Partial<EnhancedRiskInput> = {}

    // ── Real-data mode: origin + destination provided ─────────────────────────
    if (origin && destination) {
      console.log(`[flight-analysis] Fetching live data for ${origin}→${destination} (${flightNumber ?? 'no flight#'})`)

      // Resolve destination country for travel advisory lookup
      const destAirport = AIRPORTS.find(a => a.iata === destination)
      const destCountry = destAirport?.country ?? ''

      const [
        delayResults,
        weatherResult,
        routeResult,
        flightDelayResult,
        faaResult,
        advisoryResult,
        gpsOriginResult,
        gpsDestResult,
      ] = await Promise.allSettled([
        getAirportDelays([origin, destination]),
        getAirportWeather(origin),
        getAirportRouteStats(origin),
        flightNumber ? getFlightDelayStats(flightNumber) : Promise.resolve(null),
        getFAAStatus(origin),
        destCountry ? getTravelAdvisory(destCountry) : Promise.resolve(null),
        getGPSJamLevel(origin),
        getGPSJamLevel(destination),
      ])

      // Airport delays → historicalDelayRate
      if (delayResults.status === 'fulfilled' && delayResults.value.delays.length > 0) {
        const originDelay = delayResults.value.delays.find(d => d.iata === origin)
        const destDelay = delayResults.value.delays.find(d => d.iata === destination)
        const avgDelayMins =
          ((originDelay?.departures.averageDelayMinutes ?? 0) + (destDelay?.arrivals.averageDelayMinutes ?? 0)) / 2
        // Convert average delay minutes → delay rate (cap at 120 min = 1.0)
        resolvedDelayRate = Math.min(avgDelayMins / 120, 1)
        console.log(`[flight-analysis] Airport delay rate: ${resolvedDelayRate.toFixed(3)} (avg ${avgDelayMins.toFixed(0)} min)`)
      } else {
        console.warn('[flight-analysis] Airport delays unavailable, using fallback')
      }

      // Weather → weatherScore + weatherDetails
      if (weatherResult.status === 'fulfilled' && weatherResult.value) {
        const wx = weatherResult.value
        resolvedWeatherScore = calculateWeatherRisk(wx)
        resolvedWeatherDetails = `${wx.condition} at ${wx.temperature.toFixed(0)}°C, wind ${(wx.windSpeed * 3.6).toFixed(0)} km/h, visibility ${(wx.visibility / 1000).toFixed(1)} km`
        console.log(`[flight-analysis] Weather score: ${resolvedWeatherScore} — ${resolvedWeatherDetails}`)
      } else {
        console.warn('[flight-analysis] Weather data unavailable, using fallback')
      }

      // Route stats → routeFrequencyScore (higher daily flights = better score)
      if (routeResult.status === 'fulfilled' && routeResult.value && routeResult.value.routes.length > 0) {
        // Average daily flights across all routes from origin
        const totalDaily = routeResult.value.routes.reduce((sum, r) => sum + r.averageDailyFlights, 0)
        const avgDailyFlights = totalDaily / routeResult.value.routes.length
        // ≥ 10 avg daily flights per route = score 1.0; 0 = 0.1
        resolvedRouteFreq = Math.min(0.1 + (avgDailyFlights / 10) * 0.9, 1.0)
        console.log(`[flight-analysis] Route freq score: ${resolvedRouteFreq.toFixed(3)} (${avgDailyFlights.toFixed(1)} avg daily flights)`)
      } else {
        console.warn('[flight-analysis] Route stats unavailable, using fallback')
      }

      // Flight delay stats → airlinePerformanceScore
      if (flightDelayResult.status === 'fulfilled' && flightDelayResult.value) {
        const fd = flightDelayResult.value
        resolvedAirlinePerf = fd.overallOnTimeRate ?? resolvedAirlinePerf
        console.log(`[flight-analysis] Airline perf score: ${resolvedAirlinePerf.toFixed(3)}`)
      } else {
        console.warn('[flight-analysis] Flight delay stats unavailable, using fallback')
      }

      // FAA ground stop/delay → faaGroundStopScore
      const faaStatus = faaResult.status === 'fulfilled' ? faaResult.value : null
      const resolvedFAAScore = faaStatusToScore(faaStatus)
      const resolvedFAADesc = faaStatus?.reason ?? 'FAA status unavailable'
      if (resolvedFAAScore > 0) {
        console.log(`[flight-analysis] FAA advisory score: ${resolvedFAAScore} — ${resolvedFAADesc}`)
      }

      // Travel advisory → travelAdvisoryScore
      const advisory = advisoryResult.status === 'fulfilled' ? advisoryResult.value : null
      const resolvedAdvisoryScore = advisoryToScore(advisory)
      const resolvedAdvisoryDesc = advisoryDescription(advisory)
      if (resolvedAdvisoryScore > 0) {
        console.log(`[flight-analysis] Travel advisory score: ${resolvedAdvisoryScore} — ${resolvedAdvisoryDesc}`)
      }

      // GPS jam → gpsJamScore
      const gpsOrigin = gpsOriginResult.status === 'fulfilled' ? gpsOriginResult.value : null
      const gpsDest = gpsDestResult.status === 'fulfilled' ? gpsDestResult.value : null
      const resolvedGPSScore = combineGPSJamScores(gpsOrigin, gpsDest)
      const resolvedGPSDesc = buildGPSJamDesc(gpsOrigin, gpsDest)
      if (resolvedGPSScore > 0) {
        console.log(`[flight-analysis] GPS jam score: ${resolvedGPSScore} — ${resolvedGPSDesc}`)
      }

      // Store in outer scope for riskInput assembly below
      Object.assign(extraIntelligence, {
        faaGroundStopScore: resolvedFAAScore,
        faaDescription: resolvedFAADesc,
        travelAdvisoryScore: resolvedAdvisoryScore,
        travelAdvisoryDescription: resolvedAdvisoryDesc,
        gpsJamScore: resolvedGPSScore,
        gpsJamDescription: resolvedGPSDesc,
      })
    }

    // ── Assemble enhanced risk input ──────────────────────────────────────────
    const riskInput: EnhancedRiskInput = {
      historicalDelayRate: resolvedDelayRate,
      weatherScore: resolvedWeatherScore,
      routeFrequencyScore: resolvedRouteFreq,
      airlinePerformanceScore: resolvedAirlinePerf,
      weatherDetails: resolvedWeatherDetails,
      refundability,
      durationMinutes,
      layoverMinutes,
      isRedEye,
      ...extraIntelligence,
    }

    const riskAssessment = calculateEnhancedRisk(riskInput)

    // ── Auto-save to analysis store (in-memory + Supabase) ────────────────────
    if (origin && destination) {
      saveAnalysis({
        flightNumber: flightNumber ?? null,
        airline: null, // enriched separately via AeroDataBox lookup
        origin,
        destination,
        flightDate: new Date().toISOString().slice(0, 10),
        depTime: null,
        riskScore: riskAssessment.overallScore,
        riskLevel: riskAssessment.riskLevel,
        price: null,
        currency: null,
      }).catch(err => console.warn('[flight-analysis] Failed to save analysis:', err))
    }

    return NextResponse.json({
      success: true,
      data: {
        riskAssessment,
        openSkyAvailable: false,
        resolvedInputs: {
          historicalDelayRate: resolvedDelayRate,
          weatherScore: resolvedWeatherScore,
          routeFrequencyScore: resolvedRouteFreq,
          airlinePerformanceScore: resolvedAirlinePerf,
          weatherDetails: resolvedWeatherDetails,
        },
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error'
    console.error(`[flight-analysis] Unhandled error: ${message}`)

    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred.', timestamp: new Date().toISOString() },
      { status: 500 },
    )
  }
}
