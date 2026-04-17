/**
 * lib/gpsJam.ts
 *
 * GPS / GNSS interference scoring from gpsjam.org.
 * Data source: https://gpsjam.org — aggregates ADS-B reports of GPS anomalies.
 * No API key required — public data.
 *
 * Checks whether an airport's region has elevated GPS interference,
 * which can affect navigation accuracy and cause ATC delays.
 *
 * Score mapping:
 *   interference < 5%   → none    (score: 0)
 *   5% – 20%            → low     (score: 15)
 *   20% – 50%           → medium  (score: 40)
 *   50%+                → high    (score: 75)
 */

const GPSJAM_API = 'https://gpsjam.org/api/v1/hexmap'
const TIMEOUT_MS = 8_000
const SEARCH_RADIUS_DEG = 2.5 // ~275 km radius for airport region check

// ─── Types ────────────────────────────────────────────────────────────────────

export type GPSInterferenceLevel = 'none' | 'low' | 'medium' | 'high'

export interface GPSJamResult {
  iata: string
  level: GPSInterferenceLevel
  score: number
  /** Percentage of ADS-B reports showing GPS anomalies (0–100) */
  interferencePercent: number
  region: string
  dataAvailable: boolean
}

// ─── Airport coordinates ──────────────────────────────────────────────────────
// lat/lng for major world airports used for region matching.
// Compact format: { IATA: [lat, lon] }

const AIRPORT_COORDS: Record<string, [number, number]> = {
  // India
  DEL: [28.5562, 77.1000], BOM: [19.0896, 72.8656], BLR: [13.1979, 77.7063],
  MAA: [12.9900, 80.1693], CCU: [22.6547, 88.4467], HYD: [17.2313, 78.4298],
  PNQ: [18.5821, 73.9197], GOI: [15.3808, 73.8314], COK: [10.1520, 76.3919],
  AMD: [23.0725, 72.6347], JAI: [26.8242, 75.8122],
  // Middle East
  DXB: [25.2528, 55.3644], AUH: [24.4330, 54.6511], DOH: [25.2609, 51.6138],
  BAH: [26.2708, 50.6336], MCT: [23.5933, 58.2844], KWI: [29.2266, 47.9689],
  RUH: [24.9576, 46.6988], JED: [21.6796, 39.1565], AMM: [31.7226, 35.9932],
  TLV: [32.0055, 34.8854], BEY: [33.8208, 35.4883], BGW: [33.2625, 44.2346],
  CAI: [30.1219, 31.4056],
  // Europe
  LHR: [51.4775, -0.4614], LGW: [51.1537, -0.1821], MAN: [53.3537, -2.2750],
  CDG: [49.0097, 2.5479], AMS: [52.3086, 4.7639], FRA: [50.0379, 8.5622],
  MUC: [48.3537, 11.7750], BCN: [41.2971, 2.0785], MAD: [40.4719, -3.5626],
  FCO: [41.8003, 12.2389], ZRH: [47.4647, 8.5492], VIE: [48.1102, 16.5697],
  BRU: [50.9014, 4.4844], CPH: [55.6180, 12.6560], ARN: [59.6519, 17.9186],
  HEL: [60.3172, 24.9633], OSL: [60.1939, 11.1004], WAW: [52.1657, 20.9671],
  PRG: [50.1008, 14.2600], BUD: [47.4369, 19.2556], ATH: [37.9364, 23.9445],
  IST: [41.2753, 28.7519], SVO: [55.9736, 37.4125], LED: [59.8003, 30.2625],
  LIS: [38.7742, -9.1342], DUB: [53.4213, -6.2700], EDI: [55.9500, -3.3725],
  // North America
  JFK: [40.6413, -73.7781], LAX: [33.9425, -118.4081], ORD: [41.9742, -87.9073],
  ATL: [33.6367, -84.4281], DFW: [32.8998, -97.0403], DEN: [39.8561, -104.6737],
  SFO: [37.6213, -122.3790], MIA: [25.7959, -80.2870], SEA: [47.4502, -122.3088],
  BOS: [42.3656, -71.0096], LAS: [36.0840, -115.1537], PHX: [33.4373, -112.0078],
  IAH: [29.9902, -95.3368], EWR: [40.6895, -74.1745], MSP: [44.8848, -93.2223],
  DTW: [42.2124, -83.3534], PHL: [39.8744, -75.2424], CLT: [35.2140, -80.9431],
  MCO: [28.4294, -81.3089], SLC: [40.7884, -111.9778], MDW: [41.7868, -87.7522],
  BNA: [36.1245, -86.6782], AUS: [30.1975, -97.6664], TPA: [27.9755, -82.5332],
  YYZ: [43.6777, -79.6248], YVR: [49.1967, -123.1815], YUL: [45.4706, -73.7408],
  // Asia Pacific
  SIN: [1.3644, 103.9915], HKG: [22.3080, 113.9185], NRT: [35.7647, 140.3864],
  HND: [35.5494, 139.7798], PEK: [40.0801, 116.5846], PVG: [31.1443, 121.8083],
  ICN: [37.4602, 126.4407], KUL: [2.7456, 101.7099], BKK: [13.6900, 100.7501],
  SYD: [-33.9399, 151.1753], MEL: [-37.6690, 144.8410], AKL: [-37.0082, 174.7850],
  CGK: [-6.1256, 106.6559], MNL: [14.5086, 121.0194], BOM_: [19.0896, 72.8656],
  // Africa
  JNB: [-26.1392, 28.2460], CPT: [-33.9648, 18.6017], NBO: [-1.3192, 36.9275],
  ADD: [8.9779, 38.7993], LOS: [6.5774, 3.3213], CMN: [33.3675, -7.5898],
  // Latin America
  GRU: [-23.4356, -46.4731], BOG: [4.7016, -74.1469], LIM: [-12.0219, -77.1143],
  SCL: [-33.3930, -70.7858], MEX: [19.4363, -99.0721], EZE: [-34.8222, -58.5358],
  // Central Asia / Russia (high GPS jam risk areas)
  ALA: [43.3521, 77.0405], TAS: [41.2579, 69.2811], ASB: [37.9869, 58.3610],
  KBL: [34.5659, 69.2120], KHI: [24.9065, 67.1608], ISB: [33.6167, 73.0994],
  LHE: [31.5216, 74.4036],
}

// ─── Interference scoring ─────────────────────────────────────────────────────

function interferenceToScore(percent: number): { level: GPSInterferenceLevel; score: number } {
  if (percent < 5) return { level: 'none', score: 0 }
  if (percent < 20) return { level: 'low', score: 15 }
  if (percent < 50) return { level: 'medium', score: 40 }
  return { level: 'high', score: 75 }
}

// ─── Cache ────────────────────────────────────────────────────────────────────

interface CacheEntry {
  features: GeoJSONFeature[]
  expiresAt: number
}

interface GeoJSONFeature {
  type: string
  geometry?: {
    type: string
    coordinates?: [number, number] | [number, number][]
  }
  properties?: {
    interference?: number
    pct?: number
    value?: number
    level?: number
    [key: string]: unknown
  }
}

let geoCache: CacheEntry | null = null

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchGPSJamFeatures(): Promise<GeoJSONFeature[]> {
  const now = Date.now()
  if (geoCache && now < geoCache.expiresAt) return geoCache.features

  // Build date string for yesterday (most recent complete data)
  const yesterday = new Date(now - 86_400_000)
  const dateStr = yesterday.toISOString().slice(0, 10)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  // Try multiple URL patterns used by gpsjam.org
  const urls = [
    `${GPSJAM_API}?date=${dateStr}`,
    `https://gpsjam.org/api/hexmap?date=${dateStr}`,
    `https://gpsjam.org/data/${dateStr}.geojson`,
  ]

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json, application/geo+json, */*' },
      })
      clearTimeout(timer)

      if (!res.ok) continue

      const data = await res.json() as Record<string, unknown>
      const features = extractFeatures(data)

      if (features.length > 0) {
        geoCache = { features, expiresAt: now + 4 * 60 * 60 * 1000 } // cache 4 hours
        return features
      }
    } catch {
      // Try next URL
    }
  }

  clearTimeout(timer)
  return []
}

function extractFeatures(data: Record<string, unknown>): GeoJSONFeature[] {
  if (Array.isArray(data)) return data as GeoJSONFeature[]
  if (Array.isArray(data['features'])) return data['features'] as GeoJSONFeature[]
  if (Array.isArray(data['data'])) return data['data'] as GeoJSONFeature[]
  return []
}

// ─── Spatial matching ─────────────────────────────────────────────────────────

/**
 * Check if a point [lat, lon] falls within a bounding box around a hex centre.
 */
function isNearby(
  featureLat: number,
  featureLon: number,
  airportLat: number,
  airportLon: number,
): boolean {
  return (
    Math.abs(featureLat - airportLat) <= SEARCH_RADIUS_DEG &&
    Math.abs(featureLon - airportLon) <= SEARCH_RADIUS_DEG
  )
}

/**
 * Extract the interference percentage (0–100) from a GeoJSON feature.
 */
function getFeatureInterference(feature: GeoJSONFeature): number | null {
  const props = feature.properties
  if (!props) return null

  const raw =
    props['interference'] ??
    props['pct'] ??
    props['value'] ??
    props['level'] ??
    null

  if (raw === null || raw === undefined) return null

  const n = Number(raw)
  if (isNaN(n)) return null

  // Normalise: if value looks like a 0–1 ratio, convert to percent
  return n <= 1 ? n * 100 : n
}

/**
 * Extract coordinates from a GeoJSON feature (first vertex of polygon or direct point).
 */
function getFeatureCoords(feature: GeoJSONFeature): [number, number] | null {
  const geo = feature.geometry
  if (!geo) return null

  if (geo.type === 'Point' && Array.isArray(geo.coordinates)) {
    const [lon, lat] = geo.coordinates as [number, number]
    return [lat, lon]
  }

  if (
    (geo.type === 'Polygon' || geo.type === 'MultiPolygon') &&
    Array.isArray(geo.coordinates)
  ) {
    // Use first vertex as representative point
    let ring = geo.coordinates
    while (Array.isArray(ring[0])) ring = ring[0] as unknown as [number, number][]
    const [lon, lat] = ring as unknown as [number, number]
    if (typeof lon === 'number' && typeof lat === 'number') {
      return [lat, lon]
    }
  }

  return null
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Get GPS interference level for an airport's region.
 *
 * @param iata  Airport IATA code
 * @returns     GPSJamResult with level, score, and interference percentage.
 */
export async function getGPSJamLevel(iata: string): Promise<GPSJamResult> {
  const code = iata.toUpperCase()
  const coords = AIRPORT_COORDS[code]

  const defaultResult: GPSJamResult = {
    iata: code,
    level: 'none',
    score: 0,
    interferencePercent: 0,
    region: 'Unknown',
    dataAvailable: false,
  }

  if (!coords) return defaultResult

  const [airportLat, airportLon] = coords

  try {
    const features = await fetchGPSJamFeatures()

    if (features.length === 0) {
      return { ...defaultResult, dataAvailable: false }
    }

    // Find the highest interference in the airport's region
    let maxInterference = 0

    for (const feature of features) {
      const featureCoords = getFeatureCoords(feature)
      if (!featureCoords) continue

      const [fLat, fLon] = featureCoords
      if (!isNearby(fLat, fLon, airportLat, airportLon)) continue

      const pct = getFeatureInterference(feature)
      if (pct !== null && pct > maxInterference) {
        maxInterference = pct
      }
    }

    const { level, score } = interferenceToScore(maxInterference)

    return {
      iata: code,
      level,
      score,
      interferencePercent: Math.round(maxInterference * 10) / 10,
      region: `${iata} region`,
      dataAvailable: true,
    }
  } catch {
    return defaultResult
  }
}

/**
 * Convert a GPSJamResult pair (origin + destination) into a single combined score.
 * Uses the higher of the two scores, weighted slightly toward origin.
 */
export function combineGPSJamScores(
  origin: GPSJamResult | null,
  destination: GPSJamResult | null,
): number {
  const oScore = origin?.score ?? 0
  const dScore = destination?.score ?? 0
  // Take max, with origin slightly more influential (aircraft departs from there)
  return Math.round(oScore * 0.6 + dScore * 0.4)
}

/**
 * Human-readable description for factorBreakdown.
 */
export function gpsJamDescription(
  origin: GPSJamResult | null,
  destination: GPSJamResult | null,
): string {
  if (!origin?.dataAvailable && !destination?.dataAvailable) {
    return 'GPS interference data unavailable for this route.'
  }

  const parts: string[] = []
  if (origin && origin.level !== 'none') {
    parts.push(`Origin (${origin.iata}): ${origin.level} interference (${origin.interferencePercent}%)`)
  }
  if (destination && destination.level !== 'none') {
    parts.push(`Destination (${destination.iata}): ${destination.level} interference (${destination.interferencePercent}%)`)
  }

  if (parts.length === 0) {
    return 'No significant GPS interference detected on this route.'
  }

  return parts.join(' | ')
}
