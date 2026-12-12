/* Holiday decorations and music for the subpages. Standalone: it needs no MYC engine.
   It works out today's occasion with the same windows as assets/holiday.js (keep the two tables in step),
   adds a body class occ-<id>, a light particle layer and a corner badge that turns decorations off and on
   (localStorage myc.holiday, the same key as the main site: null is automatic, false is off).
   ?occasion=ID pins an occasion. On the first click, tap or key press it starts that occasion's music
   (pre-1926 recordings, or a YouTube no-cookie embed) and shows a "now playing" chip.
   On the main site holiday.js loads this file with data-music-only, and only the music part runs.
   License: VPL. */
(function () {
  'use strict';
  var script = document.currentScript;
  var MUSIC_ONLY = !!(script && script.getAttribute('data-music-only'));
  var BASE = script && script.src ? script.src.replace(/assets\/holiday-sub\.js.*$/, '') : '';
  var KEY = 'myc.holiday', STOPKEY = 'myc.holiday-music';

  /* ---------- dates (same as holiday.js) ---------- */
  function D(y, m, d, h) { return new Date(y, m - 1, d, h || 0); }
  function addDays(dt, n) { var x = new Date(dt); x.setDate(x.getDate() + n); return x; }
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31);
    return D(y, mo, ((h + l - 7 * m + 114) % 31) + 1);
  }
  function nthWeekday(y, m, wd, n) { var first = D(y, m, 1).getDay(); return D(y, m, 1 + ((wd - first + 7) % 7) + 7 * (n - 1)); }
  var LUNAR = { 2024: [2, 10], 2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8] };
  var DIWALI = { 2024: [11, 1], 2025: [10, 21], 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2], 2033: [10, 22], 2034: [11, 10], 2035: [10, 30] };
  var HANUKKAH = { 2024: [12, 25], 2025: [12, 14], 2026: [12, 4], 2027: [12, 24], 2028: [12, 12], 2029: [12, 1], 2030: [12, 20], 2031: [12, 9], 2032: [11, 27], 2033: [12, 16], 2034: [12, 6], 2035: [12, 25] };
  function table(t, y, before, after, hour) { var v = t[y]; if (!v) return null; var s = D(y, v[0], v[1], hour || 0); return [addDays(s, -before), addDays(s, after)]; }

  var OCC = [
    { id: 'newyear', name: 'New Year', emoji: '🎆', p: 9, fx: 'fireworks', accent: '#ffd700', win: function (y) { return [D(y, 12, 31, 12), D(y + 1, 1, 1, 18)]; } },
    { id: 'lunarnewyear', name: 'Lunar New Year', emoji: '🏮', p: 7, fx: 'lanterns', accent: '#d4001a', win: function (y) { return table(LUNAR, y, 1, 15); } },
    { id: 'valentine', name: "St Valentine's Day", emoji: '💘', p: 7, fx: 'hearts', accent: '#e0115f', win: function (y) { return [D(y, 2, 13, 12), D(y, 2, 15)]; } },
    { id: 'mardigras', name: 'Mardi Gras', emoji: '🎭', p: 7, fx: 'confetti', accent: '#6a0dad', colors: ['#6a0dad', '#00a650', '#ffc72c'],
      win: function (y) { var e = easter(y); return [addDays(e, -52), addDays(e, -46)]; } },
    { id: 'stpatrick', name: "St Patrick's Day", emoji: '☘', p: 7, fx: 'leaves', accent: '#169b62', colors: ['#169b62', '#2db84d', '#0b6e3a'], win: function (y) { return [D(y, 3, 16, 12), D(y, 3, 18)]; } },
    { id: 'easter', name: 'Easter', emoji: '🥚', p: 7, fx: 'petals', accent: '#b39ddb', colors: ['#f8bbd0', '#b3e5fc', '#fff59d', '#c5e1a5', '#d1c4e9'],
      win: function (y) { var e = easter(y); return [addDays(e, -7), addDays(e, 2)]; } },
    { id: 'aprilfools', name: "April Fools' Day", emoji: '🃏', p: 8, fx: 'confetti', accent: '#ff00ff', win: function (y) { return [D(y, 4, 1), D(y, 4, 1, 12)]; } },
    { id: 'mayday', name: 'May Day and Beltane', emoji: '🌸', p: 7, fx: 'petals', accent: '#ec407a', colors: ['#f8bbd0', '#ffffff', '#f48fb1'], win: function (y) { return [D(y, 4, 30, 18), D(y, 5, 2)]; } },
    { id: 'midsummer', name: 'Midsummer', emoji: '🌞', p: 7, fx: 'fireflies', accent: '#f9a825', win: function (y) { return [D(y, 6, 20), D(y, 6, 25)]; } },
    { id: 'july4', name: 'Fourth of July', emoji: '🎇', p: 7, fx: 'fireworks', accent: '#b22234', colors: ['#b22234', '#ffffff', '#3c3b6e'], win: function (y) { return [D(y, 7, 3, 18), D(y, 7, 5, 2)]; } },
    { id: 'halloween', name: 'Halloween and Samhain', emoji: '🎃', p: 7, fx: 'bats', accent: '#ff7518', win: function (y) { return [D(y, 10, 24), D(y, 11, 1, 6)]; } },
    { id: 'muertos', name: 'Día de Muertos', emoji: '💀', p: 7, fx: 'petals', accent: '#ff8f00', colors: ['#ff8f00', '#ffb300', '#e65100', '#c2185b'], win: function (y) { return [D(y, 11, 1, 6), D(y, 11, 3)]; } },
    { id: 'diwali', name: 'Diwali', emoji: '🪔', p: 7, fx: 'sparks', accent: '#ff9933', win: function (y) { return table(DIWALI, y, 2, 3, 0); } },
    { id: 'thanksgiving', name: 'Thanksgiving', emoji: '🍂', p: 6, fx: 'leaves', accent: '#bf5700', colors: ['#bf5700', '#d2691e', '#8b4513', '#e0a030'],
      win: function (y) { var t = nthWeekday(y, 11, 4, 4); return [addDays(t, -1), addDays(t, 3)]; } },
    { id: 'hanukkah', name: 'Hanukkah', emoji: '🕎', p: 4, fx: 'sparks', accent: '#1e5aa8', colors: ['#ffffff', '#9ec9ff', '#ffd700'], win: function (y) { return table(HANUKKAH, y, 0, 8, 17); } },
    { id: 'yule', name: 'Winter solstice and Yule', emoji: '🌲', p: 4, fx: 'snow', accent: '#1b5e20', win: function (y) { return [D(y, 12, 20, 18), D(y, 12, 23)]; } },
    { id: 'christmas', name: 'Christmas', emoji: '🎄', p: 5, fx: 'snow', accent: '#c8102e', win: function (y) { return [D(y, 12, 1), D(y + 1, 1, 7)]; } }
  ];
  function byId(id) { for (var i = 0; i < OCC.length; i++) if (OCC[i].id === id) return OCC[i]; return null; }
  function activeAt(d) {
    var y = d.getFullYear(), out = [];
    OCC.forEach(function (o) { [y - 1, y].some(function (yy) { var w = o.win(yy); if (w && d >= w[0] && d < w[1]) { out.push(o); return true; } return false; }); });
    return out.sort(function (a, b) { return b.p - a.p; });
  }

  /* ---------- storage ---------- */
  function lsGet() { try { var v = localStorage.getItem(KEY); return v === null ? null : JSON.parse(v); } catch (e) { return null; } }
  function lsSet(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  var q = new URLSearchParams(location.search).get('occasion');
  var pinned = q && byId(q) ? byId(q) : null;
  var off = !pinned && lsGet() === false;
  function now() {
    if (MUSIC_ONLY) { var f = window.MYC_HOL_NOW; return typeof f === 'function' ? f() : null; }
    if (off) return null;
    return pinned || activeAt(new Date())[0] || null;
  }

  /* ---------- particles (the same shapes as holiday.js) ---------- */
  var cv, ctx, raf, parts = [], W, H, fx, cols, night;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RAINBOW = ['#ff4040', '#ffd700', '#40c040', '#40a0ff', '#c060ff', '#ff80c0'];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function make(any) {
    var c = pick(cols), y = any ? rnd(0, H) : -10;
    switch (fx) {
      case 'lanterns': case 'hearts': case 'sparks':
        return { x: rnd(0, W), y: any ? rnd(0, H) : H + 20, vy: -rnd(.3, fx === 'sparks' ? 1.6 : .9), w: rnd(0, 6.28), r: fx === 'sparks' ? rnd(1, 2.2) : rnd(5, 10), c: c };
      case 'fireflies': return { x: rnd(0, W), y: rnd(H * .3, H), vx: rnd(-.3, .3), vy: rnd(-.3, .3), w: rnd(0, 6.28), r: rnd(1.2, 2.4), c: '#e8ff70' };
      case 'bats': return { x: any ? rnd(0, W) : -30, y: rnd(20, H * .6), vx: rnd(.8, 2.2), w: rnd(0, 6.28), r: rnd(6, 12), c: '#111' };
      case 'fireworks': return { x: rnd(W * .1, W * .9), y: H + 5, vy: -rnd(4, 7), top: rnd(H * .1, H * .45), c: c, sparks: null };
      default: return { x: rnd(0, W), y: y, vy: rnd(.3, 1.4), w: rnd(0, 6.28), r: fx === 'snow' ? rnd(.8, 3.2) : rnd(3, 7), rot: rnd(0, 6.28), vr: rnd(-.05, .05), c: c };
    }
  }
  function drawHeart(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y + r * .4); ctx.bezierCurveTo(x - r, y - r * .5, x - r * .3, y - r * 1.1, x, y - r * .3);
    ctx.bezierCurveTo(x + r * .3, y - r * 1.1, x + r, y - r * .5, x, y + r * .4); ctx.fill(); }
  function step() {
    ctx.clearRect(0, 0, W, H);
    parts.forEach(function (p, i) {
      if (fx === 'fireworks') {
        if (!p.sparks) { if (!reduce) p.y += p.vy; ctx.fillStyle = '#fff'; ctx.fillRect(p.x, p.y, 2, 4);
          if (p.y <= p.top) { p.sparks = []; for (var k = 0; k < 40; k++) { var a = k / 40 * 6.28, s = rnd(1, 3.2); p.sparks.push([p.x, p.y, Math.cos(a) * s, Math.sin(a) * s]); } p.t = 0; } }
        else { p.t++; ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - p.t / 70);
          p.sparks.forEach(function (s) { s[0] += s[2]; s[1] += s[3]; s[3] += .05; ctx.fillRect(s[0], s[1], 2, 2); });
          ctx.globalAlpha = 1; if (p.t > 70) parts[i] = make(); }
        return;
      }
      if (!reduce) {
        if (fx === 'fireflies') { p.w += .03; p.x += p.vx + Math.sin(p.w) * .3; p.y += p.vy + Math.cos(p.w * .7) * .3; if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) parts[i] = make(true); }
        else if (fx === 'bats') { p.w += .25; p.x += p.vx; p.y += Math.sin(p.w * .3) * .8; if (p.x > W + 30) parts[i] = make(); }
        else if (p.vy < 0) { p.y += p.vy; p.w += .03; p.x += Math.sin(p.w) * .4; if (p.y < -20) parts[i] = make(); }
        else { p.y += p.vy; p.w += .02; p.x += Math.sin(p.w) * (fx === 'snow' ? .4 : 1); p.rot += p.vr; if (p.y > H + 10) parts[i] = make(); }
      }
      ctx.fillStyle = p.c;
      if (fx === 'snow') { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); }
      else if (fx === 'fireflies') { ctx.globalAlpha = (night ? .5 : .2) + .5 * Math.abs(Math.sin(p.w * 2)); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; }
      else if (fx === 'bats') { var f = Math.sin(p.w) * p.r * .6; ctx.beginPath(); ctx.moveTo(p.x - p.r, p.y - f); ctx.lineTo(p.x - p.r * .3, p.y); ctx.lineTo(p.x, p.y - p.r * .3);
        ctx.lineTo(p.x + p.r * .3, p.y); ctx.lineTo(p.x + p.r, p.y - f); ctx.lineTo(p.x, p.y + p.r * .4); ctx.closePath(); ctx.fill(); }
      else if (fx === 'hearts') drawHeart(p.x, p.y, p.r);
      else if (fx === 'lanterns') { ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * .8, p.r, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#ffd700'; ctx.fillRect(p.x - p.r * .5, p.y - p.r - 2, p.r, 2); ctx.fillRect(p.x - .5, p.y + p.r, 1, p.r * .6); }
      else if (fx === 'sparks') { ctx.globalAlpha = .6 + .4 * Math.sin(p.w * 5); ctx.fillRect(p.x, p.y, p.r, p.r); ctx.globalAlpha = 1; }
      else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        if (fx === 'confetti') ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        else { ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * (fx === 'leaves' ? .55 : .4), 0, 0, 6.28); ctx.fill(); }
        ctx.restore(); }
    });
    raf = requestAnimationFrame(step);
  }
  function size() { if (!cv) return; var dpr = window.devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function particles(o) {
    if (cv) { cancelAnimationFrame(raf); cv.remove(); cv = null; }
    if (!o) return;
    cv = document.createElement('canvas'); cv.id = 'occ-sub-fx'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:9000';
    document.body.appendChild(cv); ctx = cv.getContext('2d'); size();
    night = new Date().getHours(); night = night >= 19 || night < 6;
    fx = o.fx; cols = o.colors || (fx === 'snow' ? ['rgba(255,255,255,.9)'] : fx === 'confetti' ? RAINBOW : fx === 'hearts' ? ['#e0115f', '#ff6f91', '#ffb3c6'] :
      fx === 'lanterns' ? ['#d4001a', '#e8341c'] : fx === 'sparks' ? ['#ffd700', '#ff9933', '#fff3b0'] : fx === 'fireworks' ? RAINBOW : [o.accent]);
    var base = fx === 'fireworks' ? 5 : fx === 'bats' ? 14 : fx === 'lanterns' ? 22 : Math.min(160, Math.round(W * H / 9000));
    var n = Math.max(fx === 'fireworks' ? 1 : 3, Math.round(base * .35));
    parts = []; for (var i = 0; i < n; i++) parts.push(make(true));
    step();
  }
  window.addEventListener('resize', size);

  /* ---------- body class, particles, badge ---------- */
  var badge;
  function cleanBody() { document.body.className = document.body.className.replace(/(^|\s)occ(-\S+)?(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(); }
  function paint() {
    var o = now();
    cleanBody();
    if (o) document.body.classList.add('occ', 'occ-' + o.id, 'occ-s1');
    particles(o);
    var shown = o || pinned || activeAt(new Date())[0];
    if (!badge) {
      badge = document.createElement('button'); badge.type = 'button'; badge.id = 'occ-badge';
      badge.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;width:2.2rem;height:2.2rem;border-radius:50%;border:1px solid rgba(0,0,0,.4);background:rgba(255,255,255,.88);font-size:1.25rem;line-height:1;cursor:pointer;padding:0';
      badge.addEventListener('click', function () {
        if (off) { off = false; lsSet(null); } else { off = true; lsSet(false); stop(false); }
        paint();
      });
      document.body.appendChild(badge);
    }
    if (!shown) { badge.hidden = true; return; }
    badge.hidden = false;
    badge.textContent = shown.emoji;
    badge.setAttribute('aria-pressed', off ? 'false' : 'true');
    badge.style.opacity = off ? '.45' : '1';
    badge.title = shown.name + (off ? ': decorations off. Click to turn them on.' : ': decorations on. Click to turn them off.');
    badge.setAttribute('aria-label', badge.title);
  }

  /* ---------- music ---------- */
  var dataP = null, audio = null, chip = null, yt = null, playing = null, listening = false;
  function getJSON(u) { return fetch(BASE + u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function load() { return dataP || (dataP = Promise.all([getJSON('data/holiday-audio.json'), getJSON('data/holiday-yt.json').catch(function () { return {}; })]).catch(function (x) { dataP = null; throw x; })); }
  function showChip(text) {
    if (!chip) {
      chip = document.createElement('div'); chip.id = 'occ-music'; chip.setAttribute('role', 'status');
      chip.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:9999;max-width:min(26rem,calc(100vw - 16px));background:rgba(255,255,255,.92);color:#222;border:1px solid rgba(0,0,0,.4);border-radius:1rem;padding:.2rem .7rem;font:13px/1.4 system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25)';
      document.body.appendChild(chip);
    }
    chip.textContent = '';
    var s = document.createElement('span'); s.textContent = '♪ now playing ' + text + ' ('; chip.appendChild(s);
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'stop';
    b.style.cssText = 'border:0;background:none;color:#0645ad;text-decoration:underline;cursor:pointer;font:inherit;padding:0';
    b.addEventListener('click', function (e) { e.stopPropagation(); stop(true); });
    chip.appendChild(b); var c = document.createElement('span'); c.textContent = ')'; chip.appendChild(c);
  }
  function stop(remember) {
    if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio.removeAttribute('src'); audio.load(); audio = null; }
    if (yt) { yt.remove(); yt = null; }
    if (chip) { chip.remove(); chip = null; }
    playing = null;
    if (remember) ssSet(STOPKEY, 'stop');
  }
  function playYT(list, label, id) {
    var ids = list.map(function (v) { return v.id; });
    yt = document.createElement('iframe'); yt.title = label; yt.setAttribute('allow', 'autoplay; encrypted-media');
    yt.style.cssText = 'position:fixed;left:-400px;bottom:0;width:200px;height:200px;border:0';
    yt.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ids[0]) + '?autoplay=1&loop=1&playlist=' + ids.map(encodeURIComponent).join(',');
    document.body.appendChild(yt);
    playing = id; showChip(label);
  }
  function playTracks(tracks, id, fallback) {
    var i = 0, fails = 0;
    audio = new Audio(); audio.volume = .35; audio.preload = 'auto';
    function go() {
      var t = tracks[i % tracks.length];
      audio.src = t.src;
      var p = audio.play();
      if (p && p.catch) p.catch(function () { /* blocked or failed: onerror handles failed loads */ });
      showChip(t.t + (t.by ? ', ' + t.by : '') + ' (' + t.y + ')');
    }
    audio.onended = function () { fails = 0; i++; go(); };
    audio.onerror = function () {
      fails++;
      if (fails >= tracks.length) { stop(false); if (fallback) playYT(fallback.videos, fallback.label, id); return; }
      i++; go();
    };
    playing = id; go();
  }
  function start(id, force) {
    if (!id || (!force && ssGet(STOPKEY) === 'stop')) return;
    if (force) ssSet(STOPKEY, '');
    if (playing === id) return;
    stop(false);
    var token = {}; start.t = token;
    load().then(function (r) {
      if (start.t !== token || playing || (!force && document.getElementById('zh-music-chip'))) return;
      if (!force && (ssGet(STOPKEY) === 'stop' || !now() || now().id !== id)) return;
      var A = (r[0][id] || []).slice().sort(function () { return Math.random() - .5; }), Y = r[1][id];
      if (A.length) playTracks(A, id, Y);
      else if (Y && Y.videos && Y.videos.length) playYT(Y.videos, Y.label, id);
    }).catch(function () {});
  }
  /* the first click, tap or key press: browsers allow sound after that */
  function gesture(e) {
    var t = e.target;
    if (t && t.closest && t.closest('#occ-music,#occ-badge,[data-holiday]')) return;
    var o = now(); if (!o || playing || ssGet(STOPKEY) === 'stop' || document.getElementById('zh-music-chip')) return;
    start(o.id, false);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (n) { document.addEventListener(n, gesture, true); });
  /* the main site tells us when decorations or the occasion change */
  document.addEventListener('myc-holiday-change', function () {
    var o = now(), was = playing;
    if (!o) { stop(false); return; }
    if (was && was !== o.id) { stop(false); start(o.id, false); }
  });

  window.MYC_HOL = { OCC: OCC, activeAt: activeAt, byId: byId, now: now, start: start, stop: stop, playing: function () { return playing; } };

  if (!MUSIC_ONLY) {
    var go = function () { paint(); };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }
})();
