import api from './api';

export const eventService = {
  async listEvents(params = {}) {
    const res = await api.get('/events/', { params });
    return res.data;
  },

  async getEvent(id) {
    const res = await api.get(`/events/${id}/`);
    return res.data;
  },

  async createEvent(formData) {
    const res = await api.post('/events/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async updateEvent(id, formData) {
    const res = await api.patch(`/events/${id}/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async deleteEvent(id) {
    await api.delete(`/events/${id}/`);
  },

  async publishEvent(id) {
    const res = await api.post(`/events/${id}/publish/`);
    return res.data;
  },

  async unpublishEvent(id) {
    const res = await api.post(`/events/${id}/unpublish/`);
    return res.data;
  },

  async closeRegistrations(id) {
    const res = await api.post(`/events/${id}/close-registrations/`);
    return res.data;
  },

  async reopenRegistrations(id) {
    const res = await api.post(`/events/${id}/reopen-registrations/`);
    return res.data;
  },

  async cancelEvent(id) {
    const res = await api.post(`/events/${id}/cancel/`);
    return res.data;
  },

  async uploadGalleryImage(eventId, formData) {
    const res = await api.post(`/events/${eventId}/gallery/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async deleteGalleryImage(eventId, imageId) {
    await api.delete(`/events/${eventId}/gallery/${imageId}/`);
  },
};

