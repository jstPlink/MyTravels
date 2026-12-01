// Chiamate al server. Il sito parla con il proprio indirizzo e usa il cookie;
// l'app sul telefono usa l'indirizzo scelto all'accesso e un codice di sessione.

export const isApp = Boolean(window.Capacitor?.isNativePlatform?.());

const KEY = 'mytravels.session';
/** Versione minima del server: la 2 capisce le pagine a moduli. */
export const SERVER_FORMAT = 2;
export const OLD_SERVER = 'Il server va aggiornato prima di usare questa versione';

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}
/** Solo nell'app: { server, token, mediaKey } */
let session = isApp ? read() : {};

export const serverUrl = () => session.server || '';

export function setSession(next) {
  session = next;
  try { localStorage.setItem(KEY, JSON.stringify(session)); } catch (error) { console.error(error); }
}
export const setServer = (server) => setSession(server === session.server ? session : { server });
/** Esce, ma ricorda l'indirizzo del server per il prossimo accesso. */
export const forgetSession = () => setSession({ server: session.server });

/**
 * Indirizzo completo del server, partendo da protocollo scelto e indirizzo scritto.
 * Se si incolla un indirizzo che inizia con http:// o https://, vale quello.
 */
export function normalizeServer(text, protocol = 'https') {
  const value = text.trim();
  if (!value) return null;
  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `${protocol}://${value}`).origin;
  } catch {
    return null;
  }
}

/** Indirizzo di una foto, utilizzabile direttamente in un <img>. */
export const mediaUrl = (path) => `${serverUrl()}/api/${path}${session.mediaKey ? `?key=${session.mediaKey}` : ''}`;

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let onExpired = () => {};
export const onSessionExpired = (callback) => { onExpired = callback; };

export async function api(path, { method = 'GET', body, raw, type, keepalive } = {}) {
  const headers = { 'X-MyTravels': '1' };
  if (session.token) headers.Authorization = `Bearer ${session.token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (raw !== undefined) headers['Content-Type'] = type;
  const payload = raw ?? (body === undefined ? undefined : JSON.stringify(body));
  let response;
  let data;
  try {
    response = await fetch(`${serverUrl()}/api/${path}`, {
      method,
      headers,
      body: payload,
      credentials: isApp ? 'omit' : 'same-origin',
      // Il browser accetta "keepalive" solo per richieste piccole.
      keepalive: Boolean(keepalive) && (payload?.length ?? 0) < 60000,
    });
  } catch {
    throw new ApiError('Server non raggiungibile: controlla la connessione', 0);
  }
  try {
    data = await response.json();
  } catch {
    throw new ApiError(response.ok ? 'A questo indirizzo non risponde MyTravels' : `Errore ${response.status}`, response.status);
  }
  if (!response.ok) {
    if (data?.code === 'login') onExpired();
    throw new ApiError(data?.error || `Errore ${response.status}`, response.status, data?.code);
  }
  return data;
}
