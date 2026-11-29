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
  const tokenOf = (req) => new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]+)`).exec(req.headers.cookie || '')?.[1];
  const attributes = (secure) => `Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
  return {
    async create(username) {
      await store.sessions.deleteWhere((s) => s.expires <= Date.now());
      const token = randomToken(32);
      // Sul disco finisce solo l'impronta del codice di sessione.
      await store.sessions.set(digest(token), { username, expires: Date.now() + SESSION_DAYS * 864e5 });
      return token;
    },
    userOf(req) {
      const token = tokenOf(req);
      const session = token && store.sessions.get(digest(token));
      return session && session.expires > Date.now() ? store.users.get(session.username) : null;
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
