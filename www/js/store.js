// Album e immagini. Nell'app Android restano sul telefono, nella versione web stanno sul server.

import * as local from './store-local.js';
import * as remote from './store-remote.js';

export const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
const backend = isNative ? local : remote;

const MAX_SIDE = 2048;
const images = new Map(); // id -> { url, w, h }

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function openStore() {
  images.clear();
  for (const [id, info] of await backend.open()) images.set(id, info);
}

export const getImage = (id) => images.get(id);
/** Usata dalla pagina dei link condivisi, che riceve le foto già pronte. */
export const registerImage = (id, info) => images.set(id, info);

export const listAlbums = () => backend.listAlbums();
export const getAlbum = (id) => backend.getAlbum(id);
export const putAlbum = (album) => backend.putAlbum(album);
export const deleteAlbum = (id) => backend.deleteAlbum(id);
export const getDraft = (id) => backend.getDraft(id);
export const putDraft = (album) => backend.putDraft(album);
export const deleteDraft = (id) => backend.deleteDraft(id);
export const getImageRecord = (id) => backend.getImageRecord(id);

/** rec: { id, data (ArrayBuffer), type, w, h } */
export async function saveImage(rec) {
  const url = await backend.putImage(rec);
  images.set(rec.id, { url, w: rec.w, h: rec.h });
  return rec.id;
}

/** Importa una foto dalla galleria, ridimensionandola per non occupare troppa memoria. */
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
