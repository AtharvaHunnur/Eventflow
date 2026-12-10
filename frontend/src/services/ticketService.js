import api from './api';

export const ticketService = {
  async listTickets(eventId) {
    const res = await api.get(`/events/${eventId}/tickets/`);
    return res.data;
  },

  async createTicket(eventId, payload) {
    const res = await api.post(`/events/${eventId}/tickets/`, payload);
    return res.data;
  },

  async updateTicket(eventId, ticketId, payload) {
    const res = await api.patch(`/events/${eventId}/tickets/${ticketId}/`, payload);
    return res.data;
  },

  async deleteTicket(eventId, ticketId) {
    await api.delete(`/events/${eventId}/tickets/${ticketId}/`);
  },
};

