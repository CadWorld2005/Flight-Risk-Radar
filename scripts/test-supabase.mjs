/**
 * Test Supabase connection and check table setup
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase environment variables!');
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('   NEXT_PUBLIC_SUPABASE_ANON_KEY:', supabaseAnonKey ? '✓' : '✗');
  process.exit(1);
}

console.log('🔍 Testing Supabase connection...');
console.log('URL:', supabaseUrl);
console.log('Key:', supabaseAnonKey.substring(0, 20) + '...');

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testConnection() {
  try {
    // Test 1: Check if users table exists
    console.log('\n📋 Test 1: Check users table...');
    const { data, error } = await supabase
      .from('users')
      .select('id, email, role')
      .limit(5);

    if (error) {
      console.error('❌ Error querying users table:', error.message);
      console.error('   Code:', error.code);
      console.error('   Details:', error.details || 'None');
      console.error('   Hint:', error.hint || 'None');
      
      if (error.code === '42P01') {
        console.log('\n💡 Table does not exist! You need to create it.');
        console.log('   1. Open: https://rqgsnueqtbtsynvqbtml.supabase.co');
        console.log('   2. Go to: SQL Editor');
        console.log('   3. Run: supabase-schema.sql');
      } else if (error.code === 'PGRST116') {
        console.log('\n💡 Table exists but has no permissions or is empty');
        console.log('   This is normal if RLS is enabled and no users exist yet');
      }
      return false;
    }

    console.log('✅ Users table exists and is readable!');
    console.log('   Found', data?.length || 0, 'users');
    if (data && data.length > 0) {
      data.forEach(user => {
        console.log(`   - ${user.email} (${user.role})`);
      });
    } else {
      console.log('   (No users found - table is empty)');
    }

    return true;
  } catch (err) {
    console.error('❌ Unexpected error:', err.message || err);
    return false;
  }
}

testConnection().then(success => {
  if (success) {
    console.log('\n✅ Supabase connection successful!');
    console.log('\n📝 Next steps:');
    console.log('   - Try logging in: POST /api/auth/login');
    console.log('   - Or register: POST /api/auth/register');
    process.exit(0);
  } else {
    console.log('\n❌ Supabase connection failed!');
    console.log('\n📝 To fix this:');
    console.log('   1. Open Supabase Dashboard: https://rqgsnueqtbtsynvqbtml.supabase.co');
    console.log('   2. Go to SQL Editor (left sidebar)');
    console.log('   3. Copy contents of supabase-schema.sql');
    console.log('   4. Paste and run in SQL Editor');
    console.log('   5. Run this test again');
    process.exit(1);
  }
});
