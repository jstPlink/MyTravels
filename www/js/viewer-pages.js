// Impaginazione dell'album aperto, comune all'app e ai link condivisi.

import { renderEntry } from './render.js';
import { hasContent } from './modules.js';

export const entries = (album) => [
  { type: 'cover' },
  ...album.pages.map((_, index) => ({ type: 'page', index })),
  { type: 'back' },
];

/** Nell'album aperto compaiono solo le pagine con qualcosa sopra. */
const viewerEntries = (album) => entries(album).filter((entry) => {
  if (entry.type === 'cover') return true;
  if (entry.type === 'back') return Boolean(album.back);
  return album.pages[entry.index].modules.some(hasContent);
});

export function setupViewer(book, stage, album, index) {
  const spread = stage.clientWidth > stage.clientHeight * 1.15;
  const room = 34; // spazio per la copertina attorno alle pagine
  const side = Math.floor(Math.min((stage.clientWidth - room) / (spread ? 2 : 1), stage.clientHeight - room));
  const pages = viewerEntries(album).map((entry) => ({
    back: entry.type === 'back',
    cover: entry.type !== 'page',
    render: () => renderEntry(album, entry, false),
  }));
  book.setup({ pages, spread, width: side, height: side, index: Math.max(0, index) });
}
