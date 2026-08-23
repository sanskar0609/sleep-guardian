import api from './axios';

export const authApi = {
  login: async (email, password) => {
    const response = await api.post('/api/auth/login', { email, password });
    return response.data;
  },
  
  register: async (name, email, password, role) => {
    const response = await api.post('/api/auth/register', { name, email, password, role });
    return response.data;
  }
};
