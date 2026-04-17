/**
 * lib/recoveryEngine.ts
 *
 * Disruption Recovery Assistant — given risk + congestion + layover,
 * produces a prioritised list of actionable recovery recommendations.
 *
 * Pure computation — no network calls.
 */

import type { RecoveryInput, RecoveryResult, RecoveryStatus } from '@/types'

// ─── Scoring ────────────────────────────────────────────────────────────────

function deriveStatus(riskScore: number, congestion: number, layover: number): RecoveryStatus {
  const composite = riskScore * 0.5 + congestion * 0.3 + (layover > 0 && layover < 60 ? 20 : 0) * 0.2
  if (composite >= 50) return 'Critical'
  if (composite >= 25) return 'Elevated'
  return 'Stable'
}

function derivePriority(status: RecoveryStatus): number {
  switch (status) {
    case 'Critical': return 3
    case 'Elevated': return 2
    case 'Stable':   return 1
  }
}

// ─── Recommendation pool ────────────────────────────────────────────────────

const STABLE_RECS: string[] = [
  'No disruptions expected — continue with your current plan.',
  'Keep your boarding pass accessible for a smooth boarding experience.',
  'Check in online 24 hours before departure for the best seat selection.',
]

const ELEVATED_RECS: string[] = [
  'Arrive at the airport at least 30 minutes earlier than usual.',
  'Monitor real-time gate updates via the airline app.',
  'Keep a screenshot of your booking confirmation offline.',
  'Identify the nearest airline lounge in case of extended wait times.',
  'Pre-download entertainment and ensure devices are fully charged.',
]

const CRITICAL_RECS: string[] = [
  'Have an alternative flight option ready — check same-day rebooking availability now.',
  'Contact the airline proactively to discuss rebooking if delays exceed 2 hours.',
  'Pack essentials (charger, medication, snacks) in your carry-on as a disruption kit.',
  'Consider booking a refundable hotel near the airport as a contingency.',
  'File for travel insurance pre-approval if your policy covers disruptions.',
  'Enable push notifications for your flight and any connections.',
]

function getRecommendations(
  status: RecoveryStatus,
  input: RecoveryInput,
): string[] {
  const pool =
    status === 'Critical'
      ? CRITICAL_RECS
      : status === 'Elevated'
        ? ELEVATED_RECS
        : STABLE_RECS

  const recs = [...pool]

  // Layover-specific advice
  if (input.layoverMinutes > 0 && input.layoverMinutes < 60) {
    recs.unshift('Your layover is very tight — request priority boarding to save time.')
  } else if (input.layoverMinutes >= 60 && input.layoverMinutes < 90) {
    recs.push('Your connection time is marginal. Confirm your gate upon arrival and move quickly.')
  }

  // Congestion-specific advice
  if (input.congestionLevel >= 10) {
    recs.push('High airspace congestion detected — expect possible taxi and departure delays.')
  }

  return recs
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Evaluate disruption risk and return prioritised recovery recommendations.
 */
export function evaluateRecovery(input: RecoveryInput): RecoveryResult {
  const status = deriveStatus(input.riskScore, input.congestionLevel, input.layoverMinutes)
  const priorityLevel = derivePriority(status)
  const recommendations = getRecommendations(status, input)

  return { status, recommendations, priorityLevel }
}
