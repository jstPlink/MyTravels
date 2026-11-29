// TEMPORANEO: passaggio degli album dall'app sul telefono alla versione web.
// L'app Android crea un file con tutti gli album; la versione web lo importa.
// A trasferimento finito si può eliminare questo file insieme ai pulsanti che lo usano.

import * as store from './store.js';
import * as native from './native.js';

const FORMAT = 'mytravels-export';
const CHUNK = 256 * 1024;

const photosOf = (album) => [album.cover, album.back, ...album.pages.flatMap((p) => p.photos)].filter(Boolean);

function toBase64(buffer) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([buffer]));
  });
}

function fromBase64(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Scrive il file un pezzo alla volta: con tante foto non riempie la memoria del telefono. */
export async function exportAlbums(onProgress) {
  const albums = [];
  for (const album of await store.listAlbums()) {
    // Se ci sono modifiche non salvate, sono le più recenti.
    albums.push(await store.getDraft(album.id) ?? album);
  }
  if (!albums.length) return 0;

  const day = new Date().toISOString().slice(0, 10);
  const file = await native.createFile(`MyTravels-album-${day}.mytravels`);
  const write = async (text) => {
    for (let i = 0; i < text.length; i += CHUNK) await file.append(text.slice(i, i + CHUNK));
  };
  await write(`{"format":"${FORMAT}","version":1,"albums":${JSON.stringify(albums)},"images":{`);
  const ids = [...new Set(albums.flatMap(photosOf).map((p) => p.imageId))];
  let first = true;
  for (const [n, id] of ids.entries()) {
    onProgress?.(`Preparo la foto ${n + 1} di ${ids.length}…`);
    const rec = await store.getImageRecord(id);
    if (!rec) continue;
    const entry = { type: rec.type, w: rec.w, h: rec.h, data: await toBase64(rec.data) };
    await write(`${first ? '' : ','}${JSON.stringify(id)}:${JSON.stringify(entry)}`);
    first = false;
  }
  await write('}}');
  await file.share('Album MyTravels');
  return albums.length;
}

export async function readExport(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('Il file è danneggiato o incompleto');
  }
  if (data?.format !== FORMAT || !Array.isArray(data.albums) || !data.images) {
    throw new Error('Questo non è un file di album MyTravels');
  }
  return data;
}

/** Prima le foto e poi l'album: un'interruzione non lascia album con foto mancanti. */
export async function importAlbums(data, albums, onProgress) {
  const sent = new Set();
  for (const [n, album] of albums.entries()) {
    const ids = [...new Set(photosOf(album).map((p) => p.imageId))];
    for (const [i, id] of ids.entries()) {
      const image = data.images[id];
      if (!image || sent.has(id)) continue;
      onProgress?.(`Album ${n + 1} di ${albums.length}: foto ${i + 1} di ${ids.length}…`);
      await store.saveImage({ id, data: fromBase64(image.data), type: image.type, w: image.w, h: image.h });
      sent.add(id);
    }
    await store.putAlbum(album);
    await store.deleteDraft(album.id);
  }
}
