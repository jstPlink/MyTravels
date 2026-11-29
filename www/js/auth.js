// Schermata di accesso e creazione utente (versione web).

import { api } from './api.js';

const $ = (id) => document.getElementById(id);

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
      $('authSwitch').hidden = !registration;
      $('authConfirmRow').hidden = !create;
      form.confirm.required = create;
      form.password.autocomplete = create ? 'new-password' : 'current-password';
      form.confirm.value = '';
    };
    const say = (text) => { $('authMessage').textContent = text; };

    form.reset();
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
      try {
        const { user } = await api(creating ? 'register' : 'login', {
          method: 'POST',
          body: { username: form.username.value, password: form.password.value },
        });
        form.reset();
        resolve(user);
      } catch (error) {
        // Utente inesistente: si passa direttamente alla creazione.
        if (error.code === 'no_user' && registration) {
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
