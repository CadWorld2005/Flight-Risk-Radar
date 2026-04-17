import { PrismaClient } from '@/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | null | undefined
}

/**
 * Extract the direct TCP Postgres URL from a prisma+postgres:// URL.
 * The `prisma dev` proxy embeds the real connection string as a base64-encoded
 * JSON payload inside the `api_key` query parameter.
 */
function resolveConnectionString(databaseUrl: string): string {
  // If it's already a postgres:// URL, use it directly
  if (databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://')) {
    return databaseUrl
  }

  // prisma+postgres:// URL → decode the embedded direct URL
  try {
    const url = new URL(databaseUrl.replace('prisma+postgres://', 'http://'))
    const apiKey = url.searchParams.get('api_key')
    if (!apiKey) throw new Error('No api_key found')

    const decoded = JSON.parse(
      Buffer.from(apiKey.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8'),
    ) as { databaseUrl: string }

    return decoded.databaseUrl
  } catch {
    throw new Error(
      'DATABASE_URL must be a valid postgres:// or prisma+postgres:// connection string',
    )
  }
}

function createPrismaClient(): PrismaClient | null {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.warn('⚠️  DATABASE_URL not configured - running without database (auth/saved trips disabled)')
    return null
  }

  try {
    const connectionString = resolveConnectionString(databaseUrl)
    const adapter = new PrismaPg({ connectionString })
    return new PrismaClient({ adapter })
  } catch (error) {
    console.error('Failed to initialize Prisma:', error)
    return null
  }
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

/**
 * Check if database is available
 */
export function isDatabaseAvailable(): boolean {
  return prisma !== null
}
