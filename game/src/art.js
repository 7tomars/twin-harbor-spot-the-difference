// Twin Harbor scene painters. Every picture is drawn with code on a 580x490
// stage. Each level painter takes a set of mutation ids: the left picture is
// painted with an empty set, the right picture with every mutation switched
// on, so the two panels differ exactly at the listed difference spots.

export const STAGE_W = 580;
export const STAGE_H = 490;

const INK = '#173a5e';

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function circ(g, x, y, r, fill, stroke = true) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
}

function poly(g, pts, fill, stroke = true) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = 3; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
}

function line(g, x1, y1, x2, y2, color, w = 3) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.lineWidth = w;
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.stroke();
}

function sky(g, top, bottom, horizon) {
  const grad = g.createLinearGradient(0, 0, 0, horizon);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, STAGE_W, horizon);
}

function sun(g, x, y, r) {
  g.save();
  g.strokeStyle = '#ffb703';
  g.lineWidth = 6;
  g.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8));
    g.lineTo(x + Math.cos(a) * (r + 22), y + Math.sin(a) * (r + 22));
    g.stroke();
  }
  g.restore();
  circ(g, x, y, r, '#ffd60a');
  circ(g, x - r * 0.35, y - r * 0.1, 3.5, INK, false);
  circ(g, x + r * 0.35, y - r * 0.1, 3.5, INK, false);
  g.beginPath();
  g.arc(x, y + r * 0.15, r * 0.45, 0.15 * Math.PI, 0.85 * Math.PI);
  g.lineWidth = 3.5;
  g.strokeStyle = INK;
  g.stroke();
}

function cloud(g, x, y, s = 1) {
  g.fillStyle = '#ffffff';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  const blobs = [[0, 0, 30], [-34, 8, 22], [34, 8, 24], [-12, -14, 24], [16, -12, 20]];
  for (const [dx, dy, r] of blobs) {
    g.beginPath();
    g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.ellipse(x, y + 14 * s, 58 * s, 16 * s, 0, 0, Math.PI);
  g.fill();
  g.beginPath();
  g.moveTo(x - 58 * s, y + 14 * s);
  g.lineTo(x + 58 * s, y + 14 * s);
  g.stroke();
}

function bird(g, x, y, s = 1) {
  g.beginPath();
  g.arc(x - 11 * s, y, 11 * s, Math.PI * 1.15, Math.PI * 1.95);
  g.arc(x + 11 * s, y, 11 * s, Math.PI * 1.05, Math.PI * 1.85);
  g.lineWidth = 3.5;
  g.strokeStyle = INK;
  g.lineCap = 'round';
  g.stroke();
}

function tree(g, x, y, s, apples) {
  g.fillStyle = '#8a5a2b';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  rr(g, x - 7 * s, y - 52 * s, 14 * s, 52 * s, 5 * s);
  g.fill(); g.stroke();
  const blobs = [[0, -95, 42], [-36, -70, 30], [36, -70, 30], [0, -62, 34]];
  for (const [dx, dy, r] of blobs) circ(g, x + dx * s, y + dy * s, r * s, '#2fb457');
  circ(g, x - 14 * s, y - 108 * s, 12 * s, '#57cc7a', false);
  if (apples) {
    const pts = [[-28, -84], [18, -96], [34, -64], [-8, -66], [-40, -58], [8, -118]];
    for (const [dx, dy] of pts) circ(g, x + dx * s, y + dy * s, 6 * s, '#ef476f');
  }
}

function house(g, x, y, w, h, wall, roof, litWindow) {
  // y is the ground line
  g.fillStyle = wall;
  g.strokeStyle = INK;
  g.lineWidth = 3;
  rr(g, x, y - h, w, h, 4);
  g.fill(); g.stroke();
  poly(g, [[x - 8, y - h], [x + w / 2, y - h - 38], [x + w + 8, y - h]], roof);
  // door
  g.fillStyle = '#7f4f24';
  rr(g, x + w / 2 - 11, y - 42, 22, 42, 9);
  g.fill(); g.stroke();
  circ(g, x + w / 2 + 5, y - 21, 3, '#ffd60a', false);
  // windows
  const win = (wx, wy, lit) => {
    g.fillStyle = lit ? '#ffe45e' : '#bfe9ff';
    rr(g, wx, wy, 20, 24, 3);
    g.fill(); g.stroke();
    line(g, wx + 10, wy, wx + 10, wy + 24, INK, 2);
    line(g, wx, wy + 12, wx + 20, wy + 12, INK, 2);
  };
  win(x + 9, y - h + 16, false);
  win(x + w - 29, y - h + 16, litWindow);
  if (h > 95) win(x + w / 2 - 10, y - h + 14, false);
}

function boat(g, x, y, s, sailColor, hullColor) {
  // mast + sails
  line(g, x, y - 8 * s, x, y - 96 * s, INK, 4 * s);
  poly(g, [[x + 4 * s, y - 94 * s], [x + 4 * s, y - 18 * s], [x + 52 * s, y - 18 * s]], sailColor);
  poly(g, [[x - 4 * s, y - 84 * s], [x - 4 * s, y - 18 * s], [x - 38 * s, y - 18 * s]], '#ffffff');
  poly(g, [[x, y - 96 * s], [x + 20 * s, y - 88 * s], [x, y - 80 * s]], '#ef476f');
  // hull
  poly(g, [[x - 58 * s, y - 10 * s], [x + 58 * s, y - 10 * s], [x + 40 * s, y + 20 * s], [x - 40 * s, y + 20 * s]], hullColor);
  line(g, x - 50 * s, y + 2 * s, x + 50 * s, y + 2 * s, '#ffffff', 4 * s);
  circ(g, x - 24 * s, y + 6 * s, 5 * s, '#ffffff', false);
  circ(g, x + 24 * s, y + 6 * s, 5 * s, '#ffffff', false);
}

function waves(g, y0, rows, color) {
  g.strokeStyle = color;
  g.lineWidth = 3.5;
  g.lineCap = 'round';
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * 34;
    for (let x = 18 + (r % 2) * 34; x < STAGE_W - 20; x += 72) {
      g.beginPath();
      g.arc(x, y, 16, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
    }
  }
}

// ---------------------------------------------------------------- level 1
function paintHarbor(g, m) {
  sky(g, '#6fd3ff', '#e3f7ff', 332);
  sun(g, 492, 68, 32);
  cloud(g, 108, 66, 0.95);
  if (!m.has('cloud-gone')) cloud(g, 302, 48, 0.8);
  cloud(g, 428, 128, 0.7);
  bird(g, 196, 112);
  bird(g, 152, 138, 0.8);
  if (m.has('bird-extra')) bird(g, 248, 92, 0.9);
  // mountains
  poly(g, [[-10, 332], [90, 196], [190, 332]], '#7b8fd4');
  poly(g, [[120, 332], [238, 172], [356, 332]], '#93a7e0');
  poly(g, [[214, 196], [238, 172], [262, 196], [248, 188], [238, 198], [228, 188]], '#ffffff', false);
  poly(g, [[330, 332], [428, 222], [520, 332]], '#7b8fd4');
  // water
  const wg = g.createLinearGradient(0, 332, 0, STAGE_H);
  wg.addColorStop(0, '#19b8c9');
  wg.addColorStop(1, '#0b7ea8');
  g.fillStyle = wg;
  g.fillRect(0, 332, STAGE_W, STAGE_H - 332);
  // shore strip
  g.fillStyle = '#ffe3a3';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 332);
  g.lineTo(392, 332);
  g.quadraticCurveTo(420, 352, 392, 366);
  g.lineTo(0, 366);
  g.closePath();
  g.fill(); g.stroke();
  // houses
  house(g, 26, 338, 76, 92, '#fff3d6', m.has('roof-purple') ? '#9b5de5' : '#ef476f', false);
  house(g, 118, 338, 84, 112, '#d8f3dc', '#f4842c', false);
  house(g, 218, 338, 76, 88, '#ffe0ec', '#118ab2', m.has('window-lit'));
  // chimney + smoke on middle house
  g.fillStyle = '#b08968';
  g.strokeStyle = INK;
  rr(g, 176, 196, 16, 30, 2);
  g.fill(); g.stroke();
  circ(g, 186, 182, 9, '#ffffff');
  circ(g, 196, 164, 12, '#ffffff');
  circ(g, 210, 144, 15, '#ffffff');
  // trees
  tree(g, 104, 344, 0.72, !m.has('apples-gone'));
  tree(g, 316, 344, 0.8, true);
  // bunting between houses
  g.beginPath();
  g.moveTo(102, 262);
  g.quadraticCurveTo(160, 292, 218, 262);
  g.lineWidth = 2.5;
  g.strokeStyle = INK;
  g.stroke();
  const flagCols = ['#ef476f', '#ffd60a', '#06d6a0', '#118ab2', '#f4842c'];
  for (let i = 0; i < 5; i++) {
    const t = 0.12 + i * 0.19;
    const x = 102 + (218 - 102) * t;
    const y = 262 + Math.sin(t * Math.PI) * 22;
    poly(g, [[x - 8, y], [x + 8, y], [x, y + 18]], flagCols[i]);
  }
  // lighthouse
  const lx = 498;
  poly(g, [[lx - 46, 368], [lx - 26, 336], [lx + 30, 336], [lx + 50, 368]], '#8d99ae');
  const stripe = m.has('lighthouse-teal') ? '#06d6a0' : '#ef476f';
  const bands = ['#ffffff', stripe, '#ffffff', stripe, '#ffffff'];
  for (let i = 0; i < 5; i++) {
    const yb = 338 - i * 30;
    const wBot = 30 - i * 2.4;
    const wTop = 30 - (i + 1) * 2.4;
    poly(g, [[lx - wBot, yb], [lx + wBot, yb], [lx + wTop, yb - 30], [lx - wTop, yb - 30]], bands[i]);
  }
  g.fillStyle = '#ffd60a';
  g.strokeStyle = INK;
  rr(g, lx - 15, 158, 30, 30, 4);
  g.fill(); g.stroke();
  poly(g, [[lx - 20, 160], [lx, 132], [lx + 20, 160]], '#173a5e');
  circ(g, lx, 173, 7, '#fff7ae', false);
  // boats
  boat(g, 128, 428, 0.72, '#ffffff', '#118ab2');
  boat(g, 308, 408, 1.0, m.has('sail-orange') ? '#f4842c' : '#ffffff', '#ef476f');
  boat(g, 452, 452, 0.58, '#ffe45e', '#06d6a0');
  // buoy
  const buoy = m.has('buoy-green') ? '#06d6a0' : '#ef476f';
  poly(g, [[382, 472], [398, 472], [394, 448], [386, 448]], buoy);
  circ(g, 390, 444, 6, '#ffd60a');
  waves(g, 386, 3, 'rgba(255,255,255,0.75)');
}

// ---------------------------------------------------------------- level 2
function stall(g, x, y, awningA, awningB, fruit, signShape) {
  // y = ground line, stall width 150
  g.fillStyle = '#a9713d';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  rr(g, x, y - 62, 150, 62, 4);
  g.fill(); g.stroke();
  line(g, x + 8, y - 62, x + 8, y - 128, INK, 5);
  line(g, x + 142, y - 62, x + 142, y - 128, INK, 5);
  // striped awning
  for (let i = 0; i < 6; i++) {
    poly(g, [
      [x - 8 + i * 27.6, y - 128],
      [x - 8 + (i + 1) * 27.6, y - 128],
      [x - 2 + (i + 1) * 27.6, y - 96],
      [x - 2 + i * 27.6, y - 96],
    ], i % 2 ? awningB : awningA);
  }
  // crates of fruit
  for (let c = 0; c < 3; c++) {
    const cx = x + 14 + c * 48;
    g.fillStyle = '#c98a4b';
    rr(g, cx, y - 92, 42, 30, 3);
    g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) circ(g, cx + 9 + i * 9, y - 94, 6.5, fruit);
    for (let i = 0; i < 3; i++) circ(g, cx + 13 + i * 9, y - 104, 6.5, fruit);
  }
  // hanging sign
  g.fillStyle = '#fff3d6';
  rr(g, x + 58, y - 152, 34, 26, 5);
  g.fill(); g.stroke();
  if (signShape === 'heart') {
    g.fillStyle = '#ef476f';
    g.beginPath();
    g.moveTo(x + 75, y - 130);
    g.bezierCurveTo(x + 58, y - 144, x + 68, y - 152, x + 75, y - 144);
    g.bezierCurveTo(x + 82, y - 152, x + 92, y - 144, x + 75, y - 130);
    g.fill();
  } else {
    g.fillStyle = '#ffb703';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 5 : 11;
      const px = x + 75 + Math.cos(a) * r;
      const py = y - 139 + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }
}

function paintMarket(g, m) {
  sky(g, '#ffd9a0', '#fff3d6', 340);
  sun(g, 66, 62, 28);
  cloud(g, 470, 58, 0.8);
  cloud(g, 250, 40, 0.65);
  // back buildings
  house(g, 8, 342, 96, 150, '#ffe0ec', '#9b5de5', false);
  house(g, 476, 342, 96, 138, '#d8f3dc', '#118ab2', false);
  // clock tower
  const tx = 290;
  g.fillStyle = '#f4e1c1';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  rr(g, tx - 42, 128, 84, 214, 5);
  g.fill(); g.stroke();
  poly(g, [[tx - 52, 130], [tx, 66], [tx + 52, 130]], '#ef476f');
  circ(g, tx, 58, 8, '#ffd60a');
  circ(g, tx, 176, 30, '#ffffff');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(g, tx + Math.cos(a) * 24, 176 + Math.sin(a) * 24, 2.4, INK, false);
  }
  const hourA = m.has('clock-changed') ? Math.PI * 0.85 : -Math.PI / 2;
  const minA = m.has('clock-changed') ? Math.PI * 0.3 : Math.PI / 6;
  line(g, tx, 176, tx + Math.cos(hourA) * 15, 176 + Math.sin(hourA) * 15, INK, 5);
  line(g, tx, 176, tx + Math.cos(minA) * 22, 176 + Math.sin(minA) * 22, INK, 3.5);
  circ(g, tx, 176, 4, '#ef476f', false);
  // tower door + window
  g.fillStyle = '#7f4f24';
  rr(g, tx - 14, 296, 28, 46, 12);
  g.fill(); g.stroke();
  g.fillStyle = '#bfe9ff';
  rr(g, tx - 11, 232, 22, 30, 10);
  g.fill(); g.stroke();
  // ground
  g.fillStyle = '#e8c39e';
  g.fillRect(0, 342, STAGE_W, STAGE_H - 342);
  g.strokeStyle = 'rgba(23,58,94,0.25)';
  g.lineWidth = 2.5;
  for (let r = 0; r < 4; r++) {
    g.beginPath();
    g.moveTo(0, 372 + r * 32);
    g.lineTo(STAGE_W, 372 + r * 32);
    g.stroke();
    for (let x = (r % 2) * 40; x < STAGE_W; x += 80) {
      g.beginPath();
      g.moveTo(x, 342 + r * 32);
      g.lineTo(x - 14, 374 + r * 32);
      g.stroke();
    }
  }
  line(g, 0, 342, STAGE_W, 342, INK, 3);
  // bunting across the top
  g.beginPath();
  g.moveTo(0, 96);
  g.quadraticCurveTo(290, 168, 580, 96);
  g.lineWidth = 2.5;
  g.strokeStyle = INK;
  g.stroke();
  const cols = ['#ef476f', '#ffd60a', '#06d6a0', '#118ab2', '#f4842c', '#9b5de5'];
  for (let i = 0; i < 11; i++) {
    const t = 0.05 + i * 0.09;
    const x = 580 * t;
    const y = 96 + Math.sin(t * Math.PI) * 62;
    const col = i === 5 && m.has('bunting-changed') ? '#173a5e' : cols[i % 6];
    poly(g, [[x - 10, y], [x + 10, y], [x, y + 24]], col);
  }
  // stalls
  stall(g, 18, 448, m.has('awning-teal') ? '#06d6a0' : '#ef476f', '#ffffff',
    m.has('fruit-oranges') ? '#f4842c' : '#ef476f', m.has('sign-heart') ? 'heart' : 'star');
  stall(g, 412, 448, '#118ab2', '#ffffff', '#ffd60a', 'star');
  // balloons left of tower
  const balloonCols = ['#ef476f', m.has('balloon-green') ? '#06d6a0' : '#9b5de5', '#ffd60a', '#118ab2'];
  const balloonPos = [[168, 196], [196, 172], [222, 198], [196, 224]];
  balloonPos.forEach(([x, y], i) => {
    g.beginPath();
    g.moveTo(196, 300);
    g.quadraticCurveTo(x, (y + 300) / 2, x, y + 24);
    g.lineWidth = 2;
    g.strokeStyle = INK;
    g.stroke();
    g.beginPath();
    g.ellipse(x, y, 19, 24, 0, 0, Math.PI * 2);
    g.fillStyle = balloonCols[i];
    g.fill();
    g.lineWidth = 3;
    g.stroke();
    circ(g, x - 6, y - 8, 5, 'rgba(255,255,255,0.65)', false);
  });
  // fountain center front
  const fx = 290;
  g.fillStyle = '#bfe9ff';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(fx, 448, 86, 24, 0, 0, Math.PI * 2);
  g.fill(); g.stroke();
  g.fillStyle = '#8d99ae';
  rr(g, fx - 10, 398, 20, 42, 4);
  g.fill(); g.stroke();
  g.beginPath();
  g.ellipse(fx, 398, 34, 10, 0, 0, Math.PI * 2);
  g.fillStyle = '#bfe9ff';
  g.fill(); g.stroke();
  const spray = m.has('fountain-pink') ? '#ff8fab' : '#4cc9f0';
  g.strokeStyle = spray;
  g.lineWidth = 4;
  g.lineCap = 'round';
  for (const dx of [-52, -26, 0, 26, 52]) {
    g.beginPath();
    g.moveTo(fx, 372);
    g.quadraticCurveTo(fx + dx * 0.7, 356, fx + dx, 442);
    g.stroke();
  }
  circ(g, fx, 368, 7, spray);
  // cat on a crate
  if (!m.has('cat-gone')) {
    const cx = 392, cy = 452;
    g.fillStyle = '#c98a4b';
    g.strokeStyle = INK;
    rr(g, cx - 24, cy - 26, 48, 26, 3);
    g.fill(); g.stroke();
    g.fillStyle = '#f4842c';
    g.beginPath();
    g.ellipse(cx, cy - 38, 20, 14, 0, 0, Math.PI * 2);
    g.fill(); g.stroke();
    circ(g, cx + 16, cy - 50, 11, '#f4842c');
    poly(g, [[cx + 8, cy - 58], [cx + 10, cy - 70], [cx + 16, cy - 60]], '#f4842c');
    poly(g, [[cx + 18, cy - 60], [cx + 24, cy - 70], [cx + 26, cy - 57]], '#f4842c');
    circ(g, cx + 13, cy - 51, 2, INK, false);
    circ(g, cx + 20, cy - 51, 2, INK, false);
    g.beginPath();
    g.arc(cx - 24, cy - 44, 12, Math.PI * 0.6, Math.PI * 1.7);
    g.lineWidth = 6;
    g.strokeStyle = '#f4842c';
    g.stroke();
  }
  // flower box on right house
  if (!m.has('flowers-gone')) {
    g.fillStyle = '#a9713d';
    g.strokeStyle = INK;
    rr(g, 538, 238, 30, 12, 3);
    g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) circ(g, 544 + i * 7, 234, 5.5, ['#ef476f', '#ffd60a', '#ff8fab', '#9b5de5'][i]);
  }
}

// ---------------------------------------------------------------- level 3
function duck(g, x, y, s) {
  g.fillStyle = '#ffffff';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(x, y, 24 * s, 15 * s, 0, 0, Math.PI * 2);
  g.fill(); g.stroke();
  circ(g, x + 18 * s, y - 14 * s, 11 * s, '#ffffff');
  poly(g, [[x + 27 * s, y - 16 * s], [x + 40 * s, y - 12 * s], [x + 27 * s, y - 8 * s]], '#f4842c');
  circ(g, x + 20 * s, y - 16 * s, 2.4 * s, INK, false);
  g.beginPath();
  g.ellipse(x - 4 * s, y - 2 * s, 13 * s, 8 * s, -0.3, 0, Math.PI * 2);
  g.fillStyle = '#e8f4ff';
  g.fill(); g.stroke();
  poly(g, [[x - 22 * s, y - 6 * s], [x - 34 * s, y - 16 * s], [x - 18 * s, y + 2 * s]], '#ffffff');
}

function lamp(g, x, y, lit) {
  line(g, x, y, x, y - 92, INK, 6);
  circ(g, x, y - 104, 15, lit ? '#ffe45e' : '#dbeafe');
  poly(g, [[x - 18, y - 112], [x, y - 132], [x + 18, y - 112]], '#173a5e');
  if (lit) {
    g.beginPath();
    g.arc(x, y - 104, 30, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,228,94,0.35)';
    g.fill();
  }
}

function paintGarden(g, m) {
  sky(g, '#7fdcff', '#eafff2', 300);
  sun(g, 84, 66, 30);
  if (!m.has('cloud-gone-3')) cloud(g, 330, 56, 0.85);
  cloud(g, 500, 104, 0.7);
  bird(g, 210, 96, 0.9);
  // kite
  const kx = 440, ky = 92;
  const kiteCol = m.has('kite-blue') ? '#118ab2' : '#ef476f';
  poly(g, [[kx, ky - 34], [kx + 26, ky], [kx, ky + 40], [kx - 26, ky]], kiteCol);
  poly(g, [[kx, ky - 34], [kx + 26, ky], [kx, ky]], '#ffd60a');
  g.beginPath();
  g.moveTo(kx, ky + 40);
  g.quadraticCurveTo(kx - 26, ky + 86, kx - 8, ky + 128);
  g.lineWidth = 2.5;
  g.strokeStyle = INK;
  g.stroke();
  for (let i = 0; i < 3; i++) {
    const px = kx - 14 + i * 4, py = ky + 62 + i * 26;
    poly(g, [[px - 9, py], [px + 9, py + 6], [px - 2, py + 12]], ['#06d6a0', '#ffd60a', '#9b5de5'][i]);
  }
  // distant hills + fence
  g.fillStyle = '#8fe3a8';
  g.beginPath();
  g.ellipse(120, 308, 220, 62, 0, Math.PI, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(470, 308, 220, 54, 0, Math.PI, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  for (let x = 6; x < STAGE_W; x += 34) {
    poly(g, [[x, 300], [x + 7, 288], [x + 14, 300], [x + 14, 326], [x, 326]], '#ffffff');
  }
  line(g, 0, 308, STAGE_W, 308, INK, 3);
  // lawn
  const lg = g.createLinearGradient(0, 300, 0, STAGE_H);
  lg.addColorStop(0, '#57cc7a');
  lg.addColorStop(1, '#2fb457');
  g.fillStyle = lg;
  g.fillRect(0, 326, STAGE_W, STAGE_H - 326);
  // path
  poly(g, [[252, 490], [292, 356], [322, 356], [386, 490]], '#ffe3a3');
  g.fillStyle = 'rgba(23,58,94,0.18)';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse(306 + i * 6, 386 + i * 24, 26 + i * 5, 7, 0, 0, Math.PI * 2);
    g.fill();
  }
  // big trees
  tree(g, 86, 392, 1.25, !m.has('apples-gone-3'));
  tree(g, 512, 386, 1.1, true);
  tree(g, 196, 352, 0.8, false);
  // flower beds
  const bed = (x, y, w, cols) => {
    g.fillStyle = '#7f4f24';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(x, y, w, 20, 0, 0, Math.PI * 2);
    g.fill(); g.stroke();
    for (let i = 0; i < 14; i++) {
      const fx = x - w + 12 + (i % 7) * ((w * 2 - 24) / 6);
      const fy = y - 8 + Math.floor(i / 7) * 15;
      circ(g, fx, fy, 6.5, cols[i % cols.length]);
      circ(g, fx, fy, 2.4, '#fff7ae', false);
    }
  };
  bed(120, 452, 92, m.has('flowers-blue') ? ['#118ab2', '#4cc9f0', '#9b5de5'] : ['#ef476f', '#ff8fab', '#ffd60a']);
  bed(478, 456, 84, ['#ffd60a', '#f4842c', '#ef476f']);
  // pond with ducks
  g.fillStyle = '#4cc9f0';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(300, 452, 108, 34, 0, 0, Math.PI * 2);
  g.fill(); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 3;
  for (const [x, y] of [[238, 466], [352, 470], [300, 478]]) {
    g.beginPath();
    g.arc(x, y, 14, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
  }
  duck(g, 262, 446, 0.9);
  if (!m.has('duck-gone')) duck(g, 338, 458, 0.75);
  // lily pads
  circ(g, 222, 440, 11, '#2fb457');
  circ(g, 378, 438, 9, '#2fb457');
  circ(g, 222, 436, 5, '#ff8fab');
  // bench
  const benchCol = m.has('bench-purple') ? '#9b5de5' : '#a9713d';
  g.fillStyle = benchCol;
  g.strokeStyle = INK;
  g.lineWidth = 3;
  rr(g, 398, 372, 86, 12, 4); g.fill(); g.stroke();
  rr(g, 398, 344, 86, 11, 4); g.fill(); g.stroke();
  rr(g, 398, 358, 86, 11, 4); g.fill(); g.stroke();
  line(g, 408, 384, 408, 404, INK, 6);
  line(g, 474, 384, 474, 404, INK, 6);
  // lamps
  lamp(g, 168, 420, m.has('lamp-lit'));
  lamp(g, 452, 336, false);
  // picnic blanket + basket
  poly(g, [[36, 486], [96, 452], [168, 452], [196, 486]], '#ef476f');
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 4;
  for (let i = 0; i < 3; i++) line(g, 62 + i * 34, 486, 112 + i * 26, 452, 'rgba(255,255,255,0.75)', 4);
  if (!m.has('basket-gone')) {
    g.fillStyle = '#c98a4b';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    rr(g, 104, 442, 44, 30, 5);
    g.fill(); g.stroke();
    g.beginPath();
    g.arc(126, 442, 18, Math.PI, Math.PI * 2);
    g.lineWidth = 5;
    g.strokeStyle = '#a9713d';
    g.stroke();
    circ(g, 114, 440, 7, '#ef476f');
    circ(g, 132, 438, 7, '#ffd60a');
  }
  // butterflies
  const butterfly = (x, y, col) => {
    g.fillStyle = col;
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(x - 10, y - 6, 11, 8, -0.6, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(x + 10, y - 6, 11, 8, 0.6, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(x - 8, y + 7, 8, 6, 0.6, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(x + 8, y + 7, 8, 6, -0.6, 0, Math.PI * 2); g.fill(); g.stroke();
    line(g, x, y - 10, x, y + 12, INK, 4);
  };
  butterfly(238, 300, '#9b5de5');
  if (m.has('butterfly-extra')) butterfly(150, 262, '#f4842c');
  // mushroom by the path
  if (m.has('mushroom-extra')) {
    g.fillStyle = '#fff3d6';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    rr(g, 402, 452, 16, 22, 5);
    g.fill(); g.stroke();
    g.beginPath();
    g.arc(410, 454, 24, Math.PI, Math.PI * 2);
    g.closePath();
    g.fillStyle = '#ef476f';
    g.fill(); g.stroke();
    circ(g, 398, 442, 4.5, '#ffffff', false);
    circ(g, 416, 438, 5.5, '#ffffff', false);
    circ(g, 410, 448, 3.5, '#ffffff', false);
  }
}

// ---------------------------------------------------------------- levels
export const LEVELS = [
  {
    name: 'Harbor Morning',
    time: 180,
    paint: paintHarbor,
    diffs: [
      { id: 'cloud-gone', x: 302, y: 48, r: 44, label: 'A cloud vanished' },
      { id: 'bird-extra', x: 248, y: 92, r: 32, label: 'An extra bird appeared' },
      { id: 'roof-purple', x: 64, y: 238, r: 42, label: 'The cottage roof turned purple' },
      { id: 'window-lit', x: 264, y: 266, r: 30, label: 'A window lit up' },
      { id: 'apples-gone', x: 104, y: 282, r: 40, label: 'The apples are gone' },
      { id: 'lighthouse-teal', x: 498, y: 262, r: 46, label: 'Lighthouse stripes turned teal' },
      { id: 'sail-orange', x: 330, y: 366, r: 46, label: 'The big sail turned orange' },
      { id: 'buoy-green', x: 390, y: 458, r: 32, label: 'The buoy turned green' },
    ],
  },
  {
    name: 'Market Square',
    time: 210,
    paint: paintMarket,
    diffs: [
      { id: 'bunting-changed', x: 290, y: 158, r: 34, label: 'The middle bunting flag went dark' },
      { id: 'clock-changed', x: 290, y: 176, r: 38, label: 'The clock shows a new time' },
      { id: 'balloon-green', x: 196, y: 172, r: 34, label: 'A balloon turned green' },
      { id: 'sign-heart', x: 93, y: 309, r: 32, label: 'The stall sign became a heart' },
      { id: 'awning-teal', x: 93, y: 336, r: 52, label: 'The awning turned teal' },
      { id: 'fruit-oranges', x: 93, y: 358, r: 48, label: 'Apples became oranges' },
      { id: 'flowers-gone', x: 553, y: 238, r: 30, label: 'The flower box vanished' },
      { id: 'fountain-pink', x: 290, y: 404, r: 52, label: 'The fountain spray turned pink' },
      { id: 'cat-gone', x: 392, y: 418, r: 40, label: 'The cat wandered off' },
    ],
  },
  {
    name: 'Garden Park',
    time: 240,
    paint: paintGarden,
    diffs: [
      { id: 'cloud-gone-3', x: 330, y: 56, r: 46, label: 'A cloud vanished' },
      { id: 'kite-blue', x: 440, y: 92, r: 42, label: 'The kite turned blue' },
      { id: 'butterfly-extra', x: 150, y: 262, r: 34, label: 'An extra butterfly appeared' },
      { id: 'apples-gone-3', x: 86, y: 278, r: 52, label: 'The big tree lost its apples' },
      { id: 'lamp-lit', x: 168, y: 316, r: 36, label: 'A lamp switched on' },
      { id: 'bench-purple', x: 441, y: 366, r: 50, label: 'The bench turned purple' },
      { id: 'basket-gone', x: 126, y: 454, r: 40, label: 'The picnic basket vanished' },
      { id: 'flowers-blue', x: 120, y: 452, r: 64, label: 'The flower bed turned blue' },
      { id: 'duck-gone', x: 338, y: 452, r: 40, label: 'A duck swam away' },
      { id: 'mushroom-extra', x: 410, y: 450, r: 36, label: 'A mushroom popped up' },
    ],
  },
];
