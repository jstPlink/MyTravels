// Sfoglio realistico: la pagina ruota in 3D attorno alla costola e segue il dito.
// Modalità a pagina singola (telefono in verticale) o doppia, come un libro aperto.

import { el } from './render.js';

const DURATION = 620;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class Book {
  /** pages: funzioni che creano il DOM di ogni pagina, in ordine (copertina ... retro). */
  constructor(host, { onChange } = {}) {
    this.host = host;
    this.onChange = onChange;
    this.pages = [];
    this.spread = false;
    this.view = 0;
    this.turning = null;
  }

  setup({ pages, spread, width, height, index = 0 }) {
    this.cancel();
    this.pages = pages;
    this.spread = spread;
    this.pageWidth = width;
    this.host.style.width = `${spread ? width * 2 : width}px`;
    this.host.style.height = `${height}px`;
    this.view = this.viewOf(index);
    this.draw();
  }

  /** In doppia pagina: [vuoto, copertina], [1, 2], [3, 4], ..., [retro, vuoto]. */
  views() {
    if (!this.spread) return this.pages.map((_, i) => [null, i]);
    const last = this.pages.length - 1;
    const list = [[null, 0]];
    const hasBack = this.pages[last]?.back === true;
    const end = hasBack ? last : last + 1;
    for (let i = 1; i < end; i += 2) list.push([i, i + 1 < end ? i + 1 : -1]);
    if (hasBack) list.push([last, null]);
    return list;
  }

  viewOf(index) {
    const found = this.views().findIndex((v) => v.includes(index));
    return found < 0 ? 0 : found;
  }

  /** Indice della prima pagina visibile. */
  get index() {
    const [left, right] = this.views()[this.view] ?? [null, 0];
    return left !== null && left >= 0 ? left : right;
  }

  canTurn(dir) {
    return this.view + dir >= 0 && this.view + dir < this.views().length;
  }

  content(i, side) {
    if (i === -1) return el('div', 'endpaper'); // numero dispari: interno della copertina
    const node = this.pages[i].render();
    if (this.spread && node.classList.contains('inner')) node.classList.add(`side-${side}`);
    return node;
  }

  place(i, side) {
    const slot = el('div', 'slot-page');
    slot.style.width = `${this.pageWidth}px`;
    slot.style.left = `${this.spread && side === 'right' ? this.pageWidth : 0}px`;
    slot.append(this.content(i, side));
    return slot;
  }

  /** Il libro chiuso (una sola facciata) resta centrato sullo schermo. */
  shiftOf([left, right]) {
    if (!this.spread) return 0;
    if (left === null) return -this.pageWidth / 2;
    if (right === null) return this.pageWidth / 2;
    return 0;
  }

  draw() {
    const book = el('div', `book${this.spread ? ' spread' : ''}`);
    const [left, right] = this.views()[this.view];
    if (this.spread && left !== null) book.append(this.place(left, 'left'));
    if (right !== null) book.append(this.place(right, 'right'));
    book.style.transform = `translateX(${this.shiftOf([left, right])}px)`;
    this.board(book, [left, right]);
    this.host.replaceChildren(book);
  }

  /** La copertina in pelle sta sotto le pagine interne; la copertina chiusa non ne ha bisogno. */
  board(book, [left, right]) {
    const shown = [left, right].filter((i) => i !== null);
    const inner = shown.some((i) => i === -1 || (i > 0 && !this.isCover(i)));
    book.classList.add(inner ? 'open' : 'closed');
    if (!this.spread) return;
    // Con una sola facciata visibile la copertina si stende solo da quel lato.
    book.style.setProperty('--from', left === null ? '50%' : '0px');
    book.style.setProperty('--to', right === null ? '50%' : '0px');
  }

  isCover(i) {
    return i === 0 || this.pages[i]?.cover === true;
  }

  begin(dir) {
    if (this.turning || !this.canTurn(dir)) return false;
    const views = this.views();
    // "from" è sempre la vista con la pagina ancora a destra, "to" quella dopo averla girata.
    const from = views[dir > 0 ? this.view : this.view - 1];
    const to = views[dir > 0 ? this.view + 1 : this.view];
    const book = el('div', `book${this.spread ? ' spread' : ''}`);
    if (this.spread) {
      if (from[0] !== null) book.append(this.place(from[0], 'left'));
      if (to[1] !== null) book.append(this.place(to[1], 'right'));
    } else {
      book.append(this.place(to[1], 'right'));
    }
    const cast = el('div', 'cast');
    cast.style.left = `${this.spread ? this.pageWidth : 0}px`;
    cast.style.width = `${this.pageWidth}px`;
    book.append(cast);

    const leaf = el('div', 'leaf');
    leaf.style.width = `${this.pageWidth}px`;
    leaf.style.left = `${this.spread ? this.pageWidth : 0}px`;
    const front = el('div', 'face face-front');
    front.append(this.content(from[1], 'right'), el('div', 'shade'));
    const back = el('div', 'face face-back');
    back.append(this.spread ? this.content(to[0], 'left') : el('div', 'paper'), el('div', 'shade'));
    leaf.append(front, back);
    book.append(leaf);

    // Mentre si sfoglia la copertina resta sotto, larga quanto le due viste.
    this.board(book, this.spread ? [from[0] ?? to[0], to[1] ?? from[1]] : [null, dir > 0 ? to[1] : from[1]]);
    if (this.spread) {
      book.style.setProperty('--from', from[0] === null ? '50%' : '0px');
      book.style.setProperty('--to', to[1] === null ? '50%' : '0px');
    }
    this.host.replaceChildren(book);
    this.turning = { dir, from, to, book, leaf, cast, shades: leaf.querySelectorAll('.shade'), progress: 0, raf: 0 };
    this.drag(0);
    return true;
  }

  /** progress: 0 = pagina ferma, 1 = pagina girata del tutto (nella direzione scelta). */
  drag(progress) {
    const t = this.turning;
    if (!t) return;
    t.progress = Math.min(1, Math.max(0, progress));
    const turned = t.dir > 0 ? t.progress : 1 - t.progress;
    const lift = Math.sin(turned * Math.PI);
    t.leaf.style.transform = `rotateY(${-180 * turned}deg)`;
    t.shades.forEach((s) => { s.style.opacity = lift; });
    t.cast.style.opacity = lift * 0.8;
    const a = this.shiftOf(t.from);
    const b = this.shiftOf(t.to);
    t.book.style.transform = `translateX(${a + (b - a) * turned}px)`;
  }

  release(commit) {
    const t = this.turning;
    if (!t || t.raf) return;
    const start = t.progress;
    const target = commit ? 1 : 0;
    const time = Math.max(160, DURATION * Math.abs(target - start));
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / time));
      this.drag(start + (target - start) * ease(k));
      if (k < 1) {
        t.raf = requestAnimationFrame(step);
        return;
      }
      this.turning = null;
      if (commit) this.view += t.dir;
      this.draw();
      this.onChange?.();
    };
    t.raf = requestAnimationFrame(step);
  }

  turn(dir) {
    if (this.begin(dir)) this.release(true);
  }

  cancel() {
    if (!this.turning) return;
    cancelAnimationFrame(this.turning.raf);
    this.turning = null;
  }
}
