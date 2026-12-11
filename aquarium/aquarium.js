/* Aquarium of small drifting things.
   Everything is drawn pixel by pixel into a small canvas that CSS scales up.
   Original drawing code; the motifs follow plates by Ernst Haeckel (public domain). */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var cv = document.getElementById('tank');
  var ctx = cv.getContext('2d');
  var wrap = document.getElementById('wrap');
  var cardEl = document.getElementById('card');
  var figsEl = document.getElementById('figs');
  var modeBtn = document.getElementById('mode');
  var freshBtn = document.getElementById('fresh');
  var seedInfo = document.getElementById('seedinfo');
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduce = mq.matches;

  /* ---------- palette ---------- */
  function pack(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255);
  }
  var CREAM = pack('#f1e8d2'), SEPIA = pack('#4a3524'), SEPIA2 = pack('#7a5a3c');
  var PAPER = pack('#efe6d0'), PAPER2 = pack('#e0d2b0'), PAPER3 = pack('#d3c29a');
  var HUES = [
    { light: pack('#b7d6c3'), mid: pack('#8fb8a0'), deep: pack('#4a7a68') },   /* sea green */
    { light: pack('#e6bdb5'), mid: pack('#d4a39b'), deep: pack('#9c5f5f') },   /* dusty rose */
    { light: pack('#b5c8de'), mid: pack('#8ea8c4'), deep: pack('#4a6485') }    /* slate blue */
  ];
  var WATER = ['#15404c', '#11353f', '#0d2b36', '#0a2230', '#081a27', '#06131d'].map(pack);

  /* ---------- state ---------- */
  var W = 300, H = 200, SC = 3, img = null, buf32 = null;
  var bgTank = null, bgPlate = null;
  var specs = [], snow = [];
  var mode = 'tank', pinned = null;
  var seed = 1, plateNo = 1;
  var t = 0, last = 0, running = false, rafId = 0, queued = false;
  var FA = 1; /* fill alpha multiplier */

  /* ---------- random ---------- */
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  function rr(r, a, b) { return a + (b - a) * r(); }
  function ri(r, a, b) { return Math.floor(rr(r, a, b + 1)); }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function shuffle(r, arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), x = arr[i]; arr[i] = arr[j]; arr[j] = x;
    }
    return arr;
  }

  /* ---------- pixel primitives ---------- */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function px(x, y, c) {
    if (x >= 0 && y >= 0 && x < W && y < H) buf32[y * W + x] = c;
  }
  function dpx(x, y, c, a) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    if (a >= 1 || (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < a) buf32[y * W + x] = c;
  }
  function line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy, n = 0;
    for (;;) {
      px(x0, y0, c);
      if ((x0 === x1 && y0 === y1) || n++ > 2000) break;
      var e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }

  /* current specimen transform */
  var tcx = 0, tcy = 0, ts = 1, tc = 1, tsn = 0, tfx = 1, tox = 0, toy = 0;
  function setT(sp) {
    tcx = sp.x; tcy = sp.y; ts = sp.s; tc = Math.cos(sp.rot); tsn = Math.sin(sp.rot);
    tfx = sp.fx; tox = sp.ox; toy = sp.oy;
  }
  function X(lx, ly) { lx = (lx - tox) * tfx; ly = ly - toy; return tcx + ts * (tc * lx - tsn * ly); }
  function Y(lx, ly) { lx = (lx - tox) * tfx; ly = ly - toy; return tcy + ts * (tsn * lx + tc * ly); }
  function ln(ax, ay, bx, by, c) { line(X(ax, ay), Y(ax, ay), X(bx, by), Y(bx, by), c); }
  function pl(ax, ay, c) { px(Math.round(X(ax, ay)), Math.round(Y(ax, ay)), c); }
  function poly(pts, c) {
    for (var i = 2; i < pts.length; i += 2) ln(pts[i - 2], pts[i - 1], pts[i], pts[i + 1], c);
  }
  function ell(cx, cy, rx, ry, c, a0, a1) {
    a0 = a0 || 0; a1 = a1 == null ? TAU : a1;
    var n = Math.max(10, Math.ceil((rx + ry) * ts * 1.6)), pts = [];
    for (var i = 0; i <= n; i++) {
      var a = a0 + (a1 - a0) * i / n;
      pts.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
    }
    poly(pts, c);
  }
  /* fill a local-space region: fn(lx, ly) returns alpha 0..1 */
  function fillL(x0, y0, x1, y1, fn, c) {
    var xs = [X(x0, y0), X(x1, y0), X(x0, y1), X(x1, y1)];
    var ys = [Y(x0, y0), Y(x1, y0), Y(x0, y1), Y(x1, y1)];
    var minx = Math.floor(Math.min.apply(null, xs)), maxx = Math.ceil(Math.max.apply(null, xs));
    var miny = Math.floor(Math.min.apply(null, ys)), maxy = Math.ceil(Math.max.apply(null, ys));
    if (minx < 0) minx = 0;
    if (miny < 0) miny = 0;
    if (maxx >= W) maxx = W - 1;
    if (maxy >= H) maxy = H - 1;
    for (var y = miny; y <= maxy; y++) {
      for (var x = minx; x <= maxx; x++) {
        var dx = (x - tcx) / ts, dy = (y - tcy) / ts;
        var a = fn((tc * dx + tsn * dy) * tfx + tox, -tsn * dx + tc * dy + toy);
        if (a > 0) dpx(x, y, c, a * FA);
      }
    }
  }
  function fillEll(cx, cy, rx, ry, a, c) {
    fillL(cx - rx, cy - ry, cx + rx, cy + ry, function (x, y) {
      var u = (x - cx) / rx, v = (y - cy) / ry;
      return u * u + v * v <= 1 ? a : 0;
    }, c);
  }

  /* ---------- tiny 3x5 font ---------- */
  var FONT = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111',
    '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010',
    '8': '111101111101111', '9': '111101111001111', 'P': '111101111100100', 'L': '100100100100111',
    'A': '010101111101101', 'T': '111010010010010', 'E': '111100111100111', ' ': '000000000000000'
  };
  function textW(s) { return s.length * 4 - 1; }
  function text(s, cx, y, c) {
    var x0 = Math.round(cx - textW(s) / 2);
    for (var i = 0; i < s.length; i++) {
      var g = FONT[s.charAt(i)] || FONT[' '];
      for (var k = 0; k < 15; k++) if (g.charAt(k) === '1') px(x0 + i * 4 + (k % 3), y + Math.floor(k / 3), c);
    }
  }

  /* ---------- specimen drawing (local units, y down) ---------- */
  function drawRad(sp, t, col) {
    var p = sp.p, R = p.R, n = p.n, rings = [], k, j, a;
    fillL(-R - 1, -R - 1, R + 1, R + 1, function (x, y) { return x * x + y * y <= R * R ? 0.4 : 0; }, col.fill);
    for (k = 0; k < p.rings.length; k++) {
      var r = R * p.rings[k], off = k * p.twist * Math.PI / n, V = [];
      for (j = 0; j < n; j++) { a = TAU * j / n + off; V.push([r * Math.cos(a), r * Math.sin(a)]); }
      rings.push(V);
    }
    for (k = 0; k < rings.length; k++) {
      var V2 = rings[k];
      if (k === 0 && p.round) ell(0, 0, R, R, col.line);
      else for (j = 0; j < n; j++) ln(V2[j][0], V2[j][1], V2[(j + 1) % n][0], V2[(j + 1) % n][1], col.line);
      if (k + 1 < rings.length) {
        var V3 = rings[k + 1];
        for (j = 0; j < n; j++) {
          ln(V2[j][0], V2[j][1], V3[j][0], V3[j][1], col.line);
          if (p.diag) ln(V2[j][0], V2[j][1], V3[(j + 1) % n][0], V3[(j + 1) % n][1], col.line);
        }
      }
    }
    var inner = rings[rings.length - 1];
    for (j = 0; j < n; j++) ln(0, 0, inner[j][0], inner[j][1], col.line);
    for (j = 0; j < n; j++) {
      a = TAU * j / n;
      var L = p.L * (j % 2 ? p.short : 1), ca = Math.cos(a), sa = Math.sin(a);
      ln(R * ca, R * sa, (R + L) * ca, (R + L) * sa, col.line);
      if (p.fork && j % 2 === 0) {
        for (var s2 = -1; s2 <= 1; s2 += 2) {
          var b = a + s2 * 0.5, m = R + L * 0.62;
          ln(m * ca, m * sa, m * ca + L * 0.32 * Math.cos(b), m * sa + L * 0.32 * Math.sin(b), col.line);
        }
      }
    }
    fillEll(0, 0, 2.6, 2.6, 1, col.acc);
  }

  function diaH(p, x) { var u = x / p.rx; return u * u >= 1 ? 0 : p.ry * Math.pow(1 - u * u, 0.55); }
  function drawDia(sp, t, col) {
    var p = sp.p, i, a;
    if (p.pen) {
      var rx = p.rx, ry = p.ry, up = [], dn = [];
      fillL(-rx, -ry, rx, ry, function (x, y) { return Math.abs(y) < diaH(p, x) ? 0.4 : 0; }, col.fill);
      for (i = 0; i <= 40; i++) {
        var x = -rx + 2 * rx * i / 40, h = diaH(p, x);
        up.push(x, -h); dn.push(x, h);
      }
      poly(up, col.line); poly(dn, col.line);
      for (i = -p.ns; i <= p.ns; i++) {
        var xx = i * p.step, hh = diaH(p, xx);
        if (hh < 1 || Math.abs(xx) < 1.5) continue;
        ln(xx, hh * 0.2, xx, hh * 0.92, col.line); ln(xx, -hh * 0.2, xx, -hh * 0.92, col.line);
      }
      ln(-rx * 0.85, 0, rx * 0.85, 0, col.line);
      fillEll(0, 0, 1.8, 1.4, 1, col.acc); fillEll(-rx * 0.82, 0, 1.2, 1.2, 1, col.acc); fillEll(rx * 0.82, 0, 1.2, 1.2, 1, col.acc);
    } else {
      var R = p.R;
      fillEll(0, 0, R, R, 0.4, col.fill);
      ell(0, 0, R, R, col.line); ell(0, 0, R * 0.9, R * 0.9, col.line); ell(0, 0, R * 0.38, R * 0.38, col.line);
      for (i = 0; i < p.m; i++) {
        a = TAU * i / p.m;
        var r0 = R * 0.4, r1 = R * (i % 2 ? 0.74 : 0.88);
        ln(r0 * Math.cos(a), r0 * Math.sin(a), r1 * Math.cos(a), r1 * Math.sin(a), col.line);
      }
      for (i = 0; i < p.m / 2; i++) {
        a = TAU * (i + 0.5) / (p.m / 2);
        pl(R * 0.2 * Math.cos(a), R * 0.2 * Math.sin(a), col.acc);
      }
      fillEll(0, 0, 1.5, 1.5, 1, col.acc);
    }
  }

  function drawMed(sp, t, col) {
    var p = sp.p, ph = t * p.speed + p.ph, pu = Math.sin(ph);
    var w = p.bw * (1 - 0.1 * pu), h = p.bh * (1 + 0.12 * pu), i, j, pts = [];
    fillL(-w - 1, -h - 1, w + 1, 1, function (x, y) {
      if (y > 0.12 * h * (1 - x * x / (w * w))) return 0;
      var u = x / w, v = y / h;
      return u * u + v * v <= 1 ? 0.42 : 0;
    }, col.fill);
    for (i = 0; i <= 28; i++) { var a = Math.PI * i / 28; pts.push(w * Math.cos(a), -h * Math.sin(a)); }
    poly(pts, col.line);
    pts = [];
    for (i = 0; i <= 14; i++) { var x = -w + 2 * w * i / 14; pts.push(x, 0.12 * h * (1 - x * x / (w * w))); }
    poly(pts, col.line);
    for (i = 1; i <= p.canals; i++) {
      var ang = Math.PI * i / (p.canals + 1);
      ln(0, -h * 0.97, w * Math.cos(ang) * 0.97, -h * 0.03, col.line);
    }
    ell(-w * 0.36, -h * 0.42, w * 0.2, h * 0.1, col.acc, Math.PI, TAU);
    ell(w * 0.36, -h * 0.42, w * 0.2, h * 0.1, col.acc, Math.PI, TAU);
    for (j = 0; j < p.nt; j++) {
      var xj = -w * 0.96 + 1.92 * w * j / (p.nt - 1), yj = 0.12 * h * (1 - xj * xj / (w * w));
      var len = p.tl * (0.7 + 0.3 * Math.cos(j * 1.7)), prev = null;
      for (i = 0; i <= len; i += 1.5) {
        var tx = xj * (1 + 0.08 * pu) + Math.sin(ph * 0.8 - i * 0.4 + j) * 1.6 * (i / len);
        if (prev) ln(prev[0], prev[1], tx, yj + i, col.line);
        prev = [tx, yj + i];
      }
    }
    for (j = -1; j <= 1; j += 2) {
      for (var d = 0; d < 2; d++) {
        var x0 = j * (1.4 + d * 1.6), prev2 = [0, 0];
        for (i = 1; i <= 8; i++) {
          var f = i / 8, ax = x0 + j * f * 2 + Math.sin(ph * 0.9 + f * 6 + j + d) * 2.4 * f, ay = f * p.arm;
          ln(prev2[0], prev2[1], ax, ay, col.acc); ln(prev2[0] + 1, prev2[1], ax + 1, ay, col.acc);
          prev2 = [ax, ay];
        }
      }
    }
  }

  function sipX(p, y, t) {
    var u = (y + p.hh) / (2 * p.hh);
    return p.amp * (0.2 + 0.8 * u) * Math.sin(y * p.fq + t * p.sp + p.ph);
  }
  /* A long chain colony: a float at the top, a run of swimming bells,
     then many evenly spaced groups of zooids, each with a fine dangling tentacle. */
  function drawSip(sp, t, col) {
    var p = sp.p, hh = p.hh, y, k, prev = null;
    for (y = -hh + 8; y <= hh - 9; y += 1.5) {
      var x = sipX(p, y, t);
      if (prev) ln(prev[0], prev[1], x, y, col.line);
      prev = [x, y];
    }
    var fy = -hh + 5, fx = sipX(p, fy, t);
    fillEll(fx, fy, 3.2, 5.6, 0.85, col.acc);
    ell(fx, fy, 3.2, 5.6, col.line);
    ln(fx, fy - 5.6, fx + 0.8, fy - 8.4, col.line);
    for (k = 0; k < p.nN; k++) {
      var ny = -hh + 13 + k * 4.4, nx = sipX(p, ny, t);
      for (var s = -1; s <= 1; s += 2) {
        var puls = Math.sin(t * 2.4 - k * 0.7 + (s > 0 ? 0.5 : 0));
        var rx = 3 * (1 + 0.12 * puls), ry = 2.2 * (1 - 0.2 * puls), ex = nx + s * 3;
        fillEll(ex, ny, rx, ry, 0.55, col.fill);
        ell(ex, ny, rx, ry, col.line);
      }
    }
    var yE = -hh + 13 + p.nN * 4.4 + 3, yS = hh - 14, nG = Math.floor((yS - yE) / p.gap);
    for (k = 0; k < nG; k++) {
      var cy = yE + k * p.gap, cx = sipX(p, cy, t), side = k % 2 ? 1 : -1;
      var gx = cx + side * 2.8, gy = cy + 1.2;
      ln(cx, cy, gx, gy, col.line);
      ln(cx, cy, cx - side * 3.2, cy - 1.4, col.line); ln(cx - side * 3.2, cy - 1.4, cx - side * 2.8, cy + 1.4, col.line);
      fillEll(gx, gy, 1.7, 2.6, 1, col.acc); ell(gx, gy, 1.7, 2.6, col.line);
      var len = p.tl * (0.7 + 0.3 * Math.abs(Math.sin(k * 1.9 + p.ph))), pv = [gx, gy + 2.6];
      for (var i = 1; i <= len; i += 1.5) {
        var tx = gx + Math.sin(t * 1.1 + i * 0.3 + k) * 1.0 * (i / len) + side * 0.1 * i, ty = gy + 2.6 + i;
        ln(pv[0], pv[1], tx, ty, col.line); pv = [tx, ty];
        if (Math.round(i / 1.5) % 2 === 1) pl(tx + side, ty, col.acc);
      }
    }
    var ty0 = hh - 9, tx0 = sipX(p, ty0, t);
    fillEll(tx0, ty0, 1.8, 2.2, 1, col.acc); ell(tx0, ty0, 1.8, 2.2, col.line);
  }

  function drawCop(sp, t, col) {
    var p = sp.p, ph = t * p.sp, i, s;
    fillEll(6, 0, 9, 4.8, 0.5, col.fill); ell(6, 0, 9, 4.8, col.line);
    for (i = 0; i < 4; i++) {
      var cx = -3 - i * 3.6, ry = 4.2 - i * 0.5;
      fillEll(cx, 0, 2.4, ry, 0.4, col.fill); ell(cx, 0, 2.4, ry, col.line);
    }
    for (i = 0; i < 3; i++) ell(-17.5 - i * 2.6, 0, 1.4, 1.7 - i * 0.2, col.line);
    for (s = -1; s <= 1; s += 2) {
      ln(-23.5, s * 0.8, -27, s * 2.4, col.line);
      for (i = -1; i <= 1; i++) ln(-27, s * 2.4, -30, s * 2.4 + i * 1.2, col.line);
      if (p.eggs) { fillEll(-19, s * 3.2, 3, 1.9, 0.9, col.acc); ell(-19, s * 3.2, 3, 1.9, col.line); }
      var q0 = [14, s * 2], q1 = [20, s * 9], q2 = [3, s * (13 + Math.sin(ph * 0.7 + s) * 1.5)], prev = q0;
      for (i = 1; i <= 10; i++) {
        var f = i / 10, g = 1 - f;
        var qx = g * g * q0[0] + 2 * g * f * q1[0] + f * f * q2[0], qy = g * g * q0[1] + 2 * g * f * q1[1] + f * f * q2[1];
        ln(prev[0], prev[1], qx, qy, col.line);
        if (i % 2 === 0) ln(qx, qy, qx + 0.5, qy + s * 1.8, col.line);
        prev = [qx, qy];
      }
      for (i = 0; i < 4; i++) {
        var lx = -1 - i * 3.6, sw = Math.sin(ph * 1.7 + i * 0.8 + (s > 0 ? 1.2 : 0));
        var y0 = s * (4.2 - i * 0.5), y1 = s * (7.5 - i * 0.4);
        ln(lx, y0, lx - 2 + sw * 1.6, y1, col.line);
        ln(lx - 2 + sw * 1.6, y1, lx - 3.4 + sw * 2.2, y1 + s * 1.4, col.line);
      }
      ln(13, s * 1.5, 16, s * 4.5 + Math.sin(ph * 2 + s) * 0.8, col.line);
    }
    fillEll(13, 0, 1.4, 1.4, 1, col.acc);
    ln(15, 0, 18, 0, col.line);
  }

  /* ---------- specimen creation ---------- */
  var NAMES = {
    rad: { pre: ['Acantho', 'Hexa', 'Actino', 'Stauro', 'Thalasso', 'Halio', 'Podo', 'Dictyo'], suf: ['sphaera', 'cyrtis', 'metra', 'trema', 'ptera', 'cantha'] },
    dia: { pre: ['Navi', 'Cosci', 'Aulaco', 'Pleuro', 'Triceratio', 'Arachno', 'Eupodi'], suf: ['discus', 'cymbella', 'neis', 'sira', 'nema', 'phora'] },
    med: { pre: ['Aequo', 'Pelagi', 'Thaumato', 'Cyaneo', 'Mitro', 'Rhizo', 'Ochro'], suf: ['medusa', 'copia', 'cyste', 'stoma', 'charis', 'nema'] },
    sip: { pre: ['Chorda', 'Helico', 'Anthemo', 'Stepha', 'Rhizo', 'Phyllo', 'Nemato'], suf: ['physa', 'phyes', 'nema', 'carpa', 'zoon', 'cormis'] },
    cop: { pre: ['Calano', 'Cyclo', 'Harpa', 'Oitho', 'Pontello', 'Temoro', 'Candaco'], suf: ['pus', 'poda', 'soma', 'ctes', 'pina', 'cera'] }
  };
  var EPITHETS = ['elegans', 'pelagica', 'gracilis', 'aculeata', 'tenuis', 'vitrea', 'spinosa', 'minor', 'borealis', 'regularis', 'ornata', 'fragilis', 'lucida', 'hyalina', 'cristata', 'major'];
  var INFO = {
    rad: ['Radiolarian', 'Radiolarians are single-celled marine organisms that build a glassy skeleton, often with a regular, spiky pattern.'],
    dia: ['Diatom', 'Diatoms are single-celled algae that live inside a glass-like shell in two halves, and they make a large share of the ocean\'s food and oxygen.'],
    med: ['Medusa', 'A medusa is the free-swimming stage of a jellyfish or a close relative; it swims by squeezing its bell and has no brain.'],
    sip: ['Siphonophore', 'A siphonophore looks like one animal but is a colony of many connected bodies called zooids, and some colonies are among the longest animals known.'],
    cop: ['Copepod', 'Copepods are small crustaceans, usually a few millimetres long or less, and they are among the most numerous animals on Earth.']
  };

  function makeSpec(kind, idx, sd, variant) {
    var r = rng(sd), p = {}, sp = { kind: kind, idx: idx, hue: ri(r, 0, 2) };
    var nm = NAMES[kind];
    sp.name = pick(r, nm.pre) + pick(r, nm.suf);
    sp.name = sp.name.charAt(0).toUpperCase() + sp.name.slice(1) + ' ' + pick(r, EPITHETS);
    p.ph = r() * TAU;
    if (kind === 'rad') {
      p.n = pick(r, [6, 8, 8, 10, 12]); p.R = rr(r, 9, 13); p.L = rr(r, 6, 10); p.short = rr(r, 0.4, 0.8);
      p.rings = r() < 0.5 ? [1, 0.66, 0.34] : [1, 0.62, 0.3, 0.14]; p.twist = r() < 0.5 ? 0 : 1;
      p.diag = r() < 0.6; p.fork = r() < 0.6; p.round = r() < 0.4;
      sp.hw = sp.hh = p.R + p.L + 1; sp.ox = sp.oy = 0; sp.base = 1.1; sp.draw = drawRad;
    } else if (kind === 'dia') {
      p.pen = variant === 'pen';
      if (p.pen) {
        p.rx = rr(r, 15, 20); p.ry = rr(r, 5, 7.5); p.step = rr(r, 1.7, 2.2); p.ns = Math.floor(p.rx * 0.9 / p.step);
        sp.hw = p.rx + 2; sp.hh = p.ry + 2;
      } else {
        p.R = rr(r, 10, 14); p.m = pick(r, [24, 28, 32, 36]);
        sp.hw = sp.hh = p.R + 2;
      }
      sp.ox = sp.oy = 0; sp.base = 1.2; sp.draw = drawDia;
    } else if (kind === 'med') {
      p.bw = rr(r, 12, 16); p.bh = rr(r, 10, 14); p.canals = pick(r, [4, 6, 8]); p.nt = ri(r, 12, 18);
      p.tl = rr(r, 14, 24); p.arm = rr(r, 11, 16); p.speed = rr(r, 1.3, 1.8);
      sp.ox = 0; sp.oy = (-p.bh + p.tl) / 2; sp.hw = p.bw * 1.1 + 2; sp.hh = (p.bh + p.tl) / 2 + 2; sp.base = 1.1; sp.draw = drawMed;
    } else if (kind === 'sip') {
      p.hh = rr(r, 64, 72); p.amp = rr(r, 3, 5); p.fq = rr(r, 0.09, 0.12); p.sp = rr(r, 0.5, 0.9);
      p.nN = ri(r, 5, 7); p.gap = rr(r, 5.2, 5.8); p.tl = rr(r, 10, 14);
      sp.ox = sp.oy = 0; sp.hw = p.amp + 9; sp.hh = p.hh + 2; sp.base = 1.15; sp.draw = drawSip;
    } else {
      p.sp = rr(r, 4, 6); p.eggs = r() < 0.5;
      sp.ox = -4; sp.oy = 0; sp.hw = 27; sp.hh = 15; sp.base = 0.95; sp.draw = drawCop;
    }
    sp.p = p;
    sp.spin = (kind === 'rad' || kind === 'dia') ? rr(r, -0.18, 0.18) : 0;
    sp.vx = rr(r, -5, 5); sp.vy = rr(r, -2, 3);
    sp.tilt = rr(r, 0.1, 0.25); sp.tph = r() * TAU;
    sp.heading = r() * TAU; sp.burst = 0; sp.nextBurst = rr(r, 0.5, 3);
    sp.jit = rr(r, 0.85, 1.15);
    sp.rot = (kind === 'rad' || kind === 'dia') ? r() * TAU : 0;
    sp.fx = 1; sp.s = 1; sp.x = 0; sp.y = 0; sp.num = idx + 1; sp.slotX = 0; sp.slotY = 0;
    sp.tx = 0; sp.ty = 0; sp.tsc = 1; sp.tankS = 1; sp.trot = 0; sp.tfx = 1; sp.r = r;
    return sp;
  }

  function kscale() { return W < 220 ? 0.78 : 1; }

  function newSet(sd) {
    seed = sd; plateNo = 1 + (sd % 100);
    var r = rng(sd), kinds = shuffle(r, ['rad', 'rad', 'rad', 'rad', 'dia', 'dia', 'sip', 'sip', 'med', 'med', 'cop', 'cop']);
    var diaSeen = 0, i;
    specs = kinds.map(function (k, i) {
      var v = null;
      if (k === 'dia') { v = diaSeen === 0 ? 'pen' : 'cen'; diaSeen++; }
      return makeSpec(k, i, sd * 31 + i * 7919 + 13, v);
    });
    pinned = null;
    snow = [];
    for (i = 0; i < 36; i++) snow.push({ x: r() * W, y: r() * H, v: rr(r, 1, 4), a: rr(r, 0.2, 0.6) });
    var cells = [];
    for (var cy = 0; cy < 3; cy++) for (var cx = 0; cx < 4; cx++) cells.push([cx, cy]);
    shuffle(r, cells);
    specs.forEach(function (sp, i) {
      var c = cells[i];
      sp.x = (c[0] + 0.5 + rr(r, -0.2, 0.2)) * W / 4; sp.y = (c[1] + 0.5 + rr(r, -0.2, 0.2)) * H / 3;
      sp.tankS = sp.base * kscale() * sp.jit; sp.s = sp.tankS;
    });
    layout();
    if (mode === 'plate') snap();
    buildBg(); buildFigs(); hideCard();
    seedInfo.textContent = 'Seed ' + seed;
    try { history.replaceState(null, '', '?seed=' + seed); } catch (e) { /* ignore */ }
  }

  /* ---------- plate layout (mirror-symmetric by kind) ---------- */
  /* Siphonophores take a whole column at each side; the rest sit between them. */
  var MID4 = [['rad', 'dia', 'rad'], ['med', '', 'med'], ['cop', 'dia', 'cop'], ['rad', '', 'rad']];
  var MID2 = [['rad', 'dia'], ['med', 'cop'], ['cop', 'med'], ['dia', 'rad'], ['rad', 'rad']];

  function layout() {
    var wide = W >= 250, mid = wide ? MID4 : MID2, cols = mid[0].length, rows = mid.length;
    var x0 = 9, y0 = 19, x1 = W - 9, y1 = H - 9, sw = (x1 - x0) * (wide ? 0.16 : 0.2);
    var mw = (x1 - x0) - 2 * sw, cw = mw / cols, ch = (y1 - y0) / rows;
    var slots = [{ kind: 'sip', cx: x0 + sw / 2, cy: (y0 + y1) / 2, cw: sw, ch: y1 - y0, sy: y1 - 8, cl: 0 }];
    for (var rw = 0; rw < rows; rw++) {
      for (var cl = 0; cl < cols; cl++) {
        if (!mid[rw][cl]) continue;
        slots.push({ kind: mid[rw][cl], cx: x0 + sw + cw * (cl + 0.5), cy: y0 + ch * (rw + 0.5) - 3, cw: cw, ch: ch, sy: Math.round(y0 + ch * (rw + 1) - 8), cl: cl });
      }
    }
    slots.push({ kind: 'sip', cx: x1 - sw / 2, cy: (y0 + y1) / 2, cw: sw, ch: y1 - y0, sy: y1 - 8, cl: 99 });
    var used = {}, slot = 0;
    slots.forEach(function (sl) {
      var sp = null;
      for (var i = 0; i < specs.length; i++) if (!used[i] && specs[i].kind === sl.kind) { sp = specs[i]; used[i] = 1; break; }
      if (!sp) return;
      sp.num = ++slot;
      sp.tx = sl.cx; sp.ty = sl.cy; sp.slotY = sl.sy; sp.slotX = sl.cx;
      sp.tsc = Math.max(0.3, Math.min(2.1, Math.min((sl.cw - 5) / (2 * sp.hw), (sl.ch - 14) / (2 * sp.hh))));
      sp.trot = 0; sp.tfx = (sl.kind === 'cop' && sl.cl >= cols / 2) ? -1 : 1;
    });
    specs.sort(function (a, b) { return a.num - b.num; });
  }
  function snap() {
    specs.forEach(function (sp) {
      if (mode === 'plate') { sp.x = sp.tx; sp.y = sp.ty; sp.s = sp.tsc; sp.rot = sp.trot; sp.fx = sp.tfx; }
      else { sp.s = sp.tankS; sp.fx = 1; }
    });
  }

  /* ---------- background ---------- */
  function buildBg() {
    var r = rng(77), x, y;
    bgTank = new Uint32Array(W * H);
    for (y = 0; y < H; y++) {
      var v = y / (H - 1) * (WATER.length - 1), lo = Math.min(Math.floor(v), WATER.length - 2), fr = v - lo;
      for (x = 0; x < W; x++) {
        bgTank[y * W + x] = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < fr ? WATER[lo + 1] : WATER[lo];
      }
    }
    bgPlate = new Uint32Array(W * H);
    for (y = 0; y < H; y++) {
      for (x = 0; x < W; x++) {
        var dx = (x / W - 0.5) * 2, dy = (y / H - 0.5) * 2, d = Math.max(Math.abs(dx), Math.abs(dy));
        var a = Math.max(0, d - 0.72) * 2.4, c2 = PAPER;
        if ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < a) c2 = PAPER2;
        if (a > 0.5 && (BAYER[((y + 1) & 3) * 4 + ((x + 2) & 3)] + 0.5) / 16 < a - 0.4) c2 = PAPER3;
        bgPlate[y * W + x] = c2;
      }
    }
    for (var i = 0; i < W * H / 55; i++) bgPlate[Math.floor(r() * W * H)] = PAPER2;
    var save = buf32; buf32 = bgPlate;
    for (x = 2; x < W - 2; x++) { px(x, 2, SEPIA); px(x, H - 3, SEPIA); }
    for (y = 2; y < H - 2; y++) { px(2, y, SEPIA); px(W - 3, y, SEPIA); }
    for (x = 5; x < W - 5; x++) { px(x, 5, SEPIA2); px(x, H - 6, SEPIA2); }
    for (y = 5; y < H - 5; y++) { px(5, y, SEPIA2); px(W - 6, y, SEPIA2); }
    var title = 'PLATE ' + plateNo;
    text(title, W / 2, 9, SEPIA);
    var half = textW(title) / 2 + 5;
    for (x = 12; x < W / 2 - half; x++) px(x, 11, SEPIA2);
    for (x = Math.ceil(W / 2 + half); x < W - 12; x++) px(x, 11, SEPIA2);
    buf32 = save;
  }

  /* ---------- sizing ---------- */
  function resize() {
    var avail = Math.max(240, Math.min(wrap.clientWidth || 360, 940));
    var nSC = avail < 560 ? 2 : 3;
    var nW = Math.max(120, Math.floor(avail / nSC));
    var nH = avail < 560 ? Math.round(nW * 1.55) : Math.round(nW * 0.68);
    if (img && nW === W && nH === H && nSC === SC) return;
    var ow = W, oh = H;
    W = nW; H = nH; SC = nSC;
    cv.width = W; cv.height = H;
    cv.style.width = (W * SC) + 'px';
    img = ctx.createImageData(W, H); buf32 = new Uint32Array(img.data.buffer);
    specs.forEach(function (sp) { sp.x *= W / ow; sp.y *= H / oh; sp.tankS = sp.base * kscale() * sp.jit; });
    snow.forEach(function (s) { s.x *= W / ow; s.y *= H / oh; });
    buildBg();
    if (specs.length) { layout(); if (mode === 'plate' || reduce) snap(); }
    requestRender();
  }

  /* ---------- motion ---------- */
  function angDiff(a, b) { var d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function step(dt) {
    var k = 1 - Math.exp(-dt * 4.5), i;
    for (i = 0; i < specs.length; i++) {
      var sp = specs[i];
      if (mode === 'plate') {
        sp.x += (sp.tx - sp.x) * k; sp.y += (sp.ty - sp.y) * k; sp.s += (sp.tsc - sp.s) * k;
        sp.rot = sp.rot - TAU * Math.round(sp.rot / TAU);
        sp.rot += angDiff(sp.rot, sp.trot) * k; sp.fx = sp.tfx;
        continue;
      }
      sp.fx = 1; sp.s += (sp.tankS - sp.s) * k;
      var tilt = null;
      if (sp.kind === 'med' || sp.kind === 'sip') tilt = sp.tilt * Math.sin(t * 0.35 + sp.tph);
      if (sp === pinned) {
        if (tilt !== null) sp.rot += angDiff(sp.rot, tilt) * k;
        continue;
      }
      var vx = sp.vx, vy = sp.vy;
      if (sp.kind === 'rad' || sp.kind === 'dia') {
        sp.rot += sp.spin * dt;
      } else if (sp.kind === 'med') {
        vy = 2.5 - 9 * Math.max(0, Math.cos(t * sp.p.speed + sp.p.ph)); vx = sp.vx * 0.8;
      } else if (sp.kind === 'cop') {
        sp.nextBurst -= dt;
        if (sp.nextBurst <= 0) { sp.burst = 16; sp.heading += (sp.r() - 0.5) * 1.6; sp.nextBurst = 1.5 + sp.r() * 3; }
        sp.burst *= Math.exp(-dt * 1.4);
        var spd = 3 + sp.burst;
        vx = Math.cos(sp.heading) * spd; vy = Math.sin(sp.heading) * spd;
        sp.rot += angDiff(sp.rot, sp.heading) * k * 0.7;
      }
      if (tilt !== null) sp.rot += angDiff(sp.rot, tilt) * k;
      sp.x += vx * dt; sp.y += vy * dt;
      var m = Math.max(sp.hw, sp.hh) * sp.s + 4;
      if (sp.x < -m) sp.x = W + m; else if (sp.x > W + m) sp.x = -m;
      if (sp.y < -m) sp.y = H + m; else if (sp.y > H + m) sp.y = -m;
    }
    for (i = 0; i < snow.length; i++) {
      var f = snow[i]; f.y += f.v * dt; f.x += Math.sin(t * 0.3 + i) * 0.4 * dt;
      if (f.y > H) { f.y = 0; f.x = Math.random() * W; }
    }
  }

  /* ---------- render ---------- */
  function colorsFor(sp) {
    var h = HUES[sp.hue];
    return mode === 'plate' ? { line: SEPIA, fill: h.mid, acc: h.deep } : { line: h.light, fill: h.deep, acc: CREAM };
  }
  function bracket(sp, c) {
    setT(sp);
    var ex = Math.abs(tc) * sp.hw * sp.s + Math.abs(tsn) * sp.hh * sp.s + 3;
    var ey = Math.abs(tsn) * sp.hw * sp.s + Math.abs(tc) * sp.hh * sp.s + 3;
    var cx = Math.round(X(sp.ox, sp.oy)), cy = Math.round(Y(sp.ox, sp.oy));
    var x0 = Math.round(cx - ex), x1 = Math.round(cx + ex), y0 = Math.round(cy - ey), y1 = Math.round(cy + ey), L = 4;
    line(x0, y0, x0 + L, y0, c); line(x0, y0, x0, y0 + L, c);
    line(x1, y0, x1 - L, y0, c); line(x1, y0, x1, y0 + L, c);
    line(x0, y1, x0 + L, y1, c); line(x0, y1, x0, y1 - L, c);
    line(x1, y1, x1 - L, y1, c); line(x1, y1, x1, y1 - L, c);
    return [cx, cy, ey];
  }
  function render() {
    if (!img) return;
    buf32.set(mode === 'plate' ? bgPlate : bgTank);
    var i, sp;
    if (mode === 'tank') {
      for (i = 0; i < snow.length; i++) dpx(Math.round(snow[i].x), Math.floor(snow[i].y), CREAM, snow[i].a);
    }
    FA = mode === 'plate' ? 1.6 : 1;
    for (i = 0; i < specs.length; i++) {
      sp = specs[i];
      setT(sp);
      sp.draw(sp, reduce ? 0 : t, colorsFor(sp));
    }
    FA = 1;
    if (mode === 'plate') {
      for (i = 0; i < specs.length; i++) text(String(specs[i].num), specs[i].slotX, specs[i].slotY, SEPIA);
    }
    if (pinned) {
      var b = bracket(pinned, mode === 'plate' ? HUES[pinned.hue].deep : CREAM);
      if (mode === 'tank') text(String(pinned.num), b[0], Math.min(H - 8, b[1] + Math.round(b[2]) + 3), CREAM);
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------- loop ---------- */
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    t += dt; step(dt); render();
    rafId = requestAnimationFrame(frame);
  }
  function startLoop() {
    if (running || reduce) return;
    running = true; last = performance.now(); rafId = requestAnimationFrame(frame);
  }
  function stopLoop() { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = 0; }
  function requestRender() {
    if (running || queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; if (!running) render(); });
  }
  function onMotionChange() {
    reduce = mq.matches;
    if (reduce) { stopLoop(); snap(); requestRender(); } else startLoop();
  }
  if (mq.addEventListener) mq.addEventListener('change', onMotionChange);
  else if (mq.addListener) mq.addListener(onMotionChange);

  /* ---------- interaction ---------- */
  function hitTest(px0, py0) {
    var best = null, bd = 1e9, pad = 5;
    for (var i = specs.length - 1; i >= 0; i--) {
      var sp = specs[i], dx = (px0 - sp.x) / sp.s, dy = (py0 - sp.y) / sp.s;
      var c = Math.cos(sp.rot), s = Math.sin(sp.rot);
      var lx = (c * dx + s * dy) * sp.fx, ly = -s * dx + c * dy;
      var ux = lx / (sp.hw + pad / sp.s), uy = ly / (sp.hh + pad / sp.s);
      var d = ux * ux + uy * uy;
      if (Math.abs(ux) <= 1 && Math.abs(uy) <= 1 && d < bd) { bd = d; best = sp; }
    }
    return best;
  }
  cv.addEventListener('pointerdown', function (e) {
    var rc = cv.getBoundingClientRect();
    var x = (e.clientX - rc.left) / rc.width * W, y = (e.clientY - rc.top) / rc.height * H;
    var sp = hitTest(x, y);
    if (sp) pin(sp); else unpin();
  });

  function markFigs() {
    var bs = figsEl.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      bs[i].setAttribute('aria-pressed', pinned && bs[i].getAttribute('data-n') === String(pinned.num) ? 'true' : 'false');
    }
  }
  function pin(sp) { pinned = sp; showCard(sp); markFigs(); requestRender(); }
  function unpin() { pinned = null; hideCard(); markFigs(); requestRender(); }
  function showCard(sp) {
    var info = INFO[sp.kind];
    cardEl.textContent = '';
    var h = document.createElement('h2'); h.textContent = 'Plate ' + plateNo + ', figure ' + sp.num;
    var l = document.createElement('p'); l.className = 'latin';
    var i = document.createElement('i'); i.textContent = sp.name; l.appendChild(i);
    var g = document.createElement('p'); g.className = 'group'; g.textContent = info[0] + ' (the name above is invented)';
    var tx = document.createElement('p'); tx.className = 'text'; tx.textContent = info[1];
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Unpin'; b.addEventListener('click', unpin);
    cardEl.appendChild(h); cardEl.appendChild(l); cardEl.appendChild(g); cardEl.appendChild(tx); cardEl.appendChild(b);
    cardEl.hidden = false;
  }
  function hideCard() { cardEl.hidden = true; cardEl.textContent = ''; }

  function buildFigs() {
    figsEl.textContent = '';
    specs.forEach(function (sp) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = String(sp.num); b.setAttribute('data-n', String(sp.num));
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', 'Figure ' + sp.num + ', ' + INFO[sp.kind][0].toLowerCase());
      b.addEventListener('click', function () { pin(sp); });
      li.appendChild(b); figsEl.appendChild(li);
    });
  }

  modeBtn.addEventListener('click', function () {
    mode = mode === 'tank' ? 'plate' : 'tank';
    modeBtn.textContent = mode === 'plate' ? 'Tank view' : 'Plate view';
    modeBtn.setAttribute('aria-pressed', mode === 'plate' ? 'true' : 'false');
    layout();
    if (reduce) snap();
    requestRender();
  });
  freshBtn.addEventListener('click', function () { newSet(Math.floor(Math.random() * 90000) + 1000); requestRender(); });

  var rzQueued = false;
  function onResize() {
    if (rzQueued) return;
    rzQueued = true;
    requestAnimationFrame(function () { rzQueued = false; resize(); });
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  /* ---------- start ---------- */
  var m = /[?&]seed=(\d+)/.exec(location.search);
  var startSeed = m ? parseInt(m[1], 10) % 1000000 : Math.floor(Math.random() * 90000) + 1000;
  resize();
  newSet(startSeed);
  if (reduce) snap();
  render();
  startLoop();
  window.__aquarium = { specs: function () { return specs; }, mode: function () { return mode; }, size: function () { return [W, H, SC]; } };
})();
