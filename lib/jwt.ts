import jwt from 'jsonwebtoken'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface JwtPayload {
  /** User UUID */
  userId: string
  /** User role */
  role: 'user' | 'admin'
}

interface DecodedToken extends JwtPayload {
  iat: number
  exp: number
}

// ─── Config ─────────────────────────────────────────────────────────────────

const JWT_SECRET = (): string => {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error(
      'JWT_SECRET must be defined in environment variables and be at least 32 characters.',
    )
  }
  return secret
}

const TOKEN_EXPIRY = '7d' as const

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Sign a JWT containing the userId and role.
 * Uses HS256 algorithm with a 7-day expiration.
 */
export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET(), {
    algorithm: 'HS256',
    expiresIn: TOKEN_EXPIRY,
  })
}

/**
 * Verify and decode a JWT.
 * Returns the decoded payload on success, or `null` on any failure
 * (expired, malformed, wrong signature, etc.).
 */
export function verifyToken(token: string): DecodedToken | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET(), {
      algorithms: ['HS256'],
    })
    return decoded as DecodedToken
  } catch {
    return null
  }
}
