/**
 * app/api/tbo-hotels/route.ts
 *
 * POST /api/tbo-hotels
 * Calls TBO Hotel API (live) with curated fallback.
 * Body: { iata, checkIn, checkOut, adults, rooms?, nationality?, currency? }
 */

import { NextRequest, NextResponse } from 'next/server'
import { searchHotels } from '@/lib/tboHotel'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as {
      iata?: string
      checkIn?: string
      checkOut?: string
      adults?: number
      rooms?: number
      nationality?: string
      currency?: string
    }

    const { iata, checkIn, checkOut } = body

    if (!iata || typeof iata !== 'string') {
      return NextResponse.json({ success: false, error: 'iata is required' }, { status: 400 })
    }

    // Default: check-in tomorrow, check-out day after
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dayAfter = new Date()
    dayAfter.setDate(dayAfter.getDate() + 2)

    const fmt = (d: Date) => d.toISOString().slice(0, 10)

    const results = await searchHotels({
      cityCode: iata.toUpperCase(),
      checkIn:  checkIn  ?? fmt(tomorrow),
      checkOut: checkOut ?? fmt(dayAfter),
      adults:   body.adults   ?? 1,
      rooms:    body.rooms    ?? 1,
      nationality: body.nationality ?? 'IN',
      currency:    body.currency    ?? 'INR',
      maxResults: 6,
    })

    if (!results) {
      return NextResponse.json({ success: false, error: 'No hotel data available' }, { status: 502 })
    }

    return NextResponse.json({
      success: true,
      data: results,
      isFallback: (results as typeof results & { isFallback?: boolean }).isFallback ?? false,
    })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Internal error'
    console.error('[tbo-hotels]', msg)
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}
