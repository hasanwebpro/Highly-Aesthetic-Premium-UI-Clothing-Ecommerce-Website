import apiClient from './client';

export const musicApi = {
  listTracks: () => apiClient.get('/music/tracks/'),
  deleteTrack: (id) => apiClient.delete(`/music/tracks/${id}/`),
  activateTrack: (id) => apiClient.post(`/music/tracks/${id}/activate/`),
  setLoopRange: (id, payload) => apiClient.patch(`/music/tracks/${id}/loop-range/`, payload),
  renameTrack: (id, title) => apiClient.patch(`/music/tracks/${id}/rename/`, { title }),
  clearActiveTrack: () => apiClient.post('/music/tracks/clear-active/'),
  uploadFile: (file, title) => {
    const fd = new FormData();
    fd.append('file', file);
    if (title) fd.append('title', title);
    return apiClient.post('/music/tracks/upload/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
  },
  uploadYoutube: (youtubeUrl, title) =>
    apiClient.post('/music/tracks/upload/', { youtube_url: youtubeUrl, title }, { timeout: 60000 }),
  // Used by the customer-facing player, not the admin page.
  getActiveTrack: () => apiClient.get('/music/active/'),
};
