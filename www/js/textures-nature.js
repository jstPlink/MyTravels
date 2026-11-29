// Fantasie: cielo, meteo, natura e paesaggi.
// Le foto occupano la parte sinistra e il centro: i soggetti principali stanno ai bordi.

import {
  SIZE, TAU, between, pick, fill, sky, speckle, blotches, glow, edges, at, scatter, emoji, circle, ellipse,
  shape, path, line, star, leaf, flower, cloud, pine, hill, grass, moon,
} from './textures-lib.js';

function bolt(c, r, x, y, length, width) {
  const points = [[x, y]];
  while (y < length) {
    x += between(r, -34, 34);
    y += between(r, 24, 52);
    points.push([x, y]);
    if (width > 3 && r() < 0.22) bolt(c, r, x, y, y + 110, width * 0.4);
  }
  line(c, points, '#8fa8ff55', width * 4);
  line(c, points, '#f4f7ff', width);
}

function clouds(c, r, count, colors, y0, y1, size) {
  for (let i = 0; i < count; i++) cloud(c, r() * SIZE, between(r, y0, y1), size * (0.55 + r() * 0.7), pick(r, colors));
}

function palm(c, r, x, base, height, lean) {
  const topX = x + lean, topY = base - height;
  c.beginPath();
  c.moveTo(x - 13, base);
  c.quadraticCurveTo(x + lean * 0.1, base - height * 0.6, topX - 5, topY);
  c.lineTo(topX + 7, topY);
  c.quadraticCurveTo(x + lean * 0.1 + 22, base - height * 0.6, x + 13, base);
  c.fillStyle = '#8b5a2b';
  c.fill();
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    line(c, [[x - 11 + lean * t * t, base - height * t], [x + 11 + lean * t * t, base - height * t - 3]], '#6b4220', 3);
  }
  for (const [dx, dy] of [[-120, 10], [-95, -55], [-25, -85], [60, -72], [112, -18], [88, 48], [-80, 62]]) {
    const ex = topX + dx * height / 320, ey = topY + dy * height / 320;
    const cx = topX + dx * height / 640, cy = topY + (dy - 80) * height / 420;
    c.beginPath();
    c.moveTo(topX, topY);
    c.quadraticCurveTo(cx, cy, ex, ey);
    c.quadraticCurveTo(cx, cy + 34, topX, topY + 8);
    c.fillStyle = pick(r, ['#2e8b3d', '#3aa24a', '#23702f']);
    c.fill();
  }
  for (const [dx, dy] of [[-10, 9], [9, 12], [1, 22]]) circle(c, topX + dx, topY + dy, 10, '#5b3716');
}

function bigLeaf(c, x, y, length, angle, color) {
  at(c, x, y, angle, length, () => {
    path(c, 'M0 0C.15-.35.7-.35 1 0C.7.35.15.35 0 0Z', color);
    path(c, 'M0 0Q.5-.03.97 0', '#ffffff55', 0.012);
    for (let i = 1; i < 8; i++) {
      path(c, `M${i / 9} -.005L${i / 9 + 0.12} ${-0.2 + Math.abs(i - 4) * 0.02}M${i / 9} .005L${i / 9 + 0.12} ${0.2 - Math.abs(i - 4) * 0.02}`, '#00000022', 0.01);
    }
  });
}

export const nature = {
  lunastelle(c, r) {
    sky(c, ['#101a46', '#2b3a78']);
    speckle(c, r, 500, ['#ffffff', '#cfd9ffaa'], 2);
    scatter(r, 100, 60, (x, y) => star(c, x, y, between(r, 5, 15), pick(r, ['#ffe27a', '#fff3b8', '#ffd24a']), 5, 0.45, r()));
    moon(c, 580, 112, 78, '#ffe58a', '#18235a');
    moon(c, 92, 628, 34, '#ffe58a', '#27366f');
  },
  nuvole(c, r) {
    sky(c, ['#4ea8e8', '#bfe4fb']);
    clouds(c, r, 10, ['#ffffff55'], 0, SIZE, 80);
    for (const [x, y, s] of [[110, 90, 100], [560, 80, 120], [400, 250, 70], [90, 380, 80], [600, 410, 90], [250, 560, 105], [570, 630, 125], [40, 660, 80]]) {
      cloud(c, x + 6, y + 8, s, '#b9dcf3');
      cloud(c, x, y, s, '#ffffff');
    }
  },
  bosco(c, r) {
    sky(c, ['#dcebd6', '#a9c9a0']);
    glow(c, 540, 60, 300, '255,250,210', 0.8);
    const layers = [['#86ab83', 300, 200], ['#5b8a61', 430, 230], ['#386845', 570, 260], ['#1f4a31', 730, 280]];
    for (const [color, base, height] of layers) {
      for (let x = -20; x < SIZE + 40; x += between(r, 38, 66)) pine(c, x, base + between(r, -30, 25), height * between(r, 0.65, 1.1), color);
      c.fillStyle = color;
      c.fillRect(0, base - 4, SIZE, SIZE);
    }
    grass(c, r, 660, 705, 260, ['#2c5c34', '#417a3f', '#5d9448'], 30);
  },
  prato(c, r) {
    sky(c, ['#cfeeff', '#eefbe0']);
    clouds(c, r, 4, ['#ffffff'], 20, 120, 60);
    hill(c, 190, 26, 120, 1, '#a8d66d');
    hill(c, 330, 30, 150, 3, '#8cc653');
    hill(c, 500, 20, 100, 5, '#73b440');
    grass(c, r, 210, 705, 1400, ['#5a9a30', '#84c04a', '#a3d466', '#4b8827'], 18);
    for (let i = 0; i < 150; i++) {
      const y = between(r, 240, 695);
      flower(c, r() * SIZE, y, 4 + (y / SIZE) * 9, 6, pick(r, ['#ffffff', '#ffffff', '#ffd9ec', '#fff27a', '#c9b6ff']), '#f4b400', r());
    }
    emoji(c, '🦋', 600, 160, 46, 0.3);
    emoji(c, '🦋', 80, 260, 32, -0.4);
  },
  giungla(c, r) {
    fill(c, '#123d2a');
    const greens = ['#1f6b3a', '#2f8a43', '#175a33', '#4da64d', '#6dbb4b', '#0f4d34'];
    for (let i = 0; i < 130; i++) bigLeaf(c, r() * SIZE, r() * SIZE, between(r, 80, 170), r() * TAU, pick(r, greens));
    for (let i = 0; i < 18; i++) {
      const edge = (i % 4);
      const along = r() * SIZE;
      const [x, y, a] = [[along, -10, Math.PI / 2], [SIZE + 10, along, Math.PI], [along, SIZE + 10, -Math.PI / 2], [-10, along, 0]][edge];
      bigLeaf(c, x, y, between(r, 150, 240), a + (r() - 0.5), pick(r, ['#58b947', '#2f9a4a', '#86cc4e']));
    }
    for (const x of [130, 470, 655]) path(c, `M${x} -10C${x - 60} 120 ${x + 70} 190 ${x - 10} 300`, '#7a9c3d', 6);
    emoji(c, '🦜', 640, 100, 66);
    emoji(c, '🐒', 630, 610, 70);
    emoji(c, '🌺', 70, 640, 52, -0.2);
    emoji(c, '🌺', 420, 40, 40, 0.4);
  },
  spiaggia(c, r) {
    sky(c, ['#6cc4f0', '#cdeffd']);
    glow(c, 130, 90, 150, '255,240,170', 0.9);
    circle(c, 130, 90, 44, '#ffe14d');
    clouds(c, r, 4, ['#ffffffdd'], 40, 190, 55);
    sky(c, ['#1d8fb8', '#5fd0cf'], 360, 520);
    for (let y = 380; y < 500; y += 24) {
      for (let i = 0; i < 9; i++) {
        const x = r() * SIZE;
        line(c, [[x, y], [x + 30, y - 3], [x + 60, y]], '#ffffff88', 2.5);
      }
    }
    hill(c, 500, 12, 70, 2, '#ffffffcc');
    hill(c, 514, 12, 70, 2, '#f1d9a1');
    c.save();
    c.beginPath();
    c.rect(0, 525, SIZE, 175);
    c.clip();
    speckle(c, r, 9000, ['#c9a86a88', '#fff0cc99'], 2.5);
    c.restore();
    palm(c, r, 600, 640, 450, 30);
    palm(c, r, 668, 690, 330, 10);
    palm(c, r, 50, 650, 190, -10);
    emoji(c, '🥥', 560, 640, 36);
    emoji(c, '🥥', 650, 668, 30, 0.5);
    emoji(c, '🐚', 300, 655, 34, -0.3);
    emoji(c, '⭐', 130, 674, 28, 0.2);
    emoji(c, '🦀', 440, 670, 32);
  },
  nevicata(c, r) {
    sky(c, ['#9fb7d4', '#e8eef7']);
    for (let x = 0; x < SIZE; x += 52) pine(c, x + between(r, -14, 14), between(r, 300, 340), between(r, 90, 150), '#6c8aa0', '#e9f1f8');
    hill(c, 320, 16, 130, 0, '#f7fafd');
    hill(c, 470, 22, 170, 2, '#e6eef7');
    shape(c, [[322, 330], [378, 330], [610, 705], [90, 705]], '#c3ccd9');
    shape(c, [[336, 330], [364, 330], [520, 705], [180, 705]], '#d7dee8');
    for (let i = 0; i < 70; i++) ellipse(c, between(r, 230, 470), between(r, 360, 695), between(r, 5, 12), 4, '#aab6c8aa');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const y = 390 + i * 100;
        pine(c, SIZE / 2 + side * (110 + i * 78), y, 130 + i * 46, ['#4f7567', '#436b5c', '#385e51', '#2d5044'][i], '#ffffff');
      }
    }
    for (let i = 0; i < 260; i++) circle(c, r() * SIZE, r() * SIZE, between(r, 1.2, 3.6), '#ffffffee');
  },
  pioggia(c, r) {
    sky(c, ['#59636e', '#aab3bb']);
    clouds(c, r, 22, ['#6f7983', '#808a94', '#5d6670'], 0, 150, 95);
    clouds(c, r, 10, ['#8d969f66'], 160, 460, 90);
    for (let i = 0; i < 460; i++) {
      const x = r() * (SIZE + 80), y = between(r, 100, 700), l = between(r, 12, 30);
      line(c, [[x, y], [x - l * 0.28, y + l]], `rgba(225,238,250,${between(r, 0.3, 0.75)})`, between(r, 1, 2.2));
    }
    for (let i = 0; i < 30; i++) {
      const x = r() * SIZE, y = between(r, 620, 695), w = between(r, 8, 30);
      c.strokeStyle = '#e1eefa77';
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(x, y, w, w * 0.28, 0, 0, TAU);
      c.stroke();
    }
    emoji(c, '☔', 610, 630, 66, -0.2);
  },
  nebbia(c, r) {
    sky(c, ['#d4d8da', '#aeb6b8']);
    for (const [base, height, color] of [[420, 150, '#9aa6a9'], [540, 190, '#7f8d90'], [700, 240, '#647376']]) {
      for (let x = -10; x < SIZE + 30; x += between(r, 40, 80)) pine(c, x, base + between(r, -25, 20), height * between(r, 0.6, 1.1), color);
      for (let i = 0; i < 26; i++) glow(c, r() * SIZE, base + between(r, -60, 30), between(r, 90, 190), '226,230,232', 0.75);
    }
    blotches(c, r, 60, '236,238,240', 0.7, 150);
    edges(c, '245,247,248', 0.5);
  },
  temporale(c, r) {
    sky(c, ['#232833', '#5c6674', '#3d4552']);
    clouds(c, r, 26, ['#3b4250', '#4b5362', '#2e3441'], 0, 220, 100);
    clouds(c, r, 14, ['#626c7a55'], 200, 560, 90);
    for (const [x, y, w] of [[600, 120, 6], [110, 160, 4], [390, 90, 2.5]]) {
      glow(c, x, y + 100, 210, '170,185,255', 0.45);
      bolt(c, r, x, y, y + between(r, 340, 520), w);
    }
    for (let i = 0; i < 200; i++) {
      const x = r() * (SIZE + 60), y = between(r, 150, 700);
      line(c, [[x, y], [x - 6, y + 20]], '#c4d2e655', 1.3);
    }
    hill(c, 665, 14, 90, 0, '#1b202a');
  },
  solesmagliante(c, r) {
    sky(c, ['#55b7f3', '#d4f0ff']);
    const x = 560, y = 132;
    for (let i = 0; i < 18; i++) {
      const a = (i * TAU) / 18;
      shape(c, [[x + Math.cos(a - 0.07) * 92, y + Math.sin(a - 0.07) * 92], [x + Math.cos(a) * (i % 2 ? 150 : 190), y + Math.sin(a) * (i % 2 ? 150 : 190)], [x + Math.cos(a + 0.07) * 92, y + Math.sin(a + 0.07) * 92]], '#ffd21f');
    }
    glow(c, x, y, 170, '255,236,120', 0.8);
    circle(c, x, y, 82, '#ffdd2e');
    for (const dx of [-27, 27]) {
      ellipse(c, x + dx, y - 14, 9, 14, '#5a3b00');
      circle(c, x + dx + 3, y - 19, 3.5, '#fff');
      circle(c, x + dx * 1.7, y + 18, 11, '#ff9a5266');
    }
    path(c, `M${x - 38} ${y + 18}Q${x} ${y + 68} ${x + 38} ${y + 18}Z`, '#7a3b00');
    clouds(c, r, 5, ['#ffffff'], 60, 280, 55);
    hill(c, 480, 28, 120, 2, '#8fd04e');
    hill(c, 570, 24, 90, 4, '#6fbd36');
    grass(c, r, 500, 705, 900, ['#4e9a26', '#8fd04e', '#aee06a'], 18);
    for (let i = 0; i < 45; i++) flower(c, r() * SIZE, between(r, 520, 690), between(r, 6, 12), 6, pick(r, ['#fff', '#ffe84d', '#ff8fb1']), '#f29f05', r());
  },
  autunno(c, r) {
    sky(c, ['#f8e6c4', '#e7b979']);
    hill(c, 590, 18, 100, 1, '#9c6b35');
    hill(c, 640, 16, 80, 3, '#7a4f27');
    for (let i = 0; i < 80; i++) {
      leaf(c, r() * SIZE, r() * SIZE, between(r, 18, 42), r() * TAU, pick(r, ['#c0451b', '#e07b1f', '#e8ad26', '#8f3b14', '#a9631c']), '#5c2a0c88');
    }
    for (let i = 0; i < 18; i++) emoji(c, pick(r, ['🍁', '🍂']), r() * SIZE, r() * SIZE, between(r, 24, 46), r() * TAU);
    for (const [char, x, y, size] of [['🎃', 600, 640, 86], ['🎃', 512, 668, 54], ['🍄', 70, 640, 76], ['🍄', 142, 668, 48], ['🌰', 300, 664, 46], ['🌰', 352, 678, 36], ['🌰', 258, 682, 32], ['🎃', 628, 70, 52], ['🌰', 560, 150, 34], ['🍄', 648, 520, 46]]) {
      emoji(c, char, x, y, size, (r() - 0.5) * 0.4);
    }
  },
  fiori(c, r) {
    fill(c, '#fdf2ec');
    scatter(r, 78, 26, (x, y) => {
      leaf(c, x - 26, y + 16, 36, -0.9, '#8fb77a', '#5d8a50');
      leaf(c, x + 28, y + 12, 30, 1.1, '#a8c98f', '#5d8a50');
      flower(c, x, y, between(r, 25, 38), pick(r, [5, 6, 8]), pick(r, ['#ef7f9d', '#f4a261', '#c77dca', '#e5546c', '#7fa7e0', '#f7c4d4']), '#ffd54f', r() * TAU);
    });
    for (let i = 0; i < 120; i++) circle(c, r() * SIZE, r() * SIZE, between(r, 2, 4), pick(r, ['#e5546c99', '#8fb77a99', '#f4a26199']));
  },
  api(c, r) {
    fill(c, '#f6b828');
    const R = 44, w = R * Math.sqrt(3);
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 11; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0), y = row * R * 1.5;
        const points = Array.from({ length: 6 }, (_, i) => [x + Math.cos((i * TAU) / 6 + TAU / 12) * (R - 4), y + Math.sin((i * TAU) / 6 + TAU / 12) * (R - 4)]);
        shape(c, points, pick(r, ['#ffd453', '#ffcb3a', '#ffdf74', '#f9b51f', '#ffe595']));
        line(c, [...points, points[0]], '#c4820a', 4);
      }
    }
    for (const [x, y] of [[40, 40], [640, 660]]) glow(c, x, y, 150, '255,250,220', 0.6);
    for (const [x, y, s, a] of [[610, 80, 62, 0.3], [470, 160, 40, -0.5], [640, 560, 54, -0.3], [80, 650, 58, 0.5], [380, 666, 36, 0], [660, 300, 38, 0.8], [40, 210, 34, -0.2]]) {
      path(c, `M${x - 70} ${y + 24}Q${x - 45} ${y - 14} ${x - 22} ${y + 18}`, '#7a4f0588', 2.5);
      emoji(c, '🐝', x, y, s, a);
    }
    emoji(c, '🍯', 590, 665, 58);
    emoji(c, '🌼', 50, 40, 52);
  },
  verdure(c, r) {
    fill(c, '#f4f6df');
    scatter(r, 80, 26, (x, y, i) => {
      const a = (r() - 0.5) * 1.6;
      if (i % 2) emoji(c, pick(r, ['🥬', '🥦', '🌿', '🥬', '🫛', '🥒']), x, y, between(r, 40, 56), a);
      else emoji(c, '🥕', x, y, between(r, 42, 58), a);
    });
    for (let i = 0; i < 70; i++) leaf(c, r() * SIZE, r() * SIZE, between(r, 10, 18), r() * TAU, '#9bbf5a88');
  },
};
