/* Procedural pixel painting: a drowned cathedral of ribs and cloth in fog, ochre, rust and bone.
   An original composition drawn from shapes and rules, in a dark dreamlike register; it copies no
   existing picture. window.MYCASH.paint(w, h, seed) returns a small canvas, meant to be scaled up
   with image-rendering: pixelated. Seeded, so a seed always gives the same scene. 4x4 Bayer dither.
   License: VPL. */
(function () {
  'use strict';
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }

  function paint(w, h, seed) {
    var r = rng(seed || 7);
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    function px(x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
    function rect(x, y, ww, hh, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); }

    /* noise along x for fog banks */
    var nz = []; for (var i = 0; i < 12; i++) nz.push(r());
    function noise(x) { var t = x / w * 10, i0 = Math.floor(t), f = t - i0; f = f * f * (3 - 2 * f); return nz[i0 % 12] * (1 - f) + nz[(i0 + 1) % 12] * f; }

    /* fog: dithers pixels toward the fog colour, stronger lower in the band and in patches */
    function fog(y0, y1, color, top, bottom) {
      var d = g.getImageData(0, 0, w, h), a = d.data, f = hex(color);
      for (var y = Math.max(0, y0); y < Math.min(h, y1); y++) {
        var s0 = top + (bottom - top) * (y - y0) / Math.max(1, y1 - y0);
        for (var x = 0; x < w; x++) {
          var s = s0 * (.55 + .8 * noise(x + y * .7)), th = (BAYER[(y % 4) * 4 + (x % 4)] + .5) / 16;
          if (s > th) { var k = (y * w + x) * 4; a[k] = a[k] * .35 + f[0] * .65; a[k + 1] = a[k + 1] * .35 + f[1] * .65; a[k + 2] = a[k + 2] * .35 + f[2] * .65; }
        }
      }
      g.putImageData(d, 0, 0);
    }
    /* vertical two-colour gradient, ordered dither */
    function dither(x0, y0, ww, hh, c1, c2) {
      for (var y = 0; y < hh; y++) for (var x = 0; x < ww; x++) {
        var t = y / Math.max(1, hh - 1), th = (BAYER[(y % 4) * 4 + (x % 4)] + .5) / 16;
        px(x0 + x, y0 + y, t > th ? c2 : c1);
      }
    }
    function blob(cx, cy, rx, ry, c) { g.fillStyle = c;
      for (var y = -ry; y <= ry; y++) { var hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); g.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1); } }

    var hz = Math.round(h * .66);

    /* sky: umber above, sick ochre at the horizon, in two dithered stages */
    dither(0, 0, w, Math.round(hz * .55), '#120d0a', '#3a2616');
    dither(0, Math.round(hz * .55), w, hz - Math.round(hz * .55) + 2, '#3a2616', '#a8782c');
    /* a dim pale disc, half dissolved, and a few drifting rags of cloud */
    var sx = w * (.3 + r() * .4), sy = hz * .42, sr = Math.max(5, h * .07);
    for (var yy = -sr; yy <= sr; yy++) for (var xx = -sr; xx <= sr; xx++) {
      if (xx * xx + yy * yy <= sr * sr && BAYER[((sy + yy) & 3) * 4 + ((sx + xx) & 3)] < 15) px(sx + xx, sy + yy, '#d8c9a0');
    }
    for (var c = 0; c < 6; c++) { var cx = r() * w, cy = hz * (.15 + r() * .5); rect(cx, cy, 8 + r() * 30, 1, '#6b4a22'); rect(cx + 3, cy + 1, 6 + r() * 20, 1, '#4a3118'); }

    /* ribs: a pointed arch pair, broken here and there, standing on thin columns */
    function arch(cx, base, a, col, thick, broken) {
      var steps = Math.max(12, a * 3);
      for (var side = -1; side <= 1; side += 2) {
        for (var n = 0; n <= steps; n++) {
          var th = Math.PI - (Math.PI / 3) * n / steps;
          var xl = cx + a + 2 * a * Math.cos(th), x = side < 0 ? xl : 2 * cx - xl;
          var y = base - 2 * a * Math.sin(th);
          if (broken && n / steps > broken[0] && n / steps < broken[1] && side === broken[2]) continue;
          rect(x, y, thick, thick, col);
        }
        /* column down to the ground, ragged */
        var colx = cx + side * a;
        for (var yb = base; yb < base + 14 + a * .4; yb++) if (r() > .08) rect(colx + (r() < .15 ? 1 : 0), yb, thick, 1, col);
      }
    }
    function cloth(x, y, len, col, col2, wob) {
      /* a strip of cloth hanging and fraying into ash */
      for (var k = 0; k < len; k++) {
        var wd = 1 + Math.floor(k / 9) % 2 + (k > len * .6 ? 1 : 0);
        var off = Math.sin(k * .35 + x) * wob;
        if (k > len * .55 && r() < (k / len) * .6) continue;
        rect(x + off, y + k, wd, 1, (k % 5 === 0) ? col2 : col);
      }
    }

    /* the ground: ash, rust to black, with low dunes */
    dither(0, hz, w, h - hz, '#6a4222', '#0d0907');
    for (var d = 0; d < 16; d++) {
      var dx = r() * w, dy = hz + 4 + r() * (h - hz - 6), dw = 10 + r() * 30;
      for (var q = 0; q < dw; q++) px(dx + q, dy - Math.sin(q / dw * Math.PI) * (1 + r()), '#9a7240');
    }
    /* a receding nave: pointed ribs in rank, far ones pale and lost in fog, near ones black and heavy,
       some broken, some hung with cloth */
    var vx0 = w * (.45 + r() * .1), nI = 9;
    for (var i3 = 0; i3 < nI; i3++) {
      var k3 = i3 / (nI - 1), aa = 6 + Math.pow(k3, 1.6) * Math.min(w * .42, 70), ab = hz + 1 + Math.pow(k3, 2) * (h - hz) * .55;
      var shade = ['#7a5a2c', '#6b4b24', '#5a3d1f', '#4a321a', '#3b2815', '#2c1d10', '#20150b', '#150e08', '#0c0805'][i3];
      arch(vx0 + (r() - .5) * 4, ab, aa, shade, 1 + Math.floor(k3 * 3), r() < .45 && i3 > 2 ? [.35 + r() * .2, .75, r() < .5 ? -1 : 1] : null);
      if (i3 > 1 && r() < .7) cloth(vx0 + (r() - .5) * aa, ab - 2 * aa * .86, 8 + r() * 20 * (1 + k3), '#6b5336', '#8a6c46', 1.3);
      if (i3 < nI - 1 && i3 % 2 === 0) fog(Math.round(hz * .3), Math.min(h, Math.round(ab + 10)), '#8a6428', .1, .55 - k3 * .3);
    }
    /* scattered bones and a half-sunk skull-like dome */
    for (var b = 0; b < 16; b++) { var bx = r() * w, by = hz + 10 + r() * (h - hz - 12), bl = 3 + r() * 6; rect(bx, by, bl, 1, '#cdbf9a'); px(bx - 1, by - 1, '#cdbf9a'); px(bx - 1, by + 1, '#cdbf9a'); px(bx + bl, by - 1, '#cdbf9a'); px(bx + bl, by + 1, '#cdbf9a'); }
    var kx = w * (.55 + r() * .3), ky = h * .86;
    blob(kx, ky, 8, 6, '#b8a780'); blob(kx - 3, ky - 1, 2, 2, '#120d0a'); blob(kx + 3, ky - 1, 2, 2, '#120d0a'); rect(kx - 1, ky + 2, 3, 2, '#120d0a');
    fog(hz + 2, h, '#2a1a0e', .0, .4);

    /* near foreground: two giant leaning ribs framing the scene, black with a rim of bone light */
    function nearRib(x, lean, wd) {
      for (var y = 0; y < h; y++) {
        var xx2 = x + lean * (1 - y / h) * 40 + Math.sin(y * .09 + x) * 2, ww2 = wd * (.5 + (y / h) * .9) ;
        rect(xx2, y, ww2, 1, '#0b0705');
        if (r() > .3) px(xx2 + ww2, y, '#8c7a58');
        if (r() > .85) px(xx2 - 1, y, '#3d2a18');
      }
    }
    nearRib(w * .04, .5, 4); nearRib(w * .96, -.5, 4);
    /* a curved cross-rib joining them high up, half missing */
    for (var n2 = 0; n2 < 120; n2++) {
      var t2 = n2 / 119, x2 = w * .04 + t2 * w * .92, y2 = h * .08 + Math.pow(Math.abs(t2 - .5) * 2, 2) * h * .22;
      if (r() < .78 && !(t2 > .35 && t2 < .62)) { rect(x2, y2, 2, 2, '#0b0705'); }
    }
    cloth(w * .14, h * .12, h * .3, '#3d2a18', '#5a4128', 1.8);
    cloth(w * .88, h * .13, h * .25, '#3d2a18', '#5a4128', 1.6);

    /* top and bottom darkening, dithered, so text sits on shadow */
    var d2 = g.getImageData(0, 0, w, h), a2 = d2.data;
    for (var y3 = 0; y3 < h; y3++) for (var x3 = 0; x3 < w; x3++) {
      var vx = (x3 / w - .5) * 2, vy = (y3 / h - .5) * 2, v = Math.min(1, .15 + (vx * vx * .5 + vy * vy * .5)), th3 = (BAYER[(y3 % 4) * 4 + (x3 % 4)] + .5) / 16;
      if (v * .8 > th3) { var k2 = (y3 * w + x3) * 4; a2[k2] *= .45; a2[k2 + 1] *= .45; a2[k2 + 2] *= .45; }
    }
    g.putImageData(d2, 0, 0);
    return cv;
  }

  window.MYCASH = { paint: paint, rng: rng };
})();
