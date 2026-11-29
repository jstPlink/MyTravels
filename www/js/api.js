// Chiamate al server (solo nella versione web).

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let onExpired = () => {};
export const onSessionExpired = (callback) => { onExpired = callback; };

export async function api(path, { method = 'GET', body, raw, type, keepalive } = {}) {
  const headers = { 'X-MyTravels': '1' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (raw !== undefined) headers['Content-Type'] = type;
  const payload = raw ?? (body === undefined ? undefined : JSON.stringify(body));
  let response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers,
      body: payload,
      // Il browser accetta "keepalive" solo per richieste piccole.
      keepalive: Boolean(keepalive) && (payload?.length ?? 0) < 60000,
    });
  } catch {
    throw new ApiError('Server non raggiungibile: controlla la connessione', 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (data.code === 'login') onExpired();
    throw new ApiError(data.error || `Errore ${response.status}`, response.status, data.code);
  }
  return data;
}
