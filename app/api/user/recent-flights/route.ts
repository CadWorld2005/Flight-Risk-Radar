/**
 * Recent Flights API — data from analysisStore (in-memory + Supabase).
 *
 * GET /api/user/recent-flights
 *   - Returns flights the user has actually analysed
 *   - When no analyses exist yet, returns empty with a prompt to analyse a flight
 */

import { type NextRequest, NextResponse } from 'next/server'
import { getRecentAnalyses } from '@/lib/analysisStore'

export const dynamic = 'force-dynamic'

// ─── Types ─────────────────────────────────────────────────────────────────────

interface DashboardFlight {
  id: string
  airline: string
  code: string
  origin: string
  destination: string
  date: string
  time: string
  risk: number
  riskLabel: string
  riskVariant: 'success' | 'warning' | 'danger' | 'neutral'
  price: number | null
  currency: string | null
  liveStatus: string | null
  depDelay: number | null
  source: 'analysis'
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function riskVariant(score: number): 'success' | 'warning' | 'danger' {
  if (score < 40) return 'success'
  if (score < 70) return 'warning'
  return 'danger'
}

function riskLabel(score: number): string {
  if (score < 40) return 'Low'
  if (score < 70) return 'Moderate'
  return 'High'
}

/** Build a DashboardFlight from a stored analysis */
function fromAnalysis(
  analysis: Awaited<ReturnType<typeof getRecentAnalyses>>[number],
): DashboardFlight {
  return {
    id: analysis.id,
    airline: analysis.airline ?? 'Unknown Airline',
    code: analysis.flightNumber ?? `${analysis.origin}→${analysis.destination}`,
    origin: analysis.origin,
    destination: analysis.destination,
    date: analysis.flightDate ?? analysis.analyzedAt.slice(0, 10),
    time: analysis.depTime ?? '—',
    risk: analysis.riskScore,
    riskLabel: riskLabel(analysis.riskScore),
    riskVariant: riskVariant(analysis.riskScore),
    price: analysis.price,
    currency: analysis.currency,
    liveStatus: null,
    depDelay: null,
    source: 'analysis',
  }
}

// ─── GET ──────────────────────────────────────────────────────────────────────

export async function GET(_req: NextRequest) {
  try {
    const analyses = await getRecentAnalyses(10)

    if (analyses.length > 0) {
      const flights: DashboardFlight[] = analyses.map(fromAnalysis)

      return NextResponse.json({
        success: true,
        data: { flights, count: flights.length, source: 'analyses' },
        timestamp: new Date().toISOString(),
      })
    }

    // No analyses yet — prompt user to run their first analysis
    return NextResponse.json({
      success: true,
      data: {
        flights: [],
        count: 0,
        source: 'empty',
        notice: 'Analyse a flight to build your personal history.',
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[recent-flights] Error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch recent flights' },
      { status: 500 },
    )
  }
}

