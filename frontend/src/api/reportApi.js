import api from './axios';

export const reportApi = {
  getDailyReports: async (personId) => {
    const response = await api.get(`/api/persons/${personId}/reports`);
    return response.data;
  },

  getDailyReportForDate: async (personId, date) => {
    const response = await api.get(`/api/persons/${personId}/reports/${date}`);
    return response.data;
  },

  generateDailyReport: async (personId, date) => {
    const response = await api.post(`/api/persons/${personId}/reports/${date}/generate`);
    return response.data;
  },

  getMonthlyReport: async (personId, year, month) => {
    const response = await api.get(`/api/persons/${personId}/monthly-reports`, {
      params: { year, month }
    });
    return response.data;
  },

  getMonthlyReportByPath: async (personId, year, month) => {
    const response = await api.get(`/api/persons/${personId}/monthly-reports/${year}/${month}`);
    return response.data;
  }
};
