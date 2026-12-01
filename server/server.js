// Server di MyTravels: pagine web, account, album e link di condivisione.
// Usa solo le librerie di Node: non serve installare nulla.
'use strict';
const http = require('http');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { createStore, ID } = require('./store');
const auth = require('./auth');

const PORT = Number(process.env.PORT) || 5178;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const WWW = path.resolve(__dirname, '..', 'www');
const ALLOW_REGISTRATION = !/^(false|0|no)$/i.test(process.env.ALLOW_REGISTRATION || 'true');
const TRUST_PROXY = /^(true|1|yes)$/i.test(process.env.TRUST_PROXY || '');

const MAX_JSON = 2 * 1024 * 1024;
const MAX_IMAGE = 15 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
// Indirizzi da cui l'app Android carica la propria interfaccia.
const APP_ORIGINS = ['https://localhost', 'http://localhost', 'capacitor://localhost'];
const USERNAME = /^[a-z0-9._-]{3,30}$/;
const USERNAME_HELP = 'Nome utente: da 3 a 30 caratteri (lettere, numeri, . _ -)';
const WEB_POLICY = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'";
/** Le pagine a moduli esistono dal formato 2: l'app lo controlla prima di usare il server. */
const DATA_FORMAT = 2;
const SHARE_TOKEN = /^[A-Za-z0-9_-]{20,64}$/;

const store = createStore(DATA_DIR);
const sessions = auth.createSessions(store);
const allowAttempt = auth.createLimiter(20, 10 * 60 * 1000);

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const notFound = () => new HttpError(404, 'Non trovato');

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}
const json = (res, data, status = 200, headers = {}) =>
  send(res, status, JSON.stringify(data), { 'Content-Type': 'application/json; charset=utf-8', ...headers });

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooBig = false;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) { tooBig = true; chunks.length = 0; } else chunks.push(chunk);
    });
    req.on('end', () => (tooBig ? reject(new HttpError(413, 'File troppo grande')) : resolve(Buffer.concat(chunks))));
    req.on('error', reject);
  });
}

async function readJson(req) {
  try {
    const value = JSON.parse((await readBody(req, MAX_JSON)).toString('utf8'));
    if (value && typeof value === 'object') return value;
  } catch (error) {
    if (error instanceof HttpError) throw error;
  }
  throw new HttpError(400, 'Richiesta non valida');
}

const isHttps = (req) => process.env.COOKIE_SECURE === 'true'
  || (TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https');
const clientIp = (req) => (TRUST_PROXY && req.headers['x-forwarded-for']?.split(',').pop().trim())
  || req.socket.remoteAddress;

function checkId(id) {
  if (!ID.test(id || '')) throw notFound();
  return id;
}

const photoOk = (p) => p === null || p === undefined || (typeof p === 'object' && ID.test(p.imageId));
const moduleOk = (m) => m && typeof m.type === 'string' && typeof m.id === 'string'
  && [m.x, m.y, m.w, m.rot].every(Number.isFinite) && photoOk(m.photo);
/** Pagina a moduli, oppure nel vecchio formato a tre foto. */
const pageOk = (p) => Boolean(p) && (p.modules
  ? Array.isArray(p.modules) && p.modules.every(moduleOk)
  : Array.isArray(p.photos) && p.photos.every(photoOk) && Array.isArray(p.captions) && Array.isArray(p.stickers));

function checkAlbum(album, id) {
  const ok = album.id === id && typeof album.name === 'string' && album.name.length <= 100
    && photoOk(album.cover) && photoOk(album.back) && Array.isArray(album.pages)
    && album.pages.every(pageOk);
  if (!ok) throw new HttpError(400, 'Album non valido');
  return album;
}

/** null = nessuna scadenza. Altrimenti un istante (millisecondi) nel futuro. */
function checkExpiry(value) {
  if (value === null) return null;
  if (!Number.isFinite(value) || value <= Date.now()) throw new HttpError(400, 'La scadenza deve essere nel futuro');
  return value;
}

const expired = (share) => share.expiresAt !== null && share.expiresAt <= Date.now();

async function sendImage(res, userId, imageId, cache) {
  const image = await store.getImage(userId, imageId);
  if (!image) throw notFound();
  send(res, 200, image.data, { 'Content-Type': image.type, 'Cache-Control': cache });
}

/* ---------------- Pagine pubbliche (link condivisi) ---------------- */

async function publicApi(req, res, [token, kind, imageId]) {
  if (req.method !== 'GET') throw notFound();
  const share = SHARE_TOKEN.test(token || '') ? store.shares.get(token) : null;
  if (!share) throw new HttpError(404, 'Questo link non esiste o è stato disattivato', 'no_share');
  if (expired(share)) throw new HttpError(410, 'Questo link è scaduto', 'expired');
  const album = await store.getDoc(share.userId, 'albums', share.albumId);
  if (!album) throw new HttpError(404, 'L’album non è più disponibile', 'no_share');
  const used = store.imagesOf(album);

  if (!kind) {
    const images = {};
    for (const id of used) {
      const meta = await store.getImageMeta(share.userId, id);
      if (meta) images[id] = { w: meta.w, h: meta.h };
    }
    return json(res, { album, images, expiresAt: share.expiresAt });
  }
  // Dal link si possono scaricare solo le foto di quell'album.
  if (kind !== 'images' || !used.has(imageId)) throw notFound();
  return sendImage(res, share.userId, imageId, 'private, no-cache');
}

/* ---------------- Accesso ---------------- */

async function authApi(req, res, action) {
  if (action === 'me' && req.method === 'GET') {
    const user = sessions.userOf(req);
    return json(res, { user: user && { username: user.username }, registration: ALLOW_REGISTRATION, format: DATA_FORMAT });
  }
  if (req.method !== 'POST') throw notFound();
  if (action === 'logout') {
    await sessions.destroy(req);
    return json(res, { ok: true }, 200, { 'Set-Cookie': sessions.clearCookie(isHttps(req)) });
  }
  if (!allowAttempt(clientIp(req))) throw new HttpError(429, 'Troppi tentativi: riprova tra qualche minuto');

  const body = await readJson(req);
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  let user = store.users.get(username);

  if (action === 'login') {
    if (!user) throw new HttpError(404, 'Questo utente non esiste', 'no_user');
    if (!await auth.verifyPassword(password, user)) throw new HttpError(401, 'Password sbagliata');
  } else {
    if (!ALLOW_REGISTRATION) throw new HttpError(403, 'La creazione di nuovi utenti è disattivata');
    if (!USERNAME.test(username)) throw new HttpError(400, USERNAME_HELP);
    if (password.length < 8 || password.length > 200) throw new HttpError(400, 'La password deve avere almeno 8 caratteri');
    const hashed = await auth.hashPassword(password);
    if (store.users.has(username)) throw new HttpError(409, 'Questo utente esiste già');
    user = { id: auth.randomToken(12), username, created: Date.now(), ...hashed };
    await store.users.set(username, user);
  }
  const session = await sessions.create(user.username);
  const result = { user: { username: user.username } };
  if (body.client === 'app') return json(res, { ...result, ...session });
  return json(res, result, 200, { 'Set-Cookie': sessions.cookie(session.token, isHttps(req)) });
}

/** Cambio di nome utente e password: serve sempre la password attuale. */
async function changeAccount(req, res, user) {
  if (!allowAttempt(clientIp(req))) throw new HttpError(429, 'Troppi tentativi: riprova tra qualche minuto');
  const body = await readJson(req);
  if (!await auth.verifyPassword(String(body.currentPassword || ''), user)) {
    throw new HttpError(403, 'La password attuale è sbagliata');
  }
  const username = String(body.username || user.username).trim().toLowerCase();
  const password = String(body.newPassword || '');
  if (username !== user.username && !USERNAME.test(username)) throw new HttpError(400, USERNAME_HELP);
  if (password && (password.length < 8 || password.length > 200)) throw new HttpError(400, 'La password deve avere almeno 8 caratteri');
  const hashed = password ? await auth.hashPassword(password) : {};

  const oldName = user.username;
  // Dopo le attese si ricontrolla: nel frattempo il nome potrebbe essere stato preso.
  if (username !== oldName && store.users.has(username)) throw new HttpError(409, 'Questo nome utente è già usato');
  const updated = { ...store.users.get(oldName), ...hashed, username };
  const saves = [store.users.set(username, updated)];
  if (username !== oldName) saves.push(store.users.delete(oldName));
  await Promise.all(saves);
  await sessions.accountChanged(req, oldName, username, Boolean(password));
  return json(res, { user: { username } });
}

/* ---------------- Dati dell'utente ---------------- */

async function userApi(req, res, user, [area, id, sub], query) {
  const { method } = req;

  if (area === 'albums' && !id && method === 'GET') return json(res, await store.listDocs(user.id, 'albums'));

  if ((area === 'albums' || area === 'drafts') && id && !sub) {
    checkId(id);
    if (method === 'GET') return json(res, await store.getDoc(user.id, area, id));
    if (method === 'PUT') {
      await store.putDoc(user.id, area, id, checkAlbum(await readJson(req), id));
      return json(res, { ok: true });
    }
    if (method === 'DELETE') {
      await store.deleteDoc(user.id, area, id);
      if (area === 'albums') {
        await store.deleteDoc(user.id, 'drafts', id);
        await store.shares.deleteWhere((s) => s.userId === user.id && s.albumId === id);
      }
      return json(res, { ok: true });
    }
  }

  if (area === 'albums' && sub === 'shares') {
    checkId(id);
    if (method === 'GET') {
      const list = store.shares.entries()
        .filter(([, s]) => s.userId === user.id && s.albumId === id)
        .map(([token, s]) => ({ token, created: s.created, expiresAt: s.expiresAt }))
        .sort((a, b) => b.created - a.created);
      return json(res, list);
    }
    if (method === 'POST') {
      if (!await store.getDoc(user.id, 'albums', id)) throw notFound();
      const share = { userId: user.id, albumId: id, created: Date.now(), expiresAt: checkExpiry((await readJson(req)).expiresAt) };
      const token = auth.randomToken(24);
      await store.shares.set(token, share);
      return json(res, { token, created: share.created, expiresAt: share.expiresAt });
    }
  }

  if (area === 'shares' && id && !sub) {
    const share = SHARE_TOKEN.test(id) ? store.shares.get(id) : null;
    if (!share || share.userId !== user.id) throw notFound();
    if (method === 'PATCH') {
      const expiresAt = checkExpiry((await readJson(req)).expiresAt);
      await store.shares.set(id, { ...share, expiresAt });
      return json(res, { token: id, created: share.created, expiresAt });
    }
    if (method === 'DELETE') {
      await store.shares.delete(id);
      return json(res, { ok: true });
    }
  }

  if (area === 'images' && !id && method === 'GET') {
    await store.collectGarbage(user.id);
    return json(res, await store.listImages(user.id));
  }
  if (area === 'images' && id && !sub) {
    checkId(id);
    if (method === 'GET') return sendImage(res, user.id, id, 'private, max-age=31536000, immutable');
    if (method === 'PUT') {
      const type = (req.headers['content-type'] || '').split(';')[0];
      const w = Number(query.get('w'));
      const h = Number(query.get('h'));
      if (!IMAGE_TYPES.includes(type) || !(w > 0 && w <= 10000) || !(h > 0 && h <= 10000)) {
        throw new HttpError(400, 'Immagine non valida');
      }
      await store.putImage(user.id, id, await readBody(req, MAX_IMAGE), { type, w, h });
      return json(res, { ok: true });
    }
  }
  throw notFound();
}

/** Permette all'app di chiamare il server. I cookie non vengono mai inviati da questi indirizzi. */
function allowApp(req, res) {
  if (!APP_ORIGINS.includes(req.headers.origin)) return false;
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-MyTravels');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Max-Age', '600');
  return true;
}

async function api(req, res, url) {
  const fromApp = allowApp(req, res);
  if (req.method === 'OPTIONS') return send(res, fromApp ? 204 : 403);
  const parts = url.pathname.split('/').slice(2);
  // Un sito esterno non può aggiungere questa intestazione: blocca le richieste falsificate.
  if (req.method !== 'GET' && req.headers['x-mytravels'] !== '1') throw new HttpError(403, 'Richiesta rifiutata');
  if (parts[0] === 'public') return publicApi(req, res, parts.slice(1));
  if (['me', 'login', 'register', 'logout'].includes(parts[0])) return authApi(req, res, parts[0]);
  let user = sessions.userOf(req);
  // La chiave delle foto vale solo per scaricare un'immagine.
  if (!user && req.method === 'GET' && parts[0] === 'images' && parts.length === 2) {
    user = sessions.userOfMediaKey(url.searchParams.get('key'));
  }
  if (!user) throw new HttpError(401, 'Accesso scaduto', 'login');
  if (parts[0] === 'account' && parts.length === 1 && req.method === 'POST') return changeAccount(req, res, user);
  return userApi(req, res, user, parts, url.searchParams);
}

/* ---------------- File dell'interfaccia ---------------- */

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};

async function staticFile(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw notFound();
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  else if (/^\/s\/[^/]+\/?$/.test(rel)) rel = '/share.html';
  const file = path.join(WWW, rel);
  if (!file.startsWith(WWW + path.sep)) throw notFound();
  let data;
  try { data = await fsp.readFile(file); } catch { throw notFound(); }
  const headers = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
  // La pagina permette all'app di collegarsi a qualsiasi server; sul sito si resta al proprio.
  if (file.endsWith('.html')) headers['Content-Security-Policy'] = WEB_POLICY;
  send(res, 200, data, headers);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/healthz') return send(res, 200, 'ok', { 'Content-Type': 'text/plain' });
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else await staticFile(req, res, url);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    if (error instanceof HttpError) return json(res, { error: error.message, code: error.code }, error.status);
    if (error instanceof URIError) return json(res, { error: 'Richiesta non valida' }, 400);
    console.error(error);
    json(res, { error: 'Errore del server' }, 500);
  }
});

store.init().then(() => {
  server.listen(PORT, () => console.log(`MyTravels su http://localhost:${PORT}  (dati in ${DATA_DIR})`));
}).catch((error) => {
  console.error(error);
  process.exit(1);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close();
    await store.flush();
    process.exit(0);
  });
}
