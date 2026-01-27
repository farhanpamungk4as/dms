'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import  API_CONFIG  from '@/lib/config/api-config'
import apiClient from '@/lib/config/interceptor';

interface User {
  id?: number;        
  username: string;   
  name?: string;      
  role?: string;      
  token?: string;     
}

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null
  });
  
  const router = useRouter();

//   const checkAuth = useCallback(async () => {
//     try {
//       const response = await fetch('/api/auth/me', {
//         credentials: 'include'
//       });

//       if (response.ok) {
//         const data = await response.json();
//         setState({
//           user: data.user,
//           loading: false,
//           error: null
//         });
//         return data.user;
//       } else {
//         setState({
//           user: null,
//           loading: false,
//           error: null
//         });
//         return null;
//       }
//     } catch (error) {
//       setState({
//         user: null,
//         loading: false,
//         error: 'Failed to check authentication'
//       });
//       return null;
//     }
//   }, []);
  
const login = async (username: string, password: string) => {
  setState(prev => ({ ...prev, loading: true, error: null }));

  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/v1/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });

    const responseText = await response.text();
    const data = JSON.parse(responseText);

    if (response.ok) {
    const userData: User = {
      username: data.data.username,
      name: data.data.username, 
      role: 'user', 
      token: data.data.token
    };

      // ✅ Fix 2: Simpan token ke cookie untuk middleware
      document.cookie = `auth-token=${data.data.token}; path=/; max-age=86400; SameSite=Lax`;
      setState({
        user: userData,  // ✅ Simpan user data yang benar
        loading: false,
        error: null
      });
      
      return { success: true, user: userData };
    } else {
      setState(prev => ({
        ...prev,
        loading: false,
        error: data.message || 'Login failed'
      }));
      return { success: false, error: data.message };
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Network error occurred';
    setState(prev => ({
      ...prev,
      loading: false,
      error: errorMessage
    }));
    return { success: false, error: errorMessage };
  }
};

const logout = async () => {
  try {
    const response = await apiClient.post(`${API_CONFIG.BASE_URL}/api/v1/logout`)
    if (response.data.status === "success") {
      return {success: true}
    }
  } catch (error) {
  }
};


  return {
    ...state,
    login,
    logout,
    // checkAuth,
    isAuthenticated: !!state.user,
    isAdmin: state.user?.role === 'admin'
  };
}