// Finestre, pannelli, ritaglio foto e foto ingrandita.

import { el, frame, placeImage, clampPhoto } from './render.js';

const overlays = document.getElementById('overlays');
const stack = []; // sovrapposizioni aperte, per il tasto "indietro" di Android

function open(node, onBack) {
  const handle = {
    node,
    close() {
      const i = stack.indexOf(handle);
      if (i >= 0) stack.splice(i, 1);
      node.remove();
    },
  };
  handle.back = onBack ?? handle.close;
  stack.push(handle);
  overlays.append(node);
  return handle;
}

export const hasOverlay = () => stack.length > 0;
export const backOverlay = () => stack[stack.length - 1]?.back();
export const closeAllOverlays = () => [...stack].forEach((h) => h.close());

export function button(label, className, onClick) {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

let toastTimer;
export function toast(message, time = 2600) {
  const node = document.getElementById('toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), time);
}

/** choices: [{ label, value, style }]. Restituisce il value scelto, oppure null. */
export function ask(title, message, choices, { column = false } = {}) {
  return new Promise((resolve) => {
    const back = el('div', 'backdrop');
    const box = el('div', 'dialog');
    box.append(el('h2', '', title));
    if (message) box.append(el('p', '', message));
    const row = el('div', `buttons${column ? ' column' : ''}`);
    let handle;
    const finish = (value) => { handle.close(); resolve(value); };
    for (const c of choices) row.append(button(c.label, `btn ${c.style ?? ''}`, () => finish(c.value)));
    box.append(row);
    back.append(box);
    handle = open(back, () => finish(null));
  });
}

/** Finestra con contenuto libero e pulsante "Chiudi". */
export function panel(title, content) {
  const back = el('div', 'backdrop');
  const box = el('div', 'dialog');
  const row = el('div', 'buttons');
  let handle;
  row.append(button('Chiudi', 'btn', () => handle.close()));
  box.append(el('h2', '', title), ...content, row);
  back.append(box);
  handle = open(back);
  return handle;
}

export function askText(title, value, okLabel = 'OK') {
  return new Promise((resolve) => {
    const back = el('div', 'backdrop top');
    const box = el('form', 'dialog');
    const input = el('input');
    input.type = 'text';
    input.value = value;
    input.maxLength = 30;
    let handle;
    const finish = (v) => { handle.close(); resolve(v); };
    const row = el('div', 'buttons');
    const ok = el('button', 'btn primary', okLabel);
    row.append(button('Annulla', 'btn', () => finish(null)), ok);
    box.append(el('h2', '', title), input, row);
    box.addEventListener('submit', (e) => { e.preventDefault(); finish(input.value.trim() || value); });
    back.append(box);
    handle = open(back, () => finish(null));
    input.focus();
    input.select();
  });
}

export function slider(label, min, max, step, value, onInput, { onStart, onEnd } = {}) {
  const row = el('label', 'slider');
  const input = el('input');
  input.type = 'range';
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = value;
  let active = false;
  input.addEventListener('input', () => {
    if (!active) { active = true; onStart?.(); }
    onInput(Number(input.value));
  });
  input.addEventListener('change', () => { active = false; onEnd?.(); });
  row.append(el('span', '', label), input);
  row.input = input;
  return row;
}

/** Pannello in basso che lascia visibile la pagina mentre la si modifica. */
export function sheet(title, content, { onClose, onPrevious } = {}) {
  const node = el('div', 'sheet');
  const head = el('div', 'sheet-head');
  let handle;
  const close = () => { handle.close(); onClose?.(); };
  if (onPrevious) head.append(button('‹ Indietro', 'btn', () => { close(); onPrevious(); }));
  head.append(el('h2', '', title), button('Fatto', 'btn primary', close));
  node.append(head, ...content);
  handle = open(node, close);
  handle.finish = close;
  return handle;
}

/** Finestra in alto con contenuto libero (i pulsanti li mette chi la apre). */
export function dialog(title, content, onBack) {
  const back = el('div', 'backdrop top');
  const box = el('div', 'dialog');
  box.append(el('h2', '', title), ...content);
  back.append(box);
  return open(back, onBack);
}

/** Zoom, spostamento e rotazione. La foto copre sempre tutto il riquadro. */
export function cropEditor(photo, title, ratio = 1, round = false) {
  return new Promise((resolve) => {
    const work = clampPhoto({ ...photo }, ratio);
    const root = el('div', 'cropper');
    let handle;
    const finish = (v) => { handle.close(); removeEventListener('resize', size); resolve(v); };

    const head = el('header');
    head.append(
      button('Annulla', 'btn', () => finish(null)),
      el('h2', '', title),
      button('Conferma', 'btn primary', () => finish(work)),
    );

    const area = el('div', 'crop-area');
    const box = el('div', round ? 'crop-frame round' : 'crop-frame');
    const picture = frame(work, ratio);
    box.append(picture, el('div', 'crop-grid'));
    area.append(box);

    const zoom = slider('Zoom', 1, 6, 0.01, work.zoom, (v) => { work.zoom = v; update(); });
    function update() {
      clampPhoto(work, ratio);
      placeImage(picture.firstChild, work, ratio);
      zoom.input.value = work.zoom;
    }
    const tools = el('div', 'buttons');
    tools.append(
      button('⟳ Ruota', 'btn', () => {
        work.rot = (work.rot + 90) % 360;
        [work.cx, work.cy] = [-work.cy / ratio, work.cx * ratio];
        update();
      }),
      button('Centra e adatta', 'btn', () => { Object.assign(work, { zoom: 1, cx: 0, cy: 0 }); update(); }),
    );
    root.append(head, area, zoom, tools);
    handle = open(root, () => finish(null));

    function size() {
      const width = Math.max(80, Math.min(area.clientWidth, area.clientHeight * ratio) - 4);
      box.style.width = `${width}px`;
      box.style.height = `${width / ratio}px`;
    }
    size();
    addEventListener('resize', size);

    // Un dito sposta la foto, due dita ingrandiscono o rimpiccioliscono.
    const fingers = new Map();
    const middle = () => {
      const pts = [...fingers.values()];
      const x = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const y = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      const spread = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
      return { x, y, spread };
    };
    box.addEventListener('pointerdown', (e) => {
      box.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    box.addEventListener('pointermove', (e) => {
      if (!fingers.has(e.pointerId)) return;
      const before = middle();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const after = middle();
      const rect = box.getBoundingClientRect();
      if (before.spread > 0 && after.spread > 0) {
        const old = work.zoom;
        work.zoom = Math.min(6, Math.max(1, old * (after.spread / before.spread)));
        // Lo zoom resta centrato tra le due dita.
        const k = work.zoom / old;
        const fx = (after.x - rect.left) / rect.width - 0.5;
        const fy = (after.y - rect.top) / rect.height - 0.5;
        work.cx = fx + (work.cx - fx) * k;
        work.cy = fy + (work.cy - fy) * k;
      }
      work.cx += (after.x - before.x) / rect.width;
      work.cy += (after.y - before.y) / rect.height;
      update();
    });
    const lift = (e) => fingers.delete(e.pointerId);
    box.addEventListener('pointerup', lift);
    box.addEventListener('pointercancel', lift);
  });
}

/** Foto singola ingrandita; un altro tocco la chiude. */
export function lightbox(photo, ratio = 1) {
  const root = el('div', 'lightbox');
  const figure = el('figure');
  const picture = frame(photo, ratio);
  const width = Math.min(innerWidth * 0.92, innerHeight * 0.82 * ratio) - 20;
  picture.style.width = `${width}px`;
  picture.style.height = `${width / ratio}px`;
  figure.append(picture);
  root.append(figure);
  const handle = open(root);
  root.addEventListener('click', () => handle.close());
}
