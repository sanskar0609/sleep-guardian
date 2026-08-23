import api from './axios';

export const sleepSessionApi = {
  getPersonSessions: async (personId) => {
    const response = await api.get(`/api/persons/${personId}/sleep-sessions`);
    return response.data;
  }
};
