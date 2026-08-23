import api from './axios';

export const cameraApi = {
  getCameras: async () => {
    const response = await api.get('/api/cameras');
    return response.data;
  },

  startCamera: async (cameraId, source) => {
    const response = await api.post(`/api/cameras/${cameraId}/start`, { source });
    return response.data;
  },

  stopCamera: async (cameraId) => {
    const response = await api.post(`/api/cameras/${cameraId}/stop`);
    return response.data;
  },

  getCameraAiStatus: async (cameraId) => {
    const response = await api.get(`/api/cameras/${cameraId}/ai-status`);
    return response.data;
  }
};
