/* nokia: the whole site as the menu system of a late-1990s candybar handset ("SPORIA 3310-ish").
   An 84x48 LCD drawn with a built-in 5x7 bitmap font on a canvas, a working keypad, snake. Original code and art. License: VPL. */
MYC.register('nokia', {
  label: 'sporia',
  title: 'SPORIA 3310-ish',
  docTitle: 'myceliation: SPORIA 3310-ish',
  saverMs: 25000,   /* idle seconds before the screensaver */
  backMs: 70000,    /* menu seconds before the phone gives up and goes back to idle */
  destroy: function () { if (this._d) { try { this._d(); } catch (e) {} this._d = null; } },
  render: function (app, H, M) {
    var self = this, W = 84, HT = 48;
    var tos = [], alive = true;

    /* ---------- 5x7 bitmap font, ASCII 32..126, five column bytes per glyph, low bit at the top ---------- */
    var FONT = ('0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0005030000 001C224100 0041221C00 14083E0814 08083E0808 0050300000 0808080808 0060600000 2010080402 ' +
      '3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 ' +
      '324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E ' +
      '7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543 007F414100 0204081020 0041417F00 0402010204 4040404040 ' +
      '0001020400 2054545478 7F48444438 3844444420 384444487F 3854545418 087E090102 0C5252523E 7F08040478 00447D4000 2040443D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438 ' +
      '7C14141408 081414187C 7C08040408 4854545420 043F444020 3C4040207C 1C2040201C 3C4030403C 4428102844 0C5050503C 4464544C44 0008364100 00007F0000 0041360800 0804081008').split(' ').map(function (t) {
      var r = []; for (var i = 0; i < 10; i += 2) r.push(parseInt(t.substr(i, 2), 16)); return r;
    });

    /* ---------- the LCD: a 1-bit framebuffer flushed to a canvas ---------- */
    var fb = new Uint8Array(W * HT), cx0 = 0, cx1 = W;
    function px(x, y, v) { if (x < cx0 || x >= cx1 || y < 0 || y >= HT) return; fb[y * W + x] = v; }
    function rect(x, y, w, h, v) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) px(x + i, y + j, v); }
    function clear(v) { fb.fill(v || 0); }
    function hline(y, v) { rect(0, y, W, 1, v == null ? 1 : v); }
    function glyph(ch, x, y, s, v) {
      var c = ch.charCodeAt(0) - 32; if (c < 0 || c > 94) c = 31;
      var g = FONT[c];
      for (var col = 0; col < 5; col++) for (var r = 0; r < 7; r++) if ((g[col] >> r) & 1) rect(x + col * s, y + r * s, s, s, v);
    }
    function tw(str, s) { s = s || 1; return str.length * 6 * s - s; }
    function text(str, x, y, v, s) { s = s || 1; str = String(str); for (var i = 0; i < str.length; i++) { glyph(str[i], x, y, s, v == null ? 1 : v); x += 6 * s; } return x; }
    function ctext(str, y, v, s) { text(str, Math.round((W - tw(str, s)) / 2), y, v, s); }
    function bmp(rows, x, y) { for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) if (rows[j][i] === '#') px(x + i, y + j, 1); }
    function ascii(s) {
      return String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\n]/g, '?');
    }
    function wrap(s, n) {
      var out = [];
      ascii(s).split('\n').forEach(function (par) {
        var line = '';
        par.split(' ').forEach(function (w) {
          while (w.length > n) { if (line) { out.push(line); line = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
          if (!line) line = w; else if ((line + ' ' + w).length <= n) line += ' ' + w; else { out.push(line); line = w; }
        });
        out.push(line);
      });
      return out;
    }
    function softkey(s) { if (s) ctext(s, 40); }

    /* ---------- DOM ---------- */
    var KEYS = [['1', '.,?'], ['2', 'abc'], ['3', 'def'], ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'], ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'], ['*', '+'], ['0', '_'], ['#', 'Abc']];
    app.innerHTML =
      '<div class="nk-stage"><div class="nk-phone" role="group" aria-label="SPORIA 3310-ish mobile phone">' +
      '<div class="nk-top"><i class="nk-speaker"></i><b class="nk-brand">SPORIA</b></div>' +
      '<div class="nk-bezel"><div class="nk-lcd"><canvas class="nk-screen" width="84" height="48" role="img" aria-label="Phone screen"></canvas></div></div>' +
      '<div class="nk-model">3310-ish</div>' +
      '<div class="nk-nav"><button type="button" class="nk-c" data-k="c" aria-label="C, back" tabindex="-1">C</button>' +
      '<button type="button" class="nk-navi" data-k="sel" aria-label="Menu or select" tabindex="-1">Menu</button>' +
      '<div class="nk-ud"><button type="button" data-k="up" aria-label="Scroll up" tabindex="-1">&#9650;</button><button type="button" data-k="down" aria-label="Scroll down" tabindex="-1">&#9660;</button></div></div>' +
      '<div class="nk-pad">' + KEYS.map(function (k) { return '<button type="button" class="nk-key" data-k="' + k[0] + '" aria-label="' + k[0] + '" tabindex="-1"><b>' + k[0] + '</b><small>' + k[1] + '</small></button>'; }).join('') + '</div>' +
      '</div><p class="nk-note">Keyboard: arrow keys scroll, Enter is Menu or Select, Backspace or Escape is C, 0-9 * # are the number keys. In Snake, steer with the arrows or 2, 4, 6 and 8, or swipe on the screen. The phone cannot place calls.</p>' +
      '<div class="nk-sr" aria-live="polite"></div></div>';
    var phone = app.querySelector('.nk-phone'), lcd = app.querySelector('.nk-lcd'), canvas = app.querySelector('.nk-screen'), sr = app.querySelector('.nk-sr');
    var ctx = canvas.getContext('2d'), img = ctx.createImageData(W, HT);
    var BG = [160, 181, 141], INK = [28, 38, 26];

    /* ---------- settings and stored state ---------- */
    var PROFILES = [
      { n: 'General', keys: 1, ring: 1, vib: 0 }, { n: 'Silent', keys: 0, ring: 0, vib: 0 }, { n: 'Meeting', keys: 0, ring: 0, vib: 1 },
      { n: 'Outdoor', keys: 1, ring: 1, vib: 0, loud: 1 }, { n: 'Pager', keys: 0, ring: 0, vib: 1 }
    ];
    var DEF = { tones: true, contrast: 4, ring: 0, profile: 0, lang: 0 };
    function loadSet() { var s = M.store.get('nokia-set', null) || {}, o = {}; for (var k in DEF) o[k] = s[k] == null ? DEF[k] : s[k]; return o; }
    var S = loadSet();
    function saveSet() { M.store.set('nokia-set', S); }
    function prof() { return PROFILES[S.profile] || PROFILES[0]; }
    function keyOK() { return S.tones && prof().keys; }

    function flush() {
      var t = .45 + .55 * (S.contrast - 1) / 6, d = img.data;
      var ir = BG[0] + (INK[0] - BG[0]) * t, ig = BG[1] + (INK[1] - BG[1]) * t, ib = BG[2] + (INK[2] - BG[2]) * t;
      for (var i = 0; i < fb.length; i++) {
        var o = i * 4;
        if (fb[i]) { d[o] = ir; d[o + 1] = ig; d[o + 2] = ib; } else { d[o] = BG[0]; d[o + 1] = BG[1]; d[o + 2] = BG[2]; }
        d[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }

    /* ---------- sound: square-wave beeps and monophonic jingles (all original, except Greensleeves, which is traditional) ---------- */
    var AC = window.AudioContext || window.webkitAudioContext, actx = null, ring = null;
    function audio() { if (!actx && AC) { try { actx = new AC(); } catch (e) { actx = null; } } if (actx && actx.state === 'suspended') { try { actx.resume(); } catch (e) {} } return actx; }
    function beep(freq, ms, gain) {
      if (!keyOK()) return;
      var a = audio(); if (!a) return;
      try {
        var o = a.createOscillator(), g = a.createGain(), t = a.currentTime, vol = (gain || .035) * (prof().loud ? 1.8 : 1);
        o.type = 'square'; o.frequency.value = freq;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.setValueAtTime(vol, t + ms / 1000 - .01); g.gain.linearRampToValueAtTime(0, t + ms / 1000);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + ms / 1000 + .02);
      } catch (e) {}
    }
    var JINGLES = [
      ['Spore Drop', 150, 'E5:.5 G5:.5 B5:.5 E6:1 B5:.5 G5:.5 E5:1 r:.5 D5:.5 F#5:.5 A5:1.5'],
      ['Hyphae', 160, 'C4:.5 E4:.5 G4:.5 C5:.5 E5:.5 G4:.5 A4:.5 C5:.5 F5:1 E5:.5 C5:.5 D5:2'],
      ['Damp Cellar', 110, 'A3:1 A3:.5 C4:.5 E4:1 D4:.5 C4:.5 B3:2 r:.5 E3:1 G3:1 A3:2'],
      ['Compost Waltz', 170, 'D5:1 F#5:1 A5:1 A5:2 G5:1 F#5:1 E5:1 D5:2 E5:1 F#5:1 G5:1 A5:3'],
      ['Gentle Rot', 130, 'G5:.25 r:.25 G5:.25 r:.25 G5:.25 r:.75 D5:.5 G5:.5 B5:.5 D6:1.5'],
      ['Greensleeves', 175, 'A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:3']
    ];
    var NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    function freqOf(n) { var m = /^([A-G])(#?)(\d)$/.exec(n); if (!m) return 0; var midi = 12 * (+m[3] + 1) + NOTES[m[1]] + (m[2] ? 1 : 0); return 440 * Math.pow(2, (midi - 69) / 12); }
    function stopRing() { if (ring) { try { ring.stop(); ring.disconnect(); } catch (e) {} ring = null; } }
    function playJingle(i) {
      stopRing();
      if (!prof().ring) return;
      var a = audio(); if (!a) return;
      try {
        var j = JINGLES[i], beat = 60 / j[1], o = a.createOscillator(), g = a.createGain(), t = a.currentTime + .03, vol = prof().loud ? .07 : .04;
        o.type = 'square'; g.gain.value = 0;
        j[2].split(' ').forEach(function (n) {
          var p = n.split(':'), d = parseFloat(p[1]) * beat, f = freqOf(p[0]);
          if (f) { o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(0, t + d * .88); }
          t += d;
        });
        o.connect(g); g.connect(a.destination); o.start(); o.stop(t + .05); ring = o;
      } catch (e) {}
    }

    /* ---------- screens ---------- */
    var stack = [], popupS = null, saver = null, lastKey = Date.now(), litUntil = 0, lastT = Date.now(), srLast = '';
    function cur() { return stack[stack.length - 1]; }
    function push(s) { stack.push(s); if (s.enter) s.enter(); }
    function back() { if (stack.length > 1) { var s = stack.pop(); if (s.leave) s.leave(); if (cur().enter) cur().enter(true); } }
    function home() { while (stack.length > 1) { var s = stack.pop(); if (s.leave) s.leave(); } }
    function popup(lines, ms, then) { popupS = { lines: lines, until: Date.now() + (ms || 2200), then: then }; }
    function say(t) { if (t !== srLast) { srLast = t; sr.textContent = t; } }
    function later(fn, ms) { var id = setTimeout(function () { tos = tos.filter(function (x) { return x !== id; }); fn(); }, ms); tos.push(id); return id; }
    function buzz() { phone.classList.remove('nk-buzz'); void phone.offsetWidth; phone.classList.add('nk-buzz'); later(function () { phone.classList.remove('nk-buzz'); }, 400); }
    function safeUrl(u) { u = String(u || '').trim(); if (!u) return null; if (/^https?:\/\//i.test(u)) return u; if (/^[a-z][a-z0-9+.-]*:/i.test(u) || /^\/\//.test(u)) return null; return u; }
    function openUrl(url) { var u = safeUrl(url); if (!u) { popup(['No signal.', '(Bad address.)'], 1800); return; } popup(['Calling...'], 900); try { window.open(u, '_blank', 'noopener'); } catch (e) {} }

    function drawHeader(title) { text(ascii(title).slice(0, 14), 1, 0); hline(7); }
    function scrollbar(n, top, rows) {
      if (n <= rows) return;
      rect(83, 8, 1, 32, 0); for (var y = 8; y < 40; y += 2) px(83, y, 1);
      var th = Math.max(4, Math.round(32 * rows / n)), ty = 8 + Math.round((32 - th) * top / (n - rows));
      rect(82, ty, 2, th, 1);
    }

    /* a scrolling menu: o = { title, items:[{ t, f }], num, label, idx, onMove, keep } */
    function listScreen(o) {
      var s = { idx: o.idx || 0, top: 0, mq: 0, keep: o.keep, o: o };
      function items() { return typeof o.items === 'function' ? o.items() : o.items; }
      function move(d) {
        var n = items().length; if (!n) return;
        s.idx = (s.idx + d + n) % n; s.mq = 0;
        if (o.onMove) o.onMove(s.idx, items()[s.idx]);
      }
      s.enter = function () { if (o.onMove && items().length) o.onMove(s.idx, items()[s.idx]); };
      s.leave = function () { if (o.onLeave) o.onLeave(); };
      s.key = function (k) {
        var it = items();
        if (k === 'up') move(-1); else if (k === 'down') move(1);
        else if (k === 'sel') { if (it[s.idx] && it[s.idx].f) it[s.idx].f(s.idx); }
        else if (k === 'c') { if (o.onBack) o.onBack(); back(); }
        else if (o.num && /^[1-9]$/.test(k) && it[+k - 1]) { s.idx = +k - 1; if (it[s.idx].f) it[s.idx].f(s.idx); }
      };
      s.tick = function (dt) { s.mq += dt; };
      s.draw = function () {
        var it = items(), n = it.length;
        clear(); drawHeader(o.title);
        if (s.idx < s.top) s.top = s.idx; if (s.idx > s.top + 3) s.top = s.idx - 3;
        var avail = n > 4 ? 79 : 82;
        for (var r = 0; r < 4 && s.top + r < n; r++) {
          var i = s.top + r, y = 8 + r * 8, lab = ascii((o.num ? (i + 1) + ' ' : '') + (typeof it[i].t === 'function' ? it[i].t() : it[i].t)), sel = i === s.idx;
          if (sel) rect(0, y, avail + 1, 8, 1);
          cx0 = 1; cx1 = avail;
          var off = 0, over = tw(lab) - (avail - 2);
          if (sel && over > 0) { off = Math.floor(Math.max(0, s.mq - 900) / 45); if (off > over + 12) { s.mq = 0; off = 0; } else if (off > over) off = over; }
          text(lab, 2 - off, y + 1, sel ? 0 : 1);
          cx0 = 0; cx1 = W;
        }
        scrollbar(n, s.top, 4);
        softkey(typeof o.label === 'function' ? o.label(s.idx) : (o.label || 'Select'));
        if (it[s.idx]) say(o.title + ', ' + (typeof it[s.idx].t === 'function' ? it[s.idx].t() : it[s.idx].t));
      };
      return s;
    }
    /* a pick-one list with the current choice preselected */
    function choiceScreen(title, opts, cur0, pick, onMove) {
      return listScreen({ title: title, idx: cur0, items: opts.map(function (t, i) { return { t: (i === cur0 ? '*' : '') + t, f: function () { pick(i); } }; }), onMove: onMove });
    }

    /* a reading screen: lines scroll one at a time */
    function reader(o) {
      var s = { top: 0, o: o };
      s.key = function (k) {
        var max = Math.max(0, o.lines.length - 4);
        if (k === 'up' || k === '2') s.top = Math.max(0, s.top - 1);
        else if (k === 'down' || k === '8') s.top = Math.min(max, s.top + 1);
        else if (k === 'sel') { if (o.onSel) o.onSel(s); }
        else if (k === 'c') back();
      };
      s.draw = function () {
        clear(); var title = typeof o.title === 'function' ? o.title(s.top) : o.title; drawHeader(title);
        for (var r = 0; r < 4 && s.top + r < o.lines.length; r++) text(o.lines[s.top + r], 1, 9 + r * 8);
        scrollbar(o.lines.length, s.top, 4);
        var lab = typeof o.label === 'function' ? o.label() : o.label; softkey(lab == null ? 'Back' : lab);
        say(title + ': ' + o.lines.slice(s.top, s.top + 4).join(' '));
      };
      return s;
    }

    /* ---------- idle screen and screensaver ---------- */
    var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    var sig = 4, sigAt = 0;
    var ENV = ['#########', '##.....##', '#.#...#.#', '#..#.#..#', '#...#...#', '#########'];
    var BELL = ['...#...', '..###..', '..###..', '.#####.', '#######', '...#...'];

    function logKey(l) { return l.date + '|' + String(l.text).slice(0, 24); }
    function readSet() { return M.store.get('nokia-read', []); }
    function unread() { var r = readSet(); return H.log.filter(function (l) { return r.indexOf(logKey(l)) < 0; }); }
    function markRead(l) { var r = readSet(), k = logKey(l); if (r.indexOf(k) < 0) { r.push(k); M.store.set('nokia-read', r); } }

    var idle = {
      key: function (k) {
        if (k === 'sel') push(mainMenu());
        else if (k === 'up') push(phoneBook());
        else if (/^[0-9*#]$/.test(k)) push(dialScreen(k));
      },
      draw: function () {
        var d = new Date(), now = Date.now();
        clear();
        /* signal wanders a little, as signal does */
        if (now > sigAt) { sigAt = now + 9000 + Math.random() * 9000; sig = Math.max(2, Math.min(5, sig + (Math.random() < .5 ? -1 : 1))); }
        for (var i = 0; i < sig; i++) rect(1 + i * 3, 5 - i, 2, 2 + i, 1);
        if (unread().length && Math.floor(now / 600) % 2 === 0) bmp(ENV, 37, 0);
        if (!prof().ring) { bmp(BELL, 56, 0); if (!prof().vib) for (var q = 0; q < 7; q++) px(56 + q, 6 - q, 1); }
        rect(72, 0, 10, 7, 1); rect(73, 1, 8, 5, 0); rect(82, 2, 1, 3, 1); rect(74, 2, 2, 3, 1); rect(77, 2, 2, 3, 1);
        ctext(ascii(H.site.name).toLowerCase(), 9);
        var hm = p2(d.getHours()) + (Math.floor(now / 1000) % 2 ? ' ' : ':') + p2(d.getMinutes());
        ctext(hm, 18, 1, 2);
        var ds = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONS[d.getMonth()];
        ctext(prof().n !== 'General' ? prof().n : ds, 33);
        softkey('Menu');
        say(H.site.name + ', ' + hm.replace(' ', ':') + ', ' + ds + (unread().length ? ', new message' : ''));
      }
    };
    stack.push(idle);

    var hy = null;
    function startSaver() {
      hy = { layer: new Uint8Array(W * HT), w: [], n: 0 };
      for (var i = 0; i < 3; i++) hy.w.push({ x: 8 + Math.random() * 68, y: 6 + Math.random() * 34, a: Math.random() * 6.28 });
      saver = hy;
    }
    function drawSaver() {
      var s = saver, L = s.layer;
      for (var step = 0; step < 2; step++) s.w.forEach(function (w, i) {
        w.a += (Math.random() - .5) * .9; w.x += Math.cos(w.a); w.y += Math.sin(w.a);
        if (w.x < 0 || w.x >= W || w.y < 0 || w.y >= HT - 1) { w.a += 3.14; w.x = Math.max(0, Math.min(W - 1, w.x)); w.y = Math.max(0, Math.min(HT - 2, w.y)); }
        var ix = w.x | 0, iy = w.y | 0;
        if (!L[iy * W + ix]) { L[iy * W + ix] = 1; s.n++; }
        if (Math.random() < .012 && s.w.length < 14) s.w.push({ x: w.x, y: w.y, a: w.a + (Math.random() < .5 ? 1 : -1) * 1.1 });
      });
      if (s.n > 520) { s.layer = new Uint8Array(W * HT); s.n = 0; s.w = s.w.slice(0, 3); }
      fb.set(s.layer);
      var d = new Date(), hm = p2(d.getHours()) + ':' + p2(d.getMinutes()), bx = Math.round((W - tw(hm)) / 2) - 3;
      rect(bx, 39, tw(hm) + 6, 9, 0); rect(bx, 39, tw(hm) + 6, 1, 1); rect(bx, 47, tw(hm) + 6, 1, 1); rect(bx, 39, 1, 9, 1); rect(bx + tw(hm) + 5, 39, 1, 9, 1);
      text(hm, bx + 3, 40);
      say('Screensaver');
    }

    /* ---------- menus ---------- */
    function mainMenu() {
      return listScreen({ title: 'Menu', num: true, items: [
        { t: 'Phone book', f: function () { push(phoneBook()); } },
        { t: function () { var u = unread().length; return u ? 'Messages (' + u + ')' : 'Messages'; }, f: function () { push(messagesMenu()); } },
        { t: 'Call register', f: function () { push(callRegister()); } },
        { t: 'Games', f: function () { push(gamesMenu()); } },
        { t: 'Settings', f: function () { push(settingsMenu()); } },
        { t: 'Profiles', f: function () { push(profilesMenu()); } },
        { t: 'Horoscope', f: function () { push(horoscope()); } },
        { t: 'Web', f: function () { push(webMenu()); } }
      ] });
    }

    function worksSorted() { return H.works.slice().sort(function (a, b) { return a.title.localeCompare(b.title); }); }
    function phoneBook() {
      var ws = worksSorted();
      return listScreen({ title: 'Names', label: 'View', items: ws.map(function (w) { return { t: w.title, f: function () { push(workDetail(w)); } }; }) });
    }
    function workDetail(w) {
      var lines = wrap(w.title, 13).concat(['', 'Status: ' + w.status, 'Kind: ' + w.kind, 'Year: ' + w.year, ''], wrap(w.blurb, 13));
      if (w.more) lines = lines.concat([''], wrap(w.more, 13));
      if (w.tags && w.tags.length) lines = lines.concat(['', 'Tags:'], wrap(w.tags.join(', '), 13));
      var url = safeUrl(M.href(w));
      return reader({ title: ascii(w.title), lines: lines, label: url ? 'Call' : 'Back', onSel: function () { if (url) openUrl(url); else back(); } });
    }

    function linkDetail(title, blurb, url) {
      var lines = wrap(title, 13).concat(blurb ? [''].concat(wrap(blurb, 13)) : []);
      return reader({ title: ascii(title), lines: lines, label: 'Call', onSel: function () { openUrl(url); } });
    }
    function linkList(title, arr) {
      return listScreen({ title: title, label: 'View', items: arr.map(function (l) { return { t: l.title, f: function () { push(linkDetail(l.title, l.blurb, l.url)); } }; }) });
    }
    function callRegister() {
      return listScreen({ title: 'Call register', num: true, items: [
        { t: 'Dialled calls', f: function () { push(linkList('Dialled', H.links)); } },
        { t: 'Missed calls', f: function () { push(linkList('Missed', H.elsewhere || [])); } },
        { t: 'Received calls', f: function () { push(linkList('Received', (H.ring && H.ring.members) || [])); } },
        { t: 'Call timers', f: function () { push(reader({ title: 'Call timers', lines: wrap('Last call: 0:00:00\nAll calls: 0:00:00\nSignal: sometimes\nBilling: none', 13) })); } }
      ] });
    }

    /* messages: the site log as SMS, 160 characters a page */
    function smsPages(text) {
      var out = [], t = ascii(text).replace(/\s+/g, ' ').trim();
      while (t.length > 160) { var cut = t.lastIndexOf(' ', 160); if (cut < 40) cut = 160; out.push(t.slice(0, cut)); t = t.slice(cut).trim(); }
      out.push(t); return out;
    }
    function messagesMenu() {
      return listScreen({ title: 'Messages', num: true, items: [
        { t: function () { var u = unread().length; return u ? 'Inbox (' + u + ')' : 'Inbox'; }, f: function () { push(inbox()); } },
        { t: 'Write message', f: function () { push(writeScreen()); } },
        { t: 'Outbox', f: function () { popup(['Empty.', 'Nothing leaves', 'this phone.'], 2600); } }
      ] });
    }
    function inbox() {
      return listScreen({ title: 'Inbox', label: 'Read', items: function () {
        var r = readSet();
        return H.log.map(function (l) { var new_ = r.indexOf(logKey(l)) < 0; return { t: (new_ ? '*' : '') + ascii(l.text), f: function () { markRead(l); push(smsView(l)); } }; });
      } });
    }
    function smsView(l) {
      var pages = smsPages(l.text), lines = [], pageOf = [];
      pages.forEach(function (p, pi) {
        var ls = (pi === 0 ? [ascii(l.date), ''] : []).concat(wrap(p, 13));
        ls.forEach(function (x) { lines.push(x); pageOf.push(pi); });
        if (pi < pages.length - 1) { lines.push('--more--'); pageOf.push(pi); }
      });
      return reader({ title: function (top) { return 'Msg ' + (pageOf[top] + 1) + '/' + pages.length; }, lines: lines, label: 'Back', onSel: function () { back(); } });
    }

    /* multi-tap text entry. It cannot send anything. */
    var MT = { '1': ".,?!'1", '2': 'abc2', '3': 'def3', '4': 'ghi4', '5': 'jkl5', '6': 'mno6', '7': 'pqrs7', '8': 'tuv8', '9': 'wxyz9', '0': ' 0', '*': '*+-=' };
    function writeScreen() {
      var txt = '', last = null, lastAt = 0, caps = true, sending = 0;
      var s = { keep: true };
      function upper() { if (!caps) return false; if (!txt) return true; var t = txt.replace(/ +$/, ''); return t === '' || /[.!?]$/.test(t) && /\s$/.test(txt); }
      s.key = function (k) {
        var now = Date.now();
        if (sending) return;
        if (MT[k]) {
          if (txt.length >= 160 && !(last === k && now - lastAt < 900)) return;
          var set = MT[k], ch;
          if (last === k && now - lastAt < 900 && txt.length) {
            var cyc = (s.idx + 1) % set.length; s.idx = cyc; ch = set[cyc];
            txt = txt.slice(0, -1) + (s.capNow ? ch.toUpperCase() : ch);
          } else { s.idx = 0; ch = set[0]; s.capNow = upper(); txt += s.capNow ? ch.toUpperCase() : ch; }
          last = k; lastAt = now;
        } else if (k === '#') { caps = !caps; last = null; }
        else if (k === 'c') { last = null; if (txt) txt = txt.slice(0, -1); else back(); }
        else if (k === 'sel') {
          if (!txt) { popup(['Write something', 'first.'], 1600); return; }
          sending = Date.now() + 1800;
          later(function () { sending = 0; popup(['Not sent.', 'No network here.', 'Real mail:', ascii(H.site.contact && H.site.contact.email || 'see Contact')], 4200); }, 1800);
        } else last = null;
      };
      s.draw = function () {
        clear(); text(caps ? 'Abc' : 'abc', 1, 0); var left = String(160 - txt.length); text(left, W - tw(left) - 1, 0); hline(7);
        var lines = wrap(txt + '\u0001', 13).map(function (x) { return x.replace('\u0001', ''); });
        if (!lines.length) lines = [''];
        var vis = lines.slice(-4), blink = Math.floor(Date.now() / 450) % 2;
        vis.forEach(function (ln, i) { text(ln, 1, 9 + i * 8); });
        var ly = vis.length - 1;
        if (blink && !sending) { var cx = 1 + vis[ly].length * 6; if (cx > 78) { cx = 1; ly++; } if (ly < 4) rect(cx, 9 + ly * 8 + 7, 5, 1, 1); }
        if (sending) { rect(10, 14, 64, 20, 0); rect(10, 14, 64, 1, 1); rect(10, 33, 64, 1, 1); rect(10, 14, 1, 20, 1); rect(73, 14, 1, 20, 1); ctext('Sending' + Array(Math.floor(Date.now() / 300) % 4 + 1).join('.'), 21); }
        softkey(sending ? '' : 'Send');
        say('Write message, ' + txt);
      };
      return s;
    }

    /* settings, profiles, extras */
    function settingsMenu() {
      return listScreen({ title: 'Settings', num: true, items: [
        { t: 'Ringtone', f: function () { push(ringPicker()); } },
        { t: 'Contrast', f: function () { push(contrastScreen()); } },
        { t: 'Keypad tones', f: function () { push(choiceScreen('Keypad tones', ['Off', 'On'], S.tones ? 1 : 0, function (i) { S.tones = !!i; saveSet(); back(); popup(['Keypad tones', S.tones ? 'on' : 'off'], 1400); if (S.tones) beep(880, 60); }));} },
        { t: 'Language', f: function () { push(langPicker()); } },
        { t: 'Restore factory settings', f: function () { push(codeScreen()); } }
      ] });
    }
    function ringPicker() {
      var s = choiceScreen('Ringtone', JINGLES.map(function (j) { return j[0]; }), S.ring, function (i) { S.ring = i; saveSet(); stopRing(); back(); popup(['Ringtone saved.'], 1400); },
        function (i) { playJingle(i); });
      s.leave = function () { stopRing(); };
      return s;
    }
    function contrastScreen() {
      var old = S.contrast, s = {};
      s.key = function (k) {
        if (k === 'up' || k === 'right' || k === '6') S.contrast = Math.min(7, S.contrast + 1);
        else if (k === 'down' || k === 'left' || k === '4') S.contrast = Math.max(1, S.contrast - 1);
        else if (k === 'sel') { saveSet(); back(); }
        else if (k === 'c') { S.contrast = old; back(); }
      };
      s.draw = function () {
        clear(); drawHeader('Contrast');
        text('Level ' + S.contrast, 1, 12); text('Light', 1, 24); text('Dark', W - tw('Dark') - 1, 24);
        rect(2, 33, 80, 5, 1); rect(3, 34, 78, 3, 0); rect(3, 34, Math.round(78 * S.contrast / 7), 3, 1);
        softkey('OK'); say('Contrast level ' + S.contrast);
      };
      return s;
    }
    var LANGS = ['English', 'English (damp)', 'Spore', 'Latin (cellar)'];
    function langPicker() {
      return choiceScreen('Language', LANGS, S.lang, function (i) {
        S.lang = i; saveSet(); back();
        popup(i === 0 ? ['Language: English'] : ['Language set.', 'The menus still', 'say the same', 'thing.'], 2600);
      });
    }
    function codeScreen() {
      var code = '', s = {};
      s.key = function (k) {
        if (/^[0-9]$/.test(k) && code.length < 5) code += k;
        else if (k === 'c') { if (code) code = code.slice(0, -1); else back(); }
        else if (k === 'sel') {
          if (code.length < 5) return;
          if (code === '12345') {
            S = {}; for (var d in DEF) S[d] = DEF[d]; saveSet(); stopRing(); M.store.set('nokia-read', []); home();
            popup(['Settings restored.', 'Messages unread.', 'High score kept.', 'Some things are', 'not factory.'], 3600);
          } else { code = ''; popup(['Code error.', '(Try the one', 'every phone has.)'], 2400); }
        }
      };
      s.draw = function () {
        clear(); drawHeader('Security'); text('Enter code:', 1, 10);
        text(Array(code.length + 1).join('*'), 1, 22, 1, 2); rect(1 + code.length * 12, 36, 10, 1, 1);
        softkey('OK'); say('Enter security code');
      };
      return s;
    }
    function profilesMenu() {
      return choiceScreen('Profiles', PROFILES.map(function (p) { return p.n; }), S.profile, function (i) {
        S.profile = i; saveSet(); back(); popup([PROFILES[i].n, 'activated'], 1600);
        if (PROFILES[i].vib) buzz(); else beep(1046, 80);
      });
    }
    function horoscope() {
      var s = reader({ title: 'Horoscope', lines: [], label: 'Again', onSel: function () { fill(); } });
      function fill() { s.o.lines = ['Sign: Spore', 'Today:'].concat(wrap(M.fortune(), 13)); s.top = 0; }
      fill();
      return s;
    }
    function webMenu() {
      var names = M.visible().filter(function (n) { return n !== 'nokia'; });
      return listScreen({ title: 'WAP', label: 'Connect', items: names.map(function (n) {
        return { t: (M.skins[n].label || n), f: function () { popup(['Connecting...'], 700); later(function () { M.setView(n); }, 650); } };
      }) });
    }

    /* the dialler, because a phone has one */
    function dialScreen(first) {
      var num = first || '', s = { keep: true };
      s.key = function (k) {
        if (/^[0-9*#+]$/.test(k)) { if (num.length < 20) num += k; }
        else if (k === 'c') { num = num.slice(0, -1); if (!num) back(); }
        else if (k === 'sel') {
          if (num === '*#06#') popup(['Serial number', '00000 00 000000 0', '(there is none)'], 3600);
          else if (num === '*#0000#') popup(['SPORIA 3310-ish', 'v1.99 (fungal)', '08-12-99'], 3600);
          else if (num) { popup(['Calling', num.slice(-13), 'No answer.', 'Nobody is out', 'there to ring.'], 3000); }
        }
      };
      s.draw = function () {
        clear(); var lines = []; for (var i = 0; i < num.length; i += 13) lines.push(num.slice(i, i + 13));
        lines.slice(-2).forEach(function (l, i, a) { text(l, W - tw(l) - 1, 20 + (i - a.length + 1) * 10, 1); });
        text('555-0100?', 1, 0, 1);
        softkey('Call'); say('Dial ' + num);
      };
      return s;
    }

    /* ---------- games ---------- */
    function gamesMenu() {
      return listScreen({ title: 'Games', num: true, items: [
        { t: 'Snake', f: function () { push(snake()); } },
        { t: 'Spore Catch', f: function () { push(catcher()); } }
      ] });
    }
    function box(lines) {
      var w = 0; lines.forEach(function (l) { w = Math.max(w, tw(l)); });
      w += 10; var h = lines.length * 8 + 4, x = Math.round((W - w) / 2), y = Math.round((HT - h) / 2) - 2;
      rect(x, y, w, h, 0); rect(x, y, w, 1, 1); rect(x, y + h - 1, w, 1, 1); rect(x, y, 1, h, 1); rect(x + w - 1, y, 1, h, 1);
      lines.forEach(function (l, i) { ctext(l, y + 3 + i * 8); });
    }
    var BEEP_EAT = [1318, 40], BEEP_OVER = [330, 220];

    function snake() {
      var COLS = 28, ROWS = 13, st = 'ready', body, dir, queue, food, score, acc, hi = M.store.get('nokia-snake', 0), rec = false;
      var s = { keep: true };
      function placeFood() {
        var free = []; for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) free.push([x, y]);
        body.forEach(function (b) { var i = b[1] * COLS + b[0]; free[i] = null; });
        free = free.filter(Boolean); food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
      }
      function reset() { body = [[14, 6], [13, 6], [12, 6]]; dir = [1, 0]; queue = []; score = 0; rec = false; acc = 0; placeFood(); }
      function steer(dx, dy) {
        if (st === 'ready' || st === 'over') { if (st === 'over') return; st = 'play'; }
        if (st === 'pause') st = 'play';
        var ref = queue.length ? queue[queue.length - 1] : dir;
        if ((ref[0] === -dx && ref[1] === -dy) || (ref[0] === dx && ref[1] === dy)) return;
        if (queue.length < 2) queue.push([dx, dy]);
      }
      function over() {
        st = 'over'; if (score > hi) { hi = score; rec = true; M.store.set('nokia-snake', hi); }
        beep(BEEP_OVER[0], BEEP_OVER[1], .04); later(function () { beep(220, 300, .04); }, 230);
      }
      function step() {
        if (queue.length) dir = queue.shift();
        var h = body[0], nx = (h[0] + dir[0] + COLS) % COLS, ny = (h[1] + dir[1] + ROWS) % ROWS;
        var ate = food && nx === food[0] && ny === food[1], chk = ate ? body : body.slice(0, -1);
        for (var i = 0; i < chk.length; i++) if (chk[i][0] === nx && chk[i][1] === ny) { over(); return; }
        body.unshift([nx, ny]);
        if (ate) { score += 5; beep(BEEP_EAT[0], BEEP_EAT[1]); placeFood(); if (!food) over(); } else body.pop();
      }
      s.swipe = function (d) { if (d === 'up') steer(0, -1); else if (d === 'down') steer(0, 1); else if (d === 'left') steer(-1, 0); else steer(1, 0); };
      s.key = function (k) {
        if (k === 'up' || k === '2') steer(0, -1); else if (k === 'down' || k === '8') steer(0, 1);
        else if (k === 'left' || k === '4') steer(-1, 0); else if (k === 'right' || k === '6') steer(1, 0);
        else if (k === 'sel') { if (st === 'ready' || st === 'over') { reset(); st = 'play'; } else st = st === 'play' ? 'pause' : 'play'; }
        else if (k === 'c') { back(); }
      };
      s.tick = function (dt) {
        if (st !== 'play') return;
        acc += dt; var ms = Math.max(60, 150 - Math.floor(score / 5) * 5);
        while (acc >= ms && st === 'play') { acc -= ms; step(); }
      };
      s.draw = function () {
        clear(); text('Score ' + score, 1, 0); var h = 'Hi ' + hi; text(h, W - tw(h) - 1, 0); hline(8);
        body.forEach(function (b, i) { rect(b[0] * 3, 9 + b[1] * 3, 2, 2, 1); if (i === 0) { if (dir[0]) px(b[0] * 3 + 2, 9 + b[1] * 3, 1); else px(b[0] * 3, 9 + b[1] * 3 + 2, 1); } });
        if (food) { var fx = food[0] * 3, fy = 9 + food[1] * 3; px(fx + 1, fy, 1); px(fx, fy + 1, 1); px(fx + 2, fy + 1, 1); px(fx + 1, fy + 2, 1); px(fx + 1, fy + 1, Math.floor(Date.now() / 250) % 2); }
        if (st === 'ready') box(['SNAKE', 'Press Select', 'or any arrow']);
        else if (st === 'pause') box(['Paused']);
        else if (st === 'over') box(rec ? ['Game over', 'Score ' + score, 'New record!'] : ['Game over', 'Score ' + score]);
        say('Snake, score ' + score + (st === 'over' ? ', game over' : ''));
      };
      reset();
      return s;
    }

    function catcher() {
      var st = 'ready', bx, spores, lives, score, spawn, hi = M.store.get('nokia-catch', 0), rec = false, s = { keep: true }, BW = 14;
      function reset() { bx = 35; spores = []; lives = 3; score = 0; spawn = 400; rec = false; }
      function mv(d) { if (st === 'ready') st = 'play'; if (st === 'pause') st = 'play'; bx = Math.max(0, Math.min(W - BW, bx + d * 5)); }
      function over() { st = 'over'; if (score > hi) { hi = score; rec = true; M.store.set('nokia-catch', hi); } beep(330, 220, .04); }
      s.swipe = function (d) { if (d === 'left') mv(-3); else if (d === 'right') mv(3); };
      s.key = function (k) {
        if (k === 'left' || k === '4') mv(-1); else if (k === 'right' || k === '6') mv(1);
        else if (k === 'sel') { if (st === 'ready' || st === 'over') { reset(); st = 'play'; } else st = st === 'play' ? 'pause' : 'play'; }
        else if (k === 'c') back();
      };
      s.tick = function (dt) {
        if (st !== 'play') return;
        spawn -= dt;
        if (spawn <= 0) { spores.push({ x: 2 + Math.floor(Math.random() * 78), y: 8 }); spawn = Math.max(420, 1000 - score * 25); }
        var v = (16 + score * .9) * dt / 1000;
        spores = spores.filter(function (p) {
          p.y += v;
          if (p.y + 3 >= 41 && p.y < 44 && p.x + 1 >= bx && p.x + 1 < bx + BW) { score++; beep(1175, 40); return false; }
          if (p.y >= 46) { lives--; beep(262, 90); if (lives <= 0) over(); return false; }
          return true;
        });
      };
      s.draw = function () {
        clear(); text('Score ' + score, 1, 0); for (var i = 0; i < lives; i++) rect(W - 4 - i * 6, 1, 4, 4, 1); hline(7);
        spores.forEach(function (p) { var x = p.x, y = Math.round(p.y); rect(x, y + 1, 3, 1, 1); rect(x + 1, y, 1, 3, 1); });
        rect(bx, 44, BW, 1, 1); rect(bx, 41, 1, 4, 1); rect(bx + BW - 1, 41, 1, 4, 1); rect(0, 47, W, 1, 1);
        if (st === 'ready') box(['SPORE CATCH', '4 and 6 move', 'Select starts']);
        else if (st === 'pause') box(['Paused']);
        else if (st === 'over') box(rec ? ['Game over', 'Score ' + score, 'New record!'] : ['Game over', 'Score ' + score, 'Hi ' + hi]);
        say('Spore Catch, score ' + score);
      };
      reset();
      return s;
    }

    /* ---------- input ---------- */
    var btn = {};
    Array.prototype.forEach.call(app.querySelectorAll('[data-k]'), function (b) { btn[b.getAttribute('data-k')] = b; });
    function flash(k) { var b = btn[k]; if (!b) return; b.classList.add('on'); later(function () { b.classList.remove('on'); }, 110); }

    function press(k, fromKbd) {
      lastKey = Date.now(); litUntil = lastKey + 7000;
      if (fromKbd) flash(k);
      audio();
      if (saver) { saver = null; hy = null; beep(660, 25); return; }
      beep(k === 'c' ? 520 : 880, 24);
      if (popupS) { var p = popupS; popupS = null; if (p.then) p.then(); return; }
      var sc = cur(); if (sc && sc.key) sc.key(k);
      draw();
    }
    app.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-k]')) e.preventDefault(); });
    app.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-k]'); if (!b || !app.contains(b)) return;
      press(b.getAttribute('data-k'), false);
    });
    var KMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'sel', Backspace: 'c', Escape: 'c' };
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target; if (t && t !== document.body && !app.contains(t) && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(t.tagName))) return;
      var k = KMAP[e.key] || (/^[0-9*#]$/.test(e.key) ? e.key : null);
      if (!k) return;
      if (e.repeat && (k === 'sel' || k === 'c')) { e.preventDefault(); return; }
      e.preventDefault(); press(k, true);
    }
    document.addEventListener('keydown', onKey);

    /* swipe on the screen steers the games */
    var sw = null;
    canvas.addEventListener('pointerdown', function (e) { sw = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointerup', function (e) {
      if (!sw) return; var dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
      var min = canvas.getBoundingClientRect().width / 8;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return;
      var d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), sc = cur();
      lastKey = Date.now();
      if (sc && sc.swipe && !popupS && !saver) sc.swipe(d);
      else if (sc && sc.key && !popupS && !saver) { if (d === 'up' || d === 'down') press(d, false); }
    });
    canvas.addEventListener('pointercancel', function () { sw = null; });

    /* ---------- the clock that runs everything ---------- */
    function draw() {
      if (!alive) return;
      var sc = cur();
      if (saver) drawSaver(); else { sc.draw(); if (popupS) { box(popupS.lines); say(popupS.lines.join(' ')); } }
      flush();
    }
    function tick() {
      var now = Date.now(), dt = Math.min(200, now - lastT); lastT = now;
      if (popupS && now > popupS.until) { var p = popupS; popupS = null; if (p.then) p.then(); }
      var sc = cur(), still = now - lastKey;
      if (!saver && !popupS) {
        if (sc === idle && still > self.saverMs) startSaver();
        else if (sc !== idle && !sc.keep && still > self.backMs) home();
      }
      if (!saver && !popupS && sc.tick) sc.tick(dt);
      lcd.classList.toggle('lit', now < litUntil);
      draw();
    }
    var iv = setInterval(tick, 50);
    M.timers.push(iv);
    tick();

    self._d = function () {
      alive = false; clearInterval(iv); tos.forEach(clearTimeout); tos = [];
      document.removeEventListener('keydown', onKey);
      stopRing();
      if (actx) { try { actx.close(); } catch (e) {} actx = null; }
      stack = []; popupS = null; saver = null;
    };
  }
});
