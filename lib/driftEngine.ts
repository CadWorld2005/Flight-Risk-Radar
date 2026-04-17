/**
 * lib/driftEngine.ts
 *
 * Risk Drift Detection — compares two risk snapshots
 * and explains what changed and why.
 *
 * Pure computation — no network calls.
 */

import type { DriftDirection, RiskDriftResult } from '@/types'

// ─── Thresholds ─────────────────────────────────────────────────────────────

/** A drift of ≤ 3 points is considered stable / noise. */
const STABILITY_THRESHOLD = 3

/** Drift beyond this triggers an elevated language in explanation. */
const ELEVATED_THRESHOLD = 15

// ─── Main function ──────────────────────────────────────────────────────────

/**
 * Calculate the risk drift between two temporal risk snapshots.
 *
 * @param previousScore - The earlier risk score (0–100)
 * @param currentScore  - The current risk score  (0–100)
 * @param context       - Optional context hints to enrich the explanation
 *
 * @returns Structured drift result with direction & explanation.
 */
export function calculateRiskDrift(
  previousScore: number,
  currentScore: number,
  context?: {
    congestionChanged?: boolean
    weatherChanged?: boolean
    layoverChanged?: boolean
  },
): RiskDriftResult {
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)))
  const prev = clamp(previousScore)
  const curr = clamp(currentScore)
  const raw = curr - prev
  const drift = Math.abs(raw)

  const direction: DriftDirection =
    drift <= STABILITY_THRESHOLD
      ? 'stable'
      : raw > 0
        ? 'increased'
        : 'decreased'

  return {
    drift,
    direction,
    explanation: buildExplanation(drift, direction, context),
  }
}

// ─── Explanation builder ────────────────────────────────────────────────────

function buildExplanation(
  drift: number,
  direction: DriftDirection,
  ctx?: {
    congestionChanged?: boolean
    weatherChanged?: boolean
    layoverChanged?: boolean
  },
): string {
  if (direction === 'stable') {
    return 'Your risk profile is stable — no significant changes detected.'
  }

  const parts: string[] = []

  const verb = direction === 'increased' ? 'increased' : 'decreased'
  const severity =
    drift >= ELEVATED_THRESHOLD
      ? 'significantly'
      : drift >= 8
        ? 'moderately'
        : 'slightly'

  parts.push(`Your risk ${verb} ${severity} by ${drift} points.`)

  if (ctx?.congestionChanged) {
    parts.push(
      direction === 'increased'
        ? 'Airspace congestion has risen in the departure region.'
        : 'Congestion levels have eased near your route.',
    )
  }

  if (ctx?.weatherChanged) {
    parts.push(
      direction === 'increased'
        ? 'Weather conditions have deteriorated along the route.'
        : 'Weather outlook has improved since last check.',
    )
  }

  if (ctx?.layoverChanged) {
    parts.push('Your layover configuration has changed, impacting connection risk.')
  }

  if (parts.length === 1) {
    parts.push('Monitor for updates closer to departure.')
  }

  return parts.join(' ')
}

// ─── Timeline generator ─────────────────────────────────────────────────────

import type { TimelineStep } from '@/types'

/**
 * Generate a confidence-building action timeline for the days
 * leading up to departure.
 *
 * @param baseScore  The current trip confidence score (0–100)
 * @param riskScore  The current risk score (0–100)
 */
export function generateConfidenceTimeline(
  baseScore: number,
  riskScore: number = 0,
): TimelineStep[] {
  const isHighRisk = riskScore >= 60
  const isLowConf = baseScore < 40

  const timeline: TimelineStep[] = [
    {
      day: '7 Days Before',
      icon: '📋',
      urgency: 'low',
      action: isHighRisk
        ? 'Review travel insurance coverage and ensure it covers delays and cancellations.'
        : 'Confirm booking details, passport validity, and visa requirements.',
    },
    {
      day: '3 Days Before',
      icon: '🔔',
      urgency: isLowConf ? 'high' : 'medium',
      action: isLowConf
        ? 'Risk is elevated — check for alternative flights and set up price alerts.'
        : 'Enable flight status notifications and check weather at destination.',
    },
    {
      day: '1 Day Before',
      icon: '🧳',
      urgency: isHighRisk ? 'high' : 'medium',
      action: isHighRisk
        ? 'Arrive at the airport extra early. Monitor gate changes and have backup plans ready.'
        : 'Complete online check-in, download boarding pass, and review terminal map.',
    },
    {
      day: 'Arrival',
      icon: '✈️',
      urgency: isHighRisk ? 'high' : 'low',
      action: isHighRisk
        ? 'Stay alert for last-minute gate changes. Keep airline app ready for rebooking.'
        : 'Enjoy your trip! Your confidence score is favorable — conditions look good.',
    },
  ]

  return timeline
}
