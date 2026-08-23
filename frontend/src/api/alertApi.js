import api from './axios';

export const alertApi = {
    getAlerts: async () => {
        const response = await api.get('/api/alerts');
        return response.data;
    },

    updateAlertStatus: async (alertId, status) => {
        const response = await api.put(`/api/alerts/${alertId}/status`, { status });
        return response.data;
    }
};
