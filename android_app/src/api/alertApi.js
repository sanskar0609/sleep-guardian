import apiClient from './axiosClient';

export const AlertApi = {
  async getAllAlerts() {
    const res = await apiClient.get('/api/mobile/alerts');
    if (res.data?.success && Array.isArray(res.data?.data)) {
      return res.data.data;
    }
    return [];
  },

  async getActiveAlerts() {
    const res = await apiClient.get('/api/mobile/alerts/active');
    if (res.data?.success && Array.isArray(res.data?.data)) {
      return res.data.data;
    }
    return [];
  },

  async acknowledgeAlert(id) {
    const res = await apiClient.post(`/api/mobile/alerts/${id}/acknowledge`);
    if (res.data?.success && res.data?.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Failed to acknowledge alert');
  },

  async resolveAlert(id) {
    const res = await apiClient.post(`/api/mobile/alerts/${id}/resolve`);
    if (res.data?.success && res.data?.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Failed to resolve alert');
  },
};

