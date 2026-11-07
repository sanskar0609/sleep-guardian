import apiClient from './api';
import { storageService } from './storageService';

export const authService = {
  async login(email, password) {
    const res = await apiClient.post('/api/auth/login', { email, password });
    if (res.data?.success && res.data?.data) {
      const data = res.data.data;
      if (data.token) {
        await storageService.setAuthToken(data.token);
      }
      if (data.user) {
        await storageService.setCurrentUser(data.user);
      }
      return data;
    }
    throw new Error(res.data?.message || 'Login failed');
  },

  async getMe() {
    const res = await apiClient.get('/api/auth/me');
    if (res.data?.success && res.data?.data) {
      await storageService.setCurrentUser(res.data.data);
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Failed to fetch current user');
  },

  async logout() {
    // Unregister FCM device token before wiping
    const fcmToken = await storageService.getFcmToken();
    if (fcmToken) {
      try {
        await apiClient.post(`/api/mobile/devices/unregister?fcmToken=${encodeURIComponent(fcmToken)}`);
      } catch {
        // Continue even if unregister API times out
      }
    }
    await storageService.removeAuthToken();
    await storageService.removeCurrentUser();
  },
};

