/* tv: the site as a late-1990s television set with a remote control.
   Channels: test card, guide, one per subject, home shopping, weather, teletext.
   Licence: Viral Public License (VPL). Everything drawn here is original and generic. */
MYC.register('tv', {
  label: 'tv',
  title: 'Television',
  docTitle: 'myceliation: Channel Guide',
  render: function (app, H, M) {
    var self = this, e = M.esc, store = M.store;

    /* ---------- timers and cleanup ---------- */
    var ivs = [], tos = [], cIvs = [], cTos = [], raf = 0, AC = null, G = null, dead = false;
    function iv(fn, ms) { var id = setInterval(fn, ms); ivs.push(id); return id; }
    function to(fn, ms) { var id = setTimeout(fn, ms); tos.push(id); return id; }
    function cIv(fn, ms) { var id = setInterval(fn, ms); cIvs.push(id); return id; }
    function cTo(fn, ms) { var id = setTimeout(fn, ms); cTos.push(id); return id; }
    function clearChan() { cIvs.forEach(clearInterval); cTos.forEach(clearTimeout); cIvs = []; cTos = []; }

    /* ---------- small helpers ---------- */
    function hash(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
    function pad2(n) { return ('0' + n).slice(-2); }
    function hhmm(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
    function slotBase() { var d = new Date(); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() < 30 ? 0 : 30); return d; }
    function addMin(d, m) { return new Date(d.getTime() + m * 60000); }
    var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function longDate(d) { return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONS[d.getMonth()]; }
    function isoDate(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? (+m[3]) + ' ' + MONS[+m[2] - 1] + ' ' + m[1] : String(s || ''); }
    function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '...' : s; }
    function wrap(text, w) {
      var out = [], line = '';
      String(text || '').split(/\s+/).forEach(function (word) {
        if (!word) return;
        while (word.length > w) { if (line) { out.push(line); line = ''; } out.push(word.slice(0, w)); word = word.slice(w); }
        if (!line) line = word; else if ((line + ' ' + word).length <= w) line += ' ' + word; else { out.push(line); line = word; }
      });
      if (line) out.push(line);
      return out;
    }
    function safeUrl(u) {
      if (!u || typeof u !== 'string') return null;
      u = u.trim();
      if (/^https?:\/\//i.test(u)) return u;
      if (/^[a-z][a-z0-9+.\-]*:/i.test(u) || u.slice(0, 2) === '//') return null;
      return u;
    }
    function openWork(w) {
      var u = safeUrl(M.href(w));
      if (u) { M.toast('Tuning in...', 1200); location.href = u; } else { M.setView('encyclopedia'); }
    }
    function openUrl(u) { u = safeUrl(u); if (u) location.href = u; }
    function workById(id) { return M.work ? M.work(id) : null; }

    /* ---------- channels ---------- */
    var PH_NUMS = [2, 4, 5, 6, 7, 8];
    var CH = [
      { n: 1, id: 'card', name: 'OFF AIR' },
      { n: 3, id: 'guide', name: 'GUIDE' },
      { n: 9, id: 'shop', name: 'SHOP' },
      { n: 10, id: 'wx', name: 'WEATHER' },
      { n: 11, id: 'ttx', name: 'TEXT' }
    ];
    H.phyla.forEach(function (p, i) {
      CH.push({ n: PH_NUMS[i] || (12 + i - PH_NUMS.length), id: 'ph', ph: p, name: String(p.key).toUpperCase() });
    });
    CH.sort(function (a, b) { return a.n - b.n; });
    var byNum = {}; CH.forEach(function (c) { byNum[c.n] = c; });
    function worksOf(c) { return H.works.filter(function (w) { return w.phylum === c.ph.id; }); }
    function lenOf(w) { return 1 + (hash(w.id) % 2); }

    var STATUS = { live: 'Now showing', workshop: 'In production', building: 'In production', planned: 'Coming soon', archived: 'From the archive' };
    function statusTxt(w) { return STATUS[w.status] || w.status; }

    /* guide programmes for one channel */
    function progs(c) {
      var out = [];
      if (c.id === 'ph') {
        worksOf(c).forEach(function (w) {
          out.push({ title: w.title, desc: w.blurb + (w.more ? ' ' + clip(w.more, 140) : ''), len: lenOf(w), ch: c.n, w: w, tag: statusTxt(w) });
        });
      } else if (c.id === 'card') {
        out.push({ title: 'Test Card', desc: 'A card, held still, for several hours. Adjust your set until the card looks like a card.', len: 4, ch: c.n });
      } else if (c.id === 'guide') {
        out.push({ title: 'Programme Guide', desc: 'A list of what is on, shown on the channel that tells you what is on. You are watching it now.', len: 4, ch: c.n });
      } else if (c.id === 'shop') {
        out.push({ title: 'The Free Channel', desc: 'Presenters sell you things at falling prices. The price always reaches $0.00. Please do not call; nobody will pick up.', len: 2, ch: c.n });
        out.push({ title: 'Everything Must Go', desc: 'A clearance of works that cost nothing to begin with. The discount is total.', len: 2, ch: c.n });
      } else if (c.id === 'wx') {
        out.push({ title: 'Spore Forecast', desc: 'Humidity, fog, and the day ahead for anything that grows in the dark.', len: 1, ch: c.n });
        out.push({ title: 'Damp Watch', desc: 'Live from a cellar. It is damp.', len: 1, ch: c.n });
        out.push({ title: 'Five Day Outlook', desc: 'Five more days of weather, all of it wet.', len: 2, ch: c.n });
      } else if (c.id === 'ttx') {
        out.push({ title: 'Mycotext', desc: 'News, horoscopes and a directory, in forty columns. Enter a page number from 100 to 199.', len: 4, ch: c.n });
      }
      return out;
    }

    /* ---------- state ---------- */
    var S = { on: false, ch: store.get('tv.ch', 3), last: 3, vol: store.get('tv.vol', 8), mute: false, hiss: false, buf: '', page: 100, sub: 0,
      idx: {}, gsel: null, snow: false, nosig: false, osdKind: '' };
    if (!byNum[S.ch] && S.ch !== 11) S.ch = 3;
    if (S.ch === 11) S.ch = 3;
    S.last = S.ch;
    S.vol = Math.max(0, Math.min(20, +S.vol || 0));

    /* ---------- block digits (green on-screen display) ---------- */
    var DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
      5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', '-': '000000111000000', ' ': '000000000000000' };
    function blockDigits(str) {
      var x = 0, r = '';
      String(str).split('').forEach(function (ch) {
        var m = DIG[ch] || DIG[' '];
        for (var i = 0; i < 15; i++) if (m.charAt(i) === '1') r += '<rect x="' + (x + i % 3) + '" y="' + Math.floor(i / 3) + '" width="1" height="1"/>';
        x += 4;
      });
      return '<svg viewBox="0 0 ' + Math.max(1, x - 1) + ' 5" width="' + (Math.max(1, x - 1) * 0.8) + 'em" height="4em" preserveAspectRatio="xMinYMin meet" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>';
    }

    /* ---------- shell ---------- */
    app.innerHTML =
      '<div class="tv-room"><div class="tv-set">' +
      '<div class="tv-bezel"><div class="tv-screen off" tabindex="-1" aria-label="Television screen">' +
      '<div class="tv-pic" aria-live="off"></div>' +
      '<canvas class="tv-snow" width="160" height="120" aria-hidden="true"></canvas>' +
      '<div class="tv-osd" aria-hidden="true"><div class="o-ch"></div><div class="o-note"></div><div class="o-vol"></div></div>' +
      '<div class="tv-fx" aria-hidden="true"></div><div class="tv-dot" aria-hidden="true"></div></div></div>' +
      '<div class="tv-panel"><div class="tv-grille" aria-hidden="true"></div><div class="tv-label">STEREO &middot; TELETEXT &middot; REMOTE CONTROL</div>' +
      '<div class="tv-knobs"><span class="tv-led" aria-hidden="true"></span><button type="button" class="tv-pb" data-k="pow" aria-label="Power">POWER</button></div></div>' +
      '<div class="tv-feet" aria-hidden="true"></div></div>' +
      '<div class="tv-remote" role="group" aria-label="Remote control">' +
      '<div class="rc-top"><button type="button" class="rb rb-pow" data-k="pow" aria-label="Power">POWER</button><button type="button" class="rb" data-k="mute">MUTE</button></div>' +
      '<div class="rc-mode"><button type="button" class="rb" data-k="guide">GUIDE</button><button type="button" class="rb" data-k="text">TEXT</button></div>' +
      '<div class="rc-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" class="rb rb-n" data-k="' + n + '">' + n + '</button>'; }).join('') +
      '<button type="button" class="rb rb-s" data-k="hiss" aria-pressed="false" title="Static hiss on or off">HISS</button><button type="button" class="rb rb-n" data-k="0">0</button><button type="button" class="rb rb-ok" data-k="ok">OK</button></div>' +
      '<div class="rc-rock"><div><button type="button" class="rb" data-k="vr" aria-label="Volume up">VOL +</button><button type="button" class="rb" data-k="vl" aria-label="Volume down">VOL -</button></div>' +
      '<div><button type="button" class="rb" data-k="up" aria-label="Channel up">CH +</button><button type="button" class="rb" data-k="down" aria-label="Channel down">CH -</button></div></div>' +
      '<div class="rc-col"><button type="button" class="rb c-r" data-k="red" aria-label="Red">&nbsp;</button><button type="button" class="rb c-g" data-k="green" aria-label="Green">&nbsp;</button>' +
      '<button type="button" class="rb c-y" data-k="yellow" aria-label="Yellow">&nbsp;</button><button type="button" class="rb c-b" data-k="blue" aria-label="Blue">&nbsp;</button></div>' +
      '<p class="rc-help">Keys: 0-9, up/down channel, left/right volume, G guide, T text, M mute, P power, Enter OK.</p></div></div>';

    var room = app.querySelector('.tv-room'), scr = app.querySelector('.tv-screen'), pic = app.querySelector('.tv-pic'),
      cv = app.querySelector('.tv-snow'), osd = app.querySelector('.tv-osd'), oCh = osd.querySelector('.o-ch'),
      oNote = osd.querySelector('.o-note'), oVol = osd.querySelector('.o-vol'), led = app.querySelector('.tv-led'),
      hissBtn = app.querySelector('[data-k="hiss"]'), remote = app.querySelector('.tv-remote');
    var cx = cv.getContext('2d'), img = cx.createImageData(160, 120);

    function fit() {
      var w = scr.clientWidth || 320;
      var u = Math.max(7, w / 40);
      scr.style.fontSize = u + 'px';
      fitTtx();
    }
    function fitTtx() {
      var t = pic.querySelector('.ttx');
      if (!t) return;
      var W = scr.clientWidth, H2 = scr.clientHeight, p = document.createElement('span');
      p.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:10px "Courier New",Courier,monospace;';
      p.textContent = '0000000000000000000000000000000000000000';
      t.appendChild(p);
      var w10 = p.getBoundingClientRect().width || 240;
      t.removeChild(p);
      t.style.fontSize = (10 * W * 0.9 / w10) + 'px';
      t.style.setProperty('--lh', (H2 * 0.86 / 25) + 'px');
    }
    window.addEventListener('resize', fit);

    /* ---------- snow, hiss ---------- */
    var lastSnow = 0;
    function snowLoop(ts) {
      raf = 0;
      if (!S.snow || !S.on || dead) return;
      if (ts - lastSnow > 48) {
        lastSnow = ts;
        var d = img.data, band = Math.random() * 120 | 0;
        for (var y = 0; y < 120; y++) {
          var k = (y > band && y < band + 14) ? 0.55 : 1;
          for (var x = 0; x < 160; x++) {
            var v = (Math.random() * 255 * k) | 0, i = (y * 160 + x) * 4;
            d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
          }
        }
        cx.putImageData(img, 0, 0);
      }
      raf = requestAnimationFrame(snowLoop);
    }
    function setSnow(on) {
      S.snow = !!on;
      scr.classList.toggle('snow', S.snow);
      if (S.snow && !raf) raf = requestAnimationFrame(snowLoop);
      if (!S.snow && raf) { cancelAnimationFrame(raf); raf = 0; }
      audioSync();
    }
    function audioInit() {
      if (AC) return;
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      try {
        AC = new C();
        var len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        var src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
        G = AC.createGain(); G.gain.value = 0; src.connect(G); G.connect(AC.destination); src.start();
      } catch (er) { AC = null; G = null; }
    }
    function audioSync() {
      if (!AC || !G) return;
      G.gain.value = (S.hiss && S.on && S.snow && !S.mute) ? S.vol / 20 * 0.18 : 0;
    }

    /* ---------- on-screen display ---------- */
    var osdTo = 0;
    function osdShow(kind, note) {
      osd.className = 'tv-osd show';
      if (kind === 'ch' || kind === 'all') {
        var shown = S.buf && S.ch !== 11 ? S.buf + (S.buf.length < 2 ? '-' : '') : pad2(S.ch);
        oCh.innerHTML = blockDigits(shown);
      }
      oNote.textContent = note || '';
      var v = '<span class="vl">' + (S.mute ? 'MUTE' : 'VOLUME') + '</span><span class="vb">';
      for (var i = 0; i < 20; i++) v += '<i class="' + (!S.mute && i < S.vol ? 'on' : '') + '"></i>';
      oVol.innerHTML = v + '</span>';
      osd.setAttribute('data-kind', kind);
      clearTimeout(osdTo);
      osdTo = to(function () { osd.className = 'tv-osd'; }, S.nosig ? 3600 : 2600);
    }

    /* ---------- tuning ---------- */
    var snowTo = 0;
    function tune(n, quick) {
      if (!S.on) return;
      clearChan();
      clearTimeout(snowTo);
      S.buf = ''; clearTimeout(bufTo);
      var c = byNum[n];
      if (c && c.id !== 'ttx') S.last = n;
      S.ch = n;
      if (c) store.set('tv.ch', n === 11 ? S.last : n);
      S.nosig = !c;
      pic.innerHTML = '';
      pic.className = 'tv-pic';
      scr.classList.remove('lit');
      osdShow('ch', c ? '' : 'NO SIGNAL');
      setSnow(true);
      if (!c) return;
      snowTo = to(function () { setSnow(false); draw(); }, quick ? 120 : 380 + Math.random() * 380);
    }
    function draw() {
      var c = byNum[S.ch];
      if (!c || !S.on) return;
      clearChan();
      pic.className = 'tv-pic p-' + c.id;
      var fn = { card: drawCard, guide: drawGuide, shop: drawShop, wx: drawWeather, ttx: drawTtx, ph: drawPhylum }[c.id];
      fn(c);
      fit();
      tickClock();
    }
    function rerender() { clearChan(); draw(); }
    function tickClock() {
      var t = hhmm(new Date());
      pic.querySelectorAll('.js-clock').forEach(function (n) { n.textContent = t; });
    }
    function chStep(d) {
      var nums = CH.map(function (c) { return c.n; }), i = nums.indexOf(S.ch);
      if (i < 0) { i = d > 0 ? -1 : 0; for (var k = 0; k < nums.length; k++) if (nums[k] < S.ch) i = k; if (d > 0) { /* keep */ } }
      i = (i + d + nums.length) % nums.length;
      tune(nums[i]);
    }

    /* ---------- power ---------- */
    function powerOn() {
      S.on = true;
      scr.classList.remove('off', 'closing');
      scr.classList.add('booting');
      led.classList.add('on');
      to(function () { scr.classList.remove('booting'); }, 1100);
      tune(S.ch === 11 ? S.last : S.ch);
    }
    function powerOff() {
      S.on = false;
      clearChan(); clearTimeout(snowTo); setSnow(false);
      osd.className = 'tv-osd'; S.buf = ''; clearTimeout(bufTo);
      scr.classList.remove('booting');
      scr.classList.add('closing');
      led.classList.remove('on');
      audioSync();
      to(function () { scr.classList.remove('closing'); scr.classList.add('off'); pic.innerHTML = ''; }, 520);
    }

    /* ---------- number entry ---------- */
    var bufTo = 0;
    function digit(k) {
      if (S.ch === 11 && byNum[11]) {
        S.buf += k;
        var hd = pic.querySelector('.tx-pn');
        if (hd) hd.textContent = 'P' + S.buf + Array(4 - S.buf.length).join('-');
        if (S.buf.length === 3) { var p = +S.buf; S.buf = ''; gotoPage(p); }
        return;
      }
      S.buf += k;
      osdShow('ch');
      clearTimeout(bufTo);
      if (S.buf.length >= 2) { var n = +S.buf; S.buf = ''; tune(n); return; }
      bufTo = to(function () { var n = +S.buf; S.buf = ''; tune(n); }, 1300);
    }

    /* ---------- remote and keys ---------- */
    function press(k) {
      if (dead) return;
      if (k === 'pow') { S.on ? powerOff() : powerOn(); return; }
      if (k === 'hiss') {
        S.hiss = !S.hiss; hissBtn.setAttribute('aria-pressed', S.hiss ? 'true' : 'false'); hissBtn.classList.toggle('on', S.hiss);
        if (S.hiss) { audioInit(); if (AC && AC.resume) AC.resume(); }
        audioSync(); if (S.on) osdShow('vol', S.hiss ? 'HISS ON' : 'HISS OFF');
        return;
      }
      if (!S.on) return;
      if (/^[0-9]$/.test(k)) return digit(k);
      switch (k) {
        case 'up': return chStep(1);
        case 'down': return chStep(-1);
        case 'vr': S.vol = Math.min(20, S.vol + 1); S.mute = false; store.set('tv.vol', S.vol); audioSync(); return osdShow('vol');
        case 'vl': S.vol = Math.max(0, S.vol - 1); store.set('tv.vol', S.vol); audioSync(); return osdShow('vol');
        case 'mute': S.mute = !S.mute; audioSync(); return osdShow('vol');
        case 'guide': return tune(3);
        case 'text': return tune(S.ch === 11 ? S.last : 11);
        case 'ok': return okAction();
        case 'red': case 'green': case 'yellow': case 'blue':
          if (S.ch === 11) { gotoPage({ red: 100, green: 101, yellow: 150, blue: 160 }[k]); } else osdShow('vol', 'COLOUR KEYS: TEXT ONLY');
          return;
        case 'pgup': if (S.ch === 11) gotoPage(Math.min(199, S.page + 1)); return;
        case 'pgdn': if (S.ch === 11) gotoPage(Math.max(100, S.page - 1)); return;
      }
    }
    function okAction() {
      var c = byNum[S.ch];
      if (!c) return;
      if (c.id === 'guide') { var p = gprogs[S.gsel]; if (p) { if (p.w) openWork(p.w); else tune(p.ch); } return; }
      if (c.id === 'ph') { var l = worksOf(c); if (l.length) openWork(l[(S.idx[c.n] || 0) % l.length]); return; }
      if (c.id === 'shop' && shopW) { openWork(shopW); return; }
      if (c.id === 'card') { tune(3); return; }
      if (c.id === 'wx') { tune(11); gotoPage(170); return; }
    }
    function onKey(ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var t = ev.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      var k = ev.key, m = null;
      if (/^[0-9]$/.test(k)) m = k;
      else switch (k) {
        case 'ArrowUp': m = 'up'; break;
        case 'ArrowDown': m = 'down'; break;
        case 'ArrowLeft': m = 'vl'; break;
        case 'ArrowRight': m = 'vr'; break;
        case 'PageUp': m = 'pgup'; break;
        case 'PageDown': m = 'pgdn'; break;
        case 'Enter': m = 'ok'; break;
        case 'g': case 'G': m = 'guide'; break;
        case 't': case 'T': m = 'text'; break;
        case 'm': case 'M': m = 'mute'; break;
        case 'p': case 'P': m = 'pow'; break;
      }
      if (!m) return;
      if (m === 'ok' && (tag === 'BUTTON' || tag === 'A')) return;
      ev.preventDefault();
      press(m);
    }
    document.addEventListener('keydown', onKey);

    room.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-k]');
      if (b) { press(b.getAttribute('data-k')); return; }
      if (!S.on) return;
      var g = ev.target.closest('[data-g]');
      if (g) { gSelect(g.getAttribute('data-g'), ev.detail > 1 || g.classList.contains('sel')); return; }
      var s = ev.target.closest('[data-sel]');
      if (s) { var c = byNum[S.ch]; S.idx[c.n] = +s.getAttribute('data-sel'); rerender(); return; }
      var ok = ev.target.closest('[data-ok]');
      if (ok) { okAction(); return; }
      var pg = ev.target.closest('[data-pg]');
      if (pg) { gotoPage(+pg.getAttribute('data-pg')); return; }
      var w = ev.target.closest('[data-w]');
      if (w) { var ww = workById(w.getAttribute('data-w')); if (ww) openWork(ww); return; }
      var u = ev.target.closest('[data-open]');
      if (u) { openUrl(u.getAttribute('data-open')); return; }
      var tc = ev.target.closest('[data-tune]');
      if (tc) { tune(+tc.getAttribute('data-tune')); return; }
    });

    /* ================= channel: phylum ================= */
    function drawPhylum(c) {
      var list = worksOf(c), base = slotBase();
      if (!list.length) { pic.innerHTML = '<div class="pc"><div class="pc-top"><b>CH ' + c.n + '</b> ' + e(c.name) + '</div><p class="pc-none">Nothing on. Back soon.</p></div>'; return; }
      var i = (S.idx[c.n] || 0) % list.length, w = list[i], off = [], acc = 0;
      list.forEach(function (x) { off.push(acc); acc += lenOf(x); });
      var more = w.more ? clip(w.more, 150) : '';
      var next = '';
      for (var k = 1; k <= Math.min(4, list.length - 1); k++) {
        var j = (i + k) % list.length, x = list[j];
        next += '<button type="button" class="pc-nx" data-sel="' + j + '"><span class="tm">' + hhmm(addMin(base, off[j] * 30)) + '</span> ' + e(x.title) + '<em>' + e(x.kind) + '</em></button>';
      }
      pic.innerHTML = '<div class="pc"><div class="pc-top"><b>CH ' + c.n + '</b> ' + e(c.name) + '<span class="js-clock"></span></div>' +
        '<div class="pc-ph">' + e(c.ph.name) + '</div>' +
        '<div class="pc-now"><small>NOW SHOWING</small><h2>' + e(w.title) + '</h2>' +
        '<p class="pc-meta">' + e(w.kind) + ' &middot; ' + e(String(w.year)) + ' &middot; ' + e(statusTxt(w)) + ' &middot; Subtitled &middot; Stereo</p>' +
        '<p class="pc-d">' + e(w.blurb) + '</p>' + (more ? '<p class="pc-d2">' + e(more) + '</p>' : '') +
        '<button type="button" class="pc-ok" data-ok>OK: watch it</button>' +
        '<div class="pc-bar"><i></i></div></div>' +
        (list.length > 1 ? '<div class="pc-next"><small>COMING UP</small>' + next + '</div>' : '<div class="pc-next"><small>COMING UP</small><p class="pc-d2">More of the same. There is only one of it.</p></div>') +
        '</div>';
      if (list.length > 1) cTo(function () { S.idx[c.n] = (i + 1) % list.length; rerender(); }, 22000);
      cIv(tickClock, 15000);
    }

    /* ================= channel: guide ================= */
    var gprogs = {};
    function drawGuide() {
      var base = slotBase(), rows = [], maxS = 0;
      gprogs = {};
      CH.forEach(function (c) {
        var ps = progs(c), n = 0;
        ps.forEach(function (p) { n += p.len; });
        maxS = Math.max(maxS, n);
        rows.push({ c: c, ps: ps, n: n });
      });
      maxS = Math.max(maxS, 6);
      var hd = '', r, p, t, html = '', key, firstKey = null;
      for (var s = 0; s < maxS; s++) hd += '<span class="gd-slot">' + hhmm(addMin(base, s * 30)) + '</span>';
      rows.forEach(function (row, ri) {
        html += '<div class="gd-row"><span class="gd-ch"><b>' + row.c.n + '</b> ' + e(row.c.name) + '</span>';
        var acc = 0;
        row.ps.forEach(function (pg, pi) {
          key = ri + ':' + pi;
          pg.start = acc; pg.key = key; gprogs[key] = pg;
          if (!firstKey && pg.w) firstKey = key;
          html += '<button type="button" class="gd-p" data-g="' + key + '" style="width:calc(' + pg.len + ' * var(--slot) - 2px)" title="' + e(pg.title) + '"><span>' + e(pg.title) + '</span></button>';
          acc += pg.len;
        });
        if (acc < maxS) html += '<span class="gd-fill" style="width:calc(' + (maxS - acc) + ' * var(--slot) - 2px)">Back soon</span>';
        html += '</div>';
      });
      pic.innerHTML = '<div class="gd"><div class="gd-top"><b>PROGRAMME GUIDE</b><span>' + e(longDate(new Date())) + ' <span class="js-clock"></span></span></div>' +
        '<div class="gd-info"></div>' +
        '<div class="gd-scroll"><div class="gd-grid" style="width:calc(7em + ' + maxS + ' * var(--slot))"><div class="gd-hd"><span class="gd-corner">TIME</span>' + hd + '</div>' + html + '</div></div>' +
        '<div class="gd-foot">Tap a programme to read about it. Tap again, or press OK, to watch.</div></div>';
      if (!gprogs[S.gsel]) S.gsel = firstKey || '0:0';
      gSelect(S.gsel, false, base);
      var sc = pic.querySelector('.gd-scroll'), dx = 1, dy = 1, pause = 0;
      function stop() { pause = Date.now() + 6000; }
      sc.addEventListener('pointerdown', stop); sc.addEventListener('wheel', stop, { passive: true });
      cIv(function () {
        if (Date.now() < pause || !sc.isConnected) return;
        var mx = sc.scrollWidth - sc.clientWidth, my = sc.scrollHeight - sc.clientHeight;
        if (mx > 0) { sc.scrollLeft += dx * 0.6; if (sc.scrollLeft >= mx - 1) dx = -1; else if (sc.scrollLeft <= 0) dx = 1; }
        if (my > 0) { sc.scrollTop += dy * 0.4; if (sc.scrollTop >= my - 1) dy = -1; else if (sc.scrollTop <= 0) dy = 1; }
      }, 40);
      cIv(tickClock, 15000);
    }
    function gSelect(key, open, base) {
      var p = gprogs[key];
      if (!p) return;
      if (open && S.gsel === key) { if (p.w) openWork(p.w); else tune(p.ch); return; }
      S.gsel = key;
      pic.querySelectorAll('.gd-p.sel').forEach(function (b) { b.classList.remove('sel'); });
      var b = pic.querySelector('.gd-p[data-g="' + key + '"]');
      if (b) b.classList.add('sel');
      var c = byNum[p.ch] || {}, b0 = base || slotBase();
      var info = pic.querySelector('.gd-info');
      if (info) info.innerHTML = '<small>CH ' + p.ch + ' ' + e(c.name || '') + ' &middot; ' + hhmm(addMin(b0, p.start * 30)) + '-' + hhmm(addMin(b0, (p.start + p.len) * 30)) + (p.tag ? ' &middot; ' + e(p.tag) : '') + '</small>' +
        '<h3>' + e(p.title) + '</h3><p>' + e(clip(p.desc, 200)) + '</p><span class="gd-hint">' + (p.w ? 'OK: watch' : 'OK: tune in') + '</span>';
    }

    /* ================= channel: test card ================= */
    function drawCard() {
      var bars = ['#f5f5f5', '#f2e233', '#2fd6d6', '#2fc84a', '#d63ad0', '#e5322d', '#2b3fd6'], b = '';
      bars.forEach(function (c, i) { b += '<rect x="' + (110 + i * 25.7) + '" y="40" width="26" height="140" fill="' + c + '"/>'; });
      var ramp = '';
      for (var i = 0; i < 8; i++) { var g = Math.round(i * 255 / 7); ramp += '<rect x="' + (80 + i * 30) + '" y="228" width="30" height="16" fill="rgb(' + g + ',' + g + ',' + g + ')"/>'; }
      var fan = '', a;
      [[22, 22, 1, 1], [378, 22, -1, 1], [22, 278, 1, -1], [378, 278, -1, -1]].forEach(function (c) {
        for (a = 0; a < 7; a++) fan += '<line x1="' + c[0] + '" y1="' + c[1] + '" x2="' + (c[0] + c[2] * (50 - a * 4)) + '" y2="' + (c[1] + c[3] * (4 + a * 7)) + '" stroke="#ddd" stroke-width="' + (0.6 + a * 0.18) + '"/>';
      });
      var grid = '';
      for (i = 1; i < 16; i++) grid += '<line x1="' + (i * 25) + '" y1="22" x2="' + (i * 25) + '" y2="278" stroke="#59606c" stroke-width=".5"/>';
      for (i = 1; i < 11; i++) grid += '<line x1="22" y1="' + (i * 25) + '" x2="378" y2="' + (i * 25) + '" stroke="#59606c" stroke-width=".5"/>';
      var gills = '';
      for (i = 0; i < 9; i++) gills += '<line x1="' + (200 + (i - 4) * 4) + '" y1="182" x2="' + (200 + (i - 4) * 10) + '" y2="196" stroke="#d8d8d8" stroke-width="1.4"/>';
      pic.innerHTML = '<svg class="tc" viewBox="0 0 400 300" preserveAspectRatio="none" aria-label="Test card. The channel is off air.">' +
        '<defs><pattern id="tvchk" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#e8e8e8"/><rect width="10" height="10" fill="#111"/><rect x="10" y="10" width="10" height="10" fill="#111"/></pattern>' +
        '<clipPath id="tvcap"><path d="M110 180 Q200 20 290 180 Z"/></clipPath></defs>' +
        '<rect width="400" height="300" fill="url(#tvchk)"/><rect x="20" y="20" width="360" height="260" fill="#2a2e37"/>' + grid + fan +
        '<g clip-path="url(#tvcap)">' + b + '</g><path d="M110 180 Q200 20 290 180 Z" fill="none" stroke="#fff" stroke-width="2"/>' +
        '<rect x="184" y="182" width="32" height="38" fill="#eee"/>' + gills +
        '<circle cx="60" cy="130" r="26" fill="none" stroke="#eee" stroke-width="1.5"/><circle cx="60" cy="130" r="14" fill="none" stroke="#eee" stroke-width="1.5"/><line x1="30" y1="130" x2="90" y2="130" stroke="#eee"/><line x1="60" y1="100" x2="60" y2="160" stroke="#eee"/>' +
        '<circle cx="340" cy="130" r="26" fill="none" stroke="#eee" stroke-width="1.5"/><circle cx="340" cy="130" r="14" fill="none" stroke="#eee" stroke-width="1.5"/><line x1="310" y1="130" x2="370" y2="130" stroke="#eee"/><line x1="340" y1="100" x2="340" y2="160" stroke="#eee"/>' +
        ramp + '<rect x="130" y="44" width="140" height="0" fill="none"/>' +
        '<rect x="150" y="26" width="100" height="14" fill="#000"/><text x="200" y="37" text-anchor="middle" font-family="Courier New,monospace" font-size="11" font-weight="bold" fill="#fff">MYC-1 OFF AIR</text>' +
        '<rect x="76" y="250" width="248" height="22" fill="#000"/><text x="200" y="265" text-anchor="middle" font-family="Courier New,monospace" font-size="10" fill="#ffe14a">TRANSMISSION RESUMES AT 06:00 (UNCONFIRMED)</text>' +
        '<rect class="tc-sweep" x="22" y="22" width="356" height="5" fill="#fff" opacity=".18"/></svg>' +
        '<div class="tc-cap">Press OK for the guide.</div>';
    }

    /* ================= channel: home shopping ================= */
    var shopW = null;
    function drawShop(c) {
      var items = H.works.filter(function (w) { return safeUrl(M.href(w)) && w.status !== 'workshop' && w.status !== 'planned'; });
      if (!items.length) items = H.works.slice();
      var i = (S.idx.shop || 0) % items.length, w = items[i]; shopW = w;
      var start = 49 + (hash(w.id) % 25000) / 100, hue = hash(w.title) % 360;
      var lines = ['Amazing value. Incredible value. The value is the price.', 'Not sold in stores because there is nothing to sell.', 'Order in the next few minutes and receive a second one. It is also free.', 'Shipping and handling: $0.00. Handling is also $0.00.', 'You could pay more. You would have to try.'];
      pic.innerHTML = '<div class="sh"><div class="sh-top"><b>CH ' + c.n + '</b> THE FREE CHANNEL<span class="js-clock"></span></div>' +
        '<div class="sh-main"><div class="sh-box" style="--h:' + hue + '"><span class="sh-new">NEW!</span><b>' + e(w.title) + '</b><i>' + e(w.kind) + '</i></div>' +
        '<div class="sh-txt"><h2>' + e(w.title) + '</h2><p>' + e(w.blurb) + '</p><p class="sh-l">' + e(lines[hash(w.id) % lines.length]) + '</p>' +
        '<div class="sh-was">Was $' + start.toFixed(2) + '</div><div class="sh-price" aria-live="off">$' + start.toFixed(2) + '</div><div class="sh-free">THAT IS RIGHT: FREE!</div>' +
        '<button type="button" class="pc-ok" data-ok>OK: order now</button></div></div>' +
        '<div class="sh-tick"><span>ORDER NOW &middot; ORDER NOW &middot; OPERATORS ARE STANDING BY (THEY ARE NOT REAL) &middot; ORDER NOW &middot; ALL ITEMS $0.00 &middot; ORDER NOW &middot; NO CARD NEEDED &middot;</span></div></div>';
      var pr = pic.querySelector('.sh-price'), t0 = Date.now(), dur = 13000, done = false, hold = 8500;
      cIv(function () {
        var p = (Date.now() - t0) / dur;
        if (p < 1) {
          var v = start * (1 - p) * (1 - p) * (0.97 + Math.random() * 0.06);
          pr.textContent = '$' + Math.max(0.01, v).toFixed(2);
        } else if (!done) {
          done = true; pr.textContent = '$0.00'; pr.classList.add('zero'); pic.querySelector('.sh').classList.add('free');
        } else if (Date.now() - t0 > dur + hold) { S.idx.shop = i + 1; rerender(); }
      }, 90);
      cIv(tickClock, 15000);
    }

    /* ================= channel: weather ================= */
    function wxData() {
      var d = new Date(), seed = hash(d.toDateString());
      function r(k) { var x = (seed ^ Math.imul(k, 2654435761)) >>> 0; x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; }
      var conds = ['Damp', 'Damper', 'Fungal fog', 'Spore burst', 'Mild rot', 'Drizzle, then mulch', 'Overcast with fruiting', 'Dew, all day'];
      var out = { spores: Math.round(1000 + r(1) * 98000), hum: Math.round(78 + r(2) * 22), temp: Math.round(5 + r(3) * 10), days: [] };
      out.dew = out.temp - Math.round(r(4) * 2);
      for (var i = 0; i < 5; i++) {
        var dd = new Date(d.getTime() + i * 86400000), hi = Math.round(6 + r(20 + i) * 9);
        out.days.push({ d: i === 0 ? 'Today' : DAYS[dd.getDay()], c: conds[Math.floor(r(30 + i) * conds.length)], hi: hi, lo: hi - 2 - Math.round(r(40 + i) * 3), idx: 1 + Math.floor(r(50 + i) * 5) });
      }
      return out;
    }
    function drawWeather(c) {
      var w = wxData(), days = '';
      w.days.forEach(function (d) {
        days += '<div class="wx-d"><b>' + d.d + '</b><span class="wx-i i' + d.idx + '"></span><em>' + e(d.c) + '</em><small>' + d.lo + '/' + d.hi + 'C</small></div>';
      });
      pic.innerHTML = '<div class="wx"><div class="wx-top"><b>CH ' + c.n + '</b> SPORE WEATHER<span class="js-clock"></span></div>' +
        '<div class="wx-main"><svg class="wx-map" viewBox="0 0 200 150" aria-label="Weather map">' +
        '<rect width="200" height="150" fill="#0b3a63"/><path d="M30 40 Q50 12 90 24 Q120 8 150 30 Q182 44 170 80 Q178 112 140 120 Q110 142 80 124 Q40 130 34 96 Q16 70 30 40Z" fill="#2f7a3c" stroke="#7fd08a" stroke-width="1.5"/>' +
        '<path d="M40 70 Q80 50 120 74 T170 70" fill="none" stroke="#bfe9ff" stroke-width="1" stroke-dasharray="3 2"/><path d="M44 96 Q84 76 124 100 T168 96" fill="none" stroke="#bfe9ff" stroke-width="1" stroke-dasharray="3 2"/>' +
        '<path d="M20 30 Q100 70 190 40" fill="none" stroke="#3f6bff" stroke-width="2"/><path d="M60 22 l4 7 l4 -7 M100 38 l4 7 l4 -7 M140 44 l4 7 l4 -7" fill="#3f6bff" stroke="#3f6bff"/>' +
        '<g font-family="Courier New,monospace" font-weight="bold" font-size="16" fill="#ffe14a"><text x="62" y="66">L</text><text x="128" y="106">H</text></g>' +
        '<g fill="#fff" font-family="Courier New,monospace" font-size="8"><text x="72" y="108">DAMP</text><text x="110" y="52">DAMPER</text><text x="48" y="48">FOG</text></g>' +
        '<line class="wx-sweep" x1="100" y1="75" x2="100" y2="0" stroke="#7fff9a" stroke-width="1.2" opacity=".5"/></svg>' +
        '<div class="wx-st"><div><small>SPORE COUNT</small><b>' + w.spores.toLocaleString('en-US') + '</b><em>per cubic metre</em></div>' +
        '<div><small>HUMIDITY</small><b>' + w.hum + '%</b><em>' + (w.hum > 95 ? 'effectively water' : 'fine for mushrooms') + '</em></div>' +
        '<div><small>TEMPERATURE</small><b>' + w.temp + 'C</b><em>dew point ' + w.dew + 'C</em></div>' +
        '<div><small>VISIBILITY</small><b>3 m</b><em>in the woods</em></div></div></div>' +
        '<div class="wx-days">' + days + '</div>' +
        '<div class="wx-tick"><span>The outlook is more of it. &middot; Hay fever sufferers should stay indoors; the spores are already inside. &middot; Frost is not expected, but would be tolerated. &middot; Sponsored by decomposition. &middot;</span></div></div>';
      cIv(tickClock, 15000);
    }

    /* ================= channel: teletext ================= */
    var SIGNS = ['Gills', 'Cap', 'Stipe', 'Spore', 'Ring', 'Volva', 'Hypha', 'Truffle', 'Lichen', 'Mould', 'Rust', 'Blight'];
    function mos(bits, cls) {
      if (!bits) return ' ';
      var P = ['0 0', '100% 0', '0 50%', '100% 50%', '0 100%', '100% 100%'], im = [], ps = [];
      for (var i = 0; i < 6; i++) if (bits & (1 << i)) { im.push('linear-gradient(currentColor,currentColor)'); ps.push(P[i]); }
      return '<i class="m ' + (cls || '') + '" style="background-image:' + im.join(',') + ';background-position:' + ps.join(',') + '"></i>';
    }
    /* bitmap (array of equal-length strings of X and .) to rows of mosaic cells; 2x3 pixels per cell */
    function pixRows(bm, clsOf) {
      var W = bm[0].length, rows = [];
      for (var cy = 0; cy < Math.ceil(bm.length / 3); cy++) {
        var s = '';
        for (var cx2 = 0; cx2 < Math.ceil(W / 2); cx2++) {
          var bits = 0;
          for (var sy = 0; sy < 3; sy++) for (var sx = 0; sx < 2; sx++) {
            var ch = (bm[cy * 3 + sy] || '').charAt(cx2 * 2 + sx);
            if (ch === 'X') bits |= 1 << (sy * 2 + sx);
          }
          s += mos(bits, clsOf ? clsOf(cy) : '');
        }
        rows.push(s);
      }
      return rows;
    }
    var LET = {
      M: ['X..X', 'XXXX', 'XXXX', 'X..X', 'X..X', 'X..X'], Y: ['X..X', 'X..X', '.XX.', '.XX.', '.XX.', '.XX.'],
      C: ['.XXX', 'X...', 'X...', 'X...', 'X...', '.XXX'], O: ['.XX.', 'X..X', 'X..X', 'X..X', 'X..X', '.XX.'],
      T: ['XXXX', '.XX.', '.XX.', '.XX.', '.XX.', '.XX.'], E: ['XXXX', 'X...', 'XXX.', 'X...', 'X...', 'XXXX'],
      X: ['X..X', 'X..X', '.XX.', '.XX.', 'X..X', 'X..X']
    };
    var SHROOM = ['...XXXXXX...', '.XXXXXXXXXX.', 'XXXX.XX.XXXX', 'XXX.XXXX.XXX', 'XXXXXXXXXXXX', '.XXXXXXXXXX.', '....XXXX....', '....XXXX....', '....XXXX....', '....XXXX....', '...XXXXXX...', '...XXXXXX...'];
    function logoRows() {
      var bm = ['', '', '', '', '', '']; 'MYCOTEXT'.split('').forEach(function (ch) { for (var i = 0; i < 6; i++) bm[i] += LET[ch][i] + '.'; });
      var a = pixRows(bm.map(function (r) { return r.slice(0, -1); }), function () { return 'c-y'; });
      var m = pixRows(SHROOM, function (r) { return r < 2 ? 'c-r' : 'c-w'; });
      return { word: a, shroom: m };
    }
    function pageT(s, n) { s = String(s); return s.length >= n ? s.slice(0, n) : s + Array(n - s.length + 1).join(' '); }
    function tx(cls, s) { return '<span class="' + cls + '">' + e(s) + '</span>'; }
    function tr(inner, extra) { return '<div class="tr' + (extra ? ' ' + extra : '') + '"' + '>' + (inner || '&nbsp;') + '</div>'; }
    function txt(lines, cls, pre) { return lines.map(function (l) { return tr(tx(cls || 'c-w', (pre == null ? ' ' : pre) + l)); }); }
    function pgLink(n, label, cls) { return '<span class="pg ' + (cls || 'c-g') + '" data-pg="' + n + '">' + e(label == null ? String(n) : label) + '</span>'; }

    var LOGN = H.log.length, FORT_PER = 5, LINK_PER = 5;
    function buildPage(n) {
      var body = [], title = '', next, i;
      if (n === 100) {
        var lg = logoRows();
        body.push(tr(''));
        for (i = 0; i < 4; i++) body.push(tr(' ' + (i < 2 ? lg.word[i] + '    ' : Array(29).join(' ')) + (lg.shroom[i] || '')));
        body.push(tr(tx('c-c', ' Text for everybody and nobody')));
        body.push(tr(''));
        [[101, 'News headlines'], [110, 'Latest news story'], [150, 'Horoscopes'], [160, 'Directory of other places'], [170, 'Spore weather'], [180, 'Programme notes (the works)'], [190, 'About this service'], [199, 'Closedown']].forEach(function (r) {
          body.push(tr(' ' + pgLink(r[0], r[0], 'c-y') + ' ' + tx('c-w', r[1])));
        });
        body.push(tr(''));
        body.push(tr(tx('c-m', ' Type any page number from 100 to 199.')));
        body.push(tr(tx('c-w', ' Page 404 is available on request.')));
        return { title: 'MYCOTEXT INDEX', body: body, tc: 'c-y' };
      }
      if (n === 101) {
        body.push(tr(''));
        H.log.slice(0, 15).forEach(function (l, k) {
          var ln = wrap(l.text, 32)[0] || '';
          body.push(tr(' ' + pgLink(110 + k, 110 + k, 'c-y') + ' ' + tx('c-w', clip(l.text, 33))));
        });
        body.push(tr(''));
        body.push(tr(tx('c-c', ' More: pages 110 to ' + (109 + LOGN))));
        return { title: 'NEWS HEADLINES', body: body, tc: 'c-w' };
      }
      if (n >= 110 && n < 110 + LOGN) {
        var L = H.log[n - 110];
        body.push(tr(''));
        body.push(tr(tx('c-c', ' ' + isoDate(L.date))));
        body.push(tr(''));
        body = body.concat(txt(wrap(L.text, 37), 'c-w'));
        body.push(tr(''));
        if (L.work) body.push(tr(tx('c-m', ' Re: ' + L.work)));
        body.push(tr(' ' + tx('c-w', 'Next story ') + pgLink(n + 1 < 110 + LOGN ? n + 1 : 101, n + 1 < 110 + LOGN ? n + 1 : 101, 'c-y')));
        return { title: 'NEWS ' + n, body: body, tc: 'c-w' };
      }
      if (n === 150) {
        body.push(tr(''));
        body.push(tr(tx('c-c', ' Your stars, as read from the substrate')));
        body.push(tr(''));
        for (i = 0; i < Math.ceil(H.fortunes.length / FORT_PER); i++) body.push(tr(' ' + pgLink(151 + i, 151 + i, 'c-y') + ' ' + tx('c-w', 'Signs ' + (i * FORT_PER + 1) + ' to ' + Math.min(H.fortunes.length, (i + 1) * FORT_PER))));
        body.push(tr(''));
        body.push(tr(tx('c-m', ' For entertainment only. As is all else.')));
        return { title: 'HOROSCOPES', body: body, tc: 'c-m' };
      }
      var fpages = Math.ceil(H.fortunes.length / FORT_PER);
      if (n > 150 && n <= 150 + fpages) {
        var f0 = (n - 151) * FORT_PER;
        body.push(tr(''));
        H.fortunes.slice(f0, f0 + FORT_PER).forEach(function (f, k) {
          body.push(tr(tx('c-y', ' ' + SIGNS[(f0 + k) % SIGNS.length].toUpperCase())));
          body = body.concat(txt(wrap(f, 37), 'c-w'));
          body.push(tr(''));
        });
        return { title: 'HOROSCOPES ' + n, body: body, tc: 'c-m' };
      }
      if (n === 160) {
        body.push(tr(''));
        body.push(tr(tx('c-c', ' Other places, found by looking')));
        body.push(tr(''));
        for (i = 0; i < Math.ceil(H.links.length / LINK_PER); i++) {
          var lk = H.links[i * LINK_PER];
          body.push(tr(' ' + pgLink(161 + i, 161 + i, 'c-y') + ' ' + tx('c-w', clip(lk.title, 18) + ' and ' + (Math.min(LINK_PER, H.links.length - i * LINK_PER) - 1) + ' more')));
        }
        body.push(tr(''));
        body.push(tr(tx('c-m', ' Tap a name to go there.')));
        return { title: 'DIRECTORY', body: body, tc: 'c-g' };
      }
      var lpages = Math.ceil(H.links.length / LINK_PER);
      if (n > 160 && n <= 160 + lpages) {
        var l0 = (n - 161) * LINK_PER;
        body.push(tr(''));
        H.links.slice(l0, l0 + LINK_PER).forEach(function (l) {
          var u = safeUrl(l.url);
          body.push('<div class="tr lk"' + (u ? ' data-open="' + e(u) + '"' : '') + '>' + tx('c-y', ' ' + clip(l.title, 38)) + '</div>');
          body = body.concat(wrap(l.blurb, 37).slice(0, 2).map(function (s) { return tr(tx('c-w', ' ' + s)); }));
          body.push(tr(''));
        });
        return { title: 'DIRECTORY ' + n, body: body, tc: 'c-g' };
      }
      if (n === 170) {
        var w = wxData();
        body.push(tr(''));
        body.push(tr(tx('c-c', ' Today')));
        body.push(tr(tx('c-w', ' Spore count  ') + tx('c-y', w.spores.toLocaleString('en-US') + '/m3')));
        body.push(tr(tx('c-w', ' Humidity     ') + tx('c-y', w.hum + '%')));
        body.push(tr(tx('c-w', ' Temperature  ') + tx('c-y', w.temp + 'C')));
        body.push(tr(tx('c-w', ' Visibility   ') + tx('c-y', '3 metres, in the woods')));
        body.push(tr(''));
        body.push(tr(tx('c-c', ' Outlook')));
        w.days.forEach(function (d) { body.push(tr(tx('c-w', ' ' + pageT(d.d, 6)) + tx('c-y', pageT(d.c, 24)) + tx('c-w', d.lo + '/' + d.hi + 'C'))); });
        body.push(tr(''));
        body.push(tr(tx('c-m', ' Full forecast on channel 10.')));
        return { title: 'SPORE WEATHER', body: body, tc: 'c-c' };
      }
      if (n === 180) {
        body.push(tr(''));
        body.push(tr(tx('c-c', ' Programme notes, by channel')));
        body.push(tr(''));
        H.phyla.forEach(function (p, k) { body.push(tr(' ' + pgLink(181 + k, 181 + k, 'c-y') + ' ' + tx('c-w', 'CH ' + (byNum && CH.filter(function (c) { return c.ph === p; })[0].n) + ' ' + p.name))); });
        return { title: 'PROGRAMME NOTES', body: body, tc: 'c-y' };
      }
      if (n > 180 && n <= 180 + H.phyla.length) {
        var ph = H.phyla[n - 181];
        body.push(tr(''));
        body = body.concat(txt(wrap(ph.blurb, 37), 'c-c'));
        body.push(tr(''));
        H.works.filter(function (x) { return x.phylum === ph.id; }).forEach(function (x) {
          body.push('<div class="tr lk" data-w="' + e(x.id) + '">' + tx('c-y', ' ' + clip(x.title, 26)) + tx('c-g', ' ' + clip(x.status, 10)) + '</div>');
        });
        return { title: ph.name.toUpperCase(), body: body, tc: 'c-y' };
      }
      if (n === 190) {
        body.push(tr(''));
        body = body.concat(txt(wrap(H.site.tagline, 37), 'c-y'));
        body.push(tr(''));
        body = body.concat(txt(wrap(H.site.about, 37), 'c-w'));
        body.push(tr(''));
        body.push(tr(tx('c-c', ' Free to copy. Licence: VPL.')));
        return { title: 'ABOUT', body: body, tc: 'c-c' };
      }
      if (n === 199) {
        body.push(tr(''));
        body = body.concat(txt(['This service is now closing down.', 'Please turn off your set.', 'It will not be turned off for you.', '', 'Goodnight. Mind the damp.'], 'c-y'));
        return { title: 'CLOSEDOWN', body: body, tc: 'c-r' };
      }
      body.push(tr(''));
      if (n < 100 || n > 199) body = body.concat(txt(['Pages run from 100 to 199.', 'Anything else is not broadcast.'], 'c-r'));
      else body = body.concat(txt(['Page ' + n + ' not found.', '', 'Try later. Or earlier.', '', 'Or try page 100.'], 'c-r'));
      body.push(tr(''));
      body.push(tr(' ' + pgLink(100, 100, 'c-y') + ' ' + tx('c-w', 'Index')));
      return { title: 'NOT FOUND', body: body, tc: 'c-r' };
    }
    var BODY_ROWS = 18;
    function renderPage() {
      var n = S.page, pg = buildPage(n), subs = Math.max(1, Math.ceil(pg.body.length / BODY_ROWS));
      if (S.sub >= subs) S.sub = 0;
      var rows = pg.body.slice(S.sub * BODY_ROWS, (S.sub + 1) * BODY_ROWS), d = new Date();
      var html = '<div class="ttx">' +
        tr(tx('c-w tx-pn', 'P' + n) + tx('c-w', ' ') + tx('c-g', 'MYCOTEXT ') + tx('c-w', n + ' ' + longDate(d) + ' ') + '<span class="js-clock c-w"></span>' + tx('c-w', '/' + pad2(d.getSeconds()))) +
        tr(tx(pg.tc || 'c-y', ' ' + pageT(pg.title, 33)) + tx('c-w', subs > 1 ? (S.sub + 1) + '/' + subs : '   '), 'bg-b');
      html += rows.join('');
      for (var i = rows.length; i < BODY_ROWS; i++) html += tr('');
      html += tr('', '') +
        '<div class="tr ft"><span class="bg-r c-w" data-pg="100">' + pageT(' Index', 10) + '</span><span class="bg-g c-k" data-pg="101">' + pageT(' News', 10) + '</span><span class="bg-y c-k" data-pg="150">' + pageT(' Stars', 10) + '</span><span class="bg-c c-k" data-pg="160">' + pageT(' Links', 10) + '</span></div></div>';
      pic.innerHTML = html;
      fit();
      var t = pic.querySelector('.ttx');
      if (t) { var ft = t.querySelector('.js-clock'); if (ft) ft.textContent = hhmm(d); }
      return subs;
    }
    function gotoPage(n) {
      if (S.ch !== 11) return;
      n = +n; if (!(n >= 0)) n = 100;
      S.page = n; S.sub = 0; S.buf = '';
      clearChan();
      var subs = renderPage();
      ttxTimers(subs);
    }
    function ttxTimers(subs) {
      if (subs > 1) cIv(function () { S.sub = (S.sub + 1) % subs; renderPage(); }, 9000);
      cIv(tickClock, 15000);
    }
    function drawTtx() {
      var subs = renderPage();
      ttxTimers(subs);
    }

    /* ---------- go ---------- */
    fit();
    to(fit, 60);
    powerOn();

    this._cleanup = function () {
      dead = true;
      ivs.forEach(clearInterval); tos.forEach(clearTimeout); clearChan();
      if (raf) cancelAnimationFrame(raf); raf = 0;
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', fit);
      if (AC) { try { AC.close(); } catch (er) {} AC = null; G = null; }
    };
  },
  destroy: function () {
    if (this._cleanup) { this._cleanup(); this._cleanup = null; }
  }
});
