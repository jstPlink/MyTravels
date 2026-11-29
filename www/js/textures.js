// Sfondi "fantasia" disegnati al volo: nessuna immagine esterna, sempre disponibili offline.

const SIZE = 700;

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fill = (c, color) => { c.fillStyle = color; c.fillRect(0, 0, SIZE, SIZE); };

function speckle(c, r, count, colors, max = 2) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = colors[(r() * colors.length) | 0];
    c.fillRect(r() * SIZE, r() * SIZE, r() * max + 0.5, r() * max + 0.5);
  }
}

function blotches(c, r, count, rgb, alpha, radius) {
  for (let i = 0; i < count; i++) {
    const x = r() * SIZE, y = r() * SIZE, rad = radius * (0.35 + r());
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${rgb},${alpha * r()})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

function strokes(c, r, count, color, width, length, wander) {
  c.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    let x = r() * SIZE, y = r() * SIZE, a = r() * Math.PI * 2;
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

function edges(c, rgb, alpha) {
  const g = c.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.3, SIZE / 2, SIZE / 2, SIZE * 0.75);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgba(${rgb},${alpha})`);
  c.fillStyle = g;
  c.fillRect(0, 0, SIZE, SIZE);
}

const painters = {
  pergamena(c, r) {
    fill(c, '#ead9b0');
    blotches(c, r, 90, '150,105,45', 0.22, 110);
    blotches(c, r, 40, '255,248,220', 0.5, 120);
    speckle(c, r, 2600, ['#8a6a3a44', '#fff6dc66']);
    strokes(c, r, 90, '#8a6a3a22', 1, 6, 0.8);
    edges(c, '120,75,25', 0.55);
  },
  marmo(c, r) {
    fill(c, '#eeecea');
    blotches(c, r, 60, '130,130,140', 0.18, 140);
    strokes(c, r, 14, '#6f6f7a66', 2.6, 90, 0.55);
    strokes(c, r, 40, '#8a8a9433', 1.2, 45, 0.9);
  },
  marmoverde(c, r) {
    fill(c, '#2f5a4c');
    blotches(c, r, 70, '10,30,25', 0.5, 130);
    blotches(c, r, 40, '150,200,175', 0.25, 100);
    strokes(c, r, 18, '#e3f2e855', 2.2, 80, 0.7);
    strokes(c, r, 45, '#bfe0cd33', 1, 35, 1.1);
  },
  mattoni(c, r) {
    fill(c, '#cbbfae');
    speckle(c, r, 5000, ['#8d806e55', '#efe7da66'], 3);
    const h = SIZE / 12, w = SIZE / 5;
    for (let row = 0; row < 12; row++) {
      for (let col = -1; col < 6; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0);
        c.fillStyle = `hsl(${12 + r() * 12} ${42 + r() * 18}% ${40 + r() * 16}%)`;
        c.fillRect(x + 4, row * h + 4, w - 8, h - 8);
      }
    }
    speckle(c, r, 6000, ['#3d170c33', '#ffd9c033'], 3);
  },
  ardesia(c, r) {
    fill(c, '#49525a');
    blotches(c, r, 80, '15,20,25', 0.38, 130);
    blotches(c, r, 50, '150,165,175', 0.18, 90);
    strokes(c, r, 130, '#c3ced622', 1.4, 12, 0.35);
    speckle(c, r, 5000, ['#0d111444', '#dbe3e822']);
  },
  gesso(c, r) {
    fill(c, '#f1eee7');
    blotches(c, r, 130, '160,150,135', 0.16, 65);
    blotches(c, r, 90, '255,255,255', 0.8, 55);
    speckle(c, r, 9000, ['#9d948533', '#ffffffaa'], 2.500);
  },
  lavagna(c, r) {
    fill(c, '#27443a');
    blotches(c, r, 55, '225,235,225', 0.12, 150);
    strokes(c, r, 70, '#ffffff12', 7, 14, 0.25);
    speckle(c, r, 2600, ['#ffffff33'], 1.6);
  },
  legno(c, r) {
    const plank = SIZE / 5;
    for (let p = 0; p < 5; p++) {
      c.fillStyle = `hsl(${26 + r() * 7} 46% ${40 + r() * 12}%)`;
      c.fillRect(p * plank, 0, plank, SIZE);
      for (let i = 0; i < 34; i++) {
        const x = p * plank + r() * plank, bend = (r() - 0.5) * 22;
        c.strokeStyle = r() > 0.5 ? '#3a1f0b44' : '#ffd9a022';
        c.lineWidth = r() * 2.2;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + bend, SIZE * 0.33, x - bend, SIZE * 0.66, x + bend / 2, SIZE);
        c.stroke();
      }
      c.fillStyle = '#2513078c';
      c.fillRect(p * plank, 0, 3, SIZE);
    }
  },
  lino(c, r) {
    fill(c, '#ddd2bd');
    for (let i = 0; i < SIZE; i += 3) {
      c.fillStyle = r() > 0.5 ? `rgba(120,100,70,${r() * 0.25})` : `rgba(255,252,240,${r() * 0.55})`;
      c.fillRect(i, 0, 1.5, SIZE);
      c.fillStyle = r() > 0.5 ? `rgba(120,100,70,${r() * 0.25})` : `rgba(255,252,240,${r() * 0.55})`;
      c.fillRect(0, i, SIZE, 1.5);
    }
  },
  sughero(c, r) {
    fill(c, '#bd8c58');
    speckle(c, r, 7000, ['#6e4521aa', '#e3bd8baa', '#93622faa', '#4f3015aa'], 7);
  },
  kraft(c, r) {
    fill(c, '#b99669');
    blotches(c, r, 60, '110,80,45', 0.2, 110);
    speckle(c, r, 6000, ['#5d432555', '#e5c99c55']);
    strokes(c, r, 300, '#6b4f2d2e', 0.9, 2, 1.2);
  },
  quadretti(c, r) {
    fill(c, '#fbfaf4');
    c.strokeStyle = '#7fa8d055';
    c.lineWidth = 1.4;
    for (let i = 0; i <= SIZE; i += 28) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, SIZE); c.moveTo(0, i); c.lineTo(SIZE, i); c.stroke();
    }
    speckle(c, r, 900, ['#8884']);
  },
  pois(c) {
    fill(c, '#f7dfe0');
    c.fillStyle = '#fff';
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 12; col++) {
        c.beginPath();
        c.arc(col * 64 + (row % 2 ? 32 : 0), row * 64, 11, 0, Math.PI * 2);
        c.fill();
      }
    }
  },
  acquerello(c, r) {
    fill(c, '#fdfaf3');
    for (const rgb of ['120,180,230', '240,160,170', '250,205,120', '150,205,170']) blotches(c, r, 14, rgb, 0.7, 190);
    speckle(c, r, 3000, ['#ffffff88', '#8883']);
  },
  mare(c, r) {
    const g = c.createLinearGradient(0, 0, 0, SIZE);
    g.addColorStop(0, '#bfe6ee');
    g.addColorStop(1, '#2f86a8');
    c.fillStyle = g;
    c.fillRect(0, 0, SIZE, SIZE);
    c.strokeStyle = '#ffffff66';
    for (let y = 40; y < SIZE; y += 46) {
      c.lineWidth = 1.5 + r() * 2;
      c.beginPath();
      for (let x = 0; x <= SIZE; x += 10) c.lineTo(x, y + Math.sin(x / 34 + y) * 7);
      c.stroke();
    }
  },
  stelle(c, r) {
    fill(c, '#141c3c');
    blotches(c, r, 40, '90,80,170', 0.35, 170);
    speckle(c, r, 800, ['#ffffff', '#fff2b0aa', '#bcd0ff88'], 2.200);
    blotches(c, r, 35, '255,250,220', 0.8, 9);
  },
};

export const PATTERNS = [
  ['pergamena', 'Pergamena antica'], ['marmo', 'Marmorizzato'], ['marmoverde', 'Marmo verde'], ['mattoni', 'Mattoni'],
  ['ardesia', 'Ardesia'], ['gesso', 'Gesso'], ['lavagna', 'Lavagna'], ['legno', 'Legno'], ['lino', 'Lino'],
  ['sughero', 'Sughero'], ['kraft', 'Carta kraft'], ['quadretti', 'Quadretti'], ['pois', 'Pois'],
  ['acquerello', 'Acquerello'], ['mare', 'Mare'], ['stelle', 'Cielo stellato'],
];

const cache = new Map();

export function patternUrl(id) {
  if (!cache.has(id) && painters[id]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    let seed = 7;
    for (const ch of id) seed = seed * 31 + ch.charCodeAt(0);
    painters[id](canvas.getContext('2d'), random(seed));
    cache.set(id, canvas.toDataURL('image/jpeg', 0.86));
  }
  return cache.get(id);
}
