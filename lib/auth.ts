import { cookies } from 'next/headers'
import { verifyToken, type JwtPayload } from '@/lib/jwt'
import { prisma } from '@/lib/prisma'
import { supabase, isSupabaseAvailable, type User as SupabaseUser } from '@/lib/supabase'

// ─── Cookie config ──────────────────────────────────────────────────────────

export const AUTH_COOKIE = 'auth_token' as const

const IS_PRODUCTION = process.env.NODE_ENV === 'production'

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: IS_PRODUCTION,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
}

// ─── Types ──────────────────────────────────────────────────────────────────

export interface AuthenticatedUser {
  id: string
  email: string
  role: 'user' | 'admin'
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Read the auth cookie, verify the JWT, and fetch the user from the database.
 * Returns the authenticated user or `null` if unauthenticated / token invalid.
 *
 * Use this inside **server components** and **API route handlers**.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE)?.value

    if (!token) {
      // No token - check if we should return demo user
      if (!isSupabaseAvailable() && !process.env.DATABASE_URL) {
        console.log('[Auth] Demo mode active - returning mock user')
        return {
          id: 'demo-user',
          email: 'demo@flightriskradar.com',
          role: 'user',
        }
      }
      return null
    }

    const payload = verifyToken(token)
    if (!payload) return null

    // Try Supabase public.users first
    if (isSupabaseAvailable() && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('id, email, role')
        .eq('id', payload.userId)
        .single()

      if (!error && data) {
        return {
          id: data.id,
          email: data.email,
          role: data.role as 'user' | 'admin',
        }
      }
    }

    // Fallback to Prisma if available
    if (prisma) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { id: true, email: true, role: true },
      })

      if (user) {
        return {
          id: user.id,
          email: user.email,
          role: user.role,
        }
      }
    }

    // If the JWT is valid but the user isn't in public.users / Prisma,
    // they are a Supabase Auth user (auth.users). Trust the signed token.
    if (payload.userId) {
      return {
        id: payload.userId,
        email: '',   // email not stored in our JWT; fetch from Supabase Auth if needed
        role: (payload.role as 'user' | 'admin') ?? 'user',
      }
    }

    return null
  } catch (error) {
    console.error('[Auth] Error fetching user:', error)
    return null
  }
}

/**
 * Lightweight JWT-only verification (no DB round-trip).
 * Suitable for middleware where Prisma is unavailable.
 */
export function verifyAuthToken(token: string): JwtPayload | null {
  return verifyToken(token)
}
