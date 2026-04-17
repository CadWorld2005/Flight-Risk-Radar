/**
 * lib/simulationEngine.ts
 *
 * Deterministic great-circle flight simulation.
 * When the real AeroDataBox API returns null, we produce a realistic
 * position along a geodesic arc between origin and destination.
 *
 * Pure computation — no network calls.
 */

import type { Coordinate, FlightTrackData, FlightTrackStatus } from '@/types'

// ─── Constants ──────────────────────────────────────────────────────────────

const EARTH_RADIUS_KM = 6371
const CRUISE_ALTITUDE_FT = 35_000
const CRUISE_SPEED_KTS = 480

/** Degrees → radians */
const toRad = (d: number): number => (d * Math.PI) / 180
/** Radians → degrees */
const toDeg = (r: number): number => (r * 180) / Math.PI

// ─── Great-circle interpolation ─────────────────────────────────────────────

/**
 * Interpolate a position along the great-circle path from A to B.
 *
 * @param origin       Origin coordinate
 * @param destination  Destination coordinate
 * @param fraction     0 = origin, 1 = destination
 */
function interpolateGreatCircle(
  origin: Coordinate,
  destination: Coordinate,
  fraction: number,
): Coordinate {
  const f = Math.max(0, Math.min(1, fraction))

  const lat1 = toRad(origin.lat)
  const lng1 = toRad(origin.lng)
  const lat2 = toRad(destination.lat)
  const lng2 = toRad(destination.lng)

  const d = 2 * Math.asin(
    Math.sqrt(
      Math.sin((lat2 - lat1) / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2,
    ),
  )

  // Avoid division by zero for very short routes
  if (d < 1e-10) {
    return { lat: origin.lat, lng: origin.lng }
  }

  const a = Math.sin((1 - f) * d) / Math.sin(d)
  const b = Math.sin(f * d) / Math.sin(d)

  const x = a * Math.cos(lat1) * Math.cos(lng1) + b * Math.cos(lat2) * Math.cos(lng2)
  const y = a * Math.cos(lat1) * Math.sin(lng1) + b * Math.cos(lat2) * Math.sin(lng2)
  const z = a * Math.sin(lat1) + b * Math.sin(lat2)

  return {
    lat: toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))),
    lng: toDeg(Math.atan2(y, x)),
  }
}

/**
 * Calculate the initial bearing from A to B (forward azimuth).
 */
function calculateBearing(
  origin: Coordinate,
  destination: Coordinate,
): number {
  const lat1 = toRad(origin.lat)
  const lat2 = toRad(destination.lat)
  const dLng = toRad(destination.lng - origin.lng)

  const y = Math.sin(dLng) * Math.cos(lat2)
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)

  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

/**
 * Calculate great-circle distance in km.
 */
function haversineDistance(a: Coordinate, b: Coordinate): number {
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

// ─── Altitude profile ───────────────────────────────────────────────────────

/**
 * Realistic altitude curve:
 * - 0–10 % progress → climb from 0 to cruise
 * - 10–85 %         → cruise
 * - 85–100 %        → descent to 0
 */
function altitudeAtProgress(progress: number): number {
  if (progress < 0.10) {
    return Math.round((progress / 0.10) * CRUISE_ALTITUDE_FT)
  }
  if (progress > 0.85) {
    return Math.round(((1 - progress) / 0.15) * CRUISE_ALTITUDE_FT)
  }
  return CRUISE_ALTITUDE_FT
}

/**
 * Realistic speed curve (in knots):
 * - climb / descent → slightly slower
 * - cruise → full speed
 */
function speedAtProgress(progress: number): number {
  if (progress < 0.10) return Math.round(250 + (progress / 0.10) * (CRUISE_SPEED_KTS - 250))
  if (progress > 0.85) return Math.round(250 + ((1 - progress) / 0.15) * (CRUISE_SPEED_KTS - 250))
  return CRUISE_SPEED_KTS
}

// ─── Status from progress ───────────────────────────────────────────────────

function statusFromProgress(progress: number): FlightTrackStatus {
  if (progress <= 0) return 'on-ground'
  if (progress < 0.05) return 'departed'
  if (progress < 0.90) return 'en-route'
  if (progress < 1) return 'approaching'
  return 'landed'
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Simulate a flight position along a great-circle route.
 *
 * @param origin       Starting coordinate (airport lat/lng)
 * @param destination  Ending coordinate   (airport lat/lng)
 * @param progress     Journey fraction 0–1 (0 = just departed, 1 = landed)
 */
export function simulateFlightTrack(
  origin: Coordinate,
  destination: Coordinate,
  progress: number,
): FlightTrackData {
  const p = Math.max(0, Math.min(1, progress))
  const pos = interpolateGreatCircle(origin, destination, p)
  const heading = calculateBearing(pos, destination)

  return {
    latitude: pos.lat,
    longitude: pos.lng,
    altitude: altitudeAtProgress(p),
    speed: speedAtProgress(p),
    heading: Math.round(heading),
    status: statusFromProgress(p),
    updatedAt: Date.now(),
    isSimulated: true,
    positionType: 'simulated' as const,
  }
}

/**
 * Auto-advance progress based on elapsed time since departure.
 *
 * @param departureTimeMs  Epoch timestamp of scheduled departure
 * @param distanceKm       Great-circle distance between airports
 * @returns progress 0–1
 */
export function autoProgress(
  departureTimeMs: number,
  distanceKm: number,
): number {
  const now = Date.now()
  if (now < departureTimeMs) return 0

  // Average ground speed ≈ 850 km/h for jets
  const estimatedFlightMs = (distanceKm / 850) * 3600 * 1000
  if (estimatedFlightMs <= 0) return 1

  const elapsed = now - departureTimeMs
  return Math.min(1, elapsed / estimatedFlightMs)
}

/**
 * Convenience: calculate haversine distance between two coordinates.
 */
export { haversineDistance }
