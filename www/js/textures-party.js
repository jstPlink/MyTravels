// Fantasie: feste, ricorrenze e temi divertenti.

import {
  SIZE, TAU, between, pick, fill, sky, speckle, blotches, glow, at, scatter, emoji, circle, ellipse,
  shape, path, line, star, HEART, leaf, flower, cloud, pine, hill, grass, moon,
} from './textures-lib.js';

function rainbow(c, x, y, radius, width) {
  ['#ff8fa8', '#ffb86b', '#ffe66b', '#9be08a', '#7cc8ff', '#b79bff'].forEach((color, i) => {
    c.beginPath();
    c.arc(x, y, radius - i * width, Math.PI, TAU);
    c.strokeStyle = color;
    c.lineWidth = width + 1;
    c.stroke();
  });
}

const sparkle = (c, x, y, size, color) => star(c, x, y, size, color, 4, 0.22);

function confetti(c, r, count, colors) {
  for (let i = 0; i < count; i++) {
    at(c, r() * SIZE, r() * SIZE, r() * TAU, 1, () => {
      c.fillStyle = pick(r, colors);
      if (r() < 0.35) circle(c, 0, 0, between(r, 2.5, 5), c.fillStyle);
      else c.fillRect(-5, -2.5, between(r, 7, 13), between(r, 4, 6));
    });
  }
}

/** La Befana sulla scopa, in silhouette, con le scarpe rotte. */
function befana(c, x, y, scale) {
  at(c, x, y, -0.1, scale, () => {
    const ink = '#14101f';
    line(c, [[-120, 40], [105, 14]], '#8a5a2b', 7);
    for (let i = -8; i <= 8; i++) line(c, [[-108, 39], [-188, 40 + i * 6]], i % 2 ? '#c99a47' : '#a77a30', 3);
    line(c, [[-112, 28], [-106, 52]], '#5b3716', 6);
    path(c, 'M-62 20C-95-14-70-40-22-34L2 -8Z', '#3d2656'); // mantello al vento
    path(c, 'M-30 34L-8-32Q10-48 24-30L40 26Z', ink); // veste
    line(c, [[14, -14], [48, 4], [66, 16]], ink, 9); // braccio
    circle(c, 14, -52, 17, '#d9b08c');
    path(c, 'M28-54L52-44L28-42Z', '#c4946f'); // nasone
    path(c, 'M6-60Q-18-40-12-14Q-2-36 8-42Z', '#d8d8de'); // capelli
    path(c, 'M-16-62L44-62L30-70L14-120L-18-132L-2-110L2-70Z', ink); // cappello
    circle(c, 22, -54, 2.6, ink);
    // gambe con calze a righe e scarpe con la suola staccata
    for (const [dx, dy] of [[0, 0], [-24, 6]]) {
      line(c, [[6 + dx, 26 + dy], [34 + dx, 52 + dy], [42 + dx, 72 + dy]], '#7a1f2b', 9);
      for (let i = 0; i < 3; i++) line(c, [[31 + dx + i * 4, 52 + dy + i * 7], [41 + dx + i * 4, 49 + dy + i * 7]], '#f0d9a8', 2.5);
      path(c, `M${36 + dx} ${68 + dy}Q${56 + dx} ${64 + dy} ${72 + dx} ${74 + dy}L${38 + dx} ${80 + dy}Z`, '#4a2c17');
      path(c, `M${40 + dx} ${82 + dy}L${74 + dx} ${86 + dy}`, '#4a2c17', 5);
      circle(c, 62 + dx, 73 + dy, 3.5, '#d9b08c');
    }
  });
}

function stocking(c, x, y, scale, rotation, color, patch) {
  at(c, x, y, rotation, scale, () => {
    path(c, 'M-18-50H18V6Q18 20 32 22Q54 26 52 40Q48 56 22 54Q-16 52-18 20Z', color);
    c.fillStyle = '#fff4df';
    c.fillRect(-23, -62, 46, 16);
    path(c, 'M30 24Q55 28 52 42Q48 54 34 54Q22 38 30 24Z', patch);
    c.fillStyle = patch;
    c.fillRect(-12, -22, 18, 18);
    c.setLineDash([3, 3]);
    c.strokeStyle = '#ffffffcc';
    c.lineWidth = 1.5;
    c.strokeRect(-12, -22, 18, 18);
    c.setLineDash([]);
  });
}

function ghost(c, x, y, size, rotation) {
  at(c, x, y, rotation, size / 100, () => {
    glow(c, 0, 0, 90, '200,190,255', 0.35);
    path(c, 'M-40 55V-10C-40-70 40-70 40-10V55L27 42L13 56L0 42L-13 56L-27 42Z', '#f6f4ff');
    ellipse(c, -14, -14, 6, 10, '#2a1747');
    ellipse(c, 14, -14, 6, 10, '#2a1747');
    ellipse(c, 0, 12, 7, 10, '#2a1747');
  });
}

function mask(c, x, y, size, rotation, color, trim) {
  at(c, x, y, rotation, size / 100, () => {
    for (let i = -3; i <= 3; i++) leaf(c, 46 + i * 5, -40 - Math.abs(i) * 3, 56, 0.55 + i * 0.22, i % 2 ? trim : color, '#ffffff88');
    const face = 'M-62-16C-50-42-14-34 0-20C14-34 50-42 62-16C66 16 38 36 18 22C10 16 4 6 0 6C-4 6-10 16-18 22C-38 36-66 16-62-16Z';
    path(c, face, color);
    path(c, face, trim, 4);
    for (const s of [-1, 1]) {
      ellipse(c, s * 29, -6, 17, 9, '#241433', -s * 0.22);
      path(c, `M${s * 8}-24Q${s * 30}-40 ${s * 52}-22`, trim, 2.5);
      for (let i = 0; i < 4; i++) circle(c, s * (18 + i * 10), -27 + Math.abs(i - 1.5) * 3, 2.4, '#fff');
    }
    line(c, [[-62, -12], [-92, 24], [-78, 48]], trim, 3);
  });
}

function float(c, x, y, scale, color, figure) {
  at(c, x, y, 0, scale, () => {
    emoji(c, figure, 0, -62, 76);
    shape(c, [[-85, -22], [85, -22], [72, 24], [-72, 24]], color);
    for (let i = -3; i <= 3; i++) circle(c, i * 22, -2, 8, i % 2 ? '#ffe14d' : '#ffffff');
    for (let i = -7; i <= 7; i++) circle(c, i * 11.5, -23, 7, ['#ff4d6d', '#38b6ff', '#7ed957'][(i + 9) % 3]);
    for (const wx of [-48, 48]) {
      circle(c, wx, 30, 18, '#2c2233');
      circle(c, wx, 30, 7, '#ffd23f');
    }
  });
}

function garland(c, y, sag, colors) {
  const point = (t) => [t * SIZE, y + Math.sin(t * Math.PI * 3) ** 2 * sag];
  line(c, Array.from({ length: 41 }, (_, i) => point(i / 40)), '#6d4a2f', 2);
  for (let i = 0; i < 24; i++) {
    const [x, py] = point((i + 0.5) / 24);
    shape(c, [[x - 12, py], [x + 12, py], [x, py + 30]], colors[i % colors.length]);
  }
}

export const party = {
  magia(c, r) {
    const g = c.createLinearGradient(0, 0, SIZE, SIZE);
    ['#ffd6ee', '#e3d4ff', '#cdeaff', '#ffe9d2'].forEach((color, i) => g.addColorStop(i / 3, color));
    c.fillStyle = g;
    c.fillRect(0, 0, SIZE, SIZE);
    blotches(c, r, 40, '255,255,255', 0.7, 110);
    rainbow(c, 560, 190, 165, 15);
    rainbow(c, 120, 700, 190, 17);
    for (const [x, y, s] of [[412, 192, 52], [690, 190, 56], [300, 690, 62], [10, 690, 60], [200, 70, 40]]) cloud(c, x, y, s, '#ffffff');
    emoji(c, '🦄', 575, 160, 112, 0.06);
    emoji(c, '🦄', 610, 610, 96, -0.1);
    emoji(c, '🦄', 70, 70, 60, 0.2);
    for (let i = 0; i < 90; i++) sparkle(c, r() * SIZE, r() * SIZE, between(r, 4, 13), pick(r, ['#ffffff', '#fff3a0', '#ff9ed2']));
  },
  natale(c, r) {
    sky(c, ['#0d2a52', '#2d5f8f']);
    for (let i = 0; i < 50; i++) sparkle(c, r() * SIZE, between(r, 0, 380), between(r, 2, 7), '#fff6c8');
    moon(c, 130, 90, 40, '#fff2bf');
    // slitta di Babbo Natale trainata dalle renne
    path(c, 'M318 168Q480 190 566 118', '#e8c46a', 2);
    emoji(c, '🦌', 560, 118, 62, -0.2);
    emoji(c, '🦌', 492, 140, 62, -0.14);
    emoji(c, '🦌', 424, 158, 62, -0.08);
    emoji(c, '🎅', 292, 142, 66, -0.1);
    at(c, 300, 182, -0.08, 1, () => {
      path(c, 'M-52-22Q-58 20-20 20H34Q56 16 56-12Q40 4 22-4L14-26Q-22 6-52-22Z', '#c8202f');
      path(c, 'M-58 32H44Q70 30 66 8', '#f0c75e', 5);
      path(c, 'M-34 20V32M26 20V32', '#f0c75e', 4);
    });
    emoji(c, '🎁', 246, 146, 34, -0.3);
    hill(c, 590, 20, 110, 1, '#e9f2fb');
    hill(c, 645, 14, 80, 3, '#ffffff');
    for (const [x, base, h] of [[620, 660, 230], [535, 640, 140], [690, 630, 120], [70, 660, 190], [150, 640, 110]]) {
      pine(c, x, base, h, '#1f6b45', '#f4faff');
      for (let i = 0; i < 12; i++) circle(c, x + between(r, -h * 0.16, h * 0.16), base - between(r, h * 0.15, h * 0.7), 4.5, pick(r, ['#ff4d4d', '#ffd23f', '#5ad1ff']));
      star(c, x, base - h - 4, h * 0.07, '#ffd23f');
    }
    emoji(c, '⛄', 330, 650, 70);
    emoji(c, '🦌', 450, 655, 64);
    emoji(c, '🎁', 236, 668, 44);
    for (let i = 0; i < 200; i++) circle(c, r() * SIZE, r() * SIZE, between(r, 1, 3.2), '#ffffffcc');
  },
  epifania(c, r) {
    sky(c, ['#171229', '#3a2c54', '#5d4a6b']);
    for (let i = 0; i < 26; i++) cloud(c, r() * SIZE, r() * SIZE, between(r, 50, 110), pick(r, ['#2a2142aa', '#4b3b6388', '#1b152faa']));
    speckle(c, r, 220, ['#ffffff99'], 2);
    moon(c, 570, 118, 88, '#f3e5ab');
    befana(c, 535, 128, 0.88);
    hill(c, 640, 22, 90, 2, '#130f22');
    for (let x = 30; x < SIZE; x += 90) {
      const h = between(r, 40, 80);
      c.fillStyle = '#0d0a19';
      c.fillRect(x, 655 - h, 56, h + 60);
      shape(c, [[x - 6, 657 - h], [x + 28, 630 - h], [x + 62, 657 - h]], '#0d0a19');
      c.fillStyle = '#ffd166';
      c.fillRect(x + 22, 668 - h, 10, 12);
    }
    path(c, 'M360 505Q530 560 700 490', '#c9b48a', 2.5);
    for (const [x, y, color, patch] of [[420, 556, '#b3202f', '#2e7d4f'], [510, 574, '#2e6fb0', '#e8ad26'], [600, 560, '#2f8f55', '#b3202f'], [668, 534, '#8e44ad', '#f4a261']]) {
      stocking(c, x, y, 0.78, between(r, -0.18, 0.18), color, patch);
    }
    stocking(c, 70, 636, 0.9, -0.2, '#b3202f', '#e8ad26');
    for (const [x, y] of [[148, 668], [190, 684], [232, 662]]) emoji(c, '🍬', x, y, 30, r() * 3);
  },
  pasqua(c, r) {
    const g = c.createLinearGradient(0, 0, SIZE, SIZE);
    ['#fde4ec', '#fff6d6', '#e2f5e1', '#ddeefb'].forEach((color, i) => g.addColorStop(i / 3, color));
    c.fillStyle = g;
    c.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 70; i++) flower(c, r() * SIZE, r() * SIZE, between(r, 7, 13), 5, pick(r, ['#ffffff', '#f9bfd4', '#c9b8ee', '#ffe08a']), '#f4b400', r());
    const egg = (x, y, w, rotation) => at(c, x, y, rotation, w / 40, () => {
      const outline = new Path2D('M0-28C12-28 20-8 20 6C20 20 11 28 0 28C-11 28-20 20-20 6C-20-8-12-28 0-28Z');
      const [base, deco] = pick(r, [['#f7a8c4', '#ffffff'], ['#9ad3f5', '#fff3a0'], ['#ffd97d', '#ff8fa8'], ['#b8e6a3', '#ffffff'], ['#cdb4f6', '#fff3a0']]);
      c.fillStyle = base;
      c.fill(outline);
      c.save();
      c.clip(outline);
      for (const dy of [-12, 10]) line(c, Array.from({ length: 11 }, (_, i) => [-25 + i * 5, dy + (i % 2 ? 4 : -4)]), deco, 3.5);
      for (let i = -2; i <= 2; i++) circle(c, i * 9, -1, 3, deco);
      c.restore();
    });
    hill(c, 630, 14, 70, 1, '#bfe39b');
    grass(c, r, 640, 705, 300, ['#7fbd52', '#a4d674'], 22);
    for (const [x, y, w, a] of [[600, 70, 52, 0.3], [530, 120, 34, -0.4], [655, 150, 40, 0.1], [90, 645, 56, -0.2], [160, 668, 40, 0.5], [545, 660, 50, 0.2], [622, 636, 62, -0.15], [676, 676, 38, 0.6], [345, 672, 36, -0.5], [40, 60, 34, 0.4], [668, 400, 34, -0.3]]) egg(x, y, w, a);
    emoji(c, '🐇', 460, 645, 72);
    emoji(c, '🐰', 612, 190, 66, 0.15);
    emoji(c, '🐇', 250, 655, 52, -0.1);
    emoji(c, '🐣', 90, 140, 40);
    emoji(c, '🌷', 400, 50, 46, -0.1);
  },
  halloween(c, r) {
    sky(c, ['#240b46', '#4c1d7a', '#7b3b9e']);
    speckle(c, r, 600, ['#ffffff', '#e5ccffaa'], 2);
    for (let i = 0; i < 45; i++) sparkle(c, r() * SIZE, r() * SIZE, between(r, 3, 9), '#fff1b8');
    moon(c, 590, 100, 62, '#ffe9a3');
    for (const [x, y, s] of [[505, 150, 34], [655, 190, 28], [470, 60, 24]]) emoji(c, '🦇', x, y, s);
    hill(c, 610, 24, 100, 4, '#170825');
    for (const [x, y] of [[80, 622], [330, 636], [640, 610]]) {
      path(c, `M${x - 24} ${y + 40}V${y}Q${x} ${y - 32} ${x + 24} ${y}V${y + 40}Z`, '#6d6680');
      path(c, `M${x - 10} ${y + 2}H${x + 10}M${x} ${y - 8}V${y + 18}`, '#2e2940', 4);
    }
    ghost(c, 605, 530, 80, 0.12);
    ghost(c, 655, 290, 48, -0.15);
    ghost(c, 90, 90, 56, 0.2);
    ghost(c, 420, 55, 38, -0.1);
    emoji(c, '🧟', 495, 642, 82);
    emoji(c, '🧟‍♀️', 190, 650, 70);
    for (const [x, y, s, a] of [[560, 676, 46, 0.2], [270, 680, 38, -0.3], [40, 676, 36, 0.3], [665, 668, 34, -0.2], [32, 330, 30, 0.4]]) emoji(c, '💀', x, y, s, a);
    emoji(c, '🎃', 405, 668, 50);
    emoji(c, '🎃', 628, 650, 54);
  },
  carnevale(c, r) {
    sky(c, ['#4b1e8f', '#c0367e', '#f78c3b']);
    for (let i = 0; i < 12; i++) shape(c, [[350, 350], [350 + Math.cos((i * TAU) / 12) * 600, 350 + Math.sin((i * TAU) / 12) * 600], [350 + Math.cos((i * TAU) / 12 + 0.25) * 600, 350 + Math.sin((i * TAU) / 12 + 0.25) * 600]], '#ffffff14');
    const bright = ['#ffe14d', '#38d6ff', '#7ed957', '#ff4d9d', '#ffffff', '#ff8a30'];
    confetti(c, r, 340, bright);
    for (let i = 0; i < 16; i++) {
      const x = r() * SIZE, y = r() * SIZE, turn = between(r, 12, 24);
      line(c, Array.from({ length: 30 }, (_, k) => [x + Math.sin(k / 2.2) * turn, y + k * 4.5]), pick(r, bright), 4);
    }
    garland(c, 6, 26, bright);
    mask(c, 575, 112, 96, 0.15, '#ffd23f', '#7b2cbf');
    mask(c, 90, 100, 66, -0.25, '#38d6ff', '#ffffff');
    mask(c, 350, 662, 58, 0.1, '#ff4d9d', '#ffe14d');
    float(c, 585, 628, 0.92, '#2a9d8f', '🤡');
    float(c, 112, 640, 0.76, '#e63973', '🎭');
    for (const [char, x, y] of [['🎉', 660, 250], ['🎊', 40, 400], ['🥳', 440, 60], ['🎺', 235, 668]]) emoji(c, char, x, y, 42, between(r, -0.3, 0.3));
  },
  fruttarossa(c, r) {
    sky(c, ['#fff3d6', '#ffe0e0']);
    for (let i = 0; i < SIZE; i += 70) {
      c.fillStyle = '#ffffff55';
      c.fillRect(i, 0, 35, SIZE);
    }
    const berry = (x, y, s, color, rotation) => at(c, x, y, rotation, s / 40, () => {
      for (const [dx, dy] of [[-9, 6], [10, 9], [0, -8]]) {
        circle(c, dx, dy, 12, color);
        circle(c, dx - 4, dy - 4, 3.5, '#ffffff77');
        if (color === '#34509c') star(c, dx + 2, dy + 2, 4.5, '#1c2c5c');
      }
    });
    const currant = (x, y, rotation) => at(c, x, y, rotation, 1, () => {
      path(c, 'M0-38Q8-6 2 34', '#5f8f3a', 3);
      for (let i = 0; i < 9; i++) {
        const bx = (i % 2 ? 11 : -11) * (1 - i / 14), by = -22 + i * 7;
        line(c, [[2, by - 6], [bx, by]], '#5f8f3a', 1.5);
        circle(c, bx, by, 7.5, '#e32636');
        circle(c, bx - 2.5, by - 2.5, 2, '#ffffffaa');
      }
    });
    scatter(r, 90, 28, (x, y, i) => {
      const a = (r() - 0.5) * 1.2;
      if (i % 4 === 0) emoji(c, '🍓', x, y, between(r, 46, 62), a);
      else if (i % 4 === 1) emoji(c, '🍒', x, y, between(r, 46, 62), a);
      else if (i % 4 === 2) berry(x, y, between(r, 40, 54), '#34509c', a);
      else currant(x, y, a);
    });
    for (let i = 0; i < 60; i++) leaf(c, r() * SIZE, r() * SIZE, between(r, 10, 20), r() * TAU, '#6fae4488');
  },
  discoteca(c, r) {
    sky(c, ['#0f0524', '#2b0a4e', '#4a0d5c']);
    const beams = ['255,60,180', '60,200,255', '255,220,60', '110,255,140', '170,100,255'];
    for (let i = 0; i < 10; i++) {
      const end = r() * (SIZE + 300) - 150;
      shape(c, [[560, 130], [end, SIZE], [end + between(r, 60, 130), SIZE]], `rgba(${pick(r, beams)},0.16)`);
    }
    for (let i = 0; i < 60; i++) glow(c, r() * SIZE, r() * SIZE, between(r, 10, 45), pick(r, beams), 0.5);
    line(c, [[560, 0], [560, 40]], '#d8d8e8', 3);
    c.save();
    c.beginPath();
    c.arc(560, 130, 92, 0, TAU);
    c.clip();
    for (let y = 36; y < 226; y += 15) {
      for (let x = 466; x < 656; x += 15) {
        const shade = Math.max(0, 1 - Math.hypot(x - 530, y - 100) / 170);
        c.fillStyle = `hsl(${between(r, 200, 300)} ${between(r, 10, 45)}% ${25 + shade * 55 + r() * 15}%)`;
        c.fillRect(x, y, 13.5, 13.5);
      }
    }
    c.restore();
    for (const [x, y, s] of [[520, 92, 26], [602, 160, 18], [586, 76, 13]]) sparkle(c, x, y, s, '#ffffff');
    for (let i = 0; i < 70; i++) sparkle(c, r() * SIZE, r() * SIZE, between(r, 2, 8), '#ffffffcc');
    for (const [char, x, y, s, a] of [['🍹', 600, 640, 82, 0.1], ['🍸', 516, 668, 60, -0.15], ['🥂', 88, 650, 70, -0.1], ['🍾', 668, 548, 52, 0.4], ['🍷', 170, 676, 44, 0.1], ['🎶', 90, 90, 56, -0.2], ['🎵', 660, 330, 40, 0.2], ['🕺', 330, 655, 68, 0], ['💃', 408, 655, 68, 0]]) emoji(c, char, x, y, s, a);
  },
  cupcakes(c, r) {
    fill(c, '#ffe6ee');
    for (let x = 0; x < SIZE; x += 50) {
      c.fillStyle = '#ffffff66';
      c.fillRect(x, 0, 24, SIZE);
    }
    scatter(r, 116, 18, (x, y, i) => {
      if (i % 3 === 2) at(c, x, y, between(r, -0.3, 0.3), 30, () => path(c, HEART, pick(r, ['#ff8fb1', '#f46a94'])));
      else emoji(c, '🧁', x, y, between(r, 62, 78), between(r, -0.22, 0.22));
    });
    for (let i = 0; i < 150; i++) {
      const x = r() * SIZE, y = r() * SIZE, a = r() * TAU;
      line(c, [[x, y], [x + Math.cos(a) * 8, y + Math.sin(a) * 8]], pick(r, ['#ff6f91', '#6ec6ff', '#ffd23f', '#8ed081', '#b28dff']), 3.5);
    }
  },
  angioletti(c, r) {
    sky(c, ['#bfe0ff', '#f1f8ff', '#fff3e2']);
    glow(c, 560, 80, 260, '255,236,170', 0.8);
    for (let i = 0; i < 16; i++) cloud(c, r() * SIZE, r() * SIZE, between(r, 40, 80), '#ffffffcc');
    for (const x of [40, 190, 350, 520, 660]) cloud(c, x, 680, between(r, 70, 100), '#ffffff');
    for (const [x, y, s, a] of [[580, 120, 96, 0.1], [90, 80, 58, -0.15], [610, 600, 88, -0.1], [95, 640, 70, 0.12], [350, 668, 52, 0], [668, 350, 46, 0.2]]) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) leaf(c, x + side * (s * 0.42 + i * s * 0.07), y + i * s * 0.09 - s * 0.05, s * (0.62 - i * 0.08), side * (0.95 + i * 0.22), '#ffffff', '#c9d8ee');
      }
      emoji(c, '👼', x, y, s, a);
    }
    for (let i = 0; i < 70; i++) sparkle(c, r() * SIZE, r() * SIZE, between(r, 3, 10), pick(r, ['#ffd86b', '#ffffff']));
  },
  fuochi(c, r) {
    sky(c, ['#070b24', '#1b2352']);
    speckle(c, r, 300, ['#ffffff88'], 1.6);
    const burst = (x, y, radius, color) => {
      glow(c, x, y, radius * 1.1, color, 0.28);
      const n = 30;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n + r() * 0.12, len = radius * between(r, 0.72, 1);
        for (let k = 3; k <= 10; k++) {
          const t = k / 10;
          circle(c, x + Math.cos(a) * len * t, y + Math.sin(a) * len * t + t * t * radius * 0.16, 1 + t * 2.4, `rgba(${color},${0.3 + t * 0.7})`);
        }
      }
      circle(c, x, y, 5, '#fff');
    };
    const colors = ['255,90,120', '255,205,70', '90,210,255', '150,255,130', '200,130,255', '255,150,60'];
    for (const [x, y, radius] of [[565, 130, 120], [100, 100, 80], [390, 55, 55], [650, 390, 70], [590, 600, 100], [100, 610, 92], [335, 660, 56], [40, 330, 58]]) {
      burst(x, y, radius, pick(r, colors));
      burst(x, y, radius * 0.45, pick(r, colors));
    }
  },
  palloncini(c, r) {
    sky(c, ['#bfe8ff', '#fdf0f7']);
    confetti(c, r, 90, ['#ff6b81', '#ffd23f', '#5ec8f2', '#8ed081', '#b28dff']);
    scatter(r, 125, 55, (x, y) => {
      const color = pick(r, ['#ff4d6d', '#ffb703', '#219ebc', '#7ed957', '#9b5de5', '#ff7b54', '#ff8fc7']);
      const s = between(r, 32, 52), a = between(r, -0.2, 0.2);
      at(c, x, y, a, s / 40, () => {
        path(c, 'M0 44C-14 62 14 74 0 96', '#8a8a99', 1.4);
        ellipse(c, 0, 0, 32, 40, color);
        shape(c, [[0, 38], [-7, 48], [7, 48]], color);
        ellipse(c, -13, -17, 7, 13, '#ffffff77', 0.5);
      });
    });
  },
  pianeti(c, r) {
    sky(c, ['#050819', '#151a45']);
    blotches(c, r, 30, '110,60,170', 0.35, 170);
    blotches(c, r, 18, '40,110,170', 0.3, 150);
    speckle(c, r, 900, ['#ffffff', '#cfe0ffaa'], 2);
    const planet = (x, y, radius, light, dark, bands, ring) => {
      const g = c.createRadialGradient(x - radius * 0.4, y - radius * 0.4, radius * 0.1, x, y, radius * 1.1);
      g.addColorStop(0, light);
      g.addColorStop(1, dark);
      const half = (from, to) => {
        if (!ring) return;
        for (const [grow, width] of [[1.75, 0.2], [1.45, 0.09]]) {
          c.beginPath();
          c.ellipse(x, y, radius * grow, radius * grow * 0.3, -0.28, from, to);
          c.strokeStyle = ring;
          c.lineWidth = radius * width;
          c.stroke();
        }
      };
      half(Math.PI, TAU);
      circle(c, x, y, radius, g);
      if (bands) {
        c.save();
        c.beginPath();
        c.arc(x, y, radius, 0, TAU);
        c.clip();
        for (let i = -4; i <= 4; i++) ellipse(c, x, y + i * radius * 0.24, radius * 1.2, radius * between(r, 0.03, 0.09), bands, -0.12);
        c.restore();
      }
      half(0, Math.PI);
    };
    planet(560, 130, 68, '#ffe2a8', '#9c6b2f', '#b9803c66', '#e9d3a3cc');
    planet(110, 95, 36, '#a8e6ff', '#1b5f99');
    planet(615, 590, 78, '#ffc29a', '#8f2f1e', '#ffe0c055');
    planet(90, 625, 52, '#c7f29b', '#2f6b3a', '#eaffc844');
    planet(370, 670, 24, '#e8e8f0', '#6d6d82');
    planet(662, 330, 28, '#e0b8ff', '#5b2a8a', null, '#d9c2ffaa');
    planet(340, 45, 18, '#ffd0d0', '#a83a4a');
    emoji(c, '🚀', 440, 100, 52);
    emoji(c, '🛸', 240, 655, 46, -0.2);
  },
};
