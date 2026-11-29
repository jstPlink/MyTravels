// Finestra "Condividi": crea link con scadenza, li modifica e li disattiva.

import { api, serverUrl } from './api.js';
import * as native from './native.js';
import { el } from './render.js';
import { ask, panel, button, toast } from './ui.js';

const DAY = 24 * 60 * 60 * 1000;
const PRESETS = [
  ['1d', '1 giorno', DAY],
  ['7d', '7 giorni', 7 * DAY],
  ['30d', '30 giorni', 30 * DAY],
  ['never', 'Senza scadenza', null],
  ['custom', 'Scegli data e ora…'],
];

// Nell'app il link punta al server, non alla pagina interna dell'app.
const linkOf = (token) => `${serverUrl() || location.origin}/s/${token}`;
const dateText = (ms) => new Date(ms).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' });
/** Valore per un campo "datetime-local", nell'ora del dispositivo. */
const inputValue = (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

/** Menu a tendina della scadenza, con campo data quando serve. */
function expiryPicker(initial) {
  const node = el('div', 'expiry');
  const select = el('select');
  for (const [value, label] of PRESETS) select.append(new Option(label, value));
  const input = el('input');
  input.type = 'datetime-local';
  if (initial === undefined) select.value = '7d';
  else if (initial === null) select.value = 'never';
  else select.value = 'custom';
  input.value = inputValue(Math.max(initial ?? 0, Date.now() + DAY));
  const sync = () => { input.hidden = select.value !== 'custom'; };
  select.addEventListener('change', sync);
  sync();
  node.append(select, input);
  return {
    node,
    /** null = senza scadenza; undefined = data non valida. */
    value() {
      if (select.value === 'custom') {
        const ms = new Date(input.value).getTime();
        return ms > Date.now() ? ms : undefined;
      }
      const length = PRESETS.find(([v]) => v === select.value)[2];
      return length === null ? null : Date.now() + length;
    },
  };
}

async function copy(text, field) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Senza https gli appunti moderni non sono disponibili.
    field.select();
    if (!document.execCommand('copy')) { toast('Seleziona il link e copialo a mano', 4000); return; }
  }
  toast('Link copiato ✓');
}

export async function openShareDialog(album) {
  const list = el('div', 'share-list');
  const picker = expiryPicker();
  const create = button('Crea link', 'btn primary', () => run(async () => {
    const expiresAt = readExpiry(picker);
    if (expiresAt === undefined) return;
    await api(`albums/${album.id}/shares`, { method: 'POST', body: { expiresAt } });
    await reload();
  }));
  const box = el('div', 'share-new');
  box.append(el('strong', '', 'Nuovo link · scadenza'), picker.node, create);
  const note = el('p', '', 'Chi ha il link può sfogliare l’album senza accedere, ma non modificarlo. Vede sempre l’ultima versione salvata.');
  const handle = panel(`Condividi “${album.name}”`, [note, box, list]);

  function readExpiry(source) {
    const value = source.value();
    if (value === undefined) toast('Scegli una data futura');
    return value;
  }

  async function run(action) {
    try {
      await action();
    } catch (error) {
      toast(error.message, 4000);
    }
  }

  async function reload() {
    const shares = await api(`albums/${album.id}/shares`);
    list.replaceChildren(...shares.map(row));
    if (!shares.length) list.append(el('p', 'share-empty', 'Nessun link attivo per questo album.'));
  }

  function row(share) {
    const node = el('div', 'share-row');
    const field = el('input');
    field.type = 'text';
    field.readOnly = true;
    field.value = linkOf(share.token);
    const over = share.expiresAt !== null && share.expiresAt <= Date.now();
    const status = el('span', over ? 'share-status over' : 'share-status',
      share.expiresAt === null ? 'Senza scadenza' : `${over ? 'Scaduto il' : 'Scade il'} ${dateText(share.expiresAt)}`);

    const editor = el('div', 'share-edit');
    editor.hidden = true;
    const next = expiryPicker(share.expiresAt);
    editor.append(next.node, button('Salva scadenza', 'btn primary', () => run(async () => {
      const expiresAt = readExpiry(next);
      if (expiresAt === undefined) return;
      await api(`shares/${share.token}`, { method: 'PATCH', body: { expiresAt } });
      await reload();
    })));

    const actions = el('div', 'buttons');
    actions.append(
      button('Copia', 'btn', () => copy(field.value, field)),
      button('Scadenza', 'btn', () => { editor.hidden = !editor.hidden; }),
      button('Disattiva', 'btn danger', () => run(async () => {
        const sure = await ask('Disattivare il link?', 'Chi lo ha ricevuto non potrà più aprire l’album.', [
          { label: 'Annulla', value: false },
          { label: 'Disattiva', value: true, style: 'danger' },
        ]);
        if (!sure) return;
        await api(`shares/${share.token}`, { method: 'DELETE' });
        await reload();
      })),
    );
    if ((native.available || navigator.share) && !over) {
      actions.prepend(button('Invia', 'btn', () => run(async () => {
        if (native.available) await native.shareText(field.value, album.name);
        else await navigator.share({ title: album.name, url: field.value }).catch(() => {});
      })));
    }
    node.append(field, status, actions, editor);
    return node;
  }

  try {
    await reload();
  } catch (error) {
    handle.close();
    toast(error.message, 4000);
  }
}
