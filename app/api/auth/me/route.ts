import { getAuthenticatedUser } from '@/lib/auth'
import { successResponse, errorResponse } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthenticatedUser()

  if (!user) {
    return errorResponse('Not authenticated', 401)
  }

  return successResponse({ user })
}
