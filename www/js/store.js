// Album e immagini, salvati sul server (sia per il sito sia per l'app).

import { api, mediaUrl } from './api.js';

const MAX_SIDE = 2048;
const images = new Map(); // id -> { url, w, h }

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const imageUrl = (id) => mediaUrl(`images/${id}`);

export async function openStore() {
  const list = await api('images');
  images.clear();
  for (const [id, meta] of Object.entries(list)) images.set(id, { url: imageUrl(id), w: meta.w, h: meta.h });
}

export const getImage = (id) => images.get(id);
/** Usata dalla pagina dei link condivisi, che riceve le foto già pronte. */
export const registerImage = (id, info) => images.set(id, info);

export const listAlbums = () => api('albums');
export const getAlbum = (id) => api(`albums/${id}`);
export const putAlbum = (album) => api(`albums/${album.id}`, { method: 'PUT', body: album });
export const deleteAlbum = (id) => api(`albums/${id}`, { method: 'DELETE' });
export const getDraft = (id) => api(`drafts/${id}`);
// "keepalive": la bozza parte anche se si sta chiudendo la pagina.
export const putDraft = (album) => api(`drafts/${album.id}`, { method: 'PUT', body: album, keepalive: true });
export const deleteDraft = (id) => api(`drafts/${id}`, { method: 'DELETE' });

/** rec: { id, data (ArrayBuffer), type, w, h } */
export async function saveImage(rec) {
  await api(`images/${rec.id}?w=${rec.w}&h=${rec.h}`, { method: 'PUT', raw: rec.data, type: rec.type });
  images.set(rec.id, { url: imageUrl(rec.id), w: rec.w, h: rec.h });
  return rec.id;
}

/** Importa una foto dalla galleria, ridimensionandola per non occupare troppo spazio. */
export async function importImage(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) throw new Error('Conversione immagine fallita');
  return saveImage({ id: uid(), data: await blob.arrayBuffer(), type: blob.type, w: canvas.width, h: canvas.height });
}
