import { AUTH_COOKIE } from '@/lib/auth'
import { successResponse } from '@/lib/api-response'

export async function POST() {
  const response = successResponse({ message: 'Logged out' })

  // Expire the auth cookie immediately
  response.cookies.set(AUTH_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })

  return response
}
