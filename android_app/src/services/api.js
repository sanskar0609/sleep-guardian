import axios from 'axios';
import { environment } from '../config/environment';
import { storageService } from './storageService';

const apiClient = axios.create({
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    // Dynamically retrieve base URL from active server environment
    const baseUrl = await environment.getBaseUrl();
    config.baseURL = baseUrl;

    // Attach JWT token if authenticated
    const token = await storageService.getAuthToken();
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
      const msg = error.response.data?.message || `HTTP ${error.response.status} Error`;
      return Promise.reject(new Error(msg));
    } else if (error.request) {
      return Promise.reject(new Error('Cannot reach SleepGuardian backend. Please verify your Server Configuration.'));
    }
    return Promise.reject(error);
  }
);

export default apiClient;

