import { createClient } from '@supabase/supabase-js'

// ─── Supabase Client ────────────────────────────────────────────────────────

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('[Supabase] Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY')
}

/**
 * Supabase client for REST API access
 * Works over HTTPS - no direct database connection needed
 */
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

/**
 * Check if Supabase is available
 */
export function isSupabaseAvailable(): boolean {
  return supabase !== null
}

// ─── Database Types ─────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  password_hash: string
  role: 'user' | 'admin'
  created_at: string
  updated_at: string
}
