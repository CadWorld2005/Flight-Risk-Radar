/**
 * app/api/intelligence/route.ts
 *
 * POST /api/intelligence
 *
 * Unified intelligence endpoint that runs all engines in one call:
 * - Trip Confidence
 * - Risk Drift
 * - Confidence Timeline
 * - Disruption Recovery
 * - Arrival Readiness
 * - Explainable factors
 *
 * The client sends a single payload and gets back a complete
 * intelligence report — ideal for the dashboard and flight-intelligence views.
 */

import { NextRequest, NextResponse } from 'next/server'
import { calculateTripConfidence } from '@/lib/confidenceEngine'
import { calculateRiskDrift, generateConfidenceTimeline } from '@/lib/driftEngine'
import { evaluateRecovery } from '@/lib/recoveryEngine'
import { calculateArrivalReadiness } from '@/lib/arrivalEngine'
import type {
  TripConfidenceResult,
  RiskDriftResult,
  TimelineStep,
  RecoveryResult,
  ArrivalReadinessResult,
  ExplainableFactor,
} from '@/types'

// ─── Request shape ──────────────────────────────────────────────────────────

interface IntelligenceRequest {
  flightRiskScore: number
  congestionScore: number
  layoverMinutes: number
  refundability: 'full' | 'partial' | 'none'
  destinationSafetyScore: number
  transportReliability?: number
  arrivalHour?: number
  previousRiskScore?: number
  congestionChanged?: boolean
  weatherChanged?: boolean
}

// ─── Response shape ─────────────────────────────────────────────────────────

interface IntelligenceResponse {
  confidence: TripConfidenceResult
  drift: RiskDriftResult
  timeline: TimelineStep[]
  recovery: RecoveryResult
  arrival: ArrivalReadinessResult
  explainableFactors: ExplainableFactor[]
}

// ─── Explainable factor builder ─────────────────────────────────────────────

function buildExplainableFactors(
  conf: TripConfidenceResult,
  riskScore: number,
  congestion: number,
  layover: number,
  safety: number,
  refundability: string,
): ExplainableFactor[] {
  const factors: ExplainableFactor[] = []

  factors.push({
    label: 'Flight Risk',
    weight: 0.35,
    contribution: conf.breakdown.flightRiskImpact,
    direction: riskScore >= 50 ? 'negative' : riskScore >= 30 ? 'neutral' : 'positive',
    icon: '✈️',
    description: riskScore >= 50
      ? 'Elevated delay probability and disruption risk on this route.'
      : 'Historical performance and conditions are favorable for this flight.',
  })

  factors.push({
    label: 'Airspace Congestion',
    weight: 0.15,
    contribution: conf.breakdown.congestionImpact,
    direction: congestion >= 8 ? 'negative' : congestion >= 4 ? 'neutral' : 'positive',
    icon: '📡',
    description: congestion >= 8
      ? 'High traffic density increases the probability of ground and departure delays.'
      : 'Airspace congestion is within normal parameters.',
  })

  factors.push({
    label: 'Layover Window',
    weight: 0.15,
    contribution: conf.breakdown.layoverImpact,
    direction: layover > 0 && layover < 90 ? 'negative' : 'positive',
    icon: '⏱️',
    description: layover === 0
      ? 'Direct flight — no connection risk.'
      : layover < 90
        ? 'Tight connection window. Any upstream delay may cause a missed connection.'
        : 'Adequate layover time to handle minor delays.',
  })

  factors.push({
    label: 'Refund Protection',
    weight: 0.10,
    contribution: conf.breakdown.refundabilityBonus,
    direction: refundability === 'none' ? 'negative' : 'positive',
    icon: '💳',
    description: refundability === 'full'
      ? 'Fully refundable — financial risk is minimised.'
      : refundability === 'partial'
        ? 'Partial refund available. Some financial exposure remains.'
        : 'Non-refundable ticket — full financial exposure if disrupted.',
  })

  factors.push({
    label: 'Destination Safety',
    weight: 0.25,
    contribution: conf.breakdown.destinationImpact,
    direction: safety >= 70 ? 'positive' : safety >= 45 ? 'neutral' : 'negative',
    icon: '🗺️',
    description: safety >= 70
      ? 'Destination rated safe with reliable infrastructure.'
      : safety >= 45
        ? 'Moderate safety rating — exercise normal precautions.'
        : 'Below-average safety — check travel advisories before departure.',
  })

  return factors
}

// ─── Route handler ──────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as IntelligenceRequest

    // Validate required fields
    if (typeof body.flightRiskScore !== 'number' || typeof body.congestionScore !== 'number') {
      return NextResponse.json(
        { success: false, error: 'flightRiskScore and congestionScore are required numbers.' },
        { status: 400 },
      )
    }

    const {
      flightRiskScore,
      congestionScore,
      layoverMinutes = 0,
      refundability = 'partial',
      destinationSafetyScore = 60,
      transportReliability = 65,
      arrivalHour = 12,
      previousRiskScore,
      congestionChanged,
      weatherChanged,
    } = body

    // 1. Trip Confidence
    const confidence = calculateTripConfidence({
      flightRiskScore,
      congestionScore,
      layoverMinutes,
      refundability,
      destinationSafetyScore,
    })

    // 2. Risk Drift
    const drift = calculateRiskDrift(
      previousRiskScore ?? flightRiskScore,
      flightRiskScore,
      { congestionChanged, weatherChanged },
    )

    // 3. Timeline
    const timeline = generateConfidenceTimeline(confidence.confidenceScore, flightRiskScore)

    // 4. Recovery
    const recovery = evaluateRecovery({
      riskScore: flightRiskScore,
      congestionLevel: congestionScore,
      layoverMinutes,
    })

    // 5. Arrival Readiness
    const arrival = calculateArrivalReadiness({
      airportCongestion: congestionScore,
      destinationSafety: destinationSafetyScore,
      arrivalHour,
      transportReliability,
    })

    // 6. Explainable factors
    const explainableFactors = buildExplainableFactors(
      confidence,
      flightRiskScore,
      congestionScore,
      layoverMinutes,
      destinationSafetyScore,
      refundability,
    )

    const data: IntelligenceResponse = {
      confidence,
      drift,
      timeline,
      recovery,
      arrival,
      explainableFactors,
    }

    return NextResponse.json({
      success: true,
      data,
      timestamp: new Date().toISOString(),
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal error'
    console.error(`[intelligence] ${message}`)
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred.', timestamp: new Date().toISOString() },
      { status: 500 },
    )
  }
}
