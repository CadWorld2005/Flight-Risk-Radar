/**
 * Edge-compatible JWT verification using the Web Crypto API.
 *
 * This module is safe to import in Next.js middleware (Edge Runtime).
 * It only verifies tokens — signing should use lib/jwt.ts (Node runtime).
 */

export interface JwtPayload {
  userId: string
  role: 'user' | 'admin'
}

interface DecodedToken extends JwtPayload {
  iat: number
  exp: number
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function base64UrlDecode(str: string): Uint8Array {
  // Convert base64url to base64
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function hmacVerify(
  secret: string,
  data: string,
  signature: Uint8Array,
): Promise<boolean> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  return crypto.subtle.verify('HMAC', key, signature.buffer as ArrayBuffer, encoder.encode(data))
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Verify a JWT in Edge Runtime using Web Crypto API.
 * Returns the decoded payload or `null` if invalid/expired.
 */
export async function verifyTokenEdge(token: string): Promise<DecodedToken | null> {
  try {
    const secret = process.env.JWT_SECRET
    if (!secret) return null

    const parts = token.split('.')
    if (parts.length !== 3) return null

    const [headerB64, payloadB64, signatureB64] = parts

    // Verify signature
    const signature = base64UrlDecode(signatureB64)
    const valid = await hmacVerify(secret, `${headerB64}.${payloadB64}`, signature)
    if (!valid) return null

    // Decode header and check algorithm
    const header = JSON.parse(new TextDecoder().decode(base64UrlDecode(headerB64))) as {
      alg: string
      typ?: string
    }
    if (header.alg !== 'HS256') return null

    // Decode payload
    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payloadB64)),
    ) as DecodedToken

    // Check expiration
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null
    }

    // Validate expected fields
    if (!payload.userId || !payload.role) return null

    return payload
  } catch {
    return null
  }
}
