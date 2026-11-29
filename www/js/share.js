// Pagina pubblica di un link condiviso: si sfoglia l'album, senza modificarlo.

import { api } from './api.js';
import { registerImage } from './store.js';
import { fitCaptions } from './render.js';
import { Book } from './flip.js';
import { attachGestures } from './gestures.js';
import { lightbox, hasOverlay, backOverlay } from './ui.js';
import { setupViewer } from './viewer-pages.js';

const $ = (id) => document.getElementById(id);
const token = location.pathname.split('/')[2] ?? '';
let album = null;

const book = new Book($('viewBook'), { onChange: () => updateArrows() });

function updateArrows() {
  $('viewPrev').hidden = !book.canTurn(-1);
  $('viewNext').hidden = !book.canTurn(1);
}

function layout(index) {
  if (!album) return;
  setupViewer(book, $('viewStage'), album, index);
  updateArrows();
}

function fail(message) {
  album = null;
  book.cancel();
  for (const id of ['title', 'viewStage', 'viewPrev', 'viewNext']) $(id).hidden = true;
  $('overlays').replaceChildren();
  $('error').textContent = message;
  $('error').hidden = false;
}

async function load() {
  const data = await api(`public/${encodeURIComponent(token)}`);
  for (const [id, meta] of Object.entries(data.images)) {
    registerImage(id, { url: `/api/public/${token}/images/${id}`, w: meta.w, h: meta.h });
  }
  // Allo scadere del link la pagina si chiude da sola.
  const left = data.expiresAt === null ? Infinity : data.expiresAt - Date.now();
  if (left < 2 ** 31 - 1) setTimeout(() => fail('Questo link è scaduto'), Math.max(0, left));
  return data.album;
}

attachGestures($('viewer'), book, {
  tap(node) {
    if (!album || node?.dataset.role !== 'photo') return;
    const page = album.pages.find((p) => p.id === node.closest('.page').dataset.pageId);
    const index = Number(node.dataset.index);
    if (page?.photos[index]) lightbox(page.photos[index], page.captions[index]);
  },
});

$('viewPrev').addEventListener('click', () => book.turn(-1));
$('viewNext').addEventListener('click', () => book.turn(1));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && hasOverlay()) backOverlay();
  else if (!hasOverlay() && e.key === 'ArrowLeft') book.turn(-1);
  else if (!hasOverlay() && e.key === 'ArrowRight') book.turn(1);
});

let resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => layout(book.index), 150);
});

(async () => {
  try {
    const data = await load();
    await document.fonts.load('700 20px "Album Script"');
    album = data;
    document.title = `${album.name} · MyTravels`;
    $('title').textContent = album.name;
    layout(0);
  } catch (error) {
    console.error(error);
    fail(error.message);
  }
})();

document.fonts.addEventListener?.('loadingdone', () => fitCaptions(document.body));
