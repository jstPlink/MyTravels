// Dati su disco: file JSON e immagini dentro la cartella DATA_DIR.
'use strict';
const path = require('path');
const fsp = require('fs').promises;
const crypto = require('crypto');

/** Identificativi usati nei nomi dei file: niente punti né barre. */
const ID = /^[A-Za-z0-9_-]{1,64}$/;
/** Una foto appena caricata non è ancora in nessun album: va lasciata stare per un po'. */
const GARBAGE_AGE = 48 * 60 * 60 * 1000;

async function readJsonFile(file, fallback) {
  try {
    return JSON.parse(await fsp.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

/** Scrive su un file temporaneo e poi rinomina: un'interruzione non lascia file a metà. */
async function writeAtomic(file, data) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fsp.writeFile(temp, data);
  await fsp.rename(temp, file);
}

const remove = (file) => fsp.rm(file, { force: true });
const namesIn = async (dir) => {
  try { return await fsp.readdir(dir); } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
};

/** Elenco chiave/valore tenuto in memoria e salvato in un unico file. */
function table(file) {
  let rows = new Map();
  let queue = Promise.resolve();
  const save = () => {
    const next = queue.then(() => writeAtomic(file, JSON.stringify(Object.fromEntries(rows), null, 1)));
    queue = next.catch(() => {});
    return next;
  };
  return {
    async load() { rows = new Map(Object.entries(await readJsonFile(file, {}))); },
    get: (key) => rows.get(key) ?? null,
    has: (key) => rows.has(key),
    entries: () => [...rows],
    set(key, value) { rows.set(key, value); return save(); },
    delete(key) { rows.delete(key); return save(); },
    deleteWhere(test) {
      let changed = false;
      for (const [key, value] of rows) if (test(value)) { rows.delete(key); changed = true; }
      return changed ? save() : Promise.resolve();
    },
    flush: () => queue,
  };
}

function createStore(root) {
  const users = table(path.join(root, 'users.json'));
  const sessions = table(path.join(root, 'sessions.json'));
  const shares = table(path.join(root, 'shares.json'));
  const tables = [users, sessions, shares];

  const dirOf = (userId, area) => path.join(root, 'users', userId, area);
  const docFile = (userId, area, id) => path.join(dirOf(userId, area), `${id}.json`);
  const imageFile = (userId, id) => path.join(dirOf(userId, 'images'), id);

  const getDoc = (userId, area, id) => readJsonFile(docFile(userId, area, id), null);

  async function listDocs(userId, area) {
    const names = (await namesIn(dirOf(userId, area))).filter((n) => n.endsWith('.json'));
    const docs = await Promise.all(names.map((n) => readJsonFile(path.join(dirOf(userId, area), n), null)));
    return docs.filter(Boolean).sort((a, b) => b.created - a.created);
  }

  const imagesOf = (album) => {
    const inPage = (page) => [...(page.photos ?? []), ...(page.modules ?? []).map((m) => m.photo)];
    return new Set([album.cover, album.back, ...album.pages.flatMap(inPage)].filter(Boolean).map((p) => p.imageId));
  };

  const getImageMeta = (userId, id) => readJsonFile(`${imageFile(userId, id)}.json`, null);

  async function listImages(userId) {
    const result = {};
    for (const name of await namesIn(dirOf(userId, 'images'))) {
      if (!name.endsWith('.json')) continue;
      const id = name.slice(0, -5);
      const meta = await getImageMeta(userId, id);
      if (meta) result[id] = { w: meta.w, h: meta.h };
    }
    return result;
  }

  async function collectGarbage(userId) {
    const docs = [...await listDocs(userId, 'albums'), ...await listDocs(userId, 'drafts')];
    const used = new Set(docs.flatMap((d) => [...imagesOf(d)]));
    for (const name of await namesIn(dirOf(userId, 'images'))) {
      const id = name.replace(/\.json$/, '');
      if (used.has(id)) continue;
      const file = path.join(dirOf(userId, 'images'), name);
      const info = await fsp.stat(file).catch(() => null);
      if (info && Date.now() - info.mtimeMs > GARBAGE_AGE) await remove(file);
    }
  }

  return {
    users,
    sessions,
    shares,
    async init() {
      await fsp.mkdir(root, { recursive: true });
      for (const t of tables) await t.load();
    },
    flush: () => Promise.all(tables.map((t) => t.flush())),
    getDoc,
    listDocs,
    putDoc: (userId, area, id, doc) => writeAtomic(docFile(userId, area, id), JSON.stringify(doc)),
    deleteDoc: (userId, area, id) => remove(docFile(userId, area, id)),
    imagesOf,
    getImageMeta,
    listImages,
    collectGarbage,
    async putImage(userId, id, data, meta) {
      await writeAtomic(imageFile(userId, id), data);
      await writeAtomic(`${imageFile(userId, id)}.json`, JSON.stringify(meta));
    },
    async getImage(userId, id) {
      if (!ID.test(id)) return null;
      const meta = await getImageMeta(userId, id);
      if (!meta) return null;
      const data = await fsp.readFile(imageFile(userId, id)).catch(() => null);
      return data && { data, type: meta.type };
    },
  };
}

module.exports = { createStore, ID };
