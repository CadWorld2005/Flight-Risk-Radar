/**
 * app/api/tbo-calendar/route.ts
 *
 * GET /api/tbo-calendar?origin=DEL&destination=DXB&year=2026&month=3
 *
 * Returns the cheapest available fare for each day in the given month
 * on the requested route. Useful for "Price Calendar" / flexible date UI.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCalendarFares, isValidIATA } from '@/lib/tboAir'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const timestamp = new Date().toISOString()
  const { searchParams } = new URL(request.url)

  const origin = (searchParams.get('origin') ?? '').toUpperCase()
  const destination = (searchParams.get('destination') ?? '').toUpperCase()
  const yearStr = searchParams.get('year')
  const monthStr = searchParams.get('month')

  if (!isValidIATA(origin)) {
    return NextResponse.json({ success: false, error: 'Invalid origin IATA code' }, { status: 400 })
  }
  if (!isValidIATA(destination)) {
    return NextResponse.json({ success: false, error: 'Invalid destination IATA code' }, { status: 400 })
  }

  const year = yearStr ? parseInt(yearStr, 10) : new Date().getFullYear()
  const month = monthStr ? parseInt(monthStr, 10) : new Date().getMonth() + 1

  if (isNaN(year) || year < 2024 || year > 2030) {
    return NextResponse.json({ success: false, error: 'Invalid year' }, { status: 400 })
  }
  if (isNaN(month) || month < 1 || month > 12) {
    return NextResponse.json({ success: false, error: 'month must be 1–12' }, { status: 400 })
  }

  try {
    const fares = await getCalendarFares(origin, destination, year, month)

    const available = fares.filter((f) => f.available)
    const cheapest = available.length > 0
      ? available.reduce((min, f) => f.price < min.price ? f : min)
      : null

    return NextResponse.json({
      success: true,
      data: {
        origin,
        destination,
        year,
        month,
        fares,
        cheapestDate: cheapest?.date ?? null,
        cheapestPrice: cheapest?.price ?? null,
        currency: cheapest?.currency ?? 'INR',
      },
      timestamp,
    })
  } catch (error) {
    console.error('[TBO Calendar] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch calendar fares',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp,
      },
      { status: 500 },
    )
  }
}
