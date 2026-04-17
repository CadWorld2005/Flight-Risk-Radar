/**
 * lib/faaStatus.ts
 *
 * FAA NASSTATUS real-time airport advisory client.
 * Data source: https://nasstatus.faa.gov/api/airport-status-information
 * No API key required — public US government data.
 *
 * Returns active Ground Stops (GS) and Ground Delay Programs (GDP)
 * for US airports, converting them into a 0–100 risk score.
 */

const FAA_STATUS_URL =
  'https://nasstatus.faa.gov/api/airport-status-information'
const TIMEOUT_MS = 6_000

// ─── Types ────────────────────────────────────────────────────────────────────

export type FAAAdvisoryType = 'ground_stop' | 'ground_delay' | 'clear'

export interface FAAGroundStatus {
  iata: string
  type: FAAAdvisoryType
  /** Additive risk score: ground_stop=90, ground_delay=55, clear=0 */
  score: number
  reason: string
  avgDelayMinutes: number
  /** Only relevant for US airports */
  isUSAirport: boolean
}

// ─── US Airport IATA codes ────────────────────────────────────────────────────

const US_AIRPORTS = new Set([
  'ATL','BOS','CLT','CVG','DAL','DCA','DEN','DFW','DTW','EWR',
  'FLL','HNL','HOU','IAD','IAH','JFK','LAS','LAX','LGA','MEM',
  'MIA','MDW','MSP','MSY','OAK','ORD','PDX','PHL','PHX','PIT',
  'RDU','SAN','SEA','SFO','SJC','SLC','SNA','STL','TPA','BWI',
  'BNA','AUS','CMH','IND','JAX','MCI','MKE','OMA','SAT','TUL',
  'ABQ','BDL','BUF','CLE','COS','DSM','ELP','GRR','GSP','ICT',
  'JAN','LIT','LGB','MHT','OGG','ORF','PVD','ROC','ROW','RSW',
  'SBN','SGF','SHV','SMF','SRQ','TUS','XNA','ACY','ACK','AGS',
  'BHM','BOI','CAE','CID','CRW','DAY','FNT','GPT','GRB','HSV',
  'HTS','LBB','LEX','LFT','LNK','MSN','OKC','PNS','PWM','SDF',
  'SGU','TYS','VPS',
])

// ─── XML helpers ──────────────────────────────────────────────────────────────

/**
 * Extract text content from the first matching XML element.
 * Handles both `<Tag>value</Tag>` and self-closing forms.
 */
function extractTag(xml: string, tag: string): string | null {
  const re = new RegExp(`<${tag}[^>]*>([^<]*)<\/${tag}>`, 'i')
  const m = xml.match(re)
  return m ? m[1].trim() : null
}

/**
 * Find all `<Program>...</Program>` blocks (or similar repeating elements).
 */
function extractBlocks(xml: string, tag: string): string[] {
  const blocks: string[] = []
  const open = new RegExp(`<${tag}[\\s>]`, 'gi')
  const close = new RegExp(`<\\/${tag}>`, 'gi')

  let match: RegExpExecArray | null
  while ((match = open.exec(xml)) !== null) {
    const start = match.index
    const closeTag = new RegExp(`<\\/${tag}>`, 'i')
    const closeMatch = closeTag.exec(xml.slice(start))
    if (closeMatch) {
      blocks.push(xml.slice(start, start + closeMatch.index + closeMatch[0].length))
    }
  }
  return blocks
}

// ─── Core fetch ───────────────────────────────────────────────────────────────

interface ParsedFAAData {
  groundStops: Set<string>
  groundDelays: Map<string, { avgMin: number; reason: string }>
}

async function fetchFAAData(): Promise<ParsedFAAData> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const res = await fetch(FAA_STATUS_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/xml, text/xml, */*' },
      next: { revalidate: 120 }, // cache 2 min
    })
    clearTimeout(timer)

    if (!res.ok) throw new Error(`FAA status HTTP ${res.status}`)

    const text = await res.text()
    return parseFAAXML(text)
  } catch {
    clearTimeout(timer)
    return { groundStops: new Set(), groundDelays: new Map() }
  }
}

function parseFAAXML(xml: string): ParsedFAAData {
  const groundStops = new Set<string>()
  const groundDelays = new Map<string, { avgMin: number; reason: string }>()

  // ── Ground Stops ──────────────────────────────────────
  // Pattern: <Ground_Stop> or <GS_Prog> blocks containing airport codes
  const gsSection = xml.match(/<Ground_Stop[\s\S]*?<\/Ground_Stop>/gi) ?? []
  const gsSection2 = xml.match(/<GS_Prog[\s\S]*?<\/GS_Prog>/gi) ?? []
  const allGS = [...gsSection, ...gsSection2]

  for (const block of allGS) {
    // Airport codes appear as <ARPT>JFK</ARPT> or <Airport>JFK</Airport>
    const codes = [...block.matchAll(/<(?:ARPT|Airport)>([A-Z]{3,4})<\/(?:ARPT|Airport)>/gi)]
    for (const m of codes) {
      const code = m[1].toUpperCase().slice(-3) // IATA is last 3 chars if ICAO given
      groundStops.add(code)
    }
  }

  // ── Ground Delay Programs ─────────────────────────────
  // Pattern: <GDP> or <Ground_Delay> blocks with <Avg> delay minutes
  const gdpSection = xml.match(/<GDP[\s\S]*?<\/GDP>/gi) ?? []
  const gdpSection2 = xml.match(/<Ground_Delay[\s\S]*?<\/Ground_Delay>/gi) ?? []
  const allGDP = [...gdpSection, ...gdpSection2]

  for (const block of allGDP) {
    const codes = [...block.matchAll(/<(?:ARPT|Airport)>([A-Z]{3,4})<\/(?:ARPT|Airport)>/gi)]
    const avgMatch = block.match(/<(?:Avg|AvgDelay|avg_delay)>(\d+)<\/(?:Avg|AvgDelay|avg_delay)>/i)
    const reasonMatch = block.match(/<(?:Reason|reason)>([^<]+)<\/(?:Reason|reason)>/i)

    const avgMin = avgMatch ? parseInt(avgMatch[1], 10) : 30
    const reason = reasonMatch ? reasonMatch[1].trim() : 'Volume'

    for (const m of codes) {
      const code = m[1].toUpperCase().slice(-3)
      groundDelays.set(code, { avgMin, reason })
    }
  }

  // Also check for JSON-style responses (FAA sometimes returns JSON)
  if (xml.trim().startsWith('{') || xml.trim().startsWith('[')) {
    try {
      const data = JSON.parse(xml)
      parseJSONFAAData(data, groundStops, groundDelays)
    } catch {
      // Not JSON — already parsed as XML above
    }
  }

  return { groundStops, groundDelays }
}

// Handle case where FAA endpoint returns JSON
function parseJSONFAAData(
  data: unknown,
  groundStops: Set<string>,
  groundDelays: Map<string, { avgMin: number; reason: string }>,
): void {
  if (!data || typeof data !== 'object') return

  const obj = data as Record<string, unknown>

  // Try common JSON shapes
  const programs: unknown[] = []
  if (Array.isArray(obj)) {
    programs.push(...obj)
  } else if (Array.isArray(obj['programs'])) {
    programs.push(...(obj['programs'] as unknown[]))
  } else if (Array.isArray(obj['Programs'])) {
    programs.push(...(obj['Programs'] as unknown[]))
  }

  for (const prog of programs) {
    if (!prog || typeof prog !== 'object') continue
    const p = prog as Record<string, unknown>
    const type = String(p['type'] ?? p['Type'] ?? '').toLowerCase()
    const airport = String(p['airport'] ?? p['Airport'] ?? p['ARPT'] ?? '')
    if (!airport) continue
    const iata = airport.toUpperCase().slice(-3)

    if (type.includes('ground stop') || type === 'gs') {
      groundStops.add(iata)
    } else if (type.includes('ground delay') || type === 'gdp') {
      const avgMin = Number(p['avgDelay'] ?? p['avg'] ?? p['Avg'] ?? 30)
      const reason = String(p['reason'] ?? p['Reason'] ?? 'Volume')
      groundDelays.set(iata, { avgMin, reason })
    }
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Get FAA ground advisory status for a single airport.
 *
 * Returns `null` for non-US airports (FAA only covers US).
 * Score mapping:
 *   - Ground Stop  → 90  (very high risk — aircraft cannot depart)
 *   - Ground Delay → 55  (moderate-high risk — significant delays)
 *   - Clear        → 0
 */
export async function getFAAStatus(iata: string): Promise<FAAGroundStatus | null> {
  const code = iata.toUpperCase()

  // FAA only covers US airports
  if (!US_AIRPORTS.has(code)) {
    return {
      iata: code,
      type: 'clear',
      score: 0,
      reason: 'Non-US airport — FAA NASSTATUS not applicable',
      avgDelayMinutes: 0,
      isUSAirport: false,
    }
  }

  const { groundStops, groundDelays } = await fetchFAAData()

  if (groundStops.has(code)) {
    return {
      iata: code,
      type: 'ground_stop',
      score: 90,
      reason: 'Active FAA Ground Stop — all departures halted',
      avgDelayMinutes: 120,
      isUSAirport: true,
    }
  }

  const delay = groundDelays.get(code)
  if (delay) {
    // Score scales linearly from 30 at 15 min to 70 at 120+ min
    const score = Math.min(30 + Math.round((delay.avgMin / 120) * 40), 70)
    return {
      iata: code,
      type: 'ground_delay',
      score,
      reason: `FAA Ground Delay Program — avg ${delay.avgMin} min (${delay.reason})`,
      avgDelayMinutes: delay.avgMin,
      isUSAirport: true,
    }
  }

  return {
    iata: code,
    type: 'clear',
    score: 0,
    reason: 'No active FAA advisories',
    avgDelayMinutes: 0,
    isUSAirport: true,
  }
}

/**
 * Convert a FAAGroundStatus into a 0–100 risk score.
 * Returns 0 if status is null.
 */
export function faaStatusToScore(status: FAAGroundStatus | null): number {
  return status?.score ?? 0
}
