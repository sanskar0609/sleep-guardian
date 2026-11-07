import axios from 'axios';
import apiClient from './axiosClient';

export const DeviceApi = {
  async probeHealth(targetUrl) {
    try {
      if (targetUrl) {
        const url = targetUrl.replace(/\/+$/, '') + '/api/mobile/health';
        const res = await axios.get(url, { timeout: 6000 });
        return {
          success: res.data?.success ?? true,
          message: res.data?.message || 'Backend reached successfully',
        };
      }
      const res = await apiClient.get('/api/mobile/health');
      return {
        success: res.data?.success ?? true,
        message: res.data?.message || 'Backend reached successfully',
      };
    } catch (e) {
      return {
        success: false,
        message: e?.message || 'Failed to reach server',
      };
    }
  },

  async registerDevice(payload) {
    await apiClient.post('/api/mobile/devices/register', payload);
  },

  async unregisterDevice(fcmToken) {
    await apiClient.post(`/api/mobile/devices/unregister?fcmToken=${encodeURIComponent(fcmToken)}`);
  },

  async sendTestPush(type = 'LOUD BUZZER TEST', severity = 'CRITICAL') {
    const res = await apiClient.post(`/api/mobile/test-push?type=${encodeURIComponent(type)}&severity=${encodeURIComponent(severity)}`);
    return res.data;
  },
};

