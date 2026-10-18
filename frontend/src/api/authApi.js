import api from './axios';

export const authApi = {
  login: async (email, password) => {
    const response = await api.post('/api/auth/login', { email, password });
    return response.data;
  },
  
  sendOtp: async (name, email, role) => {
    const response = await api.post('/api/auth/send-otp', { name, email, role });
    return response.data;
  },

  register: async (name, email, password, role, otp) => {
    const response = await api.post('/api/auth/register', { name, email, password, role, otp });
    return response.data;
  }
};
