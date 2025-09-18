-- Temporarily disable RLS for testing
-- This allows the API to work without authentication

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own api keys" ON api_keys;
DROP POLICY IF EXISTS "Users can insert own api keys" ON api_keys;
DROP POLICY IF EXISTS "Users can update own api keys" ON api_keys;
DROP POLICY IF EXISTS "Users can delete own api keys" ON api_keys;

-- Create new policies that allow all operations for testing
CREATE POLICY "Allow all operations for testing" ON api_keys
    FOR ALL USING (true) WITH CHECK (true);

-- Alternative: You can also disable RLS entirely for testing
-- ALTER TABLE api_keys DISABLE ROW LEVEL SECURITY;
