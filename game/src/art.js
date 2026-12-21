// Procedural illustration for The Glasshouse at Midnight.
// Every leaf, pane and raindrop is drawn in code — no images, no fonts
// beyond the system serif/sans the browser already has.

export const W = 1280, H = 720;
export const SCENE_TOP = 56, SCENE_BOTTOM = 572;

// Clickable regions per room, in scene coordinates. main.js hit-tests these
// (first match wins, so smaller/overlapping spots come first); the drawing
// functions below paint the objects inside the same rectangles.
export const HOTSPOTS = {
  palm: [
    { id: 'gate', label: 'Iron gate', x: 64, y: 168, w: 252, h: 372 },
    { id: 'stainedGlass', label: 'Stained-glass moons', x: 1052, y: 104, w: 172, h: 252 },
    { id: 'statue', label: 'Marble gardener', x: 872, y: 176, w: 164, h: 330 },
    { id: 'fountain', label: 'Fountain', x: 452, y: 352, w: 376, h: 188 },
    { id: 'palms', label: 'Old palms', x: 330, y: 110, w: 150, h: 400 },
  ],
  orchid: [
    { id: 'cabinet', label: 'Glass cabinet', x: 84, y: 184, w: 244, h: 330 },
    { id: 'ivy', label: 'Ivy curtain', x: 512, y: 132, w: 316, h: 392 },
    { id: 'orchids', label: 'Orchids', x: 892, y: 268, w: 322, h: 256 },
  ],
  shed: [
    { id: 'drawer', label: 'Locked drawer', x: 150, y: 438, w: 320, h: 88 },
    { id: 'chart', label: 'Watering chart', x: 612, y: 132, w: 212, h: 272 },
    { id: 'bench', label: 'Potting bench', x: 104, y: 318, w: 440, h: 214 },
    { id: 'sacks', label: 'Compost sacks', x: 908, y: 330, w: 300, h: 204 },
  ],
  tower: [
    { id: 'dome', label: 'Glass dome', x: 404, y: 62, w: 472, h: 176 },
    { id: 'valve', label: 'Valve wheel', x: 96, y: 292, w: 216, h: 240 },
    { id: 'winch', label: 'Dome winch', x: 404, y: 322, w: 236, h: 210 },
    { id: 'pedestal', label: 'Brass cradle', x: 706, y: 306, w: 186, h: 226 },
    { id: 'moonflower', label: 'Moonflower', x: 936, y: 282, w: 284, h: 252 },
  ],
};

// Deterministic pseudo-random from a seed, so rain and leaves are stable
// between frames (and screenshots) while still looking organic.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function grad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function glow(ctx, x, y, r, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// A leaf: a pointed ellipse rotated to `angle`, with a pale midrib.
function leaf(ctx, x, y, len, angle, colour) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.22, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.22, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,255,220,0.25)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len - 3, 0); ctx.stroke();
  ctx.restore();
}
function frond(ctx, x, y, len, angle, colour, sway) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle + sway);
  ctx.strokeStyle = colour; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.55, -len * 0.18, len, len * 0.22); ctx.stroke();
  for (let i = 1; i <= 9; i++) {
    const t = i / 10, px = len * t, py = -len * 0.18 * 2 * t * (1 - t) + len * 0.22 * t * t;
    leaf(ctx, px, py, len * 0.34 * (1 - t * 0.55), 0.75, colour);
    leaf(ctx, px, py, len * 0.34 * (1 - t * 0.55), -0.75 + 0.5, colour);
  }
  ctx.restore();
}
function pot(ctx, x, y, w, colour = '#9a5638') {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w * 0.84, y + w * 0.78); ctx.lineTo(x + w * 0.16, y + w * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,180,0.18)'; ctx.fillRect(x, y, w, w * 0.1);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x + w * 0.1, y + w * 0.52, w * 0.8, 3);
}
function flower(ctx, x, y, r, petal, centre) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ellipse(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, r * 0.38, petal);
  }
  ellipse(ctx, x, y, r * 0.34, r * 0.34, centre);
}

// The glasshouse shell shared by every room: arched panes, night sky,
// rain running down the glass, a tiled floor catching the lamplight.
function shell(ctx, t, seed, tint, showMoon = true) {
  ctx.fillStyle = grad(ctx, 0, SCENE_TOP, 0, SCENE_BOTTOM - SCENE_TOP,
    [[0, '#0a2438'], [0.45, tint], [1, '#0d2f28']]);
  ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  // moon + far clouds (the Rain Tower has its own moon, in the dome)
  if (showMoon) {
    glow(ctx, 1090, 128, 150, 'rgba(210,230,255,0.9)', 0.5);
    ellipse(ctx, 1090, 128, 34, 34, '#e8f1fb');
    ellipse(ctx, 1078, 118, 7, 6, 'rgba(170,190,215,0.7)');
    ellipse(ctx, 1102, 140, 5, 4, 'rgba(170,190,215,0.7)');
  }
  const r = rng(seed);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 70; i++) { const x = r() * W, y = SCENE_TOP + r() * 240; ctx.fillRect(x, y, 1.8, 1.8); }
  // arched ribs
  ctx.strokeStyle = 'rgba(16,52,46,0.95)'; ctx.lineWidth = 13;
  for (let i = -1; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(128 + i * 256, 560, 330, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(201,162,75,0.35)'; ctx.lineWidth = 2;
  for (let i = -1; i < 6; i++) {
    ctx.beginPath(); ctx.arc(128 + i * 256, 560, 322, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
  // horizontal glazing bars
  ctx.strokeStyle = 'rgba(14,46,40,0.8)'; ctx.lineWidth = 7;
  for (const y of [210, 340]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // rain on glass: short bright runs, drifting down slowly
  const rr2 = rng(seed + 7);
  ctx.strokeStyle = 'rgba(190,225,255,0.4)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 90; i++) {
    const x = rr2() * W, base = SCENE_TOP + rr2() * 430;
    const y = SCENE_TOP + ((base - SCENE_TOP + t * (14 + rr2() * 22)) % 440);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 13 + rr2() * 16); ctx.stroke();
  }
  // floor
  ctx.fillStyle = grad(ctx, 0, 500, 0, 72, [[0, '#173f36'], [1, '#0a2620']]);
  ctx.fillRect(0, 500, W, SCENE_BOTTOM - 500);
  ctx.strokeStyle = 'rgba(201,162,75,0.16)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i++) {
    ctx.beginPath(); ctx.moveTo(i * 118 - 60, SCENE_BOTTOM); ctx.lineTo(i * 108 + 30, 500); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 528); ctx.lineTo(W, 528); ctx.stroke();
  // drifting dust motes in the lamplight
  const rd = rng(seed + 13);
  ctx.fillStyle = 'rgba(255,226,160,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = (rd() * W + Math.sin(t * 0.4 + i) * 14 + W) % W;
    const y = 140 + rd() * 380 + Math.cos(t * 0.3 + i * 1.7) * 9;
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
}

function lamp(ctx, x, y, t) {
  const flick = 0.92 + Math.sin(t * 11 + x) * 0.04 + Math.sin(t * 23 + y) * 0.04;
  glow(ctx, x, y, 190, 'rgba(255,196,96,0.95)', 0.42 * flick);
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, SCENE_TOP); ctx.lineTo(x, y - 26); ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath(); ctx.moveTo(x - 30, y - 8); ctx.lineTo(x + 30, y - 8); ctx.lineTo(x + 13, y - 30); ctx.lineTo(x - 13, y - 30); ctx.closePath(); ctx.fill();
  ellipse(ctx, x, y + 4, 13, 16, '#ffd98a');
  ellipse(ctx, x, y + 2, 6, 9, '#fff3cf');
}

// --- Palm Court -------------------------------------------------------------

function drawPalm(ctx, s, t) {
  shell(ctx, t, 101, '#103a34');
  const f = s.flags;
  // iron gate (left), moonlit drive beyond
  const gx = 84, gy = 188, gw = 212, gh = 352;
  ctx.fillStyle = grad(ctx, gx, gy, 0, gh, [[0, '#274b63'], [1, '#122a3a']]);
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh); ctx.lineTo(gx, gy + 90);
  ctx.quadraticCurveTo(gx + gw / 2, gy - 34, gx + gw, gy + 90);
  ctx.lineTo(gx + gw, gy + gh); ctx.closePath(); ctx.fill();
  // wet gravel sparkle beyond the gate
  const rg = rng(55);
  ctx.fillStyle = 'rgba(200,225,255,0.55)';
  for (let i = 0; i < 46; i++) ctx.fillRect(gx + 12 + rg() * (gw - 24), gy + gh - 60 + rg() * 54, 2.4, 1.6);
  ellipse(ctx, gx + gw / 2, gy + 92, 21, 21, '#e8f1fb');
  if (f.gateOpen) glow(ctx, gx + gw / 2, gy + 240, 210, 'rgba(210,232,255,0.95)', 0.55);
  const swing = f.gateOpen ? 0.82 : 0;
  for (const side of [0, 1]) {
    ctx.save();
    ctx.translate(side ? gx + gw : gx, 0);
    ctx.scale((side ? -1 : 1) * (1 - swing * 0.72), 1);
    ctx.strokeStyle = '#1b2226'; ctx.lineWidth = 7;
    for (let i = 0; i <= 4; i++) {
      const bx = 12 + i * (gw / 2 - 14) / 4;
      ctx.beginPath(); ctx.moveTo(bx, gy + 66 + Math.abs(i - 2) * 10); ctx.lineTo(bx, gy + gh); ctx.stroke();
      ctx.fillStyle = '#c9a24b';
      ctx.beginPath(); ctx.moveTo(bx - 5, gy + 66 + Math.abs(i - 2) * 10); ctx.lineTo(bx, gy + 44 + Math.abs(i - 2) * 10); ctx.lineTo(bx + 5, gy + 66 + Math.abs(i - 2) * 10); ctx.closePath(); ctx.fill();
    }
    ctx.lineWidth = 9;
    for (const yy of [gy + 150, gy + 300]) { ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(gw / 2, yy); ctx.stroke(); }
    ctx.restore();
  }
  // the great lock
  if (!f.gateOpen) {
    ctx.fillStyle = '#2c3438'; rr(ctx, gx + gw / 2 - 27, gy + 196, 54, 66, 9); ctx.fill();
    ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 3; rr(ctx, gx + gw / 2 - 27, gy + 196, 54, 66, 9); ctx.stroke();
    ellipse(ctx, gx + gw / 2, gy + 222, 8, 10, '#0c0f10');
    ctx.fillStyle = '#0c0f10'; ctx.fillRect(gx + gw / 2 - 3.4, gy + 222, 6.8, 18);
  }
  // old palms
  for (const [px, ph, seed] of [[392, 330, 3], [842, 250, 9]]) {
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(px, 545); ctx.quadraticCurveTo(px + 14, 545 - ph * 0.6, px + 30, 545 - ph); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
    for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(px - 7 + i * 3, 545 - i * ph / 7); ctx.lineTo(px + 10 + i * 3, 540 - i * ph / 7); ctx.stroke(); }
    const rp = rng(seed);
    for (let i = 0; i < 8; i++)
      frond(ctx, px + 30, 545 - ph, 150 + rp() * 70, -2.7 + i * 0.42, i % 2 ? '#1e6b4a' : '#27855c', Math.sin(t * 0.8 + i) * 0.012);
    pot(ctx, px - 42, 505, 96, '#7c4a30');
  }
  // fountain
  const fx = 640, fy = 500;
  ellipse(ctx, fx, fy + 40, 188, 26, 'rgba(6,24,20,0.65)');
  ctx.fillStyle = grad(ctx, fx, fy - 30, 0, 80, [[0, '#3d6b66'], [1, '#1d3d3a']]);
  ctx.beginPath();
  ctx.moveTo(fx - 188, fy); ctx.quadraticCurveTo(fx, fy + 62, fx + 188, fy);
  ctx.lineTo(fx + 172, fy - 26); ctx.quadraticCurveTo(fx, fy + 26, fx - 172, fy - 26);
  ctx.closePath(); ctx.fill();
  ellipse(ctx, fx, fy - 24, 174, 30, f.waterFlowing ? '#7fc4c9' : '#4a4238');
  if (f.waterFlowing) {
    ellipse(ctx, fx - 40, fy - 30, 70, 11, 'rgba(230,250,255,0.55)');
    ctx.strokeStyle = 'rgba(200,240,250,0.8)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(fx, fy - 22, 40 + ((t * 46 + i * 38) % 110), 8 + ((t * 46 + i * 38) % 110) * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!f.crankTaken) { // the crank glinting in the basin
      ctx.save(); ctx.translate(fx + 88, fy - 26); ctx.rotate(-0.5);
      ctx.strokeStyle = '#d8b25e'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(10, 0); ctx.lineTo(10, -16); ctx.stroke();
      ellipse(ctx, 10, -20, 7, 7, '#8a5a34'); ctx.restore();
      glow(ctx, fx + 96, fy - 40, 30, 'rgba(255,220,140,0.95)', 0.5 + Math.sin(t * 3) * 0.2);
    }
  } else {
    const rl = rng(31);
    for (let i = 0; i < 22; i++) leaf(ctx, fx - 150 + rl() * 300, fy - 30 + rl() * 14, 17, rl() * 6.3, ['#6b5a33', '#7d6a3a', '#57482a'][i % 3]);
  }
  // central column + ewer spout
  ctx.fillStyle = '#33554f'; ctx.fillRect(fx - 17, fy - 118, 34, 100);
  ellipse(ctx, fx, fy - 122, 62, 17, '#3d6b66');
  ellipse(ctx, fx, fy - 126, 54, 13, f.waterFlowing ? '#8fd0d4' : '#4a4238');
  ctx.fillStyle = '#33554f'; ctx.fillRect(fx - 8, fy - 158, 16, 36);
  ellipse(ctx, fx, fy - 162, 15, 11, '#c9a24b');
  if (f.waterFlowing) {
    ctx.strokeStyle = 'rgba(190,238,250,0.85)'; ctx.lineWidth = 3.4;
    for (const dx of [-46, -22, 0, 22, 46]) {
      ctx.beginPath(); ctx.moveTo(fx + dx * 0.4, fy - 156);
      ctx.quadraticCurveTo(fx + dx * 1.5, fy - 110, fx + dx * 2.1, fy - 30); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230,250,255,0.8)';
    const rs = rng(77);
    for (let i = 0; i < 26; i++) {
      const x = fx - 120 + rs() * 240, y = fy - 40 + ((rs() * 30 + t * 60) % 26);
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  // marble gardener
  const sx = 954;
  ctx.fillStyle = '#274b4a'; ctx.fillRect(sx - 46, 486, 92, 54);
  ctx.fillStyle = '#d9d4c4';
  ctx.beginPath(); // robe
  ctx.moveTo(sx - 40, 488); ctx.quadraticCurveTo(sx - 26, 360, sx - 16, 300);
  ctx.lineTo(sx + 18, 300); ctx.quadraticCurveTo(sx + 34, 380, sx + 42, 488); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,130,140,0.35)';
  ctx.beginPath(); ctx.moveTo(sx + 4, 488); ctx.quadraticCurveTo(sx + 10, 380, sx + 18, 300); ctx.lineTo(sx + 30, 310); ctx.quadraticCurveTo(sx + 38, 390, sx + 42, 488); ctx.closePath(); ctx.fill();
  ellipse(ctx, sx + 1, 272, 21, 25, '#e3ddcc');               // head
  ctx.fillStyle = '#cfc8b2';                                 // hair bun + sweep
  ellipse(ctx, sx - 14, 252, 11, 11, '#cfc8b2');
  ctx.beginPath(); ctx.arc(sx + 1, 268, 22, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.lineCap = 'round';
  for (const [colour, width] of [['#a89f88', 17], ['#d9d4c4', 12]]) {
    ctx.strokeStyle = colour; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(sx + 14, 318); ctx.quadraticCurveTo(sx + 52, 336, sx + 66, 366); ctx.stroke(); // pouring arm
    ctx.beginPath(); ctx.moveTo(sx - 14, 318); ctx.quadraticCurveTo(sx - 44, 352, sx - 38, 392); ctx.stroke();
  }
  ctx.fillStyle = '#c9a24b';                                 // the ewer
  ctx.beginPath(); ctx.moveTo(sx + 52, 356); ctx.lineTo(sx + 84, 356); ctx.lineTo(sx + 76, 392); ctx.lineTo(sx + 58, 392); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a8843c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(sx + 84, 362); ctx.quadraticCurveTo(sx + 98, 376, sx + 84, 388); ctx.stroke();
  ctx.fillStyle = 'rgba(220,90,110,0.85)';                   // chalk heart on her boot
  ctx.font = '17px Georgia, serif'; ctx.fillText('♥', sx + 16, 482);
  // stained-glass moons (the order clue)
  const wx = 1064, wy = 116, ww = 148, wh = 228;
  ctx.fillStyle = '#14202e'; rr(ctx, wx, wy, ww, wh, 70); ctx.fill();
  const panes = ['#7a4a8c', '#2e6b8c', '#b8862e', '#3c7a5c'];
  const kinds = ['half', 'crescent', 'full', 'gibbous'];
  for (let i = 0; i < 4; i++) {
    const px = wx + 12 + (i % 2) * 64, py = wy + 34 + Math.floor(i / 2) * 96;
    ctx.fillStyle = panes[i]; rr(ctx, px, py, 56, 84, 10); ctx.fill();
    glow(ctx, px + 28, py + 42, 40, 'rgba(255,240,200,0.9)', 0.28);
    drawMoon(ctx, kinds[i], px + 28, py + 42, 19, '#f4e3b2');
  }
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 4; rr(ctx, wx, wy, ww, wh, 70); ctx.stroke();
  ctx.fillStyle = '#e8d9ae'; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('“her own order”', wx + ww / 2, wy + wh + 24); ctx.textAlign = 'left';
  lamp(ctx, 452, 168, t); lamp(ctx, 1010, 150, t + 2);
}

// A moon in one of four phases.
export function drawMoon(ctx, kind, x, y, r, colour = '#f4e3b2') {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(30,40,60,0.85)'; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = colour;
  if (kind === 'full') { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  else if (kind === 'half') ctx.fillRect(x, y - r, r, r * 2);
  else if (kind === 'crescent') {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(30,40,60,0.92)';
    ctx.beginPath(); ctx.arc(x + r * 0.55, y - r * 0.18, r * 0.85, 0, Math.PI * 2); ctx.fill();
  } else { // gibbous
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(30,40,60,0.92)';
    ctx.beginPath(); ctx.arc(x - r * 1.05, y, r * 0.82, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(244,227,178,0.7)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

// --- Orchid Gallery ---------------------------------------------------------

function drawOrchid(ctx, s, t) {
  shell(ctx, t, 202, '#2a2340');
  const f = s.flags;
  // glass cabinet
  const cx = 104, cy = 204, cw = 204, ch = 310;
  ctx.fillStyle = '#3d2c1e'; rr(ctx, cx - 10, cy - 16, cw + 20, ch + 30, 10); ctx.fill();
  ctx.fillStyle = grad(ctx, cx, cy, 0, ch, [[0, '#4a3a5e'], [1, '#241c33']]);
  ctx.fillRect(cx, cy, cw, ch);
  for (const sy of [cy + 96, cy + 196]) { ctx.fillStyle = '#5a4630'; ctx.fillRect(cx + 6, sy, cw - 12, 8); }
  // treasures on shelves
  const rj = rng(19);
  for (let i = 0; i < 5; i++) {
    const jx = cx + 26 + i * 38;
    ctx.fillStyle = ['#7fc4c9', '#c98bb8', '#a8c98b', '#e0b45e', '#8b9dc9'][i];
    rr(ctx, jx, cy + 56, 26, 40, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(jx + 4, cy + 60, 6, 30);
  }
  for (let i = 0; i < 4; i++) pot(ctx, cx + 24 + i * 48, cy + 232, 34, ['#9a5638', '#7c6a9a', '#5c7a8c', '#9a5638'][i]);
  for (let i = 0; i < 4; i++) flower(ctx, cx + 41 + i * 48, cy + 222, 11, ['#e8a8cc', '#b89ae0', '#f0e6f5', '#e07a9a'][i], '#f4d35e');
  if (!s.inventory.includes('prism') && !f.prismPlaced) {
    // the prism on its velvet nest
    const px = cx + cw / 2, py = cy + 150;
    ctx.fillStyle = '#274b3a'; ellipse(ctx, px, py + 34, 52, 14, '#274b3a');
    glow(ctx, px, py, 66, 'rgba(190,230,255,0.95)', 0.5 + Math.sin(t * 2.4) * 0.14);
    drawPrism(ctx, px, py, 34, t);
  }
  if (!f.cabinetOpen) {
    ctx.fillStyle = 'rgba(190,225,245,0.14)'; ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = 'rgba(220,245,255,0.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 26, cy + ch - 20); ctx.lineTo(cx + 96, cy + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 84, cy + ch - 20); ctx.lineTo(cx + 140, cy + 16); ctx.stroke();
    // three brass wheels
    for (let i = 0; i < 3; i++) {
      const wx2 = cx + cw / 2 - 52 + i * 52;
      ctx.fillStyle = '#8a6a2e'; rr(ctx, wx2 - 19, cy + ch - 58, 38, 46, 7); ctx.fill();
      ctx.fillStyle = '#2c2118'; rr(ctx, wx2 - 13, cy + ch - 50, 26, 30, 5); ctx.fill();
      ctx.fillStyle = '#f4d35e'; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('?', wx2, cy + ch - 27);
    }
    ctx.textAlign = 'left';
  } else {
    ctx.save(); ctx.translate(cx + cw, cy); ctx.transform(0.34, 0, -0.1, 1, 0, 0);
    ctx.fillStyle = 'rgba(190,225,245,0.2)'; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 8; ctx.strokeRect(0, 0, cw, ch);
    ctx.restore();
  }
  // ivy curtain / moon dial
  const ix = 528, iy = 148, iw = 284, ih = 368;
  ctx.fillStyle = grad(ctx, ix, iy, 0, ih, [[0, '#17382e'], [1, '#0e2a22']]);
  rr(ctx, ix, iy, iw, ih, 26); ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.5)'; ctx.lineWidth = 3; rr(ctx, ix, iy, iw, ih, 26); ctx.stroke();
  if (f.ivyCut) {
    // the brass moon dial
    const dx = ix + iw / 2, dy = iy + 168;
    glow(ctx, dx, dy, 130, 'rgba(244,211,94,0.9)', 0.32);
    ellipse(ctx, dx, dy, 96, 96, '#6a5226');
    ellipse(ctx, dx, dy, 84, 84, '#8a6a2e');
    ellipse(ctx, dx, dy, 30, 30, '#5a451e');
    drawMoon(ctx, 'full', dx, dy, 17, '#f4d35e');
    const kinds = ['crescent', 'half', 'gibbous', 'full'];
    kinds.forEach((kind, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 2;
      drawMoon(ctx, kind, dx + Math.cos(a) * 58, dy + Math.sin(a) * 58, 19);
    });
    if (f.dialOpen) {
      ctx.fillStyle = '#1c1408'; rr(ctx, dx - 56, iy + 288, 112, 64, 10); ctx.fill();
      ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 3; rr(ctx, dx - 56, iy + 288, 112, 64, 10); ctx.stroke();
      if (!s.inventory.includes('brassKey') && !f.drawerOpen) {
        glow(ctx, dx, iy + 320, 44, 'rgba(255,220,140,0.95)', 0.55 + Math.sin(t * 3) * 0.2);
        drawKey(ctx, dx - 26, iy + 320, 52, '#e8c25e');
      }
    } else {
      ctx.fillStyle = '#e8d9ae'; ctx.font = 'italic 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('click the dial', dx, iy + 330); ctx.textAlign = 'left';
    }
  }
  // ivy leaves (thinned once cut)
  const ri = rng(41);
  const leaves = f.ivyCut ? 60 : 260;
  for (let i = 0; i < leaves; i++) {
    const lx = ix + 14 + ri() * (iw - 28);
    const ly = iy + 12 + ri() * (ih - 24);
    if (f.ivyCut && Math.hypot(lx - (ix + iw / 2), ly - (iy + 190)) < 118) continue;
    const colour = ['#1e6b4a', '#27855c', '#17573c', '#2f9a6a'][i % 4];
    ellipse(ctx, lx, ly, 13 + ri() * 9, 10 + ri() * 7, colour);
    leaf(ctx, lx - 6, ly, 15 + ri() * 13, ri() * 6.3, colour);
  }
  if (!f.ivyCut) {
    ctx.strokeStyle = 'rgba(20,70,48,0.9)'; ctx.lineWidth = 4;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.moveTo(ix + 24 + i * 40, iy);
      ctx.quadraticCurveTo(ix + 6 + i * 44, iy + ih * 0.55, ix + 30 + i * 38, iy + ih); ctx.stroke();
    }
  }
  // orchid benches
  ctx.fillStyle = '#3d2c1e'; ctx.fillRect(892, 452, 330, 16);
  ctx.fillRect(910, 468, 14, 66); ctx.fillRect(1188, 468, 14, 66);
  const ro = rng(63);
  const cols = ['#e8a8cc', '#b89ae0', '#f0e6f5', '#e07a9a', '#f4b8d8', '#9a7ae0'];
  for (let i = 0; i < 6; i++) {
    const px = 926 + i * 54;
    pot(ctx, px - 20, 414, 42, i % 2 ? '#7c6a9a' : '#9a5638');
    ctx.strokeStyle = '#2f7a52'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(px, 416);
    ctx.quadraticCurveTo(px + (ro() - 0.5) * 40, 350, px + (ro() - 0.5) * 56, 300 + ro() * 30); ctx.stroke();
    for (let j = 0; j < 4; j++)
      flower(ctx, px + (ro() - 0.5) * 52, 292 + j * 26 + ro() * 12, 13 + ro() * 5, cols[(i + j) % 6], '#f4d35e');
    leaf(ctx, px - 4, 420, 44, -2.6, '#1e6b4a');
    leaf(ctx, px + 4, 420, 40, -0.5, '#27855c');
  }
  lamp(ctx, 420, 158, t + 1); lamp(ctx, 1056, 150, t + 4);
}

export function drawPrism(ctx, x, y, r, t = 0) {
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, 'rgba(220,245,255,0.95)');
  g.addColorStop(0.5, 'rgba(160,210,240,0.75)');
  g.addColorStop(1, 'rgba(240,200,235,0.9)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.92, r * 0.72); ctx.lineTo(-r * 0.92, r * 0.72); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r * 0.72); ctx.stroke();
  const cols = ['#ff8a8a', '#ffb86b', '#f4e37a', '#8ae08a', '#7ab8f0', '#b89ae0'];
  cols.forEach((c, i) => {
    ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r * 0.4, r * 0.2);
    ctx.lineTo(r * 1.9, r * (0.5 + i * 0.22) + Math.sin(t * 2 + i) * 2); ctx.stroke();
  });
  ctx.restore();
}

export function drawKey(ctx, x, y, len, colour) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = colour; ctx.lineWidth = len * 0.11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(len * 0.16, 0, len * 0.15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(len * 0.3, 0); ctx.lineTo(len, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(len * 0.82, 0); ctx.lineTo(len * 0.82, len * 0.2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(len, 0); ctx.lineTo(len, len * 0.26); ctx.stroke();
  ctx.restore();
}

// --- Potting Shed -----------------------------------------------------------

function drawShed(ctx, s, t) {
  shell(ctx, t, 303, '#33301e');
  const f = s.flags;
  // warm wooden back wall
  ctx.fillStyle = 'rgba(74,56,34,0.55)'; ctx.fillRect(60, 120, 780, 396);
  ctx.strokeStyle = 'rgba(40,28,16,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(60, 164 + i * 44); ctx.lineTo(840, 164 + i * 44); ctx.stroke(); }
  // shelf of jars + tools
  ctx.fillStyle = '#4a3826'; ctx.fillRect(120, 238, 420, 13);
  const rj = rng(23);
  for (let i = 0; i < 7; i++) {
    const jx = 142 + i * 58;
    ctx.fillStyle = ['#a8c98b', '#e0b45e', '#7fc4c9', '#c98bb8', '#8b9dc9', '#d8a878', '#9ac9a8'][i];
    rr(ctx, jx, 196 - rj() * 14, 34, 42, 8); ctx.fill();
    ctx.fillStyle = '#5a4630'; ctx.fillRect(jx + 4, 188 - rj() * 8, 26, 10);
  }
  // hanging tools
  for (const [tx, kind] of [[580, 'fork'], [626, 'trowel'], [672, 'rake']]) {
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, 168); ctx.lineTo(tx, 238); ctx.stroke();
    ctx.strokeStyle = '#9aa4a8'; ctx.lineWidth = 4;
    if (kind === 'trowel') {
      ctx.fillStyle = '#9aa4a8';
      ctx.beginPath(); ctx.moveTo(tx - 13, 238); ctx.lineTo(tx + 13, 238); ctx.lineTo(tx, 282); ctx.closePath(); ctx.fill();
    } else {
      for (const dx of [-11, 0, 11]) { ctx.beginPath(); ctx.moveTo(tx + dx, 238); ctx.lineTo(tx + dx, 276); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(tx - 13, 240); ctx.lineTo(tx + 13, 240); ctx.stroke();
    }
  }
  // potting bench
  ctx.fillStyle = '#5a4630'; ctx.fillRect(104, 402, 440, 20);
  ctx.fillStyle = '#46351f'; ctx.fillRect(124, 422, 20, 112); ctx.fillRect(504, 422, 20, 112);
  ctx.fillStyle = 'rgba(30,20,10,0.5)';
  const rsoil = rng(37);
  for (let i = 0; i < 40; i++) ellipse(ctx, 130 + rsoil() * 390, 396 + rsoil() * 8, 5 + rsoil() * 9, 2.6, 'rgba(43,30,18,0.75)');
  pot(ctx, 150, 352, 62); pot(ctx, 228, 364, 48, '#7c6a9a'); pot(ctx, 452, 356, 56, '#5c7a8c');
  leaf(ctx, 182, 356, 52, -2.2, '#27855c'); leaf(ctx, 182, 356, 46, -0.9, '#1e6b4a');
  flower(ctx, 182, 322, 14, '#e8a8cc', '#f4d35e');
  // seed packets + mug
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#e8d9ae', '#c9e0b8', '#f0c9d8'][i];
    ctx.save(); ctx.translate(330 + i * 34, 384); ctx.rotate(-0.16 + i * 0.14);
    ctx.fillRect(-13, -19, 26, 38); ctx.restore();
  }
  ctx.fillStyle = '#b84a3c'; rr(ctx, 416, 368, 34, 32, 6); ctx.fill();
  ctx.strokeStyle = '#b84a3c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(454, 384, 11, -1.2, 1.2); ctx.stroke();
  // the shears, if not yet taken
  if (!s.inventory.includes('shears')) {
    glow(ctx, 300, 388, 52, 'rgba(255,220,140,0.95)', 0.45 + Math.sin(t * 3) * 0.18);
    drawShears(ctx, 268, 392, 66, -0.24);
  }
  // drawer under the bench
  const dx = 160, dy = 446, dw = 300, dh = 72;
  ctx.fillStyle = f.drawerOpen ? '#241a10' : '#4a3826'; rr(ctx, dx, dy, dw, dh, 8); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 2.6; rr(ctx, dx, dy, dw, dh, 8); ctx.stroke();
  if (f.drawerOpen) {
    ctx.fillStyle = '#5a4630'; rr(ctx, dx + 8, dy + 34, dw - 16, dh - 26, 6); ctx.fill();
    if (!s.inventory.includes('oilCan')) {
      glow(ctx, dx + dw / 2, dy + 30, 48, 'rgba(255,220,140,0.95)', 0.5 + Math.sin(t * 3) * 0.18);
      drawOilCan(ctx, dx + dw / 2 - 20, dy + 6, 44);
    }
  } else {
    ellipse(ctx, dx + dw / 2, dy + dh / 2, 13, 13, '#c9a24b');
    ctx.fillStyle = '#241a10'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('❧', dx + dw / 2, dy + dh / 2 + 5); ctx.textAlign = 'left';
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(dx + 40, dy + dh / 2); ctx.lineTo(dx + 110, dy + dh / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(dx + dw - 110, dy + dh / 2); ctx.lineTo(dx + dw - 40, dy + dh / 2); ctx.stroke();
  }
  // watering chart
  const chx = 624, chy = 144, chw = 188, chh = 248;
  ctx.fillStyle = '#efe3c2'; rr(ctx, chx, chy, chw, chh, 6); ctx.fill();
  ctx.fillStyle = 'rgba(160,120,60,0.25)'; ctx.fillRect(chx, chy, chw, 30);
  ctx.fillStyle = '#4a3826'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('WATERING', chx + chw / 2, chy + 22);
  ctx.font = '17px Georgia, serif';
  const rows = [['Orchids', ''], ['Monday', '4 drops'], ['Wednesday', '1 drop'], ['Friday', '7 drops'], ['Sunday', 'never']];
  rows.forEach(([a, b], i) => {
    ctx.textAlign = 'left'; ctx.fillText(a, chx + 18, chy + 66 + i * 36);
    ctx.textAlign = 'right'; ctx.fillText(b, chx + chw - 18, chy + 66 + i * 36);
    ctx.strokeStyle = 'rgba(120,90,50,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(chx + 14, chy + 76 + i * 36); ctx.lineTo(chx + chw - 14, chy + 76 + i * 36); ctx.stroke();
  });
  ctx.textAlign = 'center'; ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('“They sulk.”', chx + chw / 2, chy + chh - 14); ctx.textAlign = 'left';
  ellipse(ctx, chx + chw / 2, chy + 8, 6, 6, '#b84a3c');
  // compost sacks + the cat
  for (const [sx2, sy2, sw, c] of [[926, 420, 150, '#6a5a3a'], [1052, 436, 138, '#7a6844'], [988, 356, 132, '#5d4f33']]) {
    ctx.fillStyle = c; rr(ctx, sx2, sy2, sw, 104, 26); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.16)'; rr(ctx, sx2 + 12, sy2 + 10, sw - 24, 26, 13); ctx.fill();
    ctx.fillStyle = 'rgba(30,22,12,0.75)'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('COMPOST', sx2 + sw / 2, sy2 + 64); ctx.textAlign = 'left';
  }
  const catX = 1054, catY = 348, breathe = Math.sin(t * 1.6) * 2;
  ellipse(ctx, catX, catY + breathe * 0.3, 46, 20 + breathe, '#55483a');
  ellipse(ctx, catX + 40, catY - 8, 17, 15, '#55483a');
  ctx.fillStyle = '#55483a';
  ctx.beginPath(); ctx.moveTo(catX + 28, catY - 18); ctx.lineTo(catX + 33, catY - 32); ctx.lineTo(catX + 40, catY - 19); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(catX + 44, catY - 19); ctx.lineTo(catX + 52, catY - 31); ctx.lineTo(catX + 55, catY - 16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#55483a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(catX - 42, catY + 6);
  ctx.quadraticCurveTo(catX - 72, catY + 14, catX - 66, catY - 8 + Math.sin(t * 2.2) * 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,211,94,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(catX + 34, catY - 8); ctx.lineTo(catX + 42, catY - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(catX + 47, catY - 8); ctx.lineTo(catX + 55, catY - 8); ctx.stroke();
  lamp(ctx, 330, 152, t + 3); lamp(ctx, 1056, 158, t);
}

export function drawShears(ctx, x, y, len, angle = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = len * 0.09; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(len * 0.12, -len * 0.16, len * 0.14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(len * 0.12, len * 0.16, len * 0.14, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c7d2d8';
  ctx.beginPath(); ctx.moveTo(len * 0.24, -len * 0.1); ctx.lineTo(len, -len * 0.02); ctx.lineTo(len * 0.26, len * 0.05); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(len * 0.24, len * 0.1); ctx.lineTo(len * 0.94, len * 0.16); ctx.lineTo(len * 0.26, -len * 0.04); ctx.closePath(); ctx.fill();
  ellipse(ctx, len * 0.3, 0, len * 0.06, len * 0.06, '#8a6a2e');
  ctx.restore();
}

export function drawOilCan(ctx, x, y, h) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#7a8c94';
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(h * 0.14, h * 0.34); ctx.lineTo(h * 0.62, h * 0.34); ctx.lineTo(h * 0.78, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(h * 0.16, h * 0.4, h * 0.12, h * 0.52);
  ctx.strokeStyle = '#a8843c'; ctx.lineWidth = h * 0.09; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(h * 0.55, h * 0.36); ctx.lineTo(h * 1.06, -h * 0.24); ctx.stroke();
  ctx.strokeStyle = '#5d6a70'; ctx.lineWidth = h * 0.08;
  ctx.beginPath(); ctx.arc(h * 0.06, h * 0.58, h * 0.2, Math.PI * 0.6, Math.PI * 1.7); ctx.stroke();
  ellipse(ctx, h * 0.38, h * 0.3, h * 0.13, h * 0.09, '#b84a3c');
  ctx.restore();
}

// --- Rain Tower -------------------------------------------------------------

function drawTower(ctx, s, t) {
  shell(ctx, t, 404, '#1c2c44', false);
  const f = s.flags;
  // stone tower wall
  ctx.fillStyle = 'rgba(38,48,62,0.6)'; ctx.fillRect(56, 240, 1168, 276);
  ctx.strokeStyle = 'rgba(16,22,32,0.65)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(56, 286 + i * 44); ctx.lineTo(1224, 286 + i * 44); ctx.stroke(); }
  const rb = rng(29);
  ctx.strokeStyle = 'rgba(16,22,32,0.35)';
  for (let i = 0; i < 34; i++) ctx.strokeRect(70 + rb() * 1120, 248 + rb() * 252, 52 + rb() * 60, 34);
  // dome + moonbeam
  const dx = 640, dy = 238;
  if (f.domeOpen) {
    glow(ctx, dx, 120, 260, 'rgba(210,232,255,0.95)', 0.5);
    ellipse(ctx, dx, 112, 40, 40, '#eef5fd');
    ellipse(ctx, dx - 13, 100, 8, 7, 'rgba(170,190,215,0.7)');
    // the beam down to the cradle
    const beam = ctx.createLinearGradient(dx, 130, 800, 360);
    beam.addColorStop(0, 'rgba(220,240,255,0.5)');
    beam.addColorStop(1, 'rgba(220,240,255,0.05)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(dx - 34, 140); ctx.lineTo(dx + 40, 140); ctx.lineTo(846, 368); ctx.lineTo(756, 368);
    ctx.closePath(); ctx.fill();
    if (f.prismPlaced) {
      const cols = ['#ff8a8a', '#ffb86b', '#f4e37a', '#8ae08a', '#7ab8f0', '#b89ae0'];
      cols.forEach((c, i) => {
        ctx.strokeStyle = c; ctx.globalAlpha = 0.5; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(800, 356);
        ctx.lineTo(1036 + i * 9, 372 + i * 13); ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    // rain falling through the open dome
    const rrain = rng(91);
    ctx.strokeStyle = 'rgba(190,225,255,0.55)'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 40; i++) {
      const x = 470 + rrain() * 340;
      const y = 90 + ((rrain() * 400 + t * 190) % 420);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 17); ctx.stroke();
    }
  }
  // iron leaves of the dome
  const open = f.domeOpen ? 1 : 0;
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(dx, dy); ctx.scale(side, 1); ctx.rotate(-open * 0.62);
    ctx.fillStyle = 'rgba(24,44,52,0.92)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(150, -168, 238, -6); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(150, -168, 238, -6); ctx.stroke();
    ctx.strokeStyle = 'rgba(201,162,75,0.45)'; ctx.lineWidth = 2.4;
    for (const k of [0.34, 0.62, 0.86]) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(150 * k, -168 * k - 8, 238 * k, -6 * k); ctx.stroke();
    }
    ctx.restore();
  }
  ellipse(ctx, dx, dy, 16, 12, '#c9a24b');
  // valve wheel + pipes
  const vx = 204, vy = 402;
  ctx.strokeStyle = '#4a5a60'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(vx, vy + 60); ctx.lineTo(vx, 540); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(vx, vy + 96); ctx.lineTo(430, vy + 96); ctx.stroke();
  ctx.fillStyle = '#5d6a70'; rr(ctx, vx - 42, vy + 34, 84, 52, 10); ctx.fill();
  if (f.waterFlowing) {
    ctx.strokeStyle = 'rgba(127,196,201,0.75)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(vx, vy + 70); ctx.lineTo(vx, 536); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(vx, vy + 96); ctx.lineTo(424, vy + 96); ctx.stroke();
  }
  const spin = f.waterFlowing ? t * 0.7 : 0;
  ctx.save(); ctx.translate(vx, vy); ctx.rotate(spin);
  ctx.strokeStyle = f.valveOiled || f.waterFlowing ? '#b84a3c' : '#7a4a3a';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 10;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74); ctx.stroke();
    ellipse(ctx, Math.cos(a) * 74, Math.sin(a) * 74, 11, 11, '#8a3a2e');
  }
  ctx.restore();
  ellipse(ctx, vx, vy, 19, 19, '#c9a24b');
  if (!f.valveOiled && !f.waterFlowing) {
    const rrust = rng(43);
    for (let i = 0; i < 26; i++)
      ellipse(ctx, vx - 76 + rrust() * 152, vy - 76 + rrust() * 152, 4 + rrust() * 7, 3 + rrust() * 5, 'rgba(150,90,50,0.55)');
  }
  // winch
  const wx3 = 522, wy3 = 428;
  ctx.fillStyle = '#3d2c1e';
  ctx.beginPath(); ctx.moveTo(wx3 - 86, 540); ctx.lineTo(wx3 - 56, wy3); ctx.lineTo(wx3 - 26, 540); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(wx3 + 86, 540); ctx.lineTo(wx3 + 56, wy3); ctx.lineTo(wx3 + 26, 540); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4630'; rr(ctx, wx3 - 70, wy3 - 34, 140, 62, 12); ctx.fill();
  ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 6;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(wx3 - 62 + i * 26, wy3 - 30); ctx.lineTo(wx3 - 62 + i * 26, wy3 + 24); ctx.stroke(); }
  ctx.strokeStyle = '#6a5a44'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(wx3 + 40, wy3 - 30); ctx.quadraticCurveTo(wx3 + 120, 300, dx + 120, dy - 30); ctx.stroke();
  if (f.domeOpen) {
    ctx.save(); ctx.translate(wx3 + 84, wy3 - 4); ctx.rotate(0.7);
    ctx.strokeStyle = '#d8b25e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52, 0); ctx.lineTo(52, -34); ctx.stroke();
    ellipse(ctx, 52, -42, 10, 10, '#8a5a34'); ctx.restore();
  } else {
    ctx.fillStyle = '#14100a'; rr(ctx, wx3 + 66, wy3 - 20, 34, 34, 5); ctx.fill();
    ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 3; rr(ctx, wx3 + 66, wy3 - 20, 34, 34, 5); ctx.stroke();
  }
  // pedestal + cradle (+ prism)
  const px2 = 800;
  ctx.fillStyle = '#46525e';
  ctx.beginPath(); ctx.moveTo(px2 - 52, 540); ctx.lineTo(px2 - 34, 404); ctx.lineTo(px2 + 34, 404); ctx.lineTo(px2 + 52, 540); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(px2 - 34, 404, 16, 136);
  ctx.fillStyle = '#57636e'; rr(ctx, px2 - 62, 386, 124, 22, 6); ctx.fill();
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(px2 - 40, 388); ctx.quadraticCurveTo(px2, 356, px2 + 40, 388); ctx.stroke();
  if (f.prismPlaced) {
    glow(ctx, px2, 352, 84, 'rgba(200,235,255,0.95)', f.domeOpen ? 0.65 : 0.35);
    drawPrism(ctx, px2, 350, 38, t);
  }
  // moonflower
  const mx = 1078, my = 452;
  pot(ctx, mx - 62, 452, 124, '#4a5a6e');
  ctx.strokeStyle = '#2f7a52'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx, 456); ctx.quadraticCurveTo(mx - 18, 396, mx, 348); ctx.stroke();
  leaf(ctx, mx - 6, 430, 74, -2.75, '#1e6b4a');
  leaf(ctx, mx + 6, 418, 68, -0.35, '#27855c');
  leaf(ctx, mx - 4, 392, 54, -2.4, '#2f9a6a');
  if (f.bloomed) {
    glow(ctx, mx, 330, 150, 'rgba(255,244,200,0.95)', 0.6 + Math.sin(t * 2) * 0.12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.sin(t * 0.8) * 0.03;
      ctx.save(); ctx.translate(mx, 330); ctx.rotate(a);
      ctx.fillStyle = i % 2 ? '#f7efdc' : '#efe0c2';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(34, -26, 84, -6);
      ctx.quadraticCurveTo(38, 16, 0, 8);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ellipse(ctx, mx, 330, 27, 27, '#f4d35e');
    ellipse(ctx, mx, 330, 16, 16, '#e8b84b');
    if (!s.inventory.includes('ironKey')) {
      glow(ctx, mx, 322, 52, 'rgba(255,220,140,0.95)', 0.6 + Math.sin(t * 3) * 0.2);
      drawKey(ctx, mx - 34, 322, 68, '#3a4248');
      drawKey(ctx, mx - 34, 320, 68, '#c9a24b');
    }
  } else {
    glow(ctx, mx, 332, 60, 'rgba(220,240,210,0.9)', 0.3);
    ctx.fillStyle = '#cfe0b8';
    ctx.beginPath();
    ctx.moveTo(mx, 282);
    ctx.quadraticCurveTo(mx + 34, 322, mx + 20, 362);
    ctx.quadraticCurveTo(mx, 376, mx - 20, 362);
    ctx.quadraticCurveTo(mx - 34, 322, mx, 282);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,130,80,0.7)'; ctx.lineWidth = 2.6;
    for (const k of [-0.5, 0, 0.5]) {
      ctx.beginPath(); ctx.moveTo(mx + k * 8, 292);
      ctx.quadraticCurveTo(mx + k * 44, 330, mx + k * 22, 362); ctx.stroke();
    }
    ctx.fillStyle = '#e8d9ae'; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('“moonlight, properly bent”', mx, 556); ctx.textAlign = 'left';
  }
  lamp(ctx, 352, 160, t + 2);
}

export function drawRoom(ctx, state, t) {
  const id = ['palm', 'orchid', 'shed', 'tower'][state.room];
  if (id === 'palm') drawPalm(ctx, state, t);
  else if (id === 'orchid') drawOrchid(ctx, state, t);
  else if (id === 'shed') drawShed(ctx, state, t);
  else drawTower(ctx, state, t);
  // vignette
  const v = ctx.createRadialGradient(W / 2, 330, 380, W / 2, 330, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,10,10,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
}

// Inventory icons, drawn in a box centred on (x, y) of half-size r.
export function drawItemIcon(ctx, id, x, y, r, t = 0) {
  ctx.save(); ctx.translate(x, y);
  if (id === 'shears') drawShears(ctx, -r * 0.85, 0, r * 1.7, -0.18);
  else if (id === 'prism') drawPrism(ctx, 0, r * 0.1, r * 0.78, t);
  else if (id === 'brassKey') drawKey(ctx, -r * 0.85, 0, r * 1.7, '#e8c25e');
  else if (id === 'ironKey') { drawKey(ctx, -r * 0.85, 2, r * 1.7, '#2c3438'); drawKey(ctx, -r * 0.85, 0, r * 1.7, '#9aa4a8'); }
  else if (id === 'oilCan') drawOilCan(ctx, -r * 0.55, -r * 0.62, r * 1.3);
  else if (id === 'crank') {
    ctx.strokeStyle = '#d8b25e'; ctx.lineWidth = r * 0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.8, r * 0.55); ctx.lineTo(r * 0.25, r * 0.55); ctx.lineTo(r * 0.25, -r * 0.45); ctx.stroke();
    ellipse(ctx, r * 0.25, -r * 0.62, r * 0.24, r * 0.24, '#8a5a34');
    ctx.fillStyle = '#5d6a70'; ctx.fillRect(-r * 0.95, r * 0.38, r * 0.34, r * 0.34);
  }
  ctx.restore();
}
