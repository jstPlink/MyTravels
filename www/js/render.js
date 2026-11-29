// Disegno di copertine e pagine. Tutte le misure sono proporzionali alla pagina (cqw),
// così la pagina piccola in modifica e quella grande dell'album aperto sono identiche.

import { getImage } from './store.js';
import { patternUrl } from './textures.js';

export const DEFAULT_CAPTION_SIZE = 5.2;
export const MIN_CAPTION_SIZE = 2.8;
export const MAX_CAPTION_SIZE = 9;

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Mantiene lo zoom valido e impedisce che restino bordi vuoti nel riquadro. */
export function clampPhoto(photo) {
  const img = getImage(photo.imageId);
  if (!img) return photo;
  const turned = photo.rot % 180 !== 0;
  const w = turned ? img.h : img.w;
  const h = turned ? img.w : img.h;
  photo.zoom = Math.min(6, Math.max(1, photo.zoom));
  const limitX = ((w / Math.min(w, h)) * photo.zoom - 1) / 2;
  const limitY = ((h / Math.min(w, h)) * photo.zoom - 1) / 2;
  photo.cx = Math.min(limitX, Math.max(-limitX, photo.cx));
  photo.cy = Math.min(limitY, Math.max(-limitY, photo.cy));
  return photo;
}

export function placeImage(node, photo) {
  const img = getImage(photo.imageId);
  if (!img) return;
  const short = Math.min(img.w, img.h);
  // Il riquadro è quadrato: percentuali di larghezza e altezza coincidono.
  node.style.width = `${(img.w / short) * photo.zoom * 100}%`;
  node.style.height = `${(img.h / short) * photo.zoom * 100}%`;
  node.style.left = `${50 + photo.cx * 100}%`;
  node.style.top = `${50 + photo.cy * 100}%`;
  node.style.transform = `translate(-50%, -50%) rotate(${photo.rot}deg)`;
}

export function frame(photo) {
  const box = el('div', 'frame');
  const image = el('img');
  image.alt = '';
  image.draggable = false;
  image.src = getImage(photo.imageId)?.url ?? '';
  placeImage(image, photo);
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

export function stickerStyle(node, s) {
  node.style.left = `${s.x}%`;
  node.style.top = `${s.y}%`;
  node.style.fontSize = `${s.size}cqw`;
  node.style.transform = `translate(-50%, -50%) rotate(${s.rot}deg) scale(${s.sx}, ${s.sy})`;
}

function renderInner(data, editing) {
  const page = el('div', 'page inner');
  page.dataset.role = 'page';
  page.dataset.pageId = data.id;
  applyBackground(page, data.bg);
  for (let i = 0; i < 3; i++) {
    const photo = data.photos[i];
    if (!photo && !editing) continue; // album aperto: niente riquadri vuoti

    const slot = el('div', `photo photo-${i}`);
    slot.dataset.index = i;
    if (photo) {
      slot.classList.add('filled');
      slot.dataset.role = 'photo';
      slot.append(frame(photo));
    } else {
      const add = el('button', 'add-box', '+');
      add.dataset.role = 'add-photo';
      add.dataset.index = i;
      slot.append(add);
    }
    page.append(slot);

    const caption = data.captions[i];
    if (!caption.text && !editing) continue;
    const box = el('div', `caption caption-${i}`);
    box.dataset.role = 'caption';
    box.dataset.index = i;
    const span = el('span', '', caption.text || 'Tocca 2 volte per scrivere');
    if (caption.text) span.style.fontSize = `${caption.size}cqw`;
    else box.classList.add('empty');
    box.append(span);
    page.append(box);
  }
  for (const s of data.stickers) {
    const node = el('div', 'sticker', s.char);
    node.dataset.role = 'sticker';
    node.dataset.id = s.id;
    stickerStyle(node, s);
    page.append(node);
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

/** Se una didascalia non sta nel suo rettangolo, riduce leggermente il carattere per tenerla in ordine. */
export function fitCaptions(root) {
  for (const box of root.querySelectorAll('.caption:not(.empty)')) {
    if (!box.clientHeight) continue;
    const span = box.firstElementChild;
    let size = parseFloat(span.style.fontSize);
    for (let n = 0; n < 30 && size > 2 && span.offsetHeight > box.clientHeight; n++) {
      size -= 0.25;
      span.style.fontSize = `${size}cqw`;
    }
  }
}
