/* License: VPL (Viral Public License) - see ../LICENSE */
/* How big is everything: one continuous zoom from the Planck length to the observable universe. */
(function () {
'use strict';

var TAU = Math.PI * 2, SMIN = -35, SMAX = 27;
var $ = function (id) { return document.getElementById(id); };
var cv = $('cv'), g = cv.getContext('2d');
var W = 300, H = 300, dpr = 1, T = 0, U = 1;
var items = [], s = -5.5, tgt = -5.5, vel = 0, rate = 6, sel = null, filt = {}, hits = [], keys = {};
var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- helpers ---------- */
function hashStr(t) { var x = 2166136261; for (var i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
function mk(seed) { var q = (seed >>> 0) || 1; return function () { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function sstep(v, a, b) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }
function col(h, sa, l, a) { return 'hsla(' + Math.round(h) + ',' + sa + '%,' + Math.round(l) + '%,' + (a == null ? 1 : a) + ')'; }
function LW(k) { return Math.max(k, 1.2 / U); }
function rim(h, k) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = LW(k || 2.4) * 3.4; g.strokeStyle = col(h, 85, 65, 0.11); g.stroke();
  g.lineWidth = LW(k || 2.4); g.strokeStyle = col(h, 80, 86, 0.8); g.stroke();
}
function rg(x, y, r, h, sa, l) {
  var q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r * 1.05);
  q.addColorStop(0, col(h, sa, Math.min(94, l + 26))); q.addColorStop(0.6, col(h, sa, l)); q.addColorStop(1, col(h, sa, Math.max(6, l - 24)));
  return q;
}
function lin(x0, y0, x1, y1, h, sa, l1, l2) {
  var q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, col(h, sa, l1)); q.addColorStop(1, col(h, sa, l2)); return q;
}
function disc(x, y, r, h, sa, l, k) {
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = rg(x, y, r, h, sa, l); g.fill(); if (k !== 0) rim(h, k);
}
function glow(x, y, r, h, a) {
  var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col(h, 90, 72, a)); q.addColorStop(1, col(h, 90, 60, 0));
  g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function pathPts(p) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); }
function poly(p, h, sa, l, k, dl) {
  var y0 = 1e9, y1 = -1e9; p.forEach(function (q) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
  pathPts(p); g.fillStyle = lin(0, y0, 0, y1, h, sa, l + (dl == null ? 14 : dl), l - 10); g.fill(); if (k !== 0) rim(h, k);
}
function line(x0, y0, x1, y1, h, w, a, l) {
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineCap = 'round'; g.lineWidth = LW(w); g.strokeStyle = col(h, 70, l || 80, a == null ? 0.8 : a); g.stroke();
}
function ell(x, y, rx, ry, rot, h, sa, l, k) {
  g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  g.fillStyle = rg(x, y, Math.max(rx, ry), h, sa, l); g.fill(); if (k !== 0) rim(h, k);
}
function stroke(h, w, a, l) { g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = LW(w); g.strokeStyle = col(h, 70, l || 80, a == null ? 0.8 : a); g.stroke(); }
function tube(x0, y0, x1, y1, w, h, sa, l) {   /* thick rounded line with soft shading */
  g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
  g.lineWidth = LW(w) * 1.5; g.strokeStyle = col(h, 80, 70, 0.12); g.stroke();
  g.lineWidth = LW(w); g.strokeStyle = col(h, sa, l - 10); g.stroke();
  g.lineWidth = LW(w * 0.55); g.strokeStyle = col(h, sa, l + 8); g.stroke();
  g.lineWidth = LW(w * 0.2); g.strokeStyle = col(h, sa, Math.min(92, l + 28), 0.8); g.stroke();
}

var D = {};   /* named drawings, all in a 200 x 200 box centred on 0,0 */

/* ---------- physics ---------- */
D.atom = function (h) {
  glow(0, 0, 100, 210, 0.22);
  for (var i = 0; i < 3; i++) {
    g.save(); g.rotate(i * Math.PI / 3 + (reduced ? 0 : T * 0.1)); g.beginPath(); g.ellipse(0, 0, 88, 30, 0, 0, TAU); stroke(200, 1.6, 0.6);
    var a = T * (1.2 + i * 0.3) + i * 2; disc(Math.cos(a) * 88, Math.sin(a) * 30, 7, 190, 90, 62, 0); g.restore();
  }
  disc(0, 0, 18, 15, 90, 56);
};
D.wave = function (h, r, it) {
  var n = it.name, hue = /red/i.test(n) ? 2 : /x-ray/i.test(n) ? 265 : /gamma/i.test(n) ? 300 : 195, k = /gamma/i.test(n) ? 0.2 : /x-ray/i.test(n) ? 0.14 : 0.09;
  glow(0, 0, 110, hue, 0.15);
  g.beginPath(); for (var x = -96; x <= 96; x += 2) { var y = Math.sin(x * k * 1.4 - T * 3) * 38; if (x === -96) g.moveTo(x, y); else g.lineTo(x, y); }
  g.lineWidth = LW(11); g.strokeStyle = col(hue, 90, 60, 0.18); g.stroke(); stroke(hue, 3.4, 0.95);
  line(-96, 0, 96, 0, hue, 1, 0.25);
};
D.proton = function (h) {
  glow(0, 0, 105, 20, 0.2); disc(0, 0, 88, 20, 55, 48);
  [[0, -38, 2], [-34, 24, 125], [34, 24, 215]].forEach(function (q) { disc(q[0] + Math.sin(T * 2 + q[2]) * 3, q[1], 26, q[2] === 2 ? 355 : q[2], 85, 52, 1.5); });
  line(0, -38, -34, 24, 50, 2, 0.5); line(-34, 24, 34, 24, 50, 2, 0.5); line(34, 24, 0, -38, 50, 2, 0.5);
};
D.nucleus = function (h, r) {
  var p = []; for (var i = 0; i < 26; i++) { var a = r() * TAU, d = Math.sqrt(r()) * 62, z = r(); p.push([Math.cos(a) * d, Math.sin(a) * d, z, r() < 0.5]); }
  p.sort(function (a, b) { return a[2] - b[2]; }); glow(0, 0, 105, 15, 0.18);
  p.forEach(function (q) { disc(q[0], q[1], 17 + q[2] * 5, q[3] ? 5 : 215, 80, 50 + q[2] * 12, 1.2); });
};
D.particle = function (h) {
  glow(0, 0, 105, 40 + h * 280, 0.35); for (var i = 1; i < 4; i++) { g.beginPath(); g.arc(0, 0, 25 * i + ((T * 14) % 25) * 0 , 0, TAU); stroke(200, 1.2, 0.5 / i); }
  disc(0, 0, 24, 40 + h * 280, 85, 58);
};
D.foam = function (h, r) {
  glow(0, 0, 110, 270, 0.25);
  for (var i = 0; i < 6; i++) for (var j = 0; j < 6; j++) {
    var x = -85 + i * 34 + Math.sin(T * 1.3 + i * 2 + j) * 6, y = -85 + j * 34 + Math.cos(T * 1.1 + j * 3 + i) * 6, s2 = 11 + r() * 8;
    g.beginPath(); g.rect(x - s2 / 2, y - s2 / 2, s2, s2); g.fillStyle = col(260 + r() * 40, 80, 55, 0.7); g.fill(); rim(270, 1);
  }
};
D.lattice = function (h, r, it) {
  var ha = /silicon/i.test(it.name) ? 190 : 200, hb = /silicon/i.test(it.name) ? 190 : 35;
  var P = []; for (var z = 0; z < 2; z++) for (var y = 0; y < 2; y++) for (var x = 0; x < 2; x++) P.push([x * 80 - 55 + z * 34, y * 80 - 45 - z * 28, z, (x + y + z) % 2]);
  P.forEach(function (a) { P.forEach(function (b) { var d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (d > 20 && d < 85 && (Math.abs(a[0] - b[0]) < 1 || Math.abs(a[1] - b[1]) < 1) && a < b) line(a[0], a[1], b[0], b[1], 200, 2, 0.45); }); });
  P.sort(function (a, b) { return b[2] - a[2]; }); P.forEach(function (a) { disc(a[0], a[1], a[3] ? 15 : 19, a[3] ? hb : ha, 70, a[3] ? 55 : 60, 1.2); });
};
D.water = function () {
  glow(0, 0, 105, 200, 0.2);
  var a = (104.5 / 2) * Math.PI / 180; [-1, 1].forEach(function (s2) { line(0, -10, s2 * Math.sin(a) * 70, -10 + Math.cos(a) * 70, 200, 6, 0.5); });
  [-1, 1].forEach(function (s2) { disc(s2 * Math.sin(a) * 70, -10 + Math.cos(a) * 70, 24, 200, 20, 90, 1.5); }); disc(0, -22, 44, 3, 85, 52);
};
D.c60 = function (h) {
  glow(0, 0, 105, 150, 0.2); disc(0, 0, 88, 150, 55, 38, 2);
  for (var i = 0; i < 6; i++) { g.beginPath(); g.ellipse(0, 0, 88 * Math.abs(Math.cos(i * 0.52 + T * 0.3)), 88, 0, 0, TAU); stroke(150, 1.2, 0.5); }
  for (var j = -2; j <= 2; j++) { g.beginPath(); g.ellipse(0, j * 28, Math.sqrt(88 * 88 - j * j * 784), 12, 0, 0, TAU); stroke(150, 1.2, 0.4); }
};
D.tube = function () {
  var q = lin(0, -40, 0, 40, 190, 50, 62, 22); g.beginPath(); g.rect(-92, -40, 184, 80); g.fillStyle = q; g.fill(); rim(190, 2);
  g.save(); g.clip(); for (var x = -140; x < 120; x += 22) { g.beginPath(); g.moveTo(x, -40); g.lineTo(x + 50, 40); stroke(190, 1.2, 0.5); g.beginPath(); g.moveTo(x + 50, -40); g.lineTo(x, 40); stroke(190, 1.2, 0.35); } g.restore();
  ell(-92, 0, 12, 40, 0, 190, 50, 18, 2);
};
D.crystalball = function (h, r, it) {
  var hue = /gold/i.test(it.name) ? 46 : 200 + h * 90; glow(0, 0, 105, hue, 0.2); var p = []; for (var i = 0; i < 6; i++) p.push([Math.cos(i * TAU / 6 + 0.5) * 80, Math.sin(i * TAU / 6 + 0.5) * 80]);
  poly(p, hue, 80, 52, 2.4); for (var j = 0; j < 6; j += 1) line(0, 0, p[j][0], p[j][1], hue, 1.4, 0.45); pathPts(p.slice(0, 3).concat([[0, 0]])); g.fillStyle = col(hue, 90, 85, 0.18); g.fill();
};
D.ruler = function () {
  g.beginPath(); g.moveTo(-90, 0); g.lineTo(90, 0); stroke(50, 5, 0.9, 65);
  for (var i = 0; i <= 10; i++) line(-90 + i * 18, -(i % 5 ? 9 : 18), -90 + i * 18, (i % 5 ? 9 : 18), 50, 2, 0.8);
};

/* ---------- life ---------- */
D.virus = function (h, r, it) {
  var phage = /phage/i.test(it.name), hue = 160 + h * 120;
  glow(0, 0, 105, hue, 0.15);
  if (phage) {
    var hp = []; for (var i = 0; i < 6; i++) hp.push([Math.cos(i * TAU / 6 + 0.52) * 48, -45 + Math.sin(i * TAU / 6 + 0.52) * 48]);
    line(0, 0, 0, 52, hue, 7, 0.9, 62); for (var k = -1; k <= 1; k += 2) line(0, 58, k * 55, 92, hue, 2.4, 0.9);
    poly([[-18, 50], [18, 50], [24, 66], [-24, 66]], hue, 70, 50, 1.6); poly(hp, hue, 70, 56, 2.2); for (var j = 0; j < 3; j++) line(0, -45, hp[j][0], hp[j][1], hue, 1.2, 0.4);
    return;
  }
  for (var a = 0; a < 20; a++) { var an = a * TAU / 20 + T * 0.1; line(Math.cos(an) * 66, Math.sin(an) * 66, Math.cos(an) * 84, Math.sin(an) * 84, hue, 2.2, 0.9); disc(Math.cos(an) * 87, Math.sin(an) * 87, 6, hue + 30, 80, 66, 0); }
  var p = []; for (var i2 = 0; i2 < 6; i2++) p.push([Math.cos(i2 * TAU / 6) * 68, Math.sin(i2 * TAU / 6) * 68]); poly(p, hue, 65, 50, 2.6);
  for (var j2 = 0; j2 < 6; j2++) line(0, 0, p[j2][0], p[j2][1], hue, 1.3, 0.4); g.beginPath(); g.arc(0, 0, 30, 0, TAU); stroke(hue, 1.4, 0.35);
};
D.dna = function () {
  for (var x = -92; x <= 92; x += 12) { var y = Math.sin(x * 0.075 + T * 1.5) * 42; line(x, y, x, -y, 50 + x, 2.2, 0.55); }
  [1, -1].forEach(function (sg, i) { g.beginPath(); for (var x2 = -96; x2 <= 96; x2 += 3) { var y2 = sg * Math.sin(x2 * 0.075 + T * 1.5) * 42; if (x2 === -96) g.moveTo(x2, y2); else g.lineTo(x2, y2); } g.lineWidth = LW(10); g.strokeStyle = col(i ? 310 : 190, 85, 60, 0.18); g.stroke(); stroke(i ? 310 : 190, 5.5, 0.95, 62); });
};
D.membrane = function () {
  for (var x = -90; x <= 90; x += 20) [-1, 1].forEach(function (sg) {
    line(x - 4, sg * 30, x - 4 + Math.sin(x) * 3, sg * 72, 40, 2.4, 0.7, 70); line(x + 4, sg * 30, x + 4 + Math.cos(x) * 3, sg * 72, 40, 2.4, 0.7, 70); disc(x, sg * 22, 9.5, sg > 0 ? 190 : 170, 70, 60, 1);
  });
};
D.ribosome = function () { glow(0, 0, 100, 300, 0.15); ell(0, 22, 76, 50, 0.1, 300, 55, 52, 2.4); ell(-6, -38, 50, 34, -0.1, 280, 60, 62, 2.2); g.beginPath(); g.moveTo(-95, 0); g.bezierCurveTo(-40, -10, 30, 10, 95, 0); stroke(50, 3, 0.9); };
D.mito = function () {
  ell(0, 0, 92, 52, 0, 22, 70, 52, 2.6); g.beginPath(); g.ellipse(0, 0, 80, 40, 0, 0, TAU); stroke(22, 1.4, 0.4);
  g.beginPath(); for (var i = -4; i <= 4; i++) { g.moveTo(i * 17, i % 2 ? -40 : 40); g.quadraticCurveTo(i * 17 + 7, 0, i * 17 + (i % 2 ? 14 : -14), i % 2 ? 6 : -6); } stroke(30, 3, 0.8);
};
D.chloro = function () { ell(0, 0, 92, 56, -0.12, 125, 60, 36, 2.6); for (var i = -1; i <= 1; i++) for (var k = 0; k < 4; k++) { g.beginPath(); g.ellipse(i * 40, -22 + k * 14, 17, 5.5, 0, 0, TAU); g.fillStyle = col(115, 70, 52 + k * 4); g.fill(); stroke(115, 1, 0.5); } };
D.cellnuc = function (h, r) {
  disc(0, 0, 90, 340, 40, 48, 2.6); disc(0, 0, 45, 270, 45, 40, 2); g.beginPath(); for (var i = 0; i < 40; i++) { var a = r() * TAU, d = r() * 36; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } stroke(280, 1.2, 0.45); disc(8, -6, 12, 300, 50, 30, 1);
};
D.lyso = function (h, r) { disc(0, 0, 70, 300, 50, 44, 2.4); for (var i = 0; i < 9; i++) disc((r() - 0.5) * 80, (r() - 0.5) * 80, 5 + r() * 5, 320, 70, 70, 0); };
D.bact = function (h, r, it) {
  var ball = /mycoplasma|prochlor/i.test(it.name), hue = 105 + h * 60;
  g.beginPath(); for (var f = 0; f < 4; f++) { var y0 = -22 + f * 14; g.moveTo(70, y0); for (var x = 70; x < 100; x += 6) g.lineTo(x, y0 + Math.sin(x * 0.4 + T * 4 + f) * 5); } stroke(hue, 1.6, 0.55);
  if (ball) { disc(-5, 0, 66, hue, 55, 46, 2.6); for (var i = 0; i < 6; i++) disc((r() - 0.5) * 70, (r() - 0.5) * 70, 6, hue + 40, 60, 72, 0); }
  else { g.beginPath(); g.roundRect ? g.roundRect(-85, -38, 160, 76, 38) : g.rect(-85, -38, 160, 76); g.fillStyle = lin(0, -38, 0, 38, hue, 55, 58, 30); g.fill(); rim(hue, 2.6); for (var j = 0; j < 7; j++) disc(-55 + r() * 100, (r() - 0.5) * 36, 4 + r() * 4, hue + 30, 60, 70, 0); }
};
D.rbc = function () { glow(0, 0, 105, 355, 0.2); disc(0, 0, 90, 355, 70, 46, 2.6); g.beginPath(); g.ellipse(0, 0, 50, 42, 0, 0, TAU); var q = g.createRadialGradient(0, 0, 4, 0, 0, 50); q.addColorStop(0, col(355, 70, 28)); q.addColorStop(1, col(355, 70, 44, 0)); g.fillStyle = q; g.fill(); };
D.pollen = function (h, r) {
  for (var i = 0; i < 28; i++) { var a = i * TAU / 28; poly([[Math.cos(a - 0.1) * 70, Math.sin(a - 0.1) * 70], [Math.cos(a) * 94, Math.sin(a) * 94], [Math.cos(a + 0.1) * 70, Math.sin(a + 0.1) * 70]], 48, 85, 55, 1.2); }
  disc(0, 0, 72, 50, 80, 56, 2.4); for (var k = 0; k < 3; k++) { var b = k * 2.1 + 0.4; g.beginPath(); g.ellipse(Math.cos(b) * 36, Math.sin(b) * 36, 11, 8, b, 0, TAU); g.fillStyle = col(36, 70, 32); g.fill(); }
};
D.radial = function (h, r, it) {
  var hue = it.cat === 'fossil' ? 38 : 170 + h * 70; glow(0, 0, 105, hue, 0.15);
  disc(0, 0, 86, hue, 45, 48, 2.4); for (var i = 0; i < 24; i++) { var a = i * TAU / 24; line(Math.cos(a) * 24, Math.sin(a) * 24, Math.cos(a) * 80, Math.sin(a) * 80, hue, 1.1, 0.45); }
  for (var k = 1; k < 4; k++) { g.beginPath(); g.arc(0, 0, k * 22, 0, TAU); stroke(hue, 1.2, 0.5); } disc(0, 0, 12, hue, 50, 30, 1);
};
D.forams = function (h) {
  var x = 0, y = 0, a = 0, r2 = 8, ch = []; for (var i = 0; i < 12; i++) { ch.push([x, y, r2]); a += 0.75; x += Math.cos(a) * (r2 * 0.9); y += Math.sin(a) * (r2 * 0.9); r2 *= 1.14; }
  var mx = 0, my = 0; ch.forEach(function (q) { mx += q[0]; my += q[1]; }); mx /= ch.length; my /= ch.length; g.translate(-mx * 0.5, -my * 0.5); var sc = 0.8; g.scale(sc, sc);
  ch.forEach(function (q) { disc(q[0], q[1], q[2], 30 + h * 20, 45, 66, 1.4); });
};
D.insect = function (h, r, it) {
  var hue = /bee/i.test(it.name) ? 45 : 20 + h * 40, wing = /fairy|bee|thrips|fly/i.test(it.name);
  for (var i = -1; i <= 1; i++) for (var s2 = -1; s2 <= 1; s2 += 2) line(i * 22, 0, i * 36 + s2 * 20 * (i === 0 ? 0 : 1), s2 * 78, hue, 2.4, 0.8, 70);
  if (wing) { var ga = g.globalAlpha; g.globalAlpha = ga * 0.5; ell(-30, -60, 18, 60, 0.7, 200, 40, 85, 1); ell(30, -60, 18, 60, -0.7, 200, 40, 85, 1); g.globalAlpha = ga; }
  ell(0, 22, 36, 62, 0, hue, 70, 40, 2.4); ell(0, -34, 28, 24, 0, hue, 70, 46, 2.2); disc(0, -66, 16, hue, 70, 44, 2);
  for (var b = 0; b < 3; b++) line(-32, 14 + b * 20, 32, 14 + b * 20, 45, 3, 0.4, 20); line(-8, -78, -22, -96, hue, 1.6, 0.8); line(8, -78, 22, -96, hue, 1.6, 0.8);
};
D.tardi = function () {
  ell(0, 0, 80, 54, 0, 30, 25, 62, 2.6); for (var s2 = -1; s2 <= 1; s2 += 2) for (var i = 0; i < 4; i++) { ell(-48 + i * 32, s2 * 54, 11, 15, 0, 30, 25, 56, 1.4); }
  for (var k = 1; k < 5; k++) { g.beginPath(); g.ellipse(-60 + k * 24, 0, 6, 50, 0, 0, TAU); stroke(30, 1, 0.3); } disc(76, -4, 22, 30, 25, 66, 2); disc(86, -4, 6, 40, 40, 30, 0);
};
D.amoeba = function (h, r, it) {
  var hue = /slime/i.test(it.name) ? 52 : 170; g.beginPath(); var n = 18; for (var i = 0; i <= n; i++) { var a = i * TAU / n, d = 66 + Math.sin(a * 3 + T * 1.4 + h * 9) * 14 + Math.sin(a * 5 - T) * 8; var x = Math.cos(a) * d, y = Math.sin(a) * d; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.closePath(); g.fillStyle = rg(0, 0, 90, hue, 60, 56); g.fill(); rim(hue, 2.4); disc(-8, -4, 22, hue + 20, 50, 38, 1.4); for (var k = 0; k < 6; k++) disc((r() - 0.5) * 90, (r() - 0.5) * 90, 6, hue, 50, 72, 0);
};
D.slipper = function (h, r) {
  g.save(); g.rotate(-0.4); ell(0, 0, 92, 42, 0, 190, 50, 64, 2.4); for (var i = 0; i < 40; i++) { var a = i * TAU / 40, ex = Math.cos(a) * 92, ey = Math.sin(a) * 42; line(ex, ey, ex * 1.1, ey * 1.18, 190, 1, 0.5); }
  g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(-10, 20, 30, 6); stroke(190, 2, 0.5); disc(10, -6, 14, 280, 40, 42, 1.2); g.restore();
};
D.egg = function (h) {
  g.beginPath(); g.ellipse(0, 0, 66, 90, 0, 0, TAU); g.fillStyle = rg(0, 0, 90, 50 + h * 40, 50, 62); g.fill(); rim(60, 2.4);
  for (var i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(0, 0, 66 * Math.abs(i) / 2.4 + 0.1, 90, 0, -Math.PI / 2, Math.PI / 2); stroke(60, 1.1, 0.35); }
};
D.worm = function () {
  g.beginPath(); for (var x = -90; x <= 90; x += 3) { var y = Math.sin(x * 0.07 + T * 2) * 36; if (x === -90) g.moveTo(x, y); else g.lineTo(x, y); }
  g.lineWidth = LW(30); g.strokeStyle = col(40, 50, 60, 0.18); g.stroke(); g.lineCap = 'round'; g.lineWidth = LW(20); g.strokeStyle = col(40, 45, 56); g.stroke(); g.lineWidth = LW(8); g.strokeStyle = col(45, 50, 72); g.stroke();
};
D.praya = function () {
  g.beginPath(); for (var x = -95; x <= 95; x += 3) { var y = Math.sin(x * 0.045 + T) * 26; if (x === -95) g.moveTo(x, y); else g.lineTo(x, y); } stroke(190, 3, 0.55);
  for (var i = 0; i < 10; i++) { var x2 = -88 + i * 19.5, y2 = Math.sin(x2 * 0.045 + T) * 26; ell(x2, y2, 12, 17, 0, 190 + i * 4, 60, 70, 1.4); ell(x2, y2 + 20, 4, 14, 0, 300, 50, 60, 0); }
};
D.whale = function () {
  g.beginPath(); g.moveTo(-95, 10); g.bezierCurveTo(-90, -40, 0, -50, 50, -12); g.bezierCurveTo(70, 0, 85, -20, 96, -42); g.lineTo(92, -22); g.lineTo(98, 10); g.lineTo(80, 4); g.bezierCurveTo(60, 20, 30, 50, -20, 44); g.bezierCurveTo(-70, 40, -92, 30, -95, 10); g.closePath();
  g.fillStyle = lin(0, -50, 0, 50, 205, 45, 52, 28); g.fill(); rim(205, 2.2); g.beginPath(); g.moveTo(-30, 30); g.lineTo(-10, 62); g.lineTo(10, 34); g.fillStyle = col(205, 40, 40); g.fill(); line(-80, 14, -20, 22, 205, 1.2, 0.4); disc(-72, -2, 3, 0, 0, 90, 0);
};
D.tree = function () {
  poly([[-12, 95], [-8, -10], [8, -10], [12, 95]], 25, 50, 32, 2); poly([[0, -96], [-52, 8], [-30, 4], [-62, 56], [-14, 44], [-14, 20], [14, 20], [14, 44], [62, 56], [30, 4], [52, 8]], 125, 55, 36, 2.2);
};
D.cell = function (h, r) {
  var hue = 150 + h * 150; glow(0, 0, 105, hue, 0.12); disc(0, 0, 88, hue, 50, 50, 2.6); disc(10, -8, 30, hue + 50, 45, 36, 1.6); for (var i = 0; i < 7; i++) disc((r() - 0.5) * 120, (r() - 0.5) * 120, 5 + r() * 6, hue - 30, 55, 68, 0);
};

/* ---------- fungi ---------- */
D.hypha = function () {
  g.save(); g.rotate(-0.12);
  g.beginPath(); g.rect(-96, -28, 192, 56); g.fillStyle = lin(0, -28, 0, 28, 30, 55, 74, 40); g.fill(); rim(30, 2.6);
  [-48, 20, 70].forEach(function (x) { line(x, -28, x, 28, 30, 2, 0.5); }); [[-70, 5], [-10, -8], [45, 8]].forEach(function (q) { disc(q[0], q[1], 7, 40, 40, 62, 0); });
  g.beginPath(); g.rect(20, -92, 44, 70); g.fillStyle = lin(0, -92, 0, -22, 30, 55, 74, 44); g.fill(); rim(30, 2.2); line(20, -62, 64, -62, 30, 2, 0.5); g.restore();
};
D.yeast = function () { ell(-18, 14, 56, 56, 0, 38, 50, 66, 2.6); ell(48, -46, 30, 30, 0, 38, 50, 68, 2.4); disc(-26, 10, 17, 30, 45, 44, 1.4); disc(-30, 8, 5, 40, 40, 80, 0); };
D.spore = function (h, r, it) {
  if (/penicillium/i.test(it.name)) { line(-80, 90, -10, 20, 150, 4, 0.8, 60); for (var i = 0; i < 4; i++) line(-10, 20, -50 + i * 40, -30, 150, 3, 0.8, 60); for (var j = 0; j < 4; j++) for (var k = 0; k < 3; k++) disc(-50 + j * 40 + (j - 1.5) * k * 6, -44 - k * 22, 11, 160, 55, 52, 1.2); return; }
  ell(0, 0, 86, 62, -0.4, 30, 55, 44, 2.6); ell(-16, -16, 30, 14, -0.4, 40, 40, 80, 0); disc(70, 32, 7, 30, 50, 34, 1);
};
D.mycospore = function () { disc(0, 0, 66, 40, 55, 50, 2.6); disc(0, 0, 54, 40, 50, 60, 1.2); disc(-14, -14, 20, 50, 45, 78, 0); g.beginPath(); g.rect(60, -12, 40, 24); g.fillStyle = col(40, 40, 70); g.fill(); rim(40, 2); };
D.photo = function () { disc(0, 0, 80, 110, 55, 46, 2.6); g.beginPath(); g.arc(0, 0, 54, -0.6, 3.6); stroke(120, 8, 0.55, 40); disc(-18, -12, 18, 100, 50, 72, 0); };
D.lichen = function (h, r) {
  var p = []; for (var i = 0; i < 18; i++) { var a = i * TAU / 18, d = 82 + (i % 2 ? 8 : -2) * 1.3; p.push([Math.cos(a) * d, Math.sin(a) * d]); }
  g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fillStyle = col(70, 50, 24, 0.7); g.fill();
  pathPts(p); g.fillStyle = rg(0, 0, 90, 68, 55, 52); g.fill(); rim(70, 2.4);
  for (var k = 0; k < 14; k++) { var a2 = r() * TAU, d2 = r() * 60; g.beginPath(); g.moveTo(Math.cos(a2) * d2, Math.sin(a2) * d2); g.lineTo(Math.cos(a2 + 0.5) * (d2 + 24), Math.sin(a2 + 0.5) * (d2 + 24)); stroke(80, 1.6, 0.5, 20); }
  for (var m = 0; m < 6; m++) disc((r() - 0.5) * 100, (r() - 0.5) * 100, 5, 40, 60, 60, 0.8);
};
function branch(x, y, a, len, depth, r, hue) {
  if (depth <= 0 || len < 2) return; var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2);
  g.lineWidth = LW(1 + depth * 0.7); g.strokeStyle = col(hue, 35, 78 - (5 - depth) * 3, 0.55 + depth * 0.08); g.lineCap = 'round'; g.stroke();
  branch(x2, y2, a + 0.3 + r() * 0.5, len * 0.74, depth - 1, r, hue); branch(x2, y2, a - 0.3 - r() * 0.5, len * 0.74, depth - 1, r, hue); if (r() < 0.4) branch(x2, y2, a + (r() - 0.5) * 0.4, len * 0.6, depth - 2, r, hue);
}
D.network = function (h, r, it) {
  var hue = /slime/i.test(it.name) ? 50 : 38; glow(0, 0, 110, hue, 0.12); for (var i = 0; i < 7; i++) branch(0, 0, i * TAU / 7 + r() * 0.4, 36, 5, r, hue); disc(0, 0, 8, hue, 50, 70, 1);
};
D.cords = function () { [[-1, 0], [1, 1], [0, 2]].forEach(function (q) { g.beginPath(); for (var x = -96; x <= 96; x += 4) { var y = q[0] * 52 + Math.sin(x * 0.04 + q[1] * 2) * 22; if (x === -96) g.moveTo(x, y); else g.lineTo(x, y); } g.lineWidth = LW(24); g.strokeStyle = col(30, 60, 60, 0.12); g.stroke(); g.lineWidth = LW(15); g.strokeStyle = col(25, 30, 14); g.stroke(); g.lineWidth = LW(5); g.strokeStyle = col(30, 40, 34); g.stroke(); }); };
D.fairyring = function (h, r) {
  g.save(); g.scale(1, 0.62); disc(0, 0, 98, 105, 45, 20, 0); g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.lineWidth = LW(26); g.strokeStyle = col(110, 50, 38, 0.6); g.stroke(); g.restore();
  for (var i = 0; i < 16; i++) { var a = i * TAU / 16 + 0.2, x = Math.cos(a) * 62, y = Math.sin(a) * 38; ell(x, y - 6, 9, 5.5, 0, 30, 30, 84, 1); line(x, y - 4, x, y + 5, 40, 2, 0.9, 88); }
};
D.mould = function (h, r) {
  disc(0, 0, 90, 38, 40, 70, 2.4); for (var k = 1; k < 5; k++) { g.beginPath(); g.arc(0, 0, 90 - k * 18, 0, TAU); g.fillStyle = col(150 - k * 8, 50, 40 + k * 6, 0.45); g.fill(); }
  for (var i = 0; i < 70; i++) { var a = r() * TAU, d = Math.sqrt(r()) * 78; disc(Math.cos(a) * d, Math.sin(a) * d, 2.5 + r() * 3, 140 + r() * 40, 50, 80, 0); }
};
D.turkey = function () { g.save(); g.translate(0, 38); g.scale(1, 1); var c = [18, 42, 190, 28, 330, 55, 38, 160]; for (var i = 0; i < 8; i++) { var rr = 94 - i * 11; g.beginPath(); g.arc(0, 0, rr, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(0, 0); g.closePath(); g.fillStyle = col(c[i], 38, 58 - (i % 2) * 20); g.fill(); } g.beginPath(); g.arc(0, 0, 94, Math.PI * 1.02, Math.PI * 1.98); stroke(30, 2.4, 0.8); g.restore(); };
D.mush = function (h, r, it) {
  var n = it.name, fly = /agaric/i.test(n), hue = fly ? 3 : 35, cap = fly ? 52 : 82;
  poly([[-14, 20], [14, 20], [20, 88], [-20, 88]], 40, 25, 80, 2); g.beginPath(); g.moveTo(-96, 14); g.bezierCurveTo(-96, -90, 96, -90, 96, 14); g.quadraticCurveTo(0, 36, -96, 14); g.closePath();
  g.fillStyle = lin(0, -70, 0, 24, hue, fly ? 80 : 25, cap + 16, cap - 14); g.fill(); rim(hue, 2.6);
  if (fly) for (var i = 0; i < 9; i++) { var x = -60 + r() * 120, y = -50 + r() * 54; ell(x, y, 8 + r() * 5, 5 + r() * 3, 0, 50, 20, 94, 0.6); }
  else { g.beginPath(); g.moveTo(-70, 12); g.quadraticCurveTo(0, 30, 70, 12); stroke(20, 1.4, 0.4, 50); }
};
D.puffball = function (h, r) {
  for (var i = 0; i < 8; i++) disc(-30 + r() * 100, -92 + r() * 40, 3 + r() * 5, 50, 30, 80, 0); disc(0, 8, 86, 40, 25, 84, 2.6); for (var k = 0; k < 14; k++) disc((r() - 0.5) * 120, (r() - 0.3) * 120, 4 + r() * 6, 38, 25, 76, 0);
  glow(-10, -60, 60, 50, 0.1);
};
D.trunk = function (h, r) {
  g.beginPath(); g.moveTo(-30, 96); g.lineTo(-24, -70); g.quadraticCurveTo(0, -100, 24, -70); g.lineTo(30, 96); g.closePath(); g.fillStyle = lin(-30, 0, 30, 0, 32, 35, 28, 52); g.fill(); rim(32, 2.4);
  for (var i = 0; i < 16; i++) { var y = -70 + i * 11; g.beginPath(); g.moveTo(-26 + (y + 70) * 0.02, y); g.quadraticCurveTo(0, y + (i % 2 ? 6 : -4), 26, y + 2); stroke(30, 1.2, 0.35); }
};
D.hair = function (h) {
  g.beginPath(); g.rect(-34, -98, 68, 196); g.fillStyle = lin(-34, 0, 34, 0, 25, 40, 18, 40); g.fill(); rim(25, 2.4); for (var y = -90; y < 96; y += 14) { g.beginPath(); g.moveTo(-34, y); g.quadraticCurveTo(0, y + 8, 34, y); stroke(25, 1.2, 0.35, 60); }
  g.beginPath(); g.moveTo(-96, 70); g.quadraticCurveTo(-60, 20, -34, 24); stroke(45, 1.2, 0.8, 90);
};

/* ---------- minerals, fossils ---------- */
D.crystal = function (h, r) {
  var hue = 270 + h * 70;
  [[-62, 28, 0.55, -0.35], [58, 38, 0.5, 0.3], [0, 0, 1, 0.04]].forEach(function (q) {
    g.save(); g.translate(q[0], q[1]); g.rotate(q[3]); g.scale(q[2], q[2]);
    poly([[-45, -26], [0, -12], [0, 92], [-45, 70]], hue, 55, 52, 2, 6); poly([[0, -12], [45, -26], [45, 70], [0, 92]], hue, 55, 34, 2, 4);
    poly([[-45, -26], [0, -96], [0, -12]], hue, 60, 74, 2, 6); poly([[0, -96], [45, -26], [0, -12]], hue, 60, 60, 2, 6); g.restore();
  });
  glow(0, -60, 50, hue, 0.12);
};
D.cube = function (h, r, it) {
  var hue = /pyrite/i.test(it.name) ? 48 : /salt/i.test(it.name) ? 195 : 30 + h * 30, sat = /salt/i.test(it.name) ? 30 : 75, l = /salt/i.test(it.name) ? 80 : 56;
  poly([[0, -88], [76, -46], [0, -4], [-76, -46]], hue, sat, l + 10, 2.2, 6); poly([[-76, -46], [0, -4], [0, 84], [-76, 42]], hue, sat, l - 6, 2.2, 6); poly([[76, -46], [0, -4], [0, 84], [76, 42]], hue, sat, l - 22, 2.2, 6);
  for (var i = 1; i < 7; i++) { line(-76 + i * 10.5, -46 + i * 5.2 - 0, -76 + i * 10.5, 42 + i * 5.2, hue, 0.9, 0.35, 90); line(76 - i * 10.5, -46 + i * 5.2, 76 - i * 10.5, 42 + i * 5.2, hue, 0.9, 0.25, 90); }
  glow(-30, -40, 40, 60, 0.15);
};
D.fibres = function (h, r) {
  for (var i = 0; i < 14; i++) { var o = (i - 6.5) * 9, bend = (r() - 0.5) * 40; g.beginPath(); g.moveTo(-96, o * 0.4); g.bezierCurveTo(-30, o + bend, 30, o - bend, 96, o * 1.5); g.lineWidth = LW(4.2); g.strokeStyle = col(200 + i * 4, 15, 40 + (i % 3) * 14, 0.9); g.lineCap = 'round'; g.stroke(); g.lineWidth = LW(1.4); g.strokeStyle = col(200, 20, 85, 0.6); g.stroke(); }
};
D.coccolith = function () {
  for (var i = 0; i < 20; i++) { var a = i * TAU / 20; g.save(); g.rotate(a); ell(78, 0, 17, 9, 0, 195, 20, 78, 1.2); g.restore(); }
  for (var j = 0; j < 14; j++) { var b = j * TAU / 14 + 0.2; g.save(); g.rotate(b); ell(50, 0, 14, 8, 0, 190, 20, 70, 1.2); g.restore(); } disc(0, 0, 24, 220, 40, 22, 1.2);
};
D.ammonite = function (h, r) {
  var hue = 28 + h * 20, rr = function (t) { return 7 * Math.exp(0.19 * t); }, tm = Math.log(92 / 7) / 0.19;
  glow(0, 0, 105, hue, 0.1); g.beginPath(); for (var t = 0; t <= tm; t += 0.08) { var x = Math.cos(t) * rr(t), y = Math.sin(t) * rr(t); if (t === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  for (var t2 = tm; t2 >= 0; t2 -= 0.08) { var q = rr(t2) * 1.0, x2 = Math.cos(t2 - 0.0) * (rr(t2 - TAU) < 1 ? 0 : rr(t2 - TAU)), y2 = Math.sin(t2) * (rr(t2 - TAU) < 1 ? 0 : rr(t2 - TAU)); g.lineTo(x2, y2); }
  g.closePath(); g.fillStyle = rg(0, 0, 95, hue, 45, 54); g.fill(); rim(hue, 2.4);
  for (var k = 0.5; k < tm; k += 0.17) { var a = rr(k), b = rr(k - TAU); if (b < 2) b = 0; g.beginPath(); g.moveTo(Math.cos(k) * a, Math.sin(k) * a); g.lineTo(Math.cos(k + 0.1) * b, Math.sin(k + 0.1) * b); stroke(hue, 1.2, 0.55, 30); }
};
D.conodont = function () {
  g.beginPath(); g.moveTo(-90, 50); g.quadraticCurveTo(0, 30, 90, 56); g.lineTo(90, 72); g.quadraticCurveTo(0, 50, -90, 70); g.closePath(); g.fillStyle = lin(0, 40, 0, 70, 38, 40, 70, 50); g.fill(); rim(38, 2);
  for (var i = 0; i < 7; i++) { var x = -80 + i * 26, hh = 70 - Math.abs(i - 3) * 8 + (i === 3 ? 20 : 0); poly([[x - 9, 50 - Math.abs(i - 3)], [x + 3 * (i - 3), 50 - hh], [x + 9, 52 - Math.abs(i - 3)]], 40, 40, 80, 1.6); }
};
D.ostracod = function (h) { g.beginPath(); g.ellipse(0, 0, 90, 58, 0, 0, TAU); g.fillStyle = rg(0, 0, 90, 35 + h * 20, 35, 58); g.fill(); rim(38, 2.4); for (var i = 1; i < 5; i++) { g.beginPath(); g.ellipse(-4 * i, 0, 90 - i * 17, 58 - i * 11, 0, 0, TAU); stroke(38, 1.2, 0.4); } line(-90, 30, 90, 36, 38, 1.4, 0.4, 40); };
D.sauropod = function (h, r, it) {
  var hue = 32; g.save(); g.translate(0, 14);
  [[-52], [-30], [38], [58]].forEach(function (q, i) { poly([[q[0] - 9, 0], [q[0] + 9, 0], [q[0] + 8, 62], [q[0] - 8, 62]], hue, 40, 40 + (i % 2) * 8, 1.6); });
  g.beginPath(); g.moveTo(-92, -40); g.quadraticCurveTo(-96, -86, -64, -62); g.lineTo(-30, -8); g.lineTo(-30, 18); g.quadraticCurveTo(0, 38, 50, 20); g.quadraticCurveTo(80, 0, 92, 30); g.quadraticCurveTo(70, -22, 40, -22); g.lineTo(-14, -34); g.lineTo(-56, -76); g.closePath();
  g.fillStyle = lin(0, -80, 0, 38, hue, 42, 56, 34); g.fill(); rim(hue, 2.4); disc(-86, -52, 3, 0, 0, 90, 0); g.restore();
};
D.person = function () {
  disc(0, -76, 17, 25, 55, 66, 2); poly([[-22, -54], [22, -54], [26, 12], [-26, 12]], 205, 55, 50, 2.2); line(-24, -48, -50, 18, 25, 8, 0.9, 66); line(24, -48, 50, 18, 25, 8, 0.9, 66); line(-12, 12, -16, 90, 220, 10, 0.95, 40); line(12, 12, 16, 90, 220, 10, 0.95, 40);
};

/* ---------- built world, machines ---------- */
D.ferris = function () {
  g.beginPath(); g.arc(0, -10, 74, 0, TAU); stroke(50, 3, 0.9, 65); g.beginPath(); g.arc(0, -10, 40, 0, TAU); stroke(50, 1.6, 0.55);
  for (var i = 0; i < 12; i++) { var a = i * TAU / 12 + T * 0.15; line(0, -10, Math.cos(a) * 74, -10 + Math.sin(a) * 74, 50, 1.6, 0.6); ell(Math.cos(a) * 74, -10 + Math.sin(a) * 74 + 6, 7, 8, 0, 10 + i * 20, 70, 58, 1); }
  line(0, -10, -42, 92, 200, 4, 0.9, 62); line(0, -10, 42, 92, 200, 4, 0.9, 62); line(-70, 94, 70, 94, 200, 3, 0.6, 60);
};
D.pyramid = function () { poly([[0, -92], [-96, 70], [-10, 84]], 40, 60, 62, 2.4, 8); poly([[0, -92], [-10, 84], [96, 70]], 40, 60, 40, 2.4, 6); for (var i = 1; i < 9; i++) line(-10 - i * 8.6, 84 - i * 17.5 * 0.9, 96 - i * 11, 70 - i * 15.8, 40, 1, 0.3, 90); };
D.arches = function () {
  var rows = [[-12, 62, 6], [-12, 30, 11], [-12, 10, 22]]; var by = [60, 8, -32], hh = [40, 40, 30];
  g.beginPath(); for (var t = 0; t < 3; t++) { var n = [6, 11, 22][t]; var x0 = -96, wdt = 192, y1 = by[t] + 38 - (t * 6), top = by[t] - (t === 0 ? 0 : 0) - 0; g.rect(-96, [-22, 18, 56][t] - 0, 192, [36, 36, 34][t]); }
  g.fillStyle = lin(0, -30, 0, 96, 38, 40, 66, 40); g.fill(); rim(38, 2);
  [[-22, 36, 6], [18, 36, 11], [56, 34, 16]].forEach(function (q, t) { var n = q[2], w = 192 / n; for (var i = 0; i < n; i++) { var cx2 = -96 + w * (i + 0.5), aw = w * 0.38, ah = q[1] * 0.6; g.beginPath(); g.moveTo(cx2 - aw, q[0] + q[1]); g.lineTo(cx2 - aw, q[0] + q[1] - ah); g.arc(cx2, q[0] + q[1] - ah, aw, Math.PI, 0); g.lineTo(cx2 + aw, q[0] + q[1]); g.fillStyle = col(225, 50, 14, 0.85); g.fill(); } });
};
D.dish = function () {
  g.beginPath(); g.ellipse(0, 20, 96, 30, 0, 0, Math.PI); g.lineTo(96, 20); g.fill; g.closePath(); g.fillStyle = lin(0, 20, 0, 70, 200, 25, 70, 35); g.fill(); rim(200, 2.4); g.beginPath(); g.ellipse(0, 20, 96, 30, 0, 0, TAU); g.fillStyle = col(200, 30, 28, 0.9); g.fill(); rim(200, 2);
  line(-96, 20, -70, -60, 40, 3.4, 0.9, 60); line(96, 20, 70, -60, 40, 3.4, 0.9, 60); line(-70, -60, 0, -54, 40, 1.6, 0.6); line(70, -60, 0, -54, 40, 1.6, 0.6); poly([[-14, -50], [14, -50], [0, -34]], 45, 60, 55, 1.4);
};
D.temple = function () {
  poly([[-96, 86], [96, 86], [88, 70], [-88, 70]], 40, 45, 50, 1.6); poly([[-80, 70], [80, 70], [72, 54], [-72, 54]], 40, 45, 56, 1.6);
  [[-60, 0.7], [-30, 0.85], [0, 1.3], [30, 0.85], [60, 0.7]].forEach(function (q) { var s2 = q[1]; poly([[q[0] - 11 * s2, 54], [q[0] + 11 * s2, 54], [q[0] + 8 * s2, 54 - 60 * s2], [q[0], 54 - 100 * s2], [q[0] - 8 * s2, 54 - 60 * s2]], 38, 40, 58, 1.8); for (var i = 1; i < 4; i++) line(q[0] - 9 * s2, 54 - i * 18 * s2, q[0] + 9 * s2, 54 - i * 18 * s2, 38, 1, 0.4); });
};
D.runway = function () {
  g.beginPath(); g.rect(-98, -24, 196, 48); g.fillStyle = lin(0, -24, 0, 24, 220, 10, 36, 24); g.fill(); rim(220, 2.2); for (var x = -86; x < 80; x += 26) line(x, 0, x + 14, 0, 50, 3, 0.9, 90); for (var y = -18; y <= 18; y += 9) { line(-92, y, -80, y, 0, 2, 0.8, 95); line(80, y, 92, y, 0, 2, 0.8, 95); }
};
D.bridge = function () {
  for (var x = -80; x <= 80; x += 32) line(x, -10, x, 62, 220, 5, 0.9, 50); line(-100, -14, 100, -14, 40, 7, 0.95, 60); line(-100, -4, 100, -4, 40, 2, 0.5);
  g.beginPath(); g.moveTo(-100, 62); for (var i = 0; i <= 25; i++) g.lineTo(-100 + i * 8, 64 + Math.sin(i + T * 2) * 3); stroke(205, 2.6, 0.7, 60); g.beginPath(); g.moveTo(-100, 84); for (var j = 0; j <= 25; j++) g.lineTo(-100 + j * 8, 84 + Math.sin(j * 1.2 + T) * 3); stroke(205, 2, 0.4, 60);
};
D.wall = function () {
  g.beginPath(); g.moveTo(-100, 70); g.lineTo(-100, -4); for (var x = -100; x < 100; x += 20) { g.lineTo(x, -22); g.lineTo(x + 10, -22); g.lineTo(x + 10, -10); g.lineTo(x + 20, -10); } g.lineTo(100, 70); g.closePath(); g.fillStyle = lin(0, -22, 0, 70, 35, 18, 58, 38); g.fill(); rim(35, 2.2);
  for (var y = 8; y < 70; y += 16) { line(-100, y, 100, y, 35, 1, 0.3, 90); for (var x2 = -92 + (y % 32 ? 0 : 14); x2 < 100; x2 += 28) line(x2, y, x2, y + 16, 35, 1, 0.3, 90); } poly([[-30, 70], [-30, 6], [-10, -34], [10, 6], [10, 70]], 35, 18, 62, 2);
};
D.rock = function (h, r, it) {
  var hue = /rust/i.test(it.name) ? 18 : 30 + h * 30, p = [], n = 9; for (var i = 0; i < n; i++) { var a = i * TAU / n + r() * 0.3, d = 66 + r() * 28; p.push([Math.cos(a) * d, Math.sin(a) * d]); }
  poly(p, hue, /rust/i.test(it.name) ? 75 : 35, 46, 2.4, 10); for (var k = 0; k < 4; k++) line(p[k][0] * 0.3, p[k][1] * 0.3, p[k + 2][0] * 0.8, p[k + 2][1] * 0.8, hue, 1.2, 0.35, 85);
};
D.pore = function (h, r) { disc(0, 0, 92, 220, 8, 50, 2.4); for (var i = 0; i < 30; i++) disc((r() - 0.5) * 170, (r() - 0.5) * 170, 2 + r() * 4, 220, 8, 36, 0); g.beginPath(); g.ellipse(0, 0, 40, 26, 0.5, 0, TAU); g.fillStyle = col(225, 40, 8); g.fill(); rim(220, 1.6); };
D.building = function (h, r) {
  var hue = 200 + h * 160; poly([[-60, -80], [60, -80], [60, 90], [-60, 90]], hue, 25, 46, 2.4); for (var i = 0; i < 6; i++) for (var j = 0; j < 4; j++) { g.beginPath(); g.rect(-46 + j * 25, -68 + i * 26, 14, 16); g.fillStyle = col(50, 80, r() < 0.6 ? 70 : 22); g.fill(); }
  poly([[-70, -80], [70, -80], [0, -98]], hue, 25, 38, 1.8);
};
D.floppy = function () {
  poly([[-84, -88], [60, -88], [90, -58], [90, 88], [-84, 88]], 220, 20, 28, 2.4); poly([[-48, -88], [50, -88], [50, -42], [-48, -42]], 210, 5, 76, 1.6); g.beginPath(); g.rect(20, -80, 16, 30); g.fillStyle = col(220, 20, 18); g.fill();
  poly([[-60, 6], [64, 6], [64, 80], [-60, 80]], 40, 20, 90, 1.4); line(-48, 28, 52, 28, 0, 1, 0.3, 40); line(-48, 44, 52, 44, 0, 1, 0.3, 40);
};
D.disc = function (h) {
  glow(0, 0, 105, 200, 0.18); var q = g.createConicGradient ? g.createConicGradient(T * 0.2, 0, 0) : null;
  g.beginPath(); g.arc(0, 0, 92, 0, TAU); if (q) { var cs = [0, 200, 300, 60, 130, 200]; cs.forEach(function (c2, i) { q.addColorStop(i / 5, col(c2, 60, 70, 0.9)); }); g.fillStyle = q; } else g.fillStyle = col(210, 30, 70); g.fill(); rim(210, 2.4);
  g.beginPath(); g.arc(0, 0, 70, 0, TAU); stroke(210, 1.2, 0.3); g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fillStyle = col(225, 40, 14); g.fill(); rim(210, 1.6); for (var i = 0; i < 18; i++) { var a = i * 0.7; line(Math.cos(a) * (52 + i), Math.sin(a) * (52 + i), Math.cos(a + 0.15) * (52 + i), Math.sin(a + 0.15) * (52 + i), 210, 2, 0.8); }
};
D.needles = function (h, r) { for (var i = 0; i < 16; i++) { var a = r() * 3.14, x = (r() - 0.5) * 110, y = (r() - 0.5) * 110; g.save(); g.translate(x, y); g.rotate(a); ell(0, 0, 44, 8, 0, 20 + r() * 20, 55, 48, 1.2); g.restore(); } };
D.chip = function () {
  poly([[-92, -80], [92, -80], [92, 80], [-92, 80]], 150, 40, 30, 2.4); for (var i = -3; i <= 3; i++) { line(-92, i * 20, -50, i * 20, 45, 3, 0.9, 60); line(92, i * 20, 50, i * 20, 45, 3, 0.9, 60); }
  poly([[-50, -52], [50, -52], [50, 52], [-50, 52]], 200, 30, 50, 2); for (var j = -2; j <= 2; j++) { line(-50, j * 20, 50, j * 20, 200, 1.2, 0.5); line(j * 20, -52, j * 20, 52, 200, 1.2, 0.5); } glow(0, 0, 30, 45, 0.5); poly([[-14, -14], [14, -14], [14, 14], [-14, 14]], 45, 90, 62, 1.6);
};
D.core = function () { for (var i = -2; i <= 2; i++) { line(-96, i * 40, 96, i * 40, 20, 2, 0.9, 60); line(i * 40, -96, i * 40, 96, 20, 2, 0.9, 60); } for (var x = -2; x <= 2; x++) for (var y = -2; y <= 2; y++) { g.beginPath(); g.ellipse(x * 40, y * 40, 13, 13, 0, 0, TAU); g.fillStyle = col(30, 40, 20); g.fill(); g.beginPath(); g.arc(x * 40, y * 40, 11, 0, TAU); g.lineWidth = LW(6); g.strokeStyle = col(30, 55, 44); g.stroke(); } };
D.reel = function () {
  disc(0, 0, 92, 25, 30, 18, 2.4); g.beginPath(); g.arc(0, 0, 66, 0, TAU); g.fillStyle = col(28, 30, 28); g.fill(); rim(28, 1.6); disc(0, 0, 40, 210, 10, 78, 2); for (var i = 0; i < 6; i++) { var a = i * TAU / 6 + T * 0.4; g.beginPath(); g.arc(0, 0, 22, a - 0.3, a + 0.3); g.lineTo(0, 0); g.fillStyle = col(220, 15, 22); g.fill(); } disc(0, 0, 8, 220, 20, 90, 0);
};
D.cabinet = function () {
  poly([[-90, -80], [90, -80], [90, 90], [-90, 90]], 205, 25, 52, 2.4); poly([[-76, -66], [76, -66], [76, -10], [-76, -10]], 205, 25, 24, 1.6); for (var i = 0; i < 6; i++) disc(-56 + i * 22, -38, 7, i % 2 ? 130 : 50, 80, 55, 0.8);
  disc(0, 38, 36, 210, 10, 70, 1.8); disc(0, 38, 8, 210, 10, 30, 0); line(0, 38, Math.cos(T * 2) * 34, 38 + Math.sin(T * 2) * 34, 0, 1.6, 0.5, 40);
};
D.gear = function (h) {
  var n = 12, p = []; for (var i = 0; i < n * 4; i++) { var a = i * TAU / (n * 4) + T * 0.25, k = i % 4; p.push([Math.cos(a) * (k === 1 || k === 2 ? 92 : 74), Math.sin(a) * (k === 1 || k === 2 ? 92 : 74)]); }
  pathPts(p); g.fillStyle = rg(0, 0, 95, 205, 25, 56); g.fill(); rim(205, 2.4); disc(0, 0, 34, 220, 25, 22, 1.8);
};

/* ---------- earth ---------- */
D.grain = function (h, r, it) {
  var n = it.name, hue = /clay/i.test(n) ? 20 : /ash/i.test(n) ? 270 : 36 + h * 12, sa = /ash/i.test(n) ? 8 : 55, p = [], N = /ash/i.test(n) ? 11 : 8;
  for (var i = 0; i < N; i++) { var a = i * TAU / N + r() * 0.3, d = (/ash/i.test(n) ? (i % 2 ? 40 : 94) : 62 + r() * 30); p.push([Math.cos(a) * d, Math.sin(a) * d * (/clay/i.test(n) ? 0.35 : 1)]); }
  poly(p, hue, sa, 56, 2.4, 12); if (!/clay/i.test(n)) for (var k = 0; k < 4; k++) line(p[k][0] * 0.2, p[k][1] * 0.2, p[k + 3][0] * 0.85, p[k + 3][1] * 0.85, hue, 1.2, 0.35, 92);
  if (/clay/i.test(n)) { p = p.map(function (q) { return [q[0] * 0.9, q[1] * 0.9 + 44]; }); poly(p, hue, sa, 48, 2); p = p.map(function (q) { return [q[0] * 0.9, q[1] - 88]; }); poly(p, hue, sa, 60, 2); }
};
D.mountain = function () {
  poly([[-100, 90], [-26, -60], [0, -92], [30, -50], [100, 90]], 215, 25, 40, 2.4, 14); poly([[-26, -60], [0, -92], [30, -50], [10, -40], [-4, -56], [-14, -34]], 200, 10, 94, 1.6, 0); poly([[0, -92], [30, -50], [100, 90], [20, 90], [8, 10]], 215, 30, 28, 0, 0);
};
D.crater = function (h, r) {
  for (var i = 0; i < 20; i++) { var a = i * TAU / 20; line(Math.cos(a) * 70, Math.sin(a) * 70, Math.cos(a) * (88 + (i % 3) * 8), Math.sin(a) * (88 + (i % 3) * 8), 30, 2, 0.3, 60); }
  disc(0, 0, 76, 28, 25, 38, 2.4); g.beginPath(); g.arc(0, 0, 54, 0, TAU); g.fillStyle = col(25, 35, 18); g.fill(); rim(30, 1.6); disc(0, 0, 14, 28, 25, 50, 1.2);
};
D.reef = function (h, r) {
  g.beginPath(); g.moveTo(-100, 90); g.lineTo(100, 90); stroke(205, 3, 0.6); [[-60, 0], [-20, 1], [20, 2], [60, 3]].forEach(function (q) { for (var k = 0; k < 4; k++) { g.beginPath(); g.moveTo(q[0], 90); g.quadraticCurveTo(q[0] + (k - 1.5) * 20, 20, q[0] + (k - 1.5) * 28, 20 - k * 8 - q[1] * 8); g.lineWidth = LW(10); g.strokeStyle = col(340 - q[1] * 40, 70, 56, 0.9); g.lineCap = 'round'; g.stroke(); } });
};
D.tide = function () { g.beginPath(); g.moveTo(-100, 10); for (var i = 0; i <= 25; i++) g.lineTo(-100 + i * 8, 10 + Math.sin(i * 0.6 + T * 1.5) * 12); g.lineTo(100, 100); g.lineTo(-100, 100); g.closePath(); g.fillStyle = lin(0, 0, 0, 100, 200, 70, 60, 26); g.fill(); rim(200, 2); line(0, -80, 0, 90, 50, 1.4, 0.8); line(-8, -80, 8, -80, 50, 1.4, 0.8); line(-8, 90, 8, 90, 50, 1.4, 0.8); };

/* ---------- space ---------- */
function planet(o, r) {
  g.save(); var R = 80;
  if (o.ring) { g.beginPath(); g.ellipse(0, 0, 124, 30, -0.3, Math.PI, TAU); g.lineWidth = LW(16); g.strokeStyle = col(o.hue, 35, 70, 0.75); g.stroke(); g.lineWidth = LW(6); g.strokeStyle = col(o.hue, 35, 52, 0.7); g.stroke(); }
  glow(0, 0, 110, o.hue, 0.18); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.save(); g.clip(); g.fillStyle = rg(0, 0, R, o.hue, o.sat, o.l); g.fillRect(-R, -R, R * 2, R * 2);
  for (var i = 0; i < (o.bands || 0); i++) { var y = -R + (i + 0.3 + r() * 0.5) * (2 * R / o.bands); g.fillStyle = col(o.hue + (i % 2 ? 10 : -8), o.sat, o.l + (i % 2 ? 12 : -12), 0.5); g.fillRect(-R, y, R * 2, 2 * R / o.bands * 0.55); }
  if (o.land) { for (var j = 0; j < 5; j++) { g.beginPath(); g.ellipse((r() - 0.5) * 100, (r() - 0.5) * 90, 14 + r() * 24, 10 + r() * 20, r() * 3, 0, TAU); g.fillStyle = col(110, 45, 42, 0.95); g.fill(); } for (var k = 0; k < 6; k++) { g.beginPath(); g.ellipse((r() - 0.5) * 150, (r() - 0.5) * 140, 22, 5, 0, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill(); } }
  if (o.craters) for (var m = 0; m < o.craters; m++) { var cx2 = (r() - 0.5) * 120, cy2 = (r() - 0.5) * 120, cr = 4 + r() * 12; g.beginPath(); g.arc(cx2, cy2, cr, 0, TAU); g.fillStyle = col(o.hue, o.sat, o.l - 14, 0.7); g.fill(); g.beginPath(); g.arc(cx2 - cr * 0.15, cy2 - cr * 0.15, cr, 0.6, 3.6); g.lineWidth = LW(1.2); g.strokeStyle = col(o.hue, o.sat, o.l + 20, 0.5); g.stroke(); }
  if (o.spot) { g.beginPath(); g.ellipse(24, 22, 17, 10, 0, 0, TAU); g.fillStyle = col(12, 65, 50, 0.9); g.fill(); }
  if (o.cap) { g.beginPath(); g.ellipse(0, -R, 40, 14, 0, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill(); }
  var sh = g.createRadialGradient(-35, -40, 20, 10, 10, 135); sh.addColorStop(0, 'rgba(255,255,255,0.12)'); sh.addColorStop(0.55, 'rgba(0,0,20,0)'); sh.addColorStop(1, 'rgba(0,0,30,0.62)'); g.fillStyle = sh; g.fillRect(-R, -R, R * 2, R * 2); g.restore();
  g.beginPath(); g.arc(0, 0, R, 0, TAU); rim(o.hue, 2.2);
  if (o.ring) { g.beginPath(); g.ellipse(0, 0, 124, 30, -0.3, 0, Math.PI); g.lineWidth = LW(16); g.strokeStyle = col(o.hue, 35, 70, 0.8); g.stroke(); g.lineWidth = LW(6); g.strokeStyle = col(o.hue, 35, 52, 0.75); g.stroke(); }
  g.restore();
}
var PL = {
  mercury: { hue: 30, sat: 8, l: 52, craters: 14 }, mars: { hue: 15, sat: 60, l: 46, craters: 5, cap: 1 }, jupiter: { hue: 32, sat: 50, l: 62, bands: 9, spot: 1 }, saturn: { hue: 44, sat: 50, l: 66, bands: 6, ring: 1 },
  uranus: { hue: 180, sat: 55, l: 66, bands: 3 }, neptune: { hue: 224, sat: 70, l: 50, bands: 5 }, earth: { hue: 205, sat: 65, l: 48, land: 1 }, moon: { hue: 220, sat: 4, l: 62, craters: 16 }, ceres: { hue: 25, sat: 8, l: 40, craters: 12 }
};
D.planet = function (h, r, it) { planet(PL[it.name.toLowerCase()] || PL.moon, r); };
D.star = function (h, r, it) {
  var hue = /arcturus/i.test(it.name) ? 28 : 44; glow(0, 0, 118, hue, 0.35); glow(0, 0, 90, hue + 6, 0.5);
  for (var i = 0; i < 8; i++) { var a = i * TAU / 8 + T * 0.05; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); stroke(hue, 1.6, 0.18, 85); }
  var q = g.createRadialGradient(-20, -24, 6, 0, 0, 62); q.addColorStop(0, col(hue + 10, 90, 94)); q.addColorStop(0.7, col(hue, 95, 62)); q.addColorStop(1, col(hue - 12, 95, 48)); g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fillStyle = q; g.fill(); rim(hue, 2.4);
  for (var k = 0; k < 7; k++) { g.beginPath(); g.arc(Math.cos(k * 2.3) * 30, Math.sin(k * 1.9) * 30, 6 + (k % 3) * 3, 0, TAU); g.fillStyle = col(hue - 10, 90, 55, 0.35); g.fill(); }
};
D.potato = function (h, r) {
  var p = [], n = 12; for (var i = 0; i < n; i++) { var a = i * TAU / n; p.push([Math.cos(a) * (82 + r() * 14), Math.sin(a) * (52 + r() * 12)]); } poly(p, 28, 12, 50, 2.4, 12);
  for (var k = 0; k < 5; k++) { g.beginPath(); g.arc((r() - 0.5) * 100, (r() - 0.5) * 50, 6 + r() * 9, 0, TAU); g.fillStyle = col(28, 12, 34, 0.7); g.fill(); }
};
D.orbit = function (h, r, it) {
  var big = /oort|heliopause|bow/i.test(it.name);
  if (/oort/i.test(it.name)) { for (var i = 0; i < 90; i++) { var a = r() * TAU, d = /inner/i.test(it.name) ? 70 + r() * 28 : 60 + r() * 38; disc(Math.cos(a) * d, Math.sin(a) * d, 1.6 + r() * 2, 200, 40, 85, 0); } disc(0, 0, 6, 45, 90, 62, 0); return; }
  if (/heliopause|bow/i.test(it.name)) { g.beginPath(); g.moveTo(92, 0); g.bezierCurveTo(92, -86, -40, -92, -96, -30); g.bezierCurveTo(-120, 0, -120, 0, -96, 30); g.bezierCurveTo(-40, 92, 92, 86, 92, 0); g.fillStyle = col(210, 60, 40, 0.28); g.fill(); rim(205, 2.2); disc(-10, 0, 8, 45, 90, 62, 0); return; }
  g.beginPath(); g.arc(0, 0, 90, 0, TAU); g.setLineDash([5, 4]); stroke(205, 1.6, 0.6); g.setLineDash([]); disc(0, 0, 14, 45, 90, 60); var a2 = T * 0.3 + h * 6; disc(Math.cos(a2) * 90, Math.sin(a2) * 90, 8, 205, 60, 58, 1);
  if (/callisto/i.test(it.name)) { disc(0, 0, 14, 32, 50, 62); }
};
D.span = function (h, r, it) {
  var n = it.name; line(-86, 0, 86, 0, 205, 1.6, 0.6); line(-86, -10, -86, 10, 205, 1.6, 0.6); line(86, -10, 86, 10, 205, 1.6, 0.6);
  var A = /earth-moon/i.test(n) ? ['earth', 90] : /voyager/i.test(n) ? ['sun', 6] : /earth-venus/i.test(n) ? ['earth', 90] : /l2/i.test(n) ? ['earth', 90] : ['sun', 6];
  if (A[0] === 'earth') { g.save(); g.translate(-80, 0); g.scale(0.32, 0.32); planet(PL.earth, mk(5)); g.restore(); } else disc(-80, 0, 12, 45, 90, 62);
  if (/moon/i.test(n)) { g.save(); g.translate(80, 0); g.scale(0.14, 0.14); planet(PL.moon, mk(7)); g.restore(); } else if (/voyager/i.test(n)) { poly([[72, -5], [88, -5], [88, 5], [72, 5]], 50, 50, 70, 1.2); g.beginPath(); g.ellipse(82, -10, 10, 4, 0, 0, TAU); stroke(200, 1.4, 0.9); } else if (/venus/i.test(n)) disc(80, 0, 14, 40, 60, 70); else if (/l2/i.test(n)) { g.beginPath(); g.moveTo(74, -14); g.lineTo(90, 0); g.lineTo(74, 14); g.closePath(); stroke(50, 1.8, 0.9); } else disc(80, 0, 9, 40 + h * 40, 70, 78, 0);
};
D.nebula = function (h, r, it) {
  var hue = /crab/i.test(it.name) ? 15 : /carina/i.test(it.name) ? 330 : 290 + h * 40; g.globalCompositeOperation = 'lighter';
  for (var i = 0; i < 9; i++) { var a = r() * TAU, d = r() * 50; glow(Math.cos(a) * d, Math.sin(a) * d, 55 + r() * 40, hue + (r() - 0.5) * 70, 0.38); }
  g.globalCompositeOperation = 'source-over'; for (var k = 0; k < 24; k++) { var a2 = r() * TAU, d2 = r() * 92; disc(Math.cos(a2) * d2, Math.sin(a2) * d2, 1.5 + r() * 2.4, 200, 20, 94, 0); }
  for (var m = 0; m < 3; m++) { var a3 = r() * TAU; glow(Math.cos(a3) * 20, Math.sin(a3) * 20, 22, 205, 0.8); }
};
D.galaxy = function (h, r, it) {
  var n = it.name, dwarf = /sagittarius|dwarf/i.test(n), halo = /halo/i.test(n), stream = /stream/i.test(n), hue = 215 + h * 30;
  g.save(); if (stream) { g.rotate(0.3); g.beginPath(); g.moveTo(-96, 20); g.bezierCurveTo(-40, -50, 40, 60, 96, -20); g.lineWidth = LW(14); g.strokeStyle = col(200, 70, 70, 0.14); g.stroke(); g.lineWidth = LW(3); g.strokeStyle = col(200, 70, 75, 0.35); g.stroke(); for (var z = 0; z < 36; z++) { var tt = z / 35, bx = Math.pow(1 - tt, 3) * -96 + 3 * Math.pow(1 - tt, 2) * tt * -40 + 3 * (1 - tt) * tt * tt * 40 + tt * tt * tt * 96, by = Math.pow(1 - tt, 3) * 20 + 3 * Math.pow(1 - tt, 2) * tt * -50 + 3 * (1 - tt) * tt * tt * 60 + tt * tt * tt * -20; disc(bx, by + Math.sin(z * 7) * 6, 2.2 + (z % 3), 200, 70, 78, 0); } disc(-80, 20, 8, 45, 70, 70, 0); g.restore(); return; }
  if (halo) { var q = g.createRadialGradient(0, 0, 10, 0, 0, 98); q.addColorStop(0, col(260, 70, 60, 0.28)); q.addColorStop(1, col(260, 70, 50, 0)); g.fillStyle = q; g.fillRect(-100, -100, 200, 200); g.scale(0.35, 0.35); }
  g.rotate(-0.45); g.scale(1, halo ? 1 : 0.5); g.rotate(T * 0.04);
  if (dwarf) { glow(0, 0, 100, 40, 0.3); for (var i = 0; i < 160; i++) { var a = r() * TAU, d = Math.pow(r(), 0.6) * 80; g.fillStyle = col(45, 60, 72 + r() * 20, 0.75); g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.8, 1.8); } g.restore(); return; }
  glow(0, 0, 104, hue, 0.2); for (var arm = 0; arm < 2; arm++) for (var j = 0; j < 150; j++) { var t = j / 150, ang = arm * Math.PI + t * 4.8 + (r() - 0.5) * 0.35, rr = 8 + t * 86 + (r() - 0.5) * 10; var cc = t < 0.3 ? 48 : 205; g.fillStyle = col(cc, 70, 70 + r() * 25, 0.8); var sz = 1.6 + r() * 2.4; g.fillRect(Math.cos(ang) * rr, Math.sin(ang) * rr, sz, sz); }
  glow(0, 0, 32, 48, 0.9); g.restore();
};
D.web = function (h, r, it) {
  var uni = /universe/i.test(it.name), N = uni ? 60 : 40, P = []; var edge = uni ? 98 : 92;
  if (uni) { var q = g.createRadialGradient(0, 0, 70, 0, 0, 100); q.addColorStop(0, col(255, 60, 20, 0.0)); q.addColorStop(0.85, col(280, 70, 45, 0.5)); q.addColorStop(1, col(20, 90, 60, 0.9)); g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.fillStyle = q; g.fill(); rim(30, 2); }
  for (var i = 0; i < N; i++) { var a = r() * TAU, d = Math.sqrt(r()) * (edge - (uni ? 18 : 6)); P.push([Math.cos(a) * d, Math.sin(a) * d]); }
  for (var k = 0; k < N; k++) for (var m = k + 1; m < N; m++) { var dx = P[k][0] - P[m][0], dy = P[k][1] - P[m][1]; if (dx * dx + dy * dy < 1500) line(P[k][0], P[k][1], P[m][0], P[m][1], 220 + h * 60, 1.1, 0.3); }
  P.forEach(function (p2, i2) { glow(p2[0], p2[1], 9 + (i2 % 4) * 3, i2 % 3 ? 210 : 40, 0.7); });
};
D.dust = function (h, r) { var p = [], n = 10; for (var i = 0; i < n; i++) { var a = i * TAU / n; p.push([Math.cos(a) * (50 + r() * 44), Math.sin(a) * (50 + r() * 44)]); } poly(p, 260, 20, 40, 2.4, 14); for (var k = 0; k < 14; k++) disc((r() - 0.5) * 90, (r() - 0.5) * 90, 2 + r() * 5, 250, 20, 58, 0); };
D.starfield = function (h, r) { for (var i = 0; i < 40; i++) { var a = r() * TAU, d = Math.sqrt(r()) * 90; glow(Math.cos(a) * d, Math.sin(a) * d, 5 + r() * 12, 200 + r() * 60, 0.8); } };

/* name tests, first match wins, then the category default */
var SPECIFIC = [
  [/planck/, 'foam'], [/wavelength|gamma|x-ray|red light/, 'wave'], [/proton/, 'proton'], [/uranium nucleus/, 'nucleus'], [/higgs|top quark|electron/, 'particle'],
  [/hydrogen/, 'atom'], [/unit cell|silicon/, 'lattice'], [/water molecule/, 'water'], [/fullerene/, 'c60'], [/nanotube/, 'tube'], [/quantum dot|nanoparticle/, 'crystalball'], [/light-year|parsec/, 'ruler'],
  [/virus|phage|hiv|rhino|mimi|vaccinia/, 'virus'], [/dna/, 'dna'], [/membrane/, 'membrane'], [/ribosome/, 'ribosome'], [/mitochon/, 'mito'], [/chloroplast/, 'chloro'], [/nucleus diameter|human cell/, 'cellnuc'], [/lysosome/, 'lyso'],
  [/red blood/, 'rbc'], [/pollen/, 'pollen'], [/foraminifera/, 'forams'], [/diatom|radiolarian/, 'radial'], [/egg/, 'egg'], [/copepod|mite|fairyfly|bee worker|thrips|springtail/, 'insect'], [/tardigrade/, 'tardi'],
  [/amoeba|slime mould amoeba/, 'amoeba'], [/slime mould plasmodium/, 'network'], [/paramecium|dinoflagellate|nematocyst/, 'slipper'], [/c\. elegans/, 'worm'], [/praya/, 'praya'], [/whale/, 'whale'], [/redwood/, 'tree'],
  [/coli|mycoplasma|prochloro|bacteri/, 'bact'], [/hypha/, 'hypha'], [/yeast/, 'yeast'], [/photobiont/, 'photo'], [/mycorrhizal/, 'mycospore'], [/spore/, 'spore'], [/map lichen|lichen/, 'lichen'], [/cords|bootlace/, 'cords'],
  [/honey fungus|mycelium/, 'network'], [/fairy ring/, 'fairyring'], [/mould colony/, 'mould'], [/turkey/, 'turkey'], [/puffball/, 'puffball'], [/prototaxites/, 'trunk'], [/button|agaric/, 'mush'], [/hair/, 'hair'],
  [/asbestos/, 'fibres'], [/coccolith/, 'coccolith'], [/pyrite/, 'cube'], [/ammonite/, 'ammonite'], [/conodont/, 'conodont'], [/ostracod/, 'ostracod'], [/dreadnoughtus|dinosaur/, 'sauropod'],
  [/ferris/, 'ferris'], [/pyramid/, 'pyramid'], [/pont du gard/, 'arches'], [/arecibo/, 'dish'], [/angkor/, 'temple'], [/runway/, 'runway'], [/tunnel|bridge/, 'bridge'], [/wall/, 'wall'], [/rust/, 'rock'], [/pore/, 'pore'],
  [/3\.5-inch|floppy disk$/, 'floppy'], [/pit length/, 'disc'], [/magnetic particle|vhs/, 'needles'], [/transistor/, 'chip'], [/core memory/, 'core'], [/tape reel/, 'reel'], [/ibm|storage unit/, 'cabinet'],
  [/sea salt/, 'cube'], [/sand|silt|clay|ash/, 'grain'], [/everest/, 'mountain'], [/crater/, 'crater'], [/reef/, 'reef'], [/tide/, 'tide'],
  [/^(mercury|mars|jupiter|saturn|uranus|neptune|earth|moon|ceres)$/, 'planet'], [/^sun$|arcturus/, 'star'], [/deimos|eros/, 'potato'], [/distance|voyager/, 'span'], [/orbit|aphelion|oort|heliopause|bow shock/, 'orbit'],
  [/nebula/, 'nebula'], [/magellanic|halo|sagittarius|milky way|andromeda/, 'galaxy'], [/group|cluster|supercluster|great wall|laniakea|complex|universe/, 'web'], [/dust/, 'dust'],
  [/^adult person|^human|person/, 'person'], [/football pitch/, 'runway']
];
var CATDEF = { physics: 'atom', life: 'cell', fungi: 'network', mineral: 'crystal', fossil: 'ammonite', human: 'person', built: 'building', machine: 'gear', earth: 'grain', space: 'starfield' };
var CATHUE = { physics: 205, life: 150, fungi: 28, mineral: 275, fossil: 38, human: 12, built: 48, machine: 190, earth: 110, space: 300 };
var CATNAME = { physics: 'Physics', life: 'Life', fungi: 'Fungi and decay', mineral: 'Mineral', fossil: 'Fossil', human: 'People', built: 'Built', machine: 'Machine', earth: 'Earth', space: 'Space' };
function pick(it) {
  var n = it.name.toLowerCase();
  for (var i = 0; i < SPECIFIC.length; i++) if (SPECIFIC[i][0].test(n)) return D[SPECIFIC[i][1]];
  return D[CATDEF[it.cat]] || D.cell;
}

/* ---------- units ---------- */
var UNITS = [[1.616e-35, 'Planck lengths', 'Planck length'], [1e-24, 'yoctometres', 'yoctometre'], [1e-21, 'zeptometres', 'zeptometre'], [1e-18, 'attometres', 'attometre'], [1e-15, 'femtometres', 'femtometre'], [1e-12, 'picometres', 'picometre'], [1e-9, 'nanometres', 'nanometre'], [1e-6, 'micrometres', 'micrometre'], [1e-3, 'millimetres', 'millimetre'], [1e-2, 'centimetres', 'centimetre'],
  [1, 'metres', 'metre'], [1e3, 'kilometres', 'kilometre'], [4.5e10, 'astronomical units', 'astronomical unit'], [9.4607e15, 'light-years', 'light-year'], [3.0857e19, 'kiloparsecs', 'kiloparsec'], [3.0857e22, 'megaparsecs', 'megaparsec'], [3.0857e25, 'gigaparsecs', 'gigaparsec']];
var UVAL = { 'astronomical units': 1.496e11 };
function group(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmt(m) {
  var u = UNITS[0]; for (var i = 0; i < UNITS.length; i++) if (m >= UNITS[i][0] * 0.999) u = UNITS[i];
  var v = m / (UVAL[u[1]] || u[0]), t;
  if (v < 9.95) t = String(Math.round(v * 10) / 10); else if (v < 1000) t = String(Math.round(v)); else { var d = Math.pow(10, Math.floor(Math.log10(v)) - 2); t = group(Math.round(Math.round(v / d) * d)); }
  return t + ' ' + (t === '1' ? u[2] : u[1]);
}
function expo(lm) { return '10<sup>' + (Math.round(lm * 10) / 10).toString().replace('-', '−') + '</sup> m'; }

/* ---------- colour bands ---------- */
function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
var BANDS = [[-35, '#1b0b44', '#34105e'], [-17, '#1e0f5a', '#2f1472'], [-11, '#0b1d66', '#1a3592'], [-6, '#06344c', '#0d6070'], [0, '#0a1a44', '#17357a'], [6, '#082a3a', '#0f5a55'], [12, '#1c0c40', '#4c1850'], [20, '#0b0734', '#26105e'], [27, '#08062a', '#180a4a']]
  .map(function (b) { return [b[0], hex(b[1]), hex(b[2])]; });
var BNAME = [[-14, 'Quantum'], [-8, 'Atomic'], [-3.5, 'Cellular'], [3.5, 'Human'], [9.5, 'Planetary'], [17, 'Stellar'], [99, 'Galactic']];
function bandCols(sv) {
  var i = 0; while (i < BANDS.length - 2 && sv > BANDS[i + 1][0]) i++;
  var a = BANDS[i], b = BANDS[i + 1], t = clamp((sv - a[0]) / (b[0] - a[0]), 0, 1); t = t * t * (3 - 2 * t);
  function mix(x, y) { return 'rgb(' + Math.round(lerp(x[0], y[0], t)) + ',' + Math.round(lerp(x[1], y[1], t)) + ',' + Math.round(lerp(x[2], y[2], t)) + ')'; }
  return [mix(a[1], b[1]), mix(a[2], b[2])];
}

/* ---------- canvas sizing ---------- */
function resize() {
  var r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); W = Math.max(100, r.width); H = Math.max(100, r.height);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
}

/* ---------- main draw ---------- */
var DOTS = []; (function () { var r = mk(77); for (var i = 0; i < 70; i++) DOTS.push([r() * TAU, Math.sqrt(r()), r()]); })();
var lastBig = '', lastUnit = '', hintKey = '';
function frame(px, py) { return 0; }
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  var bc = bandCols(s), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, bc[0]); gr.addColorStop(1, bc[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  /* drifting specks give a feel of movement while zooming */
  var mx = W / 2, my = H * 0.55, mr = Math.max(W, H) * 0.6;
  for (var i = 0; i < DOTS.length; i++) { var d = DOTS[i], u = ((d[2] - s * 0.3) % 1 + 1) % 1, rr = u * u * mr * d[1] * 1.3; g.fillStyle = 'rgba(190,210,255,' + (Math.sin(u * Math.PI) * 0.35).toFixed(3) + ')'; g.fillRect(mx + Math.cos(d[0]) * rr, my + Math.sin(d[0]) * rr * 0.8, 1 + u * 1.6, 1 + u * 1.6); }
  var ref = clamp(0.2 * Math.max(W, H), 90, 300), md = Math.max(W, H), y0 = H * 0.68;
  var V = [], n = items.length, any = Object.keys(filt).length > 0;
  for (var k = 0; k < n; k++) {
    var it = items[k], dl = it.lm - s; if (dl < -2.7 || dl > 2.2) continue;
    var pxs = Math.pow(10, dl) * ref, a = sstep(pxs, 3, 16) * (1 - sstep(pxs, 1.1 * md, 3.4 * md)); if (a < 0.01) continue;
    V.push({ it: it, px: pxs, a: a, lw: Math.min(pxs, 0.9 * W) });
  }
  var gap = 36, cum = 0, i2;
  for (i2 = 0; i2 < V.length; i2++) { var v = V[i2], wd = v.a * (v.lw + gap); v.cx = cum + wd / 2; cum += wd; }
  var fx = 0;
  if (V.length) {
    if (s <= V[0].it.lm) fx = V[0].cx; else if (s >= V[V.length - 1].it.lm) fx = V[V.length - 1].cx;
    else for (i2 = 0; i2 < V.length - 1; i2++) if (s < V[i2 + 1].it.lm) { fx = lerp(V[i2].cx, V[i2 + 1].cx, (s - V[i2].it.lm) / (V[i2 + 1].it.lm - V[i2].it.lm)); break; }
  }
  var sh = W / 2 - fx; hits.length = 0;
  g.lineWidth = 1; var lg2 = g.createLinearGradient(0, 0, W, 0); lg2.addColorStop(0, 'rgba(150,180,255,0)'); lg2.addColorStop(0.5, 'rgba(150,180,255,0.22)'); lg2.addColorStop(1, 'rgba(150,180,255,0)'); g.fillStyle = lg2; g.fillRect(0, y0 + 0.5, W, 1);
  for (i2 = V.length - 1; i2 >= 0; i2--) {   /* biggest first, small ones on top */
    var q = V[i2], x = q.cx + sh, R = q.px / 2, big = sstep(q.px, 0.45 * H, 1.1 * H), cy = lerp(y0 - R, H * 0.5 + 20, big);
    if (x + R < -20 || x - R > W + 20 || cy + R < -20 || cy - R > H + 20) continue;
    var fa = any ? (filt[q.it.cat] ? 1 : 0.2) : 1, al = q.a * fa;
    q.x = x; q.cy = cy; q.R = R; hits.push({ it: q.it, x: x, y: cy, r: Math.max(R, 14), a: q.a });
    g.save(); g.globalAlpha = al; g.translate(x, cy); U = R / 100; g.scale(U, U); g.lineJoin = 'round';
    try { var fn = pick(q.it); fn(q.it.h, mk(q.it.seed), q.it); } catch (e) { }
    g.restore();
    if (any && filt[q.it.cat] && R > 3) { g.save(); g.globalAlpha = q.a * (0.5 + 0.2 * Math.sin(T * 3)); g.beginPath(); g.arc(x, cy, R * 1.12 + 4, 0, TAU); g.lineWidth = 2; g.strokeStyle = col(CATHUE[q.it.cat], 90, 70); g.setLineDash([6, 6]); g.stroke(); g.restore(); }
    if (q.it === sel && R > 1) { g.save(); g.beginPath(); g.arc(x, cy, Math.max(R * 1.08 + 4, 12), 0, TAU); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.stroke(); g.restore(); }
  }
  /* labels */
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  var rowEnd = [-1e9, -1e9, -1e9];
  g.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  for (i2 = 0; i2 < V.length; i2++) {
    var p = V[i2]; if (p.x === undefined || p.px < 22 || p.a < 0.25) continue;
    var lx = clamp(p.x, 70, W - 70), hw = g.measureText(p.it.name).width / 2 + 8, row = -1;
    for (var rw = 0; rw < 3; rw++) if (lx - hw > rowEnd[rw]) { row = rw; break; }
    if (row < 0) continue; rowEnd[row] = lx + hw;
    var ly = Math.min(y0 + 22 + row * 32, H - 22 - (2 - row) * 0);
    var fb = any ? (filt[p.it.cat] ? 1 : 0.3) : 1; g.globalAlpha = Math.min(1, (p.a - 0.2) * 1.6) * fb;
    g.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif'; g.fillStyle = '#fff'; g.fillText(p.it.name, lx, ly);
    g.font = '11px "Trebuchet MS", Verdana, sans-serif'; g.fillStyle = '#b9c9f5'; g.fillText(p.it.fm, lx, ly + 14);
  }
  g.globalAlpha = 1;
  /* readout */
  var bt = (Math.round(s * 10) / 10), bs = '10<sup>' + String(bt).replace('-', '−') + '</sup> m';
  if (bs !== lastBig) { $('big').innerHTML = bs; lastBig = bs; }
  var bn = ''; for (var b2 = 0; b2 < BNAME.length; b2++) if (s < BNAME[b2][0]) { bn = BNAME[b2][1]; break; }
  var us = 'about ' + fmt(Math.pow(10, s)) + ' · ' + bn + ' scale'; if (us !== lastUnit) { $('unit').textContent = us; lastUnit = us; }
  /* hint when nothing is near */
  var hint = $('hint'), vis = V.some(function (z) { return z.a > 0.15; });
  if (!vis) {
    var best = null, bd = 1e9; items.forEach(function (z) { if (any && !filt[z.cat]) return; var d2 = Math.abs(z.lm - s); if (d2 < bd) { bd = d2; best = z; } });
    if (best && hintKey !== best.name) { hintKey = best.name; hint.innerHTML = 'Nothing is this size.<br><button type="button">Go to ' + best.name.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</button>'; hint._it = best; hint.querySelector('button').onclick = function () { jump(hint._it); }; }
    hint.style.display = best ? 'block' : 'none';
  } else { hint.style.display = 'none'; hintKey = ''; }
}

/* ---------- animation ---------- */
var last = 0, fpsN = 0, fpsT = 0;
function loop(now) {
  var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; T = now / 1000; fpsN++; if (now - fpsT > 1000) { window.__fps = fpsN; fpsN = 0; fpsT = now; }
  var dir = (keys.out ? 1 : 0) - (keys.in ? 1 : 0); if (dir) { tgt += dir * dt * 2.6; rate = 8; }
  if (Math.abs(vel) > 0.002) { tgt += vel * dt; vel *= Math.exp(-dt * 4); } else vel = 0;
  if (tgt < SMIN) { tgt = SMIN; vel = 0; } if (tgt > SMAX) { tgt = SMAX; vel = 0; }
  var diff = tgt - s; s += diff * (1 - Math.exp(-dt * rate)); if (Math.abs(tgt - s) < 0.0005) s = tgt;
  s = clamp(s, SMIN, SMAX);
  if (!dragSl) sl.value = s;
  draw(); requestAnimationFrame(loop);
}

/* ---------- card, jump, search ---------- */
function showCard(it) {
  sel = it; var c = $('card'); if (!it) { c.style.display = 'none'; return; }
  $('cn').textContent = it.name; $('cs').innerHTML = it.fm + ' &middot; ' + expo(it.lm); $('ct').textContent = CATNAME[it.cat] || it.cat;
  $('cx').textContent = it.note + (it.sz ? ' Typical size: ' + it.sz + '.' : ''); c.style.display = 'block';
}
function jump(it) { vel = 0; tgt = clamp(it.lm, SMIN, SMAX); rate = 3.2; showCard(it); }
function zoomBy(d) { tgt = clamp(tgt + d, SMIN, SMAX); rate = 7; }
var sl = $('sl'), dragSl = false;
sl.addEventListener('input', function () { tgt = +sl.value; vel = 0; rate = 14; });
sl.addEventListener('pointerdown', function () { dragSl = true; }); window.addEventListener('pointerup', function () { dragSl = false; });
$('in').onclick = function () { zoomBy(-1); }; $('out').onclick = function () { zoomBy(1); };
$('x').onclick = function () { showCard(null); }; $('cz').onclick = function () { if (sel) jump(sel); };

var q = $('q'), res = $('res');
function search() {
  var t = q.value.trim().toLowerCase(); res.innerHTML = ''; if (!t) { res.style.display = 'none'; return []; }
  var m = items.filter(function (z) { return z.name.toLowerCase().indexOf(t) >= 0; }).sort(function (a, b) { return (a.name.toLowerCase().indexOf(t) === 0 ? 0 : 1) - (b.name.toLowerCase().indexOf(t) === 0 ? 0 : 1); }).slice(0, 8);
  m.forEach(function (z) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = ''; b.appendChild(document.createTextNode(z.name + ' ')); var sm = document.createElement('small'); sm.textContent = z.fm; b.appendChild(sm); b.onclick = function () { jump(z); q.value = ''; res.style.display = 'none'; q.blur(); }; res.appendChild(b); });
  if (!m.length) { var e = document.createElement('button'); e.type = 'button'; e.textContent = 'No match'; res.appendChild(e); }
  res.style.display = 'block'; return m;
}
q.addEventListener('input', search);
q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var m = search(); if (m.length) { jump(m[0]); q.value = ''; res.style.display = 'none'; q.blur(); } } else if (e.key === 'Escape') { q.value = ''; res.style.display = 'none'; q.blur(); } e.stopPropagation(); });
document.addEventListener('pointerdown', function (e) { if (!$('find').contains(e.target)) res.style.display = 'none'; });

/* ---------- chips ---------- */
[['fungi', 'Fungi and decay', 1], ['mineral', 'Minerals', 1], ['fossil', 'Fossils', 1], ['built', 'Built', 1], ['machine', 'Machines', 1], ['life', 'Life'], ['human', 'People'], ['earth', 'Earth'], ['space', 'Space'], ['physics', 'Physics']].forEach(function (c) {
  var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (c[2] ? ' fun' : ''); b.textContent = c[1]; b.setAttribute('aria-pressed', 'false');
  b.onclick = function () { var on = !filt[c[0]]; if (on) filt[c[0]] = 1; else delete filt[c[0]]; b.setAttribute('aria-pressed', on ? 'true' : 'false'); hintKey = ''; }; $('chips').appendChild(b);
});

/* ---------- input: wheel, keys, pointers ---------- */
var stage = $('stage');
stage.addEventListener('wheel', function (e) {
  e.preventDefault(); var d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 300 : 1); if (e.ctrlKey) d *= 3; vel = clamp(vel + d * 0.01, -14, 14); rate = 7;
}, { passive: false });
window.addEventListener('keydown', function (e) {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target !== sl) return; var k = e.key;
  if (k === 'ArrowUp' || k === 'ArrowRight') { keys['in'] = 1; e.preventDefault(); } else if (k === 'ArrowDown' || k === 'ArrowLeft') { keys.out = 1; e.preventDefault(); }
  else if (k === '+' || k === '=') zoomBy(-0.5); else if (k === '-' || k === '_') zoomBy(0.5); else if (k === 'Escape') showCard(null);
});
window.addEventListener('keyup', function (e) { var k = e.key; if (k === 'ArrowUp' || k === 'ArrowRight') keys['in'] = 0; if (k === 'ArrowDown' || k === 'ArrowLeft') keys.out = 0; });
window.addEventListener('blur', function () { keys['in'] = 0; keys.out = 0; });
var ptrs = {}, np = 0, pd0 = 0, moved = 0, sx = 0, sy = 0, ly = 0, lt = 0, lv = 0;
function dist() { var a = Object.keys(ptrs).map(function (k) { return ptrs[k]; }); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
stage.addEventListener('pointerdown', function (e) {
  if (e.target.closest && e.target.closest('#card, #hint button')) return;
  try { stage.setPointerCapture(e.pointerId); } catch (x) { }
  ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; np = Object.keys(ptrs).length; if (np === 1) { moved = 0; sx = e.clientX; sy = e.clientY; ly = e.clientY; lt = e.timeStamp; lv = 0; vel = 0; } if (np === 2) { pd0 = dist(); moved = 99; }
  stage.style.cursor = 'grabbing';
});
stage.addEventListener('pointermove', function (e) {
  var p = ptrs[e.pointerId]; if (!p) return; p.x = e.clientX; p.y = e.clientY;
  if (np === 2) { var d = dist(); if (pd0 > 0 && d > 0) { tgt = clamp(tgt - Math.log10(d / pd0) * 2.4, SMIN, SMAX); rate = 16; } pd0 = d; }
  else if (np === 1) { moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy)); if (moved > 8) { var dy = e.clientY - ly; tgt = clamp(tgt + dy * 0.014, SMIN, SMAX); rate = 16; var dtm = Math.max(1, e.timeStamp - lt); lv = lv * 0.6 + (dy * 0.014 / dtm * 1000) * 0.4; ly = e.clientY; lt = e.timeStamp; } }
});
function up(e) {
  if (!ptrs[e.pointerId]) return; delete ptrs[e.pointerId]; var was = np; np = Object.keys(ptrs).length; stage.style.cursor = 'grab';
  if (was === 1 && e.type === 'pointerup') { if (moved <= 8) click(e); else vel = clamp(lv, -8, 8); }
}
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
function click(e) {
  var r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, br = 1e9;
  hits.forEach(function (h) { var d = Math.hypot(x - h.x, y - h.y); if (d <= h.r && h.a > 0.2 && h.r < br) { br = h.r; best = h.it; } });
  showCard(best);
}

/* ---------- start ---------- */
window.__scale = { setScale: function (v) { s = tgt = v; vel = 0; }, get s() { return s; }, get n() { return items.length; }, get vis() { return hits.length; }, get hits() { return hits; }, jump: function (name) { var z = items.filter(function (i) { return i.name === name; })[0]; if (z) jump(z); } };
window.addEventListener('resize', resize);
fetch('scale-data.json').then(function (r) { return r.json(); }).then(function (d) {
  items = d.map(function (z) { z.lm = Math.log10(z.m); z.seed = hashStr(z.name); z.h = z.seed / 4294967296; z.fm = fmt(z.m); return z; }).sort(function (a, b) { return a.lm - b.lm; });
  resize(); requestAnimationFrame(loop);
}).catch(function () { $('unit').textContent = 'Could not load the object list.'; });
})();
