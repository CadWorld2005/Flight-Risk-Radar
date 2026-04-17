-- ============================================
-- CREATE DEMO USER (Run in Supabase SQL Editor)
-- ============================================
-- This SQL creates a user and sets up proper RLS policies
-- Email: demo@flightriskradar.com
-- Password: demo1234

-- Step 1: Temporarily disable RLS to allow insert
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Step 2: Delete any old test users
DELETE FROM users WHERE email IN ('demo@travelguardian.ai', 'demo@flightriskradar.com');

-- Step 3: Insert new demo user
-- Password hash is for: demo1234
INSERT INTO users (email, password_hash, role, created_at, updated_at)
VALUES (
  'demo@flightriskradar.com',
  '$2b$10$qJYW8yKxDHZQZLx5vGxfxOjU9K.WH6Vt7xqHHVQZz/E1Y5jGEJm8.',
  'user',
  NOW(),
  NOW()
);

-- Step 4: Drop old restrictive policies
DROP POLICY IF EXISTS "Users can view their own data" ON users;
DROP POLICY IF EXISTS "Allow registration" ON users;

-- Step 5: Create new policies that allow login
-- This policy allows the backend to SELECT users for authentication
CREATE POLICY "Allow select for authentication"
  ON users
  FOR SELECT
  USING (true);

-- This policy allows new user registration
CREATE POLICY "Allow insert for registration"
  ON users
  FOR INSERT
  WITH CHECK (true);

-- Step 6: Re-enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Step 7: Verify user was created and is readable
SELECT id, email, role, created_at 
FROM users 
WHERE email = 'demo@flightriskradar.com';

-- Expected output: 1 row showing the demo user
