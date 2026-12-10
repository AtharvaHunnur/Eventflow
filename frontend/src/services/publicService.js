import api from './api';

export const publicService = {
  async getPublicEvent(slug) {
    const res = await api.get(`/public/events/${slug}/`);
    return res.data;
  },

  async reportEvent(slug, payload) {
    const res = await api.post(`/public/events/${slug}/report/`, payload);
    return res.data;
  },
};
