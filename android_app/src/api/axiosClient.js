import axios from 'axios';
import { PreferencesStorage } from '../storage/preferencesStorage';

const apiClient = axios.create({
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    // Dynamic base URL based on selected mode (Local vs Production)
    const baseUrl = await PreferencesStorage.getBaseUrl();
    config.baseURL = baseUrl;

    // Attach JWT token if available
    const token = await PreferencesStorage.getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const msg = error.response.data?.message || `HTTP ${error.response.status}`;
      return Promise.reject(new Error(msg));
    } else if (error.request) {
      return Promise.reject(new Error('Network error. Failed to reach SleepGuardian backend.'));
    }
    return Promise.reject(error);
  }
);

export default apiClient;

