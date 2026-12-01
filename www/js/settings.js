// Impostazioni: cambio di nome utente e password, uscita.

import { api, isApp, serverUrl, forgetSession } from './api.js';
import { el } from './render.js';
import { panel, button, slider, toast } from './ui.js';
import * as native from './native.js';

function field(label, type, autocomplete, value = '') {
  const row = el('label', 'field', label);
  const input = el('input');
  input.type = type;
  input.autocomplete = autocomplete;
  input.autocapitalize = 'none';
  input.spellcheck = false;
  input.maxLength = type === 'password' ? 200 : 30;
  input.value = value;
  row.append(input);
  return { row, input };
}

/** Solo nell'app: ogni telefono disegna le icone in Home con proporzioni diverse. */
function iconSize() {
  const box = el('div', 'settings');
  const value = el('span', 'settings-server');
  const show = (scale) => { value.textContent = `${scale}% · cambia tutte le icone degli album in Home`; };
  const row = slider('Grandezza', 60, 100, 5, 100, show, {
    onEnd: () => native.setIconScale(Number(row.input.value)).catch((error) => toast(error.message)),
  });
  box.append(el('strong', '', 'Icone in Home'), row, value);
  native.getIconScale().then((scale) => { row.input.value = scale; show(scale); }).catch(console.error);
  return box;
}

async function logout() {
  try {
    await api('logout', { method: 'POST' });
  } catch (error) {
    // Nell'app si può uscire anche se il server non risponde (per esempio per cambiarlo).
    if (!isApp) { toast(error.message); return; }
  }
  forgetSession();
  location.reload();
}

export function openSettings(username, onRenamed) {
  let current = username;
  const name = field('Nome utente', 'text', 'username', current);
  const password = field('Nuova password (vuota = non cambiarla)', 'password', 'new-password');
  const confirm = field('Ripeti la nuova password', 'password', 'new-password');
  const old = field('Password attuale', 'password', 'current-password');
  const message = el('p', 'auth-message');
  message.setAttribute('role', 'alert');

  const form = el('form', 'settings');
  const save = el('button', 'btn primary', 'Salva modifiche');
  form.append(name.row, password.row, confirm.row, old.row, message, save);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const nextName = name.input.value.trim().toLowerCase();
    const problem = password.input.value !== confirm.input.value ? 'Le due nuove password sono diverse'
      : nextName === current && !password.input.value ? 'Non hai cambiato nulla'
      : !old.input.value ? 'Scrivi la password attuale' : '';
    message.textContent = problem;
    if (problem) return;
    save.disabled = true;
    try {
      const { user } = await api('account', {
        method: 'POST',
        body: { username: nextName, newPassword: password.input.value, currentPassword: old.input.value },
      });
      current = user.username;
      name.input.value = current;
      for (const f of [password, confirm, old]) f.input.value = '';
      onRenamed(current);
      toast('Modifiche salvate ✓');
    } catch (error) {
      message.textContent = error.message;
    } finally {
      save.disabled = false;
    }
  });

  const content = [form];
  if (native.available) content.push(iconSize());
  if (isApp) content.push(el('p', 'settings-server', `Server: ${serverUrl()}`));
  content.push(button(isApp ? 'Esci o cambia server' : 'Esci', 'btn danger', logout));
  panel('Impostazioni', content);
}
