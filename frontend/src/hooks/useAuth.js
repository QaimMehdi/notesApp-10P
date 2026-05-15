import { useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService.js';

export const useAuth = (navigate, ROUTE_LOGIN, ROUTE_DASHBOARD) => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const validateToken = useCallback(async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      setAuthLoading(false);
      navigate(ROUTE_LOGIN);
      return;
    }

    setAuthError('');
    setAuthLoading(true);

    try {
      const profile = await authService.getProfile();
      setUser(profile);
      navigate(ROUTE_DASHBOARD);
    } catch (error) {
      localStorage.removeItem('authToken');
      setUser(null);
      setAuthError(error.message);
      navigate(ROUTE_LOGIN);
    } finally {
      setAuthLoading(false);
    }
  }, [navigate, ROUTE_LOGIN, ROUTE_DASHBOARD]);

  useEffect(() => {
    validateToken();
  }, [validateToken]);

  const signOut = useCallback(async () => {
    try {
      await authService.signOut();
      setUser(null);
      return true;
    } catch (error) {
      setAuthError(error.message);
      return false;
    }
  }, []);

  return {
    user,
    setUser,
    authLoading,
    authError,
    signOut,
    validateToken
  };
};
