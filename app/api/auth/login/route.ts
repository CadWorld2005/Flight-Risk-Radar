import { NextRequest } from 'next/server'
import { prisma, isDatabaseAvailable } from '@/lib/prisma'
import { supabase, isSupabaseAvailable } from '@/lib/supabase'
import { verifyPassword } from '@/lib/password'
import { signToken } from '@/lib/jwt'
import { AUTH_COOKIE, COOKIE_OPTIONS } from '@/lib/auth'
import { loginSchema } from '@/lib/validations/auth'
import {
  successResponse,
  errorResponse,
  formatZodErrors,
} from '@/lib/api-response'

/** Generic message for failed login — prevents user enumeration. */
const INVALID_CREDENTIALS = 'Invalid email or password'

export async function POST(request: NextRequest) {
  try {
    // ── Parse body ────────────────────────────────────────────────────────
    const body: unknown = await request.json()

    // ── Validate input ────────────────────────────────────────────────────
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(formatZodErrors(parsed.error.issues), 422)
    }

    const { email, password } = parsed.data

    // ── 1. Try Supabase Auth (auth.users — managed by Supabase dashboard) ──
    //    This handles users created via the Supabase Authentication UI.
    if (isSupabaseAvailable() && supabase) {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (!authError && authData.user) {
        const supabaseUser = authData.user
        const role: 'user' | 'admin' =
          (supabaseUser.user_metadata?.role as 'user' | 'admin') ?? 'user'

        const token = signToken({ userId: supabaseUser.id, role })

        const response = successResponse({
          user: { id: supabaseUser.id, email: supabaseUser.email ?? email, role },
        })
        response.cookies.set(AUTH_COOKIE, token, COOKIE_OPTIONS)
        return response
      }
    }

    // ── 2. Fallback: check public.users table (legacy bcrypt flow) ────────
    if (!isSupabaseAvailable() && !isDatabaseAvailable()) {
      return errorResponse('Authentication is disabled (database not configured)', 503)
    }

    let user: { id: string; email: string; passwordHash: string; role: 'user' | 'admin' } | null = null

    if (isSupabaseAvailable() && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('id, email, password_hash, role')
        .eq('email', email)
        .single()

      if (!error && data) {
        user = {
          id: data.id,
          email: data.email,
          passwordHash: data.password_hash,
          role: data.role as 'user' | 'admin',
        }
      }
    }

    if (!user && isDatabaseAvailable() && prisma) {
      const prismaUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, passwordHash: true, role: true },
      })
      if (prismaUser) user = prismaUser
    }

    if (!user) {
      return errorResponse(INVALID_CREDENTIALS, 401)
    }

    const valid = await verifyPassword(password, user.passwordHash)
    if (!valid) {
      return errorResponse(INVALID_CREDENTIALS, 401)
    }

    const token = signToken({ userId: user.id, role: user.role })
    const response = successResponse({
      user: { id: user.id, email: user.email, role: user.role },
    })
    response.cookies.set(AUTH_COOKIE, token, COOKIE_OPTIONS)
    return response
  } catch (error) {
    console.error('[auth/login]', error)
    return errorResponse('Internal server error', 500)
  }
}
