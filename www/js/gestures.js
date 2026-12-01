// Riconosce sul libro: tocco, doppio tocco, scorrimento per girare pagina,
// pressione prolungata sulla foto di copertina (per trascinarla) e, in modifica,
// i moduli: un dito li sposta, due dita li ridimensionano e ruotano.
// Con il mouse (o un dito solo) si può usare la maniglia nell'angolo del modulo.

const MOVE = 8;
const LONG_PRESS = 320;
const DOUBLE_TAP = 300;

const degrees = (from, to) => (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function attachGestures(stage, book, handlers) {
  let g = null;
  let pendingTap = null;
  const fingers = new Map(); // pointerId -> { x, y }

  const hit = (event) => event.target.closest?.('[data-role]');
  const keyOf = (node) => (node ? `${node.dataset.role}:${node.dataset.index ?? node.dataset.id ?? ''}` : '');
  const moduleOf = (node) => (handlers.transformStart && node?.dataset.role === 'module' ? node : null);

  function forgetTap() {
    if (pendingTap) clearTimeout(pendingTap.timer);
    pendingTap = null;
  }

  function tap(node) {
    const role = node?.dataset.role ?? '';
    // I pulsanti "+" reagiscono subito: la galleria si può aprire solo direttamente dal tocco.
    if (role.startsWith('add-')) return;
    const key = handlers.tapKey ? handlers.tapKey(node) : keyOf(node);
    if (pendingTap && pendingTap.key === key) {
      forgetTap();
      handlers.doubleTap?.(node);
      return;
    }
    if (pendingTap) {
      clearTimeout(pendingTap.timer);
      pendingTap.run();
    }
    const run = () => { pendingTap = null; handlers.tap?.(node); };
    pendingTap = { key, run, timer: setTimeout(run, DOUBLE_TAP) };
  }

  /** Inizia (o ricomincia) a trasformare un modulo. */
  function startTransform(node, mode) {
    forgetTap();
    if (handlers.transformStart(node.dataset.id) === false) { g.mode = 'ignore'; return false; }
    g.mode = mode;
    g.target = node;
    return true;
  }

  function secondFinger(e) {
    if (!handlers.transformStart || ['flip', 'drag', 'pinch', 'handle', 'done'].includes(g.mode)) return;
    // Vale il modulo sotto il primo dito, altrimenti quello selezionato: i moduli piccoli
    // non ci stanno sotto due dita.
    const target = g.module ?? handlers.selectedNode?.();
    if (!target) return;
    clearTimeout(g.timer);
    stage.setPointerCapture(e.pointerId);
    if (g.mode === 'move') handlers.transformEnd(g.last.x, g.last.y, { cancelled: false, trash: false });
    g.second = e.pointerId;
    if (!startTransform(target, 'pinch')) return;
    const a = fingers.get(g.id), b = fingers.get(g.second);
    g.start = { distance: Math.max(20, distance(a, b)), angle: degrees(a, b), middle: middle(a, b) };
    g.last = g.start.middle;
  }

  stage.addEventListener('pointerdown', (e) => {
    if (book.turning || e.target.closest('.arrow')) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g) {
      if (fingers.size === 2) secondFinger(e);
      return;
    }
    const node = hit(e);
    const module = moduleOf(node);
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, node, module, mode: null, t: performance.now(), timer: 0, last: { x: e.clientX, y: e.clientY } };
    if (!node?.dataset.role.startsWith('add-')) stage.setPointerCapture(e.pointerId);

    if (module && e.target.closest('.handle')) {
      if (!startTransform(module, 'handle')) return;
      // Il centro del modulo non cambia mentre si ridimensiona e si ruota.
      const box = module.getBoundingClientRect();
      const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      g.start = { center, distance: Math.max(10, distance(center, g.last)), angle: degrees(center, g.last) };
      return;
    }
    if (node?.matches('.cover > .frame') && handlers.dragStart) {
      g.timer = setTimeout(() => {
        if (!g || g.mode) return;
        g.mode = 'drag';
        handlers.dragStart(node, g.x, g.y);
      }, LONG_PRESS);
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!g) return;

    if (g.mode === 'pinch') {
      const a = fingers.get(g.id), b = fingers.get(g.second);
      if (!a || !b) return;
      g.last = middle(a, b);
      handlers.transform({
        dx: g.last.x - g.start.middle.x,
        dy: g.last.y - g.start.middle.y,
        scale: distance(a, b) / g.start.distance,
        angle: degrees(a, b) - g.start.angle,
      });
      return;
    }
    if (e.pointerId !== g.id) return;
    const point = { x: e.clientX, y: e.clientY };
    const dx = point.x - g.x;
    const dy = point.y - g.y;

    if (g.mode === 'handle') {
      g.last = point;
      handlers.transform({
        dx: 0,
        dy: 0,
        scale: distance(g.start.center, point) / g.start.distance,
        angle: degrees(g.start.center, point) - g.start.angle,
      });
      return;
    }
    if (!g.mode && Math.hypot(dx, dy) > MOVE) {
      clearTimeout(g.timer);
      if (g.module) {
        startTransform(g.module, 'move');
      } else if (Math.abs(dx) > Math.abs(dy) && book.begin(dx < 0 ? 1 : -1)) {
        g.mode = 'flip';
        g.dir = dx < 0 ? 1 : -1;
      } else {
        g.mode = 'ignore';
      }
    }
    if (g.mode === 'move') {
      g.last = point;
      handlers.transform({ dx, dy, scale: 1, angle: 0 }, point);
    }
    if (g.mode === 'drag') handlers.dragMove(point.x, point.y);
    if (g.mode === 'flip') {
      const travelled = g.dir > 0 ? -dx : dx;
      book.drag(travelled / (book.pageWidth * 1.1));
    }
  });

  function end(e, cancelled) {
    if (!fingers.delete(e.pointerId) || !g) return;
    if (g.mode === 'pinch' && (e.pointerId === g.id || e.pointerId === g.second)) {
      handlers.transformEnd(g.last.x, g.last.y, { cancelled, trash: false });
      g.mode = 'done'; // il dito rimasto non deve spostare nulla
    }
    if (g.mode === 'done') {
      if (!fingers.size) g = null;
      return;
    }
    if (e.pointerId !== g.id) return;
    const current = g;
    g = null;
    clearTimeout(current.timer);
    if (current.mode === 'move' || current.mode === 'handle') {
      handlers.transformEnd(e.clientX, e.clientY, { cancelled, trash: current.mode === 'move' });
    } else if (current.mode === 'drag') {
      handlers.dragEnd(e.clientX, e.clientY, cancelled);
    } else if (current.mode === 'flip') {
      const dx = e.clientX - current.x;
      const travelled = current.dir > 0 ? -dx : dx;
      const quick = performance.now() - current.t < 320 && travelled > 30;
      book.release(!cancelled && (quick || book.turning?.progress > 0.32));
    } else if (!current.mode && !cancelled) {
      tap(current.node);
    }
  }

  stage.addEventListener('pointerup', (e) => end(e, false));
  stage.addEventListener('pointercancel', (e) => end(e, true));
  stage.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    reset() {
      forgetTap();
      fingers.clear();
      g = null;
    },
  };
}
