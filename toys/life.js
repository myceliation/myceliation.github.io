/* License: VPL (Viral Public License) - see ../LICENSE */
(function () {
'use strict';

var CELL = 6;
var stage = document.getElementById('stage');
var canvas = document.getElementById('c');
var ctx = canvas.getContext('2d');
var tip = document.getElementById('tip');
var note = document.getElementById('note');
var pauseBtn = document.getElementById('pause');
var speedEl = document.getElementById('speed');
var ruleEl = document.getElementById('rule');
var modeEl = document.getElementById('mode');

var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- rules ---------- */
var RULES = [
  { id: 'conway', name: 'Conway B3/S23', b: [3], s: [2, 3],
    text: 'A dead cell with exactly 3 neighbours is born. A live cell with 2 or 3 neighbours stays alive. The classic rule, and the one the creatures are built for.' },
  { id: 'highlife', name: 'HighLife B36/S23', b: [3, 6], s: [2, 3],
    text: 'Like Conway, but a dead cell with 6 neighbours is also born. It has a small pattern that makes copies of itself.' },
  { id: 'daynight', name: 'Day & Night B3678/S34678', b: [3, 6, 7, 8], s: [3, 4, 6, 7, 8],
    text: 'Live and dead cells follow the same logic, so a picture and its photographic negative evolve alike. Blobs grow and fill in.' },
  { id: 'seeds', name: 'Seeds B2/S', b: [2], s: [],
    text: 'Every live cell dies at once, and a dead cell with exactly 2 neighbours is born. Nothing lasts, and most things spread fast.' }
];
var born = new Uint8Array(9), surv = new Uint8Array(9);
var rule = RULES[0];
RULES.forEach(function (r, i) {
  var o = document.createElement('option');
  o.value = i; o.textContent = r.name; ruleEl.appendChild(o);
});
function setRule(i) {
  rule = RULES[i];
  born.fill(0); surv.fill(0);
  rule.b.forEach(function (n) { born[n] = 1; });
  rule.s.forEach(function (n) { surv[n] = 1; });
  updateNote(true);
}

/* ---------- creatures ---------- */
/* v is the drift in cells per generation, for the name tags. */
var CREATURES = [
  { name: 'Wisp', kind: 'glider', w: 5, v: [0.25, 0.25], rows: ['.O.', '..O', 'OOO'], says: 'walks diagonally across the field' },
  { name: 'Skiff', kind: 'lightweight spaceship', w: 4, v: [-0.5, 0], rows: ['.O..O', 'O....', 'O...O', 'OOOO.'], says: 'sails straight ahead' },
  { name: 'Firefly', kind: 'blinker', w: 3, v: [0, 0], rows: ['OOO'], says: 'blinks on and off' },
  { name: 'Toadstool', kind: 'toad', w: 3, v: [0, 0], rows: ['.OOO', 'OOO.'], says: 'pulses between two shapes' },
  { name: 'Lantern', kind: 'beacon', w: 3, v: [0, 0], rows: ['OO..', 'OO..', '..OO', '..OO'], says: 'two blocks that wink at each other' },
  { name: 'Bloom', kind: 'pulsar', w: 2, v: [0, 0], rows: [
    '..OOO...OOO..', '.............', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '..OOO...OOO..',
    '.............', '..OOO...OOO..', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '.............', '..OOO...OOO..'],
    says: 'opens and closes every three steps' },
  { name: 'Centipede', kind: 'pentadecathlon', w: 2, pad: 7, v: [0, 0], rows: ['OOOOOOOOOO'], says: 'a row of ten that settles into a slow, long oscillator' },
  { name: 'Pebble', kind: 'block', w: 1, v: [0, 0], rows: ['OO', 'OO'], says: 'does nothing, and is very good at it' },
  { name: 'Hive', kind: 'beehive', w: 1, v: [0, 0], rows: ['.OO.', 'O..O', '.OO.'], says: 'sits still' },
  { name: 'Sprout', kind: 'R-pentomino', w: 2, grow: true, pad: 4, v: [0, 0], rows: ['.OO', 'OO.', '.O.'], says: 'five cells that grow wildly (in Conway it runs for 1,103 steps)' },
  { name: 'Acorn', kind: 'acorn', w: 2, grow: true, pad: 4, v: [0, 0], rows: ['.O.....', '...O...', 'OO..OOO'], says: 'seven cells that keep growing for over 5,000 steps (in Conway)' }
];
var weightedPool = [];
CREATURES.forEach(function (c, i) { for (var k = 0; k < c.w; k++) weightedPool.push(i); });

/* ---------- grid ---------- */
var W = 0, H = 0, cur, nxt, age, img, buf32, xl, xr;
var gen = 0, tags = [];
var BG = 0xff0d1114;               /* ABGR: dark soil */
var PAL = [0xff8ce8f8, 0xff58c0e8, 0xff3c88d0, 0xff2c5ca0, 0xff284478]; /* young to old */

function alloc(nw, nh) {
  var ncur = new Uint8Array(nw * nh), nage = new Uint8Array(nw * nh);
  if (cur) {
    var cw = Math.min(W, nw), ch = Math.min(H, nh);
    for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) {
      ncur[y * nw + x] = cur[y * W + x]; nage[y * nw + x] = age[y * W + x];
    }
  }
  W = nw; H = nh; cur = ncur; age = nage; nxt = new Uint8Array(W * H);
  xl = new Int32Array(W); xr = new Int32Array(W);
  for (var i = 0; i < W; i++) { xl[i] = (i + W - 1) % W; xr[i] = (i + 1) % W; }
  canvas.width = W; canvas.height = H;
  canvas.style.width = (W * CELL) + 'px'; canvas.style.height = (H * CELL) + 'px';
  img = ctx.createImageData(W, H); buf32 = new Uint32Array(img.data.buffer);
}

function resize(first) {
  var sw = stage.clientWidth, sh = stage.clientHeight;
  var nw = Math.max(20, Math.ceil(sw / CELL)), nh = Math.max(20, Math.ceil(sh / CELL));
  if (nw === W && nh === H) return;
  alloc(nw, nh);
  tags.forEach(function (t) { t.x = mod(t.x, W); t.y = mod(t.y, H); });
  if (first) scatter(); else draw();
}

function mod(a, n) { return ((a % n) + n) % n; }

function step() {
  var y, x, up, dn, i, n, r0, r1, r2;
  for (y = 0; y < H; y++) {
    up = ((y + H - 1) % H) * W; dn = ((y + 1) % H) * W; r1 = y * W;
    for (x = 0; x < W; x++) {
      var l = xl[x], r = xr[x];
      n = cur[up + l] + cur[up + x] + cur[up + r] + cur[r1 + l] + cur[r1 + r] + cur[dn + l] + cur[dn + x] + cur[dn + r];
      i = r1 + x;
      if (cur[i]) {
        if (surv[n]) { nxt[i] = 1; if (age[i] < 250) age[i]++; } else { nxt[i] = 0; age[i] = 0; }
      } else if (born[n]) { nxt[i] = 1; age[i] = 1; } else { nxt[i] = 0; }
    }
  }
  var t = cur; cur = nxt; nxt = t;
  gen++;
  for (var k = 0; k < tags.length; k++) {
    var g = tags[k];
    g.x = mod(g.x + g.vx, W); g.y = mod(g.y + g.vy, H);
    g.age++;
  }
  if (gen % 8 === 0) pruneTags();
}

var dirty = true;
function draw() {
  for (var i = 0, n = W * H; i < n; i++) {
    if (cur[i]) {
      var a = age[i];
      buf32[i] = a < 2 ? PAL[0] : a < 5 ? PAL[1] : a < 12 ? PAL[2] : a < 40 ? PAL[3] : PAL[4];
    } else buf32[i] = BG;
  }
  ctx.putImageData(img, 0, 0);
  dirty = false;
}

/* ---------- placing creatures ---------- */
function transform(c) {
  var cells = [], vx = c.v[0], vy = c.v[1], tmp;
  c.rows.forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) if (row[x] === 'O') cells.push([x, y]);
  });
  var rot = Math.floor(Math.random() * 4), flip = Math.random() < 0.5;
  for (var r = 0; r < rot; r++) {
    cells = cells.map(function (p) { return [-p[1], p[0]]; });
    tmp = vx; vx = -vy; vy = tmp;
  }
  if (flip) { cells = cells.map(function (p) { return [-p[0], p[1]]; }); vx = -vx; }
  var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
  cells.forEach(function (p) {
    if (p[0] < minx) minx = p[0]; if (p[1] < miny) miny = p[1];
    if (p[0] > maxx) maxx = p[0]; if (p[1] > maxy) maxy = p[1];
  });
  cells = cells.map(function (p) { return [p[0] - minx, p[1] - miny]; });
  return { cells: cells, w: maxx - minx + 1, h: maxy - miny + 1, vx: vx, vy: vy };
}

function place(c, cx, cy) {
  var t = transform(c);
  var ox = Math.round(cx - t.w / 2), oy = Math.round(cy - t.h / 2);
  /* clear the area first so the creature starts as drawn */
  for (var y = -1; y <= t.h; y++) for (var x = -1; x <= t.w; x++) {
    var j = mod(oy + y, H) * W + mod(ox + x, W); cur[j] = 0; age[j] = 0;
  }
  t.cells.forEach(function (p) {
    var j = mod(oy + p[1], H) * W + mod(ox + p[0], W); cur[j] = 1; age[j] = 1;
  });
  tags.push({ c: c, x: ox, y: oy, w: t.w, h: t.h, vx: t.vx, vy: t.vy, age: 0 });
  dirty = true;
}

function pruneTags() {
  tags = tags.filter(function (t) {
    var pad = 1, any = false;
    for (var y = -pad; y < t.h + pad && !any; y++) for (var x = -pad; x < t.w + pad; x++) {
      if (cur[mod(Math.round(t.y) + y, H) * W + mod(Math.round(t.x) + x, W)]) { any = true; break; }
    }
    return any;
  });
  if (tags.length > 300) tags.splice(0, tags.length - 300);
}

function scatter() {
  cur.fill(0); age.fill(0); tags = []; gen = 0;
  var n = Math.max(6, Math.floor(W * H / 650));
  for (var i = 0; i < n; i++) {
    var c = CREATURES[weightedPool[Math.floor(Math.random() * weightedPool.length)]];
    place(c, Math.random() * W, Math.random() * H);
  }
  dirty = true;
}

function clearAll() { cur.fill(0); age.fill(0); tags = []; gen = 0; dirty = true; }

/* ---------- pointer ---------- */
var ptr = { on: false, x: 0, y: 0, px: 0, py: 0, down: false, dx: 0, dy: 0, touch: false };

function cellAt(e) {
  var r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) / CELL, (e.clientY - r.top) / CELL, e.clientX - r.left, e.clientY - r.top];
}

function tagAt(cx, cy) {
  for (var k = tags.length - 1; k >= 0; k--) {
    var t = tags[k];
    var pad = (t.c.pad || 1) + (t.c.grow ? Math.min(40, t.age * 0.12) : 0);
    var dx = mod(cx - t.x + pad, W) - pad, dy = mod(cy - t.y + pad, H) - pad;
    if (dx >= -pad && dx < t.w + pad && dy >= -pad && dy < t.h + pad) return t;
  }
  return null;
}

function showTip(t, px, py) {
  if (!t) { tip.style.display = 'none'; return; }
  tip.textContent = t.c.name + ', a ' + t.c.kind + ': ' + t.c.says + '.';
  tip.style.display = 'block';
  var x = Math.min(px + 14, stage.clientWidth - tip.offsetWidth - 4);
  var y = py + 18; if (y + tip.offsetHeight > stage.clientHeight) y = py - tip.offsetHeight - 10;
  tip.style.left = Math.max(2, x) + 'px'; tip.style.top = Math.max(2, y) + 'px';
}

var tipTimer = 0;
canvas.addEventListener('pointerdown', function (e) {
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  var p = cellAt(e);
  ptr.on = true; ptr.down = true; ptr.touch = e.pointerType !== 'mouse';
  ptr.x = p[0]; ptr.y = p[1]; ptr.dx = e.clientX; ptr.dy = e.clientY;
});
canvas.addEventListener('pointermove', function (e) {
  var p = cellAt(e);
  ptr.on = true; ptr.x = p[0]; ptr.y = p[1]; ptr.touch = e.pointerType !== 'mouse';
  if (!ptr.touch) showTip(tagAt(p[0], p[1]), p[2], p[3]);
  dirty = true;
});
canvas.addEventListener('pointerup', function (e) {
  var moved = Math.hypot(e.clientX - ptr.dx, e.clientY - ptr.dy);
  var p = cellAt(e);
  if (ptr.down && moved < 8) {
    var c = CREATURES[weightedPool[Math.floor(Math.random() * weightedPool.length)]];
    place(c, p[0], p[1]);
    var t = tags[tags.length - 1];
    showTip(t, p[2], p[3]);
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { if (ptr.touch) tip.style.display = 'none'; }, 1800);
  }
  ptr.down = false;
  if (e.pointerType !== 'mouse') ptr.on = false;
});
canvas.addEventListener('pointercancel', function () { ptr.down = false; ptr.on = false; });
canvas.addEventListener('pointerleave', function (e) {
  if (e.pointerType === 'mouse') { ptr.on = false; tip.style.display = 'none'; }
});

function applyPointer() {
  var mode = modeEl.value;
  if (!ptr.on || mode === 'none') return;
  if (ptr.touch && !ptr.down) return;
  var R = ptr.touch ? 7 : 5, R2 = R * R;
  var cx = Math.floor(ptr.x), cy = Math.floor(ptr.y);
  for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
    var d2 = dx * dx + dy * dy; if (d2 > R2) continue;
    var x = mod(cx + dx, W), y = mod(cy + dy, H), i = y * W + x;
    if (mode === 'spark') {
      if (!cur[i] && Math.random() < 0.07) { cur[i] = 1; age[i] = 1; dirty = true; }
    } else if (cur[i] && Math.random() < 0.6) {
      var sx = dx === 0 ? (Math.random() < 0.5 ? -1 : 1) : (dx > 0 ? 1 : -1);
      var sy = dy === 0 ? (Math.random() < 0.5 ? -1 : 1) : (dy > 0 ? 1 : -1);
      var j = mod(y + sy, H) * W + mod(x + sx, W);
      if (!cur[j]) { cur[j] = 1; age[j] = age[i]; cur[i] = 0; age[i] = 0; dirty = true; }
    }
  }
}

/* ---------- loop ---------- */
var paused = reduced;
var last = 0, acc = 0, frames = 0;
function setPaused(p) {
  paused = p;
  pauseBtn.textContent = paused ? 'Play' : 'Pause';
  pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
  updateNote(true);
}
function frame(t) {
  var dt = Math.min(0.25, (t - last) / 1000); last = t;
  if (!paused) {
    acc += dt * Number(speedEl.value);
    var n = 0;
    while (acc >= 1 && n < 4) { step(); acc -= 1; n++; dirty = true; }
    if (acc > 4) acc = 0;
  }
  applyPointer();
  if (dirty) draw();
  if (++frames % 12 === 0) updateNote(false);
  requestAnimationFrame(frame);
}

var noteSaved = '';
function updateNote(force) {
  var alive = 0;
  for (var i = 0, n = W * H; i < n; i++) alive += cur[i];
  var s = rule.text + '  [step ' + gen + ', ' + alive + ' cells alive' + (paused ? ', paused' : '') + ']';
  if (force || s !== noteSaved) { note.textContent = s; noteSaved = s; }
}

/* ---------- controls ---------- */
pauseBtn.addEventListener('click', function () { setPaused(!paused); });
document.getElementById('clear').addEventListener('click', function () { clearAll(); updateNote(true); });
document.getElementById('reseed').addEventListener('click', function () { scatter(); updateNote(true); });
ruleEl.addEventListener('change', function () { setRule(Number(ruleEl.value)); });
document.addEventListener('keydown', function (e) {
  if (e.code === 'Space' && e.target.tagName !== 'SELECT' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
    e.preventDefault(); setPaused(!paused);
  }
});
var rz = 0;
function onResize() { cancelAnimationFrame(rz); rz = requestAnimationFrame(function () { resize(false); }); }
window.addEventListener('resize', onResize);
if (window.ResizeObserver) new ResizeObserver(onResize).observe(stage);

setRule(0);
resize(true);
setPaused(reduced);
requestAnimationFrame(function (t) { last = t; frame(t); });
})();
