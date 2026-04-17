/**
 * Example: Protected API route using getAuthenticatedUser().
 *
 * GET /api/protected-example
 *
 * This demonstrates the pattern for any API route that requires
 * an authenticated user. Copy this pattern for new protected endpoints.
 */

import { getAuthenticatedUser } from '@/lib/auth'
import { successResponse, errorResponse } from '@/lib/api-response'

export async function GET() {
  // ── Authenticate ──────────────────────────────────────────────────────
  const user = await getAuthenticatedUser()

  if (!user) {
    return errorResponse('Not authenticated', 401)
  }

  // ── Authorise (optional role check) ───────────────────────────────────
  // Uncomment for admin-only routes:
  // if (user.role !== 'admin') {
  //   return errorResponse('Forbidden', 403)
  // }

  // ── Business logic ────────────────────────────────────────────────────
  return successResponse({
    message: 'This is a protected resource',
    userId: user.id,
    email: user.email,
    role: user.role,
  })
}
