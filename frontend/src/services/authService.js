import api from './api';

export const authService = {
  async signup(formData) {
    const res = await api.post('/auth/signup/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async login(credentials) {
    const res = await api.post('/auth/login/', credentials);
    return res.data;
  },

  async adminLogin(credentials) {
    const res = await api.post('/auth/admin-login/', credentials);
    return res.data;
  },

  async logout(refresh) {
    const res = await api.post('/auth/logout/', { refresh });
    return res.data;
  },

  async getMe() {
    const res = await api.get('/auth/me/');
    return res.data;
  },

  async getProfile() {
    const res = await api.get('/organization/profile/');
    return res.data;
  },

  async updateProfile(formData) {
    const res = await api.patch('/organization/profile/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

