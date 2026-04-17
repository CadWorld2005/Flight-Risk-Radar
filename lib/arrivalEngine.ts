/**
 * lib/arrivalEngine.ts
 *
 * Arrival Readiness Score — combines airport congestion,
 * destination safety, arrival timing, and ground transport
 * reliability into a single readiness metric.
 *
 * Pure computation — no network calls.
 */

import type {
  ArrivalReadinessInput,
  ArrivalReadinessResult,
  ArrivalStatus,
} from '@/types'

// ─── Weights ────────────────────────────────────────────────────────────────

const WEIGHTS = {
  congestion: 0.25,
  safety: 0.30,
  timing: 0.20,
  transport: 0.25,
} as const

// ─── Sub-calculators ────────────────────────────────────────────────────────

/**
 * Convert airspace/airport congestion (0–15 scale) to a readiness
 * contribution (100 = no congestion, 0 = maxed out).
 */
function congestionReadiness(congestion: number): number {
  const clamped = Math.max(0, Math.min(15, congestion))
  return Math.round(100 - (clamped / 15) * 100)
}

/**
 * Arrival hour impacts readiness:
 * - Late night (23–05): reduced transport, higher risk → lower score
 * - Early morning (05–07): moderate
 * - Daytime (07–22): best
 */
function timingReadiness(hour: number): number {
  const h = ((hour % 24) + 24) % 24
  if (h >= 7 && h < 22) return 90
  if (h >= 5 && h < 7)  return 65
  return 35 // late night
}

// ─── Status thresholds ──────────────────────────────────────────────────────

function getStatus(score: number): ArrivalStatus {
  if (score >= 70) return 'Smooth'
  if (score >= 40) return 'Moderate'
  return 'Challenging'
}

// ─── Advisory builder ───────────────────────────────────────────────────────

function buildAdvisory(
  score: number,
  status: ArrivalStatus,
  input: ArrivalReadinessInput,
): string {
  const parts: string[] = []

  if (status === 'Smooth') {
    parts.push('Arrival conditions look great — expect a smooth transition to your destination.')
  } else if (status === 'Moderate') {
    parts.push('Some factors may slow down your arrival experience. Plan a small buffer.')
  } else {
    parts.push('Arrival conditions are challenging. Prepare for possible delays at the airport and beyond.')
  }

  const h = ((input.arrivalHour % 24) + 24) % 24
  if (h < 5 || h >= 23) {
    parts.push('Late-night arrival — limited public transport options. Pre-book private transfer.')
  }

  if (input.destinationSafety < 50) {
    parts.push('Destination safety is below average — stay alert and use trusted transport services.')
  }

  if (input.transportReliability < 50) {
    parts.push('Ground transport reliability is low — consider a pre-arranged airport pickup.')
  }

  if (input.airportCongestion >= 10) {
    parts.push('Airport congestion is high — expect longer immigration and baggage wait times.')
  }

  return parts.join(' ')
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Calculate the Arrival Readiness Score.
 */
export function calculateArrivalReadiness(
  input: ArrivalReadinessInput,
): ArrivalReadinessResult {
  const cong = congestionReadiness(input.airportCongestion)
  const safety = Math.max(0, Math.min(100, input.destinationSafety))
  const timing = timingReadiness(input.arrivalHour)
  const transport = Math.max(0, Math.min(100, input.transportReliability))

  const raw =
    cong * WEIGHTS.congestion +
    safety * WEIGHTS.safety +
    timing * WEIGHTS.timing +
    transport * WEIGHTS.transport

  const readinessScore = Math.max(0, Math.min(100, Math.round(raw)))
  const status = getStatus(readinessScore)

  return {
    readinessScore,
    status,
    advisory: buildAdvisory(readinessScore, status, input),
  }
}
