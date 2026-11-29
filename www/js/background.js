// "Modifica sfondo": colore, fantasia, emoji.

import { el, stickerStyle, applyBackground } from './render.js';
import { PATTERN_GROUPS, patternUrl } from './textures.js';
import { button, sheet, slider } from './ui.js';
import { uid } from './store.js';

const EMOJI = ('❤️ 💕 ✨ ⭐ 🌟 ☀️ 🌙 ☁️ 🌈 ❄️ 🌸 🌺 🌻 🌼 🌷 🌹 🍀 🌿 🍃 🍁 🌳 🌴 🌲 🌵 ⛰️ 🏔️ 🌋 🏖️ 🏝️ 🌊 🐚 ⛵ '
  + '✈️ 🚗 🚌 🚆 🚲 🛵 🛳️ 🎈 🧳 🎒 🗺️ 🧭 📍 📷 🎞️ 🎟️ ⛺ 🏕️ 🏰 ⛪ 🏛️ 🗼 🗽 🕌 ⛩️ 🌉 🎡 🇮🇹 🇫🇷 🇪🇸 🇬🇷 🇵🇹 🇬🇧 🇯🇵 🇺🇸 '
  + '🍝 🍕 🍷 🍇 🍋 🫒 🧀 🍞 🍦 🥐 ☕ 🍹 🥂 🐶 🐱 🐬 🦋 🐞 🐝 🕊️ 🦢 😊 😍 🥰 😎 🤩 😂 👫 💑 💏 🎉 🎁 🎶 💌 🖇️ 📌 🎀').split(' ');

const QUICK_COLORS = ['#ffffff', '#fbf3e0', '#f7d9d9', '#fbe3b8', '#fff4a8', '#d3ecc9', '#c9e6f2', '#d9d2f0', '#8a5a44', '#1f3a5f', '#222222'];

function hsvToRgb(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)].map((x) => Math.round(x * 255));
}
const toHex = (rgb) => `#${rgb.map((x) => x.toString(16).padStart(2, '0')).join('')}`;

function hexToHsv(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (v === r) h = ((g - b) / d + 6) % 6;
    else if (v === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: h * 60, s: v ? d / v : 0, v };
}

/** ctx: { page(): pagina corrente, change(fn), begin(), live(fn), end(), reservePanel(bool) } */
export function openBackgroundMenu(ctx) {
  const rounds = el('div', 'rounds');
  const handle = panel(ctx, 'Modifica sfondo', [rounds]);
  const item = (label, icon, className, onClick) => {
    const b = button('', 'round', () => { handle.finish(); onClick(); });
    const circle = el('i', className, icon);
    b.append(circle, el('span', '', label));
    rounds.append(b);
    return circle;
  };
  item('Colore', '', 'wheel-icon', () => openColor(ctx));
  const sample = item('Fantasia', '', '', () => openPatterns(ctx));
  sample.style.backgroundImage = `url(${patternUrl('marmoverde')})`;
  item('Aggiungi emoji', '😊', '', () => openEmoji(ctx));
}

function panel(ctx, title, content, options = {}) {
  ctx.reservePanel(true);
  return sheet(title, content, {
    onPrevious: options.onPrevious,
    onClose: () => { ctx.reservePanel(false); options.onClose?.(); },
  });
}

function openColor(ctx) {
  const current = ctx.page().bg;
  const hsv = hexToHsv(current?.type === 'color' ? current.value : '#ffffff');
  if (current?.type !== 'color') hsv.v = 1;

  const wrap = el('div', 'wheel-wrap');
  const canvas = el('canvas');
  const knob = el('div', 'wheel-knob');
  canvas.width = canvas.height = 240;
  wrap.append(canvas, knob);

  const c = canvas.getContext('2d');
  function paint() {
    const img = c.createImageData(240, 240);
    for (let y = 0; y < 240; y++) {
      for (let x = 0; x < 240; x++) {
        const dx = x - 119.500, dy = y - 119.500;
        const dist = Math.hypot(dx, dy) / 119.500;
        if (dist > 1.01) continue;
        const hue = (Math.atan2(dy, dx) * 180) / Math.PI;
        const rgb = hsvToRgb((hue + 360) % 360, Math.min(1, dist), hsv.v);
        const i = (y * 240 + x) * 4;
        img.data.set([...rgb, Math.round(Math.min(1, (1.01 - dist) * 120) * 255)], i);
      }
    }
    c.putImageData(img, 0, 0);
    const a = (hsv.h * Math.PI) / 180;
    knob.style.left = `${50 + Math.cos(a) * hsv.s * 50}%`;
    knob.style.top = `${50 + Math.sin(a) * hsv.s * 50}%`;
    knob.style.background = toHex(hsvToRgb(hsv.h, hsv.s, hsv.v));
  }
  const setColor = (value) => {
    ctx.live((page) => { page.bg = { type: 'color', value }; }, false);
    const target = ctx.node('.page.inner');
    if (target) applyBackground(target, ctx.page().bg);
  };
  const apply = () => { paint(); setColor(toHex(hsvToRgb(hsv.h, hsv.s, hsv.v))); };

  let picking = false;
  const pick = (e) => {
    const rect = wrap.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    hsv.h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    hsv.s = Math.min(1, Math.hypot(dx, dy) / (rect.width / 2));
    apply();
  };
  wrap.addEventListener('pointerdown', (e) => { picking = true; wrap.setPointerCapture(e.pointerId); ctx.begin(); pick(e); });
  wrap.addEventListener('pointermove', (e) => { if (picking) pick(e); });
  const stop = () => { if (picking) { picking = false; ctx.end(); } };
  wrap.addEventListener('pointerup', stop);
  wrap.addEventListener('pointercancel', stop);

  const light = slider('Luminosità', 0.1, 1, 0.01, hsv.v, (v) => { hsv.v = v; apply(); }, { onStart: ctx.begin, onEnd: ctx.end });

  const swatches = el('div', 'swatches');
  for (const color of QUICK_COLORS) {
    const b = button('', 'swatch', () => {
      Object.assign(hsv, hexToHsv(color));
      ctx.change((page) => { page.bg = { type: 'color', value: color }; });
      light.input.value = hsv.v;
      paint();
    });
    b.style.background = color;
    b.setAttribute('aria-label', color);
    swatches.append(b);
  }
  panel(ctx, 'Colore', [wrap, light, swatches], { onPrevious: () => openBackgroundMenu(ctx) });
  paint();
}

function openPatterns(ctx) {
  const list = el('div', 'pattern-groups');
  const waiting = [];
  const mark = () => {
    const bg = ctx.page().bg;
    for (const node of list.querySelectorAll('.pattern')) node.classList.toggle('active', bg?.type === 'pattern' && bg.value === node.dataset.id);
  };
  for (const [title, patterns] of PATTERN_GROUPS) {
    const grid = el('div', 'patterns');
    for (const [id, label] of patterns) {
      const b = button('', 'pattern', () => { ctx.change((page) => { page.bg = { type: 'pattern', value: id }; }); mark(); });
      b.dataset.id = id;
      const preview = el('i');
      waiting.push([preview, id]);
      b.append(preview, el('span', '', label));
      grid.append(b);
    }
    list.append(el('h3', '', title), grid);
  }
  panel(ctx, 'Fantasia', [list], { onPrevious: () => openBackgroundMenu(ctx) });
  mark();
  // Le anteprime si disegnano poche alla volta, così il menu si apre subito.
  const drawNext = () => {
    if (!list.isConnected) return;
    for (const [preview, id] of waiting.splice(0, 2)) preview.style.backgroundImage = `url(${patternUrl(id)})`;
    if (waiting.length) setTimeout(drawNext, 15);
  };
  setTimeout(drawNext, 30);
}

function openEmoji(ctx) {
  let handle;
  const add = (char) => {
    const n = ctx.page().stickers.length;
    const s = { id: uid(), char, x: 74 + ((n * 7) % 18) - 6, y: 13 + ((n * 9) % 14), size: 14, sx: 1, sy: 1, rot: 0 };
    ctx.change((page) => { page.stickers.push(s); });
    handle.finish();
    openStickerControls(ctx, s.id);
  };
  const row = el('form', 'emoji-input');
  const input = el('input');
  input.type = 'text';
  input.placeholder = 'Oppure scrivi un’emoji dalla tastiera';
  row.append(input, el('button', 'btn', 'Aggiungi'));
  row.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = new Intl.Segmenter().segment(input.value.trim())[Symbol.iterator]().next().value;
    if (first) add(first.segment);
  });
  const grid = el('div', 'emoji-grid');
  for (const char of EMOJI) grid.append(button(char, '', () => add(char)));
  handle = panel(ctx, 'Aggiungi emoji', [row, grid], { onPrevious: () => openBackgroundMenu(ctx) });
}

export function openStickerControls(ctx, id) {
  const find = (page) => page.stickers.find((s) => s.id === id);
  const sticker = find(ctx.page());
  if (!sticker) return;
  const node = () => ctx.node(`.sticker[data-id="${id}"]`);
  const control = (label, key, min, max, step) => slider(label, min, max, step, sticker[key], (v) => {
    ctx.live((page) => { find(page)[key] = v; }, false);
    const target = node();
    if (target) stickerStyle(target, find(ctx.page()));
  }, { onStart: ctx.begin, onEnd: ctx.end });

  let handle;
  const remove = button('🗑 Elimina emoji', 'btn danger', () => {
    handle.finish();
    ctx.change((page) => { page.stickers = page.stickers.filter((s) => s.id !== id); });
  });
  ctx.select(id);
  handle = panel(ctx, 'Emoji', [
    control('Grandezza', 'size', 5, 60, 0.5),
    control('Larghezza', 'sx', 0.4, 3, 0.05),
    control('Altezza', 'sy', 0.4, 3, 0.05),
    control('Rotazione', 'rot', -180, 180, 1),
    remove,
  ], { onClose: () => ctx.select(null) });
}
