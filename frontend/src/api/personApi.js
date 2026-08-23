import api from './axios';

export const personApi = {
  getPersons: async () => {
    const response = await api.get('/api/persons');
    return response.data;
  },

  getPerson: async (id) => {
    const response = await api.get(`/api/persons/${id}`);
    return response.data;
  },

  createPerson: async (data) => {
    const response = await api.post('/api/persons', data);
    return response.data;
  },

  updatePerson: async (id, data) => {
    const response = await api.put(`/api/persons/${id}`, data);
    return response.data;
  },

  deletePerson: async (id) => {
    const response = await api.delete(`/api/persons/${id}`);
    return response.data;
  },

  registerFaces: async (id, formData) => {
    const response = await api.post(`/api/persons/${id}/faces`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }
};
