import api from './axios';

export const movementApi = {
  getSessionMovements: async (sessionId) => {
    const response = await api.get(`/api/sleep-sessions/${sessionId}/movements`);
    return response.data;
  },

  getSessionMovementSummary: async (sessionId) => {
    const response = await api.get(`/api/sleep-sessions/${sessionId}/movement-summary`);
    return response.data;
  },

  getPersonMovements: async (personId) => {
    const response = await api.get(`/api/persons/${personId}/movements`);
    return response.data;
  }
};
