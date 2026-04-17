#!/usr/bin/env tsx
/**
 * Test Supabase connection and create tables
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

console.log('🔍 Testing Supabase connection...')
console.log('URL:', supabaseUrl)
console.log('Key:', supabaseAnonKey.substring(0, 20) + '...')

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testConnection() {
  try {
    // Test 1: Check if users table exists
    console.log('\n📋 Test 1: Check users table...')
    const { data, error } = await supabase
      .from('users')
      .select('id, email, role')
      .limit(1)

    if (error) {
      console.error('❌ Error querying users table:', error.message)
      console.error('   Code:', error.code)
      console.error('   Details:', error.details)
      console.error('   Hint:', error.hint)
      
      if (error.code === '42P01') {
        console.log('\n💡 Table does not exist! You need to create it.')
        console.log('   Run the SQL from supabase-schema.sql in Supabase Dashboard > SQL Editor')
      }
      return false
    }

    console.log('✅ Users table exists!')
    console.log('   Found', data?.length || 0, 'users')
    if (data && data.length > 0) {
      console.log('   Users:', data.map(u => `${u.email} (${u.role})`).join(', '))
    }

    // Test 2: Try to insert a test row
    console.log('\n📋 Test 2: Check write permissions...')
    const testEmail = `test-${Date.now()}@example.com`
    const { error: insertError } = await supabase
      .from('users')
      .insert({
        email: testEmail,
        password_hash: '$2b$10$dummy',
        role: 'user',
      })

    if (insertError) {
      console.error('⚠️  Cannot insert (this is normal if RLS is enabled):', insertError.message)
    } else {
      console.log('✅ Write permission works (test user created)')
      // Clean up
      await supabase.from('users').delete().eq('email', testEmail)
    }

    return true
  } catch (err) {
    console.error('❌ Unexpected error:', err)
    return false
  }
}

testConnection().then(success => {
  if (success) {
    console.log('\n✅ Supabase connection successful!')
    process.exit(0)
  } else {
    console.log('\n❌ Supabase connection failed!')
    console.log('\n📝 Next steps:')
    console.log('   1. Open https://rqgsnueqtbtsynvqbtml.supabase.co')
    console.log('   2. Go to SQL Editor')
    console.log('   3. Run the SQL from supabase-schema.sql')
    console.log('   4. Try this test again')
    process.exit(1)
  }
})
