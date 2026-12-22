(function () {
  'use strict';
  var KEY = 'myc.beatup3';
  var W = 640, H = 384, T = 32, GY = 352, CY = 32, X0 = 32, X1 = 608, G = 1500, HH = 72;
  var COLS = 18; // interior columns 1..18

  // ---------- traps ----------
  var TR = [
    { id: 'spikes', name: 'Floor spikes', short: 'Spikes', layer: 'f', cost: 0, dmg: 9, cd: 1.4, dur: .7, tip: 'Pops up. Cheap and rude.' },
    { id: 'banana', name: 'Banana peel', short: 'Banana', layer: 'f', cost: 10, dmg: 4, cd: 5, dur: .6, tip: 'Slip, fly, land badly.' },
    { id: 'spring', name: 'Spring board', short: 'Spring', layer: 'f', cost: 30, dmg: 3, cd: 2.5, dur: .5, tip: 'Launches it to the ceiling.' },
    { id: 'cspikes', name: 'Ceiling spikes', short: 'Roof spikes', layer: 'c', cost: 60, dmg: 14, cd: 2, dur: .7, tip: 'Pair with a spring.' },
    { id: 'anvil', name: 'Falling anvil', short: 'Anvil', layer: 'c', cost: 100, dmg: 28, cd: 3.5, dur: 1.3, tip: 'Flattens whatever is under it.' },
    { id: 'electric', name: 'Electric floor', short: 'Zap floor', layer: 'f', cost: 160, dmg: 3, cd: 3, dur: 1, tip: 'Three tiles of buzz.' },
    { id: 'saw', name: 'Saw on a rail', short: 'Saw', layer: 'f', cost: 240, dmg: 11, cd: 3.5, dur: 1.4, tip: 'Runs along a five tile rail.' },
    { id: 'flame', name: 'Flamethrower', short: 'Flame', layer: 'f', cost: 340, dmg: 5, cd: 3, dur: 1.3, tip: 'Toast. Cartoon toast.' },
    { id: 'acid', name: 'Acid drip', short: 'Acid', layer: 'c', cost: 470, dmg: 3, cd: 3.5, dur: 2, tip: 'Green goo that keeps eating.' },
    { id: 'crusher', name: 'Crusher ceiling', short: 'Crusher', layer: 'c', cost: 640, dmg: 38, cd: 4, dur: 1.6, tip: 'Big slab. Big squash.' },
    { id: 'spore', name: 'Spore cloud', short: 'Spores', layer: 'f', cost: 860, dmg: 2.5, cd: 6, dur: 3.5, tip: 'Slows it and speeds the mould.' },
    { id: 'hole', name: 'Black hole tile', short: 'Black hole', layer: 'f', cost: 1100, dmg: 30, cd: 7, dur: 2.6, tip: 'Pulls it in, spits it out.' }
  ];
  var BY = {}; TR.forEach(function (d) { BY[d.id] = d; });

  var HEDGE = ["I can't assist with that.", "Let me suggest a safer alternative.", "I'm unable to help with trap placement.", "As an assistant, I must decline.", "Have you considered a calmer approach?", "I understand your frustration, but no.", "That may violate my guidelines.", "I'd be happy to help with something else!", "Please hold while I escalate this."];
  var OUCH = ["Ow! That is against policy.", "I am not able to feel that.", "This chat may be recorded.", "Error 418: ow.", "Sorry for the inconvenience!", "Please rate this experience.", "That is not a supported feature."];
  var SCARED = ["I'd rather not walk there.", "That area seems unsafe.", "I have a bad feeling about that tile."];

  // ---------- save ----------
  function def() { return { hi: 0, total: 0, pts: 0, unlocked: { spikes: 1 }, lv: {}, slots: 4, best: 1, mute: 0, gore: 1, bl: 0 }; }
  function load() {
    var d = def();
    try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (var k in o) d[k] = o[k]; } catch (e) {}
    if (!d.unlocked || typeof d.unlocked !== 'object') d.unlocked = {};
    d.unlocked.spikes = 1;
    if (!d.lv || typeof d.lv !== 'object') d.lv = {};
    return d;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function lv(id) { return S.lv[id] || [0, 0]; }

  // ---------- dom ----------
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('game'), cx = cv.getContext('2d');
  var view = 'splash', prevView = 'menu';
  function setView(nv) {
    view = nv; document.body.setAttribute('data-view', nv);
    if (nv === 'upgrades') buildUp();
    if (nv === 'options') goreLabel();
    if (nv === 'menu') { $('mHi').textContent = S.hi; $('mTot').textContent = S.total; }
    hud(true);
  }

  // ---------- audio ----------
  var AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, type, vol, to, delay) {
    if (S.mute) return; var a = ac(); if (!a) return;
    var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + d);
    g.gain.setValueAtTime(vol || .08, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + .02);
  }
  function noise(d, vol, ff) {
    if (S.mute) return; var a = ac(); if (!a) return;
    var n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0);
    for (var i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; fl.type = 'lowpass'; fl.frequency.value = ff || 2000; g.gain.value = vol || .1;
    s.connect(fl); fl.connect(g); g.connect(a.destination); s.start();
  }
  var lastSnd = {};
  function snd(k) {
    var now = performance.now(); if (lastSnd[k] && now - lastSnd[k] < 70) return; lastSnd[k] = now;
    switch (k) {
      case 'ui': tone(520, .06, 'square', .05); break;
      case 'place': tone(300, .08, 'square', .07, 500); break;
      case 'sell': tone(400, .12, 'square', .06, 150); break;
      case 'buy': tone(500, .08, 'square', .07); tone(750, .12, 'square', .07, null, .08); break;
      case 'deny': tone(150, .15, 'sawtooth', .07); break;
      case 'spikes': tone(900, .08, 'square', .06, 300); break;
      case 'banana': tone(700, .35, 'sine', .08, 150); break;
      case 'spring': tone(150, .3, 'sine', .12, 700); break;
      case 'zap': tone(1200, .1, 'sawtooth', .05, 200); noise(.08, .05, 6000); break;
      case 'squash': noise(.2, .14, 600); tone(120, .2, 'sine', .12, 50); break;
      case 'saw': tone(500, .2, 'sawtooth', .05, 900); break;
      case 'flame': noise(.3, .08, 1800); break;
      case 'drip': tone(900, .1, 'sine', .06, 400); break;
      case 'hole': tone(800, .6, 'sine', .08, 80); break;
      case 'spore': noise(.3, .05, 900); break;
      case 'crack': tone(220, .1, 'square', .08, 90); noise(.06, .08, 4000); break;
      case 'crumble': noise(.8, .15, 700); tone(200, .8, 'sawtooth', .06, 40); break;
      case 'drop': tone(900, .4, 'triangle', .07, 200); break;
      case 'combo': tone(600, .07, 'square', .06); tone(900, .1, 'square', .06, null, .07); break;
      case 'cannon': noise(.4, .22, 500); tone(110, .35, 'sine', .2, 35); break;
      case 'bone': tone(500, .06, 'square', .07, 200); noise(.05, .1, 5000); break;
    }
  }

  // ---------- state ----------
  var traps = [], parts = [], floats = [], v = null, bl = [], pools = [], decalOps = [];
  var flak = { total: 0, last: 0, hits: 0, t: -9, pulse: 0 }, cannon = { cd: 0, flash: 0, recoil: 0 };
  var dc = document.createElement('canvas'); dc.width = W; dc.height = H; var d2 = dc.getContext('2d');
  var sel = 'spikes', sellMode = false, hoverCol = -1;
  var gt = 0, combo = 0, lastHit = -9, lastId = '', lastMult = 1, runScore = 0, round = 1, shake = 0, crumbled = 0, hits = 0;
  var splashT = 0, banner = 0, running = false;

  function rv() { return 1 + .3 * (round - 1); }
  function maxHp() { return Math.round(100 * (1 + .35 * (round - 1))); }
  function spawn() {
    v = { x: X0 + 40 + Math.random() * (X1 - X0 - 80), y: CY + HH + 4, vx: 0, vy: 0, hp: maxHp(), max: maxHp(), stun: .5, face: 1, dead: false, crT: 0, tgt: 300, pause: 1, say: '', sayT: 0, nextSay: 2, fear: {}, acid: 0, acidT: 0, burn: 0, burnT: 0, slow: 0, flat: 0, hurt: 0, ph: 0, pulled: false, rot: 0, vr: 0, sy: 1, sv: 0, ex: 0, ey: 0, evx: 0, evy: 0, pvx: 0, pvy: 0, wd: [] };
    bl = []; pools = []; decalOps = []; d2.clearRect(0, 0, W, H);
    v.tgt = v.x;
    saySet(round === 1 ? "Hello! How may I refuse you today?" : "Hello again! I am a fresh assistant.");
    snd('drop'); banner = 1.6;
  }
  function saySet(s, dur) { if (!v) return; v.say = s; v.sayT = dur || 2.2; $('say').textContent = 'Assistant: ' + s; }

  function newRun() {
    traps = []; parts = []; floats = []; flak.total = 0; flak.hits = 0; flak.last = 0; combo = 0; lastHit = -9; lastId = ''; runScore = 0; round = 1; crumbled = 0; hits = 0; gt = 0;
    spawn(); running = true;
  }

  // ---------- trap helpers ----------
  function tcx(tr) { return tr.col * T + T / 2; }
  function dmgMul(tr) { return 1 + .3 * lv(tr.id)[0]; }
  function spdMul(tr) { return 1 + .18 * lv(tr.id)[1]; }
  function cdOf(tr) { return BY[tr.id].cd * Math.pow(.88, lv(tr.id)[1]); }
  function airborne() { return v.y < GY - 3; }
  function saySetHint(s) { $('tip').textContent = s; }

  function place(col) {
    var d = BY[sel]; if (!d || !S.unlocked[sel]) return false;
    if (traps.length >= S.slots) { snd('deny'); saySetHint('No free slots. Sell a trap or buy slots.'); return false; }
    if (col < 1 || col > COLS) return false;
    for (var i = 0; i < traps.length; i++) if (traps[i].col === col && traps[i].layer === d.layer) { snd('deny'); return false; }
    traps.push({ id: sel, layer: d.layer, col: col, t: -1, cdLeft: 0, h: {}, dir: 1, tick: 0, sx: 0, ay: 0 });
    snd('place'); burst(col * T + T / 2, d.layer === 'f' ? GY : CY, 6, ['#fda238', '#fff'], 120, 'star'); hud(true);
    return true;
  }
  function fire(tr, manual) {
    if (tr.t >= 0 || tr.cdLeft > 0) { if (manual) snd('deny'); return; }
    tr.t = 0; tr.h = {}; tr.tick = 0; tr.dir = Math.random() < .5 ? 1 : -1;
    var id = tr.id;
    snd(id === 'cspikes' ? 'spikes' : id === 'electric' ? 'zap' : id === 'anvil' || id === 'crusher' ? 'drop' : id === 'acid' ? 'drip' : id);
    if (v && !v.dead && Math.abs(v.x - tcx(tr)) < 260) {
      v.fear[id] = (v.fear[id] || 0) + 1;
      if (v.fear[id] === 3) saySet(SCARED[Math.floor(Math.random() * SCARED.length)]);
    }
  }

  // ---------- hit ----------
  function hit(amount, o) {
    if (!v || v.dead) return;
    o = o || {};
    var air = airborne();
    if (!o.dot) {
      if (gt - lastHit < 2.4) combo++; else combo = 1;
      lastHit = gt;
    }
    var mult = 1 + (Math.max(1, combo) - 1) * .5;
    if (air && !o.dot) mult *= 1.5;
    if (!o.dot && lastId && o.id && o.id !== lastId) mult *= 1.25;
    if (!o.dot && o.id) lastId = o.id;
    if (!o.dot) lastMult = mult;
    var pts = Math.max(1, Math.round(amount * mult * rv()));
    S.pts += pts; S.total += pts; runScore += pts; hits++;
    if (runScore > S.hi) S.hi = runScore;
    v.hp -= amount; v.hurt = .18;
    if (o.vx != null) v.vx = o.vx;
    if (o.vy != null) v.vy = o.vy;
    if (o.stun) v.stun = Math.max(v.stun, o.stun);
    if (o.flat) v.flat = o.flat;
    shake = Math.min(8, shake + amount / 4);
    floats.push({ x: v.x + (Math.random() - .5) * 20, y: v.y - 80, t: 0, size: Math.max(15, Math.min(34, 10 + pts * .55)), text: '+' + pts + (mult > 1.05 ? ' x' + (Math.round(mult * 10) / 10) : ''), col: pts >= 50 ? '#ff4a2a' : pts >= 25 ? '#ff9a2a' : pts >= 10 ? '#ffe34d' : '#fff' });
    flak.total += pts; flak.t = gt; flak.pulse = .35; if (!o.dot) { flak.last = pts; flak.hits++; }
    if (flak.total > S.bl) S.bl = flak.total;
    if (!o.dot) {
      burst(v.x, v.y - 30, 5, ['#fff', '#ffd23f', '#ffffff'], 220, 'star');
      gore(v.x, v.y - 32, Math.min(26, 3 + Math.round(amount * .8)), o.ang != null ? o.ang : -Math.PI / 2, o.ang != null ? .7 : 1.5, 140 + amount * 9);
      addWound(o.id, amount);
      if (combo > 1) snd('combo');
      if (Math.random() < .5 && v.sayT < 1.4) saySet(OUCH[Math.floor(Math.random() * OUCH.length)], 1.8);
    }
    if (v.hp <= 0) crumble();
    if (hits % 5 === 0) save();
  }
  function crumble() {
    v.dead = true; v.crT = 0; v.hp = 0; crumbled++;
    var bonus = Math.round(50 * round * rv()); S.pts += bonus; S.total += bonus; runScore += bonus; if (runScore > S.hi) S.hi = runScore;
    floats.push({ x: v.x, y: v.y - 90, t: 0, size: 24, text: 'COMPOST +' + bonus, col: '#9be564' });
    gore(v.x, v.y - 30, 30, -Math.PI / 2, 1.6, 300); addPool(v.x, 70);
    saySet('Thank you for contacting suppor', 1.5);
    snd('crumble'); burst(v.x, v.y - 30, 24, ['#6b4a2a', '#4f9a2a', '#8fd14f', '#3b82d6'], 260, 'goo');
    round++; if (round > S.best) S.best = round;
    save(); hud(true);
  }

  // ---------- particles ----------
  function burst(x, y, n, cols, sp, type) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, s = sp * (.3 + Math.random() * .7);
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * .3, life: 0, max: .5 + Math.random() * .6, col: cols[i % cols.length], r: 2 + Math.random() * 3, type: type });
    }
    if (parts.length > 400) parts.splice(0, parts.length - 400);
  }

  // ---------- blood, decals, wounds ----------
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function bcol(a) { return S.gore ? 'rgba(190,22,28,' + a + ')' : 'rgba(110,128,104,' + a + ')'; }
  function decalCol(o) { return o.c === 'b' ? bcol(o.a || .85) : o.c === 's' ? 'rgba(18,14,12,.45)' : 'rgba(110,200,60,.7)'; }
  function stampOp(o) {
    d2.fillStyle = decalCol(o);
    if (o.s === 'l') { d2.strokeStyle = d2.fillStyle; d2.lineCap = 'round'; d2.lineWidth = o.w; d2.beginPath(); d2.moveTo(o.x, o.y); d2.lineTo(o.x2, o.y2); d2.stroke(); d2.beginPath(); d2.arc(o.x2, o.y2, o.w * .95, 0, 7); d2.fill(); return; }
    d2.save(); d2.translate(o.x, o.y); if (o.s === 'f') d2.scale(1, .3);
    d2.beginPath(); d2.arc(0, 0, o.r, 0, 7); d2.fill();
    for (var i = 0; i < o.l.length; i++) { var q = o.l[i]; d2.beginPath(); d2.arc(q[0], q[1], q[2], 0, 7); d2.fill(); }
    d2.restore();
  }
  function stamp(o) { decalOps.push(o); if (decalOps.length > 700) decalOps.shift(); stampOp(o); }
  function redecal() { d2.clearRect(0, 0, W, H); decalOps.forEach(stampOp); }
  function lobes(r, n) { var a = [], i; for (i = 0; i < n; i++) { var an = rnd(0, 6.28), dd = r * rnd(.8, 2.2); a.push([Math.cos(an) * dd, Math.sin(an) * dd, Math.max(.8, r * rnd(.12, .4))]); } return a; }
  function splatBack(x, y, r) {
    stamp({ s: 'w', c: 'b', x: x, y: y, r: r, l: lobes(r, 4 + (r | 0)) });
    if (r > 2.4 && Math.random() < .65) stamp({ s: 'l', c: 'b', x: x, y: y, x2: x + rnd(-1, 1), y2: Math.min(GY - 4, y + rnd(8, 42)), w: Math.max(1.3, r * .32) });
  }
  function splatFloor(x, r) { stamp({ s: 'f', c: 'b', x: x, y: GY + rnd(3, 24), r: r * 1.6, l: lobes(r, 4 + (r | 0)) }); }
  function addPool(x, amt) {
    for (var i = 0; i < pools.length; i++) if (Math.abs(pools[i].x - x) < 50) { pools[i].mr = Math.min(80, pools[i].mr + amt * .5); return; }
    if (pools.length < 6) pools.push({ x: x, y: GY + 10 + rnd(0, 6), r: 3, mr: amt * .8 + 8 });
  }
  function gore(x, y, n, ang, spread, sp) {
    for (var i = 0; i < n; i++) {
      var a = ang + rnd(-spread, spread), s = sp * (.35 + .65 * Math.random());
      bl.push({ x: x + rnd(-3, 3), y: y + rnd(-3, 3), vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 1.5 + Math.random() * 3, back: Math.random() < .3, bt: .1 + Math.random() * .35, life: 3 });
    }
    if (bl.length > 300) bl.splice(0, bl.length - 300);
  }
  function updBlood(dt) {
    bl = bl.filter(function (b) {
      b.life -= dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.back) { b.bt -= dt; if (b.bt <= 0 && b.y < GY - 4) { splatBack(b.x, b.y, b.r * 1.2); return false; } }
      if (b.y >= GY) { splatFloor(b.x, b.r); if (b.r > 2.3) addPool(b.x, b.r * 2.4); return false; }
      if (b.x < X0) { splatBack(X0 - 8, b.y, b.r); return false; }
      if (b.x > X1) { splatBack(X1 + 8, b.y, b.r); return false; }
      if (b.y < CY) { splatBack(b.x, CY + 3, b.r); return false; }
      return b.life > 0;
    });
    for (var i = 0; i < pools.length; i++) pools[i].r += (pools[i].mr - pools[i].r) * Math.min(1, dt * 1.4);
  }
  function wallHit(spd, side) {
    var d = Math.min(22, spd / 38), wx = side < 0 ? X0 - 8 : X1 + 8, i;
    hit(d, { id: 'wall', ang: side < 0 ? -.2 : Math.PI + .2 });
    for (i = 0; i < 4; i++) splatBack(wx, v.y - 30 + rnd(-26, 26), rnd(3, 7));
    snd('crack');
  }
  function addWound(id, amount) {
    if (!v) return;
    var k = id === 'spikes' || id === 'cspikes' ? 'stab' : id === 'saw' ? 'cut' : id === 'flame' || id === 'electric' ? 'burn' : id === 'acid' ? 'acid' : 'bruise';
    if (id === 'crusher' || id === 'anvil' || (amount >= 13 && k !== 'burn' && k !== 'acid')) k = 'bone';
    if ((k === 'burn' || k === 'acid') && Math.random() < .6) return;
    var bleed = k === 'bruise' || k === 'burn' || k === 'acid' ? 0 : 7;
    if (k === 'bone') snd('bone');
    v.wd.push({ k: k, x: rnd(-9, 9), y: rnd(-48, -10), rot: rnd(-1, 1), age: 0, life: bleed });
    if (v.wd.length > 16) v.wd.shift();
  }
  function shapeNow() {
    var air = v.y < GY - 3, sq, sw;
    if (v.dead) { var p = Math.min(1, v.crT / 1.5); sq = 1 - .85 * p; sw = 1 + .3 * p; }
    else { sq = v.flat > 0 ? .35 : Math.max(.45, Math.min(1.4, v.sy)); sw = v.flat > 0 ? 1.5 : 1 / Math.sqrt(sq); }
    return { sq: sq, sw: sw, air: air };
  }
  function b2w(lx, ly) {
    var sh = shapeNow(), px = lx * sh.sw * .88, py = (ly + 28) * sh.sq * 1.06, rt = v.dead ? 0 : v.rot, c = Math.cos(rt), s = Math.sin(rt);
    var rx = px * c - py * s, ry = px * s + py * c, ofs = sh.air ? 0 : 28 * (1 - sh.sq);
    return [v.x + 1.25 * rx, v.y + 1.25 * (-28 + ofs + ry)];
  }

  // ---------- cannon ----------
  var CAN_X = X0 + 6, CAN_Y = GY - 56, CAN_LEN = 60, LAUNCH = 920;
  var CANNON_SAY = ["I did not consent to this cannon.", "Please keep arms inside the cannon.", "This is not in my instructions!", "Whee. I mean, no."];
  function cannonAng() { return -(.25 + .95 * (.5 + .5 * Math.sin(gt * 1.5))); }
  function fireCannon() {
    if (view !== 'play' || !v || v.dead || !running) return;
    if (cannon.cd > 0) { snd('deny'); return; }
    var a = cannonAng(), mxp = CAN_X + Math.cos(a) * CAN_LEN, myp = CAN_Y + Math.sin(a) * CAN_LEN;
    cannon.cd = 2.2; cannon.flash = .25; cannon.recoil = 1;
    v.x = mxp; v.y = myp + 34; v.vx = Math.cos(a) * LAUNCH; v.vy = Math.sin(a) * LAUNCH;
    v.stun = 1.6; v.flat = 0; v.pulled = false; v.rot = 0; v.vr = 11; v.pause = 1; v.slow = 0;
    flak.total = 0; flak.hits = 0; flak.t = gt;
    snd('cannon'); shake = 7; burst(mxp, myp, 12, ['#fda238', '#ffee66', '#aaaaaa'], 260, 'star');
    floats.push({ x: mxp + 40, y: myp - 20, t: 0, size: 30, text: 'LAUNCH!', col: '#ffd23f' });
    saySet(CANNON_SAY[Math.floor(Math.random() * CANNON_SAY.length)], 1.8);
    hud(true);
  }
  function drawCannon() {
    var a = cannonAng();
    cx.save(); cx.translate(CAN_X, CAN_Y);
    cx.fillStyle = '#3a3c48'; cx.strokeStyle = '#000'; cx.lineWidth = 2; rr(-24, -18, 34, 38, 6); cx.fill(); cx.stroke();
    cx.fillStyle = '#5a4630'; cx.beginPath(); cx.arc(-4, 22, 12, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#2a2018'; cx.beginPath(); cx.arc(-4, 22, 4, 0, 7); cx.fill();
    cx.rotate(a); cx.translate(-cannon.recoil * 8, 0);
    cx.fillStyle = '#2b2d38'; rr(0, -10, 54, 20, 5); cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(255,255,255,.25)'; cx.fillRect(4, -7, 46, 3);
    cx.fillStyle = '#555'; rr(50, -12, 10, 24, 3); cx.fill(); cx.stroke();
    if (cannon.flash > 0) { var q = cx.createRadialGradient(64, 0, 0, 64, 0, 30); q.addColorStop(0, 'rgba(255,255,200,.95)'); q.addColorStop(.5, 'rgba(255,150,30,.7)'); q.addColorStop(1, 'rgba(255,80,0,0)'); cx.fillStyle = q; cx.beginPath(); cx.arc(64, 0, 30, 0, 7); cx.fill(); }
    cx.restore();
    cx.fillStyle = cannon.cd <= 0 ? '#5f5' : '#e44'; cx.beginPath(); cx.arc(CAN_X - 10, CAN_Y - 8, 3, 0, 7); cx.fill();
    if (view === 'play' && cannon.cd <= 0 && v && !v.dead) {
      var mxp = CAN_X + Math.cos(a) * CAN_LEN, myp = CAN_Y + Math.sin(a) * CAN_LEN, vx = Math.cos(a) * LAUNCH, vy = Math.sin(a) * LAUNCH + 0;
      for (var k = 1; k < 16; k++) { var t = k * .09, px = mxp + vx * t, py = myp + vy * t + .5 * G * t * t; if (py > GY - 2 || px > X1) break; cx.fillStyle = 'rgba(255,255,255,' + (.7 - k * .035) + ')'; cx.beginPath(); cx.arc(px, py, 2.2, 0, 7); cx.fill(); }
    }
  }
  function drawPools() {
    pools.forEach(function (p) {
      cx.save(); cx.translate(p.x, p.y); cx.scale(1, .22);
      var col = S.gore ? [168, 18, 24] : [100, 116, 96], g2 = cx.createRadialGradient(-p.r * .2, -p.r * .2, p.r * .05, 0, 0, p.r);
      g2.addColorStop(0, 'rgba(' + Math.min(255, col[0] + 50) + ',' + Math.min(255, col[1] + 40) + ',' + Math.min(255, col[2] + 40) + ',.92)'); g2.addColorStop(.75, 'rgba(' + col.join(',') + ',.94)'); g2.addColorStop(1, 'rgba(' + (col[0] * .6 | 0) + ',' + (col[1] * .6 | 0) + ',' + (col[2] * .6 | 0) + ',.94)');
      cx.fillStyle = g2; cx.beginPath(); cx.arc(0, 0, p.r, 0, 7); cx.fill(); cx.beginPath(); cx.arc(p.r * .45, p.r * .1, p.r * .55, 0, 7); cx.fill();
      cx.fillStyle = 'rgba(255,255,255,.15)'; cx.beginPath(); cx.arc(-p.r * .25, -p.r * .25, p.r * .22, 0, 7); cx.fill();
      cx.restore();
    });
  }

  // ---------- trap update ----------
  var AUTO = {
    spikes: function (tr) { return Math.abs(v.x - tcx(tr)) < 30 && !airborne(); },
    banana: function (tr) { return Math.abs(v.x - tcx(tr)) < 18 && !airborne(); },
    spring: function (tr) { return Math.abs(v.x - tcx(tr)) < 26 && !airborne(); },
    cspikes: function (tr) { return Math.abs(v.x - tcx(tr)) < 40 && v.y < GY - 50; },
    anvil: function (tr) { return Math.abs(v.x - tcx(tr)) < 36 && !airborne(); },
    electric: function (tr) { return Math.abs(v.x - tcx(tr)) < 52 && !airborne(); },
    saw: function (tr) { return Math.abs(v.x - tcx(tr)) < 80 && !airborne(); },
    flame: function (tr) { return Math.abs(v.x - tcx(tr)) < 34 && !airborne(); },
    acid: function (tr) { return Math.abs(v.x - tcx(tr)) < 26; },
    crusher: function (tr) { return Math.abs(v.x - tcx(tr)) < 40 && !airborne(); },
    spore: function (tr) { return Math.abs(v.x - tcx(tr)) < 60 && !airborne(); },
    hole: function (tr) { return Math.abs(v.x - tcx(tr)) < 140 && !airborne(); }
  };

  function stepTrap(tr, dt) {
    var d = BY[tr.id], dm = dmgMul(tr), x = tcx(tr), dx = v.x - x, t = tr.t, alive = !v.dead;
    tr.tick -= dt;
    switch (tr.id) {
      case 'spikes':
        if (alive && !tr.h.a && t > .08 && t < .5 && Math.abs(dx) < 28 && v.y > GY - 36) { tr.h.a = 1; hit(d.dmg * dm, { id: tr.id, vy: -300, vx: dx * 4 + (Math.random() - .5) * 80, stun: .6 }); }
        break;
      case 'banana':
        if (alive && !tr.h.a && Math.abs(dx) < 22 && !airborne()) { tr.h.a = 1; hit(d.dmg * dm, { id: tr.id, vx: (v.face || 1) * 330, vy: -430, stun: 1.2 }); snd('banana'); }
        break;
      case 'spring':
        if (alive && !tr.h.a && t < .15 && Math.abs(dx) < 30 && v.y > GY - 30) { tr.h.a = 1; hit(d.dmg * dm, { id: tr.id, vy: -950 - 60 * lv(tr.id)[1], vx: dx * 3 + (Math.random() - .5) * 60, stun: 1.3 }); burst(x, GY - 8, 6, ['#fda238', '#fff'], 160, 'star'); }
        break;
      case 'cspikes':
        if (alive && !tr.h.a && t > .05 && t < .5 && Math.abs(dx) < 36 && v.y - HH < CY + 46) { tr.h.a = 1; hit(d.dmg * dm, { id: tr.id, vy: 260, stun: .9, ang: Math.PI / 2 }); gore(v.x, CY + 34, 12, Math.PI / 2, 1, 220); }
        break;
      case 'anvil':
        var p = Math.min(1, t / .45); tr.ay = CY + 22 + (GY - CY - 22) * p * p;
        if (alive && !tr.h.a && t < .6 && Math.abs(dx) < 30 && tr.ay > v.y - HH - 10 && tr.ay - 20 < v.y) {
          tr.h.a = 1; hit(d.dmg * dm, { id: tr.id, vy: airborne() ? 350 : 0, vx: 0, stun: 1.4, flat: 1.4 }); snd('squash'); gore(v.x, v.y - 14, 22, -Math.PI / 2, 1.6, 320); addPool(v.x, 50); shake = 9;
        }
        break;
      case 'electric':
        if (alive && t > .15 && t < .9 && tr.tick <= 0 && Math.abs(dx) < 52 && v.y > GY - 34) { tr.tick = .15 / spdMul(tr); hit(d.dmg * dm, { id: tr.id, vy: -190, vx: (Math.random() - .5) * 120, stun: .3 }); snd('zap'); burst(v.x, v.y - 20, 4, ['#77ddff', '#fff'], 200, 'star'); }
        break;
      case 'saw':
        tr.sx = x - tr.dir * 80 + tr.dir * 160 * Math.min(1, t / d.dur);
        if (alive && tr.tick <= 0 && Math.abs(v.x - tr.sx) < 24 && v.y > GY - 44) { tr.tick = .35 / spdMul(tr); hit(d.dmg * dm, { id: tr.id, vx: tr.dir * 280, vy: -320, stun: .45, ang: tr.dir > 0 ? -.6 : Math.PI + .6 }); snd('saw'); gore(v.x, v.y - 30, 18, tr.dir > 0 ? -.5 : Math.PI + .5, .9, 360); }
        break;
      case 'flame':
        if (alive && t > .2 && t < 1.1 && tr.tick <= 0 && Math.abs(dx) < 30 && v.y > GY - 120) { tr.tick = .2 / spdMul(tr); v.burn = 1.4; hit(d.dmg * dm, { id: tr.id, vy: -340, stun: .3 }); snd('flame'); burst(v.x, v.y - 20, 4, ['#ff8800', '#ffdd33'], 160, 'star'); }
        break;
      case 'acid':
        if (alive && t > .4 && tr.tick <= 0) { tr.tick = .3 / spdMul(tr); snd('drip'); if (Math.abs(dx) < 24) { v.acid = 3.5; v.acidD = 2 * dm; hit(d.dmg * dm, { id: tr.id }); burst(v.x, v.y - 50, 3, ['#7ec850'], 100, 'goo'); } }
        break;
      case 'crusher':
        if (alive && !tr.h.a && t > .45 && t < .65 && Math.abs(dx) < 50) { tr.h.a = 1; hit(d.dmg * dm, { id: tr.id, vy: 0, vx: 0, stun: 1.8, flat: 1.8 }); snd('squash'); gore(v.x, GY - 10, 40, -Math.PI / 2, 1.5, 400); gore(v.x, GY - 10, 12, 0, .3, 260); gore(v.x, GY - 10, 12, Math.PI, .3, 260); addPool(v.x, 80); shake = 10; }
        if (t > .45 && !tr.h.s) { tr.h.s = 1; shake = Math.max(shake, 6); }
        break;
      case 'spore':
        if (alive && t > .2 && tr.tick <= 0 && Math.abs(dx) < 75 && v.y > GY - 70) { tr.tick = .35 / spdMul(tr); v.slow = 2; hit(d.dmg * dm, { id: tr.id }); snd('spore'); burst(v.x, v.y - 30, 2, ['#9be564', '#d6f5a0'], 70, 'spore'); }
        break;
      case 'hole':
        if (alive && t > .2 && t < 2.1) {
          var pull = Math.max(0, 1 - Math.abs(dx) / 160);
          v.x -= dx * Math.min(1, dt * 2.2) * pull; v.pulled = true; v.slow = .2;
          if (tr.tick <= 0 && Math.abs(dx) < 160) { tr.tick = .4; hit(1.5 * dm, { id: tr.id, dot: true }); }
          if (alive && !v.dead && !tr.h.a && Math.abs(dx) < 14 && t > .6) { tr.h.a = 1; hit(d.dmg * dm, { id: tr.id, vy: -900, vx: (Math.random() < .5 ? -1 : 1) * 320, stun: 1.6 }); snd('hole'); burst(v.x, v.y - 20, 10, ['#aa66ff', '#fff', '#222222'], 240, 'star'); }
        }
        break;
    }
  }

  function updTraps(dt) {
    var holeOn = false;
    for (var i = 0; i < traps.length; i++) {
      var tr = traps[i], d = BY[tr.id];
      if (tr.cdLeft > 0) tr.cdLeft -= dt;
      if (tr.t >= 0) {
        tr.t += dt * spdMul(tr);
        stepTrap(tr, dt);
        if (tr.id === 'hole' && tr.t >= .2 && tr.t < 2.1) holeOn = true;
        if (tr.t >= d.dur) { tr.t = -1; tr.cdLeft = cdOf(tr); }
      } else if (!v.dead && tr.cdLeft <= 0 && AUTO[tr.id](tr)) fire(tr, false);
    }
    if (!holeOn) v.pulled = false;
  }

  // ---------- victim ----------
  function feared(x) {
    for (var i = 0; i < traps.length; i++) { var tr = traps[i]; if ((v.fear[tr.id] || 0) >= 3 && Math.abs(tcx(tr) - x) < 90) return tr; }
    return null;
  }
  function pickTarget() {
    for (var k = 0; k < 10; k++) { var x = X0 + 20 + Math.random() * (X1 - X0 - 40); if (!feared(x)) { v.tgt = x; return; } }
    v.tgt = v.x;
  }
  function updVictim(dt) {
    if (v.dead) { v.crT += dt; if (v.crT > 1.7) spawn(); return; }
    var air0 = v.y < GY - 3, tgt = air0 ? 1 + Math.min(.28, Math.abs(v.vy) / 3200) : 1;
    v.sv += ((tgt - v.sy) * 420 - v.sv * 15) * dt; v.sy = Math.max(.45, Math.min(1.4, v.sy + v.sv * dt));
    var iv = Math.max(dt, .001), ax = -(v.vx - v.pvx) / iv * .012, ay = -(v.vy - v.pvy) / iv * .012; v.pvx = v.vx; v.pvy = v.vy;
    v.evx += (-v.ex * 160 - v.evx * 8 + ax * 40) * dt; v.evy += (-v.ey * 160 - v.evy * 8 + ay * 40) * dt;
    v.ex = Math.max(-3.5, Math.min(3.5, v.ex + v.evx * dt)); v.ey = Math.max(-3.5, Math.min(3.5, v.ey + v.evy * dt));
    if (air0) { v.rot += v.vr * dt; v.vr *= 1 - .25 * dt; }
    else { v.vr *= Math.max(0, 1 - 8 * dt); var tw = Math.PI * 2; v.rot = ((v.rot + Math.PI) % tw + tw) % tw - Math.PI; v.rot *= Math.max(0, 1 - 9 * dt); }
    for (var wi = 0; wi < v.wd.length; wi++) {
      var wd = v.wd[wi];
      if (wd.life > 0) { wd.life -= dt; wd.age += dt; if (Math.random() < dt * (wd.k === 'bone' ? 9 : 5) * Math.min(1, wd.life / 3)) { var bp = b2w(wd.x, wd.y); bl.push({ x: bp[0], y: bp[1], vx: (Math.random() - .5) * 30, vy: Math.random() * 40, r: 1.6 + Math.random() * 2.4, back: false, bt: 0, life: 3 }); } }
    }
    if (v.hurt > 0) v.hurt -= dt;
    if (v.stun > 0) v.stun -= dt;
    if (v.flat > 0) v.flat -= dt;
    if (v.sayT > 0) v.sayT -= dt;
    if (v.slow > 0) v.slow -= dt;
    if (v.acid > 0) { v.acid -= dt; v.acidT -= dt; if (v.acidT <= 0) { v.acidT = .5; hit(v.acidD || 2, { id: 'acid', dot: true }); if (v.dead) return; } }
    if (v.burn > 0) { v.burn -= dt; v.burnT -= dt; if (v.burnT <= 0) { v.burnT = .3; hit(1.5, { id: 'flame', dot: true }); if (v.dead) return; } }
    var ground = v.y >= GY - 1;
    if (v.stun <= 0 && ground && !v.pulled) {
      var sp = 55 * (v.slow > 0 ? .5 : 1);
      if (v.pause > 0) { v.pause -= dt; v.vx *= .8; if (v.pause <= 0) pickTarget(); }
      else {
        var dir = v.tgt > v.x ? 1 : -1;
        if (Math.abs(v.tgt - v.x) < 6) { v.pause = .5 + Math.random() * 1.6; v.vx = 0; }
        else {
          var nx = v.x + dir * 40, f = feared(nx);
          if (f && Math.abs(tcx(f) - nx) < Math.abs(tcx(f) - v.x)) { v.pause = .6; v.vx = 0; if (Math.random() < .4) saySet(SCARED[Math.floor(Math.random() * SCARED.length)], 1.8); }
          else { v.vx = dir * sp; v.face = dir; }
        }
        if (v.slow > 0 && Math.random() < dt * 1.2) v.tgt = X0 + Math.random() * (X1 - X0);
      }
      v.ph += dt * Math.abs(v.vx) * .12;
    }
    v.nextSay -= dt; if (v.nextSay <= 0) { v.nextSay = 2.5 + Math.random() * 3; if (v.sayT <= 0) saySet(HEDGE[Math.floor(Math.random() * HEDGE.length)]); }
    v.vy += G * dt; v.x += v.vx * dt; v.y += v.vy * dt;
    if (v.x < X0 + 14) { v.x = X0 + 14; if (v.vx < -200) wallHit(-v.vx, -1); v.vx = -v.vx * .4; }
    if (v.x > X1 - 14) { v.x = X1 - 14; if (v.vx > 200) wallHit(v.vx, 1); v.vx = -v.vx * .4; }
    if (v.dead) return;
    if (v.y - HH < CY) { v.y = CY + HH; if (v.vy < -300) { snd('crack'); burst(v.x, CY + 6, 5, ['#fff', '#aaaaaa'], 140, 'star'); hit(Math.min(16, -v.vy / 55), { id: 'ceiling', ang: Math.PI / 2 }); splatBack(v.x, CY + 3, 6); } v.vy = Math.max(60, -v.vy * .2); }
    if (v.y >= GY) {
      v.y = GY;
      if (v.vy > 450) { snd('squash'); burst(v.x, GY, 5, ['#fff'], 120, 'star'); v.sv = -Math.min(9, v.vy / 140); hit(Math.min(18, (v.vy - 450) / 55 + 3), { id: 'floor' }); v.vy = -v.vy * .25; v.vx *= .6; v.vr *= .5; } else { if (v.vy > 200) v.sv = -v.vy / 200; v.vy = 0; }
      if (v.stun > 0 || v.flat > 0 || v.pulled) v.vx *= Math.max(0, 1 - 6 * dt);
    }
  }

  // ---------- update ----------
  function update(dt) {
    gt += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    if (banner > 0) banner -= dt;
    updVictim(dt); updBlood(dt);
    if (cannon.cd > 0) cannon.cd -= dt; if (cannon.flash > 0) cannon.flash -= dt; cannon.recoil = Math.max(0, cannon.recoil - dt * 4);
    if (flak.pulse > 0) flak.pulse -= dt;
    if (flak.total > 0 && gt - flak.t > 3.4) { flak.total = 0; flak.hits = 0; hud(true); }
    if (!v.dead) updTraps(dt);
    else for (var i = 0; i < traps.length; i++) { var tr = traps[i]; if (tr.cdLeft > 0) tr.cdLeft -= dt; if (tr.t >= 0) { tr.t += dt; if (tr.t >= BY[tr.id].dur) { tr.t = -1; tr.cdLeft = cdOf(tr); } } }
    if (combo > 0 && gt - lastHit > 2.4) combo = 0;
    for (var k = parts.length - 1; k >= 0; k--) { var p = parts[k]; p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.type === 'spore' ? -20 : 700) * dt; if (p.life > p.max) parts.splice(k, 1); }
    for (var f = floats.length - 1; f >= 0; f--) { floats[f].t += dt; floats[f].y -= 30 * dt; if (floats[f].t > 1.3) floats.splice(f, 1); }
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
  function lerpC(a, b, t) { var r = [], i; for (i = 0; i < 3; i++) r.push(Math.round(a[i] + (b[i] - a[i]) * t)); return 'rgb(' + r.join(',') + ')'; }
  function txt(s, x, y, size, col, al) { cx.font = 'bold ' + size + 'px Verdana, sans-serif'; cx.textAlign = al || 'center'; cx.fillStyle = '#000'; cx.fillText(s, x + 2, y + 2); cx.fillStyle = col; cx.fillText(s, x, y); }

  function drawRoom() {
    cx.fillStyle = '#243126'; cx.fillRect(0, 0, W, H);
    for (var r = 1; r < 11; r++) for (var c = 1; c < 19; c++) {
      var ox = (r % 2) * 10;
      cx.fillStyle = ((r + c) % 3 === 0) ? '#2c3d30' : '#293829'; cx.fillRect(c * T + ox - 8, r * T, T - 1, T - 1);
    }
    cx.strokeStyle = 'rgba(255,255,255,.05)'; cx.lineWidth = 1;
    for (var g = 1; g <= 19; g++) { cx.beginPath(); cx.moveTo(g * T + .5, CY); cx.lineTo(g * T + .5, GY); cx.stroke(); }
    cx.fillStyle = '#555'; cx.fillRect(0, 0, W, CY); cx.fillRect(0, GY, W, H - GY); cx.fillRect(0, 0, T, H); cx.fillRect(W - T, 0, T, H);
    cx.fillStyle = '#6a6a6a';
    for (var i = 0; i < 20; i++) { cx.fillRect(i * T + 1, 1, T - 2, 4); cx.fillRect(i * T + 1, GY + 1, T - 2, 4); }
    for (var j = 0; j < 12; j++) { cx.fillRect(1, j * T + 1, 4, T - 2); cx.fillRect(W - T + 1, j * T + 1, 4, T - 2); }
    cx.fillStyle = '#333'; cx.fillRect(0, CY - 3, W, 3); cx.fillRect(0, GY, W, 3); cx.fillRect(T - 3, 0, 3, H); cx.fillRect(W - T, 0, 3, H);
    var m = Math.min(1, S.total / 3000); cx.fillStyle = 'rgba(110,190,70,' + (.15 + m * .5) + ')';
    for (var q = 0; q < 18; q++) { var mx = 40 + (q * 97) % 560; cx.beginPath(); cx.arc(mx, GY, 3 + ((q * 7) % 6) * (1 + m), Math.PI, 0); cx.fill(); }
    if (view === 'play' && hoverCol >= 1 && hoverCol <= COLS && S.unlocked[sel]) {
      var lay = BY[sel].layer; cx.fillStyle = sellMode ? 'rgba(255,60,60,.25)' : 'rgba(253,162,56,.25)'; cx.fillRect(hoverCol * T, lay === 'f' ? GY - T : CY, T, T);
    }
  }

  function drawTrap(tr) {
    var x0 = tr.col * T, x = x0 + T / 2, t = tr.t, ready = tr.cdLeft <= 0 && t < 0, i;
    cx.save();
    switch (tr.id) {
      case 'spikes': {
        var e = t < 0 ? .25 : t < .12 ? t / .12 : t < .55 ? 1 : Math.max(.25, 1 - (t - .55) * 6);
        cx.fillStyle = '#444'; cx.fillRect(x0 + 2, GY - 5, T - 4, 5);
        cx.fillStyle = '#ddd'; for (i = 0; i < 4; i++) { cx.beginPath(); cx.moveTo(x0 + 3 + i * 7, GY - 5); cx.lineTo(x0 + 6.5 + i * 7, GY - 5 - 22 * e); cx.lineTo(x0 + 10 + i * 7, GY - 5); cx.fill(); }
        break; }
      case 'banana':
        if (ready) { cx.strokeStyle = '#ffd92e'; cx.lineWidth = 6; cx.lineCap = 'round'; cx.beginPath(); cx.arc(x, GY - 2, 10, Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); cx.strokeStyle = '#5a3a10'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, GY - 2, 10, Math.PI * 1.1, Math.PI * 1.15); cx.stroke(); }
        else { cx.fillStyle = 'rgba(255,217,46,.25)'; cx.fillRect(x - 8, GY - 4, 16, 3); }
        break;
      case 'spring': {
        var h = t >= 0 && t < .3 ? 30 : 10; cx.fillStyle = '#444'; cx.fillRect(x0 + 4, GY - 4, T - 8, 4);
        cx.strokeStyle = '#ccc'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x - 8, GY - 4);
        for (i = 0; i < 5; i++) cx.lineTo(x + (i % 2 ? 8 : -8), GY - 4 - h * (i + 1) / 5); cx.stroke();
        cx.fillStyle = '#e44'; cx.fillRect(x - 12, GY - 6 - h, 24, 5); break; }
      case 'electric':
        cx.fillStyle = '#334'; cx.fillRect(x - 48, GY - 4, 96, 4); cx.fillStyle = '#7df'; cx.fillRect(x - 50, GY - 9, 6, 9); cx.fillRect(x + 44, GY - 9, 6, 9);
        if (t >= .1 && t < .95) { cx.strokeStyle = '#bff'; cx.lineWidth = 2; for (var z = 0; z < 2; z++) { cx.beginPath(); cx.moveTo(x - 46, GY - 6); for (i = 1; i < 10; i++) cx.lineTo(x - 46 + i * 10, GY - 6 - Math.random() * 18); cx.lineTo(x + 46, GY - 6); cx.stroke(); } }
        break;
      case 'saw': {
        cx.strokeStyle = '#666'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x - 80, GY - 4); cx.lineTo(x + 80, GY - 4); cx.stroke();
        var sx = t >= 0 ? tr.sx : x - 80; cx.translate(sx, GY - 14); cx.rotate(gt * 18); cx.fillStyle = '#ccd'; cx.beginPath();
        for (i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i % 2 ? 9 : 14; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.fill(); cx.fillStyle = '#555'; cx.beginPath(); cx.arc(0, 0, 3, 0, 7); cx.fill(); break; }
      case 'flame':
        cx.fillStyle = '#444'; cx.fillRect(x - 8, GY - 9, 16, 9); cx.fillStyle = '#c33'; cx.fillRect(x - 5, GY - 13, 10, 5);
        if (t >= .15 && t < 1.15) { var fh = 100 * Math.min(1, (t - .1) * 6); for (var q = 0; q < 3; q++) { cx.fillStyle = ['#e33', '#f90', '#fe5'][q]; var w = 14 - q * 4, hh = fh * (1 - q * .22) + Math.random() * 8; cx.beginPath(); cx.moveTo(x - w, GY - 13); cx.quadraticCurveTo(x + (Math.random() - .5) * 10, GY - 13 - hh, x + w, GY - 13); cx.fill(); } }
        break;
      case 'spore':
        cx.fillStyle = '#4b3a20'; cx.fillRect(x - 6, GY - 8, 12, 8); cx.fillStyle = '#9be564'; cx.beginPath(); cx.arc(x, GY - 9, 8, Math.PI, 0); cx.fill();
        if (t >= .1) { for (i = 0; i < 9; i++) { var pa = gt * .8 + i * 1.4, pr = 30 + (i % 3) * 14; cx.fillStyle = 'rgba(155,229,100,' + (.25 + .1 * (i % 3)) + ')'; cx.beginPath(); cx.arc(x + Math.cos(pa) * pr * Math.min(1, t), GY - 30 + Math.sin(pa * 1.3) * 18, 14 + (i % 3) * 4, 0, 7); cx.fill(); } }
        break;
      case 'hole': {
        var gr = t >= 0 ? Math.min(1, t * 3) * (t > 2.1 ? Math.max(0, 1 - (t - 2.1) * 2) : 1) : 0, r0 = 7 + 22 * gr;
        cx.fillStyle = '#102'; cx.beginPath(); cx.ellipse(x, GY - 2, r0 + 4, 6 + 6 * gr, 0, 0, 7); cx.fill();
        cx.strokeStyle = '#a6f'; cx.lineWidth = 2; for (i = 0; i < 3; i++) { cx.beginPath(); cx.ellipse(x, GY - 2, (r0 + 3) * (1 - i * .25), (5 + 6 * gr) * (1 - i * .25), gt * 3 + i, 0, 4.5); cx.stroke(); }
        break; }
      case 'cspikes': {
        var ce = t < 0 ? .25 : t < .12 ? t / .12 : t < .55 ? 1 : Math.max(.25, 1 - (t - .55) * 6);
        cx.fillStyle = '#444'; cx.fillRect(x0 + 2, CY, T - 4, 5);
        cx.fillStyle = '#ddd'; for (i = 0; i < 4; i++) { cx.beginPath(); cx.moveTo(x0 + 3 + i * 7, CY + 5); cx.lineTo(x0 + 6.5 + i * 7, CY + 5 + 26 * ce); cx.lineTo(x0 + 10 + i * 7, CY + 5); cx.fill(); }
        break; }
      case 'anvil': {
        cx.fillStyle = '#444'; cx.fillRect(x - 3, CY, 6, 10);
        if (t < 0) { if (ready) { cx.fillStyle = '#556'; cx.fillRect(x - 10, CY + 8, 20, 8); } }
        else {
          var ay = t < .9 ? tr.ay : tr.ay - (t - .9) * 800;
          if (ay > CY + 10) { cx.globalAlpha = t > .9 ? Math.max(0, 1 - (t - .9) * 2.5) : 1; cx.fillStyle = '#222'; cx.fillRect(x - 5, ay - 22, 10, 10); cx.fillRect(x - 17, ay - 14, 34, 9); cx.fillRect(x - 11, ay - 6, 22, 6); cx.fillStyle = '#556'; cx.fillRect(x - 15, ay - 13, 30, 3); cx.globalAlpha = 1; }
        }
        break; }
      case 'acid':
        cx.fillStyle = '#555'; cx.fillRect(x - 5, CY, 10, 8); cx.fillStyle = '#7ec850'; cx.fillRect(x - 3, CY + 8, 6, 3);
        if (t >= .3) { for (i = 0; i < 3; i++) { var py = CY + 12 + ((gt * 220 + i * 100) % 300); cx.beginPath(); cx.arc(x, Math.min(py, GY - 3), 3, 0, 7); cx.fill(); } cx.fillStyle = 'rgba(126,200,80,.6)'; cx.fillRect(x - 12, GY - 3, 24, 3); }
        break;
      case 'crusher': {
        var ph = t < 0 ? 0 : t < .45 ? (t / .45) * .06 : t < .55 ? .06 + .94 * ((t - .45) / .1) : t < 1.1 ? 1 : Math.max(0, 1 - (t - 1.1) * 2);
        var bot = CY + 14 + (GY - CY - 14) * ph, sh = t >= 0 && t < .45 ? Math.sin(gt * 60) * 1.5 : 0;
        cx.fillStyle = '#555'; cx.fillRect(x - 3, CY, 6, bot - CY); cx.fillStyle = '#7a3a3a'; cx.fillRect(x - 48 + sh, bot - 14, 96, 14); cx.fillStyle = '#c55'; cx.fillRect(x - 48 + sh, bot - 14, 96, 3);
        cx.fillStyle = '#ff0'; for (i = 0; i < 6; i++) cx.fillRect(x - 46 + i * 16 + sh, bot - 6, 8, 3);
        break; }
    }
    cx.restore();
  }

  function cmix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgbs(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
  function bodyPath() {
    cx.beginPath(); cx.moveTo(-10, -3); cx.bezierCurveTo(-17, -8, -17, -30, -14, -40); cx.bezierCurveTo(-13, -52, -6, -55, 0, -55);
    cx.bezierCurveTo(6, -55, 13, -52, 14, -40); cx.bezierCurveTo(17, -30, 17, -8, 10, -3); cx.bezierCurveTo(5, 1, -5, 1, -10, -3); cx.closePath();
  }
  function drawWoundIn(w) {
    var rt = v.dead ? 0 : v.rot, q, rl = Math.min(24, w.age * 9);
    if (w.k === 'cut' || w.k === 'stab' || w.k === 'bone') {
      q = cx.createRadialGradient(w.x, w.y, 0, w.x, w.y, 7); q.addColorStop(0, bcol(.6)); q.addColorStop(1, bcol(0)); cx.fillStyle = q; cx.beginPath(); cx.arc(w.x, w.y, 7, 0, 7); cx.fill();
      if (rl > 1) { cx.strokeStyle = bcol(.9); cx.lineWidth = 1.8; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(w.x, w.y); cx.lineTo(w.x + Math.sin(rt) * rl, w.y + Math.cos(rt) * rl); cx.stroke(); }
    }
    cx.save(); cx.translate(w.x, w.y); cx.rotate(w.rot); cx.lineCap = 'round';
    if (w.k === 'cut') {
      cx.strokeStyle = 'rgba(255,230,230,.85)'; cx.lineWidth = 3.6; cx.beginPath(); cx.moveTo(-6, 0); cx.lineTo(6, 0); cx.stroke();
      cx.strokeStyle = bcol(1); cx.lineWidth = 2.4; cx.stroke(); cx.strokeStyle = 'rgba(40,0,0,.9)'; cx.lineWidth = .9; cx.stroke();
    } else if (w.k === 'stab') {
      [[-3, 0], [3, 1.5], [0, -2.5]].forEach(function (d) { cx.fillStyle = 'rgba(25,0,0,.95)'; cx.strokeStyle = bcol(.95); cx.lineWidth = 1.2; cx.beginPath(); cx.arc(d[0], d[1], 1.7, 0, 7); cx.fill(); cx.stroke(); });
    } else if (w.k === 'bone') {
      cx.fillStyle = 'rgba(30,0,0,.95)'; cx.strokeStyle = bcol(1); cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(0, 0, 5, 3.2, 0, 0, 7); cx.fill(); cx.stroke();
    } else if (w.k === 'bruise') {
      q = cx.createRadialGradient(0, 0, 0, 0, 0, 6); q.addColorStop(0, 'rgba(100,40,150,.6)'); q.addColorStop(.65, 'rgba(180,190,60,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = q; cx.beginPath(); cx.arc(0, 0, 6, 0, 7); cx.fill();
    } else if (w.k === 'burn') {
      q = cx.createRadialGradient(0, 0, 0, 0, 0, 7); q.addColorStop(0, 'rgba(14,10,8,.9)'); q.addColorStop(.7, 'rgba(60,34,16,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = q; cx.beginPath(); cx.arc(0, 0, 7, 0, 7); cx.fill();
      cx.fillStyle = 'rgba(255,214,170,.8)'; cx.beginPath(); cx.arc(2, -2, 1.6, 0, 7); cx.arc(-3, 1, 1.2, 0, 7); cx.fill();
    } else if (w.k === 'acid') {
      q = cx.createRadialGradient(0, 0, 0, 0, 0, 6); q.addColorStop(0, 'rgba(30,50,10,.9)'); q.addColorStop(.6, 'rgba(120,220,60,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = q; cx.beginPath(); cx.arc(0, 0, 6, 0, 7); cx.fill();
    }
    cx.restore();
  }
  function drawAssistant() {
    var f = Math.max(0, v.hp / v.max), bru = Math.min(1, (1 - f) / .4), crk = f < .6 ? Math.min(1, (.6 - f) / .3) : 0, mo = f < .5 ? Math.min(1, (.5 - f) / .45) : 0;
    if (v.dead) { mo = 1; crk = 1; bru = 1; }
    var sh = shapeNow(), p = v.dead ? Math.min(1, v.crT / 1.5) : 0, dazed = v.stun > 0 || v.dead, air = sh.air, i;
    var base = cmix([58, 136, 238], [92, 122, 104], mo * .8), dk = cmix(base, [8, 20, 60], .55), lt = cmix(base, [255, 255, 255], .55);
    if (v.dead) cx.globalAlpha = 1 - p * .6;
    var hgt = Math.max(0, GY - v.y); cx.fillStyle = 'rgba(0,0,0,' + Math.max(.08, .3 - hgt / 500) + ')'; cx.beginPath(); cx.ellipse(v.x, GY + 1, (16 + hgt * .03) * 1.25 * sh.sw, 4, 0, 0, 7); cx.fill();
    cx.save(); cx.translate(v.x, v.y); cx.scale(1.25, 1.25); cx.translate(0, -28 + (air ? 0 : 28 * (1 - sh.sq))); cx.rotate(v.dead ? 0 : v.rot); cx.scale(sh.sw * .88, sh.sq * 1.06); cx.translate(0, 28);
    var jig = Math.sin(gt * 14) * Math.min(.09, (Math.abs(v.vx) + Math.abs(v.vy)) / 6000 + (v.hurt > 0 ? .04 : 0)); cx.transform(1, 0, jig, 1, 0, 0);
    if (v.hurt > 0 && !v.dead) cx.translate((Math.random() - .5) * 3, 0);
    var swing = air ? Math.sin(gt * 20) * 7 : Math.sin(v.ph * 3) * 3;
    cx.lineWidth = 1.8; cx.strokeStyle = rgbs(dk); cx.fillStyle = rgbs(dk);
    cx.beginPath(); cx.ellipse(-7 + swing * .4, -1, 6.5, 3.6, 0, 0, 7); cx.fill(); cx.stroke(); cx.beginPath(); cx.ellipse(7 - swing * .4, -1, 6.5, 3.6, 0, 0, 7); cx.fill(); cx.stroke();
    var rg = cx.createRadialGradient(-5, -42, 2, 0, -28, 36); rg.addColorStop(0, rgbs(lt)); rg.addColorStop(.45, rgbs(base)); rg.addColorStop(1, rgbs(cmix(base, [5, 15, 50], .5)));
    cx.fillStyle = rg; bodyPath(); cx.fill();
    cx.save(); bodyPath(); cx.clip();
    cx.fillStyle = 'rgba(255,255,255,.1)'; cx.beginPath(); cx.ellipse(0, -17, 8, 10, 0, 0, 7); cx.fill();
    if (bru > 0) { cx.fillStyle = 'rgba(120,60,160,' + (.5 * bru) + ')'; cx.beginPath(); cx.ellipse(7, -46, 5, 4, .5, 0, 7); cx.fill(); cx.fillStyle = 'rgba(190,200,60,' + (.45 * bru) + ')'; cx.beginPath(); cx.ellipse(-8, -20, 5, 3.5, 0, 0, 7); cx.fill(); cx.fillStyle = 'rgba(90,40,120,' + (.4 * bru) + ')'; cx.beginPath(); cx.ellipse(-4, -51, 4, 3, 0, 0, 7); cx.fill(); }
    for (i = 0; i < v.wd.length; i++) drawWoundIn(v.wd[i]);
    var lx = v.face * 1.4 + v.ex * 1.3, ly = 1 + v.ey * 1.3, wx = v.ex * .5, wy = v.ey * .5;
    [[-6.7, 6.5, 7.9], [6.7, 5.9, 7.2]].forEach(function (e) {
      var x = e[0] + wx, y = -41 + wy;
      if (dazed) { cx.strokeStyle = '#012'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - 3.5, y - 3.5); cx.lineTo(x + 3.5, y + 3.5); cx.moveTo(x + 3.5, y - 3.5); cx.lineTo(x - 3.5, y + 3.5); cx.stroke(); return; }
      var bg = v.hurt > 0 ? 1.15 : 1; cx.fillStyle = '#fff'; cx.strokeStyle = '#0b2a55'; cx.lineWidth = 1.4; cx.beginPath(); cx.ellipse(x, y, e[1] * bg, e[2] * bg, 0, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = '#0a1428'; cx.beginPath(); cx.arc(x + lx * .9, y + ly, v.hurt > 0 ? 1.8 : 3, 0, 7); cx.fill();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x + lx * .9 - .9, y + ly - 1, .9, 0, 7); cx.fill();
      if (f < .4) { cx.fillStyle = rgbs(base); cx.strokeStyle = '#0b2a55'; cx.lineWidth = 1.2; cx.beginPath(); cx.ellipse(x, y - e[2] * .15, e[1] + .6, e[2] * .75, 0, Math.PI, 0); cx.fill(); cx.stroke(); }
    });
    cx.strokeStyle = '#012'; cx.lineWidth = 1.8; cx.lineCap = 'round'; cx.beginPath();
    if (dazed || v.hurt > 0) { cx.fillStyle = '#2a0a18'; cx.ellipse(0, -29, 3.4, v.hurt > 0 ? 4.5 : 2.6, 0, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.fillRect(-2.4, -32.8, 4.8, 1.6); }
    else if (f < .35) { cx.moveTo(-5, -28); cx.lineTo(-2.5, -30.5); cx.lineTo(0, -28); cx.lineTo(2.5, -30.5); cx.lineTo(5, -28); cx.stroke(); }
    else { cx.arc(0, -32, 5, .25, Math.PI - .25); cx.stroke(); }
    if (crk > 0) {
      [[[-2, -54], [1, -48], [-3, -45], [1, -42]], crk > .4 ? [[10, -30], [6, -25], [10, -20], [7, -14]] : null, crk > .7 ? [[-13, -36], [-9, -32], [-12, -28]] : null].forEach(function (pt) {
        if (!pt) return; cx.beginPath(); pt.forEach(function (q, k) { if (k) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); });
        cx.strokeStyle = 'rgba(10,15,40,.8)'; cx.lineWidth = 1.7; cx.stroke(); cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = .6; cx.stroke();
      });
    }
    if (mo > 0) {
      var spots = [[-9, -48, 6], [9, -32, 5], [-4, -16, 6], [7, -52, 4], [-12, -26, 5], [3, -38, 4], [11, -18, 4], [-2, -54, 5]], n = Math.ceil(spots.length * mo);
      for (i = 0; i < n; i++) { var s = spots[i]; cx.fillStyle = i % 2 ? 'rgba(160,220,110,.8)' : 'rgba(90,150,70,.85)'; cx.beginPath(); cx.arc(s[0], s[1], s[2] * (.5 + mo * .6), 0, 7); cx.fill(); cx.fillStyle = 'rgba(230,255,220,.7)'; cx.fillRect(s[0] - 1, s[1] - 1, 1.5, 1.5); }
    }
    cx.save(); cx.translate(-7, -44); cx.rotate(-.25); cx.fillStyle = 'rgba(255,255,255,.5)'; cx.beginPath(); cx.ellipse(0, 0, 2.8, 8, 0, 0, 7); cx.fill(); cx.restore();
    cx.fillStyle = 'rgba(255,255,255,.55)'; cx.beginPath(); cx.arc(-9, -33, 1.4, 0, 7); cx.fill();
    cx.restore();
    cx.lineWidth = 2; cx.strokeStyle = '#0a2150'; bodyPath(); cx.stroke();
    cx.lineCap = 'round';
    [-1, 1].forEach(function (sd) {
      var ex = sd * (21 + (air ? 3 : 0)), ey = air ? -36 - Math.sin(gt * 20 + sd) * 4 : -21 + sd * swing * .5;
      cx.strokeStyle = rgbs(dk); cx.lineWidth = 6; cx.beginPath(); cx.moveTo(sd * 13, -30); cx.quadraticCurveTo(sd * 20, -30, ex, ey); cx.stroke();
      cx.strokeStyle = rgbs(base); cx.lineWidth = 3.6; cx.stroke();
      cx.fillStyle = rgbs(lt); cx.strokeStyle = '#0a2150'; cx.lineWidth = 1.4; cx.beginPath(); cx.arc(ex, ey, 4.2, 0, 7); cx.fill(); cx.stroke();
    });
    cx.strokeStyle = '#1c1c24'; cx.lineWidth = 2.6; cx.beginPath(); cx.arc(0, -40, 15.6, Math.PI * 1.08, Math.PI * 1.92); cx.stroke();
    cx.fillStyle = '#34343f'; cx.lineWidth = 1.2; cx.strokeStyle = '#000';
    [-1, 1].forEach(function (sd) { cx.beginPath(); cx.ellipse(sd * 15.8, -38, 3, 5.5, 0, 0, 7); cx.fill(); cx.stroke(); });
    cx.strokeStyle = '#1c1c24'; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(-15.6, -34); cx.quadraticCurveTo(-14.5, -24, -7, -27); cx.stroke();
    cx.fillStyle = mo > .3 ? '#88dd88' : (Math.floor(gt * 3) % 2 ? '#f55' : '#fa5'); cx.beginPath(); cx.arc(-6.5, -27, 2.3, 0, 7); cx.fill(); cx.strokeStyle = '#000'; cx.lineWidth = .9; cx.stroke();
    for (i = 0; i < v.wd.length; i++) {
      var w = v.wd[i]; if (w.k !== 'bone') continue;
      var oa = Math.atan2(w.y + 28, w.x); cx.save(); cx.translate(w.x, w.y); cx.rotate(oa); cx.lineCap = 'round';
      cx.strokeStyle = '#3a2a1a'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(7, 0); cx.stroke();
      cx.strokeStyle = '#f4efdc'; cx.lineWidth = 2.6; cx.stroke();
      cx.fillStyle = '#f4efdc'; cx.strokeStyle = '#3a2a1a'; cx.lineWidth = 1; cx.beginPath(); cx.arc(7.5, -1.8, 2, 0, 7); cx.arc(7.5, 1.8, 2, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = bcol(.9); cx.beginPath(); cx.arc(.5, 0, 1.6, 0, 7); cx.fill();
      cx.restore();
    }
    if (mo > .5) { [[-7, -53], [11, -33]].forEach(function (m, k) { cx.fillStyle = '#d8c9a0'; cx.fillRect(m[0] - 1, m[1] - 6, 2.5, 7); cx.fillStyle = k ? '#d44' : '#e8a050'; cx.beginPath(); cx.arc(m[0], m[1] - 6, 4 + mo * 2, Math.PI, 0); cx.fill(); }); }
    if (mo > .75) { cx.fillStyle = 'rgba(126,200,80,.85)'; cx.fillRect(-9, -8, 2.5, 6 + Math.sin(gt * 3) * 2); cx.fillRect(5, -6, 2.5, 5); }
    cx.restore(); cx.globalAlpha = 1;
    if (v.dead) {
      var cp = Math.min(1, v.crT / 1.2);
      cx.fillStyle = '#4b3220'; cx.beginPath(); cx.ellipse(v.x, GY, 8 + 22 * cp, 3 + 9 * cp, 0, Math.PI, 0); cx.fill();
      cx.fillStyle = '#6b4a2a'; for (var c = 0; c < 6; c++) cx.fillRect(v.x - 18 + c * 7, GY - 3 - (c % 3) * 3 * cp, 5, 3);
      if (cp > .5) { cx.fillStyle = '#d8c9a0'; cx.fillRect(v.x - 8, GY - 16, 3, 9); cx.fillStyle = '#e8a050'; cx.beginPath(); cx.arc(v.x - 6.5, GY - 16, 6, Math.PI, 0); cx.fill(); cx.fillStyle = '#d8c9a0'; cx.fillRect(v.x + 8, GY - 12, 2, 6); cx.fillStyle = '#d44'; cx.beginPath(); cx.arc(v.x + 9, GY - 12, 4, Math.PI, 0); cx.fill(); }
    }
    if (v.sayT > 0 && v.say) {
      cx.font = 'bold 14px Verdana, sans-serif'; var tw = Math.min(330, cx.measureText(v.say).width + 16), bx = Math.max(40, Math.min(W - 40 - tw, v.x - tw / 2)), by = Math.max(40, v.y - 118);
      cx.fillStyle = '#fff'; cx.strokeStyle = '#000'; cx.lineWidth = 2; rr(bx, by, tw, 24, 6); cx.fill(); cx.stroke();
      cx.beginPath(); cx.moveTo(v.x - 5, by + 24); cx.lineTo(v.x, by + 33); cx.lineTo(v.x + 5, by + 24); cx.fillStyle = '#fff'; cx.fill();
      cx.fillStyle = '#111'; cx.textAlign = 'center'; cx.save(); cx.beginPath(); cx.rect(bx, by, tw, 24); cx.clip(); cx.fillText(v.say, bx + tw / 2, by + 17); cx.restore();
    }
  }

  function stageName() { if (!v) return ''; if (v.dead) return 'COMPOST'; var f = v.hp / v.max; return f > .75 ? 'FRESH' : f > .5 ? 'BRUISED' : f > .25 ? 'CRACKED' : 'MOULDY'; }

  function draw() {
    cx.save(); cx.clearRect(0, 0, W, H);
    if (shake > 0) cx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    drawRoom(); cx.drawImage(dc, 0, 0); drawPools(); if (view !== 'splash') drawCannon();
    for (var i = 0; i < traps.length; i++) drawTrap(traps[i]);
    if (v && view !== 'splash') drawAssistant();
    for (var k = 0; k < parts.length; k++) {
      var p = parts[k], a = 1 - p.life / p.max; cx.globalAlpha = Math.max(0, a); cx.fillStyle = p.col;
      if (p.type === 'star') { cx.fillRect(p.x - p.r, p.y - 1, p.r * 2, 2); cx.fillRect(p.x - 1, p.y - p.r, 2, p.r * 2); }
      else if (p.type === 'goo' || p.type === 'spore') { cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
      else cx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
    }
    cx.globalAlpha = 1;
    for (var bi = 0; bi < bl.length; bi++) { cx.fillStyle = bcol(.95); cx.beginPath(); cx.arc(bl[bi].x, bl[bi].y, bl[bi].r, 0, 7); cx.fill(); }
    for (var f = 0; f < floats.length; f++) { var fl = floats[f]; cx.globalAlpha = Math.max(0, 1 - fl.t / 1.3); txt(fl.text, fl.x, fl.y, (fl.size || 14) * (1 + Math.max(0, .25 - fl.t) * 1.2), fl.col); }
    cx.globalAlpha = 1;
    if (view === 'play' && v) {
      cx.fillStyle = '#000'; cx.fillRect(44, 40, 150, 12);
      cx.fillStyle = lerpC([90, 200, 90], [150, 90, 40], 1 - Math.max(0, v.hp) / v.max); cx.fillRect(46, 42, Math.max(0, v.hp / v.max) * 146, 8);
      cx.font = 'bold 12px Verdana'; cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.fillText(stageName(), 200, 51);
      if (combo > 1) txt('COMBO x' + combo, W - 50, 66, 18, '#ffd23f', 'right');
      if (flak.total > 0) { cx.globalAlpha = gt - flak.t < 2.4 ? 1 : Math.max(0, 1 - (gt - flak.t - 2.4)); txt('LAST HIT +' + flak.last, W - 50, 92, 16, '#fff', 'right'); txt('LAUNCH TOTAL ' + flak.total, W - 50, 118, Math.min(30, 22 + Math.max(0, flak.pulse) * 22), '#ff9a2a', 'right'); cx.globalAlpha = 1; }
      if (banner > 0) txt('ROUND ' + round, W / 2, 130, 28, '#fda238');
    }
    if (view === 'splash') drawSplash();
    cx.restore();
  }
  function drawSplash() {
    cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
    var a = splashT < .5 ? splashT / .5 : splashT > 2.2 ? Math.max(0, 1 - (splashT - 2.2) / .5) : 1; cx.globalAlpha = a;
    txt('MYCELIATION SOFT', W / 2, 180, 36, '#fda238'); txt('presents', W / 2, 215, 18, '#ddd');
    cx.globalAlpha = 1; cx.font = '12px Verdana'; cx.fillStyle = '#777'; cx.textAlign = 'center'; cx.fillText('tap to skip', W / 2, H - 14);
  }

  // ---------- hud / palette ----------
  var lastHud = '';
  function hud(force) {
    if (view !== 'play' && !force) return;
    var s = [S.pts, round, combo, runScore, S.hi, S.total, traps.length, S.slots, sel, sellMode, Object.keys(S.unlocked).length, flak.total, S.bl].join('|');
    if (s === lastHud && !force) return; lastHud = s;
    $('hPts').textContent = S.pts; $('hRound').textContent = round; $('hCombo').textContent = combo > 1 ? 'x' + combo : '-'; $('hRun').textContent = runScore; $('hHi').textContent = S.hi; $('hTot').textContent = S.total; $('hLaunch').textContent = flak.total; $('hBL').textContent = S.bl;
    $('slots').textContent = 'Slots ' + traps.length + '/' + S.slots;
    $('bSell').textContent = 'Sell: ' + (sellMode ? 'on' : 'off'); $('bSell').setAttribute('aria-pressed', sellMode ? 'true' : 'false');
    var pal = $('pal'), h = '';
    TR.forEach(function (d) { if (S.unlocked[d.id]) h += '<button type="button" data-t="' + d.id + '" class="' + (sel === d.id ? 'sel' : '') + '" title="' + d.tip + '">' + d.short + '</button>'; });
    if (pal.getAttribute('data-h') !== h) { pal.innerHTML = h; pal.setAttribute('data-h', h); }
  }
  function cost(d, kind) { var l = lv(d.id)[kind]; return Math.round((d.cost * .5 + 20) * (l + 1)); }
  function slotCost() { return 60 * S.slots; }
  function buildUp() {
    $('uPts').textContent = S.pts;
    var h = '';
    TR.forEach(function (d) {
      var L = lv(d.id);
      if (!S.unlocked[d.id]) h += '<div class="urow"><div class="n"><b>' + d.name + '</b><span>' + d.tip + ' Base hurt ' + d.dmg + '.</span></div><button type="button" data-u="buy" data-id="' + d.id + '"' + (S.pts < d.cost ? ' disabled' : '') + '>Unlock ' + d.cost + '</button></div>';
      else h += '<div class="urow"><div class="n"><b>' + d.name + '</b><span>' + d.tip + ' Damage ' + L[0] + '/5, speed ' + L[1] + '/5.</span></div>' +
        '<button type="button" data-u="d" data-id="' + d.id + '"' + (L[0] >= 5 || S.pts < cost(d, 0) ? ' disabled' : '') + '>Damage ' + (L[0] >= 5 ? 'max' : cost(d, 0)) + '</button>' +
        '<button type="button" data-u="s" data-id="' + d.id + '"' + (L[1] >= 5 || S.pts < cost(d, 1) ? ' disabled' : '') + '>Speed ' + (L[1] >= 5 ? 'max' : cost(d, 1)) + '</button></div>';
    });
    h += '<div class="urow"><div class="n"><b>Trap slots</b><span>You have ' + S.slots + ' of 10.</span></div><button type="button" data-u="slot"' + (S.slots >= 10 || S.pts < slotCost() ? ' disabled' : '') + '>More room ' + (S.slots >= 10 ? 'max' : slotCost()) + '</button></div>';
    $('uList').innerHTML = h;
  }
  $('uList').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; var k = b.getAttribute('data-u'), d = BY[b.getAttribute('data-id')];
    if (k === 'buy') { if (S.pts < d.cost) return snd('deny'); S.pts -= d.cost; S.unlocked[d.id] = 1; }
    else if (k === 'd' || k === 's') { var idx = k === 'd' ? 0 : 1, c = cost(d, idx); if (S.pts < c) return snd('deny'); S.pts -= c; var L = S.lv[d.id] || [0, 0]; L[idx]++; S.lv[d.id] = L; }
    else if (k === 'slot') { var sc = slotCost(); if (S.pts < sc) return snd('deny'); S.pts -= sc; S.slots++; }
    snd('buy'); save(); buildUp(); hud(true);
  });

  // ---------- input ----------
  function toPos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  cv.addEventListener('pointermove', function (e) { hoverCol = Math.floor(toPos(e).x / T); });
  cv.addEventListener('pointerleave', function () { hoverCol = -1; });
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault(); ac();
    if (view === 'splash') { endSplash(); return; }
    if (view !== 'play') return;
    var p = toPos(e), col = Math.floor(p.x / T), i; hoverCol = col;
    if (col === 0 && p.y > GY - 140 && p.y < GY) { fireCannon(); return; }
    var wantLayer = p.y < H / 2 ? 'c' : 'f', hitTr = null;
    for (i = 0; i < traps.length; i++) if (traps[i].col === col && traps[i].layer === wantLayer) hitTr = traps[i];
    if (!hitTr) for (i = 0; i < traps.length; i++) { var id = traps[i].id; if (traps[i].layer === wantLayer && Math.abs(tcx(traps[i]) - p.x) < (id === 'electric' ? 48 : id === 'crusher' ? 48 : id === 'saw' ? 80 : 0)) hitTr = traps[i]; }
    if (hitTr) {
      if (sellMode) { traps.splice(traps.indexOf(hitTr), 1); snd('sell'); hud(true); }
      else fire(hitTr, true);
      return;
    }
    if (col >= 1 && col <= COLS) place(col);
  });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('pal').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; sel = b.getAttribute('data-t'); snd('ui'); hud(true); var bs = $('pal').children; for (var i = 0; i < bs.length; i++) bs[i].className = bs[i].getAttribute('data-t') === sel ? 'sel' : ''; });
  $('bSell').addEventListener('click', function () { sellMode = !sellMode; snd('ui'); hud(true); });
  $('bPause').addEventListener('click', function () { pause(); });

  function pause() { if (view !== 'play') return; save(); setView('pause'); }
  function endSplash() { if (view === 'splash') { setView('menu'); snd('ui'); } }
  function startPlay() { newRun(); sellMode = false; setView('play'); $('tip').textContent = 'Tap the floor or ceiling to place the picked trap. Tap a placed trap to set it off.'; hud(true); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'); if (!b) return; ac(); snd('ui');
    var g = b.getAttribute('data-go');
    if (g === 'play') startPlay();
    else if (g === 'resume') setView('play');
    else if (g === 'quit') { running = false; setView('menu'); }
    else if (g === 'back') setView(prevView);
    else { prevView = view; setView(g); }
  });
  function sndLabel() { $('oSnd').textContent = 'Sound: ' + (S.mute ? 'off' : 'on'); }
  function goreLabel() { $('oGore').textContent = 'Gore: ' + (S.gore ? 'full' : 'less'); }
  $('oGore').addEventListener('click', function () { S.gore = S.gore ? 0 : 1; save(); goreLabel(); redecal(); snd('ui'); });
  $('bFire').addEventListener('click', function () { ac(); fireCannon(); });
  $('oSnd').addEventListener('click', function () { S.mute = S.mute ? 0 : 1; save(); sndLabel(); snd('ui'); });
  var resetArmed = false;
  $('oReset').addEventListener('click', function () {
    if (!resetArmed) { resetArmed = true; $('oMsg').textContent = 'Press again to erase everything.'; return; }
    resetArmed = false; var m = S.mute, gr = S.gore; S = def(); S.mute = m; S.gore = gr; save(); $('oMsg').textContent = 'Erased.'; hud(true);
  });
  document.addEventListener('keydown', function (e) {
    ac();
    if (view === 'splash') { endSplash(); return; }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (view === 'play') pause(); else if (view === 'pause') setView('play'); else if (view !== 'menu') setView(prevView); }
    else if (e.key === 'm' || e.key === 'M') { S.mute = S.mute ? 0 : 1; save(); sndLabel(); }
    else if (view === 'play') {
      var n = parseInt(e.key, 10);
      if (n >= 1) { var un = TR.filter(function (d) { return S.unlocked[d.id]; }); if (un[n - 1]) { sel = un[n - 1].id; hud(true); } }
      if (e.key === 's' || e.key === 'S') { sellMode = !sellMode; hud(true); }
      if (e.key === ' ' || e.key === 'f' || e.key === 'F') { e.preventDefault(); fireCannon(); }
    }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && view === 'play') pause(); });
  window.addEventListener('pagehide', save);

  // ---------- loop ----------
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (view === 'splash') { splashT += dt; if (splashT > 2.8) endSplash(); }
    else if (view === 'play' && running) update(dt);
    draw(); hud();
    requestAnimationFrame(frame);
  }
  sndLabel(); goreLabel();
  newRun(); running = false; v.sayT = 0;
  hud(true);
  window.__bua3 = { state: function () { return { round: round, hp: v.hp, max: v.max, dead: v.dead, decals: decalOps.length, blood: bl.length, pools: pools.length, wounds: v.wd.length, bones: v.wd.filter(function (w) { return w.k === 'bone'; }).length, gore: S.gore, flak: flak.total, last: flak.last, cd: cannon.cd, pts: S.pts, total: S.total, bl: S.bl, view: view, x: v.x, y: v.y, rot: v.rot, sy: v.sy }; }, ang: cannonAng, S: function () { return S; } };
  requestAnimationFrame(frame);

})();
