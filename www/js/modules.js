// I moduli che compongono una pagina: che cosa contengono e come si convertono le pagine vecchie.
// Posizione (x, y: centro) e larghezza (w) sono in percentuale della pagina; rot è in gradi.

import { uid } from './store.js';

export const MIN_WIDTH = 6;
export const MAX_WIDTH = 150;
const OLD_CAPTION_SIZE = 5.2;

export const SHAPES = {
  square: { label: 'Quadrata', ratio: 1 },
  wide: { label: 'Orizzontale', ratio: 4 / 3 },
  tall: { label: 'Verticale', ratio: 3 / 4 },
  round: { label: 'Tonda', ratio: 1 },
};
export const ratioOf = (module) => (SHAPES[module.shape] ?? SHAPES.square).ratio;

export const FRAMES = { tape: 'Con nastro', white: 'Bordo bianco', none: 'Senza bordo' };
export const FONTS = { script: 'Corsivo', sans: 'Semplice', serif: 'Elegante', typewriter: 'Da scrivere' };
export const PAPERS = { none: 'Nessuno', label: 'Etichetta', card: 'Cartolina', dark: 'Scuro' };
export const TAPES = { beige: 'Beige', rose: 'Rosa a pois', blue: 'Azzurro a righe', green: 'Verde a quadri', gold: 'Dorato' };

export const INK_COLORS = ['#3b2418', '#ffffff', '#c0392b', '#d9692b', '#2e7d4f', '#1f5f8b', '#6b3f8f', '#d6457f'];
export const NOTE_COLORS = ['#fff2a8', '#ffd1dc', '#cdeaff', '#d8f2c4', '#ffdcb0', '#e8dcff'];
export const STAMP_COLORS = ['#9c2f2f', '#1f4f7f', '#2f6b4a', '#4a3a2a', '#6b2f6f'];

const today = () => new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

/** Il catalogo mostrato dal pulsante "Aggiungi". */
export const TYPES = {
  photo: { label: 'Foto', icon: '🖼️', create: () => ({ w: 46, photo: null, shape: 'square', frame: 'tape' }) },
  text: { label: 'Testo', icon: '✍️', create: () => ({ w: 60, text: '', font: 'script', color: INK_COLORS[0], paper: 'label', align: 'center', size: 11 }) },
  postit: { label: 'Post-it', icon: '🗒️', create: () => ({ w: 36, text: '', color: NOTE_COLORS[0], size: 13 }) },
  place: { label: 'Luogo e data', icon: '📍', create: () => ({ w: 52, text: '', date: today() }) },
  stamp: { label: 'Timbro', icon: '📮', create: () => ({ w: 30, text: '', date: today(), color: STAMP_COLORS[0] }) },
  tape: { label: 'Nastro adesivo', icon: '🎗️', create: () => ({ w: 36, style: 'beige' }) },
  deco: { label: 'Decorazioni', icon: '🌿', create: () => ({ w: 28, kind: 'foglia', flip: false }) },
  emoji: { label: 'Emoji', icon: '😊', create: () => ({ w: 18, char: '❤️', sx: 1, sy: 1 }) },
};

export const newModule = (type, extra = {}) => ({ id: uid(), type, x: 50, y: 50, rot: 0, ...TYPES[type].create(), ...extra });

/** Un modulo ancora vuoto non compare nell'album aperto. */
export function hasContent(module) {
  if (module.type === 'photo') return Boolean(module.photo);
  if (module.type === 'text' || module.type === 'postit') return Boolean(module.text);
  if (module.type === 'stamp' || module.type === 'place') return Boolean(module.text || module.date);
  return module.type in TYPES;
}

/* ---------------- Pagine create prima dei moduli ---------------- */

// Centri delle tre foto e delle tre didascalie nell'impaginazione fissa di prima.
const OLD_PHOTOS = [[29, 21.5], [71, 46], [29, 70.5]];
const OLD_CAPTIONS = [[29, 44.8], [71, 69.3], [29, 93.8]];

function migratePage(page) {
  if (page.modules) return page;
  const modules = [];
  // Gli identificativi derivano dalla pagina: convertendo due volte si ottiene lo stesso risultato.
  (page.photos ?? []).forEach((photo, i) => {
    if (!photo) return;
    const [x, y] = OLD_PHOTOS[i];
    modules.push({ id: `${page.id}-f${i}`, type: 'photo', x, y, w: 36, rot: 0, photo, shape: 'square', frame: 'tape' });
  });
  (page.captions ?? []).forEach((caption, i) => {
    if (!caption.text) return;
    const [x, y] = OLD_CAPTIONS[i];
    modules.push({
      id: `${page.id}-d${i}`, type: 'text', x, y, w: 42, rot: 0, text: caption.text, font: 'script',
      color: INK_COLORS[0], paper: 'label', align: 'center', size: ((caption.size || OLD_CAPTION_SIZE) / 42) * 100,
    });
  });
  for (const s of page.stickers ?? []) {
    modules.push({ id: s.id, type: 'emoji', x: s.x, y: s.y, w: s.size * 1.16, rot: s.rot, char: s.char, sx: s.sx, sy: s.sy });
  }
  return { id: page.id, bg: page.bg ?? null, modules };
}

export const migrateAlbum = (album) => album && { ...album, pages: album.pages.map(migratePage) };
