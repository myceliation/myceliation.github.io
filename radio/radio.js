/* License: VPL (Viral Public License) - see ../LICENSE */
(function () {
'use strict';

var KEY = 'myc.radio.';
var CELL = 112;           /* width of one station on the dial, px */
var MAX_ERRORS = 8;       /* give up after this many dead tracks in a row */
var STATIC_MS = 600;
var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function $(id) { return document.getElementById(id); }
function store(k, v) { try { if (v === undefined) { return localStorage.getItem(KEY + k); } localStorage.setItem(KEY + k, String(v)); } catch (e) { return null; } }

var S = {
  stations: [], idx: 0, lists: {}, low: {}, loading: {},
  on: false, vol: 70, picture: false,
  hist: [], hp: -1, errs: 0,
  player: null, ready: false, apiState: 0, queued: null,
  tok: 0, watchdog: 0, hits: []
};

var el = {
  dialwin: $('dialwin'), track: $('track'), needle: $('needle'), display: $('display'), ticker: $('ticker'),
  now: $('now'), yt: $('yt'), msg: $('msg'), lamp: $('lamp'),
  tune: $('tuneknob'), vol: $('volknob'), vu: $('vu'), cloth: $('cloth'),
  power: $('power'), prev: $('prev'), next: $('next'), pic: $('pic'), tv: $('tv'),
  form: $('searchform'), q: $('q'), hits: $('hits')
};

function say(t) { el.msg.textContent = t || ''; }

/* ---------- stations and dial ---------- */
function buildDial() {
  el.track.style.width = (S.stations.length * CELL) + 'px';
  S.stations.forEach(function (st, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mark';
    b.style.left = (i * CELL) + 'px';
    b.setAttribute('data-i', i);
    b.setAttribute('aria-label', 'Tune to ' + st.name);
    var f = (88 + i * (20 / Math.max(1, S.stations.length - 1))).toFixed(1);
    b.innerHTML = '<b></b><span class="tick"></span><span class="nm"></span>';
    b.firstChild.textContent = f;
    b.lastChild.textContent = st.name;
    b.addEventListener('click', function () { tuneTo(i); });
    el.track.appendChild(b);
  });
  el.track.appendChild(el.needle);
  el.needle.setAttribute('aria-valuemax', S.stations.length - 1);
  el.tune.setAttribute('aria-valuemax', S.stations.length - 1);
}

function needleX(i) { return i * CELL + CELL / 2; }

function showDial(scroll) {
  el.needle.style.left = needleX(S.idx) + 'px';
  el.needle.setAttribute('aria-valuenow', S.idx);
  el.needle.setAttribute('aria-valuetext', S.stations[S.idx].name);
  el.tune.setAttribute('aria-valuenow', S.idx);
  el.tune.setAttribute('aria-valuetext', S.stations[S.idx].name);
  var n = S.stations.length - 1;
  el.tune.firstElementChild.style.transform = 'rotate(' + (-135 + 270 * (S.idx / Math.max(1, n))) + 'deg)';
  var marks = el.track.querySelectorAll('.mark');
  for (var i = 0; i < marks.length; i++) { marks[i].classList.toggle('on', i === S.idx); }
  if (scroll) {
    var left = Math.max(0, needleX(S.idx) - el.dialwin.clientWidth / 2);
    if (reduced || !el.dialwin.scrollTo) { el.dialwin.scrollLeft = left; }
    else { el.dialwin.scrollTo({ left: left, behavior: 'smooth' }); }
  }
}

function setTicker(text) {
  el.ticker.textContent = text;
  el.ticker.style.animation = 'none';
  void el.ticker.offsetWidth;
  el.ticker.style.animation = '';
}

/* ---------- static noise ---------- */
var actx = null, noiseBuf = null;
function staticBurst() {
  el.display.classList.add('staticking');
  setTimeout(function () { el.display.classList.remove('staticking'); }, STATIC_MS);
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return; }
    if (!actx) { actx = new AC(); }
    if (actx.state === 'suspended') { actx.resume(); }
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, Math.floor(actx.sampleRate * STATIC_MS / 1000), actx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
    }
    var src = actx.createBufferSource();
    var g = actx.createGain();
    var t = actx.currentTime;
    var peak = 0.02 + 0.13 * (S.vol / 100);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.05);
    g.gain.linearRampToValueAtTime(0, t + STATIC_MS / 1000);
    src.buffer = noiseBuf;
    src.connect(g); g.connect(actx.destination);
    src.start(t);
  } catch (e) { /* no audio: the visual static still shows */ }
}

/* ---------- data ---------- */
function loadStation(i) {
  var st = S.stations[i];
  if (S.lists[st.id]) { return Promise.resolve(S.lists[st.id]); }
  if (S.loading[st.id]) { return S.loading[st.id]; }
  say('Loading ' + st.name + '...');
  var p = fetch('data/' + st.id + '.json').then(function (r) {
    if (!r.ok) { throw new Error('HTTP ' + r.status); }
    return r.json();
  }).then(function (list) {
    S.lists[st.id] = list;
    S.low[st.id] = null;
    delete S.loading[st.id];
    say('');
    return list;
  }).catch(function (e) {
    delete S.loading[st.id];
    say('Could not load this station.');
    throw e;
  });
  S.loading[st.id] = p;
  return p;
}

/* ---------- tuning ---------- */
var tuneTimer = 0;
function tuneTo(i, quiet) {
  var n = S.stations.length;
  i = ((i % n) + n) % n;
  var changed = i !== S.idx;
  S.idx = i;
  store('station', S.stations[i].id);
  showDial(true);
  setTicker(S.stations[i].name + '  \u00b7  ' + S.stations[i].n.toLocaleString('en-US') + ' tracks');
  if (changed || !quiet) { staticBurst(); }
  el.hits.innerHTML = '';
  clearTimeout(tuneTimer);
  var tok = ++S.tok;
  if (S.on) {
    stopTrack();
    tuneTimer = setTimeout(function () {
      loadStation(S.idx).then(function () { if (tok === S.tok && S.on) { S.errs = 0; goNext(); } }, function () {});
    }, STATIC_MS * 0.8);
  }
}

/* ---------- history and picking ---------- */
function currentList() { return S.lists[S.stations[S.idx].id] || null; }

function pickRandom(list) {
  var recent = {};
  S.hist.slice(-30).forEach(function (h) { recent[h.t[0]] = 1; });
  var t = null;
  for (var k = 0; k < 12; k++) {
    t = list[Math.floor(Math.random() * list.length)];
    if (!recent[t[0]]) { break; }
  }
  return t;
}

function pushEntry(t) {
  S.hist = S.hist.slice(0, S.hp + 1);
  S.hist.push({ t: t, sid: S.stations[S.idx].id });
  if (S.hist.length > 200) { S.hist.shift(); }
  S.hp = S.hist.length - 1;
}

function goNext() {
  if (!S.on) { return; }
  if (S.hp < S.hist.length - 1) { S.hp++; return playEntry(S.hist[S.hp]); }
  var list = currentList();
  if (!list) {
    return loadStation(S.idx).then(function () { goNext(); }, function () {});
  }
  if (!list.length) { say('This station is empty.'); return; }
  pushEntry(pickRandom(list));
  playEntry(S.hist[S.hp]);
}

function goPrev() {
  if (!S.on) { return; }
  if (S.hp > 0) { S.hp--; playEntry(S.hist[S.hp]); } else { say('Nothing earlier.'); }
}

function showNow(t) {
  el.now.textContent = (t[1] || 'Untitled') + (t[2] ? ' \u2014 ' + t[2] : '');
  el.yt.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(t[0]);
  el.yt.hidden = false;
}

/* ---------- YouTube player ---------- */
function ensureApi() {
  if (S.apiState !== 0) { return; }
  S.apiState = 1;
  window.onYouTubeIframeAPIReady = makePlayer;
  var s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = function () { S.apiState = 0; say('Could not reach YouTube.'); };
  document.head.appendChild(s);
}

function makePlayer() {
  S.apiState = 2;
  S.player = new YT.Player('yt-player', {
    host: 'https://www.youtube-nocookie.com',
    width: '480', height: '270',
    playerVars: { playsinline: 1, rel: 0, controls: 1, origin: location.origin },
    events: {
      onReady: function () {
        S.ready = true;
        try { S.player.setVolume(S.vol); } catch (e) {}
        if (S.queued) { var q = S.queued; S.queued = null; playEntry(q); }
      },
      onStateChange: onState,
      onError: onError
    }
  });
}

function playEntry(e) {
  showNow(e.t);
  say('');
  clearTimeout(S.watchdog);
  if (!S.ready) { S.queued = e; ensureApi(); return; }
  try { S.player.loadVideoById(e.t[0]); S.player.setVolume(S.vol); } catch (err) { onError({ data: -1 }); return; }
  /* if nothing starts within 20 s, treat it as a dead track */
  S.watchdog = setTimeout(function () { onError({ data: 'timeout' }); }, 20000);
}

function stopTrack() {
  clearTimeout(S.watchdog);
  S.queued = null;
  if (S.ready) { try { S.player.stopVideo(); } catch (e) {} }
}

function onState(ev) {
  var st = ev.data;
  if (st === 1) { clearTimeout(S.watchdog); S.errs = 0; say(''); }
  if (st === 0) { clearTimeout(S.watchdog); goNext(); }
  S.playing = (st === 1);
}

function onError(ev) {
  clearTimeout(S.watchdog);
  if (!S.on) { return; }
  S.errs++;
  /* drop the dead track from history so Previous does not land on it */
  if (S.hp >= 0 && S.hist[S.hp]) { S.hist.splice(S.hp, 1); S.hp--; }
  if (S.errs >= MAX_ERRORS) {
    say('Too many tracks in a row would not play (' + S.errs + '). Tune another station or press Next.');
    S.errs = 0;
    return;
  }
  say('That track would not play. Skipping.');
  setTimeout(function () { if (S.on) { goNext(); } }, 400);
}

/* ---------- controls ---------- */
function setPower(on) {
  S.on = on;
  el.power.setAttribute('aria-pressed', on);
  el.lamp.classList.toggle('on', on);
  el.dialwin.classList.toggle('lit', on);
  if (on) {
    S.errs = 0;
    staticBurst();
    el.now.textContent = 'Warming up...';
    ensureApi();
    loadStation(S.idx).then(function () {
      if (!S.on) { return; }
      if (S.hp >= 0 && S.hist[S.hp]) { playEntry(S.hist[S.hp]); } else { goNext(); }
    }, function () {});
  } else {
    stopTrack();
    el.now.textContent = 'Radio off. Press power.';
    el.yt.hidden = true;
    say('');
  }
}

function playPause() {
  if (!S.on) { setPower(true); return; }
  if (!S.ready) { return; }
  try {
    if (S.player.getPlayerState() === 1) { S.player.pauseVideo(); say('Paused.'); }
    else { S.player.playVideo(); say(''); }
  } catch (e) {}
}

function setPicture(on) {
  S.picture = on;
  el.pic.setAttribute('aria-pressed', on);
  el.pic.textContent = on ? 'Hide the picture' : 'Show the picture';
  el.tv.classList.toggle('collapsed', !on);
}

function setVol(v) {
  S.vol = Math.max(0, Math.min(100, Math.round(v)));
  el.vol.setAttribute('aria-valuenow', S.vol);
  el.vol.firstElementChild.style.transform = 'rotate(' + (-135 + 270 * S.vol / 100) + 'deg)';
  store('volume', S.vol);
  if (S.ready) { try { S.player.setVolume(S.vol); } catch (e) {} }
}

/* needle: drag along the dial */
(function () {
  var dragging = false;
  function xOf(ev) { return ev.clientX - el.track.getBoundingClientRect().left; }
  el.needle.addEventListener('pointerdown', function (ev) {
    dragging = true; el.needle.classList.add('drag');
    el.needle.setPointerCapture(ev.pointerId); ev.preventDefault();
  });
  el.needle.addEventListener('pointermove', function (ev) {
    if (!dragging) { return; }
    var x = Math.max(0, Math.min(S.stations.length * CELL, xOf(ev)));
    el.needle.style.left = x + 'px';
    var i = Math.min(S.stations.length - 1, Math.floor(x / CELL));
    var marks = el.track.querySelectorAll('.mark');
    for (var k = 0; k < marks.length; k++) { marks[k].classList.toggle('on', k === i); }
  });
  function end(ev) {
    if (!dragging) { return; }
    dragging = false; el.needle.classList.remove('drag');
    var x = Math.max(0, Math.min(S.stations.length * CELL - 1, xOf(ev)));
    tuneTo(Math.floor(x / CELL));
  }
  el.needle.addEventListener('pointerup', end);
  el.needle.addEventListener('pointercancel', end);
  el.needle.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); ev.stopPropagation(); tuneTo(S.idx + (ev.key === 'ArrowRight' ? 1 : -1)); }
  });
})();

/* rotary knobs: drag up/right to turn up */
function knob(node, onTurn, onKey) {
  var start = null;
  node.addEventListener('pointerdown', function (ev) {
    start = { x: ev.clientX, y: ev.clientY };
    node.setPointerCapture(ev.pointerId); node.style.cursor = 'grabbing'; ev.preventDefault();
    node.focus();
  });
  node.addEventListener('pointermove', function (ev) {
    if (!start) { return; }
    var d = (ev.clientX - start.x) - (ev.clientY - start.y);
    var used = onTurn(d);
    if (used) { start = { x: ev.clientX, y: ev.clientY }; }
  });
  function up() { start = null; node.style.cursor = ''; }
  node.addEventListener('pointerup', up);
  node.addEventListener('pointercancel', up);
  node.addEventListener('keydown', function (ev) {
    var dir = (ev.key === 'ArrowUp' || ev.key === 'ArrowRight') ? 1 : (ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') ? -1 : 0;
    if (dir) { ev.preventDefault(); ev.stopPropagation(); onKey(dir); }
  });
}
knob(el.vol, function (d) { setVol(S.vol + d * 0.8); return true; }, function (dir) { setVol(S.vol + dir * 5); });
knob(el.tune, function (d) {
  if (Math.abs(d) < 28) { return false; }
  tuneTo(S.idx + (d > 0 ? 1 : -1)); return true;
}, function (dir) { tuneTo(S.idx + dir); });
el.vol.addEventListener('wheel', function (ev) { ev.preventDefault(); setVol(S.vol + (ev.deltaY < 0 ? 5 : -5)); }, { passive: false });

el.power.addEventListener('click', function () { setPower(!S.on); });
el.next.addEventListener('click', function () { if (!S.on) { setPower(true); } else { S.errs = 0; goNext(); } });
el.prev.addEventListener('click', function () { if (!S.on) { setPower(true); } else { S.errs = 0; goPrev(); } });
el.pic.addEventListener('click', function () { setPicture(!S.picture); });

document.addEventListener('keydown', function (ev) {
  var t = ev.target, tag = t && t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { return; }
  if (ev.ctrlKey || ev.metaKey || ev.altKey) { return; }
  if (ev.key === ' ' && tag !== 'BUTTON') { ev.preventDefault(); playPause(); }
  else if (ev.key === 'n' || ev.key === 'N') { if (S.on) { S.errs = 0; goNext(); } else { setPower(true); } }
  else if (ev.key === 'p' || ev.key === 'P') { goPrev(); }
  else if (ev.key === 'ArrowRight') { ev.preventDefault(); tuneTo(S.idx + 1); }
  else if (ev.key === 'ArrowLeft') { ev.preventDefault(); tuneTo(S.idx - 1); }
});

/* ---------- search ---------- */
function lowList(id) {
  if (!S.low[id]) {
    S.low[id] = S.lists[id].map(function (t) { return ((t[1] || '') + ' ' + (t[2] || '')).toLowerCase(); });
  }
  return S.low[id];
}

function search(term) {
  var id = S.stations[S.idx].id;
  term = term.trim().toLowerCase();
  S.hits = [];
  el.hits.innerHTML = '';
  if (!term || !S.lists[id]) { return; }
  var low = lowList(id), words = term.split(/\s+/), list = S.lists[id];
  for (var i = 0; i < low.length && S.hits.length < 40; i++) {
    var ok = true;
    for (var w = 0; w < words.length; w++) { if (low[i].indexOf(words[w]) < 0) { ok = false; break; } }
    if (ok) { S.hits.push(list[i]); }
  }
  if (!S.hits.length) { say('No match in this station.'); return; }
  say(S.hits.length + (S.hits.length === 40 ? '+' : '') + ' found.');
  S.hits.forEach(function (t) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button';
    b.appendChild(document.createTextNode(t[1] || 'Untitled'));
    if (t[2]) { var sm = document.createElement('small'); sm.textContent = ' \u2014 ' + t[2]; b.appendChild(sm); }
    b.addEventListener('click', function () { playHit(t); });
    li.appendChild(b); el.hits.appendChild(li);
  });
}

function playHit(t) {
  S.errs = 0;
  if (!S.on) {
    S.on = true; el.power.setAttribute('aria-pressed', true); el.lamp.classList.add('on'); el.dialwin.classList.add('lit');
    ensureApi();
  }
  pushEntry(t);
  playEntry(S.hist[S.hp]);
}

var searchTimer = 0;
el.q.addEventListener('input', function () {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    var v = el.q.value;
    loadStation(S.idx).then(function () { search(v); }, function () {});
  }, 200);
});
el.form.addEventListener('submit', function (ev) {
  ev.preventDefault();
  loadStation(S.idx).then(function () {
    search(el.q.value);
    if (S.hits.length) { playHit(S.hits[0]); }
  }, function () {});
});

/* ---------- fake VU meter (the iframe cannot be measured) ---------- */
(function () {
  var c = el.vu, x = c.getContext('2d'), level = 0, target = 0, last = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (ts - last < 50) { return; }
    last = ts;
    if (S.on && S.playing) {
      if (Math.random() < 0.35) { target = 0.25 + Math.random() * 0.6 * (0.4 + S.vol / 166); }
    } else { target = 0; }
    level += (target - level) * 0.35;
    var w = c.width, h = c.height;
    x.fillStyle = '#f3e2a8'; x.fillRect(0, 0, w, h);
    var cx = w / 2, cy = h * 1.05, r = h * 0.82;
    x.strokeStyle = '#3a2208'; x.lineWidth = 1;
    for (var k = 0; k <= 10; k++) {
      var a = Math.PI * (1.2 + 0.6 * k / 10);
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      x.lineTo(cx + Math.cos(a) * (r - (k % 5 === 0 ? 9 : 5)), cy + Math.sin(a) * (r - (k % 5 === 0 ? 9 : 5)));
      x.stroke();
    }
    x.strokeStyle = '#b02a1a'; x.lineWidth = 3;
    x.beginPath(); x.arc(cx, cy, r + 3, Math.PI * 1.5, Math.PI * 1.8); x.stroke();
    var ang = Math.PI * (1.2 + 0.6 * Math.min(1, level));
    x.strokeStyle = '#1a0f07'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(ang) * (r - 2), cy + Math.sin(ang) * (r - 2)); x.stroke();
  }
  requestAnimationFrame(frame);
})();

/* ---------- speaker cloth: a mycelium pattern ---------- */
function drawCloth() {
  var c = el.cloth, box = c.parentNode;
  var w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) { return; }
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = w * dpr; c.height = h * dpr;
  var x = c.getContext('2d');
  x.scale(dpr, dpr);
  x.fillStyle = '#3a2412'; x.fillRect(0, 0, w, h);
  /* cloth weave */
  x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 1;
  for (var i = 0; i < w; i += 3) { x.beginPath(); x.moveTo(i + .5, 0); x.lineTo(i + .5, h); x.stroke(); }
  x.strokeStyle = 'rgba(255,220,150,.06)';
  for (var j = 0; j < h; j += 3) { x.beginPath(); x.moveTo(0, j + .5); x.lineTo(w, j + .5); x.stroke(); }
  /* hyphae, seeded so the pattern is the same every time */
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var stack = [], roots = 9, M = Math.min(w, h);
  for (var r = 0; r < roots; r++) {
    var a0 = r / roots * Math.PI * 2 + rnd() * 0.5;
    stack.push({ x: w / 2, y: h / 2, a: a0, len: 0, wd: 2.4, max: M * 0.35 + rnd() * M * 0.25 });
  }
  var guard = 0;
  while (stack.length && guard++ < 6000) {
    var p = stack.pop();
    if (p.wd < 0.35 || p.x < -10 || p.y < -10 || p.x > w + 10 || p.y > h + 10) { continue; }
    var step = 5 + rnd() * 3, na = p.a + (rnd() - 0.5) * 0.7;
    var nx = p.x + Math.cos(na) * step, ny = p.y + Math.sin(na) * step;
    x.strokeStyle = 'rgba(' + (225 - p.wd * 8 | 0) + ',' + (200 - p.wd * 10 | 0) + ',150,' + Math.min(.8, .25 + p.wd * .25) + ')';
    x.lineWidth = p.wd; x.lineCap = 'round';
    x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(nx, ny); x.stroke();
    var len = p.len + step, wd = p.wd * 0.985;
    if (len < p.max) { stack.push({ x: nx, y: ny, a: na, len: len, wd: wd, max: p.max }); }
    else if (p.wd > 0.5) { /* tip fruits as a dot */ x.fillStyle = 'rgba(240,215,160,.5)'; x.beginPath(); x.arc(nx, ny, 1.4, 0, 7); x.fill(); }
    if (rnd() < 0.09) { stack.push({ x: nx, y: ny, a: na + (rnd() < .5 ? -1 : 1) * (0.5 + rnd() * 0.7), len: len, wd: wd * 0.7, max: len + M * 0.1 + rnd() * M * 0.25 }); }
    if (rnd() < 0.015) { x.fillStyle = 'rgba(240,215,160,.35)'; x.beginPath(); x.arc(nx, ny, 2.5, 0, 7); x.fill(); }
  }
  /* shade the edges like a cloth stretched over a frame */
  var g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
}
var resizeTimer = 0;
window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawCloth, 150); });

/* ---------- start ---------- */
fetch('data/stations.json').then(function (r) { return r.json(); }).then(function (list) {
  S.stations = list;
  buildDial();
  var v = parseInt(store('volume'), 10);
  setVol(isNaN(v) ? 70 : v);
  var saved = store('station'), i = 0;
  for (var k = 0; k < list.length; k++) { if (list[k].id === saved) { i = k; } }
  S.idx = i;
  showDial(true);
  setTicker(list[i].name + '  \u00b7  ' + list[i].n.toLocaleString('en-US') + ' tracks');
  drawCloth();
}).catch(function () {
  say('Could not load the station list.');
});
drawCloth();
})();
