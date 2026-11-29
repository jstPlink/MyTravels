// Sfondi "fantasia" disegnati al volo: nessuna immagine esterna, sempre disponibili offline.

import { SIZE, random, fill, speckle, blotches, strokes, edges } from './textures-lib.js';
import { nature } from './textures-nature.js';
import { party } from './textures-party.js';
import { style } from './textures-style.js';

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

Object.assign(painters, nature, party, style);

/** Le fantasie nel menu, divise per argomento. */
export const PATTERN_GROUPS = [
  ['Muri e materiali', [
    ['pergamena', 'Pergamena antica'], ['marmo', 'Marmorizzato'], ['marmoverde', 'Marmo verde'], ['mattoni', 'Mattoni'],
    ['muroantico', 'Muro antico italiano'], ['ardesia', 'Ardesia'], ['gesso', 'Gesso'], ['lavagna', 'Lavagna'],
    ['legno', 'Legno'], ['lino', 'Lino'], ['sughero', 'Sughero'], ['kraft', 'Carta kraft'],
  ]],
  ['Cielo e meteo', [
    ['stelle', 'Cielo stellato'], ['lunastelle', 'Luna e stelle'], ['nuvole', 'Cielo con nuvole'], ['solesmagliante', 'Sole e prato'],
    ['pioggia', 'Pioggia'], ['nebbia', 'Nebbia e foschia'], ['temporale', 'Lampi e fulmini'], ['pianeti', 'Pianeti'],
  ]],
  ['Natura e paesaggi', [
    ['mare', 'Mare'], ['spiaggia', 'Palme e spiaggia'], ['bosco', 'Bosco'], ['prato', 'Prato'], ['giungla', 'Giungla'],
    ['nevicata', 'Vialetto con neve'], ['autunno', 'Autunno'], ['fiori', 'Fiori'], ['api', 'Api e alveari'],
    ['verdure', 'Carotine e verdure'], ['fruttarossa', 'Frutta rossa'],
  ]],
  ['Feste', [
    ['natale', 'Natale'], ['epifania', 'Epifania'], ['carnevale', 'Carnevale'], ['pasqua', 'Pasqua'], ['halloween', 'Halloween'],
    ['fuochi', 'Fuochi d’artificio'], ['palloncini', 'Palloncini'], ['discoteca', 'Discoteca'],
  ]],
  ['Animalier', [
    ['zebra', 'Zebra'], ['giraffa', 'Giraffa'], ['tigre', 'Tigre'], ['giaguaro', 'Giaguaro'], ['ghepardo', 'Ghepardo'],
  ]],
  ['Fantasie divertenti', [
    ['magia', 'Magia con unicorni'], ['angioletti', 'Angioletti'], ['cupcakes', 'Cupcakes'], ['lucchetti', 'Lucchetti e chiavi'],
    ['pois', 'Pois'], ['onde70', 'Onde anni 70'], ['spartito', 'Spartito musicale'], ['giornale', 'Pagina di giornale'],
  ]],
  ['Tessuti e decori', [
    ['quadretti', 'Quadretti'], ['tovagliarossa', 'Tovaglia rossa'], ['tovagliablu', 'Tovaglia blu'], ['pizzo', 'Pizzo bianco'],
    ['ricami', 'Ricami'], ['patchwork', 'Patchwork'], ['losanghe', 'Losanghe'], ['damascato', 'Damascato'],
    ['medievale', 'Tessuto medievale'], ['corone', 'Corone, scudi e troni'], ['maioliche', 'Maioliche'],
    ['mosaico', 'Mosaico'], ['piscina', 'Mosaico piscina'], ['acquerello', 'Acquerello'],
  ]],
];
export const PATTERNS = PATTERN_GROUPS.flatMap(([, list]) => list);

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

export const hasPainter = (id) => Boolean(painters[id]);
