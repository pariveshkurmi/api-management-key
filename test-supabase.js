// Simple test script to verify Supabase connection
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

console.log('Supabase URL:', supabaseUrl)
console.log('Supabase Key:', supabaseAnonKey ? 'Present' : 'Missing')

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing environment variables!')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Test connection
async function testConnection() {
  try {
    console.log('Testing Supabase connection...')
    
    // Try to fetch from api_keys table
    const { data, error } = await supabase
      .from('api_keys')
      .select('*')
      .limit(1)
    
    if (error) {
      console.error('Supabase error:', error)
    } else {
      console.log('✅ Supabase connection successful!')
      console.log('Sample data:', data)
    }
  } catch (err) {
    console.error('Connection test failed:', err)
  }
}

testConnection()
