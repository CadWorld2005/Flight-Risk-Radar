/**
 * app/api/tbo-farequote/route.ts
 *
 * POST /api/tbo-farequote
 *
 * Confirms the fare for a specific flight result from TBO Search.
 * Returns confirmed price, price-change flag, refundability, and mini fare rules.
 *
 * Call after /api/tbo-search when user selects a flight to book or get a firm quote.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getFareQuote } from '@/lib/tboAir'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const timestamp = new Date().toISOString()

  try {
    const body = await request.json()
    const { traceId, resultIndex } = body

    if (typeof traceId !== 'string' || !traceId) {
      return NextResponse.json({ success: false, error: 'traceId is required' }, { status: 400 })
    }
    if (typeof resultIndex !== 'string' || !resultIndex) {
      return NextResponse.json({ success: false, error: 'resultIndex is required' }, { status: 400 })
    }

    const quote = await getFareQuote(traceId, resultIndex)

    return NextResponse.json({
      success: true,
      data: quote,
      timestamp,
    })
  } catch (error) {
    console.error('[TBO FareQuote] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get fare quote',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp,
      },
      { status: 500 },
    )
  }
}
