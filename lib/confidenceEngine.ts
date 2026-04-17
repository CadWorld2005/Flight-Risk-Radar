/**
 * lib/confidenceEngine.ts
 *
 * Trip Confidence Score engine — the inverse of risk.
 * Combines flight risk, airspace congestion, layover tightness,
 * refund protection, and destination safety into a single 0–100
 * confidence metric that answers: "How confident should I feel
 * about this trip?"
 *
 * Pure computation — no network calls, no database access.
 */

import type {
  TripConfidenceInput,
  TripConfidenceResult,
  ConfidenceBreakdown,
  ConfidenceLevel,
} from '@/types'

// ─── Weights ────────────────────────────────────────────────────────────────

const WEIGHTS = {
  flightRisk: 0.35,
  congestion: 0.15,
  layover: 0.15,
  refundability: 0.10,
  destination: 0.25,
} as const

// ─── Thresholds ─────────────────────────────────────────────────────────────

function getConfidenceLevel(score: number): ConfidenceLevel {
  if (score >= 70) return 'High'
  if (score >= 40) return 'Moderate'
  return 'Low'
}

// ─── Sub-calculators ────────────────────────────────────────────────────────

/**
 * Invert a 0–100 risk score into a 0–100 confidence contribution.
 * A risk score of 0 = full confidence (100). Risk of 100 = zero confidence.
 */
function invertRisk(riskScore: number): number {
  return Math.max(0, Math.min(100, 100 - riskScore))
}

/**
 * Convert layover minutes into a confidence impact.
 *
 * | Layover       | Confidence |
 * |---------------|------------|
 * | Direct (0)    | 100        |
 * | > 120 min     | 90         |
 * | 90–120 min    | 70         |
 * | 60–89 min     | 40         |
 * | < 60 min      | 10         |
 */
function layoverConfidence(minutes: number): number {
  if (minutes <= 0) return 100
  if (minutes > 120) return 90
  if (minutes >= 90) return 70
  if (minutes >= 60) return 40
  return 10
}

/**
 * Convert refundability level to confidence contribution.
 * Full refund = 100, partial = 60, none = 20.
 */
function refundabilityConfidence(level: 'full' | 'partial' | 'none'): number {
  switch (level) {
    case 'full':
      return 100
    case 'partial':
      return 60
    case 'none':
      return 20
  }
}

/**
 * Convert congestion score (0–15 additive) into confidence deduction.
 * We map 0–15 range → 100–0 confidence scale.
 */
function congestionConfidence(congestionScore: number): number {
  const clamped = Math.max(0, Math.min(15, congestionScore))
  return Math.round(100 - (clamped / 15) * 100)
}

// ─── Main calculation ───────────────────────────────────────────────────────

/**
 * Compute the overall Trip Confidence Score.
 *
 * @param input - All sub-factors needed for the confidence calculation.
 * @returns       Composite confidence result with breakdown.
 */
export function calculateTripConfidence(
  input: TripConfidenceInput,
): TripConfidenceResult {
  const flightConf = invertRisk(input.flightRiskScore)
  const congestionConf = congestionConfidence(input.congestionScore)
  const layoverConf = layoverConfidence(input.layoverMinutes)
  const refundConf = refundabilityConfidence(input.refundability)
  const destinationConf = input.destinationSafetyScore // already 0–100

  // Weighted sum
  const raw =
    flightConf * WEIGHTS.flightRisk +
    congestionConf * WEIGHTS.congestion +
    layoverConf * WEIGHTS.layover +
    refundConf * WEIGHTS.refundability +
    destinationConf * WEIGHTS.destination

  const confidenceScore = Math.max(0, Math.min(100, Math.round(raw)))
  const level = getConfidenceLevel(confidenceScore)

  const breakdown: ConfidenceBreakdown = {
    flightRiskImpact: Math.round(flightConf * WEIGHTS.flightRisk),
    congestionImpact: Math.round(congestionConf * WEIGHTS.congestion),
    layoverImpact: Math.round(layoverConf * WEIGHTS.layover),
    refundabilityBonus: Math.round(refundConf * WEIGHTS.refundability),
    destinationImpact: Math.round(destinationConf * WEIGHTS.destination),
  }

  return {
    confidenceScore,
    level,
    breakdown,
    summary: buildSummary(confidenceScore, level, input),
  }
}

// ─── Summary builder ────────────────────────────────────────────────────────

function buildSummary(
  score: number,
  level: ConfidenceLevel,
  input: TripConfidenceInput,
): string {
  const parts: string[] = []

  if (level === 'High') {
    parts.push('Your trip looks great — conditions are favorable across all factors.')
  } else if (level === 'Moderate') {
    parts.push('Your trip has some risk factors to be aware of, but is generally manageable.')
  } else {
    parts.push('This trip has significant risk factors. Consider reviewing your options.')
  }

  if (input.flightRiskScore >= 60) {
    parts.push('Flight risk is elevated — monitor for disruptions.')
  }

  if (input.layoverMinutes > 0 && input.layoverMinutes < 90) {
    parts.push('Your layover is tight — consider a longer connection if possible.')
  }

  if (input.refundability === 'none') {
    parts.push('Non-refundable ticket increases financial exposure.')
  }

  if (input.destinationSafetyScore < 50) {
    parts.push('Destination safety score is below average — check travel advisories.')
  }

  return parts.join(' ')
}

// ─── What-If helpers (client-side simulation) ───────────────────────────────

export interface QuickSimInput {
  baseFlightRisk: number
  baseCongestion: number
  destinationSafety: number
  layoverMinutes: number
  departureHour: number
  isRefundable: boolean
}

/**
 * Lightweight client-side simulation for the What-If Simulator.
 * Adjusts risk and confidence based on user-tweaked parameters.
 */
export function simulateWhatIf(input: QuickSimInput): {
  riskScore: number
  confidenceScore: number
  riskLevel: 'Low' | 'Medium' | 'High'
  confidenceLevel: ConfidenceLevel
} {
  // Adjust risk based on departure hour (red-eye penalty)
  const isRedEye = input.departureHour >= 22 || input.departureHour < 6
  const redEyeAdder = isRedEye ? 8 : 0

  // Layover risk modifier
  let layoverAdder = 0
  if (input.layoverMinutes > 0 && input.layoverMinutes < 60) layoverAdder = 12
  else if (input.layoverMinutes >= 60 && input.layoverMinutes < 90) layoverAdder = 6
  else if (input.layoverMinutes >= 90 && input.layoverMinutes <= 120) layoverAdder = 3

  // Refundability doesn't change risk, but confidence
  const refundLevel = input.isRefundable ? 'full' : 'none'

  const simulatedRisk = Math.min(100, Math.max(0,
    input.baseFlightRisk + redEyeAdder + layoverAdder,
  ))
  const riskLevel = simulatedRisk >= 70 ? 'High' : simulatedRisk >= 30 ? 'Medium' : 'Low'

  const confidence = calculateTripConfidence({
    flightRiskScore: simulatedRisk,
    congestionScore: input.baseCongestion,
    layoverMinutes: input.layoverMinutes,
    refundability: refundLevel,
    destinationSafetyScore: input.destinationSafety,
  })

  return {
    riskScore: simulatedRisk,
    confidenceScore: confidence.confidenceScore,
    riskLevel,
    confidenceLevel: confidence.level,
  }
}
