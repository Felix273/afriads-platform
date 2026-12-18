// src/contexts/AuthContext.js
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';
import { isAdminDomain } from '../utils/domain';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (token && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        if (isAdminDomain() && parsedUser?.user_type !== 'admin') {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        } else {
          setUser(parsedUser);
        }
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await authAPI.login({ email, password });
      const { user, token } = response.data.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);

      return { success: true, user };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed'
      };
    }
  };

  const adminLogin = async (email, password) => {
    try {
      const response = await authAPI.adminLogin({ email, password });
      const { user, token } = response.data.data;

      if (user?.user_type !== 'admin') {
        return {
          success: false,
          message: 'Access denied. Admin account required.'
        };
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);

      return { success: true, user };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Admin login failed'
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData);
      const { user, token } = response.data.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);

      return { success: true, user };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed'
      };
    }
  };

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const response = await authAPI.getProfile();
      const fresh = response.data.data;
      const saved = JSON.parse(localStorage.getItem('user') || '{}');
      const merged = { ...saved, ...fresh };
      if (isAdminDomain() && merged?.user_type !== 'admin') {
        logout();
        return;
      }
      localStorage.setItem('user', JSON.stringify(merged));
      setUser(merged);
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  }, [logout]);

  const value = {
    user,
    loading,
    login,
    adminLogin,
    register,
    logout,
    refreshUser,
    isAuthenticated: !!user,
    isAdvertiser: user?.user_type === 'advertiser',
    isPublisher: user?.user_type === 'publisher',
    isAdmin: user?.user_type === 'admin'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
