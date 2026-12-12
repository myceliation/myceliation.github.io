/* Aquarium: a descent to a whale fall. Plain canvas, no libraries. License: VPL. */
(function () {
  'use strict';
  var TAU = 6.283185307, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, sqrt = Math.sqrt, pow = Math.pow;
  var min = Math.min, max = Math.max, floor = Math.floor, atan2 = Math.atan2, exp = Math.exp, hypot = Math.hypot;
  var qs = new URLSearchParams(location.search);
  var SEED = parseInt(qs.get('seed'), 10);
  if (!isFinite(SEED)) SEED = Math.floor(Math.random() * 1e9);
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var STORE = 'myc.aquarium.tray';

  function rngMake(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hsl(h, s, l, a) { return 'hsla(' + Math.round(h) + ',' + Math.round(s) + '%,' + Math.round(l) + '%,' + (a === undefined ? 1 : a) + ')'; }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, max(0.05, rx), max(0.05, ry), rot || 0, 0, TAU); }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

  /* ---------- depth: metres to world units ---------- */
  var KN = [[0, 0], [200, 1300], [1000, 3100], [4000, 5400], [4600, 6200]];
  function m2y(m) {
    for (var i = 1; i < KN.length; i++) if (m <= KN[i][0]) return KN[i - 1][1] + (m - KN[i - 1][0]) / (KN[i][0] - KN[i - 1][0]) * (KN[i][1] - KN[i - 1][1]);
    return KN[4][1];
  }
  function y2m(y) {
    if (y <= 0) return 0;
    for (var i = 1; i < KN.length; i++) if (y <= KN[i][1]) return KN[i - 1][0] + (y - KN[i - 1][1]) / (KN[i][1] - KN[i - 1][1]) * (KN[i][0] - KN[i - 1][0]);
    return 4600;
  }
  var FLOOR_M = 4540, FLOORY = m2y(FLOOR_M);
  var ZONES = [['SUNLIT', 0, 200], ['TWILIGHT', 200, 1000], ['MIDNIGHT', 1000, 4000], ['ABYSS', 4000, 4600]];
  function zoneOf(m) { return m < 200 ? 0 : m < 1000 ? 1 : m < 4000 ? 2 : 3; }
  function lightM(m) { return m < 200 ? 1 - 0.45 * m / 200 : m < 1000 ? 0.55 * pow(1 - (m - 200) / 800, 1.7) : 0; }
  var AMBT = [];
  (function () { for (var i = 0; i < 140; i++) AMBT.push(0.2 + 0.8 * lightM(y2m(i * 50))); })();
  function AMB(y) { var i = clamp(y / 50, 0, 138), f = floor(i); return lerp(AMBT[f], AMBT[f + 1], i - f); }
  var BGK = [[0, 40, 150, 190], [100, 22, 110, 160], [200, 12, 70, 120], [600, 6, 36, 72], [1000, 4, 22, 46], [2000, 3, 12, 28], [4000, 2, 7, 15], [4600, 2, 4, 9]];
  function bgAt(m) {
    for (var i = 1; i < BGK.length; i++) if (m <= BGK[i][0]) {
      var a = BGK[i - 1], b = BGK[i], f = (m - a[0]) / (b[0] - a[0]);
      return [lerp(a[1], b[1], f), lerp(a[2], b[2], f), lerp(a[3], b[3], f)];
    }
    return [2, 4, 9];
  }

  /* ---------- glow sprites ---------- */
  var GS = {}, GM = 1;
  function glowSpr(h) {
    h = Math.round(h / 12) * 12;
    if (GS[h]) return GS[h];
    var k = document.createElement('canvas'); k.width = k.height = 64;
    var g = k.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'hsla(' + h + ',100%,88%,1)'); r.addColorStop(0.25, 'hsla(' + h + ',100%,62%,0.5)'); r.addColorStop(1, 'hsla(' + h + ',100%,50%,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return (GS[h] = k);
  }
  function glow(c, x, y, r, h, a) {
    var pa = c.globalAlpha, po = c.globalCompositeOperation;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = min(1, a * GM);
    c.drawImage(glowSpr(h), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = pa; c.globalCompositeOperation = po;
  }

  /* ---------- generic fish ---------- */
  var GEO = { x: [], yw: [], ty: [], by: [], th: [] };
  function fish(c, o, t, s) {
    var L = s.L * (o.p.ls || 1), H = s.H * (o.p.hs || 1), N = 12, i, u, x, th, yw;
    var pk = Math.log(0.5) / Math.log(s.um), ven = s.ven || 0, wv = s.wv, ph = t * s.sp + o.ph, h = o.hue;
    for (i = 0; i <= N; i++) {
      u = i / N; x = (u - 0.5) * L;
      th = H * 0.5 * pow(max(0, sin(PI * pow(u, pk))), s.fat);
      yw = wv * pow(1 - u, 1.5) * sin(ph - u * 4.5);
      GEO.x[i] = x; GEO.yw[i] = yw; GEO.ty[i] = yw - th * (1 - ven); GEO.by[i] = yw + th * (1 + ven); GEO.th[i] = th;
    }
    if (!o.gr) {
      var g = c.createLinearGradient(0, -H * 0.5 * (1 - ven) - 1, 0, H * 0.5 * (1 + ven) + 1);
      g.addColorStop(0, hsl(h, s.sat, s.l * 0.75)); g.addColorStop(0.5, hsl(h, s.sat, s.l));
      g.addColorStop(0.62, hsl(h, s.sat * 0.5, s.l + (s.bl || 35))); g.addColorStop(1, hsl(h, s.sat * 0.4, s.l + (s.bl || 35) + 8));
      o.gr = g;
    }
    var x0 = -L / 2, y0 = GEO.yw[0], tl = s.tl * L, tw = s.tw * H;
    c.fillStyle = hsl(h, s.sat, s.l + 4, 0.7);
    c.beginPath(); c.moveTo(x0 + 2, y0 - 1); c.lineTo(x0 - tl, y0 - tw + wv * 0.5 * sin(ph - 1)); c.quadraticCurveTo(x0 - tl * 0.45, y0, x0 - tl, y0 + tw + wv * 0.5 * sin(ph - 1)); c.lineTo(x0 + 2, y0 + 1); c.fill();
    if (s.dh) {
      c.fillStyle = hsl(h, s.sat, s.l + 6, 0.6);
      c.beginPath(); c.moveTo(GEO.x[4], GEO.ty[4]); c.lineTo(GEO.x[5] - 2, GEO.ty[5] - s.dh * H + sin(ph * 0.7) * 0.6); c.lineTo(GEO.x[7], GEO.ty[7]); c.fill();
      c.beginPath(); c.moveTo(GEO.x[3], GEO.by[3]); c.lineTo(GEO.x[4] - 1, GEO.by[4] + s.dh * H * 0.6); c.lineTo(GEO.x[6], GEO.by[6]); c.fill();
    }
    c.fillStyle = o.gr;
    c.beginPath(); c.moveTo(GEO.x[0], GEO.ty[0]);
    for (i = 1; i <= N; i++) c.lineTo(GEO.x[i], GEO.ty[i]);
    for (i = N; i >= 0; i--) c.lineTo(GEO.x[i], GEO.by[i]);
    c.closePath(); c.fill();
    c.strokeStyle = hsl(h, s.sat, s.l + 20, 0.5); c.lineWidth = 0.5; c.stroke();
    if (s.sheen) { c.strokeStyle = 'rgba(255,255,255,' + (0.15 + 0.2 * max(0, sin(t * 3 + o.ph * 5))) + ')'; c.lineWidth = H * 0.12; c.beginPath(); c.moveTo(GEO.x[3], GEO.yw[3]); for (i = 4; i < 10; i++) c.lineTo(GEO.x[i], GEO.yw[i]); c.stroke(); }
    var ex = GEO.x[10] - L * 0.02, ey = (GEO.ty[10] + GEO.by[10]) / 2 - GEO.th[10] * 0.12, er = max(0.9, s.eye * H);
    c.fillStyle = hsl(50, 20, 92, 0.95); ell(c, ex, ey, er, er); c.fill();
    c.fillStyle = '#04080c'; ell(c, ex + er * 0.12, ey, er * 0.62, er * 0.62); c.fill();
    c.strokeStyle = hsl(h, s.sat, s.l - 6, 0.7); c.lineWidth = 0.5;
    c.beginPath(); c.arc(GEO.x[9] - L * 0.04, GEO.yw[9], GEO.th[9] * 0.8, -0.9, 0.9); c.stroke();
    if (s.ex) s.ex(c, o, t, L, H, ph);
  }
  function photo(c, o, i0, i1, step, h, r, a, bias) {
    for (var i = i0; i <= i1; i += step) { var x = GEO.x[i], y = GEO.by[i] - (bias || 1.2); glow(c, x, y, r, h, a); }
  }

  /* ---------- organism drawings (local units; swimmers face +x, ground types have the origin on the sea floor) ---------- */
  function dCop(c, o, t) {
    var p = o.p, ph = t * p.f + o.ph, s, i, h = o.hue; c.lineCap = 'round'; c.lineWidth = 0.7; c.strokeStyle = hsl(h, 35, 78, 0.9);
    for (s = -1; s <= 1; s += 2) {
      c.beginPath(); c.moveTo(11, s * 1.5); c.quadraticCurveTo(24, s * (9 + sin(ph * 0.7 + s) * 2), 14, s * (19 + sin(ph * 0.5) * 2)); c.stroke();
      for (i = 0; i < p.nl; i++) { var x = 7 - i * 3.3, w = sin(ph * 1.6 + i * 0.9 + s); c.beginPath(); c.moveTo(x, s * 3.4); c.lineTo(x - 2 + w * 1.8, s * (7 + w)); c.lineTo(x - 3.4 + w * 2.4, s * (9.5 + w * 1.2)); c.stroke(); }
      c.beginPath(); c.moveTo(-22, s * 0.8); c.lineTo(-28, s * 3.4); c.moveTo(-22, 0); c.lineTo(-29, s * 1.4); c.stroke();
    }
    c.fillStyle = hsl(h, 45, 60, 0.55); c.strokeStyle = hsl(h, 40, 85, 0.8);
    ell(c, 3, 0, 10, 4.8); c.fill(); c.stroke();
    for (i = 0; i < 4; i++) { ell(c, -9 - i * 3.6, 0, 2.6, 3.6 - i * 0.6); c.fill(); c.stroke(); }
    if (p.egg) { c.fillStyle = hsl(h + 20, 60, 55, 0.9); ell(c, -12, 5, 4, 2.4); c.fill(); ell(c, -12, -5, 4, 2.4); c.fill(); }
    c.fillStyle = '#d33'; ell(c, 11, 0, 1.3, 1.3); c.fill();
  }
  function dKrill(c, o, t) {
    var ph = t * 7 + o.ph, i, h = o.hue; c.lineCap = 'round';
    c.strokeStyle = hsl(h, 70, 70, 0.9); c.lineWidth = 0.6;
    for (i = 0; i < 6; i++) { var x = -3 - i * 3.4, y = -sin(i * 0.5) * 1.5 + i * i * 0.22; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x - 1.5 + sin(ph - i) * 1.4, y + 5.5); c.stroke(); }
    c.fillStyle = hsl(h, 80, 62, 0.65);
    for (i = 0; i < 6; i++) { var x2 = -3 - i * 3.4, y2 = -sin(i * 0.5) * 1.5 + i * i * 0.22; ell(c, x2, y2, 2.6, 3 - i * 0.28); c.fill(); }
    c.strokeStyle = hsl(h, 70, 70, 0.8); c.beginPath(); c.moveTo(-23, 4); c.lineTo(-27, 2); c.moveTo(-23, 4); c.lineTo(-27, 6); c.moveTo(-23, 4); c.lineTo(-28, 4); c.stroke();
    ell(c, 5, 0, 6, 3.6); c.fill(); c.fillStyle = '#070b10'; ell(c, 8, -0.6, 2, 2); c.fill();
    c.strokeStyle = hsl(h, 50, 80, 0.7); c.beginPath(); c.moveTo(9, -1); c.quadraticCurveTo(18, -4, 22, 2); c.stroke();
    for (i = 0; i < 4; i++) glow(c, -2 - i * 5, 3.4 + i * 0.4, 3, 175, 0.5);
  }
  function dSalp(c, o, t) {
    var p = o.p, i, k, h = o.hue;
    for (i = 0; i < p.n; i++) {
      var cx = -i * p.sp0 + p.n * p.sp0 / 2, cy = sin(i * 0.9 + t * 0.4 + o.ph) * 2.2, pu = sin(t * 2.2 - i * 0.6 + o.ph);
      var rx = 8.5 * (1 - 0.1 * pu), ry = 6.6 * (1 + 0.12 * pu);
      c.fillStyle = hsl(h, 30, 88, 0.16); c.strokeStyle = hsl(h, 45, 92, 0.7); c.lineWidth = 0.8; ell(c, cx, cy, rx, ry); c.fill(); c.stroke();
      c.strokeStyle = hsl(h, 50, 90, 0.4);
      for (k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(cx + k * 2.7, cy, 1.3, ry * (0.95 - abs(k) * 0.08), 0, -1.45, 1.45); c.stroke(); }
      c.fillStyle = hsl(p.core, 85, 55, 0.9); ell(c, cx - 1, cy + 1, 2.6, 1.9); c.fill();
      c.fillStyle = hsl(h, 20, 20, 0.35); ell(c, cx + rx, cy, 0.9, ry * 0.55); c.fill();
    }
  }
  function dMoon(c, o, t) {
    var f = sin(t * o.p.f + o.ph), rw = 34 * (1 - 0.12 * f), rh = 22 * (1 + 0.18 * f), i, h = o.hue;
    c.lineCap = 'round';
    c.strokeStyle = hsl(h + 40, 60, 80, 0.5); c.lineWidth = 3;
    for (i = 0; i < 4; i++) { var x = -9 + i * 6; c.beginPath(); c.moveTo(x, 2); c.bezierCurveTo(x + sin(t * 1.3 + i + o.ph) * 5, 14, x - sin(t * 1.1 + i) * 5, 24, x + sin(t * 0.9 + i * 2) * 4, 34 + i % 2 * 6); c.stroke(); }
    c.lineWidth = 0.6; c.strokeStyle = hsl(h, 50, 88, 0.55);
    for (i = 0; i <= 22; i++) { var u = i / 22, xx = -rw + 2 * rw * u, yy = 3 * pow(2 * u - 1, 2); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + sin(t * 1.5 + i * 0.7) * 1.6, yy + 7 + sin(i * 2.3) * 2); c.stroke(); }
    c.fillStyle = hsl(h, 45, 80, 0.26); c.strokeStyle = hsl(h, 50, 90, 0.7); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-rw, 3); c.bezierCurveTo(-rw, -rh * 1.45, rw, -rh * 1.45, rw, 3); c.quadraticCurveTo(0, 4 + f * 3, -rw, 3); c.fill(); c.stroke();
    c.strokeStyle = hsl(330, 70, 72, 0.75); c.lineWidth = 2.4;
    for (i = 0; i < 4; i++) { var a = i * 1.5708 + 0.78; c.beginPath(); c.ellipse(cos(a) * 7, -rh * 0.35 + sin(a) * 4, 4.2, 3.2, a, 0.4, 5.9); c.stroke(); }
  }
  function dComb(c, o, t) {
    var i, j, h = o.hue, R = 13, Hh = 22;
    c.fillStyle = hsl(h, 40, 80, 0.14); c.strokeStyle = hsl(h, 50, 88, 0.5); c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(0, -Hh); c.bezierCurveTo(R * 1.5, -Hh * 0.6, R * 1.4, Hh * 0.7, 0, Hh); c.bezierCurveTo(-R * 1.4, Hh * 0.7, -R * 1.5, -Hh * 0.6, 0, -Hh); c.fill(); c.stroke();
    c.lineWidth = 1.6; c.lineCap = 'round';
    for (j = 0; j < 8; j++) {
      var a = j * 0.785 + o.p.rot, ca = cos(a); if (ca < -0.15) continue;
      for (i = 1; i < 15; i++) {
        var u = i / 15, yy = -Hh + 2 * Hh * u, xx = R * 1.15 * pow(sin(PI * u), 0.85) * sin(a);
        var b = 0.5 + 0.5 * sin(u * 17 - t * 8 + j * 0.8);
        c.strokeStyle = hsl((u * 540 - t * 260 + j * 20) % 360, 100, 45 + 25 * b, (0.25 + 0.7 * b) * (0.4 + 0.6 * ca));
        c.beginPath(); c.moveTo(xx, yy - 1.5); c.lineTo(xx + (a > 0 && a < PI ? 1.7 : -1.7) * 0.7, yy + 1.5); c.stroke();
      }
    }
    c.strokeStyle = hsl(h, 50, 85, 0.5); c.lineWidth = 0.6;
    for (j = -1; j <= 1; j += 2) { c.beginPath(); c.moveTo(j * 5, 14); for (i = 1; i < 10; i++) c.lineTo(j * (5 + i * 1.4) + sin(t * 1.2 + i * 0.6 + j) * 3, 14 + i * 3.2); c.stroke(); }
    glow(c, 0, 0, 20, 200, 0.12 + o.fl * 0.5);
  }
  function dLarv(c, o, t) {
    var h = o.hue, i;
    c.strokeStyle = hsl(h, 25, 85, 0.5); c.lineWidth = 0.5; line(c, -3, -42, -2, -20); line(c, 4, -42, 3, -20);
    c.fillStyle = hsl(h, 25, 85, 0.1); c.lineWidth = 0.9; ell(c, 0, 0, 26, 21); c.fill(); c.stroke();
    c.lineWidth = 0.4; c.strokeStyle = hsl(h, 25, 85, 0.35); ell(c, 0, 2, 17, 13); c.stroke();
    for (i = 0; i < 8; i++) { var a = i * 0.785; line(c, cos(a) * 9, sin(a) * 7 + 2, cos(a) * 24, sin(a) * 19); }
    ell(c, -27, 0, 3, 7); c.stroke(); ell(c, 27, 0, 3, 7); c.stroke();
    c.strokeStyle = hsl(h, 40, 80, 0.9); c.lineWidth = 1.3; c.fillStyle = hsl(h, 40, 80, 0.8);
    c.beginPath(); c.moveTo(-5, -2); for (i = 1; i <= 12; i++) c.lineTo(-5 + i * 1.4, -2 + sin(t * 9 - i * 0.8 + o.ph) * 1.6); c.stroke();
    ell(c, -6, -2.5, 2.8, 2.2); c.fill();
    glow(c, 0, 0, 24, 170, 0.1 + o.fl * 0.6);
  }
  /* siphonophore: float, bells, then groups of zooids with trailing tentacles */
  function sipX(p, y, t) { var u = (y + p.hh) / (2 * p.hh); return p.amp * (0.15 + 0.85 * u) * sin(y * p.fq - t * p.sp + p.ph) + p.bend * u * u; }
  function dSip(c, o, t) {
    var p = o.p, hh = p.hh, y, k, s, h = o.hue;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = hsl(h, 55, 70, 0.35); c.lineWidth = 3; c.beginPath();
    for (y = -hh + 8; y <= hh - 9; y += 3) { var x = sipX(p, y, t); if (y < -hh + 9) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke(); c.strokeStyle = hsl(h, 70, 85, 0.85); c.lineWidth = 1; c.stroke();
    var fy = -hh + 5, fx = sipX(p, fy, t);
    c.fillStyle = hsl(h + 20, 70, 80, 0.55); c.strokeStyle = hsl(h, 60, 90, 0.8); c.lineWidth = 0.8; ell(c, fx, fy, 3.4, 6); c.fill(); c.stroke();
    c.fillStyle = hsl(15, 90, 62, 0.9); ell(c, fx + 0.5, fy - 5, 1.6, 1.8); c.fill();
    for (k = 0; k < p.nN; k++) {
      var ny = -hh + 13 + k * 4.4, nx = sipX(p, ny, t);
      for (s = -1; s <= 1; s += 2) {
        var pu = sin(t * 3 - k * 0.7 + (s > 0 ? 0.5 : 0) + o.ph), rx = 3.2 * (1 - 0.14 * pu), ry = 2.3 * (1 + 0.2 * pu);
        c.fillStyle = hsl(h, 50, 82, 0.4); c.strokeStyle = hsl(h, 60, 92, 0.8); ell(c, nx + s * 3, ny, rx, ry); c.fill(); c.stroke();
      }
    }
    var yE = -hh + 13 + p.nN * 4.4 + 3, yS = hh - 14, nG = max(1, floor((yS - yE) / p.gap)), tent = [], dots = [];
    c.strokeStyle = hsl(h + 10, 60, 85, 0.45); c.lineWidth = 0.6; c.beginPath();
    for (k = 0; k < nG; k++) {
      var cy = yE + k * p.gap, cx = sipX(p, cy, t), side = k % 2 ? 1 : -1, gx = cx + side * 2.8, gy = cy + 1.2;
      c.moveTo(cx, cy); c.lineTo(gx, gy);
      c.moveTo(cx, cy); c.lineTo(cx - side * 3.2, cy - 1.4); c.lineTo(cx - side * 2.8, cy + 1.4);
      tent.push([gx, gy, side, k]);
    }
    c.stroke();
    for (k = 0; k < tent.length; k++) {
      var g = tent[k], len = p.tl * (0.7 + 0.3 * abs(sin(g[3] * 1.9 + p.ph))), n = 9, px = g[0], py = g[1] + 2.6, i;
      c.fillStyle = hsl(h + 25, 75, 70, 0.9); ell(c, g[0], g[1], 1.7, 2.6); c.fill();
      c.strokeStyle = hsl(h, 50, 88, 0.55); c.lineWidth = 0.5; c.beginPath(); c.moveTo(px, py);
      for (i = 1; i <= n; i++) {
        var f = i / n, tx = g[0] + g[2] * f * 3 + sin(t * 1.3 - f * 4 + g[3]) * 3.5 * f + p.bend * 0.06 * f, ty = g[1] + 2.6 + f * len;
        c.lineTo(tx, ty); if (i % 2 === 0) dots.push(tx, ty);
      }
      c.stroke();
    }
    c.fillStyle = hsl(190, 90, 78, 0.85);
    for (k = 0; k < dots.length; k += 2) c.fillRect(dots[k] - 0.5, dots[k + 1] - 0.5, 1.1, 1.1);
    var y0 = hh - 9, x0 = sipX(p, y0, t); c.fillStyle = hsl(h + 25, 75, 70, 0.9); ell(c, x0, y0, 1.8, 2.2); c.fill();
    glow(c, fx, fy + 8, 16, 190, 0.07 + o.fl * 0.5);
    for (k = 0; k < tent.length; k += 3) glow(c, tent[k][0], tent[k][1] + p.tl * 0.5, 9, 195, o.fl * 0.7);
  }
  var SPEC = {
    sard: { L: 26, H: 8, um: 0.62, fat: 0.8, sat: 45, l: 28, bl: 52, wv: 2.4, sp: 13, tl: 0.22, tw: 0.5, dh: 0.35, eye: 0.13, sheen: 1 },
    hatch: { L: 22, H: 26, um: 0.55, fat: 0.55, ven: 0.5, sat: 12, l: 52, bl: 25, wv: 1.4, sp: 8, tl: 0.25, tw: 0.3, dh: 0.14, eye: 0.11, sheen: 1,
      ex: function (c, o, t) { photo(c, o, 3, 10, 1, 175, 3, 0.7, 1.5); photo(c, o, 4, 9, 2, 175, 2.2, 0.5, 5); } },
    lantern: { L: 24, H: 7.5, um: 0.6, fat: 0.8, sat: 40, l: 20, bl: 20, wv: 2, sp: 12, tl: 0.2, tw: 0.5, dh: 0.2, eye: 0.17,
      ex: function (c, o, t) { photo(c, o, 2, 10, 1, 185, 2.4, 0.8, 0.3); photo(c, o, 3, 9, 2, 185, 1.8, 0.5, 2.6); } },
    barrel: { L: 36, H: 13, um: 0.6, fat: 0.8, sat: 30, l: 18, bl: 8, wv: 1.4, sp: 5, tl: 0.2, tw: 0.4, dh: 0.2, eye: 0.0,
      ex: function (c, o, t, L, H) {
        var ex = GEO.x[10] - 2, ey = GEO.ty[10] - 1;
        c.fillStyle = hsl(190, 40, 80, 0.12); c.strokeStyle = hsl(190, 50, 90, 0.5); c.lineWidth = 0.6; ell(c, ex, ey - 2, 8, 6.5); c.fill(); c.stroke();
        c.fillStyle = hsl(120, 80, 36, 0.9); c.strokeStyle = hsl(120, 90, 62, 0.9); ell(c, ex - 2, ey - 2, 3.2, 5.2, -0.3); c.fill(); c.stroke();
        ell(c, ex + 2.2, ey - 2, 3.2, 5.2, 0.3); c.fill(); c.stroke();
        c.fillStyle = hsl(120, 100, 75, 0.95); ell(c, ex - 2.3, ey - 5.6, 1.5, 1.5); c.fill(); ell(c, ex + 2.5, ey - 5.6, 1.5, 1.5); c.fill();
        glow(c, ex, ey - 3, 9, 120, 0.2);
        c.fillStyle = hsl(30, 25, 22, 0.8); var fw = sin(t * 5 + o.ph) * 2; c.beginPath(); c.moveTo(GEO.x[8], GEO.yw[8]); c.lineTo(GEO.x[8] - 7, GEO.yw[8] + 5 + fw); c.lineTo(GEO.x[8] - 1, GEO.yw[8] + 7 + fw); c.fill();
      } },
    viper: { L: 58, H: 10, um: 0.7, fat: 0.7, sat: 25, l: 12, bl: 12, wv: 3.5, sp: 5, tl: 0.14, tw: 0.5, dh: 0.4, eye: 0.14,
      ex: function (c, o, t, L, H) {
        var nx = L / 2, ph = t * 1.5 + o.ph;
        c.strokeStyle = hsl(200, 20, 50, 0.7); c.lineWidth = 0.5; c.beginPath(); c.moveTo(GEO.x[8], GEO.ty[8]); c.quadraticCurveTo(GEO.x[8] + 6, GEO.ty[8] - 14, nx - 6 + sin(ph) * 5, GEO.ty[8] - 8); c.stroke();
        glow(c, nx - 6 + sin(ph) * 5, GEO.ty[8] - 8, 6, 150, 0.9);
        c.fillStyle = hsl(60, 20, 94, 0.95);
        for (var i = 0; i < 4; i++) { var fx = nx - 3 - i * 2.4; c.beginPath(); c.moveTo(fx, GEO.yw[12] + 1.5); c.lineTo(fx - 0.7, GEO.yw[12] + 5.5 - i * 0.7); c.lineTo(fx - 1.4, GEO.yw[12] + 1.4); c.fill(); }
        photo(c, o, 1, 10, 1, 190, 2.6, 0.8, 0.2);
      } },
    fang: { L: 32, H: 22, um: 0.72, fat: 0.55, sat: 20, l: 14, bl: 5, wv: 1.6, sp: 5, tl: 0.2, tw: 0.35, dh: 0.2, eye: 0.1,
      ex: function (c, o, t, L, H) {
        c.fillStyle = hsl(50, 15, 92, 0.95); var nx = L / 2, y = GEO.yw[12] + 1;
        c.beginPath(); c.moveTo(nx - 8, y + 2); c.quadraticCurveTo(nx - 5, y - 11, nx - 3, y - 13); c.lineTo(nx - 5, y + 1); c.fill();
        c.beginPath(); c.moveTo(nx - 2, y + 2); c.quadraticCurveTo(nx + 1, y - 9, nx + 2, y - 11); c.lineTo(nx, y + 1); c.fill();
        for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(nx - 12 + i * 3, y + 2); c.lineTo(nx - 11 + i * 3, y + 5); c.lineTo(nx - 10 + i * 3, y + 2); c.fill(); }
      } },
    gren: { L: 92, H: 15, um: 0.84, fat: 0.5, sat: 12, l: 28, bl: 18, wv: 3.5, sp: 3, tl: 0.02, tw: 0.1, dh: 0.4, eye: 0.16,
      ex: function (c, o, t, L, H) { c.strokeStyle = hsl(30, 10, 60, 0.7); c.lineWidth = 0.5; c.beginPath(); c.moveTo(GEO.x[11], GEO.by[11]); c.quadraticCurveTo(GEO.x[11] + 3, GEO.by[11] + 4, GEO.x[11], GEO.by[11] + 7 + sin(t) * 1); c.stroke(); } }
  };
  function dSard(c, o, t) { fish(c, o, t, SPEC.sard); }
  function dHatch(c, o, t) { fish(c, o, t, SPEC.hatch); }
  function dLantern(c, o, t) { fish(c, o, t, SPEC.lantern); }
  function dBarrel(c, o, t) { fish(c, o, t, SPEC.barrel); }
  function dViper(c, o, t) { fish(c, o, t, SPEC.viper); }
  function dFang(c, o, t) { fish(c, o, t, SPEC.fang); }
  function dGren(c, o, t) { fish(c, o, t, SPEC.gren); }
  function dPyro(c, o, t) {
    var h = o.hue, i, j, Ln = o.p.len, Rr = 10, bend = o.p.bend;
    c.rotate(o.p.rot);
    c.fillStyle = hsl(h, 55, 82, 0.28); c.strokeStyle = hsl(h, 60, 90, 0.7); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-Ln / 2, 0); c.bezierCurveTo(-Ln / 2, -Rr * 1.1, Ln * 0.3, -Rr * 1.2 + bend, Ln / 2, -Rr * 0.9 + bend);
    c.lineTo(Ln / 2, Rr * 0.9 + bend); c.bezierCurveTo(Ln * 0.3, Rr * 1.2 + bend, -Ln / 2, Rr * 1.1, -Ln / 2, 0); c.fill(); c.stroke();
    c.fillStyle = hsl(h + 10, 60, 95, 0.55); c.beginPath();
    for (i = 0; i < Ln / 5; i++) for (j = 0; j < 4; j++) { var u = i / (Ln / 5), x = -Ln / 2 + 4 + i * 5, y = (j - 1.5 + (i % 2) * 0.5) * 4.2 * (0.7 + 0.4 * sin(PI * min(1, u + 0.1))) + bend * u; c.rect(x, y, 1.6, 1.3); }
    c.fill();
    c.fillStyle = hsl(h, 40, 25, 0.5); ell(c, Ln / 2, bend, 2.2, Rr * 0.9); c.fill();
    var w = (t * 0.45 + o.ph) % 1;
    glow(c, -Ln / 2 + w * Ln, bend * w, 14, 175, 0.18 + o.fl * 0.7); glow(c, -Ln / 2 + ((w + 0.5) % 1) * Ln, 0, 10, 175, 0.1 + o.fl * 0.5);
  }
  function dSquid(c, o, t) {
    var j = min(1, o.sp / 90), i, h = o.hue, ar = 1 - 0.75 * j, ph = t * 6 + o.ph;
    c.lineCap = 'round'; c.strokeStyle = hsl(h, 55, 36, 0.9); c.lineWidth = 1.1;
    for (i = 0; i < 8; i++) { var a = (i - 3.5) * 0.12 * ar; c.beginPath(); c.moveTo(-8, (i - 3.5) * 1.1); c.quadraticCurveTo(-18, a * 30 + sin(ph * 0.3 + i) * 2 * ar, -26 + j * 4, a * 60 + sin(ph * 0.5 + i * 1.3) * 3 * ar); c.stroke(); }
    c.lineWidth = 0.9;
    for (i = -1; i <= 1; i += 2) { c.beginPath(); c.moveTo(-8, i * 1); c.quadraticCurveTo(-26, i * 4 * ar, -42 + j * 8, i * 3 * ar + sin(ph * 0.4 + i) * 2); c.stroke(); c.fillStyle = hsl(h, 60, 45, 0.9); ell(c, -42 + j * 8, i * 3 * ar + sin(ph * 0.4 + i) * 2, 2.2, 1.2); c.fill(); }
    c.fillStyle = hsl(h, 65, 30, 0.95); c.strokeStyle = hsl(h, 60, 52, 0.7); c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(24, 0); c.bezierCurveTo(14, -7 - j * 0, -2, -6 + j * 2, -9, -3.5); c.lineTo(-9, 3.5); c.bezierCurveTo(-2, 6 - j * 2, 14, 7, 24, 0); c.fill(); c.stroke();
    var fl = sin(ph * 0.6) * 2.5; c.fillStyle = hsl(h, 50, 40, 0.75);
    c.beginPath(); c.moveTo(20, 0); c.lineTo(11, -9 - fl); c.lineTo(8, 0); c.lineTo(11, 9 + fl); c.closePath(); c.fill();
    c.fillStyle = hsl(h + 15, 90, 55, 0.7); for (i = 0; i < 7; i++) { ell(c, 14 - i * 3, sin(i * 2) * 2.2, 0.8 + 0.4 * sin(t * 2 + i), 0.8); c.fill(); }
    ell(c, -9, 0, 3.5, 4.2); c.fillStyle = hsl(h, 60, 34, 1); c.fill();
    c.fillStyle = hsl(50, 40, 85, 0.95); ell(c, -8, -3.6, 2.4, 2.4); c.fill(); ell(c, -8, 3.6, 2.4, 2.4); c.fill();
    c.fillStyle = '#05080a'; ell(c, -7.5, -3.6, 1.4, 1.4); c.fill(); ell(c, -7.5, 3.6, 1.4, 1.4); c.fill();
    glow(c, -7, -3.6, 4, 190, 0.5); glow(c, -7, 3.6, 4, 190, 0.5);
  }
  function dAtolla(c, o, t) {
    var f = sin(t * o.p.f + o.ph), rw = 25 * (1 - 0.1 * f), rh = 21 * (1 + 0.15 * f), i, h = o.hue; c.lineCap = 'round';
    c.strokeStyle = hsl(h, 70, 40, 0.7); c.lineWidth = 0.7;
    for (i = 0; i < 18; i++) { var u = i / 17, x = -rw + 2 * rw * u; c.beginPath(); c.moveTo(x, 3); c.quadraticCurveTo(x + sin(t + i) * 2, 10, x + sin(t * 0.8 + i * 2) * 3, 14 + (i % 3) * 3); c.stroke(); }
    c.lineWidth = 1.3; c.strokeStyle = hsl(h, 70, 55, 0.85); c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(sin(t * 0.7 + o.ph) * 8, 30, sin(t * 0.5) * -8, 56, sin(t * 0.6) * 6, 80 * o.p.lt); c.stroke();
    c.fillStyle = hsl(h, 80, 22, 0.8); c.strokeStyle = hsl(h, 80, 45, 0.8); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-rw, 3); c.bezierCurveTo(-rw, -rh * 1.4, rw, -rh * 1.4, rw, 3); c.quadraticCurveTo(0, 5 + f * 3, -rw, 3); c.fill(); c.stroke();
    c.strokeStyle = hsl(h, 90, 50, 0.7); c.beginPath(); c.ellipse(0, -2, rw * 0.62, rh * 0.62, 0, PI * 1.05, PI * 1.95); c.stroke();
    var a = o.fl; for (i = 0; i < 6; i++) { var an = PI + (i + (t * 4 % 1)) * 0.5; glow(c, cos(an) * rw * 0.78, -2 + sin(an) * rh * 0.78 * 1.0, 6, 205, 0.08 + a * 0.9); }
  }
  function dVamp(c, o, t) {
    var i, ph = t * 2.2 + o.ph, h = o.hue; c.lineCap = 'round';
    c.strokeStyle = hsl(h, 50, 25, 0.6); c.lineWidth = 0.5;
    for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(i * 8 - 4, 14); c.quadraticCurveTo(i * 18 - 9 + sin(t * 0.7 + i) * 6, 40, i * 20 - 10 + sin(t * 0.5 + i) * 10, 56); c.stroke(); }
    var web = 22 + sin(ph) * 2;
    c.fillStyle = hsl(h, 55, 13, 0.92); c.strokeStyle = hsl(h, 60, 34, 0.8); c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-9, 8); for (i = 0; i <= 8; i++) { var x = -22 + i * 5.5, d = web + sin(i * 1.7 + ph * 0.5) * 3; c.quadraticCurveTo(x - 2.7, d * 0.8, x, d + 0.5 * (i % 2)); }
    c.lineTo(22, 8); c.closePath(); c.fill(); c.stroke();
    for (i = 0; i <= 8; i++) { var xx = -22 + i * 5.5; glow(c, xx, web + sin(i * 1.7 + ph * 0.5) * 3, 3, 205, 0.35); }
    var fw = sin(ph * 1.5) * 0.5; c.fillStyle = hsl(h, 50, 20, 0.85);
    ell(c, -15, -4, 9, 5, -0.5 + fw); c.fill(); c.stroke(); ell(c, 15, -4, 9, 5, 0.5 - fw); c.fill(); c.stroke();
    c.fillStyle = hsl(h, 55, 14, 1); ell(c, 0, -3, 14, 15); c.fill(); c.stroke();
    c.fillStyle = hsl(215, 80, 38, 0.95); ell(c, -6, -2, 4.6, 4.6); c.fill(); ell(c, 6, -2, 4.6, 4.6); c.fill();
    c.fillStyle = '#03060a'; ell(c, -6, -2, 2.4, 2.4); c.fill(); ell(c, 6, -2, 2.4, 2.4); c.fill();
    glow(c, -6, -2, 7, 210, 0.3); glow(c, 6, -2, 7, 210, 0.3);
  }
  function dGulper(c, o, t) {
    var ph = t * 1.4 + o.ph, op = 0.18 + 0.12 * sin(t * 0.8 + o.ph), i, h = o.hue;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = hsl(h, 20, 22, 0.95); c.lineWidth = 6; c.beginPath(); c.moveTo(-8, 0);
    var tx = -8, ty = 0; for (i = 1; i <= 26; i++) { tx = -8 - i * 3.6; ty = sin(ph - i * 0.38) * (1 + i * 0.28); c.lineTo(tx, ty); }
    c.stroke(); c.lineWidth = 2.2; c.strokeStyle = hsl(h, 20, 16, 0.95); c.beginPath(); c.moveTo(-60, sin(ph - 15 * 0.38) * 5); for (i = 17; i <= 26; i++) c.lineTo(-8 - i * 3.6, sin(ph - i * 0.38) * (1 + i * 0.28)); c.stroke();
    c.fillStyle = hsl(h, 25, 12, 0.95); c.strokeStyle = hsl(h + 20, 30, 36, 0.7); c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(32, -1); c.lineTo(-12, -13); c.lineTo(-14, 6); c.lineTo(-6, 9); c.lineTo(-12 + 38 * cos(op), 6 + 38 * sin(op) * 0.9); c.lineTo(32, 1); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = hsl(350, 40, 8, 0.95); c.beginPath(); c.moveTo(31, -0.4); c.lineTo(-10, -8); c.lineTo(-10, 5); c.lineTo(-10 + 36 * cos(op), 5 + 36 * sin(op) * 0.9); c.lineTo(31, 0.4); c.closePath(); c.fill();
    c.fillStyle = hsl(60, 10, 80, 0.9); ell(c, 14, -8, 1.4, 1.4); c.fill();
    var gx = tx, gy = ty; glow(c, gx, gy, 12 + 4 * sin(t * 6 + o.ph), 345, 0.7); glow(c, gx, gy, 4, 340, 0.9);
  }
  function dAngler(c, o, t) {
    var h = o.hue, i, ph = t * 2 + o.ph, fl = sin(ph * 0.5) * 2; c.lineCap = 'round';
    c.fillStyle = hsl(h, 20, 16, 0.9); c.beginPath(); c.moveTo(-14, 0); c.lineTo(-30, -5 + fl); c.lineTo(-30, 5 + fl); c.closePath(); c.fill();
    c.fillStyle = hsl(h, 20, 11, 1); c.strokeStyle = hsl(h, 30, 34, 0.7); c.lineWidth = 0.6; ell(c, 0, 0, 17, 15); c.fill(); c.stroke();
    c.fillStyle = hsl(350, 40, 5, 1); c.beginPath(); c.moveTo(15, -6); c.lineTo(5, 3); c.lineTo(8, 14); c.lineTo(23, 9); c.lineTo(17, 2); c.closePath(); c.fill();
    c.fillStyle = hsl(60, 15, 94, 0.95);
    for (i = 0; i < 6; i++) { c.beginPath(); c.moveTo(16 - i * 1.5, -4 + i * 1.4); c.lineTo(11.5 - i * 1.2, 0 + i * 1.5 + 2); c.lineTo(14.5 - i * 1.3, -1.6 + i * 1.5); c.fill(); }
    for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(23 - i * 2.8, 9 - i * 0.6); c.lineTo(22 - i * 2.8, 4.5); c.lineTo(20.5 - i * 2.8, 9); c.fill(); }
    c.fillStyle = hsl(60, 20, 85, 0.9); ell(c, 8, -7, 2, 2); c.fill(); c.fillStyle = '#000'; ell(c, 8.4, -7, 1, 1); c.fill();
    var lx = 30 + sin(ph) * 2, ly = -18 + sin(ph * 1.3) * 2;
    c.strokeStyle = hsl(h, 20, 36, 0.9); c.lineWidth = 0.9; c.beginPath(); c.moveTo(9, -14); c.quadraticCurveTo(16, -30, lx, ly); c.stroke();
    glow(c, lx, ly, 24, o.p.lh, 0.75 + 0.25 * sin(t * 5 + o.ph)); glow(c, lx, ly, 6, o.p.lh, 1);
  }
  function dEnyp(c, o, t) {
    var h = o.hue, i, pu = sin(t * 2.2 + o.ph), c1 = hsl(h, 80, 62, 0.5), c2 = hsl(h, 80, 80, 0.8);
    c.fillStyle = hsl(h, 70, 70, 0.25); c.strokeStyle = c2; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-10, -4); for (i = 0; i <= 8; i++) { var a = -2.6 + i * 0.3, r = 26 + pu * 3 + sin(i * 2.4) * 1.5; c.quadraticCurveTo(cos(a - 0.15) * r * 1.05, -6 + sin(a - 0.15) * r * 0.8, cos(a) * r, -6 + sin(a) * r * 0.9); }
    c.lineTo(8, -2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = c1; c.beginPath(); c.moveTo(-17, 2); c.bezierCurveTo(-18, -14, 14, -14, 18, 0); c.bezierCurveTo(14, 8, -12, 8, -17, 2); c.fill(); c.stroke();
    c.fillStyle = c2; for (i = 0; i < 6; i++) { ell(c, -11 + i * 4.2, -8 + sin(i * 0.9) * 1.6, 0.9, 1.8); c.fill(); }
    c.strokeStyle = c2; for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(18, i); c.lineTo(23 + sin(t * 3 + i) * 1.2, i * 2.4 + 1); c.stroke(); }
  }
  function dDumbo(c, o, t) {
    var h = o.hue, i, fw = sin(t * 4 + o.ph) * 0.55, c2 = hsl(h, 30, 88, 0.85); c.lineCap = 'round';
    c.fillStyle = hsl(h, 35, 80, 0.55); c.strokeStyle = c2; c.lineWidth = 0.7;
    ell(c, -16, -9 + fw * 5, 11, 7, -0.6 + fw); c.fill(); c.stroke(); ell(c, 16, -9 + fw * 5, 11, 7, 0.6 - fw); c.fill(); c.stroke();
    c.fillStyle = hsl(h, 35, 80, 0.5);
    c.beginPath(); c.moveTo(-9, 4); for (i = 0; i <= 6; i++) { var x = -9 + i * 3, d = 20 + sin(i * 1.5 + t * 2) * 2; c.quadraticCurveTo(x - 1.5, d * 0.7, x, d); } c.lineTo(9, 4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = hsl(h, 40, 84, 0.92); c.beginPath(); c.moveTo(-12, 3); c.bezierCurveTo(-13, -17, 13, -17, 12, 3); c.quadraticCurveTo(0, 7, -12, 3); c.fill(); c.stroke();
    c.fillStyle = '#12161c'; ell(c, -5, -4, 1.6, 1.8); c.fill(); ell(c, 5, -4, 1.6, 1.8); c.fill();
    c.strokeStyle = hsl(h, 30, 90, 0.7); c.lineWidth = 0.5; for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 3, 18); c.lineTo(i * 3 + sin(t * 2 + i) * 1.4, 25); c.stroke(); }
  }
  /* ground types: the origin is on the sea floor, up is negative y */
  function dTripod(c, o, t) {
    var h = o.hue, ph = t * 1.2 + o.ph; c.lineCap = 'round';
    c.strokeStyle = hsl(h, 20, 78, 0.9); c.lineWidth = 0.8;
    line(c, 4, -46, 16, 0); line(c, 7, -45, 21, -1); line(c, -18, -44, -29, 0);
    c.lineWidth = 0.5; c.strokeStyle = hsl(h, 25, 85, 0.6);
    for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(6, -50); c.quadraticCurveTo(22 + i * 6, -62 - i * 4, 34 + i * 4 + sin(ph + i) * 2, -64 - i * 8); c.stroke(); }
    c.fillStyle = hsl(h, 20, 55, 0.9); c.strokeStyle = hsl(h, 20, 80, 0.7);
    c.beginPath(); c.moveTo(-20, -44); c.quadraticCurveTo(-4, -56, 14, -50); c.quadraticCurveTo(20, -47, 17, -43); c.quadraticCurveTo(0, -37, -20, -44); c.fill(); c.stroke();
    c.fillStyle = hsl(h, 20, 80, 0.5); c.beginPath(); c.moveTo(-18, -44); c.lineTo(-30, -52); c.lineTo(-30, -38); c.fill();
    c.fillStyle = '#05080c'; ell(c, 11, -48, 1.3, 1.3); c.fill();
  }
  function dBasket(c, o, t) {
    var hh = 70 * o.p.hs, i, h = o.hue;
    c.strokeStyle = hsl(h, 20, 90, 0.4); c.lineWidth = 0.5;
    for (i = -9; i <= 9; i++) line(c, i * 0.5, 0, i * 2.4, 8);
    c.save(); c.beginPath(); c.moveTo(-4, 0); c.bezierCurveTo(-5, -hh * 0.3, -15, -hh * 0.5, -13, -hh); c.lineTo(13, -hh); c.bezierCurveTo(15, -hh * 0.5, 5, -hh * 0.3, 4, 0); c.closePath();
    c.fillStyle = hsl(h, 30, 90, 0.2); c.fill(); c.clip();
    c.strokeStyle = hsl(h, 30, 92, 0.55); c.lineWidth = 0.6;
    for (i = -8; i < 20; i++) { c.beginPath(); c.moveTo(-18, -i * 5); c.lineTo(18, -i * 5 - 22); c.moveTo(-18, -i * 5 - 22); c.lineTo(18, -i * 5); c.stroke(); }
    c.restore();
    c.strokeStyle = hsl(h, 30, 95, 0.8); c.lineWidth = 0.9; c.beginPath(); c.moveTo(-4, 0); c.bezierCurveTo(-5, -hh * 0.3, -15, -hh * 0.5, -13, -hh); c.moveTo(4, 0); c.bezierCurveTo(5, -hh * 0.3, 15, -hh * 0.5, 13, -hh); c.stroke();
    c.fillStyle = hsl(h, 30, 20, 0.7); ell(c, 0, -hh, 13, 3); c.fill(); c.strokeStyle = hsl(h, 30, 95, 0.9); c.stroke();
    glow(c, -6 + sin(t + o.ph) * 8, -hh * 0.55, 5, 190, 0.18);
    if (o.p.shrimp) { c.fillStyle = hsl(10, 60, 70, 0.9); ell(c, 4, -hh - 3, 3, 1.2); c.fill(); }
  }
  function dSeaPen(c, o, t) {
    var h = o.hue, hh = 52 * o.p.hs, i, ph = t * 0.9 + o.ph; c.lineCap = 'round';
    c.strokeStyle = hsl(h, 40, 40, 0.95); c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, 0); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = hsl(h, 60, 55, 1); c.beginPath(); c.moveTo(0, 0);
    for (i = 1; i <= 10; i++) c.lineTo(sin(ph + i * 0.3) * i * 0.5, -hh * i / 10); c.stroke();
    var n = 12; c.lineWidth = 1.2;
    for (i = 0; i < n; i++) {
      var u = 0.28 + i / n * 0.72, y = -hh * u, x = sin(ph + u * 3) * u * 5, len = 13 * (1 - u * 0.65), sw = sin(ph * 1.3 + i) * 1.5;
      c.strokeStyle = hsl(h, 70, 62, 0.9);
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - len * 0.6, y - 5, x - len + sw, y - 2 - len * 0.2); c.moveTo(x, y); c.quadraticCurveTo(x + len * 0.6, y - 5, x + len + sw, y - 2 - len * 0.2); c.stroke();
    }
    var w = (t * 0.7 + o.ph) % 1; glow(c, sin(ph + w * 3) * w * 5, -hh * (0.28 + w * 0.7), 10, 195, 0.12 + o.fl * 0.9);
  }
  function dSeaPig(c, o, t) {
    var h = o.hue, ph = t * 3 + o.ph, i, s; c.lineCap = 'round';
    c.strokeStyle = hsl(h, 40, 64, 0.9); c.lineWidth = 1.7;
    for (i = 0; i < 6; i++) for (s = 0; s < 2; s++) {
      var x = -13 + i * 5 + s * 1.5, sw = sin(ph + i * 1.1 + s * 3.1) * 2.2, lf = max(0, sin(ph + i * 1.1 + s * 3.1));
      c.beginPath(); c.moveTo(x, -8); c.lineTo(x + sw, -3 - lf * 2); c.lineTo(x + sw * 1.4, 0 - lf * 1.5); c.stroke();
    }
    c.fillStyle = hsl(h, 45, 66, 0.82); c.strokeStyle = hsl(h, 45, 82, 0.8); c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(-18, -8); c.bezierCurveTo(-18, -22, 16, -24, 20, -10); c.quadraticCurveTo(0, -4, -18, -8); c.fill(); c.stroke();
    c.fillStyle = hsl(h, 50, 72, 0.9);
    for (i = 0; i < 3; i++) { var x2 = -8 + i * 8; c.beginPath(); c.moveTo(x2 - 2, -18 + abs(i - 1)); c.quadraticCurveTo(x2 + sin(t + i) * 1.5, -28 + abs(i - 1) * 2, x2 + 1, -26 + abs(i - 1) * 2); c.lineTo(x2 + 2, -18 + abs(i - 1)); c.fill(); }
    c.strokeStyle = hsl(h, 50, 80, 0.8); for (i = -2; i <= 2; i++) line(c, 20, -10 + i * 1.2, 24 + sin(t * 2 + i) * 1.5, -9 + i * 2);
  }
  function dIsopod(c, o, t) {
    var h = o.hue, ph = t * 2.4 + o.ph, i, s; c.lineCap = 'round';
    c.strokeStyle = hsl(h, 25, 75, 0.9); c.lineWidth = 1.1;
    for (i = 0; i < 7; i++) { var x = 14 - i * 6, sw = sin(ph + i * 0.9) * 2.2; c.beginPath(); c.moveTo(x, -6); c.lineTo(x + sw, -2); c.lineTo(x + sw * 1.4 - 1, 0); c.stroke(); }
    c.lineWidth = 0.7; c.beginPath(); c.moveTo(24, -11); c.quadraticCurveTo(34, -22, 40 + sin(ph * 0.4) * 2, -16); c.moveTo(24, -10); c.quadraticCurveTo(36, -12, 42, -6 + sin(ph * 0.4)); c.stroke();
    for (i = 0; i < 7; i++) {
      var xx = -22 + i * 5.5, hh = 8 - abs(i - 3) * 0.6 + 2 * (i === 6);
      c.fillStyle = hsl(h, 25, 56 - i * 1.5, 0.95); c.strokeStyle = hsl(h, 25, 36, 0.8); c.lineWidth = 0.5; ell(c, xx, -9, 4.5, hh); c.fill(); c.stroke();
    }
    c.beginPath(); c.moveTo(-26, -9); c.lineTo(-34, -8); c.lineTo(-27, -5); c.closePath(); c.fillStyle = hsl(h, 25, 46, 0.95); c.fill();
    c.fillStyle = hsl(h, 20, 66, 0.98); ell(c, 24, -9, 6, 8); c.fill(); c.stroke();
    c.fillStyle = '#10151a'; ell(c, 26, -14, 2.8, 2.2); c.fill(); ell(c, 26, -5, 2.8, 2.2); c.fill();
    glow(c, 26, -14, 3, 55, 0.12);
  }
  function dHag(c, o, t) {
    var h = o.hue, i, ph = t * 1.7 + o.ph, pts = []; c.lineCap = 'round'; c.lineJoin = 'round';
    for (i = 0; i <= 14; i++) pts.push([38 - i * 5.4, -6 + sin(ph - i * 0.55) * 2.6 * (0.4 + i * 0.07)]);
    function path() { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]); }
    c.strokeStyle = hsl(190, 30, 90, 0.16); c.lineWidth = 14; path(); c.stroke();
    c.strokeStyle = hsl(h, 25, 52, 1); c.lineWidth = 6.5; path(); c.stroke();
    c.strokeStyle = hsl(h, 28, 68, 0.95); c.lineWidth = 3.6; c.beginPath(); c.moveTo(pts[0][0], pts[0][1] - 0.5); for (i = 1; i < pts.length - 3; i++) c.lineTo(pts[i][0], pts[i][1] - 0.8); c.stroke();
    c.fillStyle = hsl(60, 10, 90, 0.7); for (i = 2; i < 12; i += 2) c.fillRect(pts[i][0], pts[i][1] + 1.4, 0.9, 0.9);
    c.strokeStyle = hsl(h, 30, 78, 0.9); c.lineWidth = 0.6; for (i = -1; i <= 1; i++) line(c, 39, -6 + i * 1.6, 45, -6 + i * 3 + sin(t * 2 + i) * 0.7);
    if (o.p.knot) { c.strokeStyle = hsl(h, 25, 60, 0.9); c.lineWidth = 2.4; ell(c, -12, -10, 4.5, 5); c.stroke(); }
  }
  function dBrit(c, o, t) {
    var h = o.hue, i, k, ph = t * 1.4 + o.ph; c.lineCap = 'round'; c.translate(0, -5); c.scale(1, 0.55);
    for (i = 0; i < 5; i++) {
      var a = i * 1.2566 + o.p.rot + sin(ph + i) * 0.12, px = 0, py = 0;
      c.strokeStyle = hsl(h, 55, 58, 0.95); c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0);
      for (k = 1; k <= 8; k++) { px = cos(a + sin(ph * 0.7 + i + k * 0.5) * 0.18 * k / 4) * k * 4.4; py = sin(a + sin(ph * 0.7 + i + k * 0.5) * 0.18 * k / 4) * k * 4.4; c.lineTo(px, py); }
      c.stroke();
      c.lineWidth = 0.5; c.strokeStyle = hsl(h, 50, 80, 0.7);
      for (k = 2; k <= 8; k++) { var bx = cos(a) * k * 4.4, by = sin(a) * k * 4.4; line(c, bx, by, bx - sin(a) * 2, by + cos(a) * 2); line(c, bx, by, bx + sin(a) * 2, by - cos(a) * 2); }
    }
    c.fillStyle = hsl(h, 55, 52, 1); ell(c, 0, 0, 5, 5); c.fill();
  }
  function dOsedax(c, o, t) {
    var i, n = o.p.n, ph = t * 1.2 + o.ph; c.lineCap = 'round';
    c.strokeStyle = hsl(80, 20, 85, 0.95); c.lineWidth = 3; line(c, 0, 1, 0, -9);
    for (i = 0; i < n; i++) {
      var a = (i - (n - 1) / 2) * 0.55 + sin(ph + i) * 0.1, L = 15, x1 = sin(a) * L, y1 = -9 - cos(a) * L, k;
      c.strokeStyle = hsl(352, 80, 46, 0.95); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(sin(a) * L * 0.4 + sin(ph * 1.3 + i) * 1.2, -9 - L * 0.6, x1, y1); c.stroke();
      c.lineWidth = 0.7; c.strokeStyle = hsl(352, 90, 58, 0.9);
      for (k = 1; k < 6; k++) { var f = k / 6, bx = sin(a) * L * f, by = -9 - cos(a) * L * f; line(c, bx, by, bx - 2.2 + sin(ph + k) * 0.5, by - 1.2); line(c, bx, by, bx + 2.2 + sin(ph + k) * 0.5, by - 1.2); }
    }
  }
  function dSnail(c, o, t) {
    var h = o.hue, i, tu = o.p.turns; c.lineCap = 'round';
    c.fillStyle = hsl(15, 25, 72, 0.95); ell(c, 0, -1.4, 7, 2); c.fill();
    c.strokeStyle = hsl(15, 25, 75, 0.9); c.lineWidth = 0.6; line(c, 6, -2, 9 + sin(t * 0.8 + o.ph) * 0.8, -5); line(c, 5, -2, 7, -5);
    c.fillStyle = hsl(h, 30, 76, 0.97); c.strokeStyle = hsl(h, 35, 46, 0.9); c.lineWidth = 0.8;
    c.beginPath(); c.arc(-1, -7.5, 6, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); for (i = 0; i < 40; i++) { var a = i * 0.28 * tu / 2, r = 0.2 + i * 0.13; c.lineTo(-1 + cos(a) * r, -7.5 + sin(a) * r); } c.stroke();
  }
  function dBac(c, o, t) {
    var p = o.p, h = o.hue, i; c.lineCap = 'round';
    c.fillStyle = hsl(h, 60, 78, 0.5); c.beginPath(); c.moveTo(-p.w, 0);
    for (i = 0; i <= 12; i++) c.lineTo(-p.w + p.w * 2 * i / 12, -3 - sin(i * 0.9 + p.sd) * 2 - 2.5 * sin(PI * i / 12)); c.lineTo(p.w, 0); c.closePath(); c.fill();
    c.strokeStyle = hsl(h, 55, 88, 0.75); c.lineWidth = 0.6; c.beginPath();
    for (i = 0; i < p.nf; i++) { var x = -p.w + (i + 0.5) / p.nf * p.w * 2, ln = 2 + 3.5 * abs(sin(i * 12.9 + p.sd)); c.moveTo(x, -3); c.quadraticCurveTo(x + sin(t * 0.8 + i) * 1.4, -3 - ln * 0.6, x + sin(t * 0.8 + i + 1) * 2, -3 - ln); }
    c.stroke();
  }
  function dClam(c, o, t) {
    var h = o.hue, op = 0.3 + 0.25 * sin(t * 0.5 + o.ph);
    c.strokeStyle = hsl(350, 70, 48, 0.95); c.lineWidth = 2.2; c.lineCap = 'round'; line(c, 1, -2, 3 + sin(t + o.ph) * 1.2, 3 + 3 * op);
    c.fillStyle = hsl(h, 20, 90, 0.97); c.strokeStyle = hsl(h, 25, 60, 0.8); c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(-9, 0); c.bezierCurveTo(-9, -12, 8, -14, 10, -2); c.quadraticCurveTo(0, 2, -9, 0); c.fill(); c.stroke();
    c.lineWidth = 0.4; for (var i = 1; i < 5; i++) { c.beginPath(); c.ellipse(-1, -2, i * 2, i * 2.2, 0, PI * 1.05, PI * 1.95); c.stroke(); }
    c.strokeStyle = hsl(350, 55, 45, 0.7); c.lineWidth = 0.6; line(c, -8, -1, 9, -1);
  }

  /* ---------- the type table ---------- */
  var BENT = 'ground';
  function V(a, b, R) { return lerp(a, b, R()); }
  var TYPES = [
    { id: 'copepod', name: 'Copepod', z: [0, 2500], n: 9, sz: [0.55, 0.9], kind: 'jet', box: [58, 40], lay: [0, 2], flee: 160, dr: dCop,
      mk: function (o, R) { o.hue = V(20, 50, R); o.p = { f: V(10, 16, R), nl: 3 + floor(R() * 2), egg: R() < 0.4 }; o.jv = 60; o.jd = 3.5; } },
    { id: 'krill', name: 'Krill', z: [60, 1400], school: [8, 14], n: 1.6, sz: [0.8, 1.1], kind: 'school', box: [52, 14], lay: [1, 2], flee: 220, spd: [30, 52], dr: dKrill, lum: 0.5,
      mk: function (o, R) { o.hue = V(5, 25, R); o.p = {}; } },
    { id: 'salp', name: 'Salp', z: [10, 1600], n: 2.4, sz: [0.9, 1.5], kind: 'drift', box: [100, 26], lay: [0, 2], flee: 40, dr: dSalp,
      mk: function (o, R) { o.hue = V(170, 210, R); o.p = { n: 3 + floor(R() * 6), sp0: V(12, 16, R), core: V(10, 40, R) }; o.vx = V(-5, 5, R); o.vy = V(2, 5, R); } },
    { id: 'moon', name: 'Moon jelly', z: [10, 500], n: 2.6, sz: [0.9, 1.7], kind: 'jelly', box: [72, 50], lay: [0, 2], flee: 70, dr: dMoon,
      mk: function (o, R) { o.hue = V(190, 230, R); o.p = { f: V(2.6, 3.6, R), kick: 90, sink: 14 }; } },
    { id: 'sardine', name: 'Sardine', z: [8, 190], school: [14, 24], n: 2.4, sz: [0.9, 1.2], kind: 'school', box: [32, 12], lay: [1, 2], flee: 330, spd: [70, 110], dr: dSard,
      mk: function (o, R) { o.hue = V(190, 215, R); o.p = { ls: V(0.9, 1.15, R) }; } },
    { id: 'comb', name: 'Comb jelly', z: [20, 3200], n: 2.4, sz: [0.9, 1.5], kind: 'jelly', box: [40, 48], lay: [0, 2], flee: 60, dr: dComb, lum: 0.4,
      mk: function (o, R) { o.hue = V(180, 300, R); o.p = { f: 1.2, kick: 22, sink: 6, rot: R() * 6 }; } },
    { id: 'larv', name: 'Larvacean', z: [20, 1500], n: 3, sz: [0.8, 1.3], kind: 'drift', box: [64, 90], lay: [0, 2], flee: 25, dr: dLarv, lum: 0.3,
      mk: function (o, R) { o.hue = V(180, 220, R); o.p = {}; o.vx = V(-3, 3, R); o.vy = V(4, 8, R); } },
    { id: 'siph', name: 'Siphonophore', z: [60, 2200], n: 1.5, sz: [0.8, 1.3], kind: 'drift', box: [50, 200], lay: [1, 2], flee: 30, dr: dSip, lum: 0.5,
      mk: function (o, R) { o.hue = V(300, 350, R); o.p = { hh: V(70, 130, R), amp: V(5, 9, R), fq: V(0.09, 0.14, R), sp: V(0.8, 1.4, R), ph: R() * TAU, nN: 3 + floor(R() * 4), gap: V(5.5, 7.5, R), tl: V(30, 60, R), bend: V(-14, 14, R) }; o.vx = V(-4, 4, R); o.vy = V(-2, 3, R); } },
    { id: 'hatchet', name: 'Hatchetfish', z: [220, 1500], n: 3, sz: [0.9, 1.3], kind: 'swim', box: [32, 34], lay: [1, 2], flee: 200, spd: [10, 20], dr: dHatch, lum: 0.5,
      mk: function (o, R) { o.hue = V(200, 220, R); o.p = { ls: V(0.9, 1.1, R), hs: V(0.9, 1.1, R) }; } },
    { id: 'lantern', name: 'Lanternfish', z: [260, 2000], school: [8, 14], n: 2.2, sz: [0.9, 1.2], kind: 'school', box: [30, 10], lay: [1, 2], flee: 260, spd: [30, 55], dr: dLantern, lum: 0.6,
      mk: function (o, R) { o.hue = V(205, 230, R); o.p = {}; } },
    { id: 'pyro', name: 'Pyrosome', z: [150, 1700], n: 2.2, sz: [0.9, 1.5], kind: 'drift', box: [150, 40], lay: [1, 2], flee: 30, dr: dPyro, lum: 0.6,
      mk: function (o, R) { o.hue = V(330, 360, R); o.p = { len: V(80, 140, R), bend: V(-8, 8, R), rot: V(-1.3, 1.3, R) }; o.vx = V(-4, 4, R); o.vy = V(-2, 2, R); } },
    { id: 'squid', name: 'Squid', z: [200, 2800], n: 1.8, sz: [0.8, 1.4], kind: 'jet', box: [90, 26], lay: [1, 2], flee: 280, dr: dSquid, lum: 0.5,
      mk: function (o, R) { o.hue = V(0, 18, R); o.p = {}; o.jv = 150; o.jd = 1.1; } },
    { id: 'atolla', name: 'Crown jelly', z: [400, 3600], n: 2, sz: [0.9, 1.5], kind: 'jelly', box: [60, 100], lay: [1, 2], flee: 60, dr: dAtolla, lum: 0.5,
      mk: function (o, R) { o.hue = V(345, 360, R); o.p = { f: V(2.2, 3, R), kick: 60, sink: 10, lt: V(0.6, 1.2, R) }; } },
    { id: 'barreleye', name: 'Barreleye', z: [400, 1500], n: 2, sz: [1, 1.5], kind: 'swim', box: [48, 24], lay: [1, 2], flee: 90, spd: [3, 8], dr: dBarrel, lum: 0.2,
      mk: function (o, R) { o.hue = V(25, 40, R); o.p = {}; o.tilt = -0.35; } },
    { id: 'vamp', name: 'Vampire squid', z: [600, 1900], n: 1.6, sz: [1, 1.4], kind: 'swim', box: [58, 64], lay: [1, 2], flee: 70, spd: [3, 7], dr: dVamp, lum: 0.4,
      mk: function (o, R) { o.hue = V(345, 360, R); o.p = {}; o.upright = 1; } },
    { id: 'gulper', name: 'Gulper eel', z: [1400, 3600], n: 1.4, sz: [1, 1.5], kind: 'swim', box: [180, 50], lay: [1, 2], flee: 120, spd: [8, 16], dr: dGulper, lum: 0.5,
      mk: function (o, R) { o.hue = V(260, 290, R); o.p = {}; } },
    { id: 'viper', name: 'Dragonfish', z: [500, 3000], n: 2, sz: [1, 1.5], kind: 'swim', box: [66, 24], lay: [1, 2], flee: 230, spd: [14, 28], dr: dViper, lum: 0.6,
      mk: function (o, R) { o.hue = V(200, 230, R); o.p = { ls: V(0.9, 1.2, R) }; } },
    { id: 'angler', name: 'Anglerfish', z: [1000, 4300], n: 1.7, sz: [1, 1.5], kind: 'swim', box: [70, 56], lay: [1, 2], flee: 80, spd: [4, 10], dr: dAngler, lum: 0.9,
      mk: function (o, R) { o.hue = V(10, 40, R); o.p = { lh: R() < 0.5 ? 175 : 55 }; } },
    { id: 'fang', name: 'Fangtooth', z: [900, 4000], n: 1.5, sz: [1, 1.5], kind: 'swim', box: [40, 34], lay: [1, 2], flee: 180, spd: [8, 18], dr: dFang,
      mk: function (o, R) { o.hue = V(20, 40, R); o.p = { ls: V(0.9, 1.1, R) }; } },
    { id: 'enyp', name: 'Swimming sea cucumber', z: [4250, 4520], n: 3, sz: [1, 1.5], kind: 'swim', box: [66, 40], lay: [2, 2], flee: 70, spd: [4, 9], dr: dEnyp, lum: 0.3, gy: [30, 120],
      mk: function (o, R) { o.hue = V(5, 25, R); o.p = {}; } },
    { id: 'dumbo', name: 'Dumbo octopus', z: [4150, 4520], n: 2.5, sz: [1, 1.5], kind: 'swim', box: [56, 52], lay: [2, 2], flee: 90, spd: [5, 10], dr: dDumbo, gy: [30, 140],
      mk: function (o, R) { o.hue = V(340, 360, R); o.p = {}; o.upright = 1; } },
    { id: 'grenadier', name: 'Grenadier', z: [3400, 4500], n: 2.5, sz: [1, 1.4], kind: 'swim', box: [100, 22], lay: [1, 2], flee: 180, spd: [10, 22], dr: dGren, gy: [40, 200],
      mk: function (o, R) { o.hue = V(20, 45, R); o.p = {}; o.tilt = 0.28; } },
    { id: 'tripod', name: 'Tripod fish', ground: 1, edge: 1, n: 3, sz: [0.9, 1.3], kind: 'still', box: [80, 70], lay: [2, 2], dr: dTripod,
      mk: function (o, R) { o.hue = V(20, 50, R); o.p = {}; } },
    { id: 'basket', name: "Venus's flower basket", ground: 1, edge: 1, n: 3, sz: [0.8, 1.4], kind: 'still', box: [40, 80], lay: [2, 2], dr: dBasket, lum: 0.2,
      mk: function (o, R) { o.hue = V(170, 200, R); o.p = { hs: V(0.7, 1.1, R), shrimp: R() < 0.5 }; } },
    { id: 'seapen', name: 'Sea pen', ground: 1, edge: 1, n: 4, sz: [0.8, 1.3], kind: 'still', box: [44, 64], lay: [2, 2], dr: dSeaPen, lum: 0.5,
      mk: function (o, R) { o.hue = V(10, 40, R); o.p = { hs: V(0.8, 1.2, R) }; } },
    { id: 'seapig', name: 'Sea pig', ground: 1, edge: 1, n: 3, sz: [0.9, 1.3], kind: 'crawl', box: [48, 30], lay: [2, 2], spd: [1.5, 3.5], dr: dSeaPig,
      mk: function (o, R) { o.hue = V(340, 20, R); if (o.hue < 0) o.hue += 360; o.p = {}; } },
    { id: 'isopod', name: 'Giant isopod', ground: 1, edge: 1, n: 2, sz: [0.9, 1.3], kind: 'crawl', box: [78, 30], lay: [2, 2], spd: [2, 6], dr: dIsopod, lum: 0.1,
      mk: function (o, R) { o.hue = V(20, 40, R); o.p = {}; } },
    { id: 'hagfish', name: 'Hagfish', ground: 1, edge: 1, n: 2, sz: [0.9, 1.4], kind: 'crawl', box: [96, 22], lay: [2, 2], spd: [3, 9], dr: dHag,
      mk: function (o, R) { o.hue = V(335, 360, R); o.p = { knot: R() < 0.3 }; } },
    { id: 'brittle', name: 'Brittle star', ground: 1, edge: 1, n: 4, sz: [0.8, 1.3], kind: 'crawl', box: [70, 24], lay: [2, 2], spd: [0.5, 1.5], dr: dBrit,
      mk: function (o, R) { o.hue = V(5, 40, R); o.p = { rot: R() * 6 }; } },
    { id: 'osedax', name: 'Bone worm', wf: 1, ground: 1, box: [34, 36], sz: [0.8, 1.3], kind: 'still', lay: [2, 2], dr: dOsedax,
      mk: function (o, R) { o.hue = 350; o.p = { n: 3 + floor(R() * 3) }; } },
    { id: 'snail', name: 'Zombie snail', wf: 1, ground: 1, box: [20, 20], sz: [0.9, 1.3], kind: 'still', lay: [2, 2], dr: dSnail,
      mk: function (o, R) { o.hue = V(30, 50, R); o.p = { turns: 2 + R() * 2 }; } },
    { id: 'bacmat', name: 'Bacterial mat', wf: 1, ground: 1, box: [80, 18], sz: [0.9, 1.4], kind: 'still', lay: [2, 2], dr: dBac,
      mk: function (o, R) { o.hue = [50, 28, 70][floor(R() * 3)]; o.p = { w: V(14, 30, R), nf: 14 + floor(R() * 14), sd: R() * 20 }; } },
    { id: 'clam', name: 'Whale-fall clam', wf: 1, ground: 1, box: [24, 20], sz: [0.9, 1.4], kind: 'still', lay: [2, 2], dr: dClam,
      mk: function (o, R) { o.hue = V(40, 60, R); o.p = {}; } }
  ];
  var TYPEBY = {};
  TYPES.forEach(function (ty, i) { ty.i = i; TYPEBY[ty.id] = ty; });

  /* ---------- state ---------- */
  var cv = document.getElementById('sea'), c = cv.getContext('2d');
  var vw = 800, vh = 600, dpr = 1, S = 1, WW = 800, cam = 0, camT = 0, camVel = 0, camMax = 5000, auto = null;
  var LX = -999, LY = -999, lampOn = false, lampP = 0, touchy = false, RL = 190, RF = 130;
  var qual = 1, T = 0, tNow = 0, yrs = 0, rateIdx = 2, RATES = [0, 0.5, 2, 8, 30, 100], YMAX = 100;
  var ORGS = [], LAYS = [[], [], []], GROUND = [], SCH = [], WFO = [], HITS = [], DRAWN = {}, DRAWN_LAST = {}, FX = [], RINGS = [], SNOW = [];
  var WFG = null, tray = {}, hover = null;
  var LAY = [{ k: 0.72, s: 0.62, a: 0.5 }, { k: 0.88, s: 0.82, a: 0.8 }, { k: 1, s: 1, a: 1 }];
  var rr = Math.random;

  function loadTray() { try { var a = JSON.parse(localStorage.getItem(STORE) || '[]'); if (a && a.forEach) a.forEach(function (id) { if (TYPEBY[id]) tray[id] = 1; }); } catch (e) {} }
  function saveTray() { try { localStorage.setItem(STORE, JSON.stringify(Object.keys(tray))); } catch (e) {} }
  loadTray();

  /* ---------- floor and whale layout ---------- */
  var SPAN = 0.64, CX = 400, BS = 0.6;
  function sstep(a, b, x) { var u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }
  function floorAt(x) {
    var ef = clamp(abs(x - CX) / (WW * SPAN / 2) - 0.7, 0.1, 1);
    return FLOORY + ef * (9 * sin(x * 0.011) + 6 * sin(x * 0.029 + 1.3)) + 4;
  }
  var RIBS = [], VERT = [], ANCB = [];
  function ribPt(i, u) {
    var r = RIBS[i], g = 1 - u;
    return [g * g * g * r[0] + 3 * g * g * u * r[2] + 3 * g * u * u * r[4] + u * u * u * r[6], g * g * g * r[1] + 3 * g * g * u * r[3] + 3 * g * u * u * r[5] + u * u * u * r[7]];
  }
  (function () {
    var i;
    for (i = 0; i < 14; i++) {
      var vx = -250 + i * 30, h = 40 + 78 * pow(sin(PI * (i + 1) / 15), 0.7);
      RIBS.push([vx, -24, vx + 8, -24 - h * 1.15, vx + 40, -24 - h * 1.3, vx + 60, -5]);
    }
    for (i = 0; i < 34; i++) VERT.push([-280 + i * 22, -24 - sin(i * 0.2) * 1.5, 9 * (1 - i / 70), 17 * (1 - i / 55)]);
    var q = rngMake(77);
    for (i = 0; i < 14; i++) for (var k = 0; k < 4; k++) ANCB.push(ribPt(i, 0.15 + q() * 0.7));
    for (i = 0; i < 34; i++) ANCB.push([VERT[i][0], VERT[i][1] - 6]);
    for (i = 0; i < 10; i++) ANCB.push([-480 + i * 18, -8 - q() * 8]);
  })();

  /* ---------- world ---------- */
  function lifeOf(w, y) { return y < w[0] ? 0 : y < w[1] ? (y - w[0]) / (w[1] - w[0]) : y < w[2] ? 1 : y < w[3] ? 1 - (y - w[2]) / (w[3] - w[2]) : 0; }
  function mkOrg(ty, R, x, y, lay) {
    var o = { ty: ty, id: ty.id, x: x, y: y, vx: 0, vy: 0, ang: 0, dir: R() < 0.5 ? -1 : 1, sz: lerp(ty.sz[0], ty.sz[1], R()), hue: 0, ph: R() * TAU, lay: lay,
      r: R(), fl: 0, sp: 0, jt: R() * 3, ha: R() * TAU, a: R() * TAU, p: null, gr: null, k: ty.kind, y0: y - 60, y1: y + 60, boost: 0, pause: 0, life: null, sch: null, tilt: ty.tilt || 0 };
    ty.mk(o, R);
    if (ty.kind === 'swim' || ty.kind === 'school') o.vx = o.dir * (ty.spd ? lerp(ty.spd[0], ty.spd[1], R()) : 10);
    o.y0 = max(30, ty.z ? m2y(ty.z[0]) : y - 60); o.y1 = ty.z ? m2y(ty.z[1]) : y + 60;
    if (ty.gy) { o.y0 = FLOORY - ty.gy[1]; o.y1 = FLOORY - ty.gy[0]; }
    return o;
  }
  function build() {
    var R = rngMake(SEED), i, j, ty;
    ORGS = []; LAYS = [[], [], []]; GROUND = []; SCH = []; WFO = [];
    SPAN = vw < 600 ? 0.94 : 0.64; CX = WW / 2; BS = WW * SPAN / 1000;
    var edge = max(0.05, (1 - SPAN) / 2);
    TYPES.forEach(function (ty) {
      if (ty.wf) return;
      var y0 = ty.z ? m2y(ty.z[0]) : FLOORY, y1 = ty.z ? m2y(ty.z[1]) : FLOORY;
      var cnt = ty.ground ? ty.n : Math.round(ty.n * (y1 - y0) / 1000), g, n, o;
      for (g = 0; g < cnt; g++) {
        var lay = ty.lay[0] + floor(R() * (ty.lay[1] - ty.lay[0] + 1));
        if (ty.school) {
          var sc = { m: [], y0: y0, y1: y1, tx: 0, ty: 0, tt: 0, lay: lay }, cx = R() * WW, cy = lerp(y0, y1, R()), m = ty.school[0] + floor(R() * (ty.school[1] - ty.school[0] + 1));
          for (n = 0; n < m; n++) { o = mkOrg(ty, R, cx + (R() - 0.5) * 60, cy + (R() - 0.5) * 40, lay); o.sch = sc; o.vy = (R() - 0.5) * 10; o.r = (g * 0.37 + n * 0.031) % 1; sc.m.push(o); ORGS.push(o); LAYS[lay].push(o); }
          sc.tx = cx; sc.ty = cy; SCH.push(sc);
        } else if (ty.ground) {
          var left = R() < 0.5, ex = R() * edge * WW, x = left ? ex : WW - ex;
          o = mkOrg(ty, R, x, floorAt(x), 2); o.bx0 = max(0, x - 120); o.bx1 = min(WW, x + 120); ORGS.push(o); GROUND.push(o);
          o.vx = o.dir * (ty.spd ? lerp(ty.spd[0], ty.spd[1], R()) : 0);
        } else {
          o = mkOrg(ty, R, R() * WW, ty.gy ? FLOORY - lerp(ty.gy[0], ty.gy[1], R()) : lerp(y0, y1, R()), lay); ORGS.push(o); LAYS[lay].push(o);
        }
      }
    });
    /* whale fall fauna, each with a life window in years */
    var R2 = rngMake(SEED + 99), spanL = CX - WW * SPAN / 2, spanR = CX + WW * SPAN / 2;
    function wf(id, n, life, where) {
      ty = TYPEBY[id];
      for (j = 0; j < n; j++) {
        var o, a, x, y;
        if (where === 'bone') { a = ANCB[floor(R2() * ANCB.length)]; x = CX + a[0] * BS; y = FLOORY + 4 + a[1] * BS; }
        else if (where === 'swim') { x = lerp(spanL, spanR, R2()); y = FLOORY - lerp(40, 160, R2()); }
        else { x = lerp(spanL, spanR, R2()); y = floorAt(x); }
        o = mkOrg(ty, R2, x, y, 2); o.life = life; o.wfx = where;
        if (where === 'floor' && ty.kind === 'crawl') { o.bx0 = spanL; o.bx1 = spanR; o.vx = o.dir * lerp(ty.spd[0], ty.spd[1], R2()); }
        if (where === 'swim') { o.y0 = FLOORY - 190; o.y1 = FLOORY - 40; }
        ORGS.push(o); WFO.push(o);
      }
    }
    wf('hagfish', 7, [0, 0.4, 1.8, 5], 'floor'); wf('isopod', 10, [0, 0.4, 2.4, 9], 'floor'); wf('grenadier', 3, [0, 0.3, 1.6, 4], 'swim');
    wf('osedax', 44, [1.2, 3, 20, 55], 'bone'); wf('snail', 16, [2.2, 4, 14, 40], 'bone'); wf('snail', 6, [2.6, 5, 14, 40], 'floor');
    wf('bacmat', 16, [4, 12, 45, 95], 'floor'); wf('bacmat', 10, [5, 14, 45, 95], 'bone'); wf('clam', 12, [7, 16, 90, 140], 'floor');
    wf('brittle', 6, [18, 40, 400, 500], 'floor'); wf('seapen', 3, [25, 55, 400, 500], 'floor'); wf('basket', 2, [35, 65, 400, 500], 'floor');
    wf('seapig', 3, [20, 45, 400, 500], 'floor'); wf('tripod', 1, [40, 70, 400, 500], 'floor');
    WFO.forEach(function (o) { GROUND.push(o); });
    /* marine snow */
    LH = AQ_layout();
    SNOW = [];
    for (i = 0; i < 3; i++) { var arr = []; for (j = 0; j < 90; j++) arr.push([R() * 1, R() * 1, 0.6 + R() * 1.4, 6 + R() * 14, R() * TAU, R()]); SNOW.push(arr); }
  }
  AQ_layout = function () {
    var h = 0; ORGS.forEach(function (o, i) { h = (h * 31 + Math.round(o.x * 10) + Math.round(o.y * 7) + o.ty.i * 13 + i) | 0; });
    return h;
  };
  var AQ_layout, LH = 0;

  /* ---------- update ---------- */
  function flee(o, dx, dy, d, dt) {
    var ty = o.ty; if (!ty.flee || !lampOn) return;
    var near = d < RF; if (!near) return;
    var k = (1 - d / RF), ux = dx / (d + 0.01), uy = dy / (d + 0.01);
    if (ty.lum) o.fl = max(o.fl, 0.9 * k + 0.3);
    if (o.k === 'swim' || o.k === 'school') { o.a = atan2(uy, ux); o.boost = 1; o.vx += ux * ty.flee * dt * 2.5 * k; o.vy += uy * ty.flee * dt * 1.5 * k; }
    else if (o.k === 'jet') { if (o.jt > 0.6) { o.ha = atan2(uy, ux); o.sp = o.jv * 1.5; o.jt = 1.6; } }
    else if (o.k === 'jelly' || o.k === 'drift') { o.vx += ux * ty.flee * dt * k; o.vy += uy * ty.flee * dt * k; }
    else if (o.k === 'crawl') { o.dir = ux >= 0 ? 1 : -1; o.vx = o.dir * max(abs(o.vx), 4); }
  }
  function upd(o, dt, t, dx, dy, d) {
    var ty = o.ty, k = o.k, tvx, spd, hh;
    if (o.fl > 0) o.fl = max(0, o.fl - dt * 0.9);
    flee(o, dx, dy, d, dt);
    switch (k) {
      case 'jelly': {
        var f = sin(t * o.p.f + o.ph), th = f > 0 ? f * f : 0;
        o.vy += (-th * o.p.kick + o.p.sink) * dt; o.vy *= 1 - min(1, 1.6 * dt); o.vx *= 1 - min(1, 0.8 * dt); o.vx += sin(t * 0.13 + o.ph * 3) * 3 * dt;
        if (o.y < o.y0) o.vy += 40 * dt; if (o.y > o.y1) o.vy -= 40 * dt;
        o.x += o.vx * dt; o.y += o.vy * dt; o.ang = clamp(o.vx * 0.012, -0.3, 0.3); break;
      }
      case 'drift':
        o.vx *= 1 - min(1, 0.4 * dt); o.vy *= 1 - min(1, 0.4 * dt);
        o.x += (o.vx + sin(t * 0.2 + o.ph) * 5) * dt; o.y += (o.vy + sin(t * 0.33 + o.ph * 2) * 2.5) * dt;
        if (o.y < o.y0) o.vy += 6 * dt; if (o.y > o.y1) o.vy -= 6 * dt; break;
      case 'swim': {
        o.a += (sin(t * 0.37 + o.ph * 3) + sin(t * 0.91 + o.ph)) * 0.5 * dt; o.boost *= 1 - min(1, 1.3 * dt);
        spd = lerp(ty.spd[0], ty.spd[1], 0.5 + 0.5 * sin(t * 0.6 + o.ph)) * (1 + 3 * o.boost);
        var ca = cos(o.a); tvx = (ca >= 0 ? 1 : -1) * max(0.45, abs(ca)) * spd;
        var tvy = sin(o.a) * spd * 0.3;
        if (o.y < o.y0 + 20) tvy = abs(tvy) + 3; if (o.y > o.y1 - 20) tvy = -abs(tvy) - 3;
        o.vx += (tvx - o.vx) * min(1, dt * 1.5); o.vy += (tvy - o.vy) * min(1, dt * 1.5);
        if (o.wfx === 'swim') { var wl = WW * (0.5 - SPAN / 2); if (o.x < wl) o.vx = abs(o.vx); if (o.x > WW - wl) o.vx = -abs(o.vx); }
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.x < -60) o.x += WW + 120; if (o.x > WW + 60) o.x -= WW + 120;
        if (abs(o.vx) > 1.5) o.dir = o.vx > 0 ? 1 : -1;
        var ta = atan2(o.vy, max(abs(o.vx), 1)); o.ang += (clamp(ta, -(ty.clip || 0.7), ty.clip || 0.7) - o.ang) * min(1, dt * 4); break;
      }
      case 'jet': {
        o.jt -= dt;
        if (o.jt <= 0) {
          o.jt = lerp(1.2, 3.8, rr()); o.ha += (rr() - 0.5) * 1.8; o.sp = o.jv * (0.7 + 0.5 * rr());
          if (o.y < o.y0 + 30 && sin(o.ha) < 0) o.ha = -o.ha; if (o.y > o.y1 - 30 && sin(o.ha) > 0) o.ha = -o.ha;
          if (ty.lum) o.fl = max(o.fl, 0.5);
        }
        o.sp *= exp(-dt * o.jd);
        o.vx = cos(o.ha) * o.sp; o.vy = sin(o.ha) * o.sp * (ty.id === 'copepod' ? 0.6 : 1) + (ty.id === 'copepod' ? 5 : 0);
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.x < -60) o.x += WW + 120; if (o.x > WW + 60) o.x -= WW + 120;
        if (abs(o.vx) > 1.5) o.dir = o.vx > 0 ? 1 : -1;
        var tj = atan2(o.vy, max(abs(o.vx), 1)); o.ang += (clamp(tj, -1.4, 1.4) - o.ang) * min(1, dt * 6); break;
      }
      case 'crawl':
        if (o.pause > 0) { o.pause -= dt; } else {
          o.x += o.vx * dt; if (o.x < o.bx0) { o.x = o.bx0; o.vx = abs(o.vx); } if (o.x > o.bx1) { o.x = o.bx1; o.vx = -abs(o.vx); }
          if (rr() < dt * 0.15) o.pause = 1 + rr() * 4;
        }
        o.dir = o.vx >= 0 ? 1 : -1; o.y = floorAt(o.x); break;
    }
  }
  function boid(sc, dt, t) {
    var m = sc.m, n = m.length, cx = 0, cy = 0, vx = 0, vy = 0, i, j, o, ty = m[0].ty;
    for (i = 0; i < n; i++) { cx += m[i].x; cy += m[i].y; vx += m[i].vx; vy += m[i].vy; }
    cx /= n; cy /= n; vx /= n; vy /= n;
    sc.tt -= dt;
    if (sc.tt <= 0) { sc.tx = clamp(cx + (rr() - 0.5) * 600, 60, WW - 60); sc.ty = clamp(cy + (rr() - 0.5) * 300, sc.y0 + 10, sc.y1 - 10); sc.tt = 4 + rr() * 6; }
    var gx = sc.tx - cx, gy = sc.ty - cy, gd = sqrt(gx * gx + gy * gy) + 1, lo = ty.spd[0], hi = ty.spd[1];
    for (i = 0; i < n; i++) {
      o = m[i];
      var ax = (cx - o.x) * 0.9 + (vx - o.vx) * 1.4 + gx / gd * 26, ay = (cy - o.y) * 0.9 + (vy - o.vy) * 1.4 + gy / gd * 14;
      for (j = 0; j < n; j++) { if (j === i) continue; var dx = o.x - m[j].x, dy = o.y - m[j].y, dd = dx * dx + dy * dy; if (dd < 220 && dd > 0.01) { dd = sqrt(dd); ax += dx / dd * 70 * (1 - dd / 15); ay += dy / dd * 70 * (1 - dd / 15); } }
      if (lampOn) {
        var sx = o.x * S, sy = vh / 2 + (o.y - cam) * S * LAY[sc.lay].k, ldx = sx - LX, ldy = sy - LY, ld = sqrt(ldx * ldx + ldy * ldy);
        if (ld < RF * 1.4) { var kk = 1 - ld / (RF * 1.4); ax += ldx / (ld + 1) * ty.flee * 4 * kk; ay += ldy / (ld + 1) * ty.flee * 3 * kk; if (ty.lum) o.fl = max(o.fl, kk); }
      }
      if (o.fl > 0) o.fl = max(0, o.fl - dt * 0.9);
      o.vx += ax * dt; o.vy += ay * dt;
      var sp = sqrt(o.vx * o.vx + o.vy * o.vy) + 0.01, tgt = clamp(sp, lo, hi * (1 + 0.5 * (o.fl > 0.3)));
      o.vx *= tgt / sp; o.vy *= tgt / sp; o.vy *= 0.97;
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < 30) o.vx += 80 * dt; if (o.x > WW - 30) o.vx -= 80 * dt;
      if (o.y < sc.y0) o.vy += 80 * dt; if (o.y > sc.y1) o.vy -= 80 * dt;
      if (abs(o.vx) > 1.5) o.dir = o.vx > 0 ? 1 : -1;
      o.ang += (clamp(atan2(o.vy, max(abs(o.vx), 1)), -0.8, 0.8) - o.ang) * min(1, dt * 5);
    }
  }

  /* ---------- drawing the animals ---------- */
  function drawOrg(o, Lr, dt, t) {
    var ty = o.ty, sx = o.x * S, sy = vh / 2 + (o.y - cam) * S * Lr.k, lf = null;
    if (sy < -240 || sy > vh + 240 || sx < -240 || sx > vw + 240 || o.r > qual) { o.on = 0; return; }
    if (o.life) { lf = lifeOf(o.life, yrs); if (lf <= 0.01) { o.on = 0; return; } }
    o.on = 1;
    var dx = sx - LX, dy = sy - LY, d = sqrt(dx * dx + dy * dy);
    if (!o.sch) upd(o, dt, t, dx, dy, d);
    sx = o.x * S; sy = vh / 2 + (o.y - cam) * S * Lr.k;
    var amb = AMB(o.y), lp = 0;
    if (lampOn) { lp = max(0, 1 - d / RL); lp = lp * lp * (3 - 2 * lp); }
    var vis = max(amb, lp) * Lr.a * (lf === null ? 1 : min(1, lf * 3));
    var sc = S * Lr.s * o.sz * (lf === null ? 1 : 0.35 + 0.65 * lf);
    var gm = (0.2 + 0.8 * (1 - (amb - 0.2) / 0.8)) * Lr.a * (RM ? 0.6 : 1);
    GM = gm * (1 + (ty.lum || 0)); if (lp > 0.2) GM *= 1 + lp;
    var dir = (ty.kind === 'drift' || ty.kind === 'jelly' || o.upright) ? 1 : o.dir, rot = 0;
    if (ty.kind === 'swim' || ty.kind === 'school' || ty.kind === 'jet') { rot = o.upright ? clamp(o.vx * 0.01, -0.25, 0.25) : o.ang + o.tilt; }
    else if (ty.kind === 'jelly' || ty.kind === 'drift') rot = o.ang;
    c.globalAlpha = clamp(vis, 0, 1);
    c.setTransform(dpr * sc * dir, 0, 0, dpr * sc, dpr * sx, dpr * sy);
    if (rot) c.rotate(rot);
    ty.dr(c, o, t);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    DRAWN[ty.id] = (DRAWN[ty.id] || 0) + 1;
    if (vis > 0.1 || lp > 0.05) HITS.push({ o: o, x: sx, y: sy - (ty.ground ? max(ty.box[1] * 0.3, 8) * sc : 0), r: max(touchy ? 26 : 18, max(ty.box[0], ty.box[1]) * 0.28 * sc) });
  }

  var BONE = [[45, 22, 70], [42, 40, 58], [32, 18, 36], [28, 10, 30]];
  function mixc(a, b, f) { return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  function boneCol() {
    if (yrs < 2) return BONE[0]; if (yrs < 6) return mixc(BONE[0], BONE[1], (yrs - 2) / 4);
    if (yrs < 50) return mixc(BONE[1], BONE[2], (yrs - 6) / 44); return mixc(BONE[2], BONE[3], min(1, (yrs - 50) / 50));
  }
  function ribDraw(i, keep, far) {
    c.beginPath(); var p = ribPt(i, 0); c.moveTo(p[0] + far * 10, p[1] - far * 5);
    for (var k = 1; k <= 12; k++) { p = ribPt(i, keep * k / 12); c.lineTo(p[0] + far * 10, p[1] - far * 5); }
    c.stroke();
  }
  function drawWhale(t, lampNear) {
    var tx = CX * S, ty = vh / 2 + (FLOORY + 4 - cam) * S, k = S * BS, i, bc = boneCol(), flesh = clamp(1 - yrs / 1.9, 0, 1), vis = 0.62 + 0.38 * lampNear;
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* disturbed sediment under the carcass */
    var halo = sstep(0.5, 5, yrs) * (1 - sstep(50, 100, yrs) * 0.6);
    if (halo > 0) { c.globalAlpha = 0.5 * halo; c.fillStyle = '#04070a'; ell(c, 40, 4, 560, 20); c.fill(); }
    c.globalAlpha = vis;
    var bA = (yrs > 70 ? 0.85 : 1);
    var col = hsl(bc[0], bc[1], bc[2]), colD = hsl(bc[0], bc[1], bc[2] * 0.6), colL = hsl(bc[0], bc[1], min(95, bc[2] * 1.2));
    /* far-side ribs */
    c.strokeStyle = colD; c.lineWidth = 5;
    for (i = 0; i < 14; i++) ribDraw(i, yrs > 55 + i * 3 ? 0.35 : 1, 1);
    /* skull and jaw */
    c.fillStyle = col; c.strokeStyle = colL; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(-500, -10); c.bezierCurveTo(-470, -45, -420, -92, -350, -98); c.bezierCurveTo(-300, -92, -285, -60, -285, -18); c.lineTo(-300, -4); c.lineTo(-480, -3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#05080b'; ell(c, -345, -52, 11, 9); c.fill();
    c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.moveTo(-490, 0); c.quadraticCurveTo(-400, 10, -296, 0); c.stroke();
    c.fillStyle = colL; for (i = 0; i < 16; i++) { c.beginPath(); c.moveTo(-478 + i * 11, -3); c.lineTo(-475 + i * 11, -12); c.lineTo(-472 + i * 11, -3); c.fill(); }
    /* flipper bones */
    c.strokeStyle = col; c.lineWidth = 6;
    for (i = 0; i < 5; i++) { var fa = -1.2 + i * 0.28; c.beginPath(); c.moveTo(-225, -30); c.lineTo(-225 + cos(fa) * 70, -30 + sin(fa) * 38 + 14); c.stroke(); }
    /* spine */
    c.fillStyle = col; c.strokeStyle = colL; c.lineWidth = 1.5;
    for (i = 0; i < VERT.length; i++) {
      var v = VERT[i]; c.beginPath(); c.moveTo(v[0], v[1] - v[3]); c.lineTo(v[0] + 1.5, v[1] - v[3] - 26 * (1 - i / 50)); c.strokeStyle = colD; c.lineWidth = 3; c.stroke();
      ell(c, v[0], v[1], v[2], v[3]); c.fill(); c.strokeStyle = colL; c.lineWidth = 1.5; c.stroke();
    }
    /* near-side ribs */
    c.lineWidth = 6.5; c.strokeStyle = col;
    for (i = 0; i < 14; i++) ribDraw(i, yrs > 55 + i * 3 ? 0.35 : 1, 0);
    c.lineWidth = 1.5; c.strokeStyle = colL; c.globalAlpha = vis * 0.6;
    for (i = 0; i < 14; i++) ribDraw(i, yrs > 55 + i * 3 ? 0.35 : 1, 0);
    c.globalAlpha = vis;
    /* flesh */
    if (flesh > 0.02) {
      c.globalAlpha = (0.8 + 0.2 * lampNear) * (0.3 + 0.7 * flesh);
      var g = c.createLinearGradient(0, -170, 0, 0); g.addColorStop(0, hsl(212, 16, 34)); g.addColorStop(1, hsl(215, 20, 13));
      c.fillStyle = g; c.beginPath(); c.moveTo(-290, 0);
      for (i = 0; i <= 40; i++) { var u = i / 40, x = -290 + u * 720, yy = -150 * pow(sin(PI * u), 0.55) * (0.3 + 0.7 * flesh) - (1 - flesh) * 14 * sin(u * 40) * sin(u * 17 + 2) * sin(PI * u); c.lineTo(x, yy + sin(t * 1.3 + i) * 1.2 * flesh); }
      c.lineTo(430, 0); c.closePath(); c.fill();
      c.strokeStyle = hsl(210, 20, 40, 0.5); c.lineWidth = 2; c.stroke();
      c.strokeStyle = hsl(5, 60, 40, 0.6); c.lineWidth = 3;
      for (i = 0; i < 6; i++) { c.beginPath(); var sx0 = -200 + i * 90; c.moveTo(sx0, -90 * flesh); c.quadraticCurveTo(sx0 + 20 + sin(t * 1.5 + i) * 14, -130 * flesh - 20, sx0 + 40 + sin(t + i) * 20, -100 * flesh - 40 - i * 4); c.stroke(); }
      c.globalAlpha = vis;
    }
    /* mat coating, then reef crust */
    var mA = sstep(5, 14, yrs) * (1 - sstep(45, 80, yrs)) * 0.42;
    if (mA > 0.02) { c.strokeStyle = hsl(52, 55, 86, mA); c.lineWidth = 10; for (i = 0; i < 14; i += 1) ribDraw(i, yrs > 55 + i * 3 ? 0.35 : 1, 0); c.lineWidth = 16; c.beginPath(); c.moveTo(VERT[0][0], -26); c.lineTo(VERT[33][0], -24); c.stroke(); }
    var rA = sstep(40, 90, yrs);
    if (rA > 0.02) {
      for (i = 0; i < ANCB.length; i += 2) { var a = ANCB[i], hu = [350, 30, 190, 280][i % 4]; c.fillStyle = hsl(hu, 45, 55, rA * 0.8); ell(c, a[0], a[1], 4 + (i % 5), 3 + (i % 3)); c.fill(); if (i % 4 === 0) { c.strokeStyle = hsl(hu, 50, 70, rA * 0.8); c.lineWidth = 1; for (var q = -2; q <= 2; q++) line(c, a[0], a[1], a[0] + q * 2.4, a[1] - 8 - sin(t + i + q) * 1.5); } }
    }
    c.globalAlpha = 1; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawFloor(t) {
    var i, step = 24, y0;
    var topY = vh / 2 + (FLOORY - 40 - cam) * S;
    if (topY > vh + 20) return;
    /* a far ridge, then the floor */
    var gr = c.createLinearGradient(0, topY, 0, vh); gr.addColorStop(0, 'hsl(205,18%,17%)'); gr.addColorStop(1, 'hsl(210,22%,6%)');
    c.globalAlpha = 0.7; c.fillStyle = 'hsl(210,22%,9%)'; c.beginPath(); c.moveTo(0, vh);
    for (i = 0; i <= vw; i += step) c.lineTo(i, vh / 2 + (FLOORY - 55 - cam) * S * 0.97 + 8 * sin(i * 0.013 + 1) * S + 5 * sin(i * 0.04) * S);
    c.lineTo(vw, vh); c.fill(); c.globalAlpha = 1;
    c.fillStyle = gr; c.beginPath(); c.moveTo(0, vh);
    for (i = 0; i <= vw + step; i += step) c.lineTo(i, vh / 2 + (floorAt(i / S) - cam) * S);
    c.lineTo(vw, vh); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,185,200,0.22)'; c.lineWidth = 1.2; c.beginPath();
    for (i = 0; i <= vw + step; i += step) { y0 = vh / 2 + (floorAt(i / S) - cam) * S; if (i) c.lineTo(i, y0); else c.moveTo(i, y0); }
    c.stroke();
  }

  /* ---------- scene: water, light, snow, flashes ---------- */
  var SH = (function () {
    var k = document.createElement('canvas'); k.width = 16; k.height = 256; var g = k.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 256);
    r.addColorStop(0, 'rgba(255,255,230,0.9)'); r.addColorStop(1, 'rgba(200,240,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 16, 256); return k;
  })();
  function drawBg(t) {
    var i, g = c.createLinearGradient(0, 0, 0, vh), st = 7;
    for (i = 0; i <= st; i++) { var m = y2m(cam + (i / st - 0.5) * vh / S), b = bgAt(m); g.addColorStop(i / st, 'rgb(' + (b[0] | 0) + ',' + (b[1] | 0) + ',' + (b[2] | 0) + ')'); }
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    var sy = vh / 2 - cam * S;
    if (sy > -10) {
      var sk = c.createLinearGradient(0, 0, 0, sy); sk.addColorStop(0, '#9fd3ee'); sk.addColorStop(1, '#eaf6fb');
      c.fillStyle = sk; c.fillRect(0, 0, vw, sy);
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.moveTo(0, sy + 3);
      for (i = 0; i <= vw; i += 14) c.lineTo(i, sy + 2 + sin(i * 0.03 + t * 0.9) * 2.5 + sin(i * 0.07 - t * 1.4) * 1.5);
      c.lineTo(vw, sy - 6); c.lineTo(0, sy - 6); c.fill();
      c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(180,230,255,0.18)';
      for (i = 0; i < 6; i++) { var wx = (i * 0.19 + t * 0.01) % 1.1 * vw; c.fillRect(wx, sy + 4, 60 + i * 20, 3); }
      c.globalCompositeOperation = 'source-over';
    }
  }
  function drawShafts(t) {
    var m = y2m(cam), a = clamp(1 - m / 420, 0, 1);
    if (a <= 0.01) return;
    var top = vh / 2 - cam * S; c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 6; i++) {
      var x = ((i * 0.21 + 0.07 + sin(t * 0.07 + i * 2) * 0.04) % 1) * vw, w = (40 + i * 22) * S, sk = 0.22 + sin(t * 0.05 + i) * 0.05;
      c.globalAlpha = a * (0.1 + 0.05 * sin(t * 0.3 + i * 1.7));
      c.setTransform(dpr, 0, 0, dpr, dpr * (x - sk * 0), dpr * min(0, top));
      c.transform(1, 0, -sk, 1, 0, 0); c.drawImage(SH, -w / 2, 0, w, vh * 1.5);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  function drawSnow(layer, dt) {
    var arr = SNOW[layer], n = floor(arr.length * min(1, qual + 0.15)), bright = [], k = [0.5, 0.8, 1.1][layer], i, p, m = y2m(cam), base = 0.28 + 0.15 * layer;
    c.fillStyle = m < 200 ? 'rgba(220,240,250,' + (base * 0.8) + ')' : 'rgba(190,215,230,' + base + ')';
    c.beginPath();
    for (i = 0; i < n; i++) {
      p = arr[i];
      p[1] += (p[3] * dt * (RM ? 0.4 : 1) * 0.05 * (layer + 1)) / vh * 20 - camDelta * S * k / vh;
      p[0] += sin(tNow * 0.3 + p[4]) * 0.0004;
      if (p[1] > 1) { p[1] -= 1; } if (p[1] < 0) p[1] += 1; if (p[0] > 1) p[0] -= 1; if (p[0] < 0) p[0] += 1;
      var x = p[0] * vw, y = p[1] * vh, sz = p[2] * (0.7 + layer * 0.4) * (S > 0.9 ? 1 : 0.8);
      if (lampOn && abs(x - LX) < RL && abs(y - LY) < RL && (x - LX) * (x - LX) + (y - LY) * (y - LY) < RL * RL) bright.push(x, y, sz); else c.rect(x, y, sz, sz);
    }
    c.fill();
    if (bright.length) { c.fillStyle = 'rgba(255,248,220,0.85)'; c.beginPath(); for (i = 0; i < bright.length; i += 3) c.rect(bright[i], bright[i + 1], bright[i + 2] * 1.5, bright[i + 2] * 1.5); c.fill(); }
  }
  var camDelta = 0;
  function spawnFlash(wx, wy, r, h) { if (FX.length > 50) FX.shift(); FX.push({ x: wx, y: wy, r: r, h: h, l: 0, m: 0.5 + rr() * 0.8 }); }
  function drawFx(dt) {
    var i, f, g = 0; c.globalCompositeOperation = 'lighter';
    for (i = FX.length - 1; i >= 0; i--) {
      f = FX[i]; f.l += dt; if (f.l > f.m) { FX.splice(i, 1); continue; }
      var u = f.l / f.m, sx = f.x * S, sy = vh / 2 + (f.y - cam) * S, a = (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85) * (RM ? 0.4 : 0.9);
      c.globalAlpha = a; var r = f.r * S * (0.6 + u * 0.8); c.drawImage(glowSpr(f.h), sx - r, sy - r, r * 2, r * 2);
    }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  function drawLamp() {
    if (lampP < 0.02) return;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.22 * lampP; c.drawImage(glowSpr(48), LX - RL * 1.15, LY - RL * 1.15, RL * 2.3, RL * 2.3);
    c.globalAlpha = 0.5 * lampP; c.drawImage(glowSpr(50), LX - 14, LY - 14, 28, 28);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  function drawRings(dt) {
    for (var i = RINGS.length - 1; i >= 0; i--) {
      var r = RINGS[i]; r.t += dt; if (r.t > 0.8) { RINGS.splice(i, 1); continue; }
      c.strokeStyle = 'rgba(180,255,255,' + (1 - r.t / 0.8) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(r.x, r.y, 8 + r.t * 70, 0, TAU); c.stroke();
    }
  }

  /* ---------- frame ---------- */
  var UI = {};
  function pickAt(x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < HITS.length; i++) { var h = HITS[i], dx = x - h.x, dy = y - h.y, d = sqrt(dx * dx + dy * dy) - h.r; if (d < 0 && d < bd) { bd = d; best = h; } }
    return best;
  }
  function floorVisible() { return vh / 2 + (FLOORY - 80 - cam) * S < vh * 0.97; }
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = min(0.05, (ts - (frame.last || ts)) / 1000); frame.last = ts; if (dt <= 0) return;
    if (RM) dt *= 0.6;
    tNow += dt; var t = tNow, i, j, o;
    frame.ema = (frame.ema || 0.016) * 0.95 + dt * 0.05 * (RM ? 1 / 0.6 : 1);
    if (++frame.n % 24 === 0) { if (frame.ema > 0.021 && qual > 0.25) qual -= 0.07; else if (frame.ema < 0.0135 && qual < 1) qual = min(1, qual + 0.04); }
    /* camera */
    if (auto !== null) { var dd = auto - camT; if (abs(dd) < 4) auto = null; else camT += (dd > 0 ? 1 : -1) * min(abs(dd), 1100 * dt); }
    camT += camVel * dt; camVel *= exp(-dt * 3.2);
    camT = clamp(camT, 0, camMax); var oc = cam; cam += (camT - cam) * min(1, dt * 7); camDelta = cam - oc;
    if (abs(camT - cam) < 0.02) cam = camT;
    lampP += ((lampOn ? 1 : 0) - lampP) * min(1, dt * 6);
    if (floorVisible() && rateIdx > 0) yrs = min(YMAX, yrs + RATES[rateIdx] * dt);
    /* draw */
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    drawBg(t); drawShafts(t);
    HITS.length = 0; DRAWN = {};
    for (i = 0; i < SCH.length; i++) { var sc = SCH[i], sy = vh / 2 + (sc.m[0].y - cam) * S * LAY[sc.lay].k; if (sy > -320 && sy < vh + 320) boid(sc, dt, t); }
    drawSnow(0, dt);
    for (i = 0; i < LAYS[0].length; i++) drawOrg(LAYS[0][i], LAY[0], dt, t);
    for (i = 0; i < LAYS[1].length; i++) drawOrg(LAYS[1][i], LAY[1], dt, t);
    drawSnow(1, dt);
    if (floorVisible()) {
      drawFloor(t);
      var ln = 0; if (lampOn) { var wy = vh / 2 + (FLOORY - 40 - cam) * S; ln = max(0, 1 - hypot(LX - CX * S, LY - wy) / (RL * 3)); }
      drawWhale(t, ln);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.07; var wr = WW * SPAN * S * 0.7, wy2 = vh / 2 + (FLOORY - 40 - cam) * S;
      c.drawImage(glowSpr(205), CX * S - wr, wy2 - wr * 0.5, wr * 2, wr); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      GROUND.sort(function (a, b) { return a.y - b.y; });
      for (i = 0; i < GROUND.length; i++) drawOrg(GROUND[i], LAY[2], dt, t);
    } else for (i = 0; i < GROUND.length; i++) GROUND[i].on = 0;
    for (i = 0; i < LAYS[2].length; i++) drawOrg(LAYS[2][i], LAY[2], dt, t);
    drawSnow(2, dt);
    /* dark-water flashes */
    var ambC = AMB(cam), dark = 1 - (ambC - 0.2) / 0.8;
    if (dark > 0.25 && rr() < dt * 3.2 * dark * (RM ? 0.25 : 1)) spawnFlash((rr() * vw) / S, cam + (rr() - 0.5) * vh / S, 14 + rr() * 26, [190, 200, 165, 210][floor(rr() * 4)]);
    if (lampOn && dark > 0.25 && (frame.mv || 0) > 3 && rr() < 0.5) { spawnFlash(LX / S + (rr() - 0.5) * 40, cam + (LY - vh / 2) / S + (rr() - 0.5) * 40, 8 + rr() * 12, 190); }
    frame.mv = (frame.mv || 0) * 0.8;
    for (i = 0; i < ORGS.length; i++) { o = ORGS[i]; if (o.fl > 0.55 && o.on && !o.fx && rr() < dt * 2) { spawnFlash(o.x, o.y, 22 * o.sz, 190); } }
    drawFx(dt); drawLamp();
    c.globalAlpha = 1;
    drawRings(dt);
    /* hover */
    hover = null;
    if (lampOn) { hover = pickAt(LX, LY); }
    if (hover) {
      var h = hover, r = h.r + 4; c.strokeStyle = 'rgba(150,255,255,0.85)'; c.lineWidth = 1.5; c.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { c.moveTo(h.x + q[0] * r, h.y + q[1] * (r - 7)); c.lineTo(h.x + q[0] * r, h.y + q[1] * r); c.lineTo(h.x + q[0] * (r - 7), h.y + q[1] * r); });
      c.stroke(); cv.style.cursor = 'pointer';
    } else cv.style.cursor = 'crosshair';
    DRAWN_LAST = DRAWN;
    uiTick(ts);
  }
  frame.n = 0;

  /* ---------- tray and ui ---------- */
  var cells = {};
  function portrait(cn, ty, got) {
    var g = cn.getContext('2d'), w = cn.width, h = cn.height, R = rngMake(11 + ty.i * 7), o = mkOrg(ty, R, 0, 0, 2), bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0b3550'); bg.addColorStop(1, '#03121f'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = bg; g.fillRect(0, 0, w, h);
    o.dir = 1; o.fl = 0; o.sp = 0; if (ty.id === 'moon' || ty.kind === 'jelly') o.ph = 1;
    var sc = min(w * 0.84 / ty.box[0], h * 0.8 / ty.box[1]), tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    var tc = tmp.getContext('2d'), pg = GM; GM = 0.5;
    tc.setTransform(sc, 0, 0, sc, w / 2, ty.ground ? h * 0.5 + ty.box[1] * sc * 0.5 : h / 2); tc.globalAlpha = 1;
    if (ty.kind === 'swim' || ty.kind === 'school' || ty.kind === 'jet') { if (o.tilt) tc.rotate(o.tilt * 0.5); }
    ty.dr(tc, o, 2.3); GM = pg;
    if (!got) { tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-atop'; tc.fillStyle = '#071a28'; tc.fillRect(0, 0, w, h); }
    g.drawImage(tmp, 0, 0);
    g.strokeStyle = 'rgba(120,200,230,0.25)'; g.strokeRect(0.5, 0.5, w - 1, h - 1);
  }
  function buildTray() {
    var grid = UI.grid; grid.innerHTML = '';
    TYPES.forEach(function (ty) {
      var d = document.createElement('div'), cn = document.createElement('canvas'), nm = document.createElement('span');
      d.className = 'cell'; cn.width = 96; cn.height = 72; nm.className = 'nm'; d.appendChild(cn); d.appendChild(nm); grid.appendChild(d); cells[ty.id] = { d: d, cn: cn, nm: nm, drawn: false };
    });
    refreshTray();
  }
  function refreshTray(only) {
    var n = 0;
    TYPES.forEach(function (ty) {
      var cl = cells[ty.id], got = !!tray[ty.id]; if (got) n++;
      if (only && only !== ty.id) return;
      if (UI.tray.hidden && !only) return;
      portrait(cl.cn, ty, got); cl.nm.textContent = got ? ty.name : ''; cl.d.className = 'cell' + (got ? ' got' : '');
      cl.d.setAttribute('aria-label', got ? ty.name : 'Not collected');
    });
    n = Object.keys(tray).length;
    UI.count.textContent = n + '/' + TYPES.length; UI.trayn.textContent = n + '/' + TYPES.length;
    var full = n >= TYPES.length; UI.badge.hidden = !full;
  }
  function collect(h) {
    var ty = h.o.ty; h.o.fl = 1; RINGS.push({ x: h.x, y: h.y, t: 0 }); spawnFlash(h.o.x, h.o.y, 30, 180);
    if (!tray[ty.id]) {
      tray[ty.id] = 1; saveTray(); refreshTray(ty.id); UI.count.textContent = Object.keys(tray).length + '/' + TYPES.length; UI.trayn.textContent = UI.count.textContent;
      UI.tb.classList.remove('ping'); void UI.tb.offsetWidth; UI.tb.classList.add('ping');
      if (Object.keys(tray).length >= TYPES.length) { UI.badge.hidden = false; UI.win.hidden = false; setTimeout(function () { UI.win.hidden = true; }, 5000); }
    }
  }
  var lastUi = 0, lastTxt = '';
  function uiTick(ts) {
    if (ts - lastUi < 90) return; lastUi = ts;
    var m = y2m(cam), z = zoneOf(m), s = Math.round(m).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' m';
    if (s !== UI.m.textContent) UI.m.textContent = s;
    if (ZONES[z][0] !== UI.z.textContent) UI.z.textContent = ZONES[z][0];
    UI.nd.style.top = (cam / camMax * 100).toFixed(1) + '%';
    UI.gauge.setAttribute('aria-valuenow', Math.round(m));
    var yr = yrs < 10 ? yrs.toFixed(1) : Math.round(yrs).toString();
    if (UI.yr.textContent !== 'YR ' + yr) UI.yr.textContent = 'YR ' + yr;
    var st = yrs < 2 ? 0 : yrs < 6 ? 1 : yrs < 50 ? 2 : 3;
    for (var i = 0; i < 4; i++) UI.leds[i].className = 'led' + (i === st ? ' on' : '');
  }

  /* ---------- sizing and input ---------- */
  var lastW = 0;
  function resize() {
    var r = UI.view.getBoundingClientRect(); vw = max(200, Math.round(r.width)); vh = max(200, Math.round(r.height));
    dpr = min(window.devicePixelRatio || 1, vw > 900 ? 1.25 : 1.5);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    S = clamp(min(vw, vh * 1.6) / 1000, 0.62, 1.15); var nw = vw / S;
    camMax = FLOORY - 0.27 * vh / S; camT = clamp(camT, 0, camMax); cam = clamp(cam, 0, camMax);
    touchy = touchy || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
    RL = (touchy ? 120 : 150) * clamp(S, 0.8, 1.2); RF = RL * 0.85;
    if (abs(nw - lastW) > nw * 0.05) { WW = nw; lastW = nw; build(); }
  }
  function ptr(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function setup() {
    var down = null, p;
    cv.addEventListener('pointerdown', function (e) {
      p = ptr(e); down = { x: p[0], y: p[1], ly: p[1], drag: false, t: performance.now(), id: e.pointerId };
      if (e.pointerType !== 'mouse') touchy = true;
      LX = p[0]; LY = p[1]; lampOn = true; auto = null; camVel = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    });
    cv.addEventListener('pointermove', function (e) {
      p = ptr(e); frame.mv = (frame.mv || 0) + hypot(p[0] - LX, p[1] - LY) * 0.3; LX = p[0]; LY = p[1]; lampOn = true;
      if (down) {
        if (!down.drag && hypot(p[0] - down.x, p[1] - down.y) > 8) down.drag = true;
        if (down.drag) { var dy = p[1] - down.ly; camT = clamp(camT - dy / S, 0, camMax); camVel = camVel * 0.6 + (-dy / S / 0.016) * 0.4 * 0.25; down.ly = p[1]; }
      }
    });
    function up(e) {
      if (!down) return; var d = down; down = null; p = ptr(e);
      if (!d.drag) { var h = pickAt(p[0], p[1]); if (h) collect(h); }
      if (e.pointerType !== 'mouse') { /* the lamp stays where the finger left it */ }
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', function () { down = null; });
    cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !down) lampOn = false; });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); var k = e.deltaMode === 1 ? 32 : 1; camT = clamp(camT + e.deltaY * k * 0.9 / S, 0, camMax); auto = null; }, { passive: false });
    cv.addEventListener('keydown', function (e) {
      var k = e.key, st = vh / S * 0.6;
      if (k === 'ArrowDown' || k === 'PageDown' || k === ' ') camT = min(camMax, camT + (k === 'ArrowDown' ? st * 0.4 : st));
      else if (k === 'ArrowUp' || k === 'PageUp') camT = max(0, camT - (k === 'ArrowUp' ? st * 0.4 : st));
      else if (k === 'Home') auto = 0; else if (k === 'End') auto = camMax; else return;
      e.preventDefault();
    });
    UI.top.addEventListener('click', function () { auto = 0; });
    UI.bot.addEventListener('click', function () { auto = camMax; });
    UI.tb.addEventListener('click', function () { UI.tray.hidden = !UI.tray.hidden; UI.tb.setAttribute('aria-expanded', String(!UI.tray.hidden)); if (!UI.tray.hidden) refreshTray(); });
    UI.trayx.addEventListener('click', function () { UI.tray.hidden = true; UI.tb.setAttribute('aria-expanded', 'false'); });
    UI.rew.addEventListener('click', function () { yrs = 0; });
    /* gauge: drag the needle */
    var gd = false;
    function gset(e) { var r = UI.tube.getBoundingClientRect(); camT = clamp((e.clientY - r.top) / r.height, 0, 1) * camMax; auto = null; camVel = 0; }
    UI.tube.addEventListener('pointerdown', function (e) { gd = true; try { UI.tube.setPointerCapture(e.pointerId); } catch (x) {} gset(e); });
    UI.tube.addEventListener('pointermove', function (e) { if (gd) gset(e); });
    UI.tube.addEventListener('pointerup', function () { gd = false; });
    UI.gauge.addEventListener('keydown', function (e) { var k = e.key; if (k === 'ArrowDown') camT = min(camMax, camT + 150); else if (k === 'ArrowUp') camT = max(0, camT - 150); else return; e.preventDefault(); });
    /* dial */
    var dd = false;
    function dset() {
      var a = -135 + rateIdx * 54; UI.knob.style.transform = 'rotate(' + a + 'deg)'; UI.dial.setAttribute('aria-valuenow', rateIdx); UI.dial.setAttribute('aria-valuetext', RATES[rateIdx] + ' years per second');
      UI.rate.textContent = RATES[rateIdx] ? RATES[rateIdx] + '/s' : 'STOP';
    }
    function dang(e) {
      var r = UI.dial.getBoundingClientRect(), a = atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / PI;
      rateIdx = clamp(Math.round((a + 135) / 54), 0, 5); dset();
    }
    UI.dial.addEventListener('pointerdown', function (e) { dd = true; try { UI.dial.setPointerCapture(e.pointerId); } catch (x) {} dang(e); });
    UI.dial.addEventListener('pointermove', function (e) { if (dd) dang(e); });
    UI.dial.addEventListener('pointerup', function () { dd = false; });
    UI.dial.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') rateIdx = min(5, rateIdx + 1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') rateIdx = max(0, rateIdx - 1); else return;
      dset(); e.preventDefault();
    });
    UI.dset = dset; dset();
    window.addEventListener('resize', function () { resize(); });
  }

  function init() {
    ['view', 'gauge', 'tube', 'nd', 'm', 'z', 'top', 'bot', 'tb', 'count', 'tray', 'grid', 'trayx', 'trayn', 'badge', 'win', 'dial', 'knob', 'yr', 'rate', 'rew'].forEach(function (id) { UI[id] = document.getElementById(id); });
    UI.leds = document.querySelectorAll('.led');
    if (RM) document.documentElement.classList.add('calm');
    qual = (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 0.7 : 1;
    resize(); buildTray(); setup();
    requestAnimationFrame(frame);
  }
  window.AQ = {
    seed: SEED, types: TYPES.length,
    layout: function () { return LH; },
    count: function () { return ORGS.length; },
    gotoM: function (m) { camT = cam = clamp(m2y(m), 0, camMax); auto = null; },
    camMax: function () { return camMax; }, metres: function () { return y2m(cam); },
    drawnTypes: function () { return Object.keys(DRAWN_LAST); },
    setYears: function (y) { yrs = y; }, years: function () { return yrs; }, setRate: function (i) { rateIdx = i; UI.dset(); },
    hits: function () { return HITS.map(function (h) { return { id: h.o.id, x: h.x, y: h.y }; }); },
    qual: function () { return qual; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
