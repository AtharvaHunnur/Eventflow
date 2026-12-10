import api from './api';

export const formBuilderService = {
  async listFields(eventId) {
    const res = await api.get(`/events/${eventId}/fields/`);
    return res.data;
  },

  async getCatalog(eventId) {
    const res = await api.get(`/events/${eventId}/fields/catalog/`);
    return res.data;
  },

  async createField(eventId, payload) {
    const res = await api.post(`/events/${eventId}/fields/`, payload);
    return res.data;
  },

  async updateField(eventId, fieldId, payload) {
    const res = await api.patch(`/events/${eventId}/fields/${fieldId}/`, payload);
    return res.data;
  },

  async deleteField(eventId, fieldId) {
    await api.delete(`/events/${eventId}/fields/${fieldId}/`);
  },

  async reorderFields(eventId, orderedIds) {
    const res = await api.post(`/events/${eventId}/fields/reorder/`, {
      ordered_ids: orderedIds,
    });
    return res.data;
  },
};

