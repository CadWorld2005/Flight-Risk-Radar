/**
 * lib/kaggleDelays.ts
 *
 * Route delay statistics — powered by AeroDataBox live airport data.
 * Kaggle dataset removed (storage constraints); AeroDataBox is the sole source.
 */

import { getAirportDelays } from '@/lib/aerodatabox'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface RouteDelayStats {
  totalFlights: number
  delayedFlights: number
  averageDelayMinutes: number
  delayRate: number        // 0–1
  reliabilityScore: number // 0–100
  airlinePerformance: Record<string, { flights: number; delayRate: number; avgDelay: number }>
  source: 'aerodatabox' | 'default'
}

interface RouteQuery {
  origin: string
  destination: string
  airline?: string
}

// ─── High-traffic route list ─────────────────────────────────────────────────

const HIGH_TRAFFIC_ROUTES = new Set([
  'DXB-DEL','DXB-BOM','DXB-LHR','JFK-LAX','LHR-JFK',
  'SIN-KUL','HKG-SIN','LAX-SFO','BOM-DEL','DEL-BLR',
  'DEL-LHR','DXB-JFK','BOM-LHR','SIN-LHR','NRT-LAX',
])

function isHighTraffic(o: string, d: string) {
  return HIGH_TRAFFIC_ROUTES.has(`${o}-${d}`) || HIGH_TRAFFIC_ROUTES.has(`${d}-${o}`)
}

// ─── Main export ─────────────────────────────────────────────────────────────

/**
 * Query route delay statistics.
 * Fetches live airport delay data from AeroDataBox; never returns null.
 */
export async function queryRouteDelays(query: RouteQuery): Promise<RouteDelayStats> {
  try {
    const liveDelays = await getAirportDelays([query.origin, query.destination])
    const originData = liveDelays?.delays.find(d => d.iata === query.origin)
    const destData   = liveDelays?.delays.find(d => d.iata === query.destination)

    const originAvg = originData?.departures.averageDelayMinutes ?? -1
    const destAvg   = destData?.arrivals.averageDelayMinutes ?? -1

    // If we got real data from at least one airport, use it
    if (originAvg >= 0 || destAvg >= 0) {
      const combined = Math.max(originAvg >= 0 ? originAvg : 0, destAvg >= 0 ? destAvg : 0)

      let delayRate: number
      if (combined <= 5)       delayRate = 0.08 + (combined / 5) * 0.07
      else if (combined <= 15) delayRate = 0.15 + ((combined - 5) / 10) * 0.15
      else if (combined <= 30) delayRate = 0.30 + ((combined - 15) / 15) * 0.15
      else                     delayRate = Math.min(0.45 + (combined - 30) / 60 * 0.25, 0.80)

      if (isHighTraffic(query.origin, query.destination)) delayRate = Math.max(delayRate - 0.03, 0.05)

      const totalFlights = isHighTraffic(query.origin, query.destination) ? 500 : 150

      return {
        totalFlights,
        delayedFlights: Math.round(totalFlights * delayRate),
        averageDelayMinutes: combined || 10,
        delayRate,
        reliabilityScore: Math.round((1 - delayRate) * 100),
        airlinePerformance: {},
        source: 'aerodatabox',
      }
    }
  } catch {
    // fall through to defaults
  }

  // Sensible defaults when AeroDataBox is also unavailable
  const isPopular = isHighTraffic(query.origin, query.destination)
  const delayRate = isPopular ? 0.18 : 0.25
  return {
    totalFlights: isPopular ? 500 : 150,
    delayedFlights: Math.round((isPopular ? 500 : 150) * delayRate),
    averageDelayMinutes: isPopular ? 11 : 16,
    delayRate,
    reliabilityScore: Math.round((1 - delayRate) * 100),
    airlinePerformance: {},
    source: 'default',
  }
}

/** calculateHistoricalRisk kept for any existing callers */
export function calculateHistoricalRisk(stats: RouteDelayStats): number {
  const delayRateScore  = stats.delayRate * 50
  const avgDelayScore   = Math.min((stats.averageDelayMinutes / 60) * 30, 30)
  const volumeScore     = Math.max(20 - (stats.totalFlights / 100) * 20, 0)
  return Math.min(Math.round(delayRateScore + avgDelayScore + volumeScore), 100)
}
