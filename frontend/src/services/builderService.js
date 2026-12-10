import api from './api';

export const builderService = {
  async getPage(eventId) {
    const res = await api.get(`/events/${eventId}/page/`);
    return res.data;
  },

  async savePage(eventId, payload) {
    const res = await api.put(`/events/${eventId}/page/`, payload);
    return res.data;
  },

  async addSection(eventId, payload) {
    const res = await api.post(`/events/${eventId}/sections/`, payload);
    return res.data;
  },

  async updateSection(eventId, sectionId, payload) {
    const res = await api.patch(`/events/${eventId}/sections/${sectionId}/`, payload);
    return res.data;
  },

  async deleteSection(eventId, sectionId) {
    await api.delete(`/events/${eventId}/sections/${sectionId}/`);
  },

  async reorderSections(eventId, orderedIds) {
    const res = await api.post(`/events/${eventId}/sections/reorder/`, {
      ordered_ids: orderedIds,
    });
    return res.data;
  },

  async uploadImage(eventId, file) {
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post(`/events/${eventId}/builder-upload/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

