import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, setUnauthorizedHandler } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch('/api/auth/me', { skipAuthRedirect: true });
      setUser(data.user || null);
      return data.user || null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });
    refreshUser().finally(() => setAuthLoading(false));
  }, [refreshUser]);

  const login = async (email, password) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      skipAuthRedirect: true
    });
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: payload,
      skipAuthRedirect: true
    });
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST', skipAuthRedirect: true });
    } finally {
      setUser(null);
    }
  };

  const updateProfile = async (payload) => {
    const data = await apiFetch('/api/auth/profile', {
      method: 'PATCH',
      body: payload
    });
    setUser(data.user);
    return data.user;
  };

  const changePassword = async (currentPassword, newPassword) => {
    return apiFetch('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword }
    });
  };

  const updateUserSubjects = (subjects) => {
    setUser((prev) => (prev ? { ...prev, subjects } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        changePassword,
        updateUserSubjects
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
