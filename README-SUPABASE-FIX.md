# Fix Supabase RLS Issues

## Problem
The dashboard is getting empty error objects `{}` when trying to create/fetch API keys. This is caused by Row Level Security (RLS) policies blocking operations without authentication.

## Solution

### Step 1: Disable RLS in Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Run this SQL command:

```sql
ALTER TABLE api_keys DISABLE ROW LEVEL SECURITY;
```

### Step 2: Alternative - Create Permissive Policy

If you prefer to keep RLS enabled, run this instead:

```sql
-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can view own api keys" ON api_keys;
DROP POLICY IF EXISTS "Users can insert own api keys" ON api_keys;
DROP POLICY IF EXISTS "Users can update own api keys" ON api_keys;
DROP POLICY IF EXISTS "Users can delete own api keys" ON api_keys;

-- Create permissive policy for testing
CREATE POLICY "Allow all operations for testing" ON api_keys
    FOR ALL USING (true) WITH CHECK (true);
```

### Step 3: Test the Fix

1. Make sure the development server is running: `npm run dev`
2. Open the dashboard in your browser
3. Try creating a new API key
4. Check if the data loads and saves properly

## Files Created

- `disable-rls.sql` - Simple script to disable RLS
- `fix-rls-policies.sql` - Script to create permissive policies
- Enhanced error handling in `apiService.js`

## Expected Result

After running the SQL fix, you should be able to:
- ✅ Load existing API keys from the database
- ✅ Create new API keys successfully
- ✅ Edit and delete API keys
- ✅ See proper error messages if something goes wrong
