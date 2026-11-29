// Password (scrypt), sessioni con cookie e limite ai tentativi di accesso.
'use strict';
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'mytravels_session';
const SESSION_DAYS = 60;

const randomToken = (bytes) => crypto.randomBytes(bytes).toString('base64url');
const digest = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function hashPassword(password, salt = randomToken(16)) {
  return { salt, hash: (await scrypt(password, salt, 64)).toString('hex') };
}

async function verifyPassword(password, user) {
  const { hash } = await hashPassword(password, user.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(user.hash, 'hex'));
}

function createSessions(store) {
  // Il sito usa il cookie, l'app sul telefono l'intestazione "Authorization".
  const tokenOf = (req) => /^Bearer ([A-Za-z0-9_-]+)$/.exec(req.headers.authorization || '')?.[1]
    ?? new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]+)`).exec(req.headers.cookie || '')?.[1];
  const alive = (session) => session && session.expires > Date.now();
  const expiry = () => Date.now() + SESSION_DAYS * 864e5;
  const attributes = (secure) => `Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
  return {
    /** mediaKey permette solo di scaricare le foto: serve all'app, che non può usare il cookie nelle immagini. */
    async create(username) {
      await store.sessions.deleteWhere((s) => s.expires <= Date.now());
      const token = randomToken(32);
      // Sul disco finisce solo l'impronta del codice di sessione.
      const mediaKey = digest(`media:${token}`);
      await store.sessions.set(digest(token), { username, expires: expiry(), media: digest(mediaKey) });
      return { token, mediaKey };
    },
    userOf(req) {
      const token = tokenOf(req);
      const session = token && store.sessions.get(digest(token));
      if (!alive(session)) return null;
      // Chi usa l'app con regolarità non deve ripetere l'accesso.
      if (req.headers.authorization && session.expires - Date.now() < (SESSION_DAYS / 2) * 864e5) {
        store.sessions.set(digest(token), { ...session, expires: expiry() }).catch(console.error);
      }
      return store.users.get(session.username);
    },
    userOfMediaKey(key) {
      if (!key) return null;
      const hashed = digest(key);
      const found = store.sessions.entries().find(([, session]) => session.media === hashed && alive(session));
      return found ? store.users.get(found[1].username) : null;
    },
    /** Dopo un cambio di nome o password. Le altre sessioni si chiudono se cambia la password. */
    async accountChanged(req, oldName, newName, closeOthers) {
      const current = digest(tokenOf(req) || '');
      for (const [key, session] of store.sessions.entries()) {
        if (session.username !== oldName) continue;
        if (closeOthers && key !== current) await store.sessions.delete(key);
        else await store.sessions.set(key, { ...session, username: newName });
      }
    },
    async destroy(req) {
      const token = tokenOf(req);
      if (token) await store.sessions.delete(digest(token));
    },
    cookie: (token, secure) => `${COOKIE}=${token}; Max-Age=${SESSION_DAYS * 86400}; ${attributes(secure)}`,
    clearCookie: (secure) => `${COOKIE}=; Max-Age=0; ${attributes(secure)}`,
  };
}

function createLimiter(max, windowMs) {
  const seen = new Map();
  return (key) => {
    const now = Date.now();
    if (seen.size > 5000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
    let entry = seen.get(key);
    if (!entry || entry.until <= now) seen.set(key, entry = { count: 0, until: now + windowMs });
    return ++entry.count <= max;
  };
}

module.exports = { randomToken, hashPassword, verifyPassword, createSessions, createLimiter };
