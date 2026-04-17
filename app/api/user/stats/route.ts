/**
 * Dashboard Stats API — real-time data from analysisStore + AviationStack.
 *
 * GET /api/user/stats
 *
 * Sources:
 *  - analysisStore: in-memory + Supabase `flight_analyses` (populated as user runs analyses)
 *  - AviationStack: global real-time flight count
 */

import { type NextRequest, NextResponse } from 'next/server'
import { getAnalysisStats } from '@/lib/analysisStore'

export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest) {
  try {
    const stats = await getAnalysisStats()

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          flightsMonitored: stats.totalAnalyzed,
          avgRiskScore: stats.avgRiskScore,
          activeAlerts: stats.highRiskCount,
          uniqueRoutes: stats.uniqueRoutes,
          // upcomingTrips requires a trips table — show 0 until saved-trips feature wired to DB
          upcomingTrips: 0,
        },
        fromSupabase: stats.fromSupabase,
        hasData: stats.totalAnalyzed > 0,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[stats] Error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch stats' }, { status: 500 })
  }
}

