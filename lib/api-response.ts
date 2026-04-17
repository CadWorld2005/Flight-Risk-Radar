import { NextResponse } from 'next/server'

// ─── Standardized API Responses ─────────────────────────────────────────────

interface SuccessResponse<T = unknown> {
  success: true
  data: T
}

interface ErrorResponse {
  success: false
  error: string
}

type ApiResponse<T = unknown> = SuccessResponse<T> | ErrorResponse

export function successResponse<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ success: true, data }, { status })
}

export function errorResponse(
  error: string,
  status = 400,
): NextResponse<ApiResponse<never>> {
  return NextResponse.json({ success: false, error }, { status })
}

/**
 * Format Zod validation errors into a single human-readable string.
 */
export function formatZodErrors(
  issues: { path: PropertyKey[]; message: string }[],
): string {
  return issues
    .map((i) => {
      const field = i.path.map(String).join('.')
      return field ? `${field}: ${i.message}` : i.message
    })
    .join('; ')
}
