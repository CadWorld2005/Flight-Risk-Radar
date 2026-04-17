/**
 * lib/aerodatabox.ts
 *
 * AeroDataBox API client via RapidAPI.
 * Env var: RAPIDAPI_KEY
 *
 * Endpoints:
 *   GET /airports/icao/{icao}/delays                          → live airport delay index
 *   GET /airports/iata/{iata}/stats/routes/daily[/{date}]     → daily route traffic stats
 *   GET /flights/{number}/delays                              → per-flight historical delays
 *   GET /flights/number/{number}/{dateFrom}/{dateTo}          → scheduled flight occurrences
 *   GET /airports/search/location/{lat}/{lon}/km/{r}/{limit}  → nearby airports by coords
 */

// ─── Constants ───────────────────────────────────────────────────────────────

const HOST    = 'aerodatabox.p.rapidapi.com'
const BASE    = `https://${HOST}`
const TIMEOUT = 8_000

// IATA → ICAO mapping for delay endpoint (requires ICAO)
const IATA_TO_ICAO: Record<string, string> = {
  // Middle East
  DXB: 'OMDB', AUH: 'OMAA', DOH: 'OTBD', AMM: 'OJAI', BEY: 'OLBA',
  RUH: 'OERK', JED: 'OEJN', MCT: 'OOMS', KWI: 'OKBK', BAH: 'OBBI',
  // India
  DEL: 'VIDP', BOM: 'VABB', BLR: 'VOBL', PNQ: 'VAPO', MAA: 'VOMM',
  HYD: 'VOHS', CCU: 'VECC', AMD: 'VAAH', GOI: 'VOGO', COK: 'VOCI',
  JAI: 'VIJP', LKO: 'VILK', IXC: 'VICG', TRV: 'VOTV', CCJ: 'VOCL',
  // South Asia
  DAC: 'VGHS', KHI: 'OPKC', LHE: 'OPLA', ISB: 'OPIS',
  CMB: 'VCBI', KTM: 'VNKT', MLE: 'VRMM',
  // Europe
  LHR: 'EGLL', LGW: 'EGKK', MAN: 'EGCC', CDG: 'LFPG', AMS: 'EHAM',
  FRA: 'EDDF', MUC: 'EDDM', BCN: 'LEBL', MAD: 'LEMD', FCO: 'LIRF',
  ZRH: 'LSZH', VIE: 'LOWW', BRU: 'EBBR', CPH: 'EKCH', ARN: 'ESSA',
  OSL: 'ENGM', HEL: 'EFHK', ATH: 'LGAV', IST: 'LTFM', LIS: 'LPPT',
  DUB: 'EIDW', WAW: 'EPWA', PRG: 'LKPR', BUD: 'LHBP',
  // North America
  JFK: 'KJFK', LAX: 'KLAX', ORD: 'KORD', ATL: 'KATL', DFW: 'KDFW',
  DEN: 'KDEN', SFO: 'KSFO', MIA: 'KMIA', SEA: 'KSEA', BOS: 'KBOS',
  EWR: 'KEWR', IAD: 'KIAD', IAH: 'KIAH', LAS: 'KLAS', MCO: 'KMCO',
  YYZ: 'CYYZ', YVR: 'CYVR', YUL: 'CYUL',
  // Asia-Pacific
  SIN: 'WSSS', HKG: 'VHHH', NRT: 'RJAA', HND: 'RJTT', KIX: 'RJBB',
  PEK: 'ZBAA', PKX: 'ZBAD', PVG: 'ZSPD', CAN: 'ZGGG', TPE: 'RCTP',
  ICN: 'RKSI', KUL: 'WMKK', BKK: 'VTBS', DMK: 'VTBD',
  CGK: 'WIII', DPS: 'WADD', MNL: 'RPLL',
  SGN: 'VVTS', HAN: 'VVNB',
  SYD: 'YSSY', MEL: 'YMML', BNE: 'YBBN', PER: 'YPPH', AKL: 'NZAA',
  // Africa
  JNB: 'FAOR', CPT: 'FACT', CAI: 'HECA', NBO: 'HKJK', ADD: 'HAAB',
  LOS: 'DNMM', CMN: 'GMMN', DSS: 'GOBD', DAR: 'HTDA',
  // South America
  GRU: 'SBGR', GIG: 'SBGL', EZE: 'SAEZ', SCL: 'SCEL',
  BOG: 'SKBO', LIM: 'SPIM',
}

// ─── Types ───────────────────────────────────────────────────────────────────

/** Normalised airport delay — used throughout the app */
export interface AirportDelay {
  iata: string
  icao: string
  arrivals: {
    numTotal: number
    numCancelled: number
    delayIndex: number          // raw AeroDataBox 0–5 scale
    averageDelayMinutes: number // derived from delayIndex
    cancelRate: number          // 0–1
  }
  departures: {
    numTotal: number
    numCancelled: number
    delayIndex: number
    averageDelayMinutes: number
    cancelRate: number
  }
  window: { from: string; to: string }
}

export interface AirportDelaysResponse {
  delays: AirportDelay[]
  lastUpdated: string
}

export interface RouteOperator { name: string; iata: string; icao: string }

export interface DailyRoute {
  destinationIata: string
  destinationIcao: string
  destinationName: string
  destinationCity: string
  countryCode: string
  averageDailyFlights: number
  operators: RouteOperator[]
}

export interface AirportRouteStatsResponse {
  airport: string
  date: string | null
  routes: DailyRoute[]
}

export interface DelayPercentile {
  percentile: number
  delayMinutes: number
}

export interface FlightDelayOrigin {
  airportIcao: string
  scheduledHourUtc: number
  medianDelayMinutes: number
  onTimeRate: number
  severeDelayRate: number
  percentiles: DelayPercentile[]
}

export interface FlightDelayStats {
  number: string
  origins: FlightDelayOrigin[]
  overallMedianDelayMinutes: number
  overallOnTimeRate: number
}

export interface FlightOccurrence {
  flightNumber: string
  airline: string
  airlineIata: string
  status: string
  aircraft: string
  origin: { iata: string; icao: string; name: string; city: string; countryCode: string; timeZone: string }
  destination: { iata: string; icao: string; name: string; city: string; countryCode: string; timeZone: string }
  scheduledDeparture: { utc: string; local: string }
  scheduledArrival: { utc: string; local: string }
  revisedDeparture: { utc: string; local: string } | null
  terminal: string | null
  gate: string | null
  distanceKm: number
}

export interface NearbyAirport {
  iata: string
  icao: string
  name: string
  city: string
  countryCode: string
  timeZone: string
  lat: number
  lon: number
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

/** AeroDataBox delayIndex (0–5) → approximate average minutes delayed */
function delayIndexToMinutes(idx: number): number {
  if (idx <= 0)   return 0
  if (idx <= 1)   return Math.round(idx * 5)
  if (idx <= 2)   return Math.round(5 + (idx - 1) * 10)
  if (idx <= 3)   return Math.round(15 + (idx - 2) * 15)
  if (idx <= 4)   return Math.round(30 + (idx - 3) * 30)
  return Math.round(60 + (idx - 4) * 30)
}

/** Parse AeroDataBox duration string "HH:MM:SS" or "-HH:MM:SS" → minutes */
function parseDurationMinutes(dur: string): number {
  if (!dur) return 0
  const neg   = dur.startsWith('-')
  const clean = dur.replace(/^-/, '')
  const [h = 0, m = 0, s = 0] = clean.split(':').map(Number)
  const total = h * 60 + m + s / 60
  return neg ? -total : total
}

function apiHeaders() {
  return {
    'x-rapidapi-host': HOST,
    'x-rapidapi-key':  process.env.RAPIDAPI_KEY ?? '',
  }
}

// ─── Simple in-process cache (prevents 429 on repeated calls) ────────────────
// Keyed by path, value = { data, expiresAt }
const _cache = new Map<string, { data: unknown; expiresAt: number }>()
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

async function apiFetch(path: string): Promise<unknown> {
  const now = Date.now()
  const cached = _cache.get(path)
  if (cached && cached.expiresAt > now) return cached.data

  const res = await fetch(`${BASE}${path}`, {
    headers: apiHeaders(),
    signal: AbortSignal.timeout(TIMEOUT),
  })
  if (!res.ok) throw new Error(`AeroDataBox ${path} → HTTP ${res.status}`)
  const data = await res.json()
  _cache.set(path, { data, expiresAt: now + CACHE_TTL_MS })
  return data
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function isAeroDataBoxAvailable(): boolean {
  return Boolean(process.env.RAPIDAPI_KEY)
}

// ── 1. Airport live delay index ───────────────────────────────────────────────
// GET /airports/icao/{icao}/delays
// Response: { airportIcao, from, to, departuresDelayInformation: { numTotal, numCancelled, delayIndex }, arrivalsDelayInformation: { ... } }

async function getAirportDelayByIata(iata: string): Promise<AirportDelay | null> {
  const icao = IATA_TO_ICAO[iata.toUpperCase()]
  if (!icao) {
    console.warn(`[AeroDataBox] No ICAO mapping for IATA ${iata}`)
    return null
  }
  try {
    const raw = await apiFetch(`/airports/icao/${icao}/delays`) as {
      airportIcao: string
      from: { utc: string }
      to:   { utc: string }
      departuresDelayInformation: { numTotal: number; numQualifiedTotal: number; numCancelled: number; delayIndex: number }
      arrivalsDelayInformation:   { numTotal: number; numQualifiedTotal: number; numCancelled: number; delayIndex: number }
    }

    const depIdx = raw.departuresDelayInformation.delayIndex ?? 0
    const arrIdx = raw.arrivalsDelayInformation.delayIndex   ?? 0
    const depTot = raw.departuresDelayInformation.numTotal   || 1
    const arrTot = raw.arrivalsDelayInformation.numTotal     || 1

    return {
      iata: iata.toUpperCase(),
      icao,
      departures: {
        numTotal:            raw.departuresDelayInformation.numTotal,
        numCancelled:        raw.departuresDelayInformation.numCancelled,
        delayIndex:          depIdx,
        averageDelayMinutes: delayIndexToMinutes(depIdx),
        cancelRate:          raw.departuresDelayInformation.numCancelled / depTot,
      },
      arrivals: {
        numTotal:            raw.arrivalsDelayInformation.numTotal,
        numCancelled:        raw.arrivalsDelayInformation.numCancelled,
        delayIndex:          arrIdx,
        averageDelayMinutes: delayIndexToMinutes(arrIdx),
        cancelRate:          raw.arrivalsDelayInformation.numCancelled / arrTot,
      },
      window: { from: raw.from.utc, to: raw.to.utc },
    }
  } catch (err) {
    console.warn(`[AeroDataBox] delay(${iata}):`, (err as Error).message)
    return null
  }
}

/** Fetch live delays for multiple IATA airports in parallel. Never throws. */
export async function getAirportDelays(airports: string[]): Promise<AirportDelaysResponse> {
  const results = await Promise.allSettled(airports.map(getAirportDelayByIata))
  const delays = results
    .filter((r): r is PromiseFulfilledResult<AirportDelay> => r.status === 'fulfilled' && r.value !== null)
    .map(r => r.value)
  return { delays, lastUpdated: new Date().toISOString() }
}

// ── 2. Airport daily route stats ──────────────────────────────────────────────
// GET /airports/iata/{iata}/stats/routes/daily[/{YYYY-MM-DD}]
// Response: { routes: [{ destination: { icao, iata, name, municipalityName, countryCode }, averageDailyFlights, operators }] }

export async function getAirportRouteStats(
  iata: string,
  date?: string,
): Promise<AirportRouteStatsResponse | null> {
  const base = `/airports/iata/${iata.toUpperCase()}/stats/routes/daily`
  try {
    const raw = await apiFetch(date ? `${base}/${date}` : base) as {
      routes: Array<{
        destination: { icao: string; iata: string; name: string; municipalityName?: string; countryCode?: string }
        averageDailyFlights: number
        operators: Array<{ name: string; iata: string; icao: string }>
      }>
    }
    return {
      airport: iata.toUpperCase(),
      date: date ?? null,
      routes: (raw.routes ?? []).map(r => ({
        destinationIata:     r.destination.iata,
        destinationIcao:     r.destination.icao,
        destinationName:     r.destination.name,
        destinationCity:     r.destination.municipalityName ?? r.destination.name,
        countryCode:         r.destination.countryCode ?? '',
        averageDailyFlights: r.averageDailyFlights,
        operators:           r.operators ?? [],
      })),
    }
  } catch (err) {
    console.warn(`[AeroDataBox] routeStats(${iata}):`, (err as Error).message)
    return null
  }
}

// ── 3. Per-flight historical delay distribution ───────────────────────────────
// GET /flights/{number}/delays
// Response: { number, origins: [{ airportIcao, scheduledHourUtc, medianDelay, delayPercentiles: [{ percentile, delay }] }] }

export async function getFlightDelayStats(flightNumber: string): Promise<FlightDelayStats | null> {
  const encoded = encodeURIComponent(flightNumber.toUpperCase().replace(/\s+/g, ''))
  try {
    const raw = await apiFetch(`/flights/${encoded}/delays`) as {
      number: string
      origins: Array<{
        airportIcao: string
        scheduledHourUtc?: number
        medianDelay: string
        delayPercentiles?: Array<{ percentile: number; delay: string }>
      }>
    }

    const origins: FlightDelayOrigin[] = (raw.origins ?? []).map(o => {
      const percentiles: DelayPercentile[] = (o.delayPercentiles ?? []).map(p => ({
        percentile:   p.percentile,
        delayMinutes: parseDurationMinutes(p.delay),
      }))
      const p25 = percentiles.find(p => p.percentile === 25)?.delayMinutes ?? null
      const p75 = percentiles.find(p => p.percentile === 75)?.delayMinutes ?? null
      const p95 = percentiles.find(p => p.percentile === 95)?.delayMinutes ?? null
      const onTimeRate       = p25 !== null && p25 <= 15 ? 0.75 : p75 !== null && p75 <= 15 ? 0.60 : 0.40
      const severeDelayRate  = p95 !== null && p95 >= 45 ? 0.15 : 0.05
      return {
        airportIcao:         o.airportIcao,
        scheduledHourUtc:    o.scheduledHourUtc ?? 0,
        medianDelayMinutes:  parseDurationMinutes(o.medianDelay ?? '00:00:00'),
        onTimeRate,
        severeDelayRate,
        percentiles,
      }
    })

    const medians  = origins.map(o => o.medianDelayMinutes)
    const onTimes  = origins.map(o => o.onTimeRate)
    return {
      number: raw.number,
      origins,
      overallMedianDelayMinutes: medians.length  ? Math.round(medians.reduce((a, b) => a + b, 0)  / medians.length)  : 0,
      overallOnTimeRate:         onTimes.length  ? Math.round(onTimes.reduce((a, b) => a + b, 0)  / onTimes.length * 100) / 100 : 0,
    }
  } catch (err) {
    console.warn(`[AeroDataBox] flightDelays(${flightNumber}):`, (err as Error).message)
    return null
  }
}

// ── 4. Scheduled flight occurrences by number + date range ────────────────────
// GET /flights/number/{number}/{dateFrom}/{dateTo}?dateLocalRole=Both
// Response: [{ greatCircleDistance, departure: { airport, scheduledTime, revisedTime, terminal, gate }, arrival: { airport, scheduledTime }, number, status, aircraft, airline }]

export async function getFlightSchedule(
  flightNumber: string,
  dateFrom: string,   // YYYY-MM-DD
  dateTo: string,     // YYYY-MM-DD
): Promise<FlightOccurrence[]> {
  const encoded = encodeURIComponent(flightNumber.toUpperCase().replace(/\s+/g, ''))
  try {
    const raw = await apiFetch(
      `/flights/number/${encoded}/${dateFrom}/${dateTo}?dateLocalRole=Both`
    ) as Array<{
      greatCircleDistance?: { km: number }
      departure: {
        airport: { iata: string; icao: string; name: string; municipalityName?: string; countryCode?: string; timeZone?: string }
        scheduledTime: { utc: string; local: string }
        revisedTime?:  { utc: string; local: string }
        terminal?: string
        gate?: string
      }
      arrival: {
        airport: { iata: string; icao: string; name: string; municipalityName?: string; countryCode?: string; timeZone?: string }
        scheduledTime: { utc: string; local: string }
      }
      number: string
      status?: string
      aircraft?: { model?: string }
      airline?: { name?: string; iata?: string }
    }>

    return (Array.isArray(raw) ? raw : []).map(f => ({
      flightNumber:        f.number,
      airline:             f.airline?.name  ?? 'Unknown',
      airlineIata:         f.airline?.iata  ?? '',
      status:              f.status         ?? 'Unknown',
      aircraft:            f.aircraft?.model ?? 'Unknown',
      origin: {
        iata:        f.departure.airport.iata,
        icao:        f.departure.airport.icao,
        name:        f.departure.airport.name,
        city:        f.departure.airport.municipalityName ?? f.departure.airport.name,
        countryCode: f.departure.airport.countryCode ?? '',
        timeZone:    f.departure.airport.timeZone    ?? '',
      },
      destination: {
        iata:        f.arrival.airport.iata,
        icao:        f.arrival.airport.icao,
        name:        f.arrival.airport.name,
        city:        f.arrival.airport.municipalityName ?? f.arrival.airport.name,
        countryCode: f.arrival.airport.countryCode ?? '',
        timeZone:    f.arrival.airport.timeZone    ?? '',
      },
      scheduledDeparture: f.departure.scheduledTime,
      scheduledArrival:   f.arrival.scheduledTime,
      revisedDeparture:   f.departure.revisedTime ?? null,
      terminal:           f.departure.terminal ?? null,
      gate:               f.departure.gate     ?? null,
      distanceKm:         f.greatCircleDistance?.km ?? 0,
    }))
  } catch (err) {
    console.warn(`[AeroDataBox] schedule(${flightNumber}):`, (err as Error).message)
    return []
  }
}

// ── 5. Nearby airports by coordinates ────────────────────────────────────────
// GET /airports/search/location/{lat}/{lon}/km/{radiusKm}/{limit}
// Response: { searchBy: { lat, lon }, count, items: [{ icao, iata, name, municipalityName, location, countryCode, timeZone }] }

export async function searchAirportsByLocation(
  lat: number,
  lon: number,
  radiusKm = 100,
  limit = 5,
): Promise<NearbyAirport[]> {
  try {
    const raw = await apiFetch(
      `/airports/search/location/${lat}/${lon}/km/${radiusKm}/${limit}`
    ) as {
      items: Array<{
        icao: string; iata: string; name: string
        municipalityName?: string; countryCode?: string; timeZone?: string
        location: { lat: number; lon: number }
      }>
    }
    return (raw.items ?? []).map(a => ({
      iata:        a.iata,
      icao:        a.icao,
      name:        a.name,
      city:        a.municipalityName ?? a.name,
      countryCode: a.countryCode ?? '',
      timeZone:    a.timeZone    ?? '',
      lat:         a.location.lat,
      lon:         a.location.lon,
    }))
  } catch (err) {
    console.warn(`[AeroDataBox] nearbyAirports(${lat},${lon}):`, (err as Error).message)
    return []
  }
}

// ── Derived helpers ───────────────────────────────────────────────────────────

/** 0–100 risk score from live airport delay data. Used by AI risk tool. */
export async function calculateLiveDelayRisk(
  originIATA: string,
  destIATA: string,
): Promise<number | null> {
  const data = await getAirportDelays([originIATA, destIATA])
  if (!data.delays.length) return null

  const o = data.delays.find(d => d.iata === originIATA)
  const d = data.delays.find(d => d.iata === destIATA)

  const depDelay     = o?.departures.averageDelayMinutes ?? 0
  const arrDelay     = d?.arrivals.averageDelayMinutes   ?? 0
  const combined     = Math.max(depDelay, arrDelay)
  const cancelPenalty = ((o?.departures.cancelRate ?? 0) + (d?.arrivals.cancelRate ?? 0)) / 2 * 20

  let base = 0
  if (combined <= 5)       base = (combined / 5) * 20
  else if (combined <= 15) base = 20 + ((combined - 5)  / 10) * 30
  else if (combined <= 30) base = 50 + ((combined - 15) / 15) * 20
  else                     base = 70 + Math.min((combined - 30) / 60, 1) * 20

  return Math.min(Math.round(base + cancelPenalty), 100)
}

export function getDelayStatus(avgDelayMinutes: number): string {
  if (avgDelayMinutes === 0) return 'On time'
  if (avgDelayMinutes < 5)   return 'Minor delays'
  if (avgDelayMinutes < 15)  return 'Moderate delays'
  if (avgDelayMinutes < 30)  return 'Significant delays'
  return 'Major delays'
}

/** Human label for AeroDataBox delayIndex 0–5 */
export function delayIndexLabel(index: number): string {
  if (index <= 0.5) return 'No delays'
  if (index <= 1.5) return 'Minor delays'
  if (index <= 2.5) return 'Moderate delays'
  if (index <= 3.5) return 'Heavy delays'
  if (index <= 4.5) return 'Severe delays'
  return 'Extreme delays / mass cancellations'
}
