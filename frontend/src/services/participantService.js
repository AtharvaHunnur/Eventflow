import api from './api';

export const participantService = {
  async listParticipants(eventId, params = {}) {
    const res = await api.get(`/events/${eventId}/registrations/`, { params });
    return res.data;
  },

  async getParticipant(eventId, regId) {
    const res = await api.get(`/events/${eventId}/registrations/${regId}/`);
    return res.data;
  },

  async exportCsv(eventId, params = {}) {
    const res = await api.get(`/events/${eventId}/export/`, {
      params,
      responseType: 'blob',
    });
    return res.data;
  },

  async getEventStats(eventId) {
    const res = await api.get(`/events/${eventId}/stats/`);
    return res.data;
  },
};

