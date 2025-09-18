'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiKeyService } from '../../lib/apiService';

export default function Dashboard() {
  const [apiKeys, setApiKeys] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [copiedKeyId, setCopiedKeyId] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [toastType, setToastType] = useState('success'); // 'success', 'error', 'info'
  const [toastMessage, setToastMessage] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissions: []
  });

  // Fetch API keys from Supabase
  useEffect(() => {
    const fetchApiKeys = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await apiKeyService.getAll();
        
        // Transform data to match component expectations
        const transformedData = data.map(key => ({
          id: key.id,
          name: key.name,
          key: key.key,
          description: key.description,
          permissions: key.permissions || [],
          createdAt: key.created_at ? key.created_at.split('T')[0] : '-',
          lastUsed: key.last_used ? key.last_used.split('T')[0] : '-',
          status: key.status
        }));
        
        setApiKeys(transformedData);
      } catch (err) {
        console.error('Error fetching API keys:', err);
        setError('Failed to load API keys. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchApiKeys();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setError(null);
      
    if (editingKey) {
      // Update existing key
        const updatedKey = await apiKeyService.update(editingKey.id, formData);
        
        // Transform and update local state
        const transformedKey = {
          id: updatedKey.id,
          name: updatedKey.name,
          key: updatedKey.key,
          description: updatedKey.description,
          permissions: updatedKey.permissions || [],
          createdAt: updatedKey.created_at ? updatedKey.created_at.split('T')[0] : '-',
          lastUsed: updatedKey.last_used ? updatedKey.last_used.split('T')[0] : '-',
          status: updatedKey.status
        };
        
      setApiKeys(keys => keys.map(key => 
          key.id === editingKey.id ? transformedKey : key
      ));
    } else {
      // Create new key
        const newKey = await apiKeyService.create(formData);
        
        // Transform and add to local state
        const transformedKey = {
          id: newKey.id,
          name: newKey.name,
          key: newKey.key,
          description: newKey.description,
          permissions: newKey.permissions || [],
          createdAt: newKey.created_at ? newKey.created_at.split('T')[0] : '-',
          lastUsed: newKey.last_used ? newKey.last_used.split('T')[0] : '-',
          status: newKey.status
        };
        
        setApiKeys(keys => [transformedKey, ...keys]);
    }
    
    resetForm();
    setIsModalOpen(false);
      displayToast('success', editingKey ? 'API Key Updated Successfully!' : 'API Key Created Successfully!');
    } catch (err) {
      console.error('Error saving API key:', err);
      console.error('Error details:', {
        message: err.message,
        details: err.details,
        hint: err.hint,
        code: err.code
      });
      setError(editingKey ? `Failed to update API key: ${err.message}` : `Failed to create API key: ${err.message}`);
      displayToast('error', editingKey ? 'Failed to update API key' : 'Failed to create API key');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (key) => {
    setEditingKey(key);
    setFormData({
      name: key.name,
      description: key.description,
      permissions: key.permissions
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (confirm('Are you sure you want to delete this API key?')) {
      try {
        setLoading(true);
        setError(null);
        
        await apiKeyService.delete(id);
      setApiKeys(keys => keys.filter(key => key.id !== id));
        displayToast('error', 'API Key Deleted Successfully!');
      } catch (err) {
        console.error('Error deleting API key:', err);
        setError('Failed to delete API key. Please try again.');
        displayToast('error', 'Failed to delete API key');
      } finally {
        setLoading(false);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      permissions: []
    });
    setEditingKey(null);
  };

  const togglePermission = (permission) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }));
  };

  const displayToast = (type, message) => {
    setToastType(type);
    setToastMessage(message);
    setShowToast(true);
    
    // Hide toast after 3 seconds
    setTimeout(() => {
      setShowToast(false);
    }, 3000);
  };

  const copyToClipboard = async (key, keyId) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKeyId(keyId);
      displayToast('success', 'API Key Copied!');
      
      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopiedKeyId(null);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = key;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setCopiedKeyId(keyId);
        displayToast('success', 'API Key Copied!');
        setTimeout(() => {
          setCopiedKeyId(null);
        }, 2000);
      } catch (fallbackErr) {
        console.error('Fallback copy failed: ', fallbackErr);
        displayToast('error', 'Failed to copy API key');
      }
      document.body.removeChild(textArea);
    }
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortedData = () => {
    if (!sortConfig.key) return apiKeys;

    return [...apiKeys].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      // Handle different data types
      if (sortConfig.key === 'createdAt') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      } else if (sortConfig.key === 'permissions') {
        aValue = aValue.length;
        bValue = bValue.length;
      } else if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }

    if (sortConfig.direction === 'asc') {
      return (
        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
        </svg>
      );
    } else {
      return (
        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
        </svg>
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Link href="/" className="text-gray-600 hover:text-blue-600 mr-4 transition-colors duration-200 p-2 rounded-lg hover:bg-blue-50">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </Link>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                API Key Management
              </h1>
            </div>
            
            {/* Logo */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsModalOpen(true)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create New API Key
              </button>
              
              {/* Logo Design */}
              <div className="relative group">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-700 rounded-2xl shadow-lg flex items-center justify-center transform group-hover:scale-110 transition-all duration-300 group-hover:shadow-2xl group-hover:rotate-3">
                  {/* Key Icon */}
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  
                  {/* Shield Overlay */}
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center shadow-lg">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  
                  {/* Connection Lines */}
                  <div className="absolute inset-0 rounded-2xl border-2 border-white/30 group-hover:border-white/50 transition-all duration-300"></div>
                </div>
                
                {/* Logo Text */}
                <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                  <div className="bg-gray-900 text-white text-xs font-semibold px-2 py-1 rounded-md whitespace-nowrap shadow-lg">
                    <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent font-bold">API</span>Guard
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl shadow-lg">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total API Keys</p>
                <p className="text-3xl font-bold text-gray-900">{apiKeys.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-green-400 to-green-600 rounded-xl shadow-lg">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Keys</p>
                <p className="text-3xl font-bold text-gray-900">
                  {apiKeys.filter(key => key.status === 'active').length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl shadow-lg">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Recently Used</p>
                <p className="text-3xl font-bold text-gray-900">
                  {apiKeys.filter(key => key.lastUsed !== '-').length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-white/20 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-purple-400 to-purple-600 rounded-xl shadow-lg">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Secure</p>
                <p className="text-3xl font-bold text-gray-900">100%</p>
              </div>
            </div>
          </div>
        </div>

        {/* API Keys Table */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
          <div className="px-8 py-6 border-b border-gray-200/50 bg-gradient-to-r from-gray-50 to-blue-50">
            <h2 className="text-xl font-semibold text-gray-800">API Keys</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200/50">
              <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <tr>
                  <th 
                    className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider hover:bg-blue-100/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-2">
                      <span>Name</span>
                      {getSortIcon('name')}
                    </div>
                  </th>
                  <th 
                    className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider hover:bg-blue-100/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => handleSort('key')}
                  >
                    <div className="flex items-center gap-2">
                      <span>API Key</span>
                      {getSortIcon('key')}
                    </div>
                  </th>
                  <th 
                    className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider hover:bg-blue-100/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => handleSort('description')}
                  >
                    <div className="flex items-center gap-2">
                      <span>Description</span>
                      {getSortIcon('description')}
                    </div>
                  </th>
                  <th 
                    className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider hover:bg-blue-100/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => handleSort('permissions')}
                  >
                    <div className="flex items-center gap-2">
                      <span>Permissions</span>
                      {getSortIcon('permissions')}
                    </div>
                  </th>
                  <th 
                    className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider hover:bg-blue-100/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center gap-2">
                      <span>Status</span>
                      {getSortIcon('status')}
                    </div>
                  </th>
                  <th 
                    className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider hover:bg-blue-100/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => handleSort('createdAt')}
                  >
                    <div className="flex items-center gap-2">
                      <span>Created</span>
                      {getSortIcon('createdAt')}
                    </div>
                  </th>
                  <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider hover:bg-blue-100/50 transition-colors duration-200 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <span>Actions</span>
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                      </svg>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white/50 divide-y divide-gray-200/30">
                {getSortedData().map((key, index) => (
                  <tr key={key.id} className="hover:bg-gradient-to-r hover:from-blue-50/80 hover:to-indigo-50/80 transition-all duration-200 group">
                    <td className="px-8 py-6 whitespace-nowrap">
                      <div className="text-sm font-semibold text-gray-900 group-hover:text-blue-700 transition-colors duration-200">{key.name}</div>
                    </td>
                    <td className="px-8 py-6 whitespace-nowrap">
                      <div className="flex items-center">
                        <code className="text-sm bg-gradient-to-r from-gray-100 to-blue-100 px-3 py-2 rounded-lg font-mono border border-gray-200/50 group-hover:from-blue-200 group-hover:to-indigo-200 transition-all duration-200">
                          {key.key.substring(0, 12)}...
                        </code>
                        <button
                          onClick={() => copyToClipboard(key.key, key.id)}
                          className={`ml-3 transition-all duration-200 p-2 rounded-lg relative group ${
                            copiedKeyId === key.id 
                              ? 'text-green-600 bg-green-100' 
                              : 'text-gray-400 hover:text-blue-600 hover:bg-blue-100/50'
                          }`}
                          title={copiedKeyId === key.id ? "Copied!" : "Copy to clipboard"}
                        >
                          {copiedKeyId === key.id ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                          )}
                          
                          {/* Tooltip */}
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
                            {copiedKeyId === key.id ? "Copied!" : "Copy to clipboard"}
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </button>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="text-sm text-gray-700 max-w-xs truncate group-hover:text-gray-900 transition-colors duration-200">{key.description}</div>
                    </td>
                    <td className="px-8 py-6 whitespace-nowrap">
                      <div className="flex gap-2">
                        {key.permissions.map((permission) => (
                          <span
                            key={permission}
                            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 border border-blue-200/50 group-hover:from-blue-200 group-hover:to-indigo-200 transition-all duration-200"
                          >
                            {permission}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-8 py-6 whitespace-nowrap">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                        key.status === 'active' 
                          ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border border-green-200/50' 
                          : 'bg-gradient-to-r from-red-100 to-pink-100 text-red-800 border border-red-200/50'
                      }`}>
                        {key.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 whitespace-nowrap text-sm text-gray-600 group-hover:text-gray-800 transition-colors duration-200">
                      {key.createdAt}
                    </td>
                    <td className="px-8 py-6 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <button
                          onClick={() => handleEdit(key)}
                          className="text-blue-600 hover:text-blue-800 hover:bg-blue-100/50 p-2 rounded-lg transition-all duration-200 group/btn"
                          title="Edit API Key"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          
                          {/* Tooltip */}
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover/btn:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
                            Edit API Key
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </button>
                        
                        <button
                          onClick={() => handleDelete(key.id)}
                          className="text-red-600 hover:text-red-800 hover:bg-red-100/50 p-2 rounded-lg transition-all duration-200 group/btn relative"
                          title="Delete API Key"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          
                          {/* Tooltip */}
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover/btn:opacity-100 transition-opacity duration-200 whitespace-nowrap z-10">
                            Delete API Key
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-8 border w-[500px] shadow-2xl rounded-2xl bg-white/95 backdrop-blur-sm border-white/20">
            <div className="mt-3">
              <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                {editingKey ? 'Edit API Key' : 'Create New API Key'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                    rows="3"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Permissions
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {['read', 'write', 'delete', 'admin'].map((permission) => (
                      <label key={permission} className="flex items-center p-3 rounded-lg border border-gray-200 hover:bg-blue-50 hover:border-blue-300 transition-all duration-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.permissions.includes(permission)}
                          onChange={() => togglePermission(permission)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 focus:ring-2"
                        />
                        <span className="ml-3 text-sm font-medium text-gray-700 capitalize">{permission}</span>
                      </label>
                    ))}
                  </div>
                </div>
                
                {/* Show API Key if editing */}
                {editingKey && (
                  <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-4 border border-gray-200">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      API Key
                    </label>
                    <div className="flex items-center">
                      <code className="flex-1 text-sm bg-white px-3 py-2 rounded-lg font-mono border border-gray-200">
                        {editingKey.key}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(editingKey.key, editingKey.id)}
                        className={`ml-3 transition-all duration-200 p-2 rounded-lg ${
                          copiedKeyId === editingKey.id 
                            ? 'text-green-600 bg-green-100' 
                            : 'text-gray-400 hover:text-blue-600 hover:bg-blue-100'
                        }`}
                        title={copiedKeyId === editingKey.id ? "Copied!" : "Copy to clipboard"}
                      >
                        {copiedKeyId === editingKey.id ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                )}
                
                <div className="flex gap-4 pt-6">
                  <button
                    type="submit"
                    disabled={loading}
                    className={`flex-1 px-6 py-3 rounded-xl transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2 ${
                      loading 
                        ? 'bg-gray-400 text-gray-200 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700'
                    }`}
                  >
                    {loading && (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    )}
                    {loading ? 'Saving...' : (editingKey ? 'Update' : 'Create')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      resetForm();
                    }}
                    className="flex-1 bg-gray-200 text-gray-700 px-6 py-3 rounded-xl hover:bg-gray-300 transition-all duration-200 font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right-full duration-300">
          <div className={`px-6 py-4 rounded-xl shadow-2xl backdrop-blur-sm border ${
            toastType === 'success' 
              ? 'bg-gradient-to-r from-green-500 to-emerald-600 border-green-400/20 text-white' 
              : toastType === 'error'
              ? 'bg-gradient-to-r from-red-500 to-rose-600 border-red-400/20 text-white'
              : 'bg-gradient-to-r from-blue-500 to-indigo-600 border-blue-400/20 text-white'
          }`}>
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0">
                {toastType === 'success' ? (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : toastType === 'error' ? (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">{toastMessage}</p>
                <p className={`text-xs ${
                  toastType === 'success' 
                    ? 'text-green-100' 
                    : toastType === 'error'
                    ? 'text-red-100'
                    : 'text-blue-100'
                }`}>
                  {toastType === 'success' 
                    ? 'Operation completed successfully' 
                    : toastType === 'error'
                    ? 'Please check the details'
                    : 'Information updated'
                  }
                </p>
              </div>
              <button
                onClick={() => setShowToast(false)}
                className={`flex-shrink-0 p-1 rounded-md transition-colors duration-200 ${
                  toastType === 'success' 
                    ? 'text-green-100 hover:text-white hover:bg-green-600/30' 
                    : toastType === 'error'
                    ? 'text-red-100 hover:text-white hover:bg-red-600/30'
                    : 'text-blue-100 hover:text-white hover:bg-blue-600/30'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* Progress bar */}
            <div className={`absolute bottom-0 left-0 h-1 rounded-b-xl overflow-hidden ${
              toastType === 'success' 
                ? 'bg-green-300/30' 
                : toastType === 'error'
                ? 'bg-red-300/30'
                : 'bg-blue-300/30'
            }`}>
              <div className={`h-full animate-pulse rounded-b-xl ${
                toastType === 'success' 
                  ? 'bg-white/40' 
                  : toastType === 'error'
                  ? 'bg-white/40'
                  : 'bg-white/40'
              }`} style={{
                animation: 'progress 3s linear forwards'
              }}></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
