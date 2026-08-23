import apiClient from './client';

export const siteSettingsApi = {
  getSettings: () => apiClient.get('/settings/'),
  updateSettings: (data) => {
    const fd = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) fd.append(key, value);
    });
    return apiClient.patch('/settings/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  // Used by the storefront itself (Navbar, Footer, favicon/title), not the admin page.
  getPublicSettings: () => apiClient.get('/settings/public/'),

  getHomepageSections: () => apiClient.get('/settings/homepage-sections/'),
  updateHomepageSections: (sections) =>
    apiClient.patch('/settings/homepage-sections/', { sections }),
  // Used by the storefront's HomePage itself.
  getPublicHomepageSections: () => apiClient.get('/settings/homepage-sections/public/'),

  getHeroMediaHistory: () => apiClient.get('/settings/hero-media/'),
  uploadHeroMedia: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post('/settings/hero-media/upload/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  activateHeroMedia: (id) => apiClient.post(`/settings/hero-media/${id}/activate/`),
  deleteHeroMedia: (id) => apiClient.delete(`/settings/hero-media/${id}/`),
  clearActiveHeroMedia: () => apiClient.post('/settings/hero-media/clear-active/'),
  // Used by the storefront's HeroSection itself.
  getPublicActiveHeroMedia: () => apiClient.get('/settings/hero-media/active/'),
};
