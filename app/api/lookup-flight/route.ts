/**
 * GET /api/lookup-flight?number=EK203
 *
 * Resolves a flight number → origin IATA, destination IATA, airline, status
 * using AeroDataBox /flights/number/{number} (today's flight).
 */

import { NextRequest, NextResponse } from 'next/server'

const HOST = 'aerodatabox.p.rapidapi.com'

export async function GET(req: NextRequest) {
  const num = req.nextUrl.searchParams.get('number')?.trim().toUpperCase().replace(/\s+/g, '')
  if (!num) return NextResponse.json({ success: false, error: 'Missing ?number=' }, { status: 400 })

  const apiKey = process.env.RAPIDAPI_KEY
  if (!apiKey) return NextResponse.json({ success: false, error: 'RAPIDAPI_KEY not configured' }, { status: 503 })

  try {
    const url = `https://${HOST}/flights/number/${encodeURIComponent(num)}?withAircraftImage=false&withLocation=false&withFlightPlan=false`
    const res = await fetch(url, {
      headers: { 'x-rapidapi-host': HOST, 'x-rapidapi-key': apiKey },
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) {
      return NextResponse.json({ success: false, error: `AeroDataBox returned ${res.status}` }, { status: 502 })
    }

    const raw = await res.json() as Array<{
      departure: {
        airport: { iata: string; icao: string; name: string; municipalityName?: string; countryCode?: string }
        scheduledTime: { utc: string; local: string }
        revisedTime?: { utc: string; local: string }
        terminal?: string
        gate?: string
      }
      arrival: {
        airport: { iata: string; icao: string; name: string; municipalityName?: string; countryCode?: string }
        scheduledTime: { utc: string; local: string }
      }
      number: string
      status?: string
      aircraft?: { model?: string }
      airline?: { name?: string; iata?: string }
      greatCircleDistance?: { km: number }
    }>

    if (!Array.isArray(raw) || raw.length === 0) {
      return NextResponse.json({ success: false, error: 'Flight not found' }, { status: 404 })
    }

    // Pick the most recent / first entry (they're the same flight on different dates)
    const f = raw[0]
    return NextResponse.json({
      success: true,
      data: {
        flightNumber:   f.number,
        airline:        f.airline?.name  ?? '',
        airlineIata:    f.airline?.iata  ?? num.slice(0, 2),
        status:         f.status         ?? 'Scheduled',
        aircraft:       f.aircraft?.model ?? '',
        origin: {
          iata:    f.departure.airport.iata,
          icao:    f.departure.airport.icao,
          name:    f.departure.airport.name,
          city:    f.departure.airport.municipalityName ?? f.departure.airport.name,
          country: f.departure.airport.countryCode ?? '',
        },
        destination: {
          iata:    f.arrival.airport.iata,
          icao:    f.arrival.airport.icao,
          name:    f.arrival.airport.name,
          city:    f.arrival.airport.municipalityName ?? f.arrival.airport.name,
          country: f.arrival.airport.countryCode ?? '',
        },
        scheduledDeparture: f.departure.scheduledTime.local,
        scheduledArrival:   f.arrival.scheduledTime.local,
        revisedDeparture:   f.departure.revisedTime?.local ?? null,
        terminal:           f.departure.terminal ?? null,
        gate:               f.departure.gate ?? null,
        distanceKm:         f.greatCircleDistance?.km ?? null,
      },
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}
