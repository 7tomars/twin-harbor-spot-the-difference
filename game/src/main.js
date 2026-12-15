// Twin Harbor — Spot the Difference.
// Two code-painted pictures side by side; click every spot where they differ.
// Three levels, a countdown, hints, streaks and stars. No assets, no network:
// every scene is drawn by art.js and every sound is a WebAudio blip.

import { LEVELS, STAGE_W, STAGE_H } from './art.js';

const W = 1280;
const H = 720;
const PANEL_Y = 104;
const PANEL_L = 36;
const PANEL_R = W - 36 - STAGE_W;
const INK = '#173a5e';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title', // title | play | levelwin | gameover | champion
  level: 0,
  found: new Set(),
  mistakes: 0,
  hintsLeft: 3,
  hintUntil: 0,
  hintId: null,
  timeLeft: 0,
  score: 0,
  levelScore: 0,
  streak: 0,
  message: '',
  messageUntil: 0,
  marks: [], // transient click feedback {x,y,kind,until} in screen coords
  foundAt: new Map(), // diff id -> timestamp for ring pop animation
  lastTick: performance.now(),
  frozen: false,
};

// ------------------------------------------------------------ audio blips
let audio = null;
function blip(freq, dur = 0.12, type = 'sine', gain = 0.16, when = 0) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is a bonus, never a blocker */ }
}
const sfx = {
  found() { blip(880, 0.14); blip(1318, 0.2, 'sine', 0.14, 0.09); },
  miss() { blip(196, 0.18, 'triangle', 0.18); },
  hint() { blip(1174, 0.16, 'sine', 0.12); },
  win() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.24, 'sine', 0.15, i * 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => blip(f, 0.26, 'triangle', 0.15, i * 0.16)); },
  click() { blip(660, 0.07, 'sine', 0.1); },
};

// ------------------------------------------------------------ game flow
function level() { return LEVELS[state.level]; }
function remaining() { return level().diffs.length - state.found.size; }

function startLevel(index, keepScore = true) {
  state.level = index;
  state.found = new Set();
  state.foundAt = new Map();
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintId = null;
  state.streak = 0;
  state.levelScore = 0;
  if (!keepScore) state.score = 0;
  state.timeLeft = level().time;
  state.screen = 'play';
  say(`Level ${index + 1}: ${level().name} — find ${level().diffs.length} differences!`);
  announce(`${level().name}. Find ${level().diffs.length} differences.`);
}

function say(text, ms = 2600) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}
function announce(text) { if (statusEl) statusEl.textContent = text; }

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function stars() {
  if (state.mistakes === 0) return 3;
  if (state.mistakes <= 3) return 2;
  return 1;
}

function winLevel() {
  const bonus = Math.round(state.timeLeft) * 5;
  state.levelScore += bonus;
  state.score += state.levelScore;
  state.screen = state.level === LEVELS.length - 1 ? 'champion' : 'levelwin';
  sfx.win();
  announce(`Level complete. Score ${state.score}.`);
}

function clickScene(sx, sy, screenX, screenY) {
  if (state.screen !== 'play') return;
  const now = performance.now();
  let best = null;
  let bestDist = Infinity;
  for (const d of level().diffs) {
    if (state.found.has(d.id)) continue;
    const dist = Math.hypot(sx - d.x, sy - d.y);
    if (dist <= d.r && dist < bestDist) { best = d; bestDist = dist; }
  }
  if (best) {
    state.found.add(best.id);
    state.foundAt.set(best.id, now);
    state.streak += 1;
    const gained = 100 + (state.streak - 1) * 25;
    state.levelScore += gained;
    if (state.hintId === best.id) state.hintId = null;
    say(`${best.label}  +${gained}${state.streak > 1 ? `  (streak x${state.streak})` : ''}`);
    announce(`${best.label}. ${remaining()} left.`);
    sfx.found();
    if (remaining() === 0) winLevel();
  } else {
    state.mistakes += 1;
    state.streak = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.marks.push({ x: screenX, y: screenY, kind: 'miss', until: now + 650 });
    say('Not there — minus 5 seconds!');
    sfx.miss();
    if (state.timeLeft <= 0) gameOver();
  }
}

function gameOver() {
  state.screen = 'gameover';
  sfx.lose();
  announce('Time up.');
}

function useHint() {
  if (state.screen !== 'play' || state.hintsLeft <= 0) return;
  const left = level().diffs.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  const pick = left[Math.floor(Math.random() * left.length)];
  state.hintsLeft -= 1;
  state.hintId = pick.id;
  state.hintUntil = performance.now() + 1600;
  state.levelScore = Math.max(0, state.levelScore - 50);
  say('Hint used — watch the pulsing ring!  -50');
  sfx.hint();
}

// ------------------------------------------------------------ drawing UI
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, size, color = INK, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, label, fill, labelColor = '#ffffff') {
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  let size = Math.min(24, h * 0.46);
  ctx.font = `800 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  const tw = ctx.measureText(label).width;
  if (tw > w - 36) size = Math.floor(size * ((w - 36) / tw));
  text(label, x + w / 2, y + h / 2 + 1, size, labelColor, 'center');
  return { x, y, w, h };
}

const buttons = [];
function addButton(x, y, w, h, label, fill, action, labelColor) {
  buttons.push({ ...button(x, y, w, h, label, fill, labelColor), action });
}

function drawPanel(px, mutations, now) {
  // frame + drop shadow
  rr(px - 6, PANEL_Y - 6, STAGE_W + 12, STAGE_H + 12, 18);
  ctx.fillStyle = 'rgba(23,58,94,0.28)';
  ctx.fill();
  ctx.save();
  rr(px, PANEL_Y, STAGE_W, STAGE_H, 14);
  ctx.clip();
  ctx.translate(px, PANEL_Y);
  level().paint(ctx, mutations);
  // found markers on both pictures
  for (const d of level().diffs) {
    if (!state.found.has(d.id)) continue;
    const age = now - (state.foundAt.get(d.id) ?? 0);
    const pop = state.frozen ? 1 : Math.min(1, age / 260);
    const r = (d.r * 0.82) * (0.4 + 0.6 * pop);
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#06d6a0';
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(d.x, d.y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
    // check badge
    const bx = d.x + r * 0.72, by = d.y - r * 0.72;
    ctx.beginPath();
    ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#06d6a0';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 6, by);
    ctx.lineTo(bx - 1.5, by + 5);
    ctx.lineTo(bx + 7, by - 5);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // hint pulse
  if (state.hintId && now < state.hintUntil) {
    const d = level().diffs.find((v) => v.id === state.hintId);
    if (d) {
      const pulse = 1 + Math.sin(now / 90) * 0.16;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * pulse, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffd60a';
      ctx.setLineDash([14, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
  rr(px, PANEL_Y, STAGE_W, STAGE_H, 14);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawPlay(now) {
  // header
  text('TWIN HARBOR', 36, 40, 34, '#ffffff');
  text('spot the difference', 38, 72, 19, '#bfe9ff', 'left', 700);
  text(`LEVEL ${state.level + 1} · ${level().name.toUpperCase()}`, W / 2, 38, 27, '#ffffff', 'center');
  // progress dots
  const total = level().diffs.length;
  const dotGap = 30;
  const startX = W / 2 - ((total - 1) * dotGap) / 2;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(startX + i * dotGap, 74, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#06d6a0' : 'rgba(255,255,255,0.35)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    if (i < state.found.size) {
      ctx.beginPath();
      ctx.moveTo(startX + i * dotGap - 4.5, 74);
      ctx.lineTo(startX + i * dotGap - 1, 78);
      ctx.lineTo(startX + i * dotGap + 5, 69.5);
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  const lowTime = state.timeLeft <= 30 && state.screen === 'play';
  text(`⏱ ${fmtTime(state.timeLeft)}`, W - 36, 38, 32, lowTime ? '#ff8fab' : '#ffffff', 'right');
  const shownScore = state.score + (state.screen === 'play' ? state.levelScore : 0);
  text(`SCORE ${shownScore}`, W - 36, 72, 20, '#ffe45e', 'right', 700);

  const all = new Set(level().diffs.map((d) => d.id));
  drawPanel(PANEL_L, new Set(), now);
  drawPanel(PANEL_R, all, now);
  text('ORIGINAL', PANEL_L + STAGE_W / 2, PANEL_Y - 22, 17, '#bfe9ff', 'center', 700);
  text('CHANGED', PANEL_R + STAGE_W / 2, PANEL_Y - 22, 17, '#ffd60a', 'center', 700);

  // footer: remaining counter + controls
  const left = remaining();
  rr(36, 624, 430, 64, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text(left === 0 ? '🎉 ALL FOUND!' : `🔍 ${left} difference${left === 1 ? '' : 's'} left`,
    251, 657, 30, left === 0 ? '#06a87e' : INK, 'center');
  if (state.screen === 'play') {
    addButton(492, 624, 220, 64, `💡 HINT ×${state.hintsLeft}`,
      state.hintsLeft > 0 ? '#ffb703' : '#8d99ae', useHint, INK);
    addButton(736, 624, 220, 64, '↻ RESTART', '#118ab2',
      () => { sfx.click(); startLevel(state.level); });
    addButton(980, 624, 264, 64, '☰ MENU', '#9b5de5',
      () => { sfx.click(); state.screen = 'title'; });
  }
  if (now < state.messageUntil && state.message) {
    text(state.message, W / 2, 612, 22, '#ffffff', 'center', 700);
  }
  // miss marks
  for (const mk of state.marks) {
    if (now > mk.until) continue;
    const a = Math.min(1, (mk.until - now) / 300);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ef476f';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mk.x - 16, mk.y - 16); ctx.lineTo(mk.x + 16, mk.y + 16);
    ctx.moveTo(mk.x + 16, mk.y - 16); ctx.lineTo(mk.x - 16, mk.y + 16);
    ctx.stroke();
    ctx.restore();
  }
}

function overlayCard(title, lines, btnLabel, action, accent = '#06d6a0') {
  ctx.fillStyle = 'rgba(10,32,54,0.62)';
  ctx.fillRect(0, 0, W, H);
  const cw = 620, ch = 400, cx = (W - cw) / 2, cy = (H - ch) / 2;
  rr(cx, cy + 8, cw, ch, 28);
  ctx.fillStyle = 'rgba(23,58,94,0.35)';
  ctx.fill();
  rr(cx, cy, cw, ch, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text(title, W / 2, cy + 66, 46, INK, 'center');
  lines.forEach((ln, i) => text(ln, W / 2, cy + 128 + i * 40, 25, '#33526e', 'center', 700));
  addButton(W / 2 - 150, cy + ch - 96, 300, 64, btnLabel, accent, action);
}

function drawStars(cx, cy, n) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 84;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 ? 17 : 38;
      const px = x + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < n ? '#ffd60a' : '#dbe4ee';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawTitle(now) {
  // preview panels behind the card
  state.level = 0;
  const all = new Set(level().diffs.map((d) => d.id));
  drawPanel(PANEL_L, new Set(), now);
  drawPanel(PANEL_R, all, now);
  ctx.fillStyle = 'rgba(10,32,54,0.45)';
  ctx.fillRect(0, 0, W, H);
  const cw = 680, ch = 470, cx = (W - cw) / 2, cy = (H - ch) / 2;
  rr(cx, cy + 8, cw, ch, 30);
  ctx.fillStyle = 'rgba(23,58,94,0.35)';
  ctx.fill();
  rr(cx, cy, cw, ch, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text('🔍 TWIN HARBOR', W / 2, cy + 74, 58, INK, 'center');
  text('SPOT THE DIFFERENCE', W / 2, cy + 126, 30, '#118ab2', 'center');
  text('Two pictures look the same… but they are not!', W / 2, cy + 178, 24, '#33526e', 'center', 700);
  text('Click every spot that changed. Beat the clock,', W / 2, cy + 212, 24, '#33526e', 'center', 700);
  text('chain streaks, and clear all 3 scenes.', W / 2, cy + 246, 24, '#33526e', 'center', 700);
  text('Wrong click: −5 seconds · Hint: −50 points', W / 2, cy + 292, 21, '#8d6e00', 'center', 700);
  addButton(W / 2 - 160, cy + ch - 108, 320, 72, '▶  PLAY', '#06d6a0',
    () => { sfx.click(); startLevel(0, false); });
}

function draw(now) {
  buttons.length = 0;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b4f7c');
  bg.addColorStop(1, '#073a5e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // subtle backdrop bubbles
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 14; i++) {
    const x = (i * 173) % W;
    const y = (i * 211) % H;
    ctx.beginPath();
    ctx.arc(x, y, 26 + (i % 4) * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.screen === 'title') { drawTitle(now); return; }
  drawPlay(now);
  if (state.screen === 'levelwin') {
    overlayCard('🎉 LEVEL CLEAR!', [
      `${level().name} solved with ${fmtTime(state.timeLeft)} to spare`,
      `Mistakes: ${state.mistakes} · Level score: ${state.levelScore}`,
      `Total score: ${state.score}`,
    ], `NEXT: ${LEVELS[state.level + 1].name.toUpperCase()} ▶`,
    () => { sfx.click(); startLevel(state.level + 1); });
    drawStars(W / 2, (H - 400) / 2 + 268, stars());
  } else if (state.screen === 'champion') {
    overlayCard('🏆 CHAMPION!', [
      'You cleared Harbor, Market and Garden!',
      `Final score: ${state.score}`,
      'Sharp eyes — the harbor is yours.',
    ], '▶  PLAY AGAIN', () => { sfx.click(); startLevel(0, false); }, '#ffb703');
    drawStars(W / 2, (H - 400) / 2 + 268, stars());
  } else if (state.screen === 'gameover') {
    overlayCard('⏰ TIME UP!', [
      `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden in ${level().name}.`,
      `Found ${state.found.size} of ${level().diffs.length} · Score: ${state.score + state.levelScore}`,
      'The pictures win this round…',
    ], '↻  TRY AGAIN', () => { sfx.click(); startLevel(state.level); }, '#ef476f');
  }
}

// ------------------------------------------------------------ input
function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointerdown', (ev) => {
  const { x, y } = toLogical(ev);
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (state.screen !== 'play') return;
  for (const px of [PANEL_L, PANEL_R]) {
    if (x >= px && x <= px + STAGE_W && y >= PANEL_Y && y <= PANEL_Y + STAGE_H) {
      clickScene(x - px, y - PANEL_Y, x, y);
      return;
    }
  }
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'r' && state.screen === 'play') startLevel(state.level);
  else if (k === 'enter' || k === ' ') {
    if (state.screen === 'title') startLevel(0, false);
    else if (state.screen === 'levelwin') startLevel(state.level + 1);
    else if (state.screen === 'champion') startLevel(0, false);
    else if (state.screen === 'gameover') startLevel(state.level);
  }
});

// ------------------------------------------------------------ sizing + loop
function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function frame(now) {
  const dt = Math.min(0.1, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (!state.frozen && state.screen === 'play') {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      gameOver();
    }
  }
  state.marks = state.marks.filter((mk) => now <= mk.until);
  draw(now);
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ screenshot mode
// ?shot=play|market|garden|win freezes a mid-game moment for the dossier
// screenshots: markers on found differences, several still hidden, and the
// remaining counter on show, exactly as a player would see it.
if (shot) {
  state.frozen = true;
  const setups = {
    play: { level: 0, found: 3, time: 132, score: 0, levelScore: 350 },
    market: { level: 1, found: 4, time: 158, score: 775, levelScore: 350 },
    garden: { level: 2, found: 3, time: 201, score: 1625, levelScore: 350 },
    win: { level: 0, found: 8, time: 74, score: 1220, levelScore: 1220 },
  };
  const s = setups[shot] ?? setups.play;
  startLevel(s.level, false);
  state.timeLeft = s.time;
  state.levelScore = s.levelScore;
  state.score = s.score;
  level().diffs.slice(0, s.found).forEach((d) => {
    state.found.add(d.id);
    state.foundAt.set(d.id, performance.now() - 1000);
  });
  state.message = '';
  state.messageUntil = 0;
  if (shot === 'win') {
    state.screen = 'levelwin';
  }
}

requestAnimationFrame(frame);
