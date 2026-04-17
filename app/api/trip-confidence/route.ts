/**
 * app/api/trip-confidence/route.ts
 *
 * POST /api/trip-confidence
 *
 * Computes the Trip Confidence Score by orchestrating the
 * confidence engine with user-provided risk sub-factors.
 */

import { NextRequest, NextResponse } from 'next/server'
import { calculateTripConfidence } from '@/lib/confidenceEngine'
import type { TripConfidenceInput, TripConfidenceResult } from '@/types'

// ─── Request types ──────────────────────────────────────

interface ConfidenceRequest {
  flightRiskScore: number
  congestionScore: number
  layoverMinutes: number
  refundability: 'full' | 'partial' | 'none'
  destinationSafetyScore: number
}

// ─── Validation ─────────────────────────────────────────

function validate(body: unknown): { valid: true; data: ConfidenceRequest } | { valid: false; error: string } {
  if (typeof body !== 'object' || body === null) {
    return { valid: false, error: 'Request body must be a JSON object.' }
  }

  const obj = body as Record<string, unknown>

  if (typeof obj.flightRiskScore !== 'number' || obj.flightRiskScore < 0 || obj.flightRiskScore > 100) {
    return { valid: false, error: 'flightRiskScore must be a number between 0 and 100.' }
  }

  if (typeof obj.congestionScore !== 'number' || obj.congestionScore < 0 || obj.congestionScore > 15) {
    return { valid: false, error: 'congestionScore must be a number between 0 and 15.' }
  }

  if (typeof obj.layoverMinutes !== 'number' || obj.layoverMinutes < 0) {
    return { valid: false, error: 'layoverMinutes must be a non-negative number.' }
  }

  if (!['full', 'partial', 'none'].includes(obj.refundability as string)) {
    return { valid: false, error: "refundability must be 'full', 'partial', or 'none'." }
  }

  if (typeof obj.destinationSafetyScore !== 'number' || obj.destinationSafetyScore < 0 || obj.destinationSafetyScore > 100) {
    return { valid: false, error: 'destinationSafetyScore must be a number between 0 and 100.' }
  }

  return { valid: true, data: obj as unknown as ConfidenceRequest }
}

// ─── Route handler ──────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await request.json()
    const result = validate(body)

    if (!result.valid) {
      return NextResponse.json(
        { success: false, error: result.error, timestamp: new Date().toISOString() },
        { status: 400 },
      )
    }

    const input: TripConfidenceInput = {
      flightRiskScore: result.data.flightRiskScore,
      congestionScore: result.data.congestionScore,
      layoverMinutes: result.data.layoverMinutes,
      refundability: result.data.refundability,
      destinationSafetyScore: result.data.destinationSafetyScore,
    }

    const confidence: TripConfidenceResult = calculateTripConfidence(input)

    return NextResponse.json({
      success: true,
      data: confidence,
      timestamp: new Date().toISOString(),
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error'
    console.error(`[trip-confidence] Unhandled error: ${message}`)

    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred.', timestamp: new Date().toISOString() },
      { status: 500 },
    )
  }
}
