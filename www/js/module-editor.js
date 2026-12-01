// Aggiunta dei moduli e finestre che si aprono con il doppio tocco.

import { el, clampPhoto } from './render.js';
import { button, slider, dialog, cropEditor } from './ui.js';
import { DECO_GROUPS, decoUrl } from './decorations.js';
import {
  ratioOf, TYPES, SHAPES, FRAMES, FONTS, PAPERS, TAPES, INK_COLORS, NOTE_COLORS, STAMP_COLORS,
} from './modules.js';

const EMOJI = ('❤️ 💕 ✨ ⭐ 🌟 ☀️ 🌙 ☁️ 🌈 ❄️ 🌸 🌺 🌻 🌼 🌷 🌹 🍀 🌿 🍃 🍁 🌳 🌴 🌲 🌵 ⛰️ 🏔️ 🌋 🏖️ 🏝️ 🌊 🐚 ⛵ '
  + '✈️ 🚗 🚌 🚆 🚲 🛵 🛳️ 🎈 🧳 🎒 🗺️ 🧭 📍 📷 🎞️ 🎟️ ⛺ 🏕️ 🏰 ⛪ 🏛️ 🗼 🗽 🕌 ⛩️ 🌉 🎡 🇮🇹 🇫🇷 🇪🇸 🇬🇷 🇵🇹 🇬🇧 🇯🇵 🇺🇸 '
  + '🍝 🍕 🍷 🍇 🍋 🫒 🧀 🍞 🍦 🥐 ☕ 🍹 🥂 🐶 🐱 🐬 🦋 🐞 🐝 🕊️ 🦢 😊 😍 🥰 😎 🤩 😂 👫 💑 💏 🎉 🎁 🎶 💌 🖇️ 📌 🎀').split(' ');

/** Menu del pulsante "Aggiungi": restituisce il tipo scelto con onPick. */
export function openAddMenu(openPanel, onPick) {
  const grid = el('div', 'add-grid');
  let handle;
  for (const [type, info] of Object.entries(TYPES)) {
    const b = button('', 'round', () => { handle.finish(); onPick(type); });
    b.append(el('i', '', info.icon), el('span', '', info.label));
    grid.append(b);
  }
  handle = openPanel('Aggiungi alla pagina', [grid]);
}

/** Catalogo delle decorazioni, diviso per argomento. */
export function openDecoPicker(openPanel, title, onPick) {
  const list = el('div', 'pattern-groups');
  let handle;
  for (const [group, items] of DECO_GROUPS) {
    const grid = el('div', 'deco-grid');
    for (const item of items) {
      const b = button('', 'deco-item', () => { handle.finish(); onPick(item.id, item.width); });
      const preview = el('i');
      preview.style.backgroundImage = `url("${decoUrl(item.id)}")`;
      b.append(preview, el('span', '', item.label));
      grid.append(b);
    }
    list.append(el('h3', '', group), grid);
  }
  handle = openPanel(title, [list]);
}

/** Elenco di emoji, con la possibilità di scriverne una dalla tastiera. */
export function openEmojiPicker(openPanel, title, onPick) {
  let handle;
  const done = (char) => { handle.finish(); onPick(char); };
  const row = el('form', 'emoji-input');
  const input = el('input');
  input.type = 'text';
  input.placeholder = 'Oppure scrivi un’emoji dalla tastiera';
  row.append(input, el('button', 'btn', 'OK'));
  row.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = new Intl.Segmenter().segment(input.value.trim())[Symbol.iterator]().next().value;
    if (first) done(first.segment);
  });
  const grid = el('div', 'emoji-grid');
  for (const char of EMOJI) grid.append(button(char, '', () => done(char)));
  handle = openPanel(title, [row, grid]);
}

/** Pulsanti a scelta singola. */
function chips(label, options, current, onPick) {
  const box = el('div', 'chips-box');
  const row = el('div', 'chips');
  for (const [value, text] of Object.entries(options)) {
    const b = button(text, `chip${value === current ? ' active' : ''}`, () => {
      for (const other of row.children) other.classList.toggle('active', other === b);
      onPick(value);
    });
    row.append(b);
  }
  box.append(el('strong', '', label), row);
  return box;
}

function colors(label, list, current, onPick) {
  const box = el('div', 'chips-box');
  const row = el('div', 'swatches');
  for (const color of list) {
    const b = button('', `swatch${color === current ? ' active' : ''}`, () => {
      for (const other of row.children) other.classList.toggle('active', other === b);
      onPick(color);
    });
    b.style.background = color;
    b.setAttribute('aria-label', color);
    row.append(b);
  }
  box.append(el('strong', '', label), row);
  return box;
}

/** Sopra, sotto, copia, elimina: uguali per tutti i moduli. */
function layerButtons(act) {
  const row = el('div', 'buttons layer-buttons');
  row.append(
    button('⬆ Davanti', 'btn', () => act('front')),
    button('⬇ Dietro', 'btn', () => act('back')),
    button('⧉ Duplica', 'btn', () => act('duplicate')),
    button('🗑 Elimina', 'btn danger', () => act('delete')),
  );
  return row;
}

/**
 * Moduli con del testo: si scrive in una finestra in alto, lontana dalla tastiera.
 * Restituisce { patch, action } oppure null se si annulla.
 */
function textDialog(module, fresh) {
  return new Promise((resolve) => {
    const work = { ...module };
    const content = [];
    const titles = { text: 'Testo', postit: 'Post-it', place: 'Luogo e data', stamp: 'Timbro' };

    const field = (value, placeholder, rows, max) => {
      const input = el(rows > 1 ? 'textarea' : 'input');
      if (rows > 1) input.rows = rows;
      else input.type = 'text';
      input.maxLength = max;
      input.value = value;
      input.placeholder = placeholder;
      return input;
    };

    let main;
    if (module.type === 'text' || module.type === 'postit') {
      main = field(work.text, 'Scrivi qui 😊', 3, 400);
      content.push(main);
    } else {
      main = field(work.text, module.type === 'place' ? 'Dove? es. Parigi' : 'es. PARIGI', 1, 40);
      const date = field(work.date, 'Data (puoi lasciarla vuota)', 1, 40);
      date.addEventListener('input', () => { work.date = date.value.trim(); });
      content.push(main, date);
    }

    if (module.type === 'text') {
      const preview = () => {
        main.className = `font-${work.font}`;
        main.style.textAlign = work.align;
      };
      content.push(
        chips('Carattere', FONTS, work.font, (v) => { work.font = v; preview(); }),
        colors('Colore del testo', INK_COLORS, work.color, (v) => { work.color = v; }),
        chips('Sfondo', PAPERS, work.paper, (v) => { work.paper = v; }),
        chips('Allineamento', { left: 'Sinistra', center: 'Centro', right: 'Destra' }, work.align, (v) => { work.align = v; preview(); }),
      );
      preview();
    }
    if (module.type === 'postit') {
      main.className = 'font-script';
      content.push(colors('Colore del foglietto', NOTE_COLORS, work.color, (v) => { work.color = v; }));
    }
    if (module.type === 'text' || module.type === 'postit') {
      content.push(slider('Grandezza testo', 5, 32, 0.5, work.size, (v) => { work.size = v; }));
    }
    if (module.type === 'stamp') {
      content.push(colors('Inchiostro', STAMP_COLORS, work.color, (v) => { work.color = v; }));
    }

    let handle;
    const finish = (action) => {
      handle.close();
      resolve(action === 'cancel' ? null : { patch: { ...work, text: main.value.trim() }, action });
    };
    const row = el('div', 'buttons');
    row.append(button('Annulla', 'btn', () => finish('cancel')), button('Fatto', 'btn primary', () => finish(null)));
    content.push(layerButtons(finish), row);
    handle = dialog(titles[module.type], content, () => finish('cancel'));
    if (fresh) main.focus();
  });
}

/**
 * Apre la modifica di un modulo.
 * ctx: { module(), change(patch), act(azione), begin(), live(patch), end(), openPanel(), pickImage() }
 */
export async function editModule(ctx, { fresh = false } = {}) {
  const module = ctx.module();
  if (!module) return;

  if (['text', 'postit', 'place', 'stamp'].includes(module.type)) {
    const result = await textDialog(module, fresh);
    if (!result) return;
    const { text, date, font, color, paper, align, size } = result.patch;
    const patch = Object.fromEntries(Object.entries({ text, date, font, color, paper, align, size }).filter(([, v]) => v !== undefined));
    ctx.change(patch);
    if (result.action) ctx.act(result.action);
    return;
  }

  // Foto ancora vuota: il doppio tocco apre subito la galleria.
  if (module.type === 'photo' && !module.photo) {
    await ctx.pickImage();
    return;
  }

  let handle;
  const act = (action) => { handle.finish(); ctx.act(action); };
  const content = [];

  if (module.type === 'photo') {
    const tools = el('div', 'buttons photo-buttons');
    tools.append(
      button('🖼️ Cambia foto', 'btn primary', () => { handle.finish(); ctx.pickImage(); }),
      button('✂️ Ritaglia', 'btn', async () => {
        handle.finish();
        const current = ctx.module();
        const photo = await cropEditor(current.photo, 'Sistema la foto', ratioOf(current), current.shape === 'round');
        if (photo) ctx.change({ photo });
      }),
    );
    content.push(
      tools,
      chips('Forma', Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, s.label])), module.shape, (shape) => {
        const photo = clampPhoto({ ...ctx.module().photo }, SHAPES[shape].ratio);
        ctx.change({ shape, photo });
      }),
      chips('Cornice', FRAMES, module.frame, (value) => ctx.change({ frame: value })),
    );
  }
  if (module.type === 'deco') {
    const tools = el('div', 'buttons photo-buttons');
    tools.append(
      button('🌿 Cambia', 'btn primary', () => {
        handle.finish();
        openDecoPicker(ctx.openPanel, 'Cambia decorazione', (kind) => ctx.change({ kind }));
      }),
      button('⇋ Specchia', 'btn', () => ctx.change({ flip: !ctx.module().flip })),
    );
    content.push(tools);
  }
  if (module.type === 'tape') {
    content.push(chips('Modello', TAPES, module.style, (style) => ctx.change({ style })));
  }
  if (module.type === 'emoji') {
    const stretch = (label, key) => slider(label, 0.4, 3, 0.05, module[key] ?? 1, (v) => ctx.live({ [key]: v }), { onStart: ctx.begin, onEnd: ctx.end });
    content.push(
      button('😊 Cambia emoji', 'btn', () => {
        handle.finish();
        openEmojiPicker(ctx.openPanel, 'Cambia emoji', (char) => ctx.change({ char }));
      }),
      stretch('Larghezza', 'sx'),
      stretch('Altezza', 'sy'),
    );
  }
  content.push(layerButtons(act));
  handle = ctx.openPanel(TYPES[module.type].label, content);
}
