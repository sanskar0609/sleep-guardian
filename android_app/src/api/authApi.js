import apiClient from './axiosClient';

export const AuthApi = {
  async login(email, password) {
    const res = await apiClient.post('/api/auth/login', { email, password });
    if (res.data?.success && res.data?.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Login failed');
  },

  async getMe() {
    const res = await apiClient.get('/api/auth/me');
    if (res.data?.success && res.data?.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Failed to fetch current user');
  },
};

