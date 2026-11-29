// Fantasie: animalier, tessuti, motivi decorativi, mosaici e carta.

import {
  SIZE, TAU, between, pick, fill, sky, speckle, blotches, glow, strokes, edges, at, scatter, emoji, circle,
  ellipse, shape, path, line, star, HEART, leaf, flower, cells, soft, blob,
} from './textures-lib.js';

/** Quante volte ripetere un disegno per coprire la pagina, con un giro in più ai bordi. */
function tiles(w, h, draw, offset = 0) {
  for (let row = 0; row * h <= SIZE + h; row++) {
    for (let col = -1; col * w <= SIZE + w; col++) draw(col * w + (row % 2 ? offset : 0), row * h, col, row);
  }
}

function gingham(c, rgb) {
  fill(c, '#fdfaf4');
  const step = 50;
  c.fillStyle = `rgba(${rgb},0.5)`;
  for (let i = 0; i < SIZE; i += step * 2) {
    c.fillRect(i, 0, step, SIZE);
    c.fillRect(0, i, SIZE, step);
  }
  // trama del tessuto
  for (let i = 0; i < SIZE; i += 4) {
    c.fillStyle = '#ffffff2e';
    c.fillRect(i, 0, 1, SIZE);
    c.fillStyle = '#00000010';
    c.fillRect(0, i, SIZE, 1);
  }
}

/** Striscia appuntita che segue un percorso ondulato. */
function stripe(c, r, x, y, angle, length, width, wave, color) {
  const side = [], other = [];
  const phase = r() * TAU;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const d = t * length;
    const bend = Math.sin(t * 4.5 + phase) * wave;
    const half = width * Math.sin(Math.PI * Math.min(0.97, t * 0.8 + 0.1)) * (0.75 + r() * 0.4) * (1 - t * 0.55);
    const px = x + Math.cos(angle) * d - Math.sin(angle) * bend;
    const py = y + Math.sin(angle) * d + Math.cos(angle) * bend;
    side.push([px - Math.sin(angle) * half, py + Math.cos(angle) * half]);
    other.unshift([px + Math.sin(angle) * half, py - Math.cos(angle) * half]);
  }
  shape(c, [...side, [x + Math.cos(angle) * (length + width), y + Math.sin(angle) * (length + width)], ...other], color);
}

const fur = (c, r, colors) => {
  for (let i = 0; i < 5000; i++) {
    const x = r() * SIZE, y = r() * SIZE;
    line(c, [[x, y], [x + between(r, -2, 2), y + between(r, 4, 9)]], pick(r, colors), 1);
  }
};

function fleur(c, x, y, size, color) {
  at(c, x, y, 0, size / 100, () => {
    path(c, 'M0-50C20-30 16-8 0 12C-16-8-20-30 0-50Z', color);
    for (const s of [-1, 1]) {
      at(c, 0, 0, 0, 1, () => {
        c.scale(s, 1);
        path(c, 'M6 14C10-18 46-24 46 4C46 18 30 20 28 8C34 12 38 0 30-2C18-4 12 10 12 18Z', color);
        path(c, 'M4 20C10 30 22 34 24 46C12 44 4 36 0 28Z', color);
      });
    }
    c.fillStyle = color;
    c.fillRect(-20, 13, 40, 9);
    path(c, 'M0 24L8 50H-8Z', color);
  });
}

function crown(c, x, y, size, rotation) {
  at(c, x, y, rotation, size / 100, () => {
    path(c, 'M-45 28L-52-30L-24-4L0-44L24-4L52-30L45 28Z', '#f2c14e');
    path(c, 'M-45 28L-52-30L-24-4L0-44L24-4L52-30L45 28Z', '#8a5a12', 3);
    c.fillStyle = '#d99a26';
    c.fillRect(-45, 18, 90, 16);
    for (const [dx, dy] of [[-52, -32], [0, -47], [52, -32]]) circle(c, dx, dy, 7, '#ffe08a');
    for (const [dx, color] of [[-26, '#3fa0d8'], [0, '#e0304e'], [26, '#43b26f']]) circle(c, dx, 26, 5.5, color);
  });
}

function shield(c, x, y, size) {
  at(c, x, y, 0, size / 100, () => {
    const d = 'M-40-45H40V0C40 30 18 44 0 52C-18 44-40 30-40 0Z';
    path(c, d, '#f2c14e');
    path(c, d, '#8a5a12', 4);
    at(c, 0, 0, 0, 0.78, () => path(c, d, '#c8921f'));
    fleur(c, 0, -2, 52, '#ffe9a8');
  });
}

function throne(c, x, y, size) {
  at(c, x, y, 0, size / 100, () => {
    const gold = '#f2c14e', dark = '#8a5a12';
    path(c, 'M-30 8V-38Q-30-60 0-62Q30-60 30-38V8Z', gold);
    path(c, 'M-19 4V-34Q-19-48 0-49Q19-48 19-34V4Z', '#a3122c');
    for (const dx of [-30, 0, 30]) circle(c, dx, dx ? -42 : -65, 6, '#ffe08a');
    c.fillStyle = gold;
    c.fillRect(-44, 6, 88, 18);
    c.fillStyle = '#a3122c';
    c.fillRect(-30, 0, 60, 9);
    for (const s of [-1, 1]) {
      c.fillStyle = gold;
      c.fillRect(s * 44 - 5, -16, 10, 42);
      circle(c, s * 44, -18, 8, '#ffe08a');
      path(c, `M${s * 36} 24Q${s * 48} 40 ${s * 34} 56`, gold, 10);
    }
    path(c, 'M-44 6H44M-44 24H44', dark, 2.5);
  });
}

/** Mezzo ornamento del damasco, poi specchiato. */
function damaskMotif(c, color) {
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    path(c, 'M0-72C14-58 8-44 0-36C22-48 48-40 46-18C44-4 28-4 26-14C34-14 36-26 26-30C12-34 6-18 12-6C24 16 56 4 58 28C58 46 36 48 32 36C42 38 46 26 36 22C22 18 14 30 20 46C26 60 8 66 0 76Z', color);
    leaf(c, 44, 56, 30, 2.3, color);
    leaf(c, 58, -50, 24, 0.8, color);
    circle(c, 60, 6, 5, color);
    c.restore();
  }
  ellipse(c, 0, 4, 7, 22, color);
  circle(c, 0, -86, 6, color);
  circle(c, 0, 90, 6, color);
}

function padlock(c, x, y, size, rotation, color) {
  at(c, x, y, rotation, size / 60, () => {
    path(c, 'M-13-4V-14C-13-34 13-34 13-14V-4', '#9aa0aa', 6);
    c.beginPath();
    c.roundRect(-22, -6, 44, 34, 8);
    c.fillStyle = color;
    c.fill();
    at(c, 0, 9, 0, 16, () => path(c, HEART, '#ffffff55'));
    circle(c, 0, 8, 5, '#4a3418');
    c.fillStyle = '#4a3418';
    c.fillRect(-2, 8, 4, 11);
  });
}

function key(c, x, y, size, rotation, color) {
  at(c, x, y, rotation, size / 60, () => {
    for (const [dx, dy] of [[-22, -7], [-22, 7], [-31, 0]]) {
      c.beginPath();
      c.arc(dx, dy, 8, 0, TAU);
      c.strokeStyle = color;
      c.lineWidth = 4.5;
      c.stroke();
    }
    line(c, [[-14, 0], [30, 0]], color, 5.5);
    line(c, [[19, 0], [19, 12]], color, 5);
    line(c, [[29, 0], [29, 15]], color, 5);
    line(c, [[-9, -5], [-9, 5]], color, 4);
  });
}

function trebleClef(c, x, y, s) {
  at(c, x, y, 0, s, () => path(c, 'M3 31C-6 33-7 22 1 22C8 23 7 32 1 36C7 40 14 33 11 20L-1-34C-5-52 12-62 12-44C12-28-16-16-16 4C-16 20 0 26 12 18C22 10 16-6 2-4C-10-2-10 12 0 15', '#1d1a17', 3));
}

export const style = {
  tovagliarossa(c) { gingham(c, '200,35,45'); },
  tovagliablu(c) { gingham(c, '35,85,170'); },

  zebra(c, r) {
    fill(c, '#f7f4ee');
    for (let x = -60; x < SIZE + 90; x += 62) {
      stripe(c, r, x + between(r, -12, 12), -70, Math.PI / 2 + between(r, -0.12, 0.12), between(r, 400, 560), between(r, 13, 23), 22, '#14110f');
      stripe(c, r, x + 32 + between(r, -12, 12), SIZE + 70, -Math.PI / 2 + between(r, -0.12, 0.12), between(r, 380, 540), between(r, 11, 20), 22, '#14110f');
    }
    for (let i = 0; i < 12; i++) stripe(c, r, r() * SIZE, between(r, 200, 500), Math.PI / 2 + between(r, -0.4, 0.4), between(r, 90, 180), 10, 14, '#14110f');
    fur(c, r, ['#00000014', '#ffffff22']);
  },
  giraffa(c, r) {
    fill(c, '#f0dcae');
    cells(r, 100, 62, 15, (poly) => soft(c, poly, pick(r, ['#8a4f1d', '#9c5c23', '#7a4318', '#a4662b'])));
    blotches(c, r, 40, '60,30,5', 0.18, 90);
    fur(c, r, ['#3a1f0818', '#fff3d522']);
  },
  tigre(c, r) {
    fill(c, '#e8821e');
    blotches(c, r, 30, '255,185,80', 0.7, 160);
    blotches(c, r, 25, '180,75,5', 0.5, 140);
    for (let y = -20; y < SIZE + 40; y += 64) {
      stripe(c, r, -40, y + between(r, -14, 14), between(r, -0.05, 0.3), between(r, 220, 370), between(r, 12, 21), 20, '#180f08');
      stripe(c, r, SIZE + 40, y + 32 + between(r, -14, 14), Math.PI + between(r, -0.3, 0.05), between(r, 220, 370), between(r, 12, 21), 20, '#180f08');
    }
    for (let i = 0; i < 14; i++) stripe(c, r, between(r, 260, 420), r() * SIZE, between(r, -0.5, 0.5), between(r, 60, 130), 8, 10, '#180f08');
    fur(c, r, ['#00000018', '#fff0c826']);
  },
  giaguaro(c, r) {
    fill(c, '#d99a45');
    blotches(c, r, 40, '250,205,130', 0.6, 130);
    scatter(r, 84, 34, (x, y) => {
      const radius = between(r, 21, 31);
      blob(c, r, x, y, radius * 0.82, '#b36f22', 0.3);
      const turn = r() * TAU;
      for (let i = 0; i < 4; i++) {
        const a = turn + (i * TAU) / 4 + between(r, -0.2, 0.2);
        c.beginPath();
        c.arc(x, y, radius, a, a + between(r, 0.75, 1.15));
        c.strokeStyle = '#1c1108';
        c.lineWidth = between(r, 8, 13);
        c.lineCap = 'round';
        c.stroke();
      }
      for (let i = 0; i < 2; i++) blob(c, r, x + between(r, -9, 9), y + between(r, -9, 9), between(r, 4, 6), '#241508');
    });
    for (let i = 0; i < 90; i++) blob(c, r, r() * SIZE, r() * SIZE, between(r, 3, 6), '#2a190a');
    fur(c, r, ['#00000014', '#fff0cc22']);
  },
  ghepardo(c, r) {
    fill(c, '#e8bd77');
    blotches(c, r, 40, '250,226,175', 0.7, 140);
    blotches(c, r, 20, '170,115,45', 0.3, 120);
    scatter(r, 44, 24, (x, y) => blob(c, r, x, y, between(r, 6, 14), '#22150a', 0.3));
    for (let i = 0; i < 170; i++) circle(c, r() * SIZE, r() * SIZE, between(r, 1.5, 3.5), '#2f1d0ccc');
    fur(c, r, ['#00000012', '#fff3d62a']);
  },
  onde70(c) {
    fill(c, '#f3e3c3');
    const colors = ['#c4451c', '#e8821e', '#f2b33d', '#f3e3c3', '#8a8f3a', '#6b3a1f', '#f3e3c3'];
    for (let i = -6; i < 26; i++) {
      line(c, Array.from({ length: 73 }, (_, k) => [k * 10 - 10, i * 36 + Math.sin(k / 8) * 62]), colors[(i + 70) % colors.length], 37);
    }
  },
  maioliche(c, r) {
    tiles(175, 175, (x, y, col, row) => {
      at(c, x + 87.5, y + 87.5, 0, 1, () => {
        c.fillStyle = '#fbf6e8';
        c.fillRect(-87.5, -87.5, 175, 175);
        for (let k = 0; k < 4; k++) {
          c.save();
          c.rotate((k * Math.PI) / 2);
          path(c, 'M87 87H45Q48 48 87 45Z', '#1d4e9e');
          circle(c, 87, 87, 22, '#f2b829');
          path(c, 'M0-14C24-30 20-56 0-76C-20-56-24-30 0-14Z', '#1d4e9e');
          path(c, 'M0-28C10-40 9-52 0-64C-9-52-10-40 0-28Z', '#f2b829');
          c.rotate(Math.PI / 4);
          leaf(c, 0, -48, 38, 0, '#2f7d5c', '#fbf6e8');
          circle(c, 0, -76, 6, '#d1572e');
          c.restore();
        }
        circle(c, 0, 0, 17, '#f2b829');
        circle(c, 0, 0, 8, '#d1572e');
      });
      c.strokeStyle = '#c9bda3';
      c.lineWidth = 3;
      c.strokeRect(x, y, 175, 175);
    });
    speckle(c, r, 2000, ['#8a6a3a22', '#ffffff55']);
  },
  piscina(c, r) {
    fill(c, '#e7f6f8');
    const t = 25;
    for (let y = 0; y < SIZE; y += t) {
      for (let x = 0; x < SIZE; x += t) {
        const gx = Math.floor(x / t), gy = Math.floor(y / t);
        // righe scure sul fondo e cornice a gradini
        const lane = gx % 14 === 6 || gx % 14 === 7;
        const border = gy === 1 || gy === 26 || ((gy === 2 || gy === 25) && gx % 4 < 2);
        c.fillStyle = lane || border ? `hsl(${between(r, 212, 224)} 68% ${between(r, 32, 40)}%)`
          : `hsl(${between(r, 183, 197)} ${between(r, 62, 75)}% ${between(r, 60, 73)}%)`;
        c.fillRect(x + 1.5, y + 1.5, t - 3, t - 3);
      }
    }
    c.globalCompositeOperation = 'screen';
    strokes(c, r, 70, '#ffffff3a', 6, 22, 0.9);
    c.globalCompositeOperation = 'source-over';
    blotches(c, r, 20, '255,255,255', 0.35, 110);
  },
  mosaico(c, r) {
    fill(c, '#d8cfbd');
    const sea = ['#1f5f8b', '#2a7fa8', '#46a0b8', '#7fc2c4'];
    const warm = ['#c8553d', '#e08e45', '#f2c14e', '#f6dfa4'];
    const earth = ['#5b8c5a', '#8cb369', '#bc6c25', '#7a4f6d'];
    cells(r, 27, 15, 4, (poly, x, y) => {
      const wave = Math.sin(x / 120 + Math.sin(y / 90) * 2) + Math.cos(y / 140);
      shape(c, poly, pick(r, wave > 0.55 ? warm : wave < -0.45 ? sea : earth));
    });
    speckle(c, r, 3000, ['#ffffff44', '#00000022']);
  },
  muroantico(c, r) {
    fill(c, '#cfa56d');
    blotches(c, r, 120, '150,90,40', 0.32, 90);
    blotches(c, r, 80, '240,210,160', 0.6, 80);
    blotches(c, r, 25, '110,120,70', 0.22, 80);
    speckle(c, r, 7000, ['#6e482455', '#ffe9c455'], 2.5);
    // intonaco caduto: sotto si vedono mattoni e pietre
    for (const [x, y, w, h] of [[610, 90, 150, 110], [70, 640, 170, 100], [600, 620, 130, 90], [40, 130, 80, 70]]) {
      const outline = Array.from({ length: 14 }, (_, i) => [x + Math.cos((i * TAU) / 14) * w * between(r, 0.65, 1.1), y + Math.sin((i * TAU) / 14) * h * between(r, 0.65, 1.1)]);
      c.save();
      shape(c, outline, '#a8927a');
      c.clip();
      for (let row = 0; row * 30 < h * 2.4; row++) {
        for (let bx = x - w * 1.2 - (row % 2) * 34; bx < x + w * 1.2; bx += 68) {
          c.fillStyle = `hsl(${between(r, 12, 28)} ${between(r, 34, 52)}% ${between(r, 38, 55)}%)`;
          c.fillRect(bx, y - h * 1.2 + row * 30, 63, 25);
        }
      }
      line(c, [...outline, outline[0]], '#7a572f99', 7);
      c.restore();
      line(c, [...outline, outline[0]], '#ecd3a6', 3);
    }
    strokes(c, r, 14, '#6b482666', 1.6, 18, 0.9);
    edges(c, '100,60,20', 0.35);
  },
  giornale(c, r) {
    fill(c, '#e9e2d0');
    speckle(c, r, 5000, ['#8a7a5a33', '#fffaee55']);
    c.fillStyle = '#231f1a';
    c.textBaseline = 'alphabetic';
    c.textAlign = 'center';
    c.font = 'bold 54px Georgia, "Times New Roman", serif';
    c.fillText('Il Corriere dei Viaggi', SIZE / 2, 62);
    c.fillRect(24, 76, 652, 3);
    c.font = 'italic 15px Georgia, serif';
    c.fillText('Edizione straordinaria  ·  Ricordi, partenze e ritorni  ·  Una copia, un sorriso', SIZE / 2, 96);
    c.fillRect(24, 105, 652, 1.5);
    const words = 'il la un viaggio mare treno sole città valigia mappa ricordo foto giorno sera isola monte strada porto piazza amici tramonto partenza biglietto avventura insieme'.split(' ');
    const headlines = ['IN PARTENZA', 'TRA ONDE E SOLE', 'LA GRANDE GITA', 'NUOVE METE'];
    c.textAlign = 'left';
    for (let col = 0; col < 4; col++) {
      const x = 28 + col * 164;
      let y = 132;
      if (col) c.fillRect(x - 9, 114, 1, 570);
      while (y < 690) {
        if (r() < 0.07 || y === 132) {
          c.font = 'bold 15px Georgia, serif';
          c.fillText(pick(r, headlines), x, y, 148);
          y += 18;
        }
        if (r() < 0.04 && y < 600) {
          c.fillStyle = '#9a9283';
          c.fillRect(x, y - 8, 146, 84);
          emoji(c, pick(r, ['🏔️', '🏖️', '🏛️', '🌋']), x + 73, y + 34, 50, 0, 0.75);
          c.fillStyle = '#231f1a';
          c.textAlign = 'left';
          c.textBaseline = 'alphabetic';
          y += 94;
        }
        c.font = '10px Georgia, serif';
        let text = '';
        while (c.measureText(text).width < 150) text += `${pick(r, words)} `;
        c.fillText(text, x, y, 146);
        y += 13;
      }
    }
    edges(c, '130,100,50', 0.3);
  },
  spartito(c, r) {
    fill(c, '#faf4e4');
    blotches(c, r, 40, '190,160,100', 0.14, 120);
    for (let top = 52; top < SIZE - 50; top += 128) {
      for (let i = 0; i < 5; i++) line(c, [[26, top + i * 14], [674, top + i * 14]], '#5d554a', 1.3);
      for (const x of [26, 350, 512, 674]) line(c, [[x, top], [x, top + 56]], '#5d554a', 1.6);
      trebleClef(c, 56, top + 32, 1.05);
      let x = 102;
      while (x < 640) {
        const group = r() < 0.35 ? 2 : 1;
        const notes = Array.from({ length: group }, (_, i) => [x + i * 28, top + Math.round(between(r, 0, 8)) * 7]);
        const hollow = group === 1 && r() < 0.2;
        for (const [nx, ny] of notes) {
          ellipse(c, nx, ny, 8, 6, '#1d1a17', -0.35);
          if (hollow) ellipse(c, nx, ny, 4.5, 2.6, '#faf4e4', -0.5);
          line(c, [[nx + 7, ny - 1], [nx + 7, ny - 40]], '#1d1a17', 2);
        }
        if (group === 2) line(c, [[notes[0][0] + 7, notes[0][1] - 40], [notes[1][0] + 7, notes[1][1] - 40]], '#1d1a17', 6);
        else if (!hollow && r() < 0.35) path(c, `M${x + 7} ${notes[0][1] - 40}q16 10 8 24`, '#1d1a17', 2.5);
        x += group * 28 + between(r, 14, 30);
      }
    }
    edges(c, '140,110,60', 0.22);
  },
  pizzo(c) {
    fill(c, '#b7a79c');
    tiles(26, 22, (x, y) => {
      c.strokeStyle = '#ffffff3d';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, 13, 0, TAU);
      c.stroke();
    }, 13);
    const rosette = (x, y, s) => {
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8;
        at(c, x + Math.cos(a) * s * 0.58, y + Math.sin(a) * s * 0.58, a, 1, () => {
          ellipse(c, 0, 0, s * 0.36, s * 0.23, '#ffffffdd');
          ellipse(c, 2, 0, s * 0.17, s * 0.08, '#b7a79c');
        });
        circle(c, x + Math.cos(a + TAU / 16) * s * 1.05, y + Math.sin(a + TAU / 16) * s * 1.05, s * 0.07, '#fff');
      }
      circle(c, x, y, s * 0.3, '#fff');
      for (let i = 0; i < 6; i++) circle(c, x + Math.cos(i) * s * 0.15, y + Math.sin(i * 1.05) * s * 0.15, s * 0.05, '#b7a79c');
    };
    tiles(140, 118, (x, y) => {
      for (let i = 0; i < 26; i++) circle(c, x + Math.cos((i * TAU) / 26) * 62, y + Math.sin((i * TAU) / 26) * 62, 2.6, '#ffffffcc');
      rosette(x, y, 42);
      rosette(x + 70, y + 59, 17);
    }, 70);
    // bordo smerlato
    for (let i = 0; i <= SIZE; i += 44) {
      for (const [x, y] of [[i, 0], [i, SIZE], [0, i], [SIZE, i]]) {
        circle(c, x, y, 25, '#ffffffee');
        circle(c, x, y, 12, '#b7a79c');
        circle(c, x, y, 6, '#fff');
      }
    }
  },
  ricami(c, r) {
    fill(c, '#f3ecdc');
    for (let i = 0; i < SIZE; i += 4) {
      c.fillStyle = `rgba(150,130,90,${between(r, 0.04, 0.16)})`;
      c.fillRect(i, 0, 1.2, SIZE);
      c.fillRect(0, i, SIZE, 1.2);
    }
    const cross = (x, y, color) => {
      line(c, [[x - 4, y - 4], [x + 4, y + 4]], color, 3);
      line(c, [[x + 4, y - 4], [x - 4, y + 4]], color, 3);
    };
    const motif = (rows, x, y, colors) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== '.') cross(x + (i - (row.length - 1) / 2) * 10, y + (j - (rows.length - 1) / 2) * 10, colors[ch]);
    }));
    const bloom = ['..aaa..', '.aaaaa.', 'aaabaaa', 'aabbbaa', 'aaabaaa', '.aaaaa.', 'g.aaa.g', 'gg.g.gg', '.gggg..', '...g...'];
    tiles(175, 160, (x, y, col) => {
      motif(bloom, x, y, { a: ['#c0392b', '#2e6da4', '#b0508a'][(col + 6) % 3], b: '#e8ad26', g: '#4a7c3a' });
      motif(['.c.', 'cbc', '.c.'], x + 87, y + 80, { c: '#2e6da4', b: '#e8ad26' });
    }, 87);
    for (const y of [14, SIZE - 14]) for (let x = 10; x < SIZE; x += 14) cross(x, y, x % 28 > 13 ? '#c0392b' : '#4a7c3a');
  },
  patchwork(c, r) {
    const size = 140;
    const fabrics = [['#d96c75', '#f7d6d0'], ['#5b84b1', '#dbe7f3'], ['#e8b04b', '#fdeecb'], ['#6f9e75', '#dcecd9'], ['#9c6b98', '#eadcea'], ['#c8553d', '#f6d7c3']];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const x = col * size, y = row * size;
        const [a, b] = pick(r, fabrics);
        const kind = (r() * 5) | 0;
        const [bg, fg] = r() < 0.5 ? [a, b] : [b, a];
        c.save();
        c.beginPath();
        c.rect(x, y, size, size);
        c.clip();
        c.fillStyle = bg;
        c.fillRect(x, y, size, size);
        for (let i = 0; i < 7; i++) {
          if (kind === 0) for (let j = 0; j < 7; j++) circle(c, x + i * 23 + (j % 2) * 11, y + j * 23, 5, fg);
          if (kind === 1) { c.fillStyle = `${fg}99`; c.fillRect(x + i * 28, y, 12, size); c.fillRect(x, y + i * 28, size, 12); }
          if (kind === 2) line(c, [[x - 10 + i * 36, y - 10], [x - 150 + i * 36, y + 150]], fg, 9);
          if (kind === 3) for (let j = 0; j < 5; j++) flower(c, x + i * 34 + (j % 2) * 17, y + j * 34, 11, 5, fg, bg, i);
        }
        if (kind === 4) shape(c, [[x, y], [x + size, y], [x, y + size]], fg);
        c.restore();
        c.setLineDash([9, 7]);
        c.strokeStyle = '#fffdf5';
        c.lineWidth = 3;
        c.strokeRect(x + 7, y + 7, size - 14, size - 14);
        c.setLineDash([]);
        line(c, [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]], '#6b4a3a77', 2.5);
      }
    }
    speckle(c, r, 3000, ['#ffffff33', '#00000018']);
  },
  losanghe(c) {
    fill(c, '#efe4cc');
    const w = 100, h = 140;
    for (let row = -1; row <= SIZE / (h / 2) + 1; row++) {
      for (let col = -1; col <= SIZE / w + 1; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0), y = row * (h / 2);
        shape(c, [[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]], row % 2 ? '#7b2233' : '#1f4a4f');
      }
    }
    c.setLineDash([10, 8]);
    for (let i = -SIZE; i < SIZE * 2; i += w) {
      line(c, [[i, 0], [i + SIZE * (w / h), SIZE]], '#e8c777', 2);
      line(c, [[i, 0], [i - SIZE * (w / h), SIZE]], '#e8c777', 2);
    }
    c.setLineDash([]);
  },
  damascato(c, r) {
    fill(c, '#6d2438');
    for (let i = 0; i < SIZE; i += 3) {
      c.fillStyle = r() > 0.5 ? '#ffffff0b' : '#00000014';
      c.fillRect(i, 0, 1.5, SIZE);
    }
    tiles(175, 200, (x, y) => {
      at(c, x, y, 0, 0.9, () => damaskMotif(c, '#a94f66'));
      at(c, x + 87.5, y + 100, 0, 0.34, () => damaskMotif(c, '#a94f66'));
    }, 87.5);
    edges(c, '30,0,10', 0.35);
  },
  medievale(c, r) {
    fill(c, '#1f4033');
    for (let i = 0; i < SIZE; i += 4) {
      c.fillStyle = `rgba(0,0,0,${between(r, 0.05, 0.22)})`;
      c.fillRect(i, 0, 2, SIZE);
      c.fillStyle = `rgba(255,240,200,${between(r, 0, 0.07)})`;
      c.fillRect(0, i, SIZE, 2);
    }
    const step = 140;
    for (let i = -SIZE; i < SIZE * 2; i += step) {
      for (const dir of [1, -1]) {
        line(c, [[i, 0], [i + dir * SIZE, SIZE]], '#8f2f2f', 12);
        line(c, [[i, 0], [i + dir * SIZE, SIZE]], '#d4af55', 3);
      }
    }
    for (let row = 0; row <= 10; row++) {
      for (let col = 0; col <= 5; col++) {
        const x = col * step + (row % 2 ? step / 2 : 0), y = row * (step / 2);
        circle(c, x, y, 11, '#8f2f2f');
        star(c, x, y, 9, '#e6c570', 4, 0.4);
        fleur(c, x + step / 2, y, 56, '#cfa94f');
      }
    }
    blotches(c, r, 30, '0,0,0', 0.25, 120);
    edges(c, '0,0,0', 0.45);
  },
  corone(c, r) {
    fill(c, '#a3122c');
    blotches(c, r, 40, '60,0,10', 0.4, 140);
    blotches(c, r, 20, '230,60,80', 0.3, 130);
    scatter(r, 140, 8, (x, y, i) => {
      const row = Math.floor(i / 5);
      const kind = (i + row) % 3;
      if (kind === 0) crown(c, x, y, 82, between(r, -0.12, 0.12));
      else if (kind === 1) shield(c, x, y, 74);
      else throne(c, x, y + 4, 70);
    });
    for (let i = 0; i < 90; i++) star(c, r() * SIZE, r() * SIZE, between(r, 2.5, 6), '#f2c14eaa', 4, 0.3);
    c.strokeStyle = '#f2c14e';
    c.lineWidth = 5;
    c.strokeRect(10, 10, SIZE - 20, SIZE - 20);
  },
  lucchetti(c, r) {
    fill(c, '#efe6d6');
    blotches(c, r, 50, '170,130,90', 0.18, 110);
    scatter(r, 100, 24, (x, y, i) => {
      const color = pick(r, ['#c9972f', '#b5423e', '#3f6f8f', '#c9972f']);
      if (i % 2) padlock(c, x, y, between(r, 54, 68), between(r, -0.4, 0.4), color);
      else key(c, x, y, between(r, 54, 68), between(r, -1.2, 1.2), pick(r, ['#a8812b', '#6f6a66', '#8a5a2b']));
    });
    for (let i = 0; i < 40; i++) at(c, r() * SIZE, r() * SIZE, between(r, -0.5, 0.5), between(r, 9, 15), () => path(c, HEART, '#d9737a99'));
  },
};
