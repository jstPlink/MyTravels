// Strumenti di disegno comuni alle fantasie.

export const SIZE = 700;
export const TAU = Math.PI * 2;

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (r, a, b) => a + r() * (b - a);
export const pick = (r, list) => list[(r() * list.length) | 0];

export const fill = (c, color) => { c.fillStyle = color; c.fillRect(0, 0, SIZE, SIZE); };

/** Sfumatura verticale: stops = ['colore', 'colore', ...] */
export function sky(c, stops, y0 = 0, y1 = SIZE) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
  c.fillStyle = g;
  c.fillRect(0, y0, SIZE, SIZE - y0);
}

export function speckle(c, r, count, colors, max = 2) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = colors[(r() * colors.length) | 0];
    c.fillRect(r() * SIZE, r() * SIZE, r() * max + 0.5, r() * max + 0.5);
  }
}

export function blotches(c, r, count, rgb, alpha, radius) {
  for (let i = 0; i < count; i++) {
    glow(c, r() * SIZE, r() * SIZE, radius * (0.35 + r()), rgb, alpha * r());
  }
}

export function glow(c, x, y, radius, rgb, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function strokes(c, r, count, color, width, length, wander) {
  c.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    let x = r() * SIZE, y = r() * SIZE, a = r() * TAU;
    c.lineWidth = r() * width + 0.2;
    c.beginPath();
    c.moveTo(x, y);
    for (let s = 0; s < length; s++) {
      a += (r() - 0.5) * wander;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      c.lineTo(x, y);
    }
    c.stroke();
  }
}

export function edges(c, rgb, alpha) {
  const g = c.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.3, SIZE / 2, SIZE / 2, SIZE * 0.75);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgba(${rgb},${alpha})`);
  c.fillStyle = g;
  c.fillRect(0, 0, SIZE, SIZE);
}

/** Disegna in un sistema di coordinate spostato, ruotato e ingrandito. */
export function at(c, x, y, rotation, scale, draw) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(scale, scale);
  draw();
  c.restore();
}

/** Posizioni su una griglia leggermente disordinata: sparse ma senza ammucchiarsi. */
export function scatter(r, step, jitter, draw) {
  const n = Math.ceil(SIZE / step);
  const real = SIZE / n;
  let i = 0;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const x = (col + (row % 2 ? 0.75 : 0.25)) * real + (r() - 0.5) * jitter;
      const y = (row + 0.5) * real + (r() - 0.5) * jitter;
      draw(x, y, i++);
    }
  }
}

export function emoji(c, char, x, y, size, rotation = 0, alpha = 1) {
  at(c, x, y, rotation, 1, () => {
    c.globalAlpha = alpha;
    c.font = `${size}px "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#000';
    c.fillText(char, 0, 0);
  });
}

export function circle(c, x, y, radius, color) {
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fillStyle = color;
  c.fill();
}

export function ellipse(c, x, y, rx, ry, color, rotation = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rotation, 0, TAU);
  c.fillStyle = color;
  c.fill();
}

export function shape(c, points, color) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

/** Tracciato scritto come in un file SVG. */
export function path(c, d, color, lineWidth = 0) {
  const p = new Path2D(d);
  if (lineWidth) {
    c.strokeStyle = color;
    c.lineWidth = lineWidth;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(p);
  } else {
    c.fillStyle = color;
    c.fill(p);
  }
}

export function line(c, points, color, width) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

export function star(c, x, y, radius, color, points = 5, inner = 0.45, rotation = 0) {
  const list = [];
  for (let i = 0; i < points * 2; i++) {
    const a = rotation - Math.PI / 2 + (i * Math.PI) / points;
    const d = i % 2 ? radius * inner : radius;
    list.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
  }
  shape(c, list, color);
}

/** Cuore, foglia e petalo: di grandezza 1 attorno all'origine, da usare con at(). */
export const HEART = 'M0 .45C-.9-.15-.55-.75 0-.35C.55-.75.9-.15 0 .45Z';
export const LEAF = 'M0-1C.7-.5.7.5 0 1C-.7.5-.7-.5 0-1Z';

export function leaf(c, x, y, length, rotation, color, vein) {
  at(c, x, y, rotation, length / 2, () => {
    path(c, LEAF, color);
    if (vein) path(c, 'M0-.85V.95', vein, 0.07);
  });
}

export function flower(c, x, y, radius, petals, color, center, rotation = 0) {
  for (let i = 0; i < petals; i++) {
    const a = rotation + (i * TAU) / petals;
    ellipse(c, x + Math.cos(a) * radius * 0.55, y + Math.sin(a) * radius * 0.55, radius * 0.5, radius * 0.32, color, a);
  }
  circle(c, x, y, radius * 0.28, center);
}

export function cloud(c, x, y, size, color) {
  c.fillStyle = color;
  c.beginPath();
  for (const [dx, dy, rad] of [[-0.62, 0.12, 0.3], [-0.28, -0.1, 0.42], [0.18, -0.18, 0.48], [0.62, 0.1, 0.33], [0.1, 0.16, 0.4], [-0.3, 0.18, 0.34]]) {
    c.moveTo(x + (dx + rad) * size, y + dy * size);
    c.arc(x + dx * size, y + dy * size, rad * size, 0, TAU);
  }
  c.fill();
}

export function pine(c, x, base, height, color, snow) {
  for (let i = 0; i < 4; i++) {
    const top = base - height + i * height * 0.19;
    const half = height * (0.13 + i * 0.07);
    shape(c, [[x, top], [x + half, top + height * 0.34], [x - half, top + height * 0.34]], color);
    if (snow) shape(c, [[x, top], [x + half * 0.42, top + height * 0.14], [x, top + height * 0.11], [x - half * 0.42, top + height * 0.14]], snow);
  }
  c.fillStyle = '#5b3a22';
  c.fillRect(x - height * 0.035, base - height * 0.1, height * 0.07, height * 0.12);
}

/** Terreno ondulato dal punto y in giù. */
export function hill(c, y, height, length, phase, color) {
  c.beginPath();
  c.moveTo(0, SIZE);
  for (let x = 0; x <= SIZE; x += 10) c.lineTo(x, y + Math.sin(x / length + phase) * height);
  c.lineTo(SIZE, SIZE);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

export function grass(c, r, y0, y1, count, colors, height = 24) {
  for (let i = 0; i < count; i++) {
    const x = r() * SIZE, y = between(r, y0, y1), h = height * (0.4 + r());
    line(c, [[x, y], [x + (r() - 0.5) * 12, y - h]], pick(r, colors), 1 + r() * 2);
  }
}

export function moon(c, x, y, radius, color, skyColor) {
  glow(c, x, y, radius * 3, '255,240,190', 0.35);
  circle(c, x, y, radius, color);
  if (skyColor) circle(c, x + radius * 0.45, y - radius * 0.25, radius * 0.85, skyColor);
}

/**
 * Celle irregolari (diagramma di Voronoi): macchie della giraffa, tessere di mosaico, pietre.
 * draw riceve i vertici di ogni cella, già staccati dalle vicine di "gap".
 */
export function cells(r, step, jitter, gap, draw) {
  const seeds = [];
  for (let y = -step; y <= SIZE + step; y += step) {
    for (let x = -step; x <= SIZE + step; x += step) {
      seeds.push([x + (r() - 0.5) * jitter, y + (r() - 0.5) * jitter]);
    }
  }
  seeds.forEach(([sx, sy], index) => {
    if (sx < -step / 2 || sy < -step / 2 || sx > SIZE + step / 2 || sy > SIZE + step / 2) return;
    const d = step * 2;
    let poly = [[sx - d, sy - d], [sx + d, sy - d], [sx + d, sy + d], [sx - d, sy + d]];
    for (const [ox, oy] of seeds) {
      const dist = Math.hypot(ox - sx, oy - sy);
      if (!dist || dist > step * 3) continue;
      const nx = (ox - sx) / dist, ny = (oy - sy) / dist;
      const limit = dist / 2 - gap / 2;
      const side = ([px, py]) => (px - sx) * nx + (py - sy) * ny - limit;
      const next = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const da = side(a), db = side(b);
        if (da <= 0) next.push(a);
        if (da * db < 0) {
          const t = da / (da - db);
          next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      });
      poly = next;
    }
    if (poly.length > 2) draw(poly, sx, sy, index);
  });
}

/** Riempie un poligono con gli angoli arrotondati. */
export function soft(c, poly, color) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  c.beginPath();
  c.moveTo(...mid(poly[poly.length - 1], poly[0]));
  poly.forEach((p, i) => c.quadraticCurveTo(p[0], p[1], ...mid(p, poly[(i + 1) % poly.length])));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

/** Macchia dal contorno irregolare. */
export function blob(c, r, x, y, radius, color, irregular = 0.35) {
  const points = [];
  for (let i = 0; i < 9; i++) {
    const d = radius * (1 - irregular / 2 + r() * irregular);
    points.push([x + Math.cos((i * TAU) / 9) * d, y + Math.sin((i * TAU) / 9) * d]);
  }
  soft(c, points, color);
}
