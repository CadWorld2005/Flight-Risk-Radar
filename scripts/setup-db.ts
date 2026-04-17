#!/usr/bin/env node
/**
 * scripts/setup-db.ts
 *
 * Creates the flight_analyses table in Supabase.
 *
 * Usage:
 *   npx tsx scripts/setup-db.ts
 *
 * Alternatively, paste supabase/migrations/001_flight_analyses.sql
 * into the Supabase SQL Editor:
 * https://supabase.com/dashboard/project/rqgsnueqtbtsynvqbtml/sql/new
 */

import { readFileSync } from 'fs'
import { join } from 'path'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://rqgsnueqtbtsynvqbtml.supabase.co'
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

async function run() {
  const sql = readFileSync(
    join(process.cwd(), 'supabase/migrations/001_flight_analyses.sql'),
    'utf8',
  )

  console.log('📦 Attempting to create flight_analyses table via Supabase REST...')
  console.log()

  // Supabase Management API requires a Personal Access Token (PAT)
  // Get yours at: https://supabase.com/dashboard/account/tokens
  const mgmtToken = process.env.SUPABASE_MANAGEMENT_TOKEN
  if (!mgmtToken) {
    console.log('⚠️  SUPABASE_MANAGEMENT_TOKEN not set.')
    console.log()
    console.log('To create the table automatically, set this env var:')
    console.log('  export SUPABASE_MANAGEMENT_TOKEN=your_pat_here')
    console.log('  npx tsx scripts/setup-db.ts')
    console.log()
    console.log('Or paste the SQL into the Supabase SQL Editor:')
    console.log('  https://supabase.com/dashboard/project/rqgsnueqtbtsynvqbtml/sql/new')
    console.log()
    console.log('SQL to run:')
    console.log('─'.repeat(60))
    console.log(sql)
    console.log('─'.repeat(60))
    return
  }

  const projectRef = SUPABASE_URL.replace('https://', '').split('.')[0]

  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${mgmtToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  })

  if (res.ok) {
    console.log('✅ flight_analyses table created successfully!')
    console.log()
    console.log('The dashboard will now persist flight analyses across restarts.')
  } else {
    const body = await res.text()
    console.error(`❌ Failed: HTTP ${res.status}`)
    console.error(body)
    console.log()
    console.log('Paste the SQL manually into:')
    console.log('https://supabase.com/dashboard/project/rqgsnueqtbtsynvqbtml/sql/new')
  }
}

run().catch(console.error)
