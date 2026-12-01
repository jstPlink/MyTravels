// Decorazioni da incollare sulle pagine. Sono disegni vettoriali scritti qui: restano nitidi
// a ogni grandezza e non servono immagini esterne.

const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => ` ${k}="${v}"`).join('');
const tag = (name, o, inner) => (inner === undefined ? `<${name}${attrs(o)}/>` : `<${name}${attrs(o)}>${inner}</${name}>`);
const path = (d, fill, extra = {}) => tag('path', { d, fill, ...extra });
const stroke = (d, color, width, extra = {}) => tag('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });
const circle = (cx, cy, r, fill, extra = {}) => tag('circle', { cx, cy, r, fill, ...extra });
const ellipse = (cx, cy, rx, ry, fill, turn) => tag('ellipse', { cx, cy, rx, ry, fill, transform: turn ? `rotate(${turn} ${cx} ${cy})` : undefined });
const rect = (x, y, width, height, fill, extra = {}) => tag('rect', { x, y, width, height, fill, ...extra });
const group = (transform, ...parts) => tag('g', { transform }, parts.join(''));
const at = (x, y, turn, scale, ...parts) => group(`translate(${x} ${y}) rotate(${turn}) scale(${scale})`, ...parts);
const text = (x, y, size, fill, value, extra = {}) => tag('text', { x, y, 'font-size': size, fill, 'text-anchor': 'middle', 'font-family': 'Georgia, serif', 'font-weight': 'bold', ...extra }, value);
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const svg = (width, height, ...parts) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 4}" height="${height * 4}" viewBox="0 0 ${width} ${height}">${parts.join('')}</svg>`;

/* ---------------- Pezzi riutilizzati ---------------- */

/** Foglia d'edera a cinque punte, lunga circa 40, con il picciolo in (0,0). */
const ivyLeaf = (x, y, turn, scale, color = '#5d7f2e') => at(x, y, turn, scale,
  path('M0 0C-6-3-17 1-20-7C-14-9-12-13-17-21C-9-19-5-22-6-31C-2-28 0-33 0-40C2-33 4-28 8-31C7-22 11-19 19-21C14-13 16-9 22-7C17 1 6-3 0 0Z', color, { stroke: '#3c5518', 'stroke-width': 1 }),
  stroke('M0-2V-32M0-12L-11-17M0-12L12-17M0-20L-5-27M0-20L6-27', '#c9d98f', 0.9));

/** Foglia semplice lunga 40, dalla base in (0,0) verso l'alto. */
const leaf = (x, y, turn, scale, color, vein = '#ffffff77') => at(x, y, turn, scale,
  path('M0 0C-15-9-14-28 0-40C14-28 15-9 0 0Z', color),
  stroke('M0-2V-34', vein, 1.1),
  stroke('M0-12L-7-19M0-12L7-19M0-21L-6-28M0-21L6-28', vein, 0.8));

const daisy = (x, y, r) => group(`translate(${x} ${y})`,
  many(13, (i) => ellipse(0, -r * 0.62, r * 0.2, r * 0.5, '#fbf3de', 0).replace('/>', ` transform="rotate(${i * 27.7})" stroke="#d9c79b" stroke-width="0.7"/>`)),
  circle(0, 0, r * 0.33, '#e8a925'), circle(-r * 0.08, -r * 0.08, r * 0.18, '#f6c63f'));

/** Francobollo: bordo dentellato, riquadro disegnato e scritta. */
const stamp = (frame, art, country, value) => {
  const holes = [];
  for (let i = 0; i <= 9; i++) holes.push([6 + i * 9.8, 3], [6 + i * 9.8, 117]);
  for (let i = 1; i <= 11; i++) holes.push([3, 3 + i * 9.5], [97, 3 + i * 9.5]);
  const mask = tag('mask', { id: 'm' }, rect(0, 0, 100, 120, '#fff') + holes.map(([x, y]) => circle(x, y, 3.4, '#000')).join(''));
  return svg(100, 120, mask, group('', rect(3, 3, 94, 114, '#fffdf6'), rect(7, 7, 86, 106, 'none', { stroke: '#d8c8a4', 'stroke-width': 0.8 }),
    rect(10, 10, 80, 100, frame), tag('svg', { x: 12, y: 12, width: 76, height: 80, viewBox: '0 0 76 80' }, art),
    rect(12, 93, 76, 15, '#fffdf6'), text(40, 104.5, 11, frame, country, { 'letter-spacing': 0.6 }), text(80, 104, 8, frame, value),
  ).replace('<g transform="">', '<g mask="url(#m)">'));
};

/** Bandierina su un bastoncino, con la stoffa che sventola. */
const flag = (cloth) => svg(110, 120,
  tag('clipPath', { id: 'c' }, path('M18 14C38 4 56 24 78 14C88 10 96 11 102 13V66C96 64 88 63 78 67C56 77 38 57 18 67Z', '#000')),
  group('', cloth).replace('<g transform="">', '<g clip-path="url(#c)">'),
  path('M18 14C38 4 56 24 78 14C88 10 96 11 102 13V66C96 64 88 63 78 67C56 77 38 57 18 67Z', 'none', { stroke: '#00000040', 'stroke-width': 1.4 }),
  path('M18 14C38 4 56 24 78 14C88 10 96 11 102 13V66C96 64 88 63 78 67C56 77 38 57 18 67Z', 'url(#s)'),
  tag('linearGradient', { id: 's' }, tag('stop', { offset: 0, 'stop-color': '#000', 'stop-opacity': 0.18 }) + tag('stop', { offset: 0.35, 'stop-color': '#fff', 'stop-opacity': 0.22 }) + tag('stop', { offset: 0.7, 'stop-color': '#000', 'stop-opacity': 0.14 }) + tag('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0.12 })),
  rect(13, 8, 6, 108, '#9a6b3a', { rx: 3 }), circle(16, 8, 6, '#e0b04a'));

const columns = (...colors) => colors.map((c, i) => rect(18 + (i * 84) / colors.length, 0, 84 / colors.length + 0.5, 90, c)).join('');
const rows = (...colors) => colors.map((c, i) => rect(18, 10 + (i * 60) / colors.length, 90, 60 / colors.length + (i === colors.length - 1 ? 20 : 0.5), c)).join('')
  + rect(18, 0, 90, 10.5, colors[0]);
const star5 = (cx, cy, r, fill) => path(`M${Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.42 : r;
  return `${(cx + Math.cos(a) * d).toFixed(1)} ${(cy + Math.sin(a) * d).toFixed(1)}`;
}).join('L')}Z`, fill);

const eye = (x, y, r = 3.4) => circle(x, y, r, '#2a1a10') + circle(x + r * 0.35, y - r * 0.35, r * 0.34, '#fff');
const blush = (x, y) => ellipse(x, y, 5, 3, '#ef8a8a88');

/* ---------------- I disegni ---------------- */

const drawings = {
  /* Foglie ed edera */
  'edera-tralcio': () => svg(80, 260,
    stroke('M46 256C20 220 62 196 40 166C18 136 62 112 42 82C28 60 40 34 56 6', '#6b5a26', 2.6),
    stroke('M40 166C54 160 62 150 66 140M42 82C30 78 22 70 18 60M44 218C58 214 66 206 70 196', '#6b5a26', 1.4),
    ivyLeaf(34, 238, -62, 0.8), ivyLeaf(36, 206, -48, 0.95, '#6d8f37'), ivyLeaf(70, 196, 36, 0.62), ivyLeaf(48, 186, 66, 0.9),
    ivyLeaf(32, 152, -70, 0.9, '#4f6f27'), ivyLeaf(66, 140, 30, 0.72, '#6d8f37'), ivyLeaf(40, 126, 56, 0.86), ivyLeaf(36, 106, -44, 0.8, '#7a9a40'),
    ivyLeaf(18, 60, -34, 0.66), ivyLeaf(46, 90, 70, 0.82, '#4f6f27'), ivyLeaf(34, 62, -64, 0.7, '#6d8f37'), ivyLeaf(42, 38, 52, 0.66), ivyLeaf(56, 8, 24, 0.5, '#8aab4c'), ivyLeaf(48, 22, -52, 0.46, '#8aab4c')),
  'edera-angolo': () => svg(190, 170,
    stroke('M4 24C44 8 70 44 108 30C142 18 166 40 168 72C170 100 156 118 164 162', '#6b5a26', 2.8),
    stroke('M70 34C72 50 66 60 56 68M168 90C150 92 140 102 136 114', '#6b5a26', 1.5),
    ivyLeaf(18, 21, -22, 0.7, '#6d8f37'), ivyLeaf(36, 22, 168, 0.78), ivyLeaf(56, 29, -8, 0.8, '#4f6f27'), ivyLeaf(56, 68, 205, 0.7, '#7a9a40'),
    ivyLeaf(84, 37, 155, 0.9, '#5d7f2e'), ivyLeaf(108, 30, 10, 0.86, '#6d8f37'), ivyLeaf(134, 25, 158, 0.92, '#4f6f27'), ivyLeaf(150, 34, 42, 0.95),
    ivyLeaf(166, 62, 112, 0.9, '#7a9a40'), ivyLeaf(168, 80, 248, 0.96), ivyLeaf(136, 114, 228, 0.66, '#6d8f37'), ivyLeaf(165, 106, 124, 0.76, '#4f6f27'),
    ivyLeaf(159, 128, 244, 0.7), ivyLeaf(163, 148, 132, 0.52, '#8aab4c'), ivyLeaf(164, 164, 200, 0.4, '#8aab4c')),
  foglia: () => svg(90, 110, stroke('M45 106C46 96 45 90 45 84', '#6b5a26', 3), leaf(45, 88, 0, 2, '#5e8a3a', '#d6e6a8')),
  'foglia-autunno': () => svg(110, 120,
    stroke('M55 114V78', '#7a3d12', 3.4),
    path('M55 92L40 98L42 84L18 82L28 70L8 56L26 54L22 38L40 46L42 24L50 32L55 6L60 32L68 24L70 46L88 38L84 54L102 56L82 70L92 82L68 84L70 98Z', '#d2691e', { stroke: '#8f3b14', 'stroke-width': 1.6 }),
    stroke('M55 90V22M55 74L26 58M55 74L84 58M55 58L38 40M55 58L72 40', '#ffd08a', 1.4)),
  eucalipto: () => svg(100, 210,
    stroke('M52 206C48 150 66 96 46 8', '#7d7350', 2.4),
    many(9, (i) => {
      const y = 188 - i * 21, size = 15 - i * 0.9, x = 53 + Math.sin(i * 0.9) * 5;
      return ellipse(x - size, y, size, size * 0.8, i % 2 ? '#8fae9a' : '#9dbba6', -22) + ellipse(x + size, y - 9, size, size * 0.8, i % 2 ? '#a9c4af' : '#86a791', 24);
    }),
    ellipse(46, 8, 6, 9, '#a9c4af', -8)),
  felce: () => svg(120, 210,
    stroke('M56 206C60 140 54 76 76 8', '#40682c', 2.4),
    many(12, (i) => {
      const t = i / 12, y = 190 - i * 15.5, x = 57 + Math.sin(t * 2) * 3 + t * t * 18, size = 1.25 - t * 0.85;
      return leaf(x, y, -66 + i * 2, size, i % 2 ? '#4f8a34' : '#5f9b3d', '#c4e29a') + leaf(x, y - 6, 70 - i, size, i % 2 ? '#5f9b3d' : '#477d2f', '#c4e29a');
    }),
    leaf(76, 12, 18, 0.3, '#5f9b3d')),
  monstera: () => svg(150, 160,
    stroke('M74 156C76 138 74 122 74 112', '#2f5f2c', 4),
    path('M74 116C40 134 6 108 10 70L44 72L12 58C16 42 26 28 40 20L56 52L48 14C58 8 68 6 76 7C86 6 96 9 104 14L94 52L112 21C126 30 136 44 139 60L104 74L140 73C142 110 108 134 74 116Z', '#2f7a3d'),
    stroke('M74 112V16M74 96L34 98M74 96L116 98M74 70L36 50M74 70L114 50M74 48L52 24M74 48L98 24', '#8fcf86', 1.6),
    ellipse(60, 84, 6, 3, '#f3ead2', 28), ellipse(90, 80, 7, 3, '#f3ead2', -30)),

  /* Francobolli */
  'francobollo-roma': () => stamp('#9c4a32',
    rect(0, 0, 76, 80, '#f2c58f') + circle(58, 18, 10, '#fbe7b0') + rect(0, 66, 76, 14, '#7d6a45')
    + path('M8 66V32Q38 20 68 36V66Z', '#d9a66c', { stroke: '#7a4a28', 'stroke-width': 1.2 })
    + many(3, (row) => many(7, (i) => path(`M${12 + i * 8} ${44 + row * 10}v-4q2.6-4 5.2 0v4Z`, '#7a4a28')))
    + path('M8 32L14 20L20 30L24 24L30 28V32Z', '#d9a66c'),
    'ITALIA', '€1'),
  'francobollo-mare': () => stamp('#2a5d86',
    rect(0, 0, 76, 80, '#aee0ee') + circle(18, 18, 9, '#ffd45c') + rect(0, 52, 76, 28, '#2f86a8')
    + many(3, (i) => stroke(`M0 ${58 + i * 8}q9-5 19 0t19 0t19 0t19 0`, '#cdeef5', 1.4))
    + path('M42 12L42 48L18 48Z', '#fff') + path('M45 20L45 48L62 48Z', '#e8604c') + stroke('M43 10V52', '#6b4a2a', 1.8) + path('M14 50H66L56 60H26Z', '#7a4a28'),
    'POSTE', '80c'),
  'francobollo-montagna': () => stamp('#3f6b4a',
    rect(0, 0, 76, 80, '#cfe8f5') + circle(60, 16, 8, '#ffe28a') + path('M-4 66L26 18L48 52L58 38L80 66Z', '#6f8798')
    + path('M26 18L35 33L29 31L24 37L19 29Z', '#fff') + path('M58 38L65 48L59 46L53 47Z', '#fff') + rect(0, 62, 76, 18, '#5d8f4a')
    + many(6, (i) => path(`M${6 + i * 13} 74l6-18 6 18Z`, '#2f5f3a')),
    'ALPI', '€2'),
  'francobollo-parigi': () => stamp('#6b3f6b',
    rect(0, 0, 76, 80, '#f7d3dc') + circle(16, 20, 8, '#fff2c4') + rect(0, 70, 76, 10, '#8fae7a')
    + stroke('M38 6V16M38 16C36 40 30 56 18 72M38 16C40 40 46 56 58 72', '#4a2f4a', 2.6)
    + stroke('M33 36H43M29 52H47M24 66Q38 50 52 66M34 36L44 52M42 36L32 52M30 52L50 66M46 52L26 66', '#4a2f4a', 1.4),
    'PARIS', '1,20'),
  'francobollo-aerea': () => stamp('#a3122c',
    rect(0, 0, 76, 80, '#fdf1e0') + many(10, (i) => path(`M${-16 + i * 11} 0h5l-8 8h-5Z`, i % 2 ? '#a3122c' : '#2a5d86') + path(`M${-8 + i * 11} 72h5l-8 8h-5Z`, i % 2 ? '#2a5d86' : '#a3122c'))
    + stroke('M10 60Q24 66 30 52T52 44', '#a3122c', 1.4, { 'stroke-dasharray': '3 4' })
    + path('M66 18L24 34L40 40L44 58L52 46L62 52Z', '#fff', { stroke: '#2a5d86', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }) + stroke('M40 40L66 18L44 58', '#2a5d86', 1.4)
    + path('M18 22c-5-5-1-12 4-7 5-5 9 2 4 7l-4 4Z', '#d6455f'),
    'AEREA', '★'),

  /* Bandierine */
  'bandiera-italia': () => flag(columns('#12894a', '#f7f5ee', '#cf2b36')),
  'bandiera-francia': () => flag(columns('#20438f', '#f7f5ee', '#d9303a')),
  'bandiera-spagna': () => flag(rect(18, 0, 90, 90, '#c8202f') + rect(18, 26, 90, 28, '#f6c02c') + rect(36, 33, 10, 14, '#c8202f', { rx: 2 })),
  'bandiera-grecia': () => flag(many(9, (i) => rect(18, 10 + i * 6.4, 90, 6.5, i % 2 ? '#fff' : '#1763ad')) + rect(18, 0, 90, 10.5, '#1763ad') + rect(18, 67, 90, 20, '#1763ad') + rect(18, 0, 34, 42, '#1763ad') + rect(32, 0, 6.4, 42, '#fff') + rect(18, 23, 34, 6.4, '#fff')),
  'bandiera-portogallo': () => flag(rect(18, 0, 90, 90, '#d9202b') + rect(18, 0, 33, 90, '#14733f') + circle(51, 40, 13, '#f6c02c') + path('M44 33H58V43Q58 50 51 52Q44 50 44 43Z', '#d9202b') + rect(47, 37, 8, 9, '#fff')),
  'bandiera-uk': () => flag(rect(18, 0, 90, 90, '#1b3a7a') + stroke('M18 6L102 74M102 6L18 74', '#fff', 15) + stroke('M18 6L102 74M102 6L18 74', '#c8202f', 6) + rect(50, 0, 20, 90, '#fff') + rect(18, 30, 90, 20, '#fff') + rect(54, 0, 12, 90, '#c8202f') + rect(18, 34, 90, 12, '#c8202f')),
  'bandiera-germania': () => flag(rows('#151515', '#cf2b36', '#f6c02c')),
  'bandiera-giappone': () => flag(rect(18, 0, 90, 90, '#fbfaf6') + circle(59, 40, 16, '#c8202f')),
  'bandiera-usa': () => flag(many(14, (i) => rect(18, i * 5.8, 90, 5.9, i % 2 ? '#fff' : '#c22d3c')) + rect(18, 0, 40, 43, '#23386f') + many(4, (r) => many(5, (c) => star5(24 + c * 7.4, 17 + r * 7, 2.4, '#fff')))),
  festone: () => svg(240, 80,
    stroke('M4 10Q120 52 236 10', '#7a5a3a', 2),
    many(9, (i) => {
      const t = (i + 0.5) / 9, x = 4 + t * 232, y = 10 + 84 * t * (1 - t);
      const color = ['#e5536a', '#f2b33d', '#4aa3c7', '#6fae5a', '#9a6fc0'][i % 5];
      return at(x, y - 1, (0.5 - t) * 34, 1, path('M-11 0H11L0 30Z', color), circle(0, 10, 3, '#fff8'));
    })),

  /* Animaletti */
  gatto: () => svg(110, 110,
    stroke('M82 92C108 92 108 62 94 60', '#e8973a', 10),
    ellipse(56, 82, 30, 24, '#f0a54a'), ellipse(56, 90, 15, 15, '#fbdcae'),
    path('M24 40L26 8L48 24Z', '#f0a54a'), path('M88 40L86 8L64 24Z', '#f0a54a'), path('M29 30L30 17L40 25Z', '#f7b9a8'), path('M83 30L82 17L72 25Z', '#f7b9a8'),
    ellipse(56, 46, 34, 29, '#f7b25c'), stroke('M48 20V30M56 18V29M64 20V30', '#c9731f', 3), ellipse(56, 57, 18, 13, '#fdeacc'),
    eye(43, 43, 4.4), eye(69, 43, 4.4), path('M52 51H60L56 56Z', '#d9606f'), stroke('M56 56Q52 63 47 59M56 56Q60 63 65 59', '#7a4a28', 1.6),
    stroke('M34 54L12 50M34 59L13 61M78 54L100 50M78 59L99 61', '#a9743f', 1.2), blush(36, 53), blush(76, 53), ellipse(42, 101, 9, 6, '#fdeacc'), ellipse(70, 101, 9, 6, '#fdeacc')),
  cane: () => svg(110, 110,
    ellipse(55, 84, 29, 23, '#c98d52'), ellipse(55, 92, 14, 14, '#f4ddbb'),
    ellipse(55, 46, 31, 29, '#d9a066'),
    path('M30 24C8 22 6 52 14 68C24 76 32 60 36 36Z', '#8a5a30'), path('M80 24C102 22 104 52 96 68C86 76 78 60 74 36Z', '#8a5a30'),
    ellipse(55, 58, 19, 15, '#f7e6cb'), eye(44, 42, 4.4), eye(66, 42, 4.4), ellipse(55, 51, 7, 5, '#2a1a10'),
    stroke('M55 56V62M55 62Q50 68 45 64M55 62Q60 68 65 64', '#5a3718', 1.8), path('M51 66Q55 78 59 66Z', '#e86a7a'), blush(37, 54), blush(73, 54),
    ellipse(42, 102, 10, 6, '#f4ddbb'), ellipse(68, 102, 10, 6, '#f4ddbb')),
  uccellino: () => svg(120, 100,
    stroke('M6 90Q60 80 116 88', '#7a5230', 5), leaf(96, 86, 50, 0.6, '#6f9a45'), leaf(20, 88, -60, 0.5, '#82ad52'),
    path('M30 52L4 38L8 56L2 66L32 64Z', '#2f6f99'),
    ellipse(58, 56, 33, 28, '#4f9fc7'), circle(78, 38, 21, '#4f9fc7'), ellipse(66, 66, 22, 17, '#f6d9a8'),
    path('M36 52C48 40 70 48 72 62C58 74 40 68 36 52Z', '#2f7aa8'), stroke('M44 56Q56 66 68 62', '#8fcbe6', 1.6),
    path('M97 36L116 42L97 49Z', '#f2a52b'), eye(84, 34, 4), blush(82, 46), stroke('M52 82V88M68 82V86', '#c07a1f', 3)),
  farfalla: () => svg(120, 100,
    many(2, (side) => group(side ? 'translate(120 0) scale(-1 1)' : '',
      path('M58 46C46 12 16-2 6 14C-2 30 20 56 58 52Z', '#f28a2e', { stroke: '#4a2410', 'stroke-width': 3 }),
      path('M58 52C32 50 12 68 22 84C34 100 54 82 59 58Z', '#f7b33d', { stroke: '#4a2410', 'stroke-width': 3 }),
      stroke('M56 46L20 18M54 49L16 36M56 56L28 78', '#4a2410', 1.6),
      circle(18, 20, 3.4, '#fff4dc'), circle(12, 31, 2.4, '#fff4dc'), circle(31, 82, 3, '#fff4dc'), circle(28, 28, 6, '#ffd58a'))),
    ellipse(60, 56, 4.5, 27, '#3a1c0c'), circle(60, 27, 6.5, '#3a1c0c'), stroke('M57 23Q50 8 42 8M63 23Q70 8 78 8', '#3a1c0c', 1.8), circle(42, 8, 2.6, '#3a1c0c'), circle(78, 8, 2.6, '#3a1c0c')),
  coccinella: () => svg(90, 100,
    stroke('M22 44L6 36M20 62L4 62M24 78L10 90M68 44L84 36M70 62L86 62M66 78L80 90M36 14Q32 4 24 4M54 14Q58 4 66 4', '#1d1410', 3),
    circle(45, 28, 18, '#1d1410'), circle(38, 23, 4, '#fff'), circle(52, 23, 4, '#fff'), circle(39, 24, 2, '#1d1410'), circle(51, 24, 2, '#1d1410'),
    ellipse(45, 62, 30, 32, '#d92b2b'), stroke('M45 31V94', '#1d1410', 2.4),
    circle(29, 50, 6.5, '#1d1410'), circle(61, 50, 6.5, '#1d1410'), circle(28, 72, 5.5, '#1d1410'), circle(62, 72, 5.5, '#1d1410'), circle(38, 87, 3.6, '#1d1410'), circle(52, 87, 3.6, '#1d1410'),
    ellipse(31, 40, 7, 3.5, '#ffffff66', -35)),
  ape: () => svg(120, 100,
    stroke('M4 84Q22 70 30 82T52 74', '#7a5a30', 1.6, { 'stroke-dasharray': '3 5' }),
    ellipse(60, 30, 16, 24, '#e4f3fbcc', -24), ellipse(82, 28, 14, 22, '#eef9ffcc', 18),
    path('M34 62L22 66L35 71Z', '#2a1a10'),
    ellipse(68, 64, 34, 25, '#f7c22d'),
    path('M55 41Q46 64 55 87L66 89Q56 64 66 39Z', '#2a1a10'), path('M77 40Q70 64 77 88L87 84Q80 64 87 45Z', '#2a1a10'),
    circle(98, 58, 17, '#f7d04a'), eye(103, 54, 3.6), blush(101, 65), stroke('M94 43Q92 28 100 24M104 44Q108 32 116 32', '#2a1a10', 2), stroke('M100 67Q106 71 111 66', '#2a1a10', 1.6)),
  volpe: () => svg(110, 110,
    path('M72 92C112 100 116 56 92 52C100 70 90 80 72 78Z', '#e0702a'), path('M92 52C100 58 104 66 102 74C94 72 93 62 92 52Z', '#fff5e6'),
    ellipse(52, 84, 25, 22, '#e87d33'), ellipse(52, 90, 12, 15, '#fff5e6'),
    path('M20 44L16 6L44 26Z', '#e87d33'), path('M84 44L88 6L60 26Z', '#e87d33'), path('M23 30L21 15L34 25Z', '#4a2410'), path('M81 30L83 15L70 25Z', '#4a2410'),
    path('M14 44C22 20 82 20 90 44C84 62 66 74 52 76C38 74 20 62 14 44Z', '#f08a3c'),
    path('M16 47C32 48 44 54 52 66C60 54 72 48 88 47C82 62 66 74 52 76C38 74 22 62 16 47Z', '#fff5e6'),
    eye(38, 43, 4.2), eye(66, 43, 4.2), ellipse(52, 66, 6, 4.4, '#2a1a10'), blush(30, 54), blush(74, 54), ellipse(40, 103, 9, 5, '#4a2410'), ellipse(64, 103, 9, 5, '#4a2410')),
  coniglio: () => svg(100, 126,
    ellipse(32, 30, 11, 29, '#e9ddd0', -9), ellipse(68, 30, 11, 29, '#e9ddd0', 9), ellipse(32, 32, 5, 21, '#f4b8c0', -9), ellipse(68, 32, 5, 21, '#f4b8c0', 9),
    ellipse(50, 98, 29, 23, '#e9ddd0'), ellipse(50, 104, 15, 15, '#fffaf4'), circle(80, 104, 9, '#fffaf4'),
    ellipse(50, 66, 31, 27, '#f3e9de'), eye(39, 62, 4.2), eye(61, 62, 4.2), path('M46 70H54L50 75Z', '#dd6f82'),
    stroke('M50 75Q46 81 41 78M50 75Q54 81 59 78M32 72L14 69M32 77L15 80M68 72L86 69M68 77L85 80', '#a08a78', 1.3),
    rect(46, 79, 8, 7, '#fff', { rx: 1.5, stroke: '#c9b8a8' }), blush(32, 73), blush(68, 73), ellipse(36, 118, 12, 6, '#fffaf4'), ellipse(64, 118, 12, 6, '#fffaf4')),
  tartaruga: () => svg(130, 90,
    ellipse(34, 74, 11, 9, '#8cc152'), ellipse(80, 74, 11, 9, '#8cc152'), path('M18 62L4 66L20 70Z', '#8cc152'),
    circle(104, 52, 19, '#9ed062'), eye(110, 47, 4), blush(106, 59), stroke('M108 63Q114 66 118 60', '#3d5c1c', 1.6),
    path('M16 70C14 30 38 12 56 12C76 12 98 30 96 70Z', '#5e8a2e', { stroke: '#37531a', 'stroke-width': 2.4 }),
    stroke('M56 12V28M56 28L40 38V54L56 64L72 54V38L56 28M40 38L22 40M40 54L26 68M72 38L90 40M72 54L86 68M56 64V70', '#c9dc7a', 2.4),
    rect(14, 66, 84, 9, '#d9c96a', { rx: 4.5 })),
  pesce: () => svg(120, 90,
    path('M28 45L4 20Q14 45 4 70Z', '#f2762e'), path('M50 20Q66 2 86 22Z', '#f2762e'), path('M56 70Q66 86 82 68Z', '#f2762e'),
    ellipse(66, 45, 44, 29, '#f9932f'),
    path('M52 19Q40 45 52 71L66 74Q52 45 66 16Z', '#fff6ea'), path('M84 20Q76 45 84 70L93 65Q86 45 93 25Z', '#fff6ea'),
    circle(96, 38, 7, '#fff'), circle(98, 38, 3.8, '#2a1a10'), stroke('M104 55Q108 58 110 52', '#7a3a10', 1.8),
    circle(112, 20, 4, 'none', { stroke: '#6fbfe0', 'stroke-width': 1.6 }), circle(103, 8, 2.6, 'none', { stroke: '#6fbfe0', 'stroke-width': 1.4 })),

  /* Feste */
  'festa-albero': () => svg(110, 140,
    rect(47, 112, 16, 20, '#7a4a28'), rect(36, 128, 38, 10, '#b3272f', { rx: 2 }),
    path('M55 18L82 54H70L90 84H76L100 118H10L34 84H20L40 54H28Z', '#25734a', { stroke: '#155032', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    stroke('M38 56Q58 70 76 58M30 86Q56 104 84 86M20 112Q56 128 92 112', '#f2c94c', 2.4),
    circle(48, 44, 4.6, '#e5404a'), circle(66, 66, 4.6, '#4aa3e0'), circle(42, 76, 4.6, '#f6a623'), circle(70, 96, 4.6, '#e5404a'), circle(38, 104, 4.6, '#b06fd0'), circle(56, 90, 4, '#fff'),
    star5(55, 16, 15, '#ffd23f')),
  'festa-zucca': () => svg(120, 110,
    stroke('M60 26Q58 8 74 6', '#4f7a2a', 7), leaf(58, 24, -64, 0.7, '#6f9a35'),
    ellipse(34, 66, 28, 36, '#e86f1c'), ellipse(86, 66, 28, 36, '#e86f1c'), ellipse(60, 66, 31, 40, '#f5852a'),
    stroke('M60 28Q44 66 60 104M60 28Q76 66 60 104', '#c4560f', 2),
    path('M34 52L48 52L41 66Z', '#3a1a05'), path('M72 52L86 52L79 66Z', '#3a1a05'), path('M55 66L65 66L60 74Z', '#3a1a05'),
    path('M30 78Q60 102 90 78L80 80L75 88L68 82L60 92L52 82L45 88L40 80Z', '#3a1a05')),
  'festa-uovo': () => svg(100, 124,
    tag('clipPath', { id: 'u' }, path('M50 8C76 8 90 52 90 76C90 102 72 116 50 116C28 116 10 102 10 76C10 52 24 8 50 8Z', '#000')),
    group('', rect(0, 0, 100, 124, '#8fcfe8'), stroke('M0 40L12 30L24 40L36 30L48 40L60 30L72 40L84 30L96 40', '#fff', 6),
      rect(0, 54, 100, 18, '#f7a8c4'), many(6, (i) => circle(12 + i * 15.5, 63, 4.6, '#fff3a0')),
      stroke('M0 88q12-10 25 0t25 0t25 0t25 0', '#b8e6a3', 8), many(5, (i) => circle(18 + i * 16, 104, 3.4, '#fff'))).replace('<g transform="">', '<g clip-path="url(#u)">'),
    path('M50 8C76 8 90 52 90 76C90 102 72 116 50 116C28 116 10 102 10 76C10 52 24 8 50 8Z', 'none', { stroke: '#5a8aa8', 'stroke-width': 2 }),
    ellipse(33, 40, 7, 17, '#ffffff66', 22)),
  'festa-palloncini': () => svg(120, 150,
    stroke('M34 64Q50 100 60 142M62 56Q66 100 60 142M90 70Q72 104 60 142', '#8a8a99', 1.4),
    many(3, (i) => {
      const [x, y, color] = [[32, 38, '#e5486a'], [90, 44, '#3f9fd0'], [62, 30, '#f6b52a']][i];
      return ellipse(x, y, 22, 27, color, (x - 60) * 0.3) + path(`M${x - 4} ${y + 26}h8l-4 7Z`, color) + ellipse(x - 8, y - 11, 5, 9, '#ffffff77', 28);
    }),
    path('M60 136L44 128V146L60 138L76 146V128Z', '#d6455f'), circle(60, 137, 4.5, '#a82c44')),
  'festa-regalo': () => svg(110, 110,
    rect(18, 46, 74, 58, '#d9344a', { rx: 4 }), rect(12, 34, 86, 18, '#e8485c', { rx: 4 }),
    rect(48, 34, 14, 70, '#f6cf4a'), rect(18, 70, 74, 11, '#f6cf4a'),
    path('M55 34C30 34 18 10 34 8C48 6 55 22 55 34ZM55 34C80 34 92 10 76 8C62 6 55 22 55 34Z', '#f6cf4a', { stroke: '#c99a1c', 'stroke-width': 2 }),
    circle(55, 32, 7, '#f2b824'), stroke('M55 34L44 52M55 34L68 52', '#f2b824', 6),
    many(5, (i) => circle([28, 80, 32, 78, 40][i], [60, 62, 94, 92, 58][i], 2.6, '#ffffffaa'))),

  /* Natura */
  'natura-margherite': () => svg(120, 160,
    stroke('M58 154C56 112 44 78 38 50M60 154C64 108 76 80 86 52M58 130C66 106 62 84 62 26', '#6f7d38', 2.4),
    leaf(56, 120, -52, 0.9, '#8a9a48'), leaf(64, 108, 54, 0.8, '#7a8a3c'), leaf(55, 140, -70, 0.7, '#7a8a3c'),
    daisy(36, 48, 25), daisy(88, 52, 21), daisy(62, 26, 24)),
  'natura-lavanda': () => svg(90, 180,
    stroke('M42 176C40 130 30 90 20 34M46 176C48 124 52 84 46 12M50 176C56 130 68 96 72 40', '#6f8240', 2.2),
    leaf(44, 160, -34, 1, '#8a9a58'), leaf(50, 150, 30, 0.9, '#7c8c4c'),
    many(3, (k) => {
      const [x0, y0, x1, y1] = [[30, 80, 20, 30], [48, 62, 46, 10], [64, 86, 73, 36]][k];
      return many(9, (i) => {
        const t = i / 8, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, size = 5.4 - t * 2.6;
        return ellipse(x - size * 0.8, y, size * 0.75, size, i % 2 ? '#7a5cae' : '#9a7cc8', -28) + ellipse(x + size * 0.8, y - 3, size * 0.75, size, i % 2 ? '#8b6cbc' : '#664a99', 28);
      });
    }),
    path('M34 140C46 132 54 132 62 142C52 146 44 146 34 140Z', '#cfa55e'), stroke('M48 142L40 160M50 142L60 158', '#cfa55e', 2.4)),
  'natura-girasole': () => svg(120, 160,
    stroke('M60 156C58 124 66 104 60 74', '#587a22', 5), leaf(58, 128, -62, 1.2, '#5e8f2c', '#c6e08a'), leaf(64, 108, 58, 1.1, '#6d9e34', '#c6e08a'),
    many(18, (i) => at(60, 56, i * 20, 1, path('M-7-18Q-9-38 0-50Q9-38 7-18Z', i % 2 ? '#f6b51e' : '#ffcf33', { stroke: '#c98a0a', 'stroke-width': 0.8 }))),
    circle(60, 56, 23, '#6b3d12'), many(40, (i) => circle(60 + Math.cos(i * 2.4) * Math.sqrt(i) * 3.2, 56 + Math.sin(i * 2.4) * Math.sqrt(i) * 3.2, 1.7, i % 2 ? '#a96a24' : '#3d2007'))),
  'natura-fungo': () => svg(120, 110,
    path('M40 54C38 76 32 92 36 102H66C70 90 62 76 62 54Z', '#f3e6cf', { stroke: '#c9b089', 'stroke-width': 1.6 }),
    path('M8 56C8 20 32 6 52 6C74 6 96 22 96 56C70 66 32 66 8 56Z', '#c8352b', { stroke: '#8f1f18', 'stroke-width': 2 }),
    circle(32, 28, 7, '#fff3df'), circle(60, 20, 5.4, '#fff3df'), circle(74, 40, 7.6, '#fff3df'), circle(48, 46, 4.6, '#fff3df'), circle(22, 48, 4, '#fff3df'),
    path('M82 80C82 70 80 94 80 102H98C96 94 96 78 94 80Z', '#f3e6cf'), path('M68 82C68 62 80 56 90 56C102 56 112 66 110 82C96 88 82 88 68 82Z', '#d9482f'), circle(84, 68, 3.4, '#fff3df'), circle(98, 74, 3, '#fff3df'),
    stroke('M14 104Q20 90 24 104M26 104Q30 94 34 104M96 104Q102 92 108 104', '#6f9a35', 3)),
  'natura-conchiglia': () => svg(130, 105,
    path('M65 92C40 78 10 66 8 44C14 36 20 38 22 36C22 24 32 22 36 24C40 12 50 12 54 16C60 6 70 6 76 16C80 12 90 12 94 24C98 22 108 24 108 36C110 38 116 36 122 44C120 66 90 78 65 92Z', '#f6c7a6', { stroke: '#c07f5c', 'stroke-width': 2 }),
    stroke('M65 90L20 42M65 90L34 27M65 90L50 19M65 90L65 14M65 90L80 19M65 90L96 27M65 90L110 42', '#d9966f', 2.2),
    path('M50 84H80L86 98H44Z', '#eab08b', { stroke: '#c07f5c', 'stroke-width': 1.6 }),
    at(106, 84, 14, 1, star5(0, 0, 18, '#ee8a45')), circle(106, 84, 3, '#ffd0a0'), circle(18, 92, 5, '#fff6e6', { stroke: '#c9ab86' }), circle(30, 98, 3.4, '#fff6e6', { stroke: '#c9ab86' })),
};

/** Il menu: [titolo, [[id, nome, larghezza iniziale in % della pagina]]] */
const catalog = [
  ['Foglie ed edera', [
    ['edera-tralcio', 'Tralcio d’edera', 15], ['edera-angolo', 'Edera ad angolo', 38], ['foglia', 'Foglia', 16],
    ['foglia-autunno', 'Foglia d’autunno', 20], ['eucalipto', 'Eucalipto', 17], ['felce', 'Felce', 20], ['monstera', 'Monstera', 26],
  ]],
  ['Francobolli', [
    ['francobollo-roma', 'Italia', 20], ['francobollo-mare', 'Mare', 20], ['francobollo-montagna', 'Montagna', 20],
    ['francobollo-parigi', 'Parigi', 20], ['francobollo-aerea', 'Posta aerea', 20],
  ]],
  ['Bandierine', [
    ['bandiera-italia', 'Italia', 18], ['bandiera-francia', 'Francia', 18], ['bandiera-spagna', 'Spagna', 18], ['bandiera-grecia', 'Grecia', 18],
    ['bandiera-portogallo', 'Portogallo', 18], ['bandiera-uk', 'Regno Unito', 18], ['bandiera-germania', 'Germania', 18],
    ['bandiera-giappone', 'Giappone', 18], ['bandiera-usa', 'Stati Uniti', 18], ['festone', 'Festone', 56],
  ]],
  ['Animaletti', [
    ['gatto', 'Gatto', 22], ['cane', 'Cane', 22], ['coniglio', 'Coniglio', 20], ['volpe', 'Volpe', 22], ['uccellino', 'Uccellino', 22],
    ['farfalla', 'Farfalla', 20], ['ape', 'Ape', 18], ['coccinella', 'Coccinella', 14], ['tartaruga', 'Tartaruga', 22], ['pesce', 'Pesciolino', 20],
  ]],
  ['Feste', [
    ['festa-albero', 'Natale', 24], ['festa-zucca', 'Halloween', 22], ['festa-uovo', 'Pasqua', 18],
    ['festa-palloncini', 'Compleanno', 22], ['festa-regalo', 'Regalo', 20],
  ]],
  ['Natura', [
    ['natura-margherite', 'Margherite', 21], ['natura-lavanda', 'Lavanda', 16], ['natura-girasole', 'Girasole', 22],
    ['natura-fungo', 'Funghetti', 22], ['natura-conchiglia', 'Conchiglia', 22],
  ]],
];

export const DECO_GROUPS = catalog.map(([title, items]) => [title, items.map(([id, label, width]) => ({ id, label, width }))]);
const byId = new Map(DECO_GROUPS.flatMap(([, items]) => items).map((item) => [item.id, item]));
export const decoInfo = (id) => byId.get(id);

const cache = new Map();
export function decoUrl(id) {
  if (!cache.has(id)) {
    const draw = drawings[id] ?? drawings.foglia;
    cache.set(id, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(draw())}`);
  }
  return cache.get(id);
}
