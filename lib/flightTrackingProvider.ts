/**
 * lib/flightTrackingProvider.ts
 *
 * Primary flight tracking data source — AeroDataBox (RapidAPI).
 *
 * Real data strategy (in order):
 *   1. Live GPS position (flight.live) — only available when aircraft is airborne
 *   2. Schedule-interpolated position (en-route / departed but no GPS yet)
 *   3. On-ground → placed at departure airport coords
 *   4. Landed → placed at arrival airport coords
 *   5. null → caller falls back to great-circle simulation
 *
 * Env var: RAPIDAPI_KEY
 */

import type { FlightTrackData, FlightTrackStatus } from '@/types'

// ─── Extended return type ────────────────────────────────────────────────────

export interface EnrichedFlightTrack extends FlightTrackData {
  originCode: string
  destCode: string
  originName: string
  destName: string
  airline: string
  scheduledDep: string | null
  scheduledArr: string | null
  actualDep: string | null
  originCoord: { lat: number; lng: number }
  destCoord: { lat: number; lng: number }
  aircraftType: string
  aircraftReg: string
  distanceKm: number | null
}

// ─── Cache ──────────────────────────────────────────────────────────────────

interface CacheEntry {
  data: EnrichedFlightTrack
  expiresAt: number
}

const CACHE_TTL_MS = 2 * 60 * 1000
const cache = new Map<string, CacheEntry>()

function getCached(key: string): EnrichedFlightTrack | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) { cache.delete(key); return null }
  return entry.data
}

function setCache(key: string, data: EnrichedFlightTrack): void {
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS })
}

// ─── Airport coordinate lookup ───────────────────────────────────────────────

export const AIRPORT_COORDS: Record<string, { lat: number; lng: number; name: string }> = {
  DXB: { lat: 25.2532, lng: 55.3657, name: 'Dubai Intl' },
  AUH: { lat: 24.4330, lng: 54.6511, name: 'Abu Dhabi Intl' },
  DOH: { lat: 25.2611, lng: 51.5650, name: 'Hamad Intl' },
  SHJ: { lat: 25.3285, lng: 55.5171, name: 'Sharjah Intl' },
  DEL: { lat: 28.5562, lng: 77.1000, name: 'Indira Gandhi Intl' },
  BOM: { lat: 19.0896, lng: 72.8656, name: 'Chhatrapati Shivaji Maharaj Intl' },
  BLR: { lat: 13.1986, lng: 77.7066, name: 'Kempegowda Intl' },
  MAA: { lat: 12.9941, lng: 80.1709, name: 'Chennai Intl' },
  CCU: { lat: 22.6520, lng: 88.4463, name: 'Netaji Subhas Chandra Bose Intl' },
  HYD: { lat: 17.2403, lng: 78.4294, name: 'Rajiv Gandhi Intl' },
  PNQ: { lat: 18.5822, lng: 73.9197, name: 'Pune Airport' },
  COK: { lat: 10.1520, lng: 76.4019, name: 'Cochin Intl' },
  AMD: { lat: 23.0772, lng: 72.6347, name: 'Sardar Vallabhbhai Patel Intl' },
  GOI: { lat: 15.3808, lng: 73.8314, name: 'Goa Intl' },
  LHR: { lat: 51.4700, lng: -0.4543, name: 'Heathrow' },
  LGW: { lat: 51.1481, lng: -0.1903, name: 'Gatwick' },
  MAN: { lat: 53.3537, lng: -2.2750, name: 'Manchester' },
  CDG: { lat: 49.0097, lng: 2.5479, name: 'Charles de Gaulle' },
  AMS: { lat: 52.3086, lng: 4.7639, name: 'Amsterdam Schiphol' },
  FRA: { lat: 50.0379, lng: 8.5622, name: 'Frankfurt' },
  ZRH: { lat: 47.4647, lng: 8.5492, name: 'Zurich' },
  MUC: { lat: 48.3537, lng: 11.7750, name: 'Munich' },
  VIE: { lat: 48.1103, lng: 16.5697, name: 'Vienna Intl' },
  FCO: { lat: 41.8003, lng: 12.2389, name: 'Rome Fiumicino' },
  BCN: { lat: 41.2971, lng: 2.0785, name: 'Barcelona El Prat' },
  MAD: { lat: 40.4983, lng: -3.5676, name: 'Madrid Barajas' },
  LIS: { lat: 38.7742, lng: -9.1342, name: 'Lisbon' },
  IST: { lat: 41.2751, lng: 28.7519, name: 'Istanbul Airport' },
  JFK: { lat: 40.6413, lng: -73.7781, name: 'John F. Kennedy Intl' },
  EWR: { lat: 40.6895, lng: -74.1745, name: 'Newark Liberty Intl' },
  LAX: { lat: 33.9425, lng: -118.4081, name: 'Los Angeles Intl' },
  ORD: { lat: 41.9742, lng: -87.9073, name: "O'Hare Intl" },
  DFW: { lat: 32.8998, lng: -97.0403, name: 'Dallas/Fort Worth Intl' },
  MIA: { lat: 25.7959, lng: -80.2870, name: 'Miami Intl' },
  SFO: { lat: 37.6213, lng: -122.3790, name: 'San Francisco Intl' },
  BOS: { lat: 42.3656, lng: -71.0096, name: 'Boston Logan' },
  ATL: { lat: 33.6407, lng: -84.4277, name: 'Hartsfield-Jackson Atlanta Intl' },
  SIN: { lat: 1.3644, lng: 103.9915, name: 'Singapore Changi' },
  KUL: { lat: 2.7456, lng: 101.7099, name: 'Kuala Lumpur Intl' },
  BKK: { lat: 13.6811, lng: 100.7475, name: 'Suvarnabhumi' },
  HKG: { lat: 22.3080, lng: 113.9185, name: 'Hong Kong Intl' },
  ICN: { lat: 37.4602, lng: 126.4407, name: 'Incheon Intl' },
  NRT: { lat: 35.7720, lng: 140.3929, name: 'Narita Intl' },
  HND: { lat: 35.5494, lng: 139.7798, name: 'Tokyo Haneda' },
  PEK: { lat: 40.0799, lng: 116.6031, name: 'Beijing Capital' },
  PVG: { lat: 31.1443, lng: 121.8083, name: 'Shanghai Pudong' },
  SYD: { lat: -33.9461, lng: 151.1772, name: 'Sydney Kingsford Smith' },
  MEL: { lat: -37.6690, lng: 144.8410, name: 'Melbourne' },
  JNB: { lat: -26.1392, lng: 28.2460, name: 'O.R. Tambo Intl' },
  NBO: { lat: -1.3192, lng: 36.9275, name: 'Jomo Kenyatta Intl' },
  CAI: { lat: 30.1219, lng: 31.4056, name: 'Cairo Intl' },
  GRU: { lat: -23.4356, lng: -46.4731, name: 'São Paulo Guarulhos' },
  MEX: { lat: 19.4363, lng: -99.0721, name: 'Mexico City Intl' },
  YYZ: { lat: 43.6777, lng: -79.6248, name: 'Toronto Pearson' },
  YVR: { lat: 49.1947, lng: -123.1792, name: 'Vancouver Intl' },
  MXP: { lat: 45.6306, lng: 8.7281, name: 'Milan Malpensa' },
  CPH: { lat: 55.6181, lng: 12.6561, name: 'Copenhagen Airport' },
  OSL: { lat: 60.1939, lng: 11.1004, name: 'Oslo Gardermoen' },
  ARN: { lat: 59.6519, lng: 17.9186, name: 'Stockholm Arlanda' },
  HEL: { lat: 60.3172, lng: 24.9633, name: 'Helsinki Vantaa' },
  DUB: { lat: 53.4213, lng: -6.2700, name: 'Dublin Airport' },
  BRU: { lat: 50.9014, lng: 4.4844, name: 'Brussels Airport' },
  WAW: { lat: 52.1657, lng: 20.9671, name: 'Warsaw Chopin' },
  PRG: { lat: 50.1008, lng: 14.2600, name: 'Václav Havel Prague' },
  BUD: { lat: 47.4298, lng: 19.2611, name: 'Budapest Ferenc Liszt' },
}

function getCoord(iata: string): { lat: number; lng: number } {
  return AIRPORT_COORDS[iata?.toUpperCase()] ?? { lat: 0, lng: 0 }
}

function getAirportName(iata: string): string {
  return AIRPORT_COORDS[iata?.toUpperCase()]?.name ?? iata ?? 'Unknown'
}

// ─── AeroDataBox response types ─────────────────────────────────────────────

interface AeroAirport {
  iata?: string
  name?: string
  municipalityName?: string
}

interface AeroLivePosition {
  latitude: number
  longitude: number
  altitude: number    // metres
  speed: number       // km/h
  heading: number
}

// Response shape for /flights/number/{id} (undated, no {date} segment)
interface AeroFlightEntry {
  status: string
  number?: string
  airline?: { name?: string; iata?: string }
  departure?: {
    airport?: AeroAirport
    scheduledTime?: { utc?: string; local?: string }
    revisedTime?: { utc?: string; local?: string }
    terminal?: string
  }
  arrival?: {
    airport?: AeroAirport
    scheduledTime?: { utc?: string; local?: string }
  }
  live?: AeroLivePosition | null
  aircraft?: { model?: string; reg?: string }
  greatCircleDistance?: { km?: number }
}

// ─── Status mapper ──────────────────────────────────────────────────────────

function mapStatus(rawStatus: string): FlightTrackStatus {
  const s = rawStatus.toLowerCase()
  if (s.includes('enroute') || s.includes('en route') || s.includes('airborne')) return 'en-route'
  if (s.includes('departed') || s.includes('taxiing')) return 'departed'
  if (s.includes('approach') || s.includes('descending')) return 'approaching'
  if (s.includes('landed') || s.includes('arrived')) return 'landed'
  if (s.includes('cancel') || s.includes('scheduled') || s.includes('on ground') || s.includes('boarding')) return 'on-ground'
  return 'unknown'
}

// ─── En-route position interpolation ────────────────────────────────────────
// When we know the flight is airborne but AeroDataBox has no live GPS,
// interpolate position from scheduled departure/arrival times.

function interpolatePosition(
  origin: { lat: number; lng: number },
  dest: { lat: number; lng: number },
  depTimeUtc: string,
  arrTimeUtc: string,
): { lat: number; lng: number; heading: number; progress: number } {
  const dep = new Date(depTimeUtc).getTime()
  const arr = new Date(arrTimeUtc).getTime()
  const now = Date.now()
  const rawProgress = arr > dep ? (now - dep) / (arr - dep) : 0.5
  const progress = Math.max(0.05, Math.min(0.95, rawProgress))

  const lat = origin.lat + (dest.lat - origin.lat) * progress
  const lng = origin.lng + (dest.lng - origin.lng) * progress
  const heading = ((Math.atan2(dest.lng - origin.lng, dest.lat - origin.lat) * 180 / Math.PI) + 360) % 360

  return { lat, lng, heading, progress }
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Fetch real flight data from AeroDataBox.
 * Returns EnrichedFlightTrack (real airline/route/position) or null.
 * Caller falls back to simulation when null is returned.
 */
export async function fetchFlightTrack(
  flightNumber: string,
  date?: string,
): Promise<EnrichedFlightTrack | null> {
  const apiKey = process.env.RAPIDAPI_KEY
  if (!apiKey) {
    console.warn('[flightTracking] RAPIDAPI_KEY is not set — skipping API call.')
    return null
  }

  const dateKey = date ?? new Date().toISOString().slice(0, 10)
  const cacheKey = `${flightNumber.toUpperCase()}_${dateKey}`

  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const encoded = encodeURIComponent(flightNumber.toUpperCase())
    // Use undated endpoint — same as lookup-flight which is known to work with this key.
    // The dated endpoint (/flights/number/{id}/{date}) requires a higher-tier subscription.
    const url = `https://aerodatabox.p.rapidapi.com/flights/number/${encoded}?withAircraftImage=false&withLocation=true&withFlightPlan=false`

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-key': apiKey,
        'x-rapidapi-host': 'aerodatabox.p.rapidapi.com',
      },
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) {
      console.warn(`[flightTracking] AeroDataBox ${res.status} for ${flightNumber}`)
      return null
    }

    const json = (await res.json()) as AeroFlightEntry[]

    if (!Array.isArray(json) || json.length === 0) {
      console.warn(`[flightTracking] No entries for ${flightNumber} on ${dateKey}`)
      return null
    }

    const flight = json[0]
    const status = mapStatus(flight.status)

    const originIata    = flight.departure?.airport?.iata?.toUpperCase() ?? ''
    const destIata      = flight.arrival?.airport?.iata?.toUpperCase() ?? ''
    const airlineName   = flight.airline?.name ?? ''
    const originCoord   = getCoord(originIata)
    const destCoord     = getCoord(destIata)
    // Undated endpoint field shape: scheduledTime.utc / revisedTime.utc
    const scheduledDep  = flight.departure?.scheduledTime?.utc ?? null
    const scheduledArr  = flight.arrival?.scheduledTime?.utc ?? null
    const actualDep     = flight.departure?.revisedTime?.utc ?? scheduledDep

    let latitude: number
    let longitude: number
    let altitude = 0
    let speed = 0
    let heading = 0
    let isSimulated = false

    // 1. Live GPS (aircraft airborne and AeroDataBox has position)
    if (flight.live && (flight.live.latitude !== 0 || flight.live.longitude !== 0)) {
      latitude    = flight.live.latitude
      longitude   = flight.live.longitude
      altitude    = Math.round(flight.live.altitude * 3.28084) // m → ft
      speed       = Math.round(flight.live.speed * 0.539957)   // km/h → knots
      heading     = flight.live.heading
      isSimulated = false
      console.info(`[flightTracking] ${flightNumber}: live GPS position`)
    }

    // 2. Airborne but no GPS yet — interpolate from scheduled times
    else if (
      (status === 'en-route' || status === 'departed' || status === 'approaching') &&
      scheduledDep && scheduledArr &&
      originCoord.lat !== 0 && destCoord.lat !== 0
    ) {
      const interp = interpolatePosition(originCoord, destCoord, scheduledDep, scheduledArr)
      latitude    = interp.lat
      longitude   = interp.lng
      heading     = interp.heading
      altitude    = status === 'approaching' ? 8000 : 35000
      speed       = status === 'approaching' ? 180 : 490
      isSimulated = false
      console.info(`[flightTracking] ${flightNumber}: schedule-interpolated (${(interp.progress * 100).toFixed(0)}% complete)`)
    }

    // 3. On-ground / cancelled / scheduled → departure airport
    else if (status === 'on-ground' || status === 'unknown') {
      if (originCoord.lat === 0 && destCoord.lat === 0) return null
      latitude    = originCoord.lat
      longitude   = originCoord.lng
      isSimulated = false
      console.info(`[flightTracking] ${flightNumber}: on ground at ${originIata} (${flight.status})`)
    }

    // 4. Landed → arrival airport
    else if (status === 'landed') {
      latitude    = destCoord.lat
      longitude   = destCoord.lng
      isSimulated = false
      console.info(`[flightTracking] ${flightNumber}: landed at ${destIata}`)
    }

    else {
      return null
    }

    const enriched: EnrichedFlightTrack = {
      latitude, longitude, altitude, speed, heading,
      status, updatedAt: Date.now(), isSimulated,
      positionType:
        flight.live && (flight.live.latitude !== 0 || flight.live.longitude !== 0) ? 'live-gps' :
        (status === 'on-ground' || status === 'landed') ? 'on-ground' :
        'schedule-interpolated',
      originCode: originIata,
      destCode:   destIata,
      originName: flight.departure?.airport?.name ?? getAirportName(originIata),
      destName:   flight.arrival?.airport?.name   ?? getAirportName(destIata),
      airline:    airlineName,
      scheduledDep, scheduledArr, actualDep,
      originCoord, destCoord,
      aircraftType: flight.aircraft?.model ?? '',
      aircraftReg:  flight.aircraft?.reg   ?? '',
      distanceKm:   flight.greatCircleDistance?.km ?? null,
    }

    setCache(cacheKey, enriched)
    return enriched

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.warn(`[flightTracking] AeroDataBox fetch failed: ${msg}`)
    return null
  }
}
