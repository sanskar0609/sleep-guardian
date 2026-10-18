import React, { createContext, useState, useEffect } from 'react';
import { authApi } from '../api/authApi';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('sg_token'));
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('sg_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [role, setRole] = useState(localStorage.getItem('sg_role'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Perform initial token validation or user setup
    const storedToken = localStorage.getItem('sg_token');
    const storedRole = localStorage.getItem('sg_role');
    const storedUser = localStorage.getItem('sg_user');

    if (storedToken && storedRole) {
      setToken(storedToken);
      setRole(storedRole);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser({ email: '', name: 'User' });
      }
    } else {
      // Clear anything incomplete
      logout();
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      if (res.success && res.data) {
        const { token: jwtToken, user: userData } = res.data;
        const { role: userRole, email: userEmail, name } = userData || {};

        localStorage.setItem('sg_token', jwtToken);
        localStorage.setItem('sg_role', userRole);
        localStorage.setItem('sg_user', JSON.stringify({ email: userEmail, name }));

        setToken(jwtToken);
        setRole(userRole);
        setUser({ email: userEmail, name });
        return { success: true };
      }
      return { success: false, message: res.message || 'Login failed' };
    } catch (err) {
      let errMsg = 'Unable to connect to SleepGuardian backend.';
      if (err.response) {
        if (err.response.status === 401 || err.response.status === 400) {
          errMsg = err.response.data?.message || 'Invalid email or password.';
        } else if (err.response.status === 500) {
          errMsg = 'Server error. Please try again.';
        }
      }
      return { success: false, message: errMsg };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, role, otp) => {
    setLoading(true);
    try {
      const res = await authApi.register(name, email, password, role, otp);
      if (res.success && res.data) {
        const { token: jwtToken, user: userData } = res.data;
        const { role: userRole, email: userEmail, name: userName } = userData || {};

        if (jwtToken) {
          localStorage.setItem('sg_token', jwtToken);
          localStorage.setItem('sg_role', userRole);
          localStorage.setItem('sg_user', JSON.stringify({ email: userEmail, name: userName }));

          setToken(jwtToken);
          setRole(userRole);
          setUser({ email: userEmail, name: userName });
        }
        return { success: true, message: res.message, data: res.data };
      }
      return { success: false, message: res.message || 'Registration failed' };
    } catch (err) {
      let errMsg = 'Unable to complete registration.';
      if (err.response) {
        errMsg = err.response.data?.message || errMsg;
      }
      return { success: false, message: errMsg };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('sg_token');
    localStorage.removeItem('sg_user');
    localStorage.removeItem('sg_role');
    setToken(null);
    setUser(null);
    setRole(null);
  };

  const value = {
    token,
    user,
    role,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!token,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
