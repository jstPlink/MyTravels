// Disegno di copertine e pagine. Tutte le misure sono proporzionali (cqw),
// così la pagina piccola in modifica e quella grande dell'album aperto sono identiche.

import { getImage } from './store.js';
import { patternUrl } from './textures.js';
import { ratioOf, hasContent, FONTS, PAPERS, TAPES } from './modules.js';
import { decoUrl, decoInfo } from './decorations.js';

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** La foto ruotata di 90° scambia larghezza e altezza. */
function turnedSize(img, rot) {
  return rot % 180 !== 0 ? [img.h, img.w] : [img.w, img.h];
}

/**
 * Mantiene lo zoom valido e impedisce che restino bordi vuoti nel riquadro.
 * ratio = larghezza / altezza del riquadro; cx e cy sono in frazioni di larghezza e altezza.
 */
export function clampPhoto(photo, ratio = 1) {
  const img = getImage(photo.imageId);
  if (!img) return photo;
  const [w, h] = turnedSize(img, photo.rot);
  photo.zoom = Math.min(6, Math.max(1, photo.zoom));
  const cover = Math.max(1 / w, 1 / ratio / h) * photo.zoom; // riquadro largo 1
  const limitX = Math.max(0, (w * cover - 1) / 2);
  const limitY = Math.max(0, (h * cover * ratio - 1) / 2);
  photo.cx = Math.min(limitX, Math.max(-limitX, photo.cx));
  photo.cy = Math.min(limitY, Math.max(-limitY, photo.cy));
  return photo;
}

export function placeImage(node, photo, ratio = 1) {
  const img = getImage(photo.imageId);
  if (!img) return;
  const [w, h] = turnedSize(img, photo.rot);
  const cover = Math.max(1 / w, 1 / ratio / h) * photo.zoom;
  node.style.width = `${img.w * cover * 100}%`;
  node.style.height = `${img.h * cover * ratio * 100}%`;
  node.style.left = `${50 + photo.cx * 100}%`;
  node.style.top = `${50 + photo.cy * 100}%`;
  node.style.transform = `translate(-50%, -50%) rotate(${photo.rot}deg)`;
}

export function frame(photo, ratio = 1) {
  const box = el('div', 'frame');
  const image = el('img');
  image.alt = '';
  image.draggable = false;
  image.src = getImage(photo.imageId)?.url ?? '';
  placeImage(image, photo, ratio);
  box.append(image);
  return box;
}

export function applyBackground(node, bg) {
  node.style.backgroundImage = bg?.type === 'pattern' ? `url(${patternUrl(bg.value)})` : 'none';
  node.style.backgroundColor = bg?.type === 'color' ? bg.value : '#ffffff';
}

function renderCover(photo, role, editing) {
  const page = el('div', 'page cover');
  if (photo) {
    const picture = frame(photo);
    picture.dataset.role = role;
    page.append(picture);
  } else if (editing) {
    page.dataset.role = role;
    const add = el('button', 'add-box', '+');
    add.dataset.role = `add-${role}`;
    page.append(add);
  } else {
    page.classList.add('leather');
    page.dataset.role = role;
  }
  page.append(el('div', 'spine'));
  return page;
}

/* ---------------- Moduli ---------------- */

const known = (list, value, fallback) => (value in list ? value : fallback);

function written(text, placeholder) {
  const span = el('span', text ? '' : 'placeholder', text || placeholder);
  return span;
}

const bodies = {
  photo(m) {
    const body = el('div', `m-body shape-${m.shape} frame-${m.frame}`);
    if (m.photo) {
      const picture = frame(m.photo, ratioOf(m));
      picture.style.aspectRatio = ratioOf(m);
      body.append(picture);
    } else {
      const empty = el('div', 'm-empty');
      empty.style.aspectRatio = ratioOf(m);
      empty.append(el('b', '', '🖼️'), el('span', '', 'Tocca 2 volte per scegliere la foto'));
      body.append(empty);
    }
    return body;
  },
  text(m) {
    const body = el('div', `m-body font-${known(FONTS, m.font, 'script')} paper-${known(PAPERS, m.paper, 'none')}`);
    body.style.fontSize = `${m.size}cqw`;
    body.style.color = m.color;
    body.style.textAlign = m.align;
    body.append(written(m.text, 'Tocca 2 volte per scrivere'));
    return body;
  },
  postit(m) {
    const body = el('div', 'm-body');
    body.style.fontSize = `${m.size}cqw`;
    body.style.backgroundColor = m.color;
    body.append(written(m.text, 'Tocca 2 volte per scrivere'));
    return body;
  },
  place(m) {
    const body = el('div', 'm-body');
    const text = el('div', 'm-place-text');
    text.append(written(m.text, 'Tocca 2 volte: dove eravate?'));
    if (m.date) text.append(el('small', '', m.date));
    body.append(el('i', '', '📍'), text);
    return body;
  },
  stamp(m) {
    const body = el('div', 'm-body');
    body.style.color = m.color;
    const name = written(m.text, 'Tocca 2 volte');
    // I nomi lunghi si rimpiccioliscono per restare dentro il cerchio.
    name.style.fontSize = `${Math.min(17, 115 / Math.max(6, (m.text || 'Tocca 2 volte').length))}cqw`;
    body.append(el('i', '', '★ ★ ★'), name, el('small', '', m.date));
    return body;
  },
  deco(m) {
    const body = el('div', 'm-body');
    const image = el('img');
    image.alt = decoInfo(m.kind)?.label ?? '';
    image.draggable = false;
    image.src = decoUrl(m.kind);
    if (m.flip) image.style.transform = 'scaleX(-1)';
    body.append(image);
    return body;
  },
  tape: (m) => el('div', `m-body tape-${known(TAPES, m.style, 'beige')}`),
  emoji(m) {
    const body = el('div', 'm-body', m.char);
    body.style.transform = `scale(${m.sx ?? 1}, ${m.sy ?? 1})`;
    return body;
  },
};

export function placeModule(node, m) {
  node.style.left = `${m.x}%`;
  node.style.top = `${m.y}%`;
  node.style.width = `${m.w}%`;
  node.style.transform = `translate(-50%, -50%) rotate(${m.rot}deg)`;
}

function renderModule(m, editing) {
  const node = el('div', `module m-${m.type}`);
  node.dataset.role = 'module';
  node.dataset.id = m.id;
  node.append(bodies[m.type](m));
  if (editing) {
    const handle = el('i', 'handle', '⤡');
    handle.setAttribute('aria-label', 'Trascina per ridimensionare e ruotare');
    node.append(handle);
  }
  placeModule(node, m);
  return node;
}

function renderInner(data, editing) {
  const page = el('div', 'page inner');
  page.dataset.role = 'page';
  page.dataset.pageId = data.id;
  applyBackground(page, data.bg);
  const white = !data.bg || (data.bg.type === 'color' && data.bg.value.toLowerCase() === '#ffffff');
  page.classList.toggle('plain', white);
  for (const m of data.modules) {
    if (!(m.type in bodies) || (!editing && !hasContent(m))) continue;
    page.append(renderModule(m, editing));
  }
  if (editing && !data.modules.length) {
    page.append(el('div', 'page-empty', 'Pagina vuota: tocca “＋ Aggiungi” qui sotto'));
  }
  return page;
}

/** entry: { type: 'cover' | 'page' | 'back', index } */
export function renderEntry(album, entry, editing) {
  let node;
  if (entry.type === 'cover') node = renderCover(album.cover, 'cover', editing);
  else if (entry.type === 'back') node = renderCover(album.back, 'back', editing);
  else node = renderInner(album.pages[entry.index], editing);
  if (editing) node.classList.add('editing');
  return node;
}
