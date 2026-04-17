/**
 * lib/travelAdvisory.ts
 *
 * US State Department Travel Advisory client.
 * Data source: https://travel.state.gov/content/travel/en/RSS/travelrss.xml
 * No API key required — public US government data.
 *
 * Advisory levels:
 *   Level 1 — Exercise Normal Precautions  (score: 0)
 *   Level 2 — Exercise Increased Caution   (score: 25)
 *   Level 3 — Reconsider Travel            (score: 60)
 *   Level 4 — Do Not Travel                (score: 90)
 */

const STATE_DEPT_RSS =
  'https://travel.state.gov/content/travel/en/RSS/travelrss.xml'
const TIMEOUT_MS = 6_000

// ─── Types ────────────────────────────────────────────────────────────────────

export type AdvisoryLevel = 1 | 2 | 3 | 4

export interface TravelAdvisory {
  country: string
  level: AdvisoryLevel
  label: string
  score: number
  summary: string
  source: 'US State Department'
}

// ─── Level metadata ───────────────────────────────────────────────────────────

const LEVEL_META: Record<
  AdvisoryLevel,
  { label: string; score: number }
> = {
  1: { label: 'Exercise Normal Precautions', score: 0 },
  2: { label: 'Exercise Increased Caution', score: 25 },
  3: { label: 'Reconsider Travel', score: 60 },
  4: { label: 'Do Not Travel', score: 90 },
}

// ─── Country name → ISO A2 mapping (destination matching) ────────────────────
// Maps common country names used in State Dept advisories to Airport lookup names.

const COUNTRY_NAME_MAP: Record<string, string[]> = {
  'Afghanistan': ['Afghanistan'],
  'Albania': ['Albania'],
  'Algeria': ['Algeria'],
  'Angola': ['Angola'],
  'Argentina': ['Argentina'],
  'Armenia': ['Armenia'],
  'Australia': ['Australia'],
  'Austria': ['Austria'],
  'Azerbaijan': ['Azerbaijan'],
  'Bahamas': ['Bahamas'],
  'Bahrain': ['Bahrain'],
  'Bangladesh': ['Bangladesh'],
  'Belarus': ['Belarus', 'Byelorussia'],
  'Belgium': ['Belgium'],
  'Belize': ['Belize'],
  'Bolivia': ['Bolivia'],
  'Bosnia and Herzegovina': ['Bosnia', 'Herzegovina'],
  'Brazil': ['Brazil'],
  'Burma': ['Burma', 'Myanmar'],
  'Cambodia': ['Cambodia'],
  'Cameroon': ['Cameroon'],
  'Canada': ['Canada'],
  'Chad': ['Chad'],
  'Chile': ['Chile'],
  'China': ["China", "People's Republic of China"],
  'Colombia': ['Colombia'],
  'Congo': ['Congo', 'Democratic Republic of Congo', 'DRC'],
  'Costa Rica': ['Costa Rica'],
  'Croatia': ['Croatia'],
  'Cuba': ['Cuba'],
  'Cyprus': ['Cyprus'],
  'Czech Republic': ['Czech', 'Czechia'],
  'Denmark': ['Denmark'],
  'Ecuador': ['Ecuador'],
  'Egypt': ['Egypt'],
  'El Salvador': ['El Salvador'],
  'Ethiopia': ['Ethiopia'],
  'Finland': ['Finland'],
  'France': ['France'],
  'Georgia': ['Georgia (Country)', 'Georgia'],
  'Germany': ['Germany'],
  'Ghana': ['Ghana'],
  'Greece': ['Greece'],
  'Guatemala': ['Guatemala'],
  'Haiti': ['Haiti'],
  'Honduras': ['Honduras'],
  'Hungary': ['Hungary'],
  'India': ['India'],
  'Indonesia': ['Indonesia'],
  'Iran': ['Iran'],
  'Iraq': ['Iraq'],
  'Ireland': ['Ireland'],
  'Israel': ['Israel'],
  'Italy': ['Italy'],
  'Ivory Coast': ["Ivory Coast", "Côte d'Ivoire"],
  'Jamaica': ['Jamaica'],
  'Japan': ['Japan'],
  'Jordan': ['Jordan'],
  'Kazakhstan': ['Kazakhstan'],
  'Kenya': ['Kenya'],
  'Kuwait': ['Kuwait'],
  'Lebanon': ['Lebanon'],
  'Libya': ['Libya'],
  'Malaysia': ['Malaysia'],
  'Mali': ['Mali'],
  'Mexico': ['Mexico'],
  'Morocco': ['Morocco'],
  'Nepal': ['Nepal'],
  'Netherlands': ['Netherlands', 'Holland'],
  'New Zealand': ['New Zealand'],
  'Nicaragua': ['Nicaragua'],
  'Nigeria': ['Nigeria'],
  'North Korea': ['North Korea'],
  'Norway': ['Norway'],
  'Oman': ['Oman'],
  'Pakistan': ['Pakistan'],
  'Panama': ['Panama'],
  'Peru': ['Peru'],
  'Philippines': ['Philippines'],
  'Poland': ['Poland'],
  'Portugal': ['Portugal'],
  'Qatar': ['Qatar'],
  'Romania': ['Romania'],
  'Russia': ['Russia', 'Russian Federation'],
  'Saudi Arabia': ['Saudi Arabia'],
  'Senegal': ['Senegal'],
  'Serbia': ['Serbia'],
  'Singapore': ['Singapore'],
  'Somalia': ['Somalia'],
  'South Africa': ['South Africa'],
  'South Korea': ['South Korea', 'Korea'],
  'South Sudan': ['South Sudan'],
  'Spain': ['Spain'],
  'Sri Lanka': ['Sri Lanka'],
  'Sudan': ['Sudan'],
  'Sweden': ['Sweden'],
  'Switzerland': ['Switzerland'],
  'Syria': ['Syria'],
  'Taiwan': ['Taiwan'],
  'Tanzania': ['Tanzania'],
  'Thailand': ['Thailand'],
  'Tunisia': ['Tunisia'],
  'Turkey': ['Turkey', 'Türkiye'],
  'Uganda': ['Uganda'],
  'Ukraine': ['Ukraine'],
  'UAE': ['United Arab Emirates', 'UAE'],
  'United Kingdom': ['United Kingdom', 'UK'],
  'United States': ['United States', 'USA'],
  'Uzbekistan': ['Uzbekistan'],
  'Venezuela': ['Venezuela'],
  'Vietnam': ['Vietnam'],
  'Yemen': ['Yemen'],
  'Zimbabwe': ['Zimbabwe'],
}

// ─── Cache ────────────────────────────────────────────────────────────────────

let advisoryCache: Map<string, TravelAdvisory> | null = null
let cacheExpiresAt = 0

// ─── RSS fetch + parse ────────────────────────────────────────────────────────

async function fetchAdvisories(): Promise<Map<string, TravelAdvisory>> {
  const now = Date.now()
  if (advisoryCache && now < cacheExpiresAt) return advisoryCache

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const res = await fetch(STATE_DEPT_RSS, {
      signal: controller.signal,
      headers: { Accept: 'application/rss+xml, application/xml, text/xml, */*' },
    })
    clearTimeout(timer)

    if (!res.ok) throw new Error(`State Dept RSS HTTP ${res.status}`)

    const xml = await res.text()
    advisoryCache = parseRSSAdvisories(xml)
    cacheExpiresAt = now + 6 * 60 * 60 * 1000 // cache 6 hours
    return advisoryCache
  } catch {
    clearTimeout(timer)
    return advisoryCache ?? new Map()
  }
}

function parseRSSAdvisories(xml: string): Map<string, TravelAdvisory> {
  const result = new Map<string, TravelAdvisory>()

  // Extract <item> blocks
  const itemRegex = /<item[\s>]([\s\S]*?)<\/item>/gi
  let match: RegExpExecArray | null

  while ((match = itemRegex.exec(xml)) !== null) {
    const item = match[1]

    // Extract title: e.g. "Level 3: Reconsider Travel - Russia"
    const titleMatch = item.match(/<title[^>]*><!\[CDATA\[([^\]]+)\]\]><\/title>|<title[^>]*>([^<]+)<\/title>/i)
    if (!titleMatch) continue
    const title = (titleMatch[1] ?? titleMatch[2] ?? '').trim()

    // Parse "Level X: Description - Country"
    const levelMatch = title.match(/Level\s+(\d)\s*[:\-–]\s*([^-–]+?)\s*[–\-]\s*(.+)/i)
    if (!levelMatch) continue

    const level = parseInt(levelMatch[1], 10) as AdvisoryLevel
    if (level < 1 || level > 4) continue

    const countryRaw = levelMatch[3].trim()
    const meta = LEVEL_META[level]

    const advisory: TravelAdvisory = {
      country: countryRaw,
      level,
      label: meta.label,
      score: meta.score,
      summary: title,
      source: 'US State Department',
    }

    // Store by exact country name (normalised lower)
    result.set(countryRaw.toLowerCase(), advisory)
  }

  return result
}

// ─── Country matching ─────────────────────────────────────────────────────────

/**
 * Build a reverse lookup: normalized airport country name → advisory country name.
 */
function matchCountry(
  airportCountry: string,
  advisories: Map<string, TravelAdvisory>,
): TravelAdvisory | null {
  const normalized = airportCountry.toLowerCase().trim()

  // Direct hit
  if (advisories.has(normalized)) return advisories.get(normalized)!

  // Try aliases
  for (const [advisoryCountry, aliases] of Object.entries(COUNTRY_NAME_MAP)) {
    const isMatch = aliases.some(
      (a) => a.toLowerCase() === normalized || normalized.includes(a.toLowerCase()),
    )
    if (isMatch) {
      const found = advisories.get(advisoryCountry.toLowerCase())
      if (found) return found
    }
  }

  // Fuzzy: check if airport country appears in any advisory key
  for (const [key, advisory] of advisories) {
    if (key.includes(normalized) || normalized.includes(key)) {
      return advisory
    }
  }

  return null
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Get US State Dept travel advisory for an airport's country.
 *
 * @param airportCountry  Country string from lib/airports.ts (e.g., "India", "France")
 * @returns               Advisory or null if country not found in advisory list.
 */
export async function getTravelAdvisory(
  airportCountry: string,
): Promise<TravelAdvisory | null> {
  if (!airportCountry) return null

  const advisories = await fetchAdvisories()
  return matchCountry(airportCountry, advisories)
}

/**
 * Convert advisory level to a 0–100 risk score.
 * Defaults to 10 (slight unknown risk) when advisory is unavailable.
 */
export function advisoryToScore(advisory: TravelAdvisory | null): number {
  if (!advisory) return 0
  return advisory.score
}

/**
 * Human-readable description for use in factorBreakdown.
 */
export function advisoryDescription(advisory: TravelAdvisory | null): string {
  if (!advisory) return 'No travel advisory data available.'
  return `US State Dept Level ${advisory.level}: ${advisory.label} — ${advisory.country}`
}
