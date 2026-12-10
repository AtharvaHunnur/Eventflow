import api from './api';

export const adminService = {
  async getOverview() {
    const res = await api.get('/admin/overview/');
    return res.data;
  },

  async listOrganizations(params = {}) {
    const res = await api.get('/admin/organizations/', { params });
    return res.data;
  },

  async toggleOrganizationStatus(orgId, isActive) {
    const res = await api.patch(`/admin/organizations/${orgId}/`, { is_active: isActive });
    return res.data;
  },

  async listEvents(params = {}) {
    const res = await api.get('/admin/events/', { params });
    return res.data;
  },

  async moderateEvent(eventId, payload) {
    const res = await api.patch(`/admin/events/${eventId}/`, payload);
    return res.data;
  },

  async listReports() {
    const res = await api.get('/admin/reports/');
    return res.data;
  },
};

