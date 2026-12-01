// MyTravels: elenco album, modalità modifica e album aperto.

import * as store from './store.js';
import { el, frame, renderEntry, placeModule, clampPhoto } from './render.js';
import { newModule, migrateAlbum, ratioOf, MIN_WIDTH, MAX_WIDTH } from './modules.js';
import { editModule, openAddMenu, openEmojiPicker, openDecoPicker } from './module-editor.js';
import { Book } from './flip.js';
import { attachGestures } from './gestures.js';
import { ask, askText, toast, sheet, cropEditor, lightbox, hasOverlay, backOverlay, closeAllOverlays } from './ui.js';
import { openBackgroundMenu } from './background.js';
import { entries, setupViewer } from './viewer-pages.js';
import * as native from './native.js';
import { api, isApp, serverUrl, onSessionExpired, ApiError, SERVER_FORMAT, OLD_SERVER } from './api.js';
import { signIn } from './auth.js';
import { openSettings } from './settings.js';
import { openShareDialog } from './share-dialog.js';
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const clone = (value) => JSON.parse(JSON.stringify(value));
const MAX_UNDO = 100;

const newPage = () => ({ id: store.uid(), bg: null, modules: [] });
const newAlbum = (name) => ({ id: store.uid(), name, created: Date.now(), cover: null, back: null, pages: [newPage()] });

let screen = 'home';
let saved = null;   // ultima versione salvata
let draft = null;   // versione in modifica
let history = [];
let pendingSnapshot = null;
let position = 0;   // 0 copertina, 1..N pagine, N+1 retro
let isNew = false;
let selected = null; // id del modulo selezionato
let panelOpen = false;

const editBook = new Book($('editBook'), { onChange: () => { position = editBook.index; selected = null; updateChrome(); markSelected(); } });
const viewBook = new Book($('viewBook'));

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
    { label: '🔗 Condividi con un link', value: 'share' },
    // L'icona in Home esiste solo nell'app.
    ...(isApp ? [{ label: '📱 Aggiungi icona alla Home', value: 'pin' }] : []),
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
  const recovered = migrateAlbum(await store.getDraft(id));
  saved = migrateAlbum(album);
  draft = clone(recovered ?? saved);
  history = recovered ? [JSON.stringify(saved)] : [];
  pendingSnapshot = null;
  position = 0;
  isNew = false;
  selected = null;
  panelOpen = false;
  $('editor').style.paddingBottom = '';
  show('editor');
  layoutEditor();
  if (recovered) toast('Ho recuperato le modifiche non ancora salvate');
}

function layoutEditor() {
  if (screen !== 'editor' || !draft) return;
  const stage = $('editStage');
  const side = Math.floor(Math.max(120, Math.min(stage.clientWidth - 34, stage.clientHeight - 32)));
  const list = entries(draft).map((entry) => ({ cover: entry.type !== 'page', render: () => renderEntry(draft, entry, true) }));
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
  $('btnCrop').hidden = !coverPhoto;
  $('btnAdd').hidden = entry.type !== 'page';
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
    hint = 'Un dito sposta · due dita ingrandiscono e ruotano · due tocchi per modificare · trascina nel cestino per eliminare';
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
  selected = null;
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
    toast(`Salvataggio non riuscito. ${error.message}`, 5000);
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
  const blank = isNew && !saved.cover && !saved.back && saved.pages.every((p) => !p.modules.length && !p.bg);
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

/** Sceglie un'immagine dalla galleria e la carica; restituisce il suo id oppure null. */
async function pickImage() {
  const file = await pickFile();
  if (!file) return null;
  try {
    toast('Carico la foto…', 8000);
    const imageId = await store.importImage(file);
    toast('Foto caricata', 900);
    return imageId;
  } catch (error) {
    console.error(error);
    toast(error.status === undefined ? 'Non riesco a leggere questa immagine' : error.message, 4000);
    return null;
  }
}

const freshPhoto = (imageId) => ({ imageId, zoom: 1, cx: 0, cy: 0, rot: 0 });

/** side: 'cover' oppure 'back' */
async function chooseCover(side) {
  const albumId = draft.id;
  const imageId = await pickImage();
  if (!imageId) return;
  const photo = await cropEditor(freshPhoto(imageId), 'Sistema la foto');
  if (photo && draft?.id === albumId) change(() => { draft[side] = photo; });
}

async function recropCover() {
  const side = currentEntry().type;
  const photo = await cropEditor(draft[side], 'Sistema la foto');
  if (photo) change(() => { draft[side] = photo; });
}

/* ---------------- Moduli ---------------- */

/** Cerca per id: dopo "annulla" gli oggetti della bozza sono nuovi. */
function findModule(pageId, id) {
  const page = draft?.pages.find((p) => p.id === pageId);
  return { page, module: page?.modules.find((m) => m.id === id) };
}

function markSelected() {
  for (const node of $('editBook').querySelectorAll('.module')) node.classList.toggle('selected', node.dataset.id === selected);
}

function select(id) {
  selected = id;
  markSelected();
}

const moduleNode = (id) => $('editBook').querySelector(`.module[data-id="${CSS.escape(id)}"]`);

/** Pannello in basso, con la pagina che resta visibile sopra. */
function openPanel(title, content) {
  reservePanel(true);
  return sheet(title, content, { onClose: () => reservePanel(false) });
}

function actOnModule(pageId, id, action) {
  const { page, module } = findModule(pageId, id);
  if (!module) return;
  change(() => {
    const others = page.modules.filter((m) => m !== module);
    if (action === 'front') page.modules = [...others, module];
    if (action === 'back') page.modules = [module, ...others];
    if (action === 'delete') page.modules = others;
    if (action === 'duplicate') {
      const copy = { ...clone(module), id: store.uid(), x: Math.min(92, module.x + 6), y: Math.min(92, module.y + 6) };
      page.modules.push(copy);
      selected = copy.id;
    }
  });
  if (action === 'delete') {
    selected = null;
    toast('Eliminato. Puoi recuperarlo con la freccia “annulla”');
  }
}

function openModule(id, options) {
  const pageId = currentPage().id;
  const albumId = draft.id;
  const current = () => findModule(pageId, id).module;
  const patch = (values) => { const m = current(); if (m) Object.assign(m, values); };
  select(id);
  editModule({
    module: current,
    change: (values) => change(() => patch(values)),
    begin,
    end,
    live(values) { patch(values); refresh(); },
    act: (action) => actOnModule(pageId, id, action),
    openPanel,
    async pickImage() {
      const imageId = await pickImage();
      const module = current();
      if (!imageId || !module || draft?.id !== albumId) return;
      const ratio = ratioOf(module);
      const result = await cropEditor(freshPhoto(imageId), 'Sistema la foto', ratio, module.shape === 'round');
      // Annullando il ritaglio la foto resta, centrata: si potrà regolare dopo.
      if (draft?.id === albumId) change(() => patch({ photo: result ?? clampPhoto(freshPhoto(imageId), ratio) }));
    },
  }, options);
}

function addModule(type, extra) {
  const page = currentPage();
  const module = newModule(type, extra);
  // Al centro; se è occupato, un poco più in là perché si veda che sono due.
  while (page.modules.some((m) => Math.abs(m.x - module.x) < 2 && Math.abs(m.y - module.y) < 2) && module.x < 80) {
    module.x += 5;
    module.y += 5;
  }
  change(() => { page.modules.push(module); });
  select(module.id);
}

function openAdd() {
  if (editBook.turning || currentEntry().type !== 'page') return;
  closePanels();
  openAddMenu(openPanel, (type) => {
    if (type === 'emoji') {
      openEmojiPicker(openPanel, 'Scegli un’emoji', (char) => addModule('emoji', { char }));
      return;
    }
    if (type === 'deco') {
      openDecoPicker(openPanel, 'Decorazioni', (kind, w) => addModule('deco', { kind, w }));
      return;
    }
    addModule(type);
    // I moduli di solo testo si scrivono subito.
    if (['text', 'postit', 'place', 'stamp'].includes(type)) openModule(selected, { fresh: true });
    else if (type === 'photo') toast('Spostala dove vuoi · due tocchi per scegliere la foto', 3500);
  });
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
  if (page.modules.length) {
    const sure = await ask('Eliminare questa pagina?', 'Tutto quello che c’è sopra verrà tolto. Puoi ripensarci con la freccia “annulla”.', [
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

/* --- pannelli --- */

function closePanels() {
  if (!panelOpen) return;
  closeAllOverlays();
  reservePanel(false);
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
  reservePanel: (open) => reservePanel(open),
};

/* --- gesti in modifica --- */

let dragging = null; // foto di copertina trascinata verso il cestino
let moving = null;   // modulo che si sta spostando, ridimensionando o ruotando

function overTrash(x, y) {
  const r = $('trash').getBoundingClientRect();
  return x > r.left - 22 && x < r.right + 22 && y > r.top - 22 && y < r.bottom + 14;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Vicino a un angolo retto il modulo si raddrizza da solo. */
function snapAngle(angle) {
  const turned = ((((angle + 180) % 360) + 360) % 360) - 180;
  const right = Math.round(turned / 90) * 90;
  return Math.abs(turned - right) < 4 ? right : Math.round(turned * 10) / 10;
}

const editorGestures = {
  tapKey: (node) => {
    const role = node?.dataset.role;
    return role === 'cover' ? 'cover' : `${role}:${node?.dataset.id ?? ''}`;
  },
  tap(node) {
    if (screen !== 'editor') return;
    if (node?.dataset.role === 'module') select(node.dataset.id);
    else select(null);
  },
  doubleTap(node) {
    if (!node || screen !== 'editor') return;
    const { role } = node.dataset;
    if (role === 'module') {
      closePanels();
      openModule(node.dataset.id);
    }
    if (role === 'cover') openViewer();
  },

  selectedNode: () => (screen === 'editor' && selected ? moduleNode(selected) : null),
  transformStart(id) {
    const page = currentEntry().type === 'page' ? currentPage() : null;
    const module = page?.modules.find((m) => m.id === id);
    const node = module && moduleNode(id);
    if (!node) return false;
    closePanels();
    // Il pannello chiuso ridisegna la pagina: si riprende il nodo nuovo.
    const target = moduleNode(id);
    select(id);
    begin();
    moving = { pageId: page.id, module, node: target, base: { ...module }, rect: target.parentElement.getBoundingClientRect() };
    $('trash').classList.add('armed');
    return true;
  },
  transform({ dx, dy, scale, angle }, point) {
    if (!moving) return;
    const { module, base, node, rect } = moving;
    module.x = clamp(base.x + (dx / rect.width) * 100, 0, 100);
    module.y = clamp(base.y + (dy / rect.height) * 100, 0, 100);
    module.w = clamp(base.w * scale, MIN_WIDTH, MAX_WIDTH);
    module.rot = angle ? snapAngle(base.rot + angle) : base.rot;
    placeModule(node, module);
    const over = Boolean(point) && overTrash(point.x, point.y);
    $('trash').classList.toggle('over', over);
    node.classList.toggle('over-trash', over);
  },
  transformEnd(x, y, { cancelled, trash }) {
    if (!moving) return;
    const { pageId, module, node, base } = moving;
    moving = null;
    $('trash').classList.remove('armed', 'over');
    node.classList.remove('over-trash');
    if (cancelled) Object.assign(module, base);
    const trashed = trash && !cancelled && overTrash(x, y);
    if (trashed) {
      const { page } = findModule(pageId, module.id);
      page.modules = page.modules.filter((m) => m !== module);
      selected = null;
      toast('Eliminato. Puoi recuperarlo con la freccia “annulla”');
    }
    end();
    if (trashed || cancelled) refresh();
    else placeModule(node, module);
  },

  dragStart(node, x, y) {
    if (panelOpen) return;
    const { role } = node.dataset;
    const ghost = el('div', 'drag-ghost');
    ghost.append(frame(draft[role]));
    node.classList.add('dragging-source');
    dragging = { role, node, ghost };
    document.body.append(ghost);
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
    $('trash').classList.add('armed');
    navigator.vibrate?.(25);
  },
  dragMove(x, y) {
    if (!dragging) return;
    const over = overTrash(x, y);
    $('trash').classList.toggle('over', over);
    dragging.ghost.style.left = `${x}px`;
    dragging.ghost.style.top = `${y}px`;
    dragging.ghost.classList.toggle('over', over);
  },
  dragEnd(x, y, cancelled) {
    if (!dragging) return;
    const d = dragging;
    dragging = null;
    d.ghost.remove();
    d.node.classList.remove('dragging-source');
    $('trash').classList.remove('armed', 'over');
    if (!cancelled && overTrash(x, y)) {
      change(() => { draft[d.role] = null; });
      toast('Foto tolta. Puoi recuperarla con la freccia “annulla”');
    }
  },
};
attachGestures($('editStage'), editBook, editorGestures);

// I "+" usano il click per poter aprire la galleria.
$('editStage').addEventListener('click', (e) => {
  const add = e.target.closest('[data-role^="add-"]');
  if (!add || editBook.turning) return;
  chooseCover(add.dataset.role.slice(4));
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
  toast(innerWidth > innerHeight ? 'Scorri per girare pagina · due tocchi per uscire' : 'Scorri per girare pagina · gira il telefono per vederne due · due tocchi per uscire', 3600);
}

function layoutViewer(index) {
  if (screen !== 'viewer') return;
  setupViewer(viewBook, $('viewStage'), draft, index);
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
    if (screen !== 'viewer' || node?.dataset.role !== 'module') return;
    const { module } = findModule(node.closest('.page').dataset.pageId, node.dataset.id);
    if (module?.type === 'photo' && module.photo) lightbox(module.photo, ratioOf(module));
  },
  doubleTap() { if (screen === 'viewer') closeViewer(); },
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
$('btnCrop').addEventListener('click', recropCover);
$('btnAdd').addEventListener('click', openAdd);
$('trash').addEventListener('click', () => toast('Trascina qui quello che vuoi eliminare'));

function turnEditor(dir) {
  closePanels();
  editBook.turn(dir);
}
$('editPrev').addEventListener('click', () => turnEditor(-1));
$('editNext').addEventListener('click', () => turnEditor(1));
addEventListener('keydown', (e) => {
  if (screen !== 'viewer' || hasOverlay()) return;
  if (e.key === 'ArrowLeft') viewBook.turn(-1);
  if (e.key === 'ArrowRight') viewBook.turn(1);
  if (e.key === 'Escape') closeViewer();
});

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

let userName = '';

/** Chiede al server chi siamo; se non risponde lascia scegliere se riprovare o cambiare accesso. */
async function whoAmI() {
  for (;;) {
    // Nell'app, al primo avvio, il server non è ancora stato scelto.
    if (isApp && !serverUrl()) return { user: null, registration: false };
    try {
      const info = await api('me');
      if (!(info.format >= SERVER_FORMAT)) throw new ApiError(OLD_SERVER, 0);
      return info;
    } catch (error) {
      const retry = await ask('Server non raggiungibile', isApp ? `${error.message}\n${serverUrl()}` : error.message, [
        ...(isApp ? [{ label: 'Cambia server', value: false }] : []),
        { label: 'Riprova', value: true, style: 'primary' },
      ]);
      if (retry === false) return { user: null, registration: false };
    }
  }
}

async function ensureSignedIn(message) {
  let { user, registration } = await whoAmI();
  if (!user) {
    closeAllOverlays();
    show('auth');
    user = await signIn(registration, message);
  }
  userName = user.username;
  $('userName').textContent = userName;
}

$('btnSettings').addEventListener('click', () => openSettings(userName, (name) => {
  userName = name;
  $('userName').textContent = name;
}));

// Se l'accesso scade mentre si lavora, le modifiche restano in memoria finché non si rientra.
onSessionExpired(async () => {
  if (screen === 'auth') return;
  if (screen === 'viewer') closeViewer();
  const wasEditing = screen === 'editor';
  const owner = `${serverUrl()} ${userName}`;
  await ensureSignedIn('L’accesso è scaduto: entra di nuovo.');
  // Con un utente diverso non devono restare sullo schermo gli album del precedente.
  if (`${serverUrl()} ${userName}` !== owner) { location.reload(); return; }
  await store.openStore(); // nell'app cambia la chiave per scaricare le foto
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
