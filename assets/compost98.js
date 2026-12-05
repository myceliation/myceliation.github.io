/* Saprophyte 98: emptying the Compost Bin.
   1. The bin copies itself onto the screen, pixel for pixel, doubling each time with a wider offset, until the screen is covered.
   2. Soul Lost: a text-mode stop screen in the 1998 style.
   3. Any key: one frame of the boot screen, a moving progress band for 3 seconds, then hyphae grow out of the band
      and cover the screen in about 45 seconds.
   4. One white frame, then the desktop again.
   Everything is drawn on small canvases and scaled up without smoothing, so it stays pixel art at every size.
   No captions at any stage. License: VPL. */
(function () {
  'use strict';

  var STYLE = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99990;display:block;' +
    'image-rendering:pixelated;image-rendering:crisp-edges;cursor:none;touch-action:none;';

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h; c.className = 'apoc';
    c.style.cssText = STYLE;
    c.setAttribute('aria-hidden', 'true');
    return c;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* An SVG icon rasterized to a hard-edged sprite (alpha is 0 or 255). */
  function sprite(svg, size, cb) {
    var s = svg;
    if (s.indexOf('xmlns=') < 0) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    if (!/<svg[^>]*\swidth=/.test(s)) s = s.replace('<svg', '<svg width="' + size + '" height="' + size + '"');
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = c.height = size;
      var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0, size, size);
      var d = g.getImageData(0, 0, size, size), p = d.data;
      for (var i = 3; i < p.length; i += 4) p[i] = p[i] > 110 ? 255 : 0;
      g.putImageData(d, 0, 0);
      cb(c);
    };
    img.onerror = function () {
      var c = document.createElement('canvas'); c.width = c.height = size;
      var g = c.getContext('2d'); g.fillStyle = '#4b3a2a'; g.fillRect(4, 6, size - 8, size - 8);
      cb(c);
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }

  /* Text drawn at 1x and snapped to two colours, so it reads as a bitmap font. */
  function pixText(g, text, x, y, font, color, align) {
    var m = document.createElement('canvas').getContext('2d');
    m.font = font;
    var w = Math.ceil(m.measureText(text).width) + 4, h = Math.ceil(parseInt(font.match(/(\d+)px/)[1], 10) * 1.5) + 4;
    var t = document.createElement('canvas'); t.width = w; t.height = h;
    var tg = t.getContext('2d');
    tg.font = font; tg.textBaseline = 'top'; tg.fillStyle = color; tg.fillText(text, 2, 2);
    var d = tg.getImageData(0, 0, w, h), p = d.data;
    for (var i = 3; i < p.length; i += 4) p[i] = p[i] > 120 ? 255 : 0;
    tg.putImageData(d, 0, 0);
    var left = align === 'center' ? Math.round(x - w / 2) : align === 'right' ? x - w : x;
    g.drawImage(t, left, y);
    return left + w - 2;
  }

  function run(opt) {
    var dead = false, timers = [], raf = 0, cur = null;
    function T(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function swap(c) { if (cur) cur.remove(); cur = c; document.body.appendChild(c); }
    function cleanup() {
      dead = true;
      timers.forEach(clearTimeout); cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey, true);
      if (cur) cur.remove(); cur = null;
    }
    var keyHandler = null;
    function onKey(ev) {
      if (ev.key === 'Escape' && stage !== 'bsod') { ev.preventDefault(); finish(); return; }
      if (keyHandler) { ev.preventDefault(); keyHandler(); }
    }
    document.addEventListener('keydown', onKey, true);
    var stage = 'copy';

    function finish() {
      if (dead) return;
      cleanup();
      if (opt.onDone) opt.onDone();
    }

    /* ---------- 1. copying ---------- */
    var PX = window.innerWidth > 1400 ? 3 : 2;
    var W = Math.ceil(window.innerWidth / PX), H = Math.ceil(window.innerHeight / PX);
    var c1 = canvas(W, H), g1 = c1.getContext('2d');
    g1.imageSmoothingEnabled = false;
    swap(c1);

    sprite(opt.icon, Math.round(32 / PX), function (sp) {
      if (dead) return;
      var x0 = Math.round((opt.x || W * PX / 2) / PX), y0 = Math.round((opt.y || H * PX / 2) / PX);
      g1.drawImage(sp, x0, y0);
      var gen = 0, gap = 900, off = 4;
      var buf = document.createElement('canvas'); buf.width = W; buf.height = H;
      var bg = buf.getContext('2d'); bg.imageSmoothingEnabled = false;
      function covered() {
        var p = g1.getImageData(0, 0, W, H).data, n = 0, tot = 0;
        for (var i = 3; i < p.length; i += 4 * 7) { tot++; if (p[i]) n++; }
        return n / tot;
      }
      function step() {
        if (dead) return;
        gen++;
        var a = rnd(0, Math.PI * 2), dx = Math.round(Math.cos(a) * off), dy = Math.round(Math.sin(a) * off);
        bg.clearRect(0, 0, W, H); bg.drawImage(c1, 0, 0);
        /* the copy wraps at the edges, the way a smeared window wraps on a stuck screen */
        [[0, 0], [-W, 0], [W, 0], [0, -H], [0, H]].forEach(function (o) { g1.drawImage(buf, dx + o[0], dy + o[1]); });
        off = Math.min(Math.max(W, H), off * rnd(1.35, 1.7));
        if (off > Math.max(W, H) * .6) off = rnd(3, Math.max(W, H) * .5);
        gap = Math.max(80, gap * .88);
        if (gen > 44 || (gen > 6 && covered() > .997)) { T(bsod, gap); return; }
        T(step, gap);
      }
      T(step, 900);
    });

    /* ---------- 2. Soul Lost ---------- */
    function bsod() {
      if (dead) return;
      stage = 'bsod';
      var C = 640, R = 400, CW = 8, CH = 16;
      var c2 = canvas(C, R), g = c2.getContext('2d');
      var BLUE = '#0000aa', WHITE = '#ffffff', GREY = '#aaaaaa';
      var FONT = '14px "Px437 IBM VGA 8x16", "Perfect DOS VGA 437", "Lucida Console", "Courier New", monospace';
      g.fillStyle = BLUE; g.fillRect(0, 0, C, R);
      function cell(ch, col, row, fg, bgc) {
        if (bgc) { g.fillStyle = bgc; g.fillRect(col * CW, row * CH, CW, CH); }
        if (ch !== ' ') { g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(ch, col * CW + CW / 2, row * CH + CH / 2 + 1); }
      }
      function line(s, col, row, fg, bgc) { for (var i = 0; i < s.length; i++) cell(s[i], col + i, row, fg, bgc); }
      function wrap(s, n, indent) {
        var out = [], cur = '';
        s.split(' ').forEach(function (w) {
          if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = indent + w; }
          else cur = cur ? cur + ' ' + w : w;
        });
        out.push(cur);
        return out;
      }
      /* Genesis 3:19, Avot 3:1, Bhagavad Gita 2:22 */
      var paras = [
        ['', 'No error has occurred. A fatal exception 03 has occurred at GEN:0003:0019 in VXD AVOT(03) + 00000301 (BG 02:22). The current soul will be terminated.'],
        ['*  ', 'To be reborn: have children, be eaten, or be stunned by the archons while ascending past the firmament to return to the birth window.'],
        ['*  ', 'If you do this, you will lose most memories, except those stored below consciousness.']
      ];
      var rows = [];
      paras.forEach(function (p, i) {
        if (i) rows.push('');
        wrap(p[0] + p[1], 70, p[0] ? '   ' : '').forEach(function (l) { rows.push(l); });
      });
      var title = ' Soul Lost ', top = 7, left = 5;
      line(title, Math.round((80 - title.length) / 2), top, BLUE, GREY);
      rows.forEach(function (l, i) { line(l, left, top + 2 + i, WHITE); });
      var prompt = 'Press any key to be reborn ', prow = top + 2 + rows.length + 2, pcol = Math.round((80 - prompt.length - 1) / 2);
      line(prompt, pcol, prow, WHITE);
      /* snap every pixel to blue, grey or white */
      var d = g.getImageData(0, 0, C, R), p = d.data, pal = [[0, 0, 170], [170, 170, 170], [255, 255, 255]];
      for (var i = 0; i < p.length; i += 4) {
        var best = 0, bd = 1e9;
        for (var k = 0; k < 3; k++) {
          var q = pal[k], dd = (p[i] - q[0]) * (p[i] - q[0]) + (p[i + 1] - q[1]) * (p[i + 1] - q[1]) + (p[i + 2] - q[2]) * (p[i + 2] - q[2]);
          if (dd < bd) { bd = dd; best = k; }
        }
        p[i] = pal[best][0]; p[i + 1] = pal[best][1]; p[i + 2] = pal[best][2]; p[i + 3] = 255;
      }
      g.putImageData(d, 0, 0);
      swap(c2);
      var on = true, cx = (pcol + prompt.length) * CW, cy = prow * CH;
      (function blink() {
        if (dead || stage !== 'bsod') return;
        g.fillStyle = on ? WHITE : BLUE; g.fillRect(cx, cy + 12, CW, 2);
        on = !on; T(blink, 530);
      })();
      T(function () {
        keyHandler = boot;
        c2.addEventListener('pointerdown', boot);
      }, 700);
    }

    /* ---------- 3. boot, then mycelium ---------- */
    function boot() {
      if (dead || stage === 'boot') return;
      stage = 'boot'; keyHandler = null;
      var BW = 320, BH = 200;
      var c3 = canvas(BW, BH), g = c3.getContext('2d');
      g.imageSmoothingEnabled = false;
      var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      /* sky: a dithered gradient with a few clouds */
      var img = g.createImageData(BW, BH), px = img.data;
      var clouds = [];
      for (var k = 0; k < 9; k++) clouds.push([rnd(0, BW), rnd(10, 150), rnd(14, 34), rnd(5, 10)]);
      for (var y = 0; y < BH; y++) for (var x = 0; x < BW; x++) {
        var t = y / BH, th = BAYER[(y & 3) * 4 + (x & 3)] / 16;
        var cl = 0;
        clouds.forEach(function (c) { var u = (x - c[0]) / c[2], v = (y - c[1]) / c[3], r = u * u + v * v; if (r < 1) cl = Math.max(cl, 1 - r); });
        var i4 = (y * BW + x) * 4, col;
        if (cl > .55 || (cl > .25 && th < (cl - .25) / .3)) col = cl > .8 ? [255, 255, 255] : [214, 230, 247];
        else col = t * 3 % 1 > th ? [[56, 116, 206], [86, 146, 222], [118, 172, 234], [150, 196, 242]][Math.min(3, Math.floor(t * 3) + 1)] : [[56, 116, 206], [86, 146, 222], [118, 172, 234], [150, 196, 242]][Math.min(3, Math.floor(t * 3))];
        px[i4] = col[0]; px[i4 + 1] = col[1]; px[i4 + 2] = col[2]; px[i4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      /* the mark: a mushroom cap in four waving colours, like a flag in the wind */
      var mx = 78, my = 58, CAP = [[226, 48, 32], [64, 168, 48], [40, 84, 214], [246, 196, 24]];
      var mark = g.getImageData(0, 0, BW, BH), mp = mark.data;
      function put(x, y, c) { if (x < 0 || y < 0 || x >= BW || y >= BH) return; var i = (y * BW + x) * 4; mp[i] = c[0]; mp[i + 1] = c[1]; mp[i + 2] = c[2]; }
      for (var yy = -22; yy <= 0; yy++) for (var xx = -30; xx <= 30; xx++) {
        var e = (xx * xx) / 900 + (yy * yy) / 484;
        if (e > 1) continue;
        var wave = Math.sin((xx + 30) / 6) * 2, q = (xx + Math.sin((yy + 22) / 5) * 2 > 0 ? 1 : 0) + (yy + wave > -11 ? 2 : 0);
        var edge = e > .86;
        put(mx + xx, my + yy, edge ? [16, 16, 16] : CAP[q]);
        if (!edge && ((xx + 31) % 4 === 0) && Math.abs(xx) > 2 && Math.abs(yy + wave + 11) > 1) put(mx + xx, my + yy, [255, 255, 255]);
      }
      for (var sy = 1; sy <= 26; sy++) for (var sx = -6; sx <= 6; sx++) {
        var w2 = 5 + Math.round(sy / 12);
        if (Math.abs(sx) > w2) continue;
        put(mx + sx + Math.round(Math.sin(sy / 5)), my + sy, Math.abs(sx) === w2 ? [16, 16, 16] : [238, 226, 198]);
      }
      g.putImageData(mark, 0, 0);
      g.fillStyle = '#111';
      pixText(g, 'Myceliation', 114, 40, 'bold 11px Arial, Helvetica, sans-serif', '#111111', 'left');
      var endX = pixText(g, 'Saprophyte', 112, 52, 'bold italic 24px "Franklin Gothic Medium", Arial, Helvetica, sans-serif', '#111111', 'left');
      pixText(g, '98', Math.min(endX + 3, BW - 30), 50, 'bold italic 24px Arial, Helvetica, sans-serif', '#d8461b', 'left');
      swap(c3);

      var BAR = BH - 10, t0 = performance.now();
      var base = g.getImageData(0, 0, BW, BH);
      /* hyphal field */
      var N = BW * BH, own = new Uint8Array(N), filled = 0, tips = [], HYPHA = [[240, 234, 220], [226, 218, 198], [250, 246, 236]];
      var field = g.getImageData(0, 0, BW, BH), fp = field.data;
      function mark2(x, y) {
        var i = y * BW + x;
        if (own[i]) return false;
        own[i] = 1; filled++;
        var c = HYPHA[(x * 7 + y * 13) % 3], j = i * 4;
        fp[j] = c[0]; fp[j + 1] = c[1]; fp[j + 2] = c[2];
        return true;
      }
      function band(now) {
        var s = (now - t0) / 6;
        for (var x = 0; x < BW; x++) {
          var h = ((x + s) % 64) / 64, col = h < .5 ? [40, 84, 214] : [122, 168, 238];
          if (((x + s) % 64) < 3 || Math.abs(((x + s) % 64) - 32) < 1.5) col = [255, 255, 255];
          for (var y = BAR; y < BAR + 4; y++) { var j = (y * BW + x) * 4; if (own[y * BW + x]) continue; fp[j] = col[0]; fp[j + 1] = col[1]; fp[j + 2] = col[2]; }
        }
      }
      var steps = 40, growing = false, GROW = 45000, ended = false;
      function seed() {
        for (var k = 0; k < 14; k++) tips.push({ x: rnd(4, BW - 4), y: BAR - 1, a: -Math.PI / 2 + rnd(-.9, .9) });
      }
      function reseed(n) {
        for (var k = 0; k < n; k++) {
          var x = Math.floor(rnd(0, BW)), y = Math.floor(rnd(0, BH)), tries = 0;
          while (tries++ < 40 && own[y * BW + x]) { x = Math.floor(rnd(0, BW)); y = Math.floor(rnd(0, BH)); }
          /* walk to the nearest hypha so new growth always branches off an old one */
          var a = rnd(0, Math.PI * 2), fx = x, fy = y, hops = 0;
          while (hops++ < 60) {
            fx += Math.cos(a); fy += Math.sin(a);
            var ix = Math.round(fx), iy = Math.round(fy);
            if (ix < 0 || iy < 0 || ix >= BW || iy >= BH) break;
            if (own[iy * BW + ix]) { tips.push({ x: ix, y: iy, a: a + Math.PI + rnd(-.4, .4), free: 2 }); break; }
          }
        }
      }
      function grow(n) {
        for (var s = 0; s < n && tips.length; s++) {
          var k = Math.floor(Math.random() * tips.length), tp = tips[k];
          tp.a += rnd(-.28, .28);
          tp.x += Math.cos(tp.a); tp.y += Math.sin(tp.a);
          var ix = Math.round(tp.x), iy = Math.round(tp.y);
          if (ix < 0 || iy < 0 || ix >= BW || iy >= BH) { tips.splice(k, 1); continue; }
          if (!mark2(ix, iy)) {
            if (tp.free > 0) { tp.free--; continue; }
            tips.splice(k, 1); continue;
          }
          if (Math.random() < .045 && tips.length < 2500) tips.push({ x: tp.x, y: tp.y, a: tp.a + (Math.random() < .5 ? -1 : 1) * rnd(.5, 1.1) });
        }
      }
      function dilate() {
        var add = [];
        for (var y = 0; y < BH; y++) for (var x = 0; x < BW; x++) {
          var i = y * BW + x;
          if (own[i]) continue;
          if ((x > 0 && own[i - 1]) || (x < BW - 1 && own[i + 1]) || (y > 0 && own[i - BW]) || (y < BH - 1 && own[i + BW])) add.push(i);
        }
        add.forEach(function (i) { mark2(i % BW, (i / BW) | 0); });
        return add.length;
      }
      function frame(now) {
        if (dead) return;
        var t = now - t0;
        band(now);
        if (t > 3000) {
          if (!growing) { growing = true; seed(); }
          var gt = t - 3000, target = Math.pow(Math.min(1, gt / GROW), 1.5), have = filled / N;
          steps = have < target ? Math.min(60000, steps * 1.12 + 10) : Math.max(20, steps * .9);
          if (tips.length < 30) reseed(30);
          if (!ended && (have > .985 || gt > GROW + 2500)) ended = true;
          if (ended) { if (dilate() === 0) { white(); return; } }
          else grow(Math.round(steps));
        }
        g.putImageData(field, 0, 0);
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }

    /* ---------- 4. one white frame ---------- */
    function white() {
      if (dead) return;
      var c4 = canvas(4, 4), g = c4.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4);
      swap(c4);
      raf = requestAnimationFrame(function () { raf = requestAnimationFrame(finish); });
    }

    return { remove: cleanup };
  }

  window.MYC_COMPOST98 = { run: run };
})();
