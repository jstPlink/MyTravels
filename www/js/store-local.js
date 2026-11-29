// Salvataggio sul telefono (app Android): album, bozze non salvate e immagini in IndexedDB.

const DB_NAME = 'mytravels';
let db;

function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

const read = (name) => db.transaction(name).objectStore(name);

async function write(name, fn) {
  const tx = db.transaction(name, 'readwrite');
  fn(tx.objectStore(name));
  await done(tx);
}

const urlOf = (rec) => URL.createObjectURL(new Blob([rec.data], { type: rec.type }));

/** Apre l'archivio e restituisce le immagini presenti: [id, { url, w, h }]. */
export async function open() {
  const req = indexedDB.open(DB_NAME, 1);
  req.onupgradeneeded = () => {
    for (const name of ['albums', 'drafts', 'images']) req.result.createObjectStore(name, { keyPath: 'id' });
  };
  db = await request(req);
  navigator.storage?.persist?.();
  await collectGarbage();
  return (await request(read('images').getAll())).map((rec) => [rec.id, { url: urlOf(rec), w: rec.w, h: rec.h }]);
}

export const listAlbums = async () => (await request(read('albums').getAll())).sort((a, b) => b.created - a.created);
export const getAlbum = (id) => request(read('albums').get(id));
export const putAlbum = (album) => write('albums', (s) => s.put(album));
export const getDraft = (id) => request(read('drafts').get(id));
export const putDraft = (album) => write('drafts', (s) => s.put(album));
export const deleteDraft = (id) => write('drafts', (s) => s.delete(id));
export async function deleteAlbum(id) {
  await write('albums', (s) => s.delete(id));
  await deleteDraft(id);
}

export async function putImage(rec) {
  await write('images', (s) => s.put(rec));
  return urlOf(rec);
}
export const getImageRecord = (id) => request(read('images').get(id));

/** Elimina le immagini non più usate (solo all'avvio, quando non esiste una cronologia "annulla"). */
async function collectGarbage() {
  const docs = [...await request(read('albums').getAll()), ...await request(read('drafts').getAll())];
  const used = new Set();
  for (const album of docs) {
    for (const photo of [album.cover, album.back, ...album.pages.flatMap((p) => p.photos)]) {
      if (photo) used.add(photo.imageId);
    }
  }
  const stale = (await request(read('images').getAllKeys())).filter((id) => !used.has(id));
  if (stale.length) await write('images', (s) => stale.forEach((id) => s.delete(id)));
}
