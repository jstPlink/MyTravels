// Salvataggio sul server (versione web).

import { api } from './api.js';

const urlOf = (id) => `/api/images/${id}`;

export async function open() {
  const list = await api('images');
  return Object.entries(list).map(([id, meta]) => [id, { url: urlOf(id), w: meta.w, h: meta.h }]);
}

export const listAlbums = () => api('albums');
export const getAlbum = (id) => api(`albums/${id}`);
export const putAlbum = (album) => api(`albums/${album.id}`, { method: 'PUT', body: album });
export const deleteAlbum = (id) => api(`albums/${id}`, { method: 'DELETE' });
export const getDraft = (id) => api(`drafts/${id}`);
// "keepalive": la bozza parte anche se si sta chiudendo la scheda.
export const putDraft = (album) => api(`drafts/${album.id}`, { method: 'PUT', body: album, keepalive: true });
export const deleteDraft = (id) => api(`drafts/${id}`, { method: 'DELETE' });

export async function putImage(rec) {
  await api(`images/${rec.id}?w=${rec.w}&h=${rec.h}`, { method: 'PUT', raw: rec.data, type: rec.type });
  return urlOf(rec.id);
}

export async function getImageRecord(id) {
  const response = await fetch(urlOf(id));
  if (!response.ok) return null;
  return { id, data: await response.arrayBuffer(), type: response.headers.get('Content-Type') };
}
