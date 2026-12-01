// Funzioni del telefono. Nel browser del PC non fanno nulla, così l'interfaccia si può provare.

import { getImage } from './store.js';

const plugins = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;
const shortcuts = plugins?.HomeShortcuts;
export const available = Boolean(shortcuts);

/** Icona quadrata con lo stesso ritaglio della copertina. */
async function coverIcon(photo) {
  const info = getImage(photo.imageId);
  // "no-store": la copia in cache usata dalle immagini a schermo non è riutilizzabile da qui.
  const response = await fetch(info.url, { cache: 'no-store' });
  if (!response.ok) throw new Error('Non riesco a scaricare la copertina');
  const source = URL.createObjectURL(await response.blob());
  const image = new Image();
  image.src = source;
  await image.decode().finally(() => URL.revokeObjectURL(source));
  const size = 432;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const scale = (size / Math.min(info.w, info.h)) * photo.zoom;
  c.translate(size / 2 + photo.cx * size, size / 2 + photo.cy * size);
  c.rotate((photo.rot * Math.PI) / 180);
  c.drawImage(image, (-info.w * scale) / 2, (-info.h * scale) / 2, info.w * scale, info.h * scale);
  return canvas.toDataURL('image/png');
}

const payload = async (album) => ({ id: album.id, name: album.name, icon: await coverIcon(album.cover) });

export async function pinIcon(album) {
  await shortcuts.pin(await payload(album));
}

export async function isPinned(id) {
  if (!shortcuts) return false;
  return (await shortcuts.isPinned({ id })).pinned;
}

export async function updateIcon(album) {
  if (!shortcuts || !album.cover) return;
  try {
    if (await isPinned(album.id)) await shortcuts.update(await payload(album));
  } catch (error) {
    console.error(error);
  }
}

export async function removeIcon(id) {
  try { await shortcuts?.remove({ id }); } catch (error) { console.error(error); }
}

export async function launchAlbum() {
  return shortcuts ? (await shortcuts.consumeLaunchAlbum()).albumId ?? null : null;
}

export function onOpenAlbum(callback) {
  shortcuts?.addListener('openAlbum', callback);
}

export function setImmersive(on) {
  shortcuts?.setImmersive({ on });
}

/** Grandezza delle icone in Home, in percentuale (60-100). */
export const getIconScale = async () => (await shortcuts.getIconScale()).scale;
export const setIconScale = (scale) => shortcuts.setIconScale({ scale });

/** Apre il menu di condivisione di Android. */
export function shareText(text, title) {
  return shortcuts.shareText({ text, title });
}

export function onBack(callback) {
  plugins?.App?.addListener('backButton', callback);
}

export function exit() {
  plugins?.App?.exitApp();
}
