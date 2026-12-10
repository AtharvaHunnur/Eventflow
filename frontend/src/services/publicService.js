import api from './api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const publicService = {
  async listPublicEvents(params = {}) {
    const res = await api.get('/public/events/', { params });
    return res.data;
  },

  async getPublicEvent(slug) {
    const res = await api.get(`/public/events/${slug}/`);
    return res.data;
  },

  async reportEvent(slug, payload) {
    const res = await api.post(`/public/events/${slug}/report/`, payload);
    return res.data;
  },

  async registerForEvent(slug, { ticketCategoryId, answers, files }) {
    const hasFiles = files && Object.values(files).some(Boolean);
    if (hasFiles) {
      const formData = new FormData();
      formData.append('ticket_category_id', String(ticketCategoryId));
      formData.append('answers', JSON.stringify(answers));
      Object.entries(files).forEach(([key, file]) => {
        if (file) formData.append(`file_${key}`, file);
      });
      const res = await api.post(`/public/events/${slug}/register/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    }

    const res = await api.post(`/public/events/${slug}/register/`, {
      ticket_category_id: ticketCategoryId,
      answers,
    });
    return res.data;
  },

  async verifyRegistration(verificationToken) {
    const res = await api.get(`/public/registrations/${verificationToken}/verify/`);
    return res.data;
  },

  getQrImageUrl(verificationToken) {
    return `${API_BASE_URL}/public/registrations/${verificationToken}/ticket-qr/`;
  },

  getTicketDownloadUrl(verificationToken) {
    return `${API_BASE_URL}/public/registrations/${verificationToken}/ticket-card/`;
  },
};
