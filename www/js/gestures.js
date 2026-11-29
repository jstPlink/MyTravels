// Riconosce sul libro: tocco, doppio tocco, scorrimento per girare pagina,
// pressione prolungata sulle foto (per trascinarle) e trascinamento delle emoji.

const MOVE = 10;
const LONG_PRESS = 320;
const DOUBLE_TAP = 300;

export function attachGestures(stage, book, handlers) {
  let g = null;
  let pendingTap = null;

  const hit = (event) => event.target.closest?.('[data-role]');
  const keyOf = (node) => (node ? `${node.dataset.role}:${node.dataset.index ?? node.dataset.id ?? ''}` : '');

  function tap(node) {
    const role = node?.dataset.role ?? '';
    // I pulsanti "+" reagiscono subito: la galleria si può aprire solo direttamente dal tocco.
    if (role.startsWith('add-')) return;
    const key = handlers.tapKey ? handlers.tapKey(node) : keyOf(node);
    if (pendingTap && pendingTap.key === key) {
      clearTimeout(pendingTap.timer);
      pendingTap = null;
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

  stage.addEventListener('pointerdown', (e) => {
    if (g || book.turning || e.target.closest('.arrow')) return;
    const node = hit(e);
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, node, mode: null, t: performance.now(), timer: 0 };
    if (!node?.dataset.role.startsWith('add-')) stage.setPointerCapture(e.pointerId);
    const holdable = node?.dataset.role === 'photo' || node?.matches('.cover > .frame');
    if (holdable && handlers.dragStart) {
      g.timer = setTimeout(() => {
        if (!g || g.mode) return;
        g.mode = 'drag';
        handlers.dragStart(node, g.x, g.y);
      }, LONG_PRESS);
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.mode && Math.hypot(dx, dy) > MOVE) {
      clearTimeout(g.timer);
      if (g.node?.dataset.role === 'sticker' && handlers.dragStart) {
        g.mode = 'drag';
        handlers.dragStart(g.node, g.x, g.y);
      } else if (Math.abs(dx) > Math.abs(dy) && book.begin(dx < 0 ? 1 : -1)) {
        g.mode = 'flip';
        g.dir = dx < 0 ? 1 : -1;
      } else {
        g.mode = 'ignore';
      }
    }
    if (g.mode === 'drag') handlers.dragMove(e.clientX, e.clientY);
    if (g.mode === 'flip') {
      const travelled = g.dir > 0 ? -dx : dx;
      book.drag(travelled / (book.pageWidth * 1.1));
    }
  });

  function end(e, cancelled) {
    if (!g || e.pointerId !== g.id) return;
    const current = g;
    g = null;
    clearTimeout(current.timer);
    if (current.mode === 'drag') {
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
      if (pendingTap) clearTimeout(pendingTap.timer);
      pendingTap = null;
    },
  };
}
