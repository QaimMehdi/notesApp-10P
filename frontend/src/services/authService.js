import { supabase } from '../utils/supabaseClient.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

const syncAuthToken = async () => {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  const token = data.session?.access_token || '';

  if (token) {
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('authToken');
  }

  return token;
};

export const authService = {
  async signIn({ email, password }) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        throw new Error(error.message || 'Failed to sign in');
      }

      const token = await syncAuthToken();
      const profile = await this.getProfile();

      return {
        user: profile || data.user || null,
        token
      };
    } catch (error) {
      throw error;
    }
  },

  async signUp({ email, password, fullName }) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName.trim()
          }
        }
      });

      if (error) {
        throw new Error(error.message || 'Failed to create account');
      }

      const token = await syncAuthToken();

      return {
        user: data.user || null,
        token: token || data.session?.access_token || null,
        requiresVerification: !data.session
      };
    } catch (error) {
      throw error;
    }
  },

  async signOut() {
    try {
      await supabase.auth.signOut();
      localStorage.removeItem('authToken');
    } catch (error) {
      throw error;
    }
  },

  async getProfile() {
    try {
      const token = await syncAuthToken();
      if (!token) {
        throw new Error('authorization token is required');
      }

      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch profile');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      throw error;
    }
  }
};
