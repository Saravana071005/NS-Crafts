import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { TOKEN_STORAGE_KEY } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const handleAuthSuccess = (data) => {
    if (data?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    }
    setUser(data?.user || null);
    return data?.user;
  };

  const loginWithGoogle = async (idToken) => {
    const { data } = await api.post('/auth/google', { idToken });
    return handleAuthSuccess(data);
  };

  const sendOtp = async (mobile, fullName) => {
    const { data } = await api.post('/auth/otp/send', { mobile, fullName });
    return data;
  };

  const verifyOtp = async (mobile, otp, fullName) => {
    const { data } = await api.post('/auth/otp/verify', { mobile, otp, fullName });
    return handleAuthSuccess(data);
  };

  const updateProfile = async (payload) => {
    const { data } = await api.put('/auth/me', payload);
    setUser(data.user);
    return data.user;
  };

  const sendPhoneLinkOtp = async (mobile) => {
    const { data } = await api.post('/auth/link-phone/send', { mobile });
    return data;
  };

  const verifyPhoneLinkOtp = async (mobile, otp) => {
    const { data } = await api.post('/auth/link-phone/verify', { mobile, otp });
    setUser(data.user);
    return data.user;
  };

  const linkGoogle = async (idToken) => {
    const { data } = await api.post('/auth/link-google', { idToken });
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        loginWithGoogle,
        sendOtp,
        verifyOtp,
        updateProfile,
        sendPhoneLinkOtp,
        verifyPhoneLinkOtp,
        linkGoogle,
        logout,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
