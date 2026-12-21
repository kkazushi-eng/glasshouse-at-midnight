// The Glasshouse at Midnight — browser shell.
// Owns canvas, input, overlays, timer, save and sound cues; all puzzle
// truth lives in logic.js and all painting in art.js.

import {
  ROOMS, ITEMS, newGame, move, examine, take, useOn, turnValve,
  enterCode, pressMoon, objective, nextStep, hint, grade, formatTime,
  serialize, deserialize, has,
} from './logic.js';
import { W, H, SCENE_TOP, SCENE_BOTTOM, HOTSPOTS, drawRoom, drawItemIcon, drawMoon, rr } from './art.js';
import { play, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const SAVE_KEY = 'glasshouse-at-midnight-save-v1';
const BEST_KEY = 'glasshouse-at-midnight-best-v1';

let state = newGame();
let screen = 'title';            // title | play | ending
let overlay = null;              // null | code | dial | journal | help | pause
let narration = 'Rain on glass, lamplight on leaves. The gate is locked, and midnight is coming.';
let hover = null;                // hotspot under cursor
let mouse = { x: 0, y: 0 };
let codeEntry = '';
let hintTier = -1;
let hintStep = null;
let fade = 0;
let particles = [];
let best = null;
try { best = JSON.parse(localStorage.getItem(BEST_KEY) || 'null'); } catch { best = null; }
let savedGame = null;
try { savedGame = deserialize(localStorage.getItem(SAVE_KEY) || ''); } catch { savedGame = null; }
if (savedGame && savedGame.escaped) savedGame = null;

// --- screenshot states (?shot=cover|dial|tower|results&seed=1) -------------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  state.started = true;
  screen = 'play';
  if (shot === 'cover') {
    state.room = 0;
    state.flags.waterFlowing = true; state.flags.valveOiled = true;
    state.flags.chartRead = true; state.flags.glassRead = true;
    state.inventory = ['shears', 'prism'];
    state.elapsed = 214;
    narration = 'The fountain wakes, and something iron glints in the basin. The gate is still locked — but the house is helping now.';
  } else if (shot === 'dial') {
    state.room = 1;
    state.flags.ivyCut = true; state.flags.cabinetOpen = true; state.flags.glassRead = true;
    state.inventory = ['shears', 'prism'];
    state.moonProgress = ['half', 'crescent'];
    state.elapsed = 342;
    overlay = 'dial';
    narration = 'Behind the ivy: a brass dial set with four moons. The stained glass knew the order.';
  } else if (shot === 'tower') {
    state.room = 3;
    state.flags.domeOpen = true; state.flags.prismPlaced = true; state.flags.bloomed = true;
    state.flags.waterFlowing = true; state.flags.valveOiled = true; state.flags.crankTaken = true;
    state.inventory = ['shears'];
    state.elapsed = 527;
    narration = 'Moonlight, properly bent. The moonflower opens around a great iron key.';
  } else if (shot === 'results') {
    state.room = 0;
    state.flags.gateOpen = true; state.flags.waterFlowing = true; state.flags.valveOiled = true;
    state.flags.bloomed = true; state.flags.domeOpen = true; state.flags.prismPlaced = true;
    state.inventory = ['shears', 'ironKey'];
    state.elapsed = 486; state.hintsUsed = 1;
    state.escaped = true;
    screen = 'ending';
    narration = 'Out into the wet, wonderful night.';
  }
}

// --- layout constants --------------------------------------------------------
const TOP_BUTTONS = [
  { id: 'hint', label: 'Hint' },
  { id: 'journal', label: 'Journal' },
  { id: 'help', label: 'Help' },
  { id: 'sound', label: 'Sound' },
  { id: 'pause', label: 'Pause' },
];
const SLOT = 78, SLOT_Y = 640;
function slotRect(i) { return { x: 196 + i * (SLOT + 10), y: SLOT_Y, w: SLOT, h: 68 }; }
function topButtonRect(i) { return { x: 1280 - 16 - (TOP_BUTTONS.length - i) * 92, y: 10, w: 84, h: 36 }; }
const NAV_LEFT = { x: 14, y: 288, w: 52, h: 72 };
const NAV_RIGHT = { x: 1280 - 66, y: 288, w: 52, h: 72 };

function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
function roomId() { return ROOMS[state.room].id; }
function hotspotAt(p) {
  if (p.y < SCENE_TOP || p.y > SCENE_BOTTOM) return null;
  if (inRect(p, NAV_LEFT) || inRect(p, NAV_RIGHT)) return null;
  return HOTSPOTS[roomId()].find((h) => inRect(p, h)) || null;
}

function say(message) {
  narration = message;
  if (statusEl) statusEl.textContent = message;
}
function save() {
  if (shot) return;
  try {
    if (state.escaped) localStorage.removeItem(SAVE_KEY);
    else if (state.started) localStorage.setItem(SAVE_KEY, serialize(state));
  } catch { /* private mode: play on without saving */ }
}
function burst(x, y, colour = '#f4d35e', n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 150;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.9, colour });
  }
}
function apply(result, spot) {
  say(result.message);
  play(result.event);
  if (result.ok && spot && ['pickup', 'unlock', 'bloom', 'escape', 'snip', 'splash'].includes(result.event))
    burst(spot.x + spot.w / 2, spot.y + spot.h / 2, result.event === 'bloom' ? '#fff3cf' : '#f4d35e');
  if (state.escaped && screen === 'play') {
    screen = 'ending';
    const g = grade(state);
    if (!shot && (!best || g.score > best.score)) {
      best = { score: g.score, letter: g.letter, seconds: g.seconds };
      try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch { /* ignore */ }
    }
  }
  save();
}

function startGame(fresh) {
  if (fresh || !savedGame) { state = newGame(); }
  else state = savedGame;
  state.started = true;
  screen = 'play'; overlay = null; codeEntry = ''; hintTier = -1; hintStep = null;
  say(fresh || !savedGame
    ? 'The tour group left an hour ago. The gate clicked shut behind them — and behind you. Find the iron key before the storm takes the glass.'
    : `Welcome back to the ${ROOMS[state.room].name}. The rain never stopped.`);
  play('chime');
  save();
}

// --- input -------------------------------------------------------------------

function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointermove', (ev) => {
  mouse = canvasPoint(ev);
  hover = screen === 'play' && !overlay ? hotspotAt(mouse) : null;
  canvas.style.cursor = hover || overlayButtonAt(mouse) ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (ev) => {
  const p = canvasPoint(ev);
  mouse = p;
  if (screen === 'title') {
    if (inRect(p, titleButtons().start)) startGame(true);
    else if (savedGame && inRect(p, titleButtons().cont)) startGame(false);
    return;
  }
  if (screen === 'ending') {
    if (inRect(p, endingButton())) { savedGame = null; startGame(true); }
    return;
  }
  if (overlay) { clickOverlay(p); return; }

  for (let i = 0; i < TOP_BUTTONS.length; i++) {
    if (inRect(p, topButtonRect(i))) { topAction(TOP_BUTTONS[i].id); return; }
  }
  if (inRect(p, NAV_LEFT)) { apply(move(state, -1)); fade = 1; return; }
  if (inRect(p, NAV_RIGHT)) { apply(move(state, 1)); fade = 1; return; }

  for (let i = 0; i < 6; i++) {
    if (inRect(p, slotRect(i))) {
      const item = state.inventory[i];
      if (!item) return;
      if (state.selected === item) { state.selected = null; say(`${ITEMS[item].name} put away.`); play('click'); }
      else {
        state.selected = item;
        say(`${ITEMS[item].name} in hand. ${ITEMS[item].blurb} Now click where it belongs.`);
        play('click');
      }
      return;
    }
  }

  const spot = hotspotAt(p);
  if (!spot) {
    if (state.selected) { state.selected = null; say('You lower your hand and look around.'); play('click'); }
    return;
  }
  clickSpot(spot);
});

function clickSpot(spot) {
  const f = state.flags;
  if (spot.id === 'ivy' && f.ivyCut && !f.dialOpen) state.selected = null; // fall through to the dial
  if (state.selected) {
    const result = useOn(state, state.selected, spot.id);
    if (result.ok) state.selected = null; // job done; hand free for the next click
    apply(result, spot);
    return;
  }
  if (spot.id === 'cabinet' && !f.cabinetOpen) {
    overlay = 'code'; codeEntry = '';
    say(f.chartRead
      ? 'Three brass wheels. Monday, Wednesday, Friday… the chart is in your journal (J).'
      : 'Three brass wheels, each 0–9. Somebody in this house wrote numbers down.');
    play('rattle');
    return;
  }
  if (spot.id === 'ivy' && f.ivyCut && !f.dialOpen) {
    overlay = 'dial';
    say(f.glassRead
      ? 'Four moons. The stained glass in the Palm Court showed their order — it is in your journal (J).'
      : 'Four moons, and no obvious order. Perhaps the house has it painted somewhere.');
    play('click');
    return;
  }
  if (spot.id === 'valve' && f.valveOiled && !f.waterFlowing) { apply(turnValve(state), spot); return; }
  apply(take(state, spot.id), spot);
}

function topAction(id) {
  if (id === 'sound') {
    setMuted(!isMuted());
    say(isMuted() ? 'Sound off. Only the rain you imagine.' : 'Sound on: rain, lamplight, small brass noises.');
    if (!isMuted()) play('chime');
  } else if (id === 'journal') { overlay = 'journal'; play('click'); }
  else if (id === 'help') { overlay = 'help'; play('click'); }
  else if (id === 'pause') { overlay = 'pause'; play('click'); }
  else if (id === 'hint') {
    const step = nextStep(state);
    if (step !== hintStep) { hintStep = step; hintTier = 0; }
    else hintTier = Math.min(hintTier + 1, 2);
    state.hintsUsed++;
    say(`Hint ${hintTier + 1}/3: ${hint(state, hintTier)}  (each hint adds 45s to your graded time)`);
    play('chime');
    save();
  }
}

// --- overlays: geometry + clicks --------------------------------------------

function panelRect(w, h) { return { x: (W - w) / 2, y: (H - h) / 2, w, h }; }
function titleButtons() {
  return {
    start: { x: W / 2 - 230, y: 484, w: 210, h: 54 },
    cont: { x: W / 2 + 20, y: 484, w: 210, h: 54 },
  };
}
function endingButton() { return { x: W / 2 - 130, y: 484, w: 260, h: 52 }; }
function closeRect(panel) { return { x: panel.x + panel.w - 52, y: panel.y + 14, w: 38, h: 38 }; }

function codeButtons() {
  const panel = panelRect(430, 520);
  const buttons = [];
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✓'];
  labels.forEach((label, i) => {
    buttons.push({
      id: label,
      x: panel.x + 62 + (i % 3) * 106, y: panel.y + 196 + Math.floor(i / 3) * 72,
      w: 92, h: 60,
    });
  });
  return { panel, buttons };
}
function dialButtons() {
  const panel = panelRect(620, 440);
  const kinds = ['crescent', 'half', 'gibbous', 'full'];
  const buttons = kinds.map((kind, i) => ({
    id: kind, x: panel.x + 52 + i * 134, y: panel.y + 168, w: 118, h: 138,
  }));
  return { panel, buttons };
}
function overlayButtonAt(p) {
  if (screen === 'title') return inRect(p, titleButtons().start) || (savedGame && inRect(p, titleButtons().cont));
  if (screen === 'ending') return inRect(p, endingButton());
  if (!overlay) return TOP_BUTTONS.some((_, i) => inRect(p, topButtonRect(i)))
    || inRect(p, NAV_LEFT) || inRect(p, NAV_RIGHT)
    || state.inventory.some((_, i) => inRect(p, slotRect(i)));
  if (overlay === 'code') {
    const { panel, buttons } = codeButtons();
    return inRect(p, closeRect(panel)) || buttons.some((b) => inRect(p, b));
  }
  if (overlay === 'dial') {
    const { panel, buttons } = dialButtons();
    return inRect(p, closeRect(panel)) || buttons.some((b) => inRect(p, b));
  }
  const panel = panelRect(640, 500);
  return inRect(p, closeRect(panel)) || inRect(p, { x: W / 2 - 110, y: panel.y + panel.h - 76, w: 220, h: 50 });
}

function clickOverlay(p) {
  if (overlay === 'code') {
    const { panel, buttons } = codeButtons();
    if (inRect(p, closeRect(panel))) { overlay = null; play('click'); return; }
    const b = buttons.find((btn) => inRect(p, btn));
    if (!b) return;
    if (b.id === 'C') { codeEntry = ''; play('click'); }
    else if (b.id === '✓') submitCode();
    else if (codeEntry.length < 3) {
      codeEntry += b.id; play('click');
      if (codeEntry.length === 3) submitCode();
    }
    return;
  }
  if (overlay === 'dial') {
    const { panel, buttons } = dialButtons();
    if (inRect(p, closeRect(panel))) { overlay = null; play('click'); return; }
    const b = buttons.find((btn) => inRect(p, btn));
    if (!b) return;
    const result = pressMoon(state, b.id);
    apply(result, null);
    if (state.flags.dialOpen) overlay = null;
    return;
  }
  // journal / help / pause
  const panel = panelRect(640, 500);
  if (inRect(p, closeRect(panel))
    || inRect(p, { x: W / 2 - 110, y: panel.y + panel.h - 76, w: 220, h: 50 })) {
    overlay = null; play('click');
  }
}
function submitCode() {
  const result = enterCode(state, codeEntry);
  apply(result, null);
  codeEntry = '';
  if (state.flags.cabinetOpen) overlay = null;
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key;
  if (screen === 'title') {
    if (key === 'Enter' || key === ' ') startGame(!savedGame);
    return;
  }
  if (screen === 'ending') {
    if (key === 'Enter' || key === 'r' || key === 'R') { savedGame = null; startGame(true); }
    return;
  }
  if (overlay === 'code') {
    if (/^[0-9]$/.test(key) && codeEntry.length < 3) {
      codeEntry += key; play('click');
      if (codeEntry.length === 3) submitCode();
    } else if (key === 'Backspace') codeEntry = codeEntry.slice(0, -1);
    else if (key === 'Escape') overlay = null;
    return;
  }
  if (key === 'Escape') { overlay = overlay ? null : 'pause'; return; }
  if (overlay) return;
  if (key === 'ArrowLeft' || key === 'a' || key === 'A') { apply(move(state, -1)); fade = 1; }
  else if (key === 'ArrowRight' || key === 'd' || key === 'D') { apply(move(state, 1)); fade = 1; }
  else if (key === 'h' || key === 'H') topAction('help');
  else if (key === 'j' || key === 'J') topAction('journal');
  else if (key === 'p' || key === 'P') topAction('pause');
  else if (key === 'm' || key === 'M') topAction('sound');
  else if (/^[1-6]$/.test(key)) {
    const item = state.inventory[Number(key) - 1];
    if (item) {
      state.selected = state.selected === item ? null : item;
      say(state.selected ? `${ITEMS[item].name} in hand. Click where it belongs.` : `${ITEMS[item].name} put away.`);
      play('click');
    }
  }
});

// --- drawing -----------------------------------------------------------------

function text(str, x, y, { font = '20px Georgia, serif', colour = '#f0e6cf', align = 'left' } = {}) {
  ctx.font = font; ctx.fillStyle = colour; ctx.textAlign = align;
  ctx.fillText(str, x, y); ctx.textAlign = 'left';
}
function wrap(str, x, y, maxWidth, lineHeight, opts = {}) {
  ctx.font = opts.font || '20px Georgia, serif';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(line, x, yy, opts); line = word; yy += lineHeight;
    } else line = trial;
  }
  if (line) text(line, x, yy, opts);
  return yy;
}
function button(r, label, { fill = '#173f36', stroke = '#c9a24b', colour = '#f0e6cf', font = 'bold 19px Georgia, serif' } = {}) {
  const hot = inRect(mouse, r);
  ctx.fillStyle = hot ? '#1f5246' : fill;
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = hot ? 3 : 2; rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
  text(label, r.x + r.w / 2, r.y + r.h / 2 + 7, { font, colour, align: 'center' });
}

function drawTopBar() {
  ctx.fillStyle = '#0a201c'; ctx.fillRect(0, 0, W, SCENE_TOP);
  ctx.fillStyle = '#c9a24b'; ctx.fillRect(0, SCENE_TOP - 2, W, 2);
  text('✦', 20, 38, { font: '24px Georgia, serif', colour: '#f4d35e' });
  text(screen === 'title' ? 'The Glasshouse at Midnight' : ROOMS[state.room].name,
    52, 37, { font: 'bold 24px Georgia, serif' });
  if (screen !== 'title') {
    text(`⏱ ${formatTime(state.elapsed)}`, 330, 37, { font: 'bold 22px Georgia, serif', colour: '#a8d8c8' });
    if (state.hintsUsed) text(`hints ${state.hintsUsed}`, 452, 37, { font: '17px Georgia, serif', colour: '#c9b98a' });
  }
  TOP_BUTTONS.forEach((b, i) => {
    const label = b.id === 'sound' && isMuted() ? 'Muted' : b.label;
    button(topButtonRect(i), label, { font: 'bold 16px Georgia, serif', fill: '#102e28' });
  });
}

function drawNav(t) {
  for (const [r, arrow] of [[NAV_LEFT, '‹'], [NAV_RIGHT, '›']]) {
    const hot = inRect(mouse, r);
    ctx.save(); ctx.globalAlpha = hot ? 0.95 : 0.62;
    ctx.fillStyle = '#0a201c'; rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
    ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2; rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.stroke();
    text(arrow, r.x + r.w / 2, r.y + 52, { font: 'bold 44px Georgia, serif', colour: '#f4d35e', align: 'center' });
    ctx.restore();
  }
  // room dots + names under the scene edge
  ROOMS.forEach((room, i) => {
    const x = W / 2 - 132 + i * 88;
    ctx.fillStyle = i === state.room ? '#f4d35e' : 'rgba(240,230,207,0.4)';
    ctx.beginPath(); ctx.arc(x, SCENE_BOTTOM - 16, i === state.room ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    text(room.name.split(' ')[0], x, SCENE_BOTTOM - 28,
      { font: '13px Georgia, serif', colour: i === state.room ? '#f4d35e' : 'rgba(240,230,207,0.55)', align: 'center' });
  });
}

function drawHotspotHints(t) {
  for (const h of HOTSPOTS[roomId()]) {
    const isHover = hover && hover.id === h.id;
    if (isHover) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244,211,94,0.95)'; ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 26;
      rr(ctx, h.x + 4, h.y + 4, h.w - 8, h.h - 8, 16); ctx.stroke();
      ctx.restore();
      const label = state.selected
        ? `Use ${ITEMS[state.selected].name} on ${h.label.toLowerCase()}`
        : h.label;
      ctx.font = 'bold 18px Georgia, serif';
      const tw = ctx.measureText(label).width + 28;
      const lx = Math.min(Math.max(mouse.x - tw / 2, 10), W - tw - 10);
      const ly = Math.max(mouse.y - 52, SCENE_TOP + 8);
      ctx.fillStyle = 'rgba(8,26,22,0.92)'; rr(ctx, lx, ly, tw, 36, 10); ctx.fill();
      ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2; rr(ctx, lx, ly, tw, 36, 10); ctx.stroke();
      text(label, lx + tw / 2, ly + 24, { font: 'bold 18px Georgia, serif', colour: '#ffe9b0', align: 'center' });
    } else {
      // a soft glint so first-time players know the room is clickable
      const gx = h.x + h.w - 22, gy = h.y + 22;
      const pulse = 0.35 + Math.sin(t * 2.6 + h.x * 0.01) * 0.25;
      ctx.save(); ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      const r = 8;
      ctx.beginPath();
      ctx.moveTo(gx - r, gy); ctx.lineTo(gx + r, gy);
      ctx.moveTo(gx, gy - r); ctx.lineTo(gx, gy + r);
      ctx.stroke(); ctx.restore();
    }
  }
}

function drawBottom() {
  ctx.fillStyle = '#0a201c'; ctx.fillRect(0, SCENE_BOTTOM, W, H - SCENE_BOTTOM);
  ctx.fillStyle = '#c9a24b'; ctx.fillRect(0, SCENE_BOTTOM, W, 2);
  // objective + narration
  text('Objective:', 24, SCENE_BOTTOM + 30, { font: 'bold 17px Georgia, serif', colour: '#f4d35e' });
  text(objective(state), 128, SCENE_BOTTOM + 30, { font: 'italic 18px Georgia, serif', colour: '#d8e8dc' });
  wrap(narration, 24, SCENE_BOTTOM + 58, 1210, 23, { font: '19px Georgia, serif', colour: '#f0e6cf' });
  // inventory
  text('Pockets', 24, SLOT_Y + 30, { font: 'bold 19px Georgia, serif', colour: '#f4d35e' });
  text(state.selected ? `${ITEMS[state.selected].name} in hand — click where it belongs`
    : 'click an item to hold it', 24, SLOT_Y + 56, { font: '14px Georgia, serif', colour: '#a8c8b8' });
  for (let i = 0; i < 6; i++) {
    const r = slotRect(i);
    const item = state.inventory[i];
    ctx.fillStyle = item && state.selected === item ? '#2a5a48' : '#102e28';
    rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = item && state.selected === item ? '#f4d35e' : 'rgba(201,162,75,0.55)';
    ctx.lineWidth = item && state.selected === item ? 3.4 : 1.8;
    rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, r.x + r.w / 2, r.y + 30, 24, performance.now() / 1000);
      text(ITEMS[item].name.replace('Pruning ', '').replace('Small ', '').replace('Glass ', '').replace('Iron gate ', 'Gate ').replace('Winch ', ''),
        r.x + r.w / 2, r.y + 62, { font: '12.5px Georgia, serif', colour: '#e8dcc0', align: 'center' });
      text(String(i + 1), r.x + 12, r.y + 18, { font: '12px Georgia, serif', colour: 'rgba(240,230,207,0.55)' });
    }
  }
  text('← → rooms · J journal · H help · M sound', 760, SLOT_Y + 34,
    { font: '16px Georgia, serif', colour: '#8fb8a8' });
  if (best) text(`Best escape: ${best.letter} · ${formatTime(best.seconds)} · ${best.score}`,
    760, SLOT_Y + 60, { font: '15px Georgia, serif', colour: '#c9b98a' });
}

function dimPanel(panel, title) {
  ctx.fillStyle = 'rgba(4,14,12,0.72)'; ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  ctx.fillStyle = '#10281f'; rr(ctx, panel.x, panel.y, panel.w, panel.h, 20); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 3; rr(ctx, panel.x, panel.y, panel.w, panel.h, 20); ctx.stroke();
  text(title, panel.x + panel.w / 2, panel.y + 52, { font: 'bold 30px Georgia, serif', colour: '#ffe9b0', align: 'center' });
  button(closeRect(panel), '✕', { font: 'bold 19px Georgia, serif', fill: '#173f36' });
}

function drawOverlay(t) {
  if (overlay === 'code') {
    const { panel, buttons } = codeButtons();
    dimPanel(panel, 'The cabinet lock');
    text(state.flags.chartRead ? 'Monday · Wednesday · Friday' : 'Three numbers, written down somewhere in this house.',
      panel.x + panel.w / 2, panel.y + 92, { font: 'italic 18px Georgia, serif', colour: '#a8d8c8', align: 'center' });
    for (let i = 0; i < 3; i++) {
      const x = panel.x + panel.w / 2 - 96 + i * 68;
      ctx.fillStyle = '#0a201c'; rr(ctx, x, panel.y + 112, 56, 64, 10); ctx.fill();
      ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2.4; rr(ctx, x, panel.y + 112, 56, 64, 10); ctx.stroke();
      text(codeEntry[i] || '·', x + 28, panel.y + 156, { font: 'bold 38px Georgia, serif', colour: '#f4d35e', align: 'center' });
    }
    buttons.forEach((b) => button(b, b.id, { font: 'bold 26px Georgia, serif' }));
    return;
  }
  if (overlay === 'dial') {
    const { panel, buttons } = dialButtons();
    dimPanel(panel, 'The moon dial');
    text(state.flags.glassRead
      ? '“The moon keeps her own order” — your journal remembers it.'
      : 'Four moons. Their order is painted somewhere in the house.',
      panel.x + panel.w / 2, panel.y + 94, { font: 'italic 18px Georgia, serif', colour: '#a8d8c8', align: 'center' });
    buttons.forEach((b) => {
      const pressed = state.moonProgress.includes(b.id);
      ctx.fillStyle = pressed ? '#2a5a48' : (inRect(mouse, b) ? '#1f5246' : '#173f36');
      rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
      ctx.strokeStyle = pressed ? '#f4d35e' : '#c9a24b'; ctx.lineWidth = pressed ? 3.4 : 2;
      rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.stroke();
      drawMoon(ctx, b.id, b.x + b.w / 2, b.y + 56, 34);
      text(b.id[0].toUpperCase() + b.id.slice(1), b.x + b.w / 2, b.y + 118,
        { font: 'bold 19px Georgia, serif', colour: '#ffe9b0', align: 'center' });
    });
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < state.moonProgress.length ? '#f4d35e' : 'rgba(240,230,207,0.3)';
      ctx.beginPath(); ctx.arc(panel.x + panel.w / 2 - 54 + i * 36, panel.y + 356, 9, 0, Math.PI * 2); ctx.fill();
    }
    text('A wrong moon resets the dial — nothing worse.', panel.x + panel.w / 2, panel.y + 398,
      { font: 'italic 16px Georgia, serif', colour: '#8fb8a8', align: 'center' });
    return;
  }
  const panel = panelRect(640, 500);
  if (overlay === 'journal') {
    dimPanel(panel, 'Notebook');
    if (!state.journal.length) {
      wrap('Nothing yet. Examine the house — charts, glass, labels — and what matters will be written here.',
        panel.x + 48, panel.y + 120, panel.w - 96, 27, { font: '19px Georgia, serif', colour: '#d8e8dc' });
    } else {
      let y = panel.y + 108;
      for (const entry of state.journal.slice(-5)) {
        text(`✦ ${entry.title}`, panel.x + 48, y, { font: 'bold 20px Georgia, serif', colour: '#f4d35e' });
        y = wrap(entry.text, panel.x + 48, y + 27, panel.w - 96, 24, { font: '17.5px Georgia, serif', colour: '#e8e2d0' }) + 34;
      }
    }
  } else if (overlay === 'help' || overlay === 'pause') {
    dimPanel(panel, overlay === 'pause' ? 'Paused — the rain waits' : 'How to escape');
    const lines = [
      'Click anything that glints to examine or take it. Hover shows its name.',
      'Click an item in your pockets to hold it, then click where it belongs.',
      'Move between the four rooms with the side arrows, ← → or A / D.',
      'Clues you find are written in the Notebook (J). Stuck? Hint gives three',
      'tiers of help, from a nudge to the plain answer — each adds 45 seconds',
      'to your graded time. There are no dead ends and nothing can be lost.',
      '',
      'Keys: 1–6 hold an item · J journal · H help · P / Esc pause · M sound.',
      'Your escape is saved automatically; Continue picks it up where you left it.',
    ];
    lines.forEach((line, i) =>
      text(line, panel.x + 52, panel.y + 122 + i * 32, { font: '18.5px Georgia, serif', colour: '#e8e2d0' }));
  }
  button({ x: W / 2 - 110, y: panel.y + panel.h - 76, w: 220, h: 50 },
    overlay === 'pause' ? 'Resume' : 'Back to the glasshouse');
}

function drawTitle(t) {
  // the Palm Court behind glass, dimmed for the title card
  const keepRoom = state.room;
  state.room = 0;
  drawRoom(ctx, state, t);
  state.room = keepRoom;
  ctx.fillStyle = 'rgba(4,16,14,0.58)'; ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  const panel = { x: W / 2 - 400, y: 92, w: 800, h: 466 };
  ctx.fillStyle = 'rgba(10,32,28,0.88)'; rr(ctx, panel.x, panel.y, panel.w, panel.h, 24); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 3; rr(ctx, panel.x, panel.y, panel.w, panel.h, 24); ctx.stroke();
  text('✦  ✦  ✦', W / 2, panel.y + 52, { font: '20px Georgia, serif', colour: '#f4d35e', align: 'center' });
  text('The Glasshouse', W / 2, panel.y + 112, { font: 'bold 64px Georgia, serif', colour: '#ffe9b0', align: 'center' });
  text('at Midnight', W / 2, panel.y + 172, { font: 'italic bold 44px Georgia, serif', colour: '#a8d8c8', align: 'center' });
  const story = 'The last tour left an hour ago, and the iron gate clicked shut behind them — and behind you. '
    + 'Rain hammers the glass, the lamps burn low, and somewhere in this house of palms and orchids '
    + 'is the great iron key. The plants, as ever, know more than they say.';
  wrap(story, panel.x + 70, panel.y + 222, panel.w - 140, 28,
    { font: '19.5px Georgia, serif', colour: '#e8e2d0' });
  text('Click to examine · hold an item, then click where it belongs · ← → to wander',
    W / 2, panel.y + 356, { font: 'italic 17px Georgia, serif', colour: '#8fb8a8', align: 'center' });
  const b = titleButtons();
  if (savedGame) {
    button(b.start, 'New escape', { font: 'bold 22px Georgia, serif' });
    button(b.cont, 'Continue', { font: 'bold 22px Georgia, serif', fill: '#5a451e' });
  } else {
    button({ x: W / 2 - 150, y: 484, w: 300, h: 54 }, 'Begin the escape', { font: 'bold 23px Georgia, serif' });
    // keep the hit-rect in sync with what is drawn
    titleButtonsCache = { start: { x: W / 2 - 150, y: 484, w: 300, h: 54 }, cont: b.cont };
  }
  if (savedGame) titleButtonsCache = b;
  if (best) text(`Best escape so far: grade ${best.letter} · ${formatTime(best.seconds)} · score ${best.score}`,
    W / 2, panel.y + panel.h - 12, { font: '15px Georgia, serif', colour: '#c9b98a', align: 'center' });
}
let titleButtonsCache = null;
const baseTitleButtons = titleButtons;
// (titleButtons() above is the saved-game layout; the cache holds the drawn one)
function drawnTitleButtons() { return titleButtonsCache || baseTitleButtons(); }

function drawEnding(t) {
  drawRoom(ctx, state, t);
  ctx.fillStyle = 'rgba(4,16,14,0.45)'; ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  const g = grade(state);
  const panel = { x: W / 2 - 360, y: 96, w: 720, h: 462 };
  ctx.fillStyle = 'rgba(10,32,28,0.9)'; rr(ctx, panel.x, panel.y, panel.w, panel.h, 24); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 3; rr(ctx, panel.x, panel.y, panel.w, panel.h, 24); ctx.stroke();
  text('You are out.', W / 2, panel.y + 78, { font: 'bold 54px Georgia, serif', colour: '#ffe9b0', align: 'center' });
  wrap('The gate swings shut behind you with a sound like a book closing. '
    + 'Wet gravel, cold air, and behind the glass the lamps still burning for the orchids. '
    + 'Whatever the house was keeping, it can keep — you have the night.',
    panel.x + 64, panel.y + 124, panel.w - 128, 27, { font: '18.5px Georgia, serif', colour: '#e8e2d0' });
  // grade medallion
  const mx = panel.x + 150, my = panel.y + 316;
  ctx.fillStyle = '#5a451e'; ctx.beginPath(); ctx.arc(mx, my, 62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f4d35e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(mx, my, 62, 0, Math.PI * 2); ctx.stroke();
  text(g.letter, mx, my + 26, { font: 'bold 72px Georgia, serif', colour: '#ffe9b0', align: 'center' });
  const rows = [
    ['Escape time', formatTime(g.seconds)],
    ['Hints used', `${state.hintsUsed}  (+${formatTime(g.penalty)} graded)`],
    ['Score', String(g.score)],
  ];
  rows.forEach(([a, b], i) => {
    text(a, panel.x + 268, panel.y + 268 + i * 44, { font: '19px Georgia, serif', colour: '#a8d8c8' });
    text(b, panel.x + panel.w - 64, panel.y + 268 + i * 44,
      { font: 'bold 22px Georgia, serif', colour: '#ffe9b0', align: 'right' });
  });
  button(endingButton(), 'Escape again', { font: 'bold 22px Georgia, serif' });
}

// fix title click rects to match the drawn buttons
canvas.addEventListener('pointerdown', () => {}, true);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (screen === 'play' && !overlay && state.started && !state.escaped && !shot) state.elapsed += dt;
  if (shot && screen === 'play' && !overlay) state.elapsed += 0; // frozen for screenshots
  fade = Math.max(0, fade - dt * 2.4);
  particles = particles.filter((p) => (p.life -= dt) > 0);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; }

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#071a16'; ctx.fillRect(0, 0, W, H);
  if (screen === 'title') {
    drawTitle(t);
  } else if (screen === 'ending') {
    drawEnding(t);
  } else {
    drawRoom(ctx, state, t);
    drawNav(t);
    if (!overlay) drawHotspotHints(t);
    if (fade > 0) {
      ctx.fillStyle = `rgba(4,14,12,${fade * 0.85})`;
      ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
    }
  }
  drawTopBar();
  if (screen !== 'title') drawBottom();
  else {
    ctx.fillStyle = '#0a201c'; ctx.fillRect(0, SCENE_BOTTOM, W, H - SCENE_BOTTOM);
    ctx.fillStyle = '#c9a24b'; ctx.fillRect(0, SCENE_BOTTOM, W, 2);
    text('Four rooms · seven locks · one moonflower. A five-to-ten-minute escape.',
      W / 2, SCENE_BOTTOM + 52, { font: 'italic 19px Georgia, serif', colour: '#a8d8c8', align: 'center' });
    text('Progress saves automatically. Sound starts on your first click.',
      W / 2, SCENE_BOTTOM + 88, { font: '16px Georgia, serif', colour: '#8fb8a8', align: 'center' });
  }
  if (overlay && screen === 'play') drawOverlay(t);
  for (const p of particles) {
    ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 1.6);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

// Title buttons: the drawn rect depends on whether a save exists, so the
// first pointer handler is patched through this lookup at click time.
const originalTitleButtons = titleButtons;
titleButtons = function () { return drawnTitleButtons(); };

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();
say(narration);
requestAnimationFrame(frame);
