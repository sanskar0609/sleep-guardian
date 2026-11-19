import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { storageService } from '../services/storageService';
import { notificationService } from '../services/notificationService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAuth() {
      try {
        const storedToken = await storageService.getAuthToken();
        const storedUser = await storageService.getCurrentUser();
        if (storedToken) {
          setToken(storedToken);
          setUser(storedUser);
          // Refresh user in background and sync push token
          authService.getMe().then(setUser).catch(() => {});
          notificationService.syncDeviceToken();
        }
      } catch (e) {
        console.warn('Failed loading stored auth:', e);
      } finally {
        setLoading(false);
      }
    }
    loadAuth();
  }, []);

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    setToken(data.token);
    setUser(data.user);
    // Sync FCM token immediately on successful login
    notificationService.syncDeviceToken();
    return data;
  };

  const logout = async () => {
    await authService.logout();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
