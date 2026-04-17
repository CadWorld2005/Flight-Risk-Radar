import { NextRequest } from 'next/server'
import { prisma, isDatabaseAvailable } from '@/lib/prisma'
import { supabase, isSupabaseAvailable } from '@/lib/supabase'
import { hashPassword } from '@/lib/password'
import { signToken } from '@/lib/jwt'
import { AUTH_COOKIE, COOKIE_OPTIONS } from '@/lib/auth'
import { registerSchema } from '@/lib/validations/auth'
import {
  successResponse,
  errorResponse,
  formatZodErrors,
} from '@/lib/api-response'

export async function POST(request: NextRequest) {
  try {
    // ── Check database availability ───────────────────────────────────────
    if (!isSupabaseAvailable() && !isDatabaseAvailable()) {
      return errorResponse('Registration is disabled (database not configured)', 503)
    }

    // ── Parse body ────────────────────────────────────────────────────────
    const body: unknown = await request.json()

    // ── Validate input ────────────────────────────────────────────────────
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(formatZodErrors(parsed.error.issues), 422)
    }

    const { email, password } = parsed.data

    // ── Check for existing user ───────────────────────────────────────────
    let existing = false

    if (isSupabaseAvailable() && supabase) {
      const { data } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .single()
      existing = !!data
    }

    if (!existing && isDatabaseAvailable() && prisma) {
      const prismaUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      })
      existing = !!prismaUser
    }

    if (existing) {
      // Intentionally vague to prevent user enumeration
      return errorResponse('Unable to create account with that email', 409)
    }

    // ── Create user ───────────────────────────────────────────────────────
    const passwordHash = await hashPassword(password)
    let user: { id: string; email: string; role: 'user' | 'admin'; createdAt: string } | null = null

    // Try Supabase first
    if (isSupabaseAvailable() && supabase) {
      const { data, error } = await supabase
        .from('users')
        .insert({
          email,
          password_hash: passwordHash,
          role: 'user',
        })
        .select('id, email, role, created_at')
        .single()

      if (!error && data) {
        user = {
          id: data.id,
          email: data.email,
          role: data.role as 'user' | 'admin',
          createdAt: data.created_at,
        }
      }
    }

    // Fallback to Prisma
    if (!user && isDatabaseAvailable() && prisma) {
      const prismaUser = await prisma.user.create({
        data: {
          email,
          passwordHash,
          role: 'user',
        },
        select: {
          id: true,
          email: true,
          role: true,
          createdAt: true,
        },
      })
      user = {
        id: prismaUser.id,
        email: prismaUser.email,
        role: prismaUser.role,
        createdAt: prismaUser.createdAt.toISOString(),
      }
    }

    if (!user) {
      return errorResponse('Failed to create user', 500)
    }

    // ── Issue JWT ─────────────────────────────────────────────────────────
    const token = signToken({ userId: user.id, role: user.role })

    const response = successResponse(
      {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
      },
      201,
    )

    response.cookies.set(AUTH_COOKIE, token, COOKIE_OPTIONS)

    return response
  } catch (error) {
    console.error('[auth/register]', error)
    return errorResponse('Internal server error', 500)
  }
}
