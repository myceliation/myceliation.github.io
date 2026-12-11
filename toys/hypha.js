/* License: VPL (Viral Public License) - see ../LICENSE */
(function () {
'use strict';

var stage = document.getElementById('stage');
var canvas = document.getElementById('c');
var ctx = canvas.getContext('2d');
var foodBtn = document.getElementById('food');
var sporeBtn = document.getElementById('spore');
var pauseBtn = document.getElementById('pause');
var seedEl = document.getElementById('seed');

var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

var W = 0, H = 0;
var SEG = 4;               /* segment length in pixels */
var CAP = 24000;           /* most segments kept; older ones go first */
var LIFE = 50;             /* seconds before a segment has faded away */
var MAXTIPS = 220;
var GRID = 10;

/* ---------- seeded random ---------- */
var seed = 1, rs = 1;
function rnd() { rs = (rs + 0x6D2B79F5) | 0; var t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

/* ---------- state ---------- */
var sx1, sy1, sx2, sy2, st, sowner, salive;   /* segment ring buffer */
var head, total;                                /* next index, count ever added */
var grid, gw, gh;                               /* spatial hash: arrays of segment ids */
var tips, foods, nodes, nextOwner, simT, paused, nutrient;

function resetState() {
  sx1 = new Float32Array(CAP); sy1 = new Float32Array(CAP); sx2 = new Float32Array(CAP); sy2 = new Float32Array(CAP);
  st = new Float32Array(CAP); sowner = new Int32Array(CAP); salive = new Uint8Array(CAP);
  head = 0; total = 0; tips = []; foods = []; nodes = []; nextOwner = 1; simT = 0;
  rebuildGrid();
}
function rebuildGrid() {
  gw = Math.ceil(W / GRID) + 1; gh = Math.ceil(H / GRID) + 1;
  grid = new Array(gw * gh);
  for (var i = 0; i < grid.length; i++) grid[i] = [];
  for (var s = 0; s < CAP; s++) if (salive[s]) gridAdd(s);
}
function gridAdd(s) {
  var cx = Math.floor((sx1[s] + sx2[s]) / 2 / GRID), cy = Math.floor((sy1[s] + sy2[s]) / 2 / GRID);
  if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) return;
  grid[cy * gw + cx].push(s);
}
function gridRemove(s) {
  var cx = Math.floor((sx1[s] + sx2[s]) / 2 / GRID), cy = Math.floor((sy1[s] + sy2[s]) / 2 / GRID);
  if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) return;
  var a = grid[cy * gw + cx], k = a.indexOf(s);
  if (k >= 0) { a[k] = a[a.length - 1]; a.pop(); }
}
function addSeg(x1, y1, x2, y2, owner) {
  var s = head;
  if (salive[s]) gridRemove(s);
  sx1[s] = x1; sy1[s] = y1; sx2[s] = x2; sy2[s] = y2; st[s] = simT; sowner[s] = owner; salive[s] = 1;
  gridAdd(s);
  head = (head + 1) % CAP; total++;
  return s;
}

/* nearest other-owner segment within radius r of (x,y); returns {d, x, y} or null */
function nearest(x, y, r, owner, skipOwners) {
  var best = null, bd = r * r;
  var c0 = Math.max(0, Math.floor((x - r) / GRID)), c1 = Math.min(gw - 1, Math.floor((x + r) / GRID));
  var r0 = Math.max(0, Math.floor((y - r) / GRID)), r1 = Math.min(gh - 1, Math.floor((y + r) / GRID));
  for (var cy = r0; cy <= r1; cy++) for (var cx = c0; cx <= c1; cx++) {
    var a = grid[cy * gw + cx];
    for (var k = 0; k < a.length; k++) {
      var s = a[k];
      if (sowner[s] === owner) continue;
      if (skipOwners && skipOwners[sowner[s]]) continue;
      var mx = (sx1[s] + sx2[s]) / 2, my = (sy1[s] + sy2[s]) / 2;
      var d = (mx - x) * (mx - x) + (my - y) * (my - y);
      if (d < bd) { bd = d; best = { d: Math.sqrt(d), x: mx, y: my }; }
    }
  }
  return best;
}

/* ---------- tips ---------- */
function newTip(x, y, a, parent, boost) {
  if (tips.length >= MAXTIPS) return null;
  var o = nextOwner++, kin = {}, k;
  if (parent) { for (k in parent.kin) kin[k] = 1; parent.kin[o] = 1; kin[parent.owner] = 1; }
  kin[o] = 1;
  var t = { x: x, y: y, a: a, owner: o, kin: kin, n: 0, left: 120 + Math.floor(rnd() * 380) + (boost ? 150 : 0), acc: 0, spd: 18 + rnd() * 10 };
  tips.push(t);
  return t;
}

function stepTip(t, dt) {
  t.acc += t.spd * dt;
  while (t.acc >= SEG && t.left > 0) {
    t.acc -= SEG;
    /* wander */
    t.a += (rnd() - 0.5) * 0.22;
    /* steer toward food */
    var fd = null, fb = 190 * 190;
    for (var i = 0; i < foods.length; i++) {
      var f = foods[i], dx = f.x - t.x, dy = f.y - t.y, dd = dx * dx + dy * dy;
      if (dd < fb) { fb = dd; fd = f; }
    }
    if (fd) {
      var want = Math.atan2(fd.y - t.y, fd.x - t.x), diff = want - t.a;
      while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
      t.a += Math.max(-0.16, Math.min(0.16, diff * 0.35));
      if (fb < 7 * 7) {                       /* eating */
        fd.amt -= 0.04;
        t.left += 3;
        if (rnd() < 0.2) newTip(t.x, t.y, t.a + (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 0.8), t, true);
        if (fd.amt <= 0) { foods.splice(foods.indexOf(fd), 1); }
        continue;                             /* stay at the food while it lasts */
      }
    }
    /* look ahead for other hyphae */
    if (t.n > 6) {
      var hx = t.x + Math.cos(t.a) * 9, hy = t.y + Math.sin(t.a) * 9;
      var near = nearest(hx, hy, 8, t.owner, t.kin);
      if (near && t.n > 18) {
        /* is the neighbour the parent branch we just left? ignore if very young */
        if (near.d < 5.5 && rnd() < 0.55) {      /* fuse */
          addSeg(t.x, t.y, near.x, near.y, t.owner);
          nodes.push({ x: near.x, y: near.y, t: simT });
          t.left = 0; return;
        }
        var away = Math.atan2(t.y - near.y, t.x - near.x), df = away - t.a;
        while (df > Math.PI) df -= 2 * Math.PI; while (df < -Math.PI) df += 2 * Math.PI;
        t.a += (df > 0 ? 1 : -1) * 0.28;
      }
    }
    /* edges: turn around gently */
    var nx = t.x + Math.cos(t.a) * SEG, ny = t.y + Math.sin(t.a) * SEG;
    if (nx < 2 || nx > W - 2 || ny < 2 || ny > H - 2) { t.a += Math.PI * 0.6 + rnd() * 0.5; t.left -= 20; continue; }
    addSeg(t.x, t.y, nx, ny, t.owner);
    t.x = nx; t.y = ny; t.n++; t.left--;
    /* branch */
    var pb = tips.length > 120 ? 0.004 : 0.018;
    if (t.n > 8 && rnd() < pb) {
      newTip(t.x, t.y, t.a + (rnd() < 0.5 ? -1 : 1) * (0.55 + rnd() * 0.6), t, false);
    }
  }
}

function simulate(dt) {
  simT += dt;
  for (var i = tips.length - 1; i >= 0; i--) {
    var t = tips[i];
    stepTip(t, dt);
    if (t.left <= 0) tips.splice(i, 1);
  }
  /* expire segments */
  /* oldest are just ahead of head in the ring; check a few each frame */
  for (var k = 0; k < 400; k++) {
    var s = (head + k) % CAP;
    if (salive[s] && simT - st[s] > LIFE) { gridRemove(s); salive[s] = 0; }
  }
  /* a sweep through everything, a slice at a time, in case time ran past in the middle */
  var base = (total * 7) % CAP;
  for (var m = 0; m < 300; m++) {
    var q = (base + m) % CAP;
    if (salive[q] && simT - st[q] > LIFE) { gridRemove(q); salive[q] = 0; }
  }
  while (nodes.length && simT - nodes[0].t > LIFE) nodes.shift();
}

/* ---------- drawing ---------- */
var BGC = '#14110d';
var COLS = ['#f2e9c9', '#e0cf9a', '#c9ae6c', '#a98a4e', '#80663a', '#5a4829', '#3c3120', '#2a2218'];
function draw() {
  ctx.fillStyle = BGC; ctx.fillRect(0, 0, W, H);
  var nb = COLS.length, paths = [], i;
  for (i = 0; i < nb; i++) paths.push([]);
  for (i = 0; i < CAP; i++) {
    if (!salive[i]) continue;
    var a = (simT - st[i]) / LIFE; if (a < 0) a = 0; if (a >= 1) continue;
    var b = Math.floor(a * a * nb); if (b >= nb) b = nb - 1;
    paths[b].push(i);
  }
  ctx.lineCap = 'round';
  for (var bi = nb - 1; bi >= 0; bi--) {
    var p = paths[bi]; if (!p.length) continue;
    ctx.strokeStyle = COLS[bi]; ctx.lineWidth = bi < 3 ? 2 : 1.5;
    ctx.beginPath();
    for (var k = 0; k < p.length; k++) { var s = p[k]; ctx.moveTo(sx1[s], sy1[s]); ctx.lineTo(sx2[s], sy2[s]); }
    ctx.stroke();
  }
  /* join points, where two threads fused */
  for (i = 0; i < nodes.length; i++) {
    var an = (simT - nodes[i].t) / LIFE; ctx.fillStyle = an < 0.5 ? '#fff6d0' : '#a98a4e';
    ctx.fillRect(Math.round(nodes[i].x) - 1, Math.round(nodes[i].y) - 1, 3, 3);
  }
  /* growing tips glow */
  ctx.fillStyle = '#fffbe8';
  for (i = 0; i < tips.length; i++) ctx.fillRect(Math.round(tips[i].x) - 1, Math.round(tips[i].y) - 1, 2, 2);
  /* food */
  for (i = 0; i < foods.length; i++) {
    var f = foods[i], r = Math.max(1, Math.round(2 + f.amt * 3));
    ctx.fillStyle = '#e8a020'; ctx.fillRect(Math.round(f.x) - r, Math.round(f.y) - r, r * 2, r * 2);
    ctx.fillStyle = '#ffd870'; ctx.fillRect(Math.round(f.x) - r, Math.round(f.y) - r, r, r);
  }
}

/* ---------- input ---------- */
var drawing = false, lastX = 0, lastY = 0, carry = 0;
function pos(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

function startAt(x, y) {
  newTip(x, y, rnd() * Math.PI * 2, null, true);
  if (rnd() < 0.8) newTip(x, y, rnd() * Math.PI * 2, null, false);
}
function dropFood(x, y) {
  if (foods.length > 40) foods.shift();
  foods.push({ x: x, y: y, amt: 1 });
}

canvas.addEventListener('pointerdown', function (e) {
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  var p = pos(e);
  drawing = true; lastX = p[0]; lastY = p[1]; carry = 0;
  if (nutrient) { dropFood(p[0], p[1]); } else { startAt(p[0], p[1]); }
  paintOnce();
});
canvas.addEventListener('pointermove', function (e) {
  if (!drawing) return;
  var p = pos(e);
  var d = Math.hypot(p[0] - lastX, p[1] - lastY);
  carry += d;
  var step = nutrient ? 26 : 16;
  if (carry >= step) {
    carry = 0;
    if (nutrient) dropFood(p[0], p[1]); else startAt(p[0], p[1]);
  }
  lastX = p[0]; lastY = p[1];
  paintOnce();
});
function up() { drawing = false; }
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);

foodBtn.addEventListener('click', function () {
  nutrient = !nutrient;
  foodBtn.textContent = 'Nutrient: ' + (nutrient ? 'on (click to drop food)' : 'off');
  foodBtn.setAttribute('aria-pressed', nutrient ? 'true' : 'false');
});
sporeBtn.addEventListener('click', function () { newSpore(); });
function setPaused(p) {
  paused = p;
  pauseBtn.textContent = paused ? 'Play' : 'Pause';
  pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
}
pauseBtn.addEventListener('click', function () { setPaused(!paused); });

function newSpore() {
  seed = Math.floor(Math.random() * 99999) + 1; rs = seed;
  seedEl.textContent = 'spore no. ' + seed;
  resetState();
  var x = W * (0.25 + rnd() * 0.5), y = H * (0.25 + rnd() * 0.5);
  /* germinate: several threads leave the spore in different directions */
  var n = 3 + Math.floor(rnd() * 3);
  for (var i = 0; i < n; i++) newTip(x, y, (i / n) * Math.PI * 2 + rnd() * 0.6, null, true);
  paintOnce();
}

/* ---------- loop ---------- */
var last = 0, needPaint = true;
function paintOnce() { needPaint = true; }
function frame(t) {
  var dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (!paused) { simulate(dt); needPaint = true; }
  if (needPaint) { draw(); needPaint = false; }
  requestAnimationFrame(frame);
}

function resize() {
  var w = stage.clientWidth, h = stage.clientHeight;
  if (w === W && h === H) return;
  W = w; H = h; canvas.width = W; canvas.height = H;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  if (grid) rebuildGrid();
  paintOnce();
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);

W = stage.clientWidth; H = stage.clientHeight; canvas.width = W; canvas.height = H;
canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
nutrient = false;
paused = false;
newSpore();
setPaused(reduced);
requestAnimationFrame(function (t) { last = t; frame(t); });
})();
