// Schermata di accesso e creazione utente. Nell'app si sceglie anche il server.

import { api, isApp, serverUrl, setServer, setSession, normalizeServer, ApiError, SERVER_FORMAT, OLD_SERVER } from './api.js';

const $ = (id) => document.getElementById(id);

/** Nel campo resta solo l'indirizzo; il protocollo lo indica il selettore. */
function showServer(form, server) {
  if (!server) return;
  const url = new URL(server);
  form.protocol.value = url.protocol === 'http:' ? 'http' : 'https';
  form.server.value = url.host;
}

/** Mostra il modulo e termina quando l'utente è entrato. */
export function signIn(registration, message = '') {
  return new Promise((resolve) => {
    const form = $('authForm');
    let creating = false;
    const setMode = (create) => {
      creating = create;
      $('authTitle').textContent = create ? 'Crea il tuo utente' : 'Accedi';
      $('authSubmit').textContent = create ? 'Crea utente' : 'Entra';
      $('authSwitch').textContent = create ? 'Ho già un utente' : 'Non hai un utente? Crealo';
      // Nell'app non si sa ancora se il server accetta nuovi utenti: lo dirà lui.
      $('authSwitch').hidden = !registration && !isApp;
      $('authConfirmRow').hidden = !create;
      form.confirm.required = create;
      form.password.autocomplete = create ? 'new-password' : 'current-password';
      form.confirm.value = '';
    };
    const say = (text) => { $('authMessage').textContent = text; };

    form.reset();
    $('authServerRow').hidden = !isApp;
    form.server.required = isApp;
    showServer(form, serverUrl());
    setMode(false);
    say(message);
    $('authSwitch').onclick = () => { setMode(!creating); say(''); };

    form.onsubmit = async (event) => {
      event.preventDefault();
      if (creating && form.password.value !== form.confirm.value) {
        say('Le due password sono diverse');
        return;
      }
      $('authSubmit').disabled = true;
      say('');
      let canRegister = registration;
      try {
        if (isApp) {
          const server = normalizeServer(form.server.value, form.protocol.value);
          if (!server) throw new ApiError('L’indirizzo del server non è valido', 0);
          setServer(server);
          showServer(form, server);
          const info = await api('me');
          if (!(info.format >= SERVER_FORMAT)) throw new ApiError(OLD_SERVER, 0);
          canRegister = info.registration;
        }
        const result = await api(creating ? 'register' : 'login', {
          method: 'POST',
          body: { username: form.username.value, password: form.password.value, ...(isApp && { client: 'app' }) },
        });
        if (isApp) setSession({ server: serverUrl(), token: result.token, mediaKey: result.mediaKey });
        form.reset();
        resolve(result.user);
      } catch (error) {
        // Utente inesistente: si passa direttamente alla creazione.
        if (error.code === 'no_user' && canRegister) {
          setMode(true);
          say('Questo utente non esiste ancora: ripeti la password per crearlo.');
          form.confirm.focus();
        } else {
          say(error.message);
        }
      } finally {
        $('authSubmit').disabled = false;
      }
    };
  });
}
