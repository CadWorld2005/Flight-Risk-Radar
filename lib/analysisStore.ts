/**
 * lib/analysisStore.ts
 *
 * Dual-layer flight analysis persistence:
 *   1. In-process memory store (instant, zero latency, survives within a server process)
 *   2. Supabase `flight_analyses` table (persists across restarts when table exists)
 *
 * Every time a user runs a risk analysis, the result is saved here.
 * The dashboard stats and recent-flights APIs read from this store.
 */

import { createClient } from '@supabase/supabase-js'

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface StoredAnalysis {
  id: string
  flightNumber: string | null
  airline: string | null
  origin: string
  destination: string
  flightDate: string | null
  depTime: string | null
  riskScore: number
  riskLevel: 'Low' | 'Medium' | 'High'
  price: number | null
  currency: string | null
  analyzedAt: string // ISO timestamp
}

// ─── In-process store ───────────────────────────────────────────────────────────

// Survive hot-reloads in dev by attaching to globalThis
const g = globalThis as unknown as {
  _flrAnalyses?: StoredAnalysis[]
}
if (!g._flrAnalyses) g._flrAnalyses = []

const MAX_MEMORY = 200

function memStore(): StoredAnalysis[] {
  return g._flrAnalyses!
}

// ─── Supabase client (server-side only) ───────────────────────────────────────

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key)
}

// ─── Public API ────────────────────────────────────────────────────────────────

/**
 * Save a completed flight risk analysis.
 * Writes to memory immediately; attempts Supabase write in background.
 */
export async function saveAnalysis(analysis: Omit<StoredAnalysis, 'id' | 'analyzedAt'>): Promise<void> {
  const record: StoredAnalysis = {
    ...analysis,
    id: crypto.randomUUID(),
    analyzedAt: new Date().toISOString(),
  }

  // Memory write (always succeeds)
  const store = memStore()
  store.unshift(record) // newest first
  if (store.length > MAX_MEMORY) store.splice(MAX_MEMORY)

  // Supabase write (best-effort, non-blocking)
  const sb = getSupabase()
  if (sb) {
    sb.from('flight_analyses').insert({
      id: record.id,
      flight_number: record.flightNumber,
      airline: record.airline,
      origin: record.origin,
      destination: record.destination,
      flight_date: record.flightDate,
      dep_time: record.depTime,
      risk_score: record.riskScore,
      risk_level: record.riskLevel,
      price: record.price,
      currency: record.currency,
      analyzed_at: record.analyzedAt,
    }).then(({ error }) => {
      if (error && !error.message?.includes('does not exist')) {
        console.warn('[analysisStore] Supabase write failed:', error.message)
      }
    })
  }
}

/**
 * Retrieve the N most recent analyses.
 * Tries Supabase first; falls back to in-memory.
 */
export async function getRecentAnalyses(limit = 10): Promise<StoredAnalysis[]> {
  const sb = getSupabase()
  if (sb) {
    const { data, error } = await sb
      .from('flight_analyses')
      .select('*')
      .order('analyzed_at', { ascending: false })
      .limit(limit)

    if (!error && data && data.length > 0) {
      return data.map(r => ({
        id: r.id,
        flightNumber: r.flight_number,
        airline: r.airline,
        origin: r.origin,
        destination: r.destination,
        flightDate: r.flight_date,
        depTime: r.dep_time,
        riskScore: r.risk_score,
        riskLevel: r.risk_level,
        price: r.price,
        currency: r.currency,
        analyzedAt: r.analyzed_at,
      }))
    }
  }

  // Fallback to memory
  return memStore().slice(0, limit)
}

/**
 * Compute statistics from stored analyses.
 */
export async function getAnalysisStats(): Promise<{
  totalAnalyzed: number
  avgRiskScore: number
  highRiskCount: number
  uniqueRoutes: number
  fromSupabase: boolean
}> {
  const sb = getSupabase()
  if (sb) {
    // Try to compute stats from Supabase
    const { data, error } = await sb
      .from('flight_analyses')
      .select('risk_score, risk_level, origin, destination')

    if (!error && data && data.length > 0) {
      const totalAnalyzed = data.length
      const avgRiskScore = Math.round(data.reduce((s, r) => s + r.risk_score, 0) / totalAnalyzed)
      const highRiskCount = data.filter(r => r.risk_level === 'High').length
      const uniqueRoutes = new Set(data.map(r => `${r.origin}-${r.destination}`)).size
      return { totalAnalyzed, avgRiskScore, highRiskCount, uniqueRoutes, fromSupabase: true }
    }
  }

  // Fallback to memory
  const all = memStore()
  if (all.length === 0) {
    return { totalAnalyzed: 0, avgRiskScore: 0, highRiskCount: 0, uniqueRoutes: 0, fromSupabase: false }
  }
  const totalAnalyzed = all.length
  const avgRiskScore = Math.round(all.reduce((s, r) => s + r.riskScore, 0) / totalAnalyzed)
  const highRiskCount = all.filter(r => r.riskLevel === 'High').length
  const uniqueRoutes = new Set(all.map(r => `${r.origin}-${r.destination}`)).size
  return { totalAnalyzed, avgRiskScore, highRiskCount, uniqueRoutes, fromSupabase: false }
}
