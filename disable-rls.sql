-- Disable Row Level Security for api_keys table
-- This will allow all operations without authentication

ALTER TABLE api_keys DISABLE ROW LEVEL SECURITY;
