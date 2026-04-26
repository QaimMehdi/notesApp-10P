const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

export const authService = {
  async signIn({ email, password }) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to sign in');
      }

      const data = await response.json();
      
      // Store the JWT token in localStorage
      if (data.data?.token) {
        localStorage.setItem('authToken', data.data.token);
      }

      return {
        user: data.data.user || null,
        token: data.data.token || null
      };
    } catch (error) {
      throw error;
    }
  },

  async signUp({ email, password, fullName }) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password, fullName })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create account');
      }

      const data = await response.json();
      
      // Store the JWT token in localStorage
      if (data.data?.token) {
        localStorage.setItem('authToken', data.data.token);
      }

      return {
        user: data.data.user || null,
        token: data.data.token || null
      };
    } catch (error) {
      throw error;
    }
  },

  async signOut() {
    try {
      // Clear the token from localStorage
      localStorage.removeItem('authToken');
    } catch (error) {
      throw error;
    }
  },

  async getProfile() {
    try {
      const token = localStorage.getItem('authToken');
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
