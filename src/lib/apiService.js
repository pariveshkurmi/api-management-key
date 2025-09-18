import { supabase } from './supabase'

// Helper function to handle Supabase errors
const handleSupabaseError = (error, operation) => {
  console.error(`Supabase ${operation} error:`, error);
  
  // If error is empty object, it's likely an RLS issue
  if (error && Object.keys(error).length === 0) {
    return new Error('Database access denied. Please check Row Level Security policies.');
  }
  
  // Return the original error with more context
  return new Error(error.message || `Failed to ${operation}`);
};

// API Keys table operations
export const apiKeyService = {
  // Get all API keys
  async getAll() {
    const { data, error } = await supabase
      .from('api_keys')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      throw handleSupabaseError(error, 'fetch API keys');
    }
    return data
  },

  // Get single API key by ID
  async getById(id) {
    const { data, error } = await supabase
      .from('api_keys')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) throw error
    return data
  },

  // Create new API key
  async create(apiKeyData) {
    const { data, error } = await supabase
      .from('api_keys')
      .insert([{
        name: apiKeyData.name,
        description: apiKeyData.description,
        permissions: apiKeyData.permissions,
        key: `pk_${Math.random().toString(36).substr(2, 9)}`,
        status: 'active',
        user_id: null, // For now, we'll use null since we don't have auth
        created_at: new Date().toISOString(),
        last_used: null
      }])
      .select()
    
    if (error) {
      throw handleSupabaseError(error, 'create API key');
    }
    return data[0]
  },

  // Update API key
  async update(id, apiKeyData) {
    const { data, error } = await supabase
      .from('api_keys')
      .update({
        name: apiKeyData.name,
        description: apiKeyData.description,
        permissions: apiKeyData.permissions,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
    
    if (error) {
      throw handleSupabaseError(error, 'update API key');
    }
    return data[0]
  },

  // Delete API key
  async delete(id) {
    const { error } = await supabase
      .from('api_keys')
      .delete()
      .eq('id', id)
    
    if (error) {
      throw handleSupabaseError(error, 'delete API key');
    }
    return true
  },

  // Toggle API key status
  async toggleStatus(id, status) {
    const { data, error } = await supabase
      .from('api_keys')
      .update({ 
        status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
    
    if (error) throw error
    return data[0]
  },

  // Update last used timestamp
  async updateLastUsed(id) {
    const { error } = await supabase
      .from('api_keys')
      .update({ 
        last_used: new Date().toISOString()
      })
      .eq('id', id)
    
    if (error) throw error
    return true
  }
}

// Analytics and statistics
export const analyticsService = {
  // Get dashboard statistics
  async getStats() {
    const { data: totalKeys, error: totalError } = await supabase
      .from('api_keys')
      .select('id', { count: 'exact' })
    
    if (totalError) throw totalError

    const { data: activeKeys, error: activeError } = await supabase
      .from('api_keys')
      .select('id', { count: 'exact' })
      .eq('status', 'active')
    
    if (activeError) throw activeError

    const { data: recentKeys, error: recentError } = await supabase
      .from('api_keys')
      .select('id', { count: 'exact' })
      .not('last_used', 'is', null)
    
    if (recentError) throw recentError

    return {
      total: totalKeys.length,
      active: activeKeys.length,
      recentlyUsed: recentKeys.length,
      secure: 100
    }
  }
}
