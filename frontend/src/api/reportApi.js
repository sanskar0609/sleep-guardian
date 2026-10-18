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
  },

  getFacilityDailyReport: async (date) => {
    const response = await api.get('/api/reports/daily', {
      params: date ? { date } : {}
    });
    return response.data;
  },

  generateFacilityDailyReport: async (date) => {
    const response = await api.post('/api/reports/daily/generate', null, {
      params: date ? { date } : {}
    });
    return response.data;
  },

  getFacilityMonthlyReport: async (year, month) => {
    const response = await api.get('/api/reports/monthly', {
      params: { year, month }
    });
    return response.data;
  }
};
