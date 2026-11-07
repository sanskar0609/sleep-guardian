import axios from 'axios';
import apiClient from './api';

export const alertService = {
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

  async getAlertById(id) {
    const res = await apiClient.get(`/api/mobile/alerts/${id}`);
    if (res.data?.success && res.data?.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Alert not found');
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

  async getCaretakers() {
    const res = await apiClient.get('/api/mobile/caretakers');
    if (res.data?.success && Array.isArray(res.data?.data)) {
      return res.data.data;
    }
    return [];
  },

  async manageAlert(id, payload) {
    const res = await apiClient.put(`/api/mobile/alerts/${id}/manage`, payload);
    if (res.data?.success && res.data?.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Failed to update alert');
  },

  async probeHealth(targetUrl) {
    try {
      if (targetUrl) {
        const url = targetUrl.replace(/\/+$/, '') + '/api/mobile/health';
        const res = await axios.get(url, { timeout: 5000 });
        return {
          success: res.data?.success ?? true,
          message: res.data?.message || 'Server reachable',
        };
      }
      const res = await apiClient.get('/api/mobile/health');
      return {
        success: res.data?.success ?? true,
        message: res.data?.message || 'Server reachable',
      };
    } catch (e) {
      return {
        success: false,
        message: e?.message || 'Cannot connect to server',
      };
    }
  },

  async registerDevice(payload) {
    const res = await apiClient.post('/api/mobile/devices/register', payload);
    return res.data;
  },

  async sendTestPush(type = 'CRITICAL SAFETY THREAT', severity = 'CRITICAL') {
    const res = await apiClient.post(
      `/api/mobile/test-push?type=${encodeURIComponent(type)}&severity=${encodeURIComponent(severity)}`
    );
    return res.data;
  },
};

