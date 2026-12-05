/* Procedural pixel paintings in the register of old masters, drawn from shapes and rules, never
   copied from a picture. Each returns a small canvas meant to be scaled up with
   image-rendering: pixelated. Seeded, so a given seed always paints the same scene.
   MYCPAINT.bosch(w, h, seed, opts): a garden in Bosch's manner (high horizon, pale pink and blue
   organic towers, glass spheres with figures inside, owls, giant fruit, hybrid creatures, a crowd
   spread evenly across the field). opts.panel: 'left' (paradise), 'centre', 'right' (night and fire).
   MYCPAINT.triptych(w, h, seed): three panels side by side with dark frames. License: VPL. */
(function () {
  'use strict';
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }

  function painter(w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    var P = {
      cv: cv, g: g,
      px: function (x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); },
      rect: function (x, y, ww, hh, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); },
      /* filled ellipse, pixel by pixel so edges stay hard */
      blob: function (cx, cy, rx, ry, c) { g.fillStyle = c;
        for (var y = -ry; y <= ry; y++) { var hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); g.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1); } },
      ring: function (cx, cy, r, c) { for (var a = 0; a < 6.283; a += 1 / Math.max(r, 1)) P.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); },
      /* vertical two-colour gradient with 4x4 ordered dither, as a 1990s palette would show it */
      dither: function (x0, y0, ww, hh, c1, c2) { var a = hex(c1), b = hex(c2);
        for (var y = 0; y < hh; y++) for (var x = 0; x < ww; x++) {
          var t = y / Math.max(1, hh - 1), th = (BAYER[(y % 4) * 4 + (x % 4)] + .5) / 16;
          g.fillStyle = t > th ? c2 : c1; g.fillRect(x0 + x, y0 + y, 1, 1); } }
    };
    return P;
  }

  /* ---- motifs ---- */
  function tower(P, r, x, base, ht, pal) {
    /* stacked bulbs narrowing upward, with horns and a crack of dark windows */
    var y = base, wdt = 4 + r() * 5;
    while (y > base - ht) {
      var bh = 3 + r() * 5;
      P.blob(x, y - bh / 2, wdt, bh / 2 + 1, pal[0]);
      P.blob(x - wdt * .35, y - bh / 2 - 1, Math.max(1, wdt * .3), Math.max(1, bh / 3), pal[1]);
      if (r() < .5) P.px(x + wdt * .3, y - bh / 2, '#3a2030');
      if (r() < .35) { var side = r() < .5 ? -1 : 1; for (var i = 0; i < 4; i++) P.px(x + side * (wdt + i), y - bh / 2 - i, pal[2]); }
      y -= bh; wdt = Math.max(1.5, wdt * (.7 + r() * .25));
    }
    for (var k = 0; k < 4; k++) P.px(x, y - k, pal[2]);
  }
  function sphere(P, r, x, y, rad) {
    P.blob(x, y, rad, rad, 'rgba(200,230,235,.35)');
    P.ring(x, y, rad, '#cfe6ea');
    P.px(x - rad * .45, y - rad * .5, '#ffffff'); P.px(x - rad * .45 + 1, y - rad * .5, '#ffffff');
    if (rad > 4) { figure(P, r, x - 1, y + 1, '#f0c8b0'); if (r() < .6) figure(P, r, x + 2, y + 1, '#e8b8a0'); }
  }
  function figure(P, r, x, y, skin) {
    P.rect(x, y - 3, 1, 1, skin || '#f2cdb8'); P.rect(x, y - 2, 1, 2, skin || '#f2cdb8');
    if (r() < .4) P.px(x + (r() < .5 ? -1 : 1), y - 2, skin || '#f2cdb8');
  }
  function owl(P, x, y) {
    P.blob(x, y, 3, 4, '#6b4a2b'); P.blob(x, y + 1, 2, 2, '#8c6a45');
    P.px(x - 1, y - 2, '#f4e3a0'); P.px(x + 1, y - 2, '#f4e3a0'); P.px(x - 1, y - 2, '#f4e3a0');
    P.px(x - 1, y - 1, '#111'); P.px(x + 1, y - 1, '#111'); P.px(x, y, '#d9a040');
    P.px(x - 2, y - 4, '#6b4a2b'); P.px(x + 2, y - 4, '#6b4a2b');
  }
  function fruit(P, r, x, y) {
    var kind = r();
    if (kind < .4) { P.blob(x, y, 4, 5, '#c0262d'); for (var i = 0; i < 6; i++) P.px(x - 3 + r() * 6, y - 3 + r() * 7, '#f1d36b'); P.rect(x - 2, y - 6, 5, 1, '#3d7a2e'); }
    else if (kind < .7) { P.blob(x, y, 5, 4, '#5b2a6e'); P.px(x - 2, y - 2, '#9a6fb0'); P.rect(x, y - 6, 1, 2, '#4a3520'); }
    else { P.blob(x, y, 4, 4, '#d88a2a'); P.px(x - 1, y - 2, '#f6c46a'); }
    if (r() < .5) figure(P, r, x + 4, y + 4);
  }
  function creature(P, r, x, y) {
    /* a bird-bodied thing wearing a jug, or a lute with legs */
    if (r() < .5) { P.blob(x, y, 3, 2, '#556070'); P.rect(x + 2, y - 4, 3, 4, '#9a7a50'); P.px(x + 3, y - 5, '#9a7a50'); P.rect(x - 2, y + 2, 1, 2, '#333'); P.rect(x + 1, y + 2, 1, 2, '#333'); P.px(x - 4, y - 1, '#c9a040'); }
    else { P.blob(x, y, 3, 4, '#a0642a'); P.rect(x - 1, y - 9, 1, 6, '#5a3a1a'); P.ring(x, y, 1, '#2a1a0a'); P.rect(x - 2, y + 4, 1, 2, '#333'); P.rect(x + 2, y + 4, 1, 2, '#333'); }
  }
  function ears(P, x, y) {
    P.blob(x - 2, y, 2, 3, '#e8b8a0'); P.blob(x + 2, y, 2, 3, '#e8b8a0');
    P.px(x - 2, y, '#b07060'); P.px(x + 2, y, '#b07060');
    for (var i = 0; i < 7; i++) P.px(x - 3 + i, y - 4 - (i >> 1), '#c8ccd4'); P.rect(x - 5, y - 3, 2, 1, '#5a3a1a');
  }

  function bosch(w, h, seed, opts) {
    opts = opts || {};
    var r = rng(seed || 7), P = painter(w, h), panel = opts.panel || 'centre';
    var hz = Math.round(h * (.14 + r() * .06));
    if (panel === 'right') {
      P.dither(0, 0, w, hz, '#050208', '#4a1408');
      P.dither(0, hz, w, h - hz, '#1a0f0a', '#0a0604');
      for (var f = 0; f < w / 10; f++) { var fx = r() * w, fh = 2 + r() * hz * .7; for (var j = 0; j < fh; j++) P.px(fx + (r() - .5) * 2, hz - j, j < fh * .4 ? '#ffb020' : '#c83010'); }
    } else {
      P.dither(0, 0, w, hz, panel === 'left' ? '#7aa8c8' : '#9cc4d8', '#e8eed8');
      P.dither(0, hz, w, Math.round((h - hz) * .35), '#9cae6a', '#7d9a4e');
      P.dither(0, hz + Math.round((h - hz) * .35), w, h - hz - Math.round((h - hz) * .35), '#7d9a4e', '#5f7d3a');
      /* distant blue hills and a lake at the horizon */
      for (var x = 0; x < w; x++) { var hh = Math.round(2 + 2 * Math.sin(x / 7 + seed) + Math.sin(x / 3)); P.rect(x, hz - hh, 1, hh, '#8aa8c0'); }
      P.blob(w / 2, hz + (h - hz) * .22, w * .18, Math.max(2, (h - hz) * .06), '#6e9ab8');
    }
    var pal = panel === 'right' ? ['#3a2a30', '#5a4048', '#c83010'] : r() < .5 ? ['#f2b8c6', '#ffe0e8', '#8aa0d0'] : ['#bcd0ec', '#e6f0ff', '#e890a8'];
    /* towers along the horizon, the tallest near the middle */
    var nt = 3 + Math.floor(r() * 3);
    for (var t = 0; t < nt; t++) { var tx = w * (t + .5) / nt + (r() - .5) * 10; tower(P, r, tx, hz + 4 + r() * 4, (hz + 6) * (Math.abs(tx - w / 2) < w / 6 ? .95 : .6), pal); }
    /* vignettes spread evenly: jittered grid over the field */
    var cols = Math.max(3, Math.round(w / 26)), rows = Math.max(2, Math.round((h - hz) / 22));
    for (var gy = 0; gy < rows; gy++) for (var gx = 0; gx < cols; gx++) {
      var vx = (gx + .2 + r() * .6) * w / cols, vy = hz + 8 + (gy + .2 + r() * .6) * (h - hz - 10) / rows, k = r();
      if (panel === 'right') { if (k < .3) ears(P, vx, vy); else if (k < .6) creature(P, r, vx, vy); else { P.blob(vx, vy, 2, 1, '#ff7a20'); figure(P, r, vx, vy - 1, '#d0a090'); } }
      else if (k < .22) sphere(P, r, vx, vy, 3 + r() * 4);
      else if (k < .42) fruit(P, r, vx, vy);
      else if (k < .54) owl(P, vx, vy);
      else if (k < .68 && panel !== 'left') creature(P, r, vx, vy);
      else if (k < .76 && panel !== 'left') ears(P, vx, vy);
      else { for (var n = 0; n < 3 + r() * 4; n++) figure(P, r, vx + (r() - .5) * 10, vy + (r() - .5) * 6); }
    }
    /* the crowd: small pale figures everywhere between the vignettes */
    for (var c = 0; c < w * (h - hz) / 90; c++) figure(P, r, r() * w, hz + 6 + r() * (h - hz - 6), panel === 'right' ? '#a08070' : r() < .8 ? '#f2cdb8' : '#5a3a2a');
    return P.cv;
  }

  function triptych(w, h, seed) {
    var P = painter(w, h), gap = 2, side = Math.floor((w - gap * 4) / 4), mid = w - gap * 4 - side * 2;
    P.rect(0, 0, w, h, '#2a1a10');
    P.g.drawImage(bosch(side, h - gap * 2, seed, { panel: 'left' }), gap, gap);
    P.g.drawImage(bosch(mid, h - gap * 2, seed + 1, { panel: 'centre' }), gap * 2 + side, gap);
    P.g.drawImage(bosch(side, h - gap * 2, seed + 2, { panel: 'right' }), gap * 3 + side + mid, gap);
    return P.cv;
  }

  window.MYCPAINT = { bosch: bosch, triptych: triptych, rng: rng };
})();
