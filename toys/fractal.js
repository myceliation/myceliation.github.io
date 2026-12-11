/* License: VPL (Viral Public License) - see ../LICENSE */
(function () {
'use strict';

var stage = document.getElementById('stage');
var canvas = document.getElementById('c');
var ctx = canvas.getContext('2d');
var note = document.getElementById('note');
var setEl = document.getElementById('set');
var palEl = document.getElementById('pal');
var holdBtn = document.getElementById('hold');

var MIN_SCALE_FACTOR = 1e-13;   /* deepest zoom before double precision runs out */

/* ---------- palettes ---------- */
var STOPS = {
  spore:  [[0, 20, 12, 6], [0.25, 74, 44, 22], [0.5, 150, 100, 56], [0.75, 214, 176, 120], [1, 244, 232, 204]],
  bio:    [[0, 2, 6, 22], [0.25, 8, 40, 110], [0.5, 10, 150, 190], [0.75, 90, 255, 170], [1, 220, 255, 240]],
  lichen: [[0, 36, 40, 30], [0.25, 96, 112, 70], [0.5, 150, 170, 90], [0.75, 200, 210, 120], [1, 232, 236, 190]]
};
var lut = new Uint32Array(512);
var inside = 0xff000000;
function buildLut(name) {
  var st = STOPS[name];
  for (var i = 0; i < 512; i++) {
    /* mirror so the cycle has no seam */
    var u = i < 256 ? i / 255 : (511 - i) / 255;
    var k = 0; while (k < st.length - 2 && u > st[k + 1][0]) k++;
    var a = st[k], b = st[k + 1], f = (u - a[0]) / (b[0] - a[0]);
    var r = a[1] + (b[1] - a[1]) * f, g = a[2] + (b[2] - a[2]) * f, bl = a[3] + (b[3] - a[3]) * f;
    lut[i] = 0xff000000 | (bl << 16) | (g << 8) | r;
  }
  inside = name === 'spore' ? 0xff06090c : name === 'bio' ? 0xff160604 : 0xff12140f;
}

/* ---------- view ---------- */
var W = 0, H = 0;
var julia = false, jc = [-0.7, 0.27015], hold = false;
var view = { cx: -0.5, cy: 0, s: 0.004 };   /* s = complex units per pixel */
var startScale = 0.004;
var gen = 0;           /* render generation: a new one cancels the old */
var timer = 0;

function homeView() {
  var w = Math.max(W, 1), h = Math.max(H, 1);
  var span = julia ? 3.2 : 3.6;
  startScale = span / Math.min(w, h * 1.4);
  view.s = startScale; view.cx = julia ? 0 : -0.5; view.cy = 0;
}

function resize() {
  var w = stage.clientWidth, h = stage.clientHeight;
  if (w === W && h === H) return;
  var oldW = W;
  W = w; H = h; canvas.width = W; canvas.height = H;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  if (!oldW) homeView();
  render();
}

/* ---------- rendering (progressive, time-sliced) ---------- */
function maxIter() {
  var depth = Math.log(startScale / view.s) / Math.LN2;
  return Math.min(4000, Math.floor(90 + 28 * Math.max(0, depth)));
}

function render() {
  clearTimeout(timer);
  var myGen = ++gen;
  var sizes = [16, 8, 4, 2, 1], pass = 0;
  var iters = maxIter();
  var snap = { cx: view.cx, cy: view.cy, s: view.s, w: W, h: H, julia: julia, jc: jc.slice() };
  updateNote(iters, 0);

  function runPass() {
    if (myGen !== gen) return;
    var px = sizes[pass];
    var w = Math.ceil(snap.w / px), h = Math.ceil(snap.h / px);
    var off = document.createElement('canvas'); off.width = w; off.height = h;
    var octx = off.getContext('2d'), img = octx.createImageData(w, h), buf = new Uint32Array(img.data.buffer);
    var y = 0;
    function slice() {
      if (myGen !== gen) return;
      var t0 = performance.now();
      while (y < h) {
        var im = snap.cy + (y * px + px / 2 - snap.h / 2) * snap.s;
        for (var x = 0; x < w; x++) {
          var re = snap.cx + (x * px + px / 2 - snap.w / 2) * snap.s;
          buf[y * w + x] = pixel(re, im, iters, snap);
        }
        y++;
        if ((y & 3) === 0 && performance.now() - t0 > 14) break;
      }
      if (y < h) { timer = setTimeout(slice, 0); return; }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, w * px, h * px);
      pass++;
      updateNote(iters, pass);
      if (pass < sizes.length) timer = setTimeout(runPass, 0);
    }
    slice();
  }
  runPass();
}

function pixel(re, im, iters, snap) {
  var zr, zi, cr, ci;
  if (snap.julia) { zr = re; zi = im; cr = snap.jc[0]; ci = snap.jc[1]; }
  else {
    cr = re; ci = im; zr = 0; zi = 0;
    /* skip the main cardioid and the period-2 bulb */
    var q = (re - 0.25) * (re - 0.25) + im * im;
    if (q * (q + (re - 0.25)) <= 0.25 * im * im || (re + 1) * (re + 1) + im * im <= 0.0625) return inside;
  }
  var i = 0, zr2 = zr * zr, zi2 = zi * zi;
  while (i < iters && zr2 + zi2 <= 256) {
    zi = 2 * zr * zi + ci; zr = zr2 - zi2 + cr;
    zr2 = zr * zr; zi2 = zi * zi; i++;
  }
  if (i >= iters) return inside;
  var sm = i + 1 - Math.log(Math.log(zr2 + zi2) / 2) / Math.LN2;   /* smooth count */
  return lut[(Math.floor(sm * 6) % 512 + 512) % 512];
}

var lastPass = 0;
function updateNote(iters, pass) {
  lastPass = pass;
  var z = startScale / view.s;
  var zs = z < 1000 ? z.toFixed(z < 10 ? 1 : 0) : z.toExponential(1).replace('e+', ' x 10^');
  var txt = 'Zoom depth: ' + zs + 'x   Detail: ' + iters + ' steps   ' + (pass >= 5 ? 'done' : 'refining...');
  if (julia) txt += '   c = ' + jc[0].toFixed(4) + (jc[1] < 0 ? ' - ' : ' + ') + Math.abs(jc[1]).toFixed(4) + 'i' + (hold ? ' (held)' : '');
  note.textContent = txt + '   Click to zoom in, right-click or the button to zoom out.';
}

/* ---------- zoom / pan ---------- */
function toComplex(px, py) {
  return [view.cx + (px - W / 2) * view.s, view.cy + (py - H / 2) * view.s];
}
function zoomAt(px, py, factor) {
  var p = toComplex(px, py);
  var ns = view.s / factor;
  if (ns < startScale * MIN_SCALE_FACTOR * 1e3 && factor > 1) { note.textContent = 'That is as deep as this toy can go: past here the numbers run out of digits.'; return; }
  if (ns > startScale * 4 && factor < 1) ns = startScale * 4;
  /* keep the clicked point under the cursor if zooming out, centre on it if zooming in */
  if (factor > 1) { view.cx = p[0]; view.cy = p[1]; }
  else { view.cx = p[0] - (px - W / 2) * ns; view.cy = p[1] - (py - H / 2) * ns; }
  view.s = ns;
  render();
}

/* ---------- pointer handling ---------- */
var pts = {};        /* active pointers */
var down = null;     /* {x,y,t,moved} for a single-pointer gesture */
var pinch = null;
var cvRect = function () { return canvas.getBoundingClientRect(); };

function setJuliaFromPointer(px, py) {
  /* c is the point at the same place in the standard Mandelbrot frame */
  var m = Math.min(W, H * 1.4), sc = 3.6 / m;
  jc = [-0.5 + (px - W / 2) * sc, (py - H / 2) * sc];
}
var jqueued = false;
function queueJulia() {
  if (jqueued) return; jqueued = true;
  requestAnimationFrame(function () { jqueued = false; render(); });
}

canvas.addEventListener('contextmenu', function (e) {
  e.preventDefault();
  var r = cvRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, 0.5);
});
canvas.addEventListener('pointerdown', function (e) {
  if (e.button === 2) return;
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  var r = cvRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  pts[e.pointerId] = { x: x, y: y };
  var ids = Object.keys(pts);
  if (ids.length === 2) {
    var a = pts[ids[0]], b = pts[ids[1]];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, c: toComplex((a.x + b.x) / 2, (a.y + b.y) / 2) };
    down = null;
  } else if (ids.length === 1) {
    down = { x: x, y: y, sx: x, sy: y, cx: view.cx, cy: view.cy, moved: false, touch: e.pointerType !== 'mouse' };
  }
});
canvas.addEventListener('pointermove', function (e) {
  var r = cvRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (pts[e.pointerId]) { pts[e.pointerId].x = x; pts[e.pointerId].y = y; }
  var ids = Object.keys(pts);
  if (pinch && ids.length >= 2) {
    var a = pts[ids[0]], b = pts[ids[1]];
    var d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > 10 && pinch.d > 10) {
      var ns = Math.max(startScale * MIN_SCALE_FACTOR * 1e3, Math.min(startScale * 4, pinch.s * pinch.d / d));
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      view.s = ns;
      view.cx = pinch.c[0] - (mx - W / 2) * ns; view.cy = pinch.c[1] - (my - H / 2) * ns;
      queueJulia();
    }
    return;
  }
  if (down && ids.length === 1) {
    if (!down.moved && Math.hypot(x - down.sx, y - down.sy) > 6) down.moved = true;
    var panMode = !julia || hold;
    if (down.moved && panMode) {
      view.cx = down.cx - (x - down.sx) * view.s; view.cy = down.cy - (y - down.sy) * view.s;
      queueJulia();
    }
  }
  if (julia && !hold && (e.pointerType === 'mouse' || down)) {
    setJuliaFromPointer(x, y); queueJulia();
  }
});
function endPointer(e) {
  var r = cvRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  var wasSingle = Object.keys(pts).length === 1;
  delete pts[e.pointerId];
  if (Object.keys(pts).length < 2) pinch = null;
  if (down && wasSingle && e.type === 'pointerup' && !down.moved && e.button !== 2) zoomAt(x, y, 2);
  if (Object.keys(pts).length === 0) down = null;
  else if (pinch === null && Object.keys(pts).length === 1) down = null;
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', function (e) {
  e.preventDefault();
  var r = cvRect();
  zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.5 : 1 / 1.5);
}, { passive: false });

/* ---------- controls ---------- */
setEl.addEventListener('change', function () {
  julia = setEl.value === 'j';
  holdBtn.hidden = !julia;
  hold = false; holdBtn.setAttribute('aria-pressed', 'false');
  homeView(); render();
});
palEl.addEventListener('change', function () { buildLut(palEl.value); render(); });
document.getElementById('out').addEventListener('click', function () { zoomAt(W / 2, H / 2, 0.5); });
document.getElementById('reset').addEventListener('click', function () { homeView(); render(); });
holdBtn.addEventListener('click', function () {
  hold = !hold; holdBtn.setAttribute('aria-pressed', hold ? 'true' : 'false'); updateNote(maxIter(), lastPass);
});
var rzt = 0;
window.addEventListener('resize', function () { clearTimeout(rzt); rzt = setTimeout(resize, 80); });
if (window.ResizeObserver) new ResizeObserver(function () { clearTimeout(rzt); rzt = setTimeout(resize, 80); }).observe(stage);

buildLut('spore');
resize();
})();
