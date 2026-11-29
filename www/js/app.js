// MyTravels: elenco album, modalità modifica e album aperto.

import * as store from './store.js';
import { el, frame, renderEntry, fitCaptions, DEFAULT_CAPTION_SIZE } from './render.js';
import { Book } from './flip.js';
import { attachGestures } from './gestures.js';
import { ask, askText, toast, cropEditor, captionEditor, lightbox, hasOverlay, backOverlay, closeAllOverlays } from './ui.js';
import { openBackgroundMenu, openStickerControls } from './background.js';
import { entries, setupViewer } from './viewer-pages.js';
import * as native from './native.js';
import { api, onSessionExpired } from './api.js';
import { signIn } from './auth.js';
import { openShareDialog } from './share-dialog.js';
import * as transfer from './transfer.js'; // temporaneo
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const clone = (value) => JSON.parse(JSON.stringify(value));
const MAX_UNDO = 100;

const newPage = () => ({
  id: store.uid(),
  photos: [null, null, null],
  captions: [0, 1, 2].map(() => ({ text: '', size: DEFAULT_CAPTION_SIZE })),
  bg: null,
  stickers: [],
});
const newAlbum = (name) => ({ id: store.uid(), name, created: Date.now(), cover: null, back: null, pages: [newPage()] });

let screen = 'home';
let saved = null;   // ultima versione salvata
let draft = null;   // versione in modifica
let history = [];
let pendingSnapshot = null;
let position = 0;   // 0 copertina, 1..N pagine, N+1 retro
let isNew = false;
let selectedSticker = null;
let panelOpen = false;

const editBook = new Book($('editBook'), { onChange: () => { position = editBook.index; updateChrome(); markSelected(); } });
const viewBook = new Book($('viewBook'), { onChange: () => updateViewArrows() });

const isDirty = () => draft && JSON.stringify(draft) !== JSON.stringify(saved);
const currentEntry = () => entries(draft)[position];
const currentPage = () => draft.pages[currentEntry().index];

function show(name) {
  screen = name;
  for (const id of ['auth', 'home', 'editor', 'viewer']) $(id).hidden = id !== name;
}

/* ---------------- Elenco album ---------------- */

async function showHome() {
  closeAllOverlays();
  draft = saved = null;
  show('home');
  const albums = await store.listAlbums();
  const grid = $('albumGrid');
  grid.replaceChildren();

  const create = el('div', 'card card-new');
  const createButton = el('button', 'card-cover', '+');
  createButton.addEventListener('click', createAlbum);
  create.append(createButton, el('div', 'card-name', 'Nuovo album'));
  grid.append(create);

  for (const album of albums) {
    const card = el('div', 'card');
    const cover = el('button', 'card-cover');
    if (album.cover) cover.append(frame(album.cover));
    cover.setAttribute('aria-label', `Apri ${album.name}`);
    cover.addEventListener('click', () => openAlbum(album.id));
    const row = el('div', 'card-row');
    const menu = el('button', 'card-menu', '⋮');
    menu.setAttribute('aria-label', 'Opzioni album');
    menu.addEventListener('click', () => albumMenu(album));
    row.append(el('span', 'card-name', album.name), menu);
    card.append(cover, row);
    grid.append(card);
  }
}

async function createAlbum() {
  const count = (await store.listAlbums()).length;
  const album = newAlbum(`Album ${count + 1}`);
  await store.putAlbum(album);
  await openAlbum(album.id);
  isNew = true;
}

async function albumMenu(album) {
  const choice = await ask(album.name, '', [
    // L'icona in Home esiste solo nell'app; i link condivisi solo nella versione web.
    ...(store.isNative
      ? [{ label: '📱 Aggiungi icona alla Home', value: 'pin' }]
      : [{ label: '🔗 Condividi con un link', value: 'share' }]),
    { label: '✏️ Rinomina', value: 'rename' },
    { label: '🗑 Elimina album', value: 'delete' },
    { label: 'Chiudi', value: null },
  ], { column: true });
  if (choice === 'pin') await addToHome(album);
  if (choice === 'share') await openShareDialog(album);
  if (choice === 'rename') {
    const name = await askText('Nome dell’album', album.name, 'Salva');
    if (!name) return;
    const fresh = await store.getAlbum(album.id);
    fresh.name = name;
    await store.putAlbum(fresh);
    const pendingDraft = await store.getDraft(album.id);
    if (pendingDraft) await store.putDraft({ ...pendingDraft, name });
    await native.updateIcon(fresh);
    showHome();
  }
  if (choice === 'delete') {
    const sure = await ask('Eliminare l’album?', `“${album.name}” e le sue foto verranno cancellati dall’app (non dalla galleria). Non si può annullare.`, [
      { label: 'Annulla', value: false },
      { label: 'Elimina', value: true, style: 'danger' },
    ]);
    if (!sure) return;
    await store.deleteAlbum(album.id);
    await native.removeIcon(album.id);
    showHome();
  }
}

async function addToHome(album) {
  if (!album.cover) {
    toast('Prima scegli la foto di copertina e tocca Salva');
    return;
  }
  if (!native.available) {
    toast('Le icone in Home funzionano solo sul telefono');
    return;
  }
  const name = await askText('Nome sotto l’icona', album.name, 'Aggiungi');
  if (!name) return;
  if (name !== album.name) {
    album.name = name;
    await store.putAlbum(album);
    if (draft?.id === album.id) { draft.name = saved.name = name; }
    if (screen === 'home') showHome();
  }
  try {
    await native.pinIcon(album);
  } catch (error) {
    toast(error.message || 'Non riesco ad aggiungere l’icona');
  }
}

/* ---------------- Modalità modifica ---------------- */

async function openAlbum(id) {
  const album = await store.getAlbum(id);
  if (!album) {
    toast('Questo album non esiste più');
    await showHome();
    return;
  }
  closeAllOverlays();
  const recovered = await store.getDraft(id);
  saved = album;
  draft = clone(recovered ?? album);
  history = recovered ? [JSON.stringify(album)] : [];
  pendingSnapshot = null;
  position = 0;
  isNew = false;
  selectedSticker = null;
  panelOpen = false;
  $('editor').style.paddingBottom = '';
  show('editor');
  layoutEditor();
  if (recovered) toast('Ho recuperato le modifiche non ancora salvate');
}

function layoutEditor() {
  if (screen !== 'editor' || !draft) return;
  const stage = $('editStage');
  const side = Math.floor(Math.max(120, Math.min(stage.clientWidth - 24, stage.clientHeight - 8)));
  const list = entries(draft).map((entry) => ({ render: () => renderEntry(draft, entry, true) }));
  position = Math.min(position, list.length - 1);
  editBook.setup({ pages: list, spread: false, width: side, height: side, index: position });
  updateChrome();
  markSelected();
}

function refresh() {
  if (screen !== 'editor' || !draft || editBook.turning) return;
  layoutEditor();
}

function updateChrome() {
  if (!draft) return;
  const entry = currentEntry();
  const pages = draft.pages.length;
  $('pageLabel').textContent = entry.type === 'cover' ? `${draft.name} · Copertina`
    : entry.type === 'back' ? 'Copertina posteriore'
    : `Pagina ${entry.index + 1} di ${pages}`;
  $('btnBg').hidden = entry.type !== 'page';
  $('btnAddPage').hidden = entry.type === 'back';
  $('btnDelPage').hidden = entry.type !== 'page';
  const coverPhoto = entry.type === 'cover' ? draft.cover : entry.type === 'back' ? draft.back : null;
  $('btnCrop').hidden = !(coverPhoto || (entry.type === 'page' && currentPage().photos.some(Boolean)));
  $('editPrev').hidden = position === 0;
  $('editNext').hidden = position === entries(draft).length - 1;
  $('btnUndo').disabled = history.length === 0;
  $('btnSave').classList.toggle('dirty', Boolean(isDirty()));

  let hint;
  if (entry.type === 'cover') {
    hint = draft.cover ? (isDirty() ? 'Tocca Salva, poi tocca due volte la copertina per aprire l’album' : 'Tocca due volte la copertina per aprire l’album')
      : 'Tocca + per scegliere la foto di copertina';
  } else if (entry.type === 'back') {
    hint = draft.back ? 'Tieni premuta la foto e trascinala nel cestino per toglierla' : 'Tocca + per la foto della copertina posteriore';
  } else {
    hint = 'Un tocco ingrandisce la foto · due tocchi sulla didascalia per scrivere · tieni premuta una foto per il cestino';
  }
  $('hint').textContent = hint;
}

/* --- cronologia "annulla" --- */

function remember(snapshot) {
  history.push(snapshot);
  if (history.length > MAX_UNDO) history.shift();
}

function change(mutate) {
  const before = JSON.stringify(draft);
  mutate();
  if (JSON.stringify(draft) !== before) remember(before);
  refresh();
}
const begin = () => { pendingSnapshot ??= JSON.stringify(draft); };
const end = () => {
  if (pendingSnapshot && pendingSnapshot !== JSON.stringify(draft)) remember(pendingSnapshot);
  pendingSnapshot = null;
  updateChrome();
};

function undo() {
  const previous = history.pop();
  if (!previous) return;
  closeAllOverlays();
  reservePanel(false, false);
  selectedSticker = null;
  draft = JSON.parse(previous);
  refresh();
}

async function save() {
  if (!draft) return;
  end();
  const coverChanged = JSON.stringify(saved.cover) !== JSON.stringify(draft.cover);
  const firstCover = coverChanged && !saved.cover && draft.cover;
  try {
    await store.putAlbum(clone(draft));
    await store.deleteDraft(draft.id);
  } catch (error) {
    console.error(error);
    toast(store.isNative ? 'Salvataggio non riuscito: memoria del telefono piena?' : `Salvataggio non riuscito. ${error.message}`, 5000);
    return;
  }
  saved = clone(draft);
  isNew = false;
  updateChrome();
  toast('Salvato ✓');
  if (!coverChanged || !draft.cover || !native.available) return;
  if (await native.isPinned(draft.id)) {
    await native.updateIcon(saved);
  } else if (firstCover) {
    const yes = await ask('Icona in Home', 'Vuoi aggiungere alla schermata Home un’icona con questa copertina?', [
      { label: 'Non ora', value: false },
      { label: 'Aggiungi', value: true, style: 'primary' },
    ]);
    if (yes) await addToHome(saved);
  }
}

async function leaveEditor() {
  closeAllOverlays();
  reservePanel(false, false);
  if (isDirty()) {
    const choice = await ask('Salvare i progressi?', 'Hai modifiche non salvate.', [
      { label: 'Annulla', value: null },
      { label: 'Non salvare', value: 'discard' },
      { label: 'Salva', value: 'save', style: 'primary' },
    ]);
    if (!choice) return false;
    if (choice === 'save') {
      try {
        await store.putAlbum(clone(draft));
      } catch (error) {
        toast(`Salvataggio non riuscito. ${error.message}`, 5000);
        return false;
      }
      saved = clone(draft);
      if (draft.cover && await native.isPinned(draft.id)) await native.updateIcon(saved);
    }
  }
  const id = draft.id;
  await store.deleteDraft(id);
  // Un album appena creato e lasciato vuoto non viene conservato.
  const blank = isNew && !saved.cover && !saved.back && saved.pages.every((p) => !p.photos.some(Boolean) && !p.stickers.length && !p.bg);
  if (blank) await store.deleteAlbum(id);
  await showHome();
  return true;
}

/* --- foto --- */

function pickFile() {
  return new Promise((resolve) => {
    const input = $('filePicker');
    input.value = '';
    input.onchange = () => resolve(input.files[0] ?? null);
    input.click();
  });
}

function setPhoto(album, target, photo) {
  if (target.type === 'page') album.pages.find((p) => p.id === target.pageId).photos[target.slot] = photo;
  else album[target.type] = photo;
}

async function choosePhoto(target) {
  const albumId = draft.id;
  const file = await pickFile();
  if (!file) return;
  let imageId;
  try {
    toast('Carico la foto…', 8000);
    imageId = await store.importImage(file);
    toast('Foto caricata', 900);
  } catch (error) {
    console.error(error);
    toast('Non riesco a leggere questa immagine', 4000);
    return;
  }
  const photo = await cropEditor({ imageId, zoom: 1, cx: 0, cy: 0, rot: 0 }, 'Sistema la foto');
  if (photo && draft?.id === albumId) change(() => setPhoto(draft, target, photo));
}

async function recrop(target, photo) {
  const result = await cropEditor(photo, 'Sistema la foto');
  if (result) change(() => setPhoto(draft, target, result));
}

async function cropFromToolbar() {
  const entry = currentEntry();
  if (entry.type !== 'page') {
    await recrop({ type: entry.type }, draft[entry.type]);
    return;
  }
  const page = currentPage();
  const filled = [0, 1, 2].filter((i) => page.photos[i]);
  let slot = filled[0];
  if (filled.length > 1) {
    const names = ['In alto a sinistra', 'Al centro a destra', 'In basso a sinistra'];
    slot = await ask('Quale foto vuoi regolare?', '', [
      ...filled.map((i) => ({ label: names[i], value: i })),
      { label: 'Annulla', value: null },
    ], { column: true });
    if (slot === null) return;
  }
  await recrop({ type: 'page', pageId: page.id, slot }, page.photos[slot]);
}

async function editCaption(index) {
  const page = currentPage();
  const result = await captionEditor(page.captions[index]);
  if (result) change(() => { draft.pages.find((p) => p.id === page.id).captions[index] = result; });
}

/* --- pagine --- */

function addPage() {
  if (editBook.turning) return;
  const at = currentEntry().type === 'cover' ? draft.pages.length : currentEntry().index + 1;
  change(() => { draft.pages.splice(at, 0, newPage()); });
  const target = at + 1;
  if (target === position + 1) editBook.turn(1);
  else { position = target; refresh(); }
}

async function deletePage() {
  const page = currentPage();
  const used = page.photos.some(Boolean) || page.stickers.length || page.captions.some((c) => c.text);
  if (used) {
    const sure = await ask('Eliminare questa pagina?', 'Foto, didascalie ed emoji della pagina verranno tolte. Puoi ripensarci con la freccia “annulla”.', [
      { label: 'No', value: false },
      { label: 'Elimina', value: true, style: 'danger' },
    ]);
    if (!sure) return;
  }
  change(() => {
    draft.pages = draft.pages.filter((p) => p.id !== page.id);
    position = Math.max(0, position - 1);
  });
}

/* --- emoji e pannello sfondo --- */

function markSelected() {
  for (const node of $('editBook').querySelectorAll('.sticker')) node.classList.toggle('selected', node.dataset.id === selectedSticker);
}

/** Quando il pannello è aperto la pagina si rimpicciolisce e resta tutta visibile. */
function reservePanel(open, relayout = true) {
  panelOpen = open;
  const editor = $('editor');
  const landscape = innerWidth > innerHeight;
  editor.style.paddingBottom = open && !landscape ? '47vh' : '';
  editor.style.paddingRight = open && landscape ? 'min(340px, 48vw)' : '';
  for (const node of editor.querySelectorAll('.hint, .toolrow')) node.style.display = open ? 'none' : '';
  if (relayout) refresh();
}

const backgroundContext = {
  page: () => currentPage(),
  change: (mutate) => change(() => mutate(currentPage())),
  begin,
  end,
  live(mutate, redraw = true) {
    mutate(currentPage());
    if (redraw) refresh();
  },
  node: (selector) => $('editBook').querySelector(selector),
  select(id) { selectedSticker = id; markSelected(); },
  reservePanel: (open) => reservePanel(open),
};

/* --- gesti in modifica --- */

let dragging = null;

function overTrash(x, y) {
  const r = $('trash').getBoundingClientRect();
  return x > r.left - 28 && x < r.right + 28 && y > r.top - 28 && y < r.bottom + 28;
}

const editorGestures = {
  tapKey: (node) => {
    const role = node?.dataset.role;
    return role === 'cover' ? 'cover' : `${role}:${node?.dataset.index ?? node?.dataset.id ?? ''}`;
  },
  tap(node) {
    if (!node || screen !== 'editor') return;
    const { role } = node.dataset;
    if (role === 'photo') {
      const i = Number(node.dataset.index);
      const page = currentPage();
      if (page?.photos[i]) lightbox(page.photos[i], page.captions[i]);
    } else if (role === 'sticker') {
      if (panelOpen) { closeAllOverlays(); reservePanel(false, false); selectedSticker = null; }
      openStickerControls(backgroundContext, node.dataset.id);
    }
  },
  doubleTap(node) {
    if (!node || screen !== 'editor') return;
    const { role } = node.dataset;
    if (role === 'caption') editCaption(Number(node.dataset.index));
    if (role === 'cover') openViewer();
  },
  dragStart(node, x, y) {
    if (panelOpen && node.dataset.role !== 'sticker') return;
    const { role } = node.dataset;
    const page = currentEntry().type === 'page' ? currentPage() : null;
    let ghost = null;
    if (role !== 'sticker') {
      ghost = el('div', 'drag-ghost');
      ghost.append(frame(role === 'photo' ? page.photos[Number(node.dataset.index)] : draft[role]));
      node.classList.add('dragging-source');
    }
    dragging = { role, node, ghost, x, y, page };
    if (role === 'sticker') {
      const s = page.stickers.find((item) => item.id === node.dataset.id);
      Object.assign(dragging, { sticker: s, startX: s.x, startY: s.y, rect: node.parentElement.getBoundingClientRect() });
      begin();
    }
    if (ghost) {
      document.body.append(ghost);
      ghost.style.left = `${x}px`;
      ghost.style.top = `${y}px`;
    }
    $('trash').classList.add('armed');
    navigator.vibrate?.(25);
  },
  dragMove(x, y) {
    if (!dragging) return;
    const over = overTrash(x, y);
    $('trash').classList.toggle('over', over);
    if (dragging.ghost) {
      dragging.ghost.style.left = `${x}px`;
      dragging.ghost.style.top = `${y}px`;
      dragging.ghost.classList.toggle('over', over);
    } else if (dragging.sticker) {
      const { sticker, rect } = dragging;
      sticker.x = Math.min(97, Math.max(3, dragging.startX + ((x - dragging.x) / rect.width) * 100));
      sticker.y = Math.min(97, Math.max(3, dragging.startY + ((y - dragging.y) / rect.height) * 100));
      dragging.node.style.left = `${sticker.x}%`;
      dragging.node.style.top = `${sticker.y}%`;
    }
  },
  dragEnd(x, y, cancelled) {
    if (!dragging) return;
    const d = dragging;
    dragging = null;
    d.ghost?.remove();
    d.node.classList.remove('dragging-source');
    $('trash').classList.remove('armed', 'over');
    const trashed = !cancelled && overTrash(x, y);
    if (d.sticker) {
      if (trashed) {
        if (panelOpen) closeAllOverlays();
        reservePanel(false, false);
        d.page.stickers = d.page.stickers.filter((s) => s !== d.sticker);
      }
      end();
      refresh();
    } else if (trashed) {
      if (d.role === 'photo') {
        const slot = Number(d.node.dataset.index);
        change(() => { d.page.photos[slot] = null; });
      } else {
        change(() => { draft[d.role] = null; });
      }
      toast('Foto tolta. Puoi recuperarla con la freccia “annulla”');
    }
  },
};
attachGestures($('editStage'), editBook, editorGestures);

// I "+" usano il click per poter aprire la galleria.
$('editStage').addEventListener('click', (e) => {
  const add = e.target.closest('[data-role^="add-"]');
  if (!add || editBook.turning) return;
  const role = add.dataset.role.slice(4);
  if (role === 'photo') choosePhoto({ type: 'page', pageId: currentPage().id, slot: Number(add.dataset.index) });
  else choosePhoto({ type: role });
});

/* ---------------- Album aperto ---------------- */

function openViewer() {
  if (isDirty()) {
    toast('Prima tocca “Salva”, poi apri l’album');
    return;
  }
  if (!draft.cover) {
    toast('Scegli la foto di copertina e salva');
    return;
  }
  closeAllOverlays();
  show('viewer');
  native.setImmersive(true);
  layoutViewer(0);
  toast(innerWidth > innerHeight ? 'Due tocchi per tornare in modifica' : 'Gira il telefono per vedere due pagine · due tocchi per uscire', 3200);
}

function layoutViewer(index) {
  if (screen !== 'viewer') return;
  setupViewer(viewBook, $('viewStage'), draft, index);
  updateViewArrows();
}

function updateViewArrows() {
  $('viewPrev').hidden = !viewBook.canTurn(-1);
  $('viewNext').hidden = !viewBook.canTurn(1);
}

function closeViewer() {
  closeAllOverlays();
  viewGestures.reset();
  viewBook.cancel();
  native.setImmersive(false);
  show('editor');
  position = 0;
  requestAnimationFrame(layoutEditor);
}

const viewGestures = attachGestures($('viewer'), viewBook, {
  // Qui due tocchi ovunque riportano in modifica, anche se cadono su elementi diversi.
  tapKey: () => 'viewer',
  tap(node) {
    if (screen !== 'viewer' || node?.dataset.role !== 'photo') return;
    const slot = node.closest('.page');
    const index = Number(node.dataset.index);
    const page = draft.pages.find((p) => p.id === slot.dataset.pageId);
    if (page?.photos[index]) lightbox(page.photos[index], page.captions[index]);
  },
  doubleTap() { if (screen === 'viewer') closeViewer(); },
});

/* ---------------- Trasferimento album (temporaneo) ---------------- */

let transferring = false;

async function runTransfer(action) {
  if (transferring) return;
  transferring = true;
  $('btnTransfer').disabled = true;
  try {
    await action();
  } catch (error) {
    console.error(error);
    toast(`Trasferimento non riuscito. ${error.message}`, 6000);
  } finally {
    transferring = false;
    $('btnTransfer').disabled = false;
  }
}

const exportToFile = () => runTransfer(async () => {
  const count = await transfer.exportAlbums((text) => toast(text, 30000));
  toast(count ? 'File pronto: scegli dove salvarlo o a chi inviarlo' : 'Non ci sono album da esportare', 4000);
});

const importFromFile = (file) => runTransfer(async () => {
  toast('Leggo il file…', 30000);
  const data = await transfer.readExport(file);
  const existing = new Set((await store.listAlbums()).map((a) => a.id));
  let albums = data.albums;
  const repeated = albums.filter((a) => existing.has(a.id)).length;
  if (repeated) {
    const choice = await ask('Album già presenti', `Album del file già presenti: ${repeated}. Cosa faccio con questi?`, [
      { label: 'Sostituiscili con quelli del file', value: 'replace', style: 'danger' },
      { label: 'Importa solo quelli nuovi', value: 'skip', style: 'primary' },
      { label: 'Annulla', value: null },
    ], { column: true });
    if (!choice) { toast('Importazione annullata'); return; }
    if (choice === 'skip') albums = albums.filter((a) => !existing.has(a.id));
  }
  await transfer.importAlbums(data, albums, (text) => toast(text, 30000));
  toast(albums.length ? `Album importati: ${albums.length} ✓` : 'Nessun album nuovo da importare', 4000);
  if (screen === 'home') await showHome();
});

$('btnTransfer').textContent = store.isNative ? '⬆ Esporta album per il sito' : '⬇ Importa album dal telefono';
$('btnTransfer').addEventListener('click', () => {
  if (store.isNative) { exportToFile(); return; }
  $('importPicker').value = '';
  $('importPicker').click();
});
$('importPicker').addEventListener('change', () => {
  const file = $('importPicker').files[0];
  if (file) importFromFile(file);
});

/* ---------------- Collegamenti ---------------- */

$('btnHome').addEventListener('click', leaveEditor);
$('btnSave').addEventListener('click', save);
$('btnUndo').addEventListener('click', undo);
$('btnBg').addEventListener('click', () => {
  if (panelOpen || editBook.turning || currentEntry().type !== 'page') return;
  openBackgroundMenu(backgroundContext);
});
$('btnAddPage').addEventListener('click', addPage);
$('btnDelPage').addEventListener('click', deletePage);
$('btnCrop').addEventListener('click', cropFromToolbar);
$('trash').addEventListener('click', () => toast('Tieni premuta una foto e trascinala qui'));

function turnEditor(dir) {
  if (panelOpen) { closeAllOverlays(); reservePanel(false); }
  editBook.turn(dir);
}
$('editPrev').addEventListener('click', () => turnEditor(-1));
$('editNext').addEventListener('click', () => turnEditor(1));
$('viewPrev').addEventListener('click', () => viewBook.turn(-1));
$('viewNext').addEventListener('click', () => viewBook.turn(1));

let resizeTimer;
let lastSize = `${innerWidth}x${innerHeight}`;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const size = `${innerWidth}x${innerHeight}`;
    if (size === lastSize) return;
    const widthChanged = size.split('x')[0] !== lastSize.split('x')[0];
    lastSize = size;
    if (screen === 'viewer') layoutViewer(viewBook.index);
    if (screen === 'editor') {
      if (panelOpen && widthChanged) { closeAllOverlays(); reservePanel(false, false); }
      refresh();
    }
  }, 150);
});

// Se il telefono chiude l'app in background, le modifiche non salvate non vanno perse.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && isDirty()) store.putDraft(clone(draft));
});

native.onBack(async () => {
  if (hasOverlay()) backOverlay();
  else if (screen === 'viewer') closeViewer();
  else if (screen === 'editor') await leaveEditor();
  else native.exit();
});

async function openFromIcon() {
  const id = await native.launchAlbum();
  if (!id) return false;
  if (screen === 'viewer') closeViewer();
  if (draft && draft.id !== id && isDirty()) await store.putDraft(clone(draft));
  if (draft?.id !== id) await openAlbum(id);
  else { position = 0; refresh(); }
  return true;
}
native.onOpenAlbum(openFromIcon);

/** Versione web: prima di vedere gli album bisogna accedere. */
async function ensureSignedIn(message) {
  if (store.isNative) return;
  let { user, registration } = await api('me');
  if (!user) {
    closeAllOverlays();
    show('auth');
    user = await signIn(registration, message);
  }
  $('userName').textContent = user.username;
  $('account').hidden = false;
}

$('btnLogout').addEventListener('click', async () => {
  try {
    await api('logout', { method: 'POST' });
    location.reload();
  } catch (error) {
    toast(error.message);
  }
});

// Se l'accesso scade mentre si lavora, le modifiche restano in memoria finché non si rientra.
onSessionExpired(async () => {
  if (screen === 'auth') return;
  if (screen === 'viewer') closeViewer();
  const wasEditing = screen === 'editor';
  const owner = $('userName').textContent;
  await ensureSignedIn('L’accesso è scaduto: entra di nuovo.');
  // Con un utente diverso non devono restare sullo schermo gli album del precedente.
  if ($('userName').textContent !== owner) { location.reload(); return; }
  if (wasEditing && draft) {
    show('editor');
    requestAnimationFrame(layoutEditor);
  } else {
    await showHome();
  }
});

// Errori del server non gestiti altrove (versione web): meglio un avviso che il silenzio.
addEventListener('unhandledrejection', (event) => {
  if (event.reason?.status !== undefined) toast(event.reason.message, 5000);
});

(async () => {
  try {
    await ensureSignedIn();
    await store.openStore();
    await document.fonts.load('700 20px "Album Script"');
    $('version').textContent = `Prototipo ${VERSION}`;
    if (!await openFromIcon()) await showHome();
  } catch (error) {
    console.error(error);
    toast(`Errore all’avvio: ${error.message}`, 10000);
  }
})();

// Utile per sistemare le didascalie quando il font arriva dopo il primo disegno.
document.fonts.addEventListener?.('loadingdone', () => fitCaptions(document.body));
