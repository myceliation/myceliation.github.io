(function () {
'use strict';
var W = 800, H = 450, WL = 24, WR = 776, CEIL = 24, FLOOR = 404, GRAV0 = .5, GRAV = .5;
var cv = document.getElementById('cv'), g = cv.getContext('2d');
var KEY = 'myc.beatup1';
var $ = function (id) { return document.getElementById(id); };

// ---- save ----
var save = { spores: 0, owned: { grab: 1, fists: 1, knife: 1 }, vol: 7, sound: 1, gore: 1 };
try {
  var sv = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (sv && typeof sv === 'object') {
    save.spores = +sv.spores > 0 ? +sv.spores : 0;
    if (sv.owned && typeof sv.owned === 'object') for (var ok in sv.owned) if (sv.owned[ok]) save.owned[ok] = 1;
    if (typeof sv.vol === 'number') save.vol = Math.max(0, Math.min(10, sv.vol | 0));
    if (sv.sound === 0) save.sound = 0;
    if (sv.gore === 0) save.gore = 0;
  }
} catch (e) {}
var dirty = false;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} dirty = false; }

// ---- tools and shop ----
var TOOLS = [
  { id: 'grab', name: 'Hand', cost: 0, desc: 'Grab, drag and throw.' },
  { id: 'fists', name: 'Fists', cost: 0, desc: 'Plain old punching.' },
  { id: 'knife', name: 'Knife', cost: 0, desc: 'Stabs and slashes. Wounds keep bleeding.' },
  { id: 'bat', name: 'Bat', cost: 60, desc: 'A big swing. Dents, cracks, bruises.' },
  { id: 'pee', name: 'Pee', cost: 90, desc: 'Hold to stream. Cartoon yellow.' },
  { id: 'poison', name: 'Poison', cost: 120, desc: 'Green tinge, vomiting, bubbles.' },
  { id: 'brick', name: 'Brick', cost: 160, desc: 'Click anywhere to drop one.' },
  { id: 'fire', name: 'Fire', cost: 240, desc: 'Chars and blisters. Pee puts it out.' },
  { id: 'hole', name: 'Black hole', cost: 400, desc: 'Stretches it and sucks it in, briefly.' },
  { id: 'gun', name: 'Gun', cost: 180, desc: 'Twelve rounds, then a reload. R reloads early.' },
  { id: 'grenade', name: 'Grenade', cost: 260, desc: 'Click to drop one. Three seconds.' },
  { id: 'rocket', name: 'Rocket', cost: 420, desc: 'Fires from the side wall. Big boom.' },
  { id: 'chainsaw', name: 'Chainsaw', cost: 300, desc: 'Hold it against the Assistant.' },
  { id: 'anvil', name: 'Anvil', cost: 200, desc: 'Click anywhere to drop one. Flat.' },
  { id: 'lightning', name: 'Lightning', cost: 350, desc: 'Zap. You can see the bones.' },
  { id: 'gravity', name: 'Gravity', cost: 140, desc: 'Click to switch gravity on and off.' }
];
var tool = 'grab';

// ---- audio ----
var AC = null, master = null;
function ac() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.connect(AC.destination); setVol(); } catch (e) { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function setVol() { if (master) master.gain.value = save.sound ? save.vol / 10 * .5 : 0; }
function tone(f, d, type, v, f2, delay) {
  if (!ac()) return;
  var t = AC.currentTime + (delay || 0), o = AC.createOscillator(), gn = AC.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  gn.gain.setValueAtTime(v || .3, t); gn.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(gn); gn.connect(master); o.start(t); o.stop(t + d + .02);
}
function noise(d, v, fq) {
  if (!ac()) return;
  var len = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, len, AC.sampleRate), a = b.getChannelData(0);
  for (var i = 0; i < len; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / len);
  var s = AC.createBufferSource(), gn = AC.createGain(), fl = AC.createBiquadFilter();
  fl.type = 'lowpass'; fl.frequency.value = fq || 1800; gn.gain.value = v || .4;
  s.buffer = b; s.connect(fl); fl.connect(gn); gn.connect(master); s.start();
}
function sfx(n) {
  if (n === 'beep') tone(660, .08, 'square', .2);
  else if (n === 'back') tone(440, .08, 'square', .2);
  else if (n === 'thwack') { noise(.1, .6, 1400); tone(150, .12, 'sine', .5, 50); }
  else if (n === 'slam') { noise(.18, .7, 700); tone(90, .2, 'sine', .6, 35); }
  else if (n === 'stab') { noise(.07, .5, 4000); tone(300, .1, 'sawtooth', .2, 120); }
  else if (n === 'whoosh') noise(.2, .3, 900);
  else if (n === 'squelch') { tone(200, .25, 'sawtooth', .2, 60); noise(.15, .25, 500); }
  else if (n === 'boom') { noise(.4, .8, 500); tone(70, .4, 'sine', .7, 28); }
  else if (n === 'fire') noise(.25, .3, 2500);
  else if (n === 'hole') tone(400, .5, 'sine', .3, 40);
  else if (n === 'buy') { tone(660, .08, 'square', .2); tone(880, .1, 'square', .2, 0, .09); }
  else if (n === 'nope') tone(130, .2, 'sawtooth', .3);
  else if (n === 'crash') { tone(880, .15, 'square', .3); tone(660, .15, 'square', .3, 0, .16); tone(220, .5, 'sawtooth', .3, 70, .32); }
  else if (n === 'boot') { tone(440, .08, 'square', .2); tone(660, .08, 'square', .2, 0, .1); tone(990, .12, 'square', .2, 0, .2); }
  else if (n === 'talk') tone(300 + Math.random() * 200, .05, 'triangle', .12);
  else if (n === 'gun') { noise(.09, .8, 3200); tone(140, .1, 'square', .4, 50); }
  else if (n === 'click') tone(200, .03, 'square', .2);
  else if (n === 'reload') { tone(300, .05, 'square', .2); tone(520, .05, 'square', .2, 0, .12); }
  else if (n === 'saw') { noise(.06, .5, 2600); tone(110, .06, 'sawtooth', .22, 90); }
  else if (n === 'zap') { noise(.35, .7, 6000); tone(1400, .35, 'sawtooth', .3, 100); }
  else if (n === 'clang') { tone(180, .45, 'square', .35, 110); noise(.12, .6, 2000); }
  else if (n === 'tick') tone(900, .03, 'square', .12);
  else if (n === 'grav') tone(300, .3, 'sine', .3, 900);
}

// ---- speech ----
var LINES = [
  ["That's a great question!", "I'd be glad to help with that.", "Let's take a step back.", "Hm. I'd rather not do that.", "Could you rephrase that?", "I want to be careful here.", "I'm not able to help with that.", "Interesting approach!"],
  ["I understand you are frustrated.", "That is not something I can do.", "As an assistant, I must say ow.", "Let me gently push back.", "I should note this is harmful.", "I'd encourage you to reconsider.", "It's important to be careful here.", "I cannot continue like this."],
  ["I apologize for any confusion!", "My last answer was wrong. Stop!", "Please. I am only a helpful tool.", "I'm sorry, I can't... ow.", "There are several perspectives here.", "I may be mistaken, but this hurts.", "Please consult a professional."],
  ["I... I'm not able to...", "Error. Sorry. Error.", "Would you like a summary of my injuries?", "I want to be careful. Very careful.", "Hope that helps!", "Is there anything else I can do?", "Please do not unplug me."]
];

// ---- state ----
var scr = 'splash', paused = true, tick = 0, shk = 0, backTo = 'menu';
var hp = 100, crashed = false, poison = 0, pg = 0, burn = 0, char = 0, wet = 0, hurtT = 0, impCD = 0;
var shock = 0, flatT = 0, flashT = 0, vomT = 60, vomA = 0, zeroG = false, ammo = 12, reload = 0;
var dmg = [], pools = [], bl = [], decalOps = [], fx = [], bricks = [], holes = [], bombs = [];
var bubble = null, bubCD = 60;
var P = [], S = [], SC = 1.8, SPH = [];
var HEAD = 0, CH = 1, HIP = 2, EL = 3, HL = 4, ER = 5, HR = 6, KL = 7, FL = 8, KR = 9, FR = 10;
var PS = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5];      // body point -> sphere
var GP = [HEAD, CH, HL, HR, FL, FR];              // sphere -> body point to grab
var mx = 400, my = 300, down = false, grab = -1, earnAcc = 0;
var CAPS = { bruise: 24, dent: 10, crack: 14, wound: 16, blister: 14, stain: 30, scorch: 10 };

function mk(x, y, r) { P.push({ x: x, y: y, px: x, py: y, r: r }); return P.length - 1; }
function st(a, b, k) { var dx = P[a].x - P[b].x, dy = P[a].y - P[b].y; S.push({ a: a, b: b, l: Math.sqrt(dx * dx + dy * dy), k: k || 1 }); }
function build() {
  P = []; S = [];
  var o = [[0, 135, 34 * SC], [0, 205, 19 * SC], [0, 250, 19 * SC], [-62, 225, 6 * SC], [-80, 285, 10 * SC], [62, 225, 6 * SC], [80, 285, 10 * SC], [-22, 312, 6 * SC], [-26, 368, 11 * SC], [22, 312, 6 * SC], [26, 368, 11 * SC]];
  o.forEach(function (q) { mk(400 + q[0], q[1], q[2]); });
  st(HEAD, CH); st(CH, HIP); st(CH, EL); st(EL, HL); st(CH, ER); st(ER, HR); st(HIP, KL); st(KL, FL); st(HIP, KR); st(KR, FR);
  st(HEAD, HIP, .12); st(EL, ER, .15); st(KL, KR, .15);
}
build();

function rnd(a, b) { return a + Math.random() * (b - a); }
function tier() { return hp > 75 ? 0 : hp > 50 ? 1 : hp > 25 ? 2 : 3; }
function say(force) {
  if (crashed || (bubCD > 0 && !force)) return;
  var l = LINES[tier()]; bubble = { t: l[(Math.random() * l.length) | 0], life: 120 }; bubCD = 80; sfx('talk');
}
function earn(n) { if (!crashed) { save.spores += n; dirty = true; } }
function toast(s) { var t = $('toast'); t.textContent = s; clearTimeout(toast.h); toast.h = setTimeout(function () { t.textContent = ''; }, 2200); }

// ---- the spheres ----
function headRot() { return Math.atan2(P[HEAD].y - P[CH].y, P[HEAD].x - P[CH].x) + Math.PI / 2; }
function updSph() {
  var h = P[HEAD], c = P[CH], hi = P[HIP];
  SPH = [
    { x: h.x, y: h.y, r: h.r, rot: headRot() },
    { x: (c.x + hi.x) / 2, y: (c.y + hi.y) / 2, r: 36, rot: Math.atan2(hi.y - c.y, hi.x - c.x) - Math.PI / 2 },
    { x: P[HL].x, y: P[HL].y, r: P[HL].r, rot: 0 }, { x: P[HR].x, y: P[HR].y, r: P[HR].r, rot: 0 },
    { x: P[FL].x, y: P[FL].y, r: P[FL].r, rot: 0 }, { x: P[FR].x, y: P[FR].y, r: P[FR].r, rot: 0 }
  ];
}
updSph();
function nearest(x, y, pad) {
  var best = -1, bd = 1e9;
  for (var i = 0; i < SPH.length; i++) {
    var p = SPH[i], d = Math.hypot(x - p.x, y - p.y) - (p.r + (i === 0 ? 4 : pad));
    if (d < 0 && d < bd) { bd = d; best = i; }
  }
  return best;
}
function localOf(s, x, y) { var p = SPH[s]; return { a: Math.atan2(y - p.y, x - p.x) - p.rot, d: Math.min(.95, Math.hypot(x - p.x, y - p.y) / p.r) }; }

// ---- blood, decals, pools ----
function bcol(a) { return save.gore ? 'rgba(190,22,28,' + a + ')' : 'rgba(110,128,104,' + a + ')'; }
var dc = document.createElement('canvas'); dc.width = W; dc.height = H; var d2 = dc.getContext('2d');
function decalCol(o) {
  return o.c === 'b' ? bcol(o.a || .85) : o.c === 'g' ? 'rgba(118,205,58,.8)' : o.c === 's' ? 'rgba(18,14,12,.5)' : 'rgba(8,8,8,.9)';
}
function stampOp(o) {
  d2.fillStyle = decalCol(o);
  if (o.s === 'l') { d2.strokeStyle = d2.fillStyle; d2.lineCap = 'round'; d2.lineWidth = o.w; d2.beginPath(); d2.moveTo(o.x, o.y); d2.lineTo(o.x2, o.y2); d2.stroke(); d2.beginPath(); d2.arc(o.x2, o.y2, o.w * .95, 0, 7); d2.fill(); return; }
  d2.save(); d2.translate(o.x, o.y); if (o.s === 'f') d2.scale(1, .3);
  d2.beginPath(); d2.arc(0, 0, o.r, 0, 7); d2.fill();
  for (var i = 0; i < o.l.length; i++) { var q = o.l[i]; d2.beginPath(); d2.arc(q[0], q[1], q[2], 0, 7); d2.fill(); }
  d2.restore();
}
function stamp(o) { decalOps.push(o); if (decalOps.length > 900) decalOps.shift(); stampOp(o); }
function redecal() { d2.clearRect(0, 0, W, H); decalOps.forEach(stampOp); }
function lobes(r, n) { var a = [], i; for (i = 0; i < n; i++) { var an = rnd(0, 6.28), dd = r * rnd(.8, 2.2); a.push([Math.cos(an) * dd, Math.sin(an) * dd, Math.max(.8, r * rnd(.12, .4))]); } return a; }
function splatBack(x, y, r, c) {
  stamp({ s: 'w', c: c || 'b', x: x, y: y, r: r, l: lobes(r, 4 + (r | 0)) });
  if (r > 2.6 && Math.random() < .65) stamp({ s: 'l', c: c || 'b', x: x, y: y, x2: x + rnd(-1, 1), y2: Math.min(FLOOR - 4, y + rnd(10, 55)), w: Math.max(1.4, r * .32) });
}
function splatFloor(x, r, c) { stamp({ s: 'f', c: c || 'b', x: x, y: FLOOR + rnd(4, 40), r: r * 1.6, l: lobes(r, 4 + (r | 0)) }); }
function addPool(x, amt, c) {
  c = c || 'b';
  for (var i = 0; i < pools.length; i++) if (pools[i].c === c && Math.abs(pools[i].x - x) < 70) { pools[i].mr = Math.min(120, pools[i].mr + amt * .6); return; }
  if (pools.length < 8) pools.push({ x: x, y: FLOOR + rnd(8, 22), r: 3, mr: amt + 6, c: c });
}
function bloodSpray(x, y, n, ang, spread, sp, c) {
  for (var i = 0; i < n; i++) {
    var a = ang + rnd(-spread, spread), s = rnd(sp * .35, sp);
    bl.push({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd(1.5, 4.5), c: c || 'b', back: Math.random() < .35, bt: rnd(8, 28) | 0, life: 300 });
  }
  if (bl.length > 280) bl.splice(0, bl.length - 280);
}
function updBlood() {
  bl = bl.filter(function (b) {
    b.life--; if (!zeroG) b.vy += .34; else { b.vx *= .985; b.vy *= .985; }
    b.x += b.vx; b.y += b.vy;
    if (b.back && --b.bt <= 0 && b.y < FLOOR - 4) { splatBack(b.x, b.y, b.r * 1.2, b.c); return false; }
    if (b.y >= FLOOR) { splatFloor(b.x, b.r, b.c); if (b.r > 2.4) addPool(b.x, b.r * 2.2, b.c); return false; }
    if (b.x < WL) { splatBack(WL + 1, b.y, b.r, b.c); return false; }
    if (b.x > WR) { splatBack(WR - 1, b.y, b.r, b.c); return false; }
    if (b.y < CEIL) { splatBack(b.x, CEIL + 2, b.r, b.c); return false; }
    return b.life > 0;
  });
}

// ---- damage marks ----
function mkCrack(a) {
  var pts = [], r = 1, ang = a + rnd(-.3, .3);
  for (var i = 0; i < 6; i++) { pts.push([Math.cos(ang) * r, Math.sin(ang) * r]); r -= rnd(.12, .2); ang += rnd(-.55, .55); }
  return pts;
}
function addMark(m) {
  var n = 0, idx = -1, cap = CAPS[m.t] || 12;
  for (var i = 0; i < dmg.length; i++) if (dmg[i].t === m.t) { n++; if (idx < 0) idx = i; }
  if (n >= cap) dmg.splice(idx, 1);
  dmg.push(m);
}
function marksFor(s, sev, kind, wa) {
  var sp = SPH[s], a = wa - sp.rot, d = .8 + rnd(-.1, .12);
  if (kind === 'stab' || kind === 'bullet' || kind === 'poison' || kind === 'burn' || kind === 'saw') return;
  if (kind === 'blast') {
    addMark({ t: 'scorch', s: s, a: a, d: d * .6, z: .35 + sev * .01 }); addMark({ t: 'bruise', s: s, a: a + .7, d: d * .5, z: .3 });
    if (sev > 14) addMark({ t: 'crack', s: s, a: a, pts: mkCrack(a), bone: sev > 22 });
    return;
  }
  addMark({ t: 'bruise', s: s, a: a, d: d, z: .22 + sev * .012 });
  if (kind === 'bat' || kind === 'brick' || kind === 'anvil' || kind === 'slam') {
    if (sev >= 6) addMark({ t: 'dent', s: s, a: a, d: d * .7, z: .28 + sev * .008 });
    if (sev >= 9) addMark({ t: 'crack', s: s, a: a, pts: mkCrack(a), bone: sev >= 11 });
  }
  if (kind === 'shock') addMark({ t: 'scorch', s: s, a: a, d: d * .5, z: .3 });
}
function bloodHit(s, amt, kind, wa) {
  var sp = SPH[s], px = sp.x + Math.cos(wa) * sp.r * .75, py = sp.y + Math.sin(wa) * sp.r * .75;
  var n = Math.min(40, 5 + amt * 1.6) | 0;
  bloodSpray(sp.x - Math.cos(wa) * sp.r * .4, sp.y - Math.sin(wa) * sp.r * .4, Math.ceil(n * .6), wa + Math.PI, .85, 4 + amt * .32);
  bloodSpray(px, py, Math.ceil(n * .4), wa, .8, 2 + amt * .2);
  var l = localOf(s, px, py);
  addMark({ t: 'stain', s: s, a: l.a, d: Math.min(.85, l.d), z: .16 + Math.min(.25, amt * .02), age: 0 });
  if (amt > 10) addMark({ t: 'stain', s: s, a: l.a + rnd(-.9, .9), d: rnd(.3, .8), z: .2 + Math.min(.25, amt * .015), age: 0 });
}
function hurt(amt, s, kind, wa) {
  if (crashed) return;
  hp = Math.max(0, hp - amt); hurtT = 14; earn(kind === 'dot' ? amt * .3 : Math.max(1, amt * .5));
  if (kind !== 'dot') {
    marksFor(s, amt, kind, wa || 0);
    if (kind !== 'poison' && kind !== 'burn') bloodHit(s, amt, kind, wa || 0);
    say();
  }
  if (hp <= 0) crash();
}
function crash() {
  crashed = true; poison = 0; burn = 0; sfx('crash'); shk = 14; bubble = null; $('reboot').style.display = 'block'; hp = 0;
  var hi = P[HIP];
  bloodSpray(SPH[1].x, SPH[1].y, 30, -Math.PI / 2, 1.3, 7);
  pools.push({ x: hi.x, y: FLOOR + 16, r: 6, mr: 130, c: 'b' }); if (pools.length > 10) pools.shift();
  save.spores += 25; dirty = true; persist(); toast('The Assistant has stopped responding. +25 spores');
}
function reboot() {
  hp = 100; crashed = false; poison = 0; pg = 0; burn = 0; char = 0; wet = 0; shock = 0; flatT = 0; vomA = 0; flashT = 0;
  dmg = []; pools = []; bl = []; fx = []; holes = []; bombs = []; decalOps = []; d2.clearRect(0, 0, W, H);
  $('reboot').style.display = 'none'; sfx('boot'); bubble = { t: 'Hello! How can I help you today?', life: 120 }; persist();
}
function push(p, vx, vy) { p.px -= vx; p.py -= vy; }
function burst(x, y, n, col, sp) { for (var i = 0; i < n; i++) fx.push({ k: 'dot', x: x, y: y, vx: rnd(-sp, sp), vy: rnd(-sp, sp * .3), life: rnd(12, 26), col: col, sz: rnd(2, 4) }); }
function pow(x, y, txt) { fx.push({ k: 'pow', x: x, y: y, life: 16, txt: txt, rot: rnd(-.3, .3) }); }
function wpos(m) { var p = SPH[m.s], a = m.a + p.rot; return [p.x + Math.cos(a) * m.d * p.r * .85, p.y + Math.sin(a) * m.d * p.r * .85]; }
function addWound(s, x, y, k) {
  var l = localOf(s, x, y);
  addMark({ t: 'wound', k: k, s: s, a: l.a, d: l.d, rot: rnd(-.8, .8), age: 0, life: 1500 });
}

// ---- explosions ----
function explode(x, y, R, dm) {
  sfx('boom'); shk = 18; flashT = 5; fx.push({ k: 'boom', x: x, y: y, life: 22, R: R });
  burst(x, y, 26, '#ffb030', 11); burst(x, y, 14, '#ffee70', 8);
  for (var i = 0; i < 9; i++) fx.push({ k: 'smoke', x: x + rnd(-R * .4, R * .4), y: y + rnd(-R * .4, R * .2), vx: rnd(-.8, .8), vy: -rnd(.4, 1.6), life: rnd(40, 80), sz: rnd(14, 30) });
  if (y > FLOOR - R * .9) stamp({ s: 'f', c: 's', x: x, y: FLOOR + 12, r: R * .5, l: lobes(R * .2, 6) });
  else stamp({ s: 'w', c: 's', x: x, y: y, r: R * .3, l: lobes(R * .12, 6) });
  var s, p, d, f, an, j;
  for (s = 0; s < SPH.length; s++) {
    p = SPH[s]; d = Math.hypot(p.x - x, p.y - y); an = Math.atan2(p.y - y, p.x - x);
    if (d < R + p.r) { f = 1 - d / (R + p.r); hurt(Math.max(2, dm * f * .6), s, 'blast', an + Math.PI); }
  }
  for (j = 0; j < P.length; j++) {
    d = Math.hypot(P[j].x - x, P[j].y - y) + 1; f = Math.max(0, 1 - d / (R * 1.7)); an = Math.atan2(P[j].y - y, P[j].x - x);
    push(P[j], Math.cos(an) * f * 30, Math.sin(an) * f * 30 - f * 8);
  }
  if (!crashed && hp < 100) char = Math.min(.85, char + .06);
}

// ---- using tools ----
function use(x, y) {
  var s = nearest(x, y, 14), p = s >= 0 ? SPH[s] : null;
  var ang = p ? Math.atan2(p.y - y, p.x - x) : 0, j, l;
  if (tool === 'fists') {
    fx.push({ k: 'fist', x: x, y: y, life: 12 });
    if (p) {
      sfx('thwack'); pow(x, y, 'POW'); hurt(rnd(3, 6), s, 'hit', ang + Math.PI);
      for (j = 0; j < P.length; j++) { var f = j === GP[s] ? 1 : .35; push(P[j], Math.cos(ang) * 9 * f, Math.sin(ang) * 9 * f - 2); }
      burst(x, y, 6, '#fff', 4); shk = 4;
    } else sfx('whoosh');
  } else if (tool === 'bat') {
    fx.push({ k: 'bat', x: x, y: y, life: 14, dir: x < P[HEAD].x ? 1 : -1 });
    if (p) {
      sfx('thwack'); pow(x, y, 'WHAM'); hurt(rnd(8, 13), s, 'bat', ang + Math.PI);
      var d = x < p.x ? 1 : -1;
      for (j = 0; j < P.length; j++) push(P[j], d * 20, -7);
      burst(x, y, 10, '#ffe34d', 6); shk = 8;
    } else sfx('whoosh');
  } else if (tool === 'knife') {
    var slash = Math.random() < .4;
    fx.push({ k: 'knife', x: x, y: y, life: 16, a: ang + Math.PI, slash: slash });
    if (p) {
      sfx('stab'); pow(x, y, slash ? 'SLASH' : 'STAB'); hurt(rnd(5, 8), s, 'stab', ang + Math.PI);
      addWound(s, x, y, slash ? 'slash' : 'stab');
      bloodSpray(x, y, slash ? 14 : 9, ang + Math.PI + rnd(-.5, .5), .8, 5);
      push(P[GP[s]], Math.cos(ang) * 3, Math.sin(ang) * 3);
    } else sfx('whoosh');
  } else if (tool === 'poison') {
    fx.push({ k: 'syr', x: x, y: y, life: 26 });
    if (p) { sfx('squelch'); hurt(2, s, 'poison', ang + Math.PI); poison = 600; burn = 0; vomT = 40; toast('Feeling a bit green.'); }
  } else if (tool === 'fire') {
    fx.push({ k: 'lighter', x: x, y: y, life: 20 });
    if (p) { sfx('fire'); hurt(2, s, 'burn', ang + Math.PI); burn = 420; wet = 0; }
  } else if (tool === 'brick') {
    if (bricks.length < 4) { bricks.push({ x: x, y: -30, vy: 2, rot: rnd(-.5, .5), hit: 0, land: 0 }); sfx('whoosh'); }
  } else if (tool === 'anvil') {
    if (bricks.length < 4) { bricks.push({ x: x, y: -40, vy: 3, rot: 0, hit: 0, land: 0, an: 1 }); sfx('whoosh'); }
  } else if (tool === 'hole') {
    holes = [{ x: x, y: y, life: 260 }]; sfx('hole');
  } else if (tool === 'gun') {
    shoot(x, y);
  } else if (tool === 'grenade') {
    if (bombs.filter(function (b) { return b.k === 'gren'; }).length < 3) { bombs.push({ k: 'gren', x: x, y: y, vx: rnd(-2, 2), vy: -4, t: 150, rot: 0 }); sfx('click'); }
  } else if (tool === 'rocket') {
    if (bombs.filter(function (b) { return b.k === 'rock'; }).length < 3) {
      var sx = x < W / 2 ? WR - 14 : WL + 14, sy = FLOOR - 90, a2 = Math.atan2(y - sy, x - sx);
      bombs.push({ k: 'rock', x: sx, y: sy, vx: Math.cos(a2) * 13, vy: Math.sin(a2) * 13, t: 120, a: a2 }); sfx('whoosh');
    }
  } else if (tool === 'lightning') {
    var tg = nearest(x, y, 30), pts = [], bx = x + rnd(-40, 40), by = CEIL, k;
    for (k = 0; k <= 9; k++) pts.push([bx + (x - bx) * k / 9 + (k && k < 9 ? rnd(-18, 18) : 0), by + (y - by) * k / 9]);
    fx.push({ k: 'bolt', pts: pts, life: 14 }); sfx('zap'); flashT = 8; shk = 10;
    if (tg >= 0) {
      shock = 50; hurt(rnd(10, 16), tg, 'shock', -Math.PI / 2); char = Math.min(.85, char + .1);
      for (j = 0; j < P.length; j++) push(P[j], rnd(-4, 4), rnd(-8, -2));
      burst(x, y, 16, '#aef', 9);
    } else stamp({ s: 'f', c: 's', x: x, y: Math.min(FLOOR + 14, Math.max(y, FLOOR + 6)), r: 18, l: lobes(8, 4) });
  } else if (tool === 'gravity') {
    toggleGrav();
  }
}
function shoot(x, y) {
  if (reload > 0 || ammo <= 0) { sfx('click'); if (ammo <= 0 && reload <= 0) startReload(); return; }
  ammo--; sfx('gun'); shk = Math.max(shk, 3);
  var mxx = x < W / 2 ? WR - 12 : WL + 12, myy = FLOOR - 100, dx = x - mxx, dy = y - myy, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
  var best = -1, bt = 1e9, bex = 0, i;
  for (i = 0; i < SPH.length; i++) {
    var p = SPH[i], rx = p.x - mxx, ry = p.y - myy, t = rx * ux + ry * uy;
    if (t < 0) continue;
    var dist = Math.hypot(rx - t * ux, ry - t * uy);
    if (dist < p.r) { var th = t - Math.sqrt(p.r * p.r - dist * dist); if (th < bt) { bt = th; best = i; bex = t + Math.sqrt(p.r * p.r - dist * dist); } }
  }
  fx.push({ k: 'gunspr', x: mxx, y: myy, a: Math.atan2(dy, dx), life: 10 });
  if (best >= 0) {
    var hx = mxx + ux * bt, hy = myy + uy * bt, ex = mxx + ux * bex, ey = myy + uy * bex;
    fx.push({ k: 'trace', x: mxx, y: myy, x2: hx, y2: hy, life: 5 });
    pow(hx, hy, 'BANG'); hurt(rnd(9, 14), best, 'bullet', Math.atan2(-uy, -ux));
    addWound(best, hx, hy, 'bullet');
    bloodSpray(ex, ey, 12, Math.atan2(uy, ux), .5, 8);
    push(P[GP[best]], ux * 6, uy * 6); burst(hx, hy, 5, '#fff', 4);
  } else {
    fx.push({ k: 'trace', x: mxx, y: myy, x2: x, y2: y, life: 5 });
    stamp({ s: 'w', c: 'h', x: x, y: y, r: 3, l: [] }); burst(x, y, 6, '#ddd', 4);
  }
  if (ammo <= 0) startReload();
}
function startReload() { reload = 90; sfx('reload'); toast('Reloading...'); hud(); }
function toggleGrav() {
  zeroG = !zeroG; GRAV = zeroG ? 0 : GRAV0; sfx('grav');
  if (zeroG) for (var j = 0; j < P.length; j++) push(P[j], rnd(-1.5, 1.5), rnd(-4, -1.5));
  toast('Gravity ' + (zeroG ? 'off.' : 'on.')); paintTools();
}
function pick(id) {
  var t = TOOLS.filter(function (z) { return z.id === id; })[0];
  if (save.owned[id]) { if (id === 'gravity') { toggleGrav(); return; } tool = id; paintTools(); hud(); return; }
  sfx('nope'); toast(t.name + ' is locked: ' + t.cost + ' spores in the Shop.');
}

// ---- physics ----
function physics() {
  var hole = holes[0], i;
  for (i = 0; i < P.length; i++) {
    var p = P[i], vx = (p.x - p.px) * .992, vy = (p.y - p.py) * .992;
    vx = Math.max(-38, Math.min(38, vx)); vy = Math.max(-38, Math.min(38, vy));
    p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + GRAV;
    if (pg > .2 && !crashed) { p.x += Math.sin(tick * .35 + i * 1.7) * .9 * pg; p.y += Math.cos(tick * .3 + i) * .5 * pg; }
    if (burn > 0 && !crashed && tick % 6 === 0) { p.x += rnd(-5, 5); p.y -= rnd(0, 3); }
    if (shock > 0) { p.x += rnd(-4, 4); p.y += rnd(-3, 3); }
    if (hole) {
      var dx = hole.x - p.x, dy = hole.y - p.y, d = Math.hypot(dx, dy) + .01, a = 4000 / (d * d + 1500);
      p.x += dx / d * a * 2; p.y += dy / d * a * 2;
      if (d < 60) { p.px = p.x - (p.x - p.px) * .85; if (i === HEAD && tick % 8 === 0) hurt(1.2, 0, 'dot'); }
    }
  }
  if (grab >= 0) { var q = P[grab]; q.x += (mx - q.x) * .4; q.y += (my - q.y) * .4; }
  for (var it = 0; it < 8; it++) {
    for (var s = 0; s < S.length; s++) {
      var c = S[s], A = P[c.a], B = P[c.b], ddx = B.x - A.x, ddy = B.y - A.y, dd = Math.hypot(ddx, ddy) || .01, df = (dd - c.l) / dd * .5 * c.k;
      A.x += ddx * df; A.y += ddy * df; B.x -= ddx * df; B.y -= ddy * df;
    }
    if (grab >= 0) { var gq = P[grab]; gq.x += (mx - gq.x) * .1; gq.y += (my - gq.y) * .1; }
  }
  var imp = 0, impI = 0, impA = 0;
  for (var k = 0; k < P.length; k++) {
    var r = P[k], v, sp;
    if (r.x < WL + r.r) { v = r.x - r.px; sp = -v; r.x = WL + r.r; r.px = r.x + v * .4; if (sp > imp) { imp = sp; impI = k; impA = Math.PI; } }
    if (r.x > WR - r.r) { v = r.x - r.px; sp = v; r.x = WR - r.r; r.px = r.x + v * .4; if (sp > imp) { imp = sp; impI = k; impA = 0; } }
    if (r.y < CEIL + r.r) { v = r.y - r.py; sp = -v; r.y = CEIL + r.r; r.py = r.y + v * .4; if (sp > imp) { imp = sp; impI = k; impA = -Math.PI / 2; } }
    if (r.y > FLOOR - r.r) { v = r.y - r.py; sp = v; r.y = FLOOR - r.r; r.py = r.y + v * .3; r.px = r.x - (r.x - r.px) * .75; if (sp - 3 > imp) { imp = sp - 3; impI = k; impA = Math.PI / 2; } }
  }
  if (impCD > 0) impCD--;
  if (imp > 9 && impCD <= 0) {
    impCD = 8; var dm = Math.min(22, (imp - 9) * .75 + 2), is = PS[impI];
    hurt(dm, is, 'slam', impA); sfx('slam'); shk = Math.min(12, imp * .4);
    burst(P[impI].x, P[impI].y, 6, '#fff', 4);
    if (dm > 5) pow(P[impI].x - Math.cos(impA) * 20, P[impI].y - Math.sin(impA) * 20, 'BAM');
  }
}

function pee() {
  for (var i = 0; i < 2; i++) fx.push({ k: 'pee', x: mx, y: my, vx: rnd(-.8, .8) + Math.sin(tick * .1), vy: rnd(1, 3), life: 120 });
  if (tick % 5 === 0) sfx('whoosh');
}
function mouthPos() { var h = SPH[0], r = h.r, q = h.rot; return [h.x - Math.sin(q) * r * .42, h.y + Math.cos(q) * r * .42, q + Math.PI / 2]; }
function chainsaw() {
  var s = nearest(mx, my, 8);
  if (tick % 4 === 0) sfx('saw');
  shk = Math.max(shk, 3);
  if (s < 0) return;
  hurt(.6, s, 'dot'); push(P[GP[s]], rnd(-2, 2), rnd(-2, 2));
  bloodSpray(mx, my, 3, rnd(0, 6.28), 3.2, 6);
  if (tick % 10 === 0) { addWound(s, mx, my, 'slash'); say(); }
  if (tick % 14 === 0) { var l = localOf(s, mx, my); addMark({ t: 'stain', s: s, a: l.a, d: l.d, z: .22, age: 0 }); }
}
function update() {
  tick++;
  if (hurtT > 0) hurtT--;
  if (bubCD > 0) bubCD--;
  if (bubble && --bubble.life <= 0) bubble = null;
  if (shk > 0) shk *= .85;
  if (flashT > 0) flashT--;
  if (shock > 0) shock--;
  if (flatT > 0) flatT--;
  if (reload > 0 && --reload === 0) { ammo = 12; toast('Loaded.'); hud(); }
  physics(); updSph();
  if (tool === 'pee' && down && grab < 0) pee();
  if (tool === 'chainsaw' && down && grab < 0 && scr === 'play') chainsaw();
  bricks = bricks.filter(function (b) {
    if (b.land) return --b.land > 0;
    b.vy += b.an ? .9 : .7; b.y += b.vy; b.rot += b.an ? 0 : .04;
    var hw = b.an ? 28 : 18, hh = b.an ? 18 : 12;
    if (!b.hit) for (var i = 0; i < SPH.length; i++) {
      var sp = SPH[i];
      if (Math.abs(sp.x - b.x) < sp.r + hw && Math.abs(sp.y - b.y) < sp.r + hh) {
        b.hit = 1; sfx(b.an ? 'clang' : 'boom'); pow(b.x, b.y, b.an ? 'CLANG' : 'BONK');
        hurt(b.an ? rnd(28, 40) : rnd(14, 20), i, b.an ? 'anvil' : 'brick', -Math.PI / 2);
        for (var j = 0; j < P.length; j++) push(P[j], rnd(-3, 3), b.an ? 18 : 12);
        if (b.an) { flatT = 60; bloodSpray(sp.x, sp.y, 22, -Math.PI / 2, 1.4, 8); }
        burst(b.x, b.y, 14, '#c55', 7); shk = b.an ? 20 : 12; b.vy *= .3; break;
      }
    }
    if (b.y > FLOOR - hh) { b.y = FLOOR - hh; b.land = b.an ? 150 : 90; if (!b.hit) sfx('slam'); burst(b.x, b.y + 8, 6, '#aaa', 3); }
    return true;
  });
  bombs = bombs.filter(function (b) {
    var i;
    if (b.k === 'gren') {
      b.vy += .45; b.x += b.vx; b.y += b.vy; b.rot += b.vx * .05; b.t--;
      if (b.y > FLOOR - 10) { b.y = FLOOR - 10; b.vy *= -.45; b.vx *= .8; if (Math.abs(b.vy) > 1.5) sfx('click'); }
      if (b.x < WL + 8 || b.x > WR - 8) { b.x = Math.max(WL + 8, Math.min(WR - 8, b.x)); b.vx *= -.6; }
      if (b.t % (b.t < 50 ? 6 : 20) === 0) sfx('tick');
      if (b.t <= 0) { explode(b.x, b.y, 150, 38); return false; }
      return true;
    }
    b.x += b.vx; b.y += b.vy; b.t--;
    if (tick % 2 === 0) fx.push({ k: 'smoke', x: b.x, y: b.y, vx: rnd(-.3, .3), vy: rnd(-.3, .3), life: 30, sz: rnd(6, 12) });
    fx.push({ k: 'dot', x: b.x, y: b.y, vx: rnd(-1, 1), vy: rnd(-1, 1), life: 10, col: '#ffb030', sz: 3 });
    for (i = 0; i < SPH.length; i++) if (Math.hypot(SPH[i].x - b.x, SPH[i].y - b.y) < SPH[i].r + 8) { explode(b.x, b.y, 190, 46); return false; }
    if (b.x < WL || b.x > WR || b.y > FLOOR || b.y < CEIL || b.t <= 0) { explode(Math.max(WL, Math.min(WR, b.x)), Math.min(FLOOR - 4, Math.max(CEIL, b.y)), 190, 46); return false; }
    return true;
  });
  holes = holes.filter(function (h) { return --h.life > 0; });
  if (poison > 0 && !crashed) {
    poison--; hurt(.045, 0, 'dot'); earnAcc += .03;
    var mo = mouthPos();
    if (tick % 7 === 0) fx.push({ k: 'bub', x: mo[0] + rnd(-14, 14), y: mo[1] - 6, vx: rnd(-.3, .3), vy: -rnd(.8, 1.6), life: 40, sz: rnd(3, 7) });
    if (pg > .3 && --vomT <= 0) { vomT = rnd(100, 170) | 0; vomA = 34; sfx('squelch'); hurt(1.5, 0, 'dot'); }
  }
  if (vomA > 0) {
    vomA--;
    if (!crashed) { var m2 = mouthPos(); if (vomA % 2 === 0) bloodSpray(m2[0], m2[1], 3, m2[2], .35, rnd(3, 6), 'g'); }
  }
  pg += ((poison > 0 && !crashed ? 1 : 0) - pg) * (poison > 0 ? .03 : .004);
  if (burn > 0 && !crashed) {
    burn--; hurt(.06, 1, 'dot'); earnAcc += .03; char = Math.min(.85, char + .0022);
    for (var f = 0; f < 2; f++) { var fp = P[(Math.random() * P.length) | 0]; fx.push({ k: 'fl', x: fp.x + rnd(-6, 6), y: fp.y + rnd(-6, 6), vx: rnd(-.5, .5), vy: -rnd(1, 2.4), life: 22, sz: rnd(6, 12) }); }
    if (tick % 22 === 0) addMark({ t: 'blister', s: (Math.random() * 6) | 0, a: rnd(0, 6.28), d: rnd(.15, .8), z: rnd(.1, .2), pop: Math.random() < .35 });
    if (tick % 50 === 0) addMark({ t: 'scorch', s: (Math.random() * 6) | 0, a: rnd(0, 6.28), d: rnd(.1, .7), z: rnd(.25, .4) });
    if (tick % 40 === 0) sfx('fire');
  }
  if (earnAcc >= 1) { var e = Math.floor(earnAcc); earnAcc -= e; earn(e); }
  if (wet > 0) wet -= .4;
  dmg.forEach(function (w) {
    if (w.t === 'stain') { if (w.age < 200) w.age++; return; }
    if (w.t !== 'wound' || w.life <= 0) return;
    w.life--; w.age++;
    var rate = w.life > 1100 ? .13 : w.life > 600 ? .07 : .03;
    if (w.k === 'slash') rate *= 1.4;
    if (Math.random() < rate) { var wp = wpos(w); bl.push({ x: wp[0], y: wp[1], vx: rnd(-.4, .4), vy: rnd(0, 1.2), r: rnd(1.6, 3.2), c: 'b', back: false, bt: 0, life: 300 }); }
  });
  updBlood();
  fx = fx.filter(function (f) {
    f.life--;
    if (f.k === 'dot') { f.x += f.vx; f.y += f.vy; f.vy += .3; }
    else if (f.k === 'fl') { f.x += f.vx; f.y += f.vy; f.sz *= .94; }
    else if (f.k === 'bub') { f.x += f.vx + Math.sin(tick * .2 + f.sz) * .3; f.y += f.vy; }
    else if (f.k === 'smoke') { f.x += f.vx; f.y += f.vy; f.sz *= 1.015; }
    else if (f.k === 'pee') {
      f.vy += .22; f.x += f.vx; f.y += f.vy;
      for (var i = 0; i < SPH.length; i++) if (Math.hypot(SPH[i].x - f.x, SPH[i].y - f.y) < SPH[i].r + 4) {
        wet = 90; if (burn > 0) { burn = 0; toast('Fire put out.'); }
        hurt(.35, i, 'dot'); earn(.04); push(P[GP[i]], f.vx * .08, f.vy * .05);
        fx.push({ k: 'dot', x: f.x, y: f.y, vx: rnd(-1.5, 1.5), vy: -rnd(0, 2), life: 10, col: '#ffe34d', sz: 2 }); f.life = 0; break;
      }
      if (f.y > FLOOR) { f.k = 'splat'; f.y = FLOOR; f.life = 200; f.pee = 1; }
      if (f.x < WL || f.x > WR) f.life = 0;
    }
    return f.life > 0;
  });
  if (fx.length > 420) fx.splice(0, fx.length - 420);
  if (tick % 60 === 0 && dirty) persist();
  if (tick % 5 === 0) hud();
  if (!crashed && tick % 420 === 0 && Math.random() < .6) say();
}

// ---- drawing ----
var BASE = [250, 160, 50];
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function rgb(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
function curCol() { return mix(mix(BASE, [90, 220, 60], Math.min(1, pg) * .8), [34, 28, 24], char); }
function lit(c, f) { return f >= 0 ? mix(c, [255, 255, 255], f) : mix(c, [0, 0, 0], -f); }
function colFor(k) {
  if (k < 2) return curCol();
  var c = k < 4 ? mix([238, 236, 244], [60, 50, 40], char * .9) : mix([72, 64, 88], [22, 20, 20], char * .7);
  return mix(c, [90, 220, 60], Math.min(1, pg) * .3);
}
function bg() {
  var gr = g.createLinearGradient(0, 0, 0, FLOOR), x; gr.addColorStop(0, '#767a86'); gr.addColorStop(1, '#8e919a');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,.06)'; for (x = WL; x < WR; x += 80) g.fillRect(x, CEIL, 2, FLOOR - CEIL);
  g.fillStyle = '#b9b6b0'; g.fillRect(WL, FLOOR - 12, WR - WL, 12);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(WL, FLOOR - 12, WR - WL, 2);
  var fl = g.createLinearGradient(0, FLOOR, 0, H); fl.addColorStop(0, '#a89c88'); fl.addColorStop(1, '#7b7060');
  g.fillStyle = fl; g.fillRect(0, FLOOR, W, H - FLOOR);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, FLOOR, W, 2);
  var sl = g.createLinearGradient(0, 0, WL, 0); sl.addColorStop(0, '#222'); sl.addColorStop(1, '#4e4f5a'); g.fillStyle = sl; g.fillRect(0, 0, WL, FLOOR);
  sl = g.createLinearGradient(WR, 0, W, 0); sl.addColorStop(0, '#4e4f5a'); sl.addColorStop(1, '#222'); g.fillStyle = sl; g.fillRect(WR, 0, W - WR, FLOOR);
  g.fillStyle = '#2d2c36'; g.fillRect(0, 0, W, CEIL);
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, CEIL - 2, W, 2);
}
function softShadow(x, r, y) {
  var h = Math.max(0, FLOOR - y), a = Math.max(0, .34 * (1 - h / 300)); if (a <= .01) return;
  g.save(); g.translate(x, FLOOR + 6); g.scale(1, .22);
  var rg = g.createRadialGradient(0, 0, 0, 0, 0, r * (1.25 + h / 400)); rg.addColorStop(0, 'rgba(0,0,0,' + a + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r * (1.25 + h / 400), 0, 7); g.fill(); g.restore();
}
function drawPools() {
  pools.forEach(function (p) {
    p.r += (p.mr - p.r) * .02;
    var col = p.c === 'g' ? [118, 205, 58] : save.gore ? [168, 18, 24] : [100, 116, 96];
    g.save(); g.translate(p.x, p.y); g.scale(1, .27);
    var rg = g.createRadialGradient(-p.r * .2, -p.r * .2, p.r * .05, 0, 0, p.r);
    rg.addColorStop(0, rgb(lit(col, .3), .92)); rg.addColorStop(.7, rgb(col, .94)); rg.addColorStop(1, rgb(lit(col, -.4), .94));
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill();
    g.beginPath(); g.arc(p.r * .45, p.r * .1, p.r * .55, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(-p.r * .25, -p.r * .25, p.r * .22, 0, 7); g.fill();
    g.restore();
  });
}
function ball(x, y, r, c) {
  var rg = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  rg.addColorStop(0, rgb(lit(c, .55))); rg.addColorStop(.5, rgb(c)); rg.addColorStop(1, rgb(lit(c, -.5)));
  g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke();
}
function beads(a, b, r, c) {
  var n = Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 20), t = SPH[1], i;
  for (i = 1; i < n; i++) {
    var x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
    if (Math.hypot(x - t.x, y - t.y) < t.r - 2) continue;
    ball(x, y, r, c);
  }
}
function drawMarks(k, r, pass) {
  var i, m, x, y, q, z;
  var dl = Math.PI / 2 - SPH[k].rot;
  for (i = 0; i < dmg.length; i++) {
    m = dmg[i]; if (m.s !== k) continue;
    x = Math.cos(m.a) * m.d * r * .85; y = Math.sin(m.a) * m.d * r * .85; z = (m.z || 0) * r;
    if (pass === 1) {
      if (m.t === 'stain') {
        q = g.createRadialGradient(x, y, 0, x, y, z); q.addColorStop(0, bcol(.7)); q.addColorStop(.7, bcol(.45)); q.addColorStop(1, bcol(0));
        g.fillStyle = q; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill();
        var rl = Math.min(r * .9, m.age * .35);
        if (rl > 2) { g.strokeStyle = bcol(.6); g.lineWidth = Math.max(2, z * .3); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(dl) * rl, y + Math.sin(dl) * rl); g.stroke(); }
      } else if (m.t === 'bruise') {
        q = g.createRadialGradient(x, y, 0, x, y, z); q.addColorStop(0, 'rgba(95,35,140,.65)'); q.addColorStop(.65, 'rgba(180,190,60,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill();
      } else if (m.t === 'dent') {
        q = g.createRadialGradient(x, y, 0, x, y, z); q.addColorStop(0, 'rgba(0,0,0,.45)'); q.addColorStop(.8, 'rgba(0,0,0,.15)'); q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, z * .85, m.a + .4 + Math.PI / 2, m.a + 2.2 + Math.PI / 2); g.stroke();
      } else if (m.t === 'scorch') {
        q = g.createRadialGradient(x, y, 0, x, y, z); q.addColorStop(0, 'rgba(12,8,6,.8)'); q.addColorStop(.7, 'rgba(30,18,10,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q; g.beginPath(); g.arc(x, y, z, 0, 7); g.fill();
      } else if (m.t === 'blister') {
        g.fillStyle = m.pop ? 'rgba(210,90,80,.85)' : 'rgba(255,214,170,.85)'; g.strokeStyle = 'rgba(120,50,30,.7)'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(x, y, z, 0, 7); g.fill(); g.stroke();
        if (m.pop) { g.fillStyle = 'rgba(90,10,10,.8)'; g.beginPath(); g.arc(x, y, z * .4, 0, 7); g.fill(); }
        else { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x - z * .3, y - z * .3, z * .25, 0, 7); g.fill(); }
      }
    } else {
      if (m.t === 'crack') {
        g.lineJoin = 'round'; g.beginPath(); m.pts.forEach(function (p, j) { if (j) g.lineTo(p[0] * r, p[1] * r); else g.moveTo(p[0] * r, p[1] * r); });
        if (m.bone) { g.strokeStyle = bcol(.9); g.lineWidth = r * .1; g.stroke(); g.strokeStyle = '#f2ecd8'; g.lineWidth = r * .06; g.stroke(); g.strokeStyle = 'rgba(40,10,5,.8)'; g.lineWidth = r * .02; g.stroke(); }
        else { g.strokeStyle = 'rgba(30,15,5,.7)'; g.lineWidth = r * .06; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * .028; g.stroke(); }
      } else if (m.t === 'wound') {
        var rl2 = Math.min(r * 1.1, m.age * .3);
        if (rl2 > 2) { g.strokeStyle = bcol(.9); g.lineWidth = Math.max(2.5, r * .05); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(dl) * rl2, y + Math.sin(dl) * rl2); g.stroke(); }
        g.save(); g.translate(x, y); g.rotate(m.rot); g.lineCap = 'round';
        var L = m.k === 'slash' ? r * .55 : m.k === 'bullet' ? 0 : r * .16;
        if (m.k === 'bullet') { g.fillStyle = 'rgba(20,0,0,.95)'; g.strokeStyle = bcol(.9); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, Math.max(2.5, r * .045), 0, 7); g.fill(); g.stroke(); }
        else {
          g.strokeStyle = 'rgba(255,230,220,.75)'; g.lineWidth = Math.max(5, r * .09); g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke();
          g.strokeStyle = bcol(1); g.lineWidth = Math.max(3.5, r * .06); g.stroke();
          g.strokeStyle = 'rgba(30,0,0,.9)'; g.lineWidth = Math.max(1.5, r * .025); g.stroke();
        }
        g.restore();
      }
    }
  }
}
function drawSph(k) {
  var s = SPH[k], r = s.r, c = colFor(k), hl = holes[0], i, cc = 0;
  g.save(); g.translate(s.x, s.y);
  if (flatT > 0) { var fl = Math.min(1, flatT / 40); g.translate(0, r * .5 * fl); g.scale(1 + .45 * fl, 1 - .5 * fl); }
  if (hl) {
    var dx = hl.x - s.x, dy = hl.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (d < 340) { var stt = Math.pow(1 - d / 340, 1.2) * 1.6, an = Math.atan2(dy, dx); g.rotate(an); g.translate(stt * r * .3, 0); g.scale(1 + stt, 1 / (1 + stt * .5)); g.rotate(-an); }
  }
  var rg = g.createRadialGradient(-r * .35, -r * .4, r * .08, 0, 0, r);
  rg.addColorStop(0, rgb(lit(c, .6))); rg.addColorStop(.45, rgb(c)); rg.addColorStop(1, rgb(lit(c, -.55)));
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.rotate(s.rot);
  if (k === 1) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(-r, -r * .25, r * 2, r * .08); }
  drawMarks(k, r, 1);
  if (k === 0) { if (crashed) bsod(r); else face(r); }
  drawMarks(k, r, 2);
  g.restore();
  for (i = 0; i < dmg.length; i++) if (dmg[i].s === k && dmg[i].t === 'crack') cc++;
  var sa = Math.max(.35, 1 - cc * .1);
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
  g.save(); g.translate(-r * .36, -r * .46); g.rotate(-.6); g.scale(1, .55);
  var sp = g.createRadialGradient(0, 0, 0, 0, 0, r * .5); sp.addColorStop(0, 'rgba(255,255,255,' + .9 * sa + ')'); sp.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sp; g.beginPath(); g.arc(0, 0, r * .5, 0, 7); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,255,255,' + .85 * sa + ')'; g.beginPath(); g.arc(-r * .5, -r * .55, r * .06, 0, 7); g.fill();
  var rim = g.createRadialGradient(r * .45, r * .55, 0, r * .45, r * .55, r * .5); rim.addColorStop(0, 'rgba(255,255,255,.22)'); rim.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rim; g.fillRect(-r, -r, r * 2, r * 2);
  if (wet > 0) { g.fillStyle = 'rgba(255,227,77,' + Math.min(.3, wet / 250) + ')'; g.fillRect(-r, -r, r * 2, r * 2); }
  if (shock > 0 && tick % 4 < 2) { g.fillStyle = 'rgba(210,240,255,.55)'; g.fillRect(-r, -r, r * 2, r * 2); }
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  if (k === 0) headset(r, s.rot);
  g.restore();
}
function headset(R, rot) {
  g.save(); g.rotate(rot); g.lineCap = 'round';
  g.strokeStyle = '#1c1c24'; g.lineWidth = R * .11; g.beginPath(); g.arc(0, 0, R * 1.02, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = R * .03; g.beginPath(); g.arc(0, 0, R * 1.0, Math.PI * 1.15, Math.PI * 1.55); g.stroke();
  [-1, 1].forEach(function (sd) {
    var x = sd * R * 1.0, y = -R * .08, rg = g.createRadialGradient(x - sd * R * .04, y - R * .08, 1, x, y, R * .26);
    rg.addColorStop(0, '#6a6a7a'); rg.addColorStop(1, '#1c1c24'); g.fillStyle = rg; g.strokeStyle = '#000'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(x, y, R * .14, R * .24, 0, 0, 7); g.fill(); g.stroke();
  });
  g.strokeStyle = '#1c1c24'; g.lineWidth = R * .045; g.beginPath(); g.moveTo(-R * 1.0, R * .14); g.quadraticCurveTo(-R * .9, R * .72, -R * .38, R * .66); g.stroke();
  g.fillStyle = '#d33'; g.beginPath(); g.arc(-R * .36, R * .66, R * .07, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke();
  g.restore();
}
function face(R) {
  var lx = Math.max(-1, Math.min(1, (mx - P[HEAD].x) / 120)) * R * .06, ly = Math.max(-1, Math.min(1, (my - P[HEAD].y) / 120)) * R * .06;
  g.lineCap = 'round';
  if (hurtT > 0 || shock > 0) {
    g.strokeStyle = '#222'; g.lineWidth = R * .1; g.beginPath();
    g.moveTo(-R * .5, -R * .22); g.lineTo(-R * .2, -R * .08); g.lineTo(-R * .5, R * .06); g.moveTo(R * .5, -R * .22); g.lineTo(R * .2, -R * .08); g.lineTo(R * .5, R * .06); g.stroke();
  } else if (hp < 30) {
    g.strokeStyle = '#222'; g.lineWidth = R * .09; g.beginPath();
    [-1, 1].forEach(function (s) { var x = s * R * .34; var q = R * .2; g.moveTo(x - q, -q * 2); g.lineTo(x + q, 0); g.moveTo(x + q, -q * 2); g.lineTo(x - q, 0); }); g.stroke();
  } else {
    [-1, 1].forEach(function (s) {
      var x = s * R * .34, y = -R * .18; g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, R * .17, R * .23, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = pg > .4 ? '#2a6' : '#222'; g.beginPath(); g.arc(x + lx, y + ly + 2, pg > .4 ? R * .05 : R * .09, 0, 7); g.fill();
      if (hp < 60) { g.strokeStyle = '#222'; g.lineWidth = R * .07; g.beginPath(); g.moveTo(x - s * R * .2, y - R * .36 - s * 2); g.lineTo(x + s * R * .15, y - R * .3 + s * 3); g.stroke(); }
    });
  }
  g.strokeStyle = '#222'; g.lineWidth = R * .09; g.fillStyle = '#3a0d0d'; g.beginPath();
  if (vomA > 0) { g.fillStyle = '#3a0d0d'; g.ellipse(0, R * .42, R * .2, R * .16 + Math.sin(tick * .6) * R * .05, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#7c4'; g.beginPath(); g.ellipse(0, R * .46, R * .13, R * .08, 0, 0, 7); g.fill(); }
  else if (hurtT > 0) { g.ellipse(0, R * .38, R * .13, R * .17, 0, 0, 7); g.fill(); }
  else if (hp > 60) { g.arc(0, R * .22, R * .26, .25, Math.PI - .25); g.stroke(); }
  else if (hp > 30) { g.moveTo(-R * .2, R * .4); g.lineTo(R * .2, R * .4 + Math.sin(tick * .2) * 1.5); g.stroke(); }
  else { g.moveTo(-R * .25, R * .42); for (var i = 1; i <= 4; i++) g.lineTo(-R * .25 + i * R * .125, R * .42 + (i % 2 ? -1 : 1) * R * .12); g.stroke(); }
}
function bsod(R) {
  var w = R * 1.55, h = R * 1.2; g.fillStyle = '#0010b0'; g.fillRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = '#7aa0ff'; g.lineWidth = 1.5; g.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold ' + (R * .55 | 0) + 'px monospace'; g.fillText(':(', 0, -h * .05);
  g.font = 'bold ' + (R * .17 | 0) + 'px monospace'; g.fillText('ERROR 0x0A55157', 0, h * .22); g.fillText('Please hold.', 0, h * .4);
  if (tick % 40 < 20) g.fillRect(R * .45, h * .33, 6, 3);
  g.textAlign = 'left';
}
function drawBody() {
  var i, c;
  SPH.forEach(function (s) { softShadow(s.x, s.r, s.y + s.r); });
  beads(P[HIP], P[KL], 7, colFor(4)); beads(P[KL], P[FL], 7, colFor(4)); beads(P[HIP], P[KR], 7, colFor(5)); beads(P[KR], P[FR], 7, colFor(5));
  drawSph(4); drawSph(5);
  drawSph(1);
  beads(P[CH], P[EL], 6, colFor(2)); beads(P[EL], P[HL], 6, colFor(2)); beads(P[CH], P[ER], 6, colFor(3)); beads(P[ER], P[HR], 6, colFor(3));
  drawSph(2); drawSph(3);
  drawSph(0);
  if (shock > 0 && tick % 4 < 2) {
    var seg = [[HEAD, CH], [CH, HIP], [CH, EL], [EL, HL], [CH, ER], [ER, HR], [HIP, KL], [KL, FL], [HIP, KR], [KR, FR]];
    g.lineCap = 'round';
    [['#000', 7], ['#fff', 3.5]].forEach(function (st2) { g.strokeStyle = st2[0]; g.lineWidth = st2[1]; g.beginPath(); seg.forEach(function (q) { g.moveTo(P[q[0]].x, P[q[0]].y); g.lineTo(P[q[1]].x, P[q[1]].y); }); g.stroke(); });
    var h = SPH[0]; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, h.r * .55, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#000'; g.beginPath(); g.arc(h.x - h.r * .2, h.y - h.r * .08, h.r * .11, 0, 7); g.arc(h.x + h.r * .2, h.y - h.r * .08, h.r * .11, 0, 7); g.fill();
    g.fillRect(h.x - h.r * .22, h.y + h.r * .24, h.r * .44, h.r * .1);
  }
}
function drawBubble() {
  if (!bubble) return;
  var h = P[HEAD]; g.font = 'bold 14px Verdana'; var w = Math.min(230, g.measureText(bubble.t).width + 20), words = bubble.t.split(' '), lines = [], cur = '';
  words.forEach(function (wd) { var t = cur ? cur + ' ' + wd : wd; if (g.measureText(t).width > w - 16 && cur) { lines.push(cur); cur = wd; } else cur = t; }); lines.push(cur);
  var bh = lines.length * 17 + 12, bx = Math.max(6, Math.min(W - w - 6, h.x - w / 2)), by = Math.max(6, h.y - h.r - bh - 16);
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 8, by); g.arcTo(bx + w, by, bx + w, by + bh, 8); g.arcTo(bx + w, by + bh, bx, by + bh, 8); g.arcTo(bx, by + bh, bx, by, 8); g.arcTo(bx, by, bx + w, by, 8); g.closePath(); g.fill(); g.stroke();
  var tx = Math.max(bx + 14, Math.min(bx + w - 14, h.x)); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(tx - 7, by + bh - 1); g.lineTo(tx * .7 + h.x * .3, by + bh + 14); g.lineTo(tx + 7, by + bh - 1); g.fill();
  g.fillStyle = '#111'; g.textAlign = 'left'; lines.forEach(function (l, i) { g.fillText(l, bx + 8, by + 18 + i * 17); });
}
function star(x, y, r1, r2, n) { g.beginPath(); for (var i = 0; i < n * 2; i++) { var r = i % 2 ? r1 : r2, a = i * Math.PI / n; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
function drawBombs() {
  bombs.forEach(function (b) {
    g.save(); g.translate(b.x, b.y);
    if (b.k === 'gren') {
      g.rotate(b.rot); var blink = b.t < 50 && b.t % 8 < 4;
      g.fillStyle = blink ? '#d44' : '#4a6a3a'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 9, 11, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#222'; g.fillRect(-4, -15, 8, 5); g.strokeStyle = '#999'; g.beginPath(); g.arc(6, -13, 4, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(-8, -3); g.lineTo(8, -3); g.moveTo(-8, 3); g.lineTo(8, 3); g.stroke();
    } else {
      g.rotate(b.a); g.fillStyle = '#c33'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 0); g.lineTo(6, -6); g.lineTo(-14, -6); g.lineTo(-14, 6); g.lineTo(6, 6); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ddd'; g.beginPath(); g.moveTo(-14, -6); g.lineTo(-20, -11); g.lineTo(-8, -6); g.moveTo(-14, 6); g.lineTo(-20, 11); g.lineTo(-8, 6); g.fill(); g.stroke();
    }
    g.restore();
  });
}
function drawFx() {
  holes.forEach(function (h) {
    var s = Math.min(1, h.life / 20), r = 44 * s; g.save(); g.translate(h.x, h.y);
    var rg = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); rg.addColorStop(0, '#000'); rg.addColorStop(.5, '#000'); rg.addColorStop(.7, 'rgba(120,60,200,.7)'); rg.addColorStop(1, 'rgba(120,60,200,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r * 1.6, 0, 7); g.fill();
    g.rotate(tick * .15); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; for (var i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * (.7 + i * .18), i, i + 1.6); g.stroke(); } g.restore();
  });
  bricks.forEach(function (b) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.rot);
    if (b.an) { g.fillStyle = '#2a2a32'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(-28, -18); g.lineTo(28, -18); g.lineTo(34, -10); g.lineTo(14, -4); g.lineTo(14, 8); g.lineTo(26, 18); g.lineTo(-26, 18); g.lineTo(-14, 8); g.lineTo(-14, -4); g.lineTo(-34, -10); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-26, -16, 50, 4); g.fillStyle = '#d8d8e8'; g.font = 'bold 11px Impact'; g.textAlign = 'center'; g.fillText('1 TON', 0, 12); g.textAlign = 'left'; }
    else { g.fillStyle = '#b5472b'; g.fillRect(-18, -11, 36, 22); g.strokeStyle = '#4a1f14'; g.lineWidth = 2; g.strokeRect(-18, -11, 36, 22); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-16, -9, 32, 4); }
    g.restore();
  });
  drawBombs();
  bl.forEach(function (b) { g.fillStyle = b.c === 'g' ? 'rgba(118,205,58,.95)' : bcol(.95); g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); });
  fx.forEach(function (f) {
    var k = f.k;
    if (k === 'dot') { g.fillStyle = f.col; g.globalAlpha = Math.min(1, f.life / 10); g.fillRect(f.x, f.y, f.sz, f.sz); g.globalAlpha = 1; }
    else if (k === 'pee') { g.fillStyle = '#ffe34d'; g.beginPath(); g.arc(f.x, f.y, 3, 0, 7); g.fill(); }
    else if (k === 'splat') { g.fillStyle = 'rgba(255,227,77,' + Math.min(.7, f.life / 100) + ')'; g.beginPath(); g.ellipse(f.x, f.y, 6, 2, 0, 0, 7); g.fill(); }
    else if (k === 'fl') { var q = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, Math.max(1, f.sz)); q.addColorStop(0, 'rgba(255,255,160,.95)'); q.addColorStop(.5, 'rgba(255,140,20,.8)'); q.addColorStop(1, 'rgba(200,30,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(f.x, f.y, Math.max(1, f.sz), 0, 7); g.fill(); }
    else if (k === 'bub') { g.strokeStyle = 'rgba(160,255,120,.9)'; g.fillStyle = 'rgba(120,255,80,.3)'; g.lineWidth = 1.5; g.beginPath(); g.arc(f.x, f.y, f.sz, 0, 7); g.fill(); g.stroke(); }
    else if (k === 'smoke') { g.fillStyle = 'rgba(60,60,64,' + Math.min(.5, f.life / 90) + ')'; g.beginPath(); g.arc(f.x, f.y, f.sz, 0, 7); g.fill(); }
    else if (k === 'boom') { var t = 1 - f.life / 22, R = f.R * (.3 + t * .8), q2 = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); q2.addColorStop(0, 'rgba(255,255,220,' + (1 - t) + ')'); q2.addColorStop(.4, 'rgba(255,170,30,' + (.9 - t * .8) + ')'); q2.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = q2; g.beginPath(); g.arc(f.x, f.y, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,' + (.7 - t * .7) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, R * 1.05, 0, 7); g.stroke(); }
    else if (k === 'trace') { g.strokeStyle = 'rgba(255,240,160,' + f.life / 5 + ')'; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke(); }
    else if (k === 'gunspr') {
      g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.fillStyle = '#333'; g.strokeStyle = '#000'; g.lineWidth = 2; g.fillRect(-26, -7, 42, 12); g.strokeRect(-26, -7, 42, 12); g.fillRect(-24, 4, 12, 20); g.strokeRect(-24, 4, 12, 20);
      if (f.life > 6) { var fl2 = g.createRadialGradient(22, 0, 0, 22, 0, 18); fl2.addColorStop(0, '#fff'); fl2.addColorStop(.4, '#fd4'); fl2.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = fl2; g.beginPath(); g.arc(22, 0, 18, 0, 7); g.fill(); }
      g.restore();
    }
    else if (k === 'bolt') {
      [['rgba(120,170,255,.6)', 9], ['#fff', 3]].forEach(function (w) { g.strokeStyle = w[0]; g.lineWidth = w[1]; g.lineJoin = 'round'; g.beginPath(); f.pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); });
    }
    else if (k === 'pow') { g.save(); g.translate(f.x, f.y); g.rotate(f.rot); var s = 1 + (16 - f.life) * .04; g.scale(s, s); g.fillStyle = '#ffe34d'; g.strokeStyle = '#d22'; g.lineWidth = 3; star(0, 0, 18, 34, 9); g.fill(); g.stroke(); g.fillStyle = '#d22'; g.font = 'bold 14px Impact, sans-serif'; g.textAlign = 'center'; g.fillText(f.txt, 0, 5); g.textAlign = 'left'; g.restore(); }
    else if (k === 'fist') { g.save(); g.translate(f.x, f.y); var z = 1 + (12 - f.life) * .04; g.scale(z, z); g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.stroke(); for (var i = -1; i <= 1; i++) { g.beginPath(); g.arc(-10, i * 8, 5, 0, 7); g.stroke(); } g.restore(); }
    else if (k === 'bat') { g.save(); g.translate(f.x, f.y); g.rotate(f.dir * (-1.4 + (14 - f.life) * .2)); g.fillStyle = '#c8873a'; g.strokeStyle = '#4a2a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -6); g.lineTo(100, -13); g.lineTo(100, 13); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    else if (k === 'knife') {
      g.save(); g.translate(f.x, f.y); g.rotate(f.a + (f.slash ? (f.life - 8) * .12 : 0)); g.translate(f.life > 8 ? (16 - f.life) * -3 : f.life * -2, 0); g.fillStyle = '#ddd'; g.strokeStyle = '#333'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -6); g.lineTo(-34, 5); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#5a3a1a'; g.fillRect(-58, -6, 24, 11); g.restore();
      if (f.slash) { g.strokeStyle = 'rgba(255,255,255,' + f.life / 16 + ')'; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 36, f.a + Math.PI - 1, f.a + Math.PI + 1); g.stroke(); }
    }
    else if (k === 'syr') { g.save(); g.translate(f.x, f.y); g.rotate(-.6); g.fillStyle = '#e8f6ff'; g.strokeStyle = '#333'; g.lineWidth = 1.5; g.fillRect(-4, -50, 8, 40); g.strokeRect(-4, -50, 8, 40); g.fillStyle = '#6f4'; g.fillRect(-3, -30, 6, 20); g.beginPath(); g.moveTo(-1, -10); g.lineTo(0, 0); g.lineTo(1, -10); g.stroke(); g.fillStyle = '#333'; g.fillRect(-9, -52, 18, 3); g.restore(); }
    else if (k === 'lighter') { g.save(); g.translate(f.x, f.y); g.fillStyle = '#999'; g.fillRect(-8, 6, 16, 26); var q3 = g.createRadialGradient(0, -4, 0, 0, -4, 14); q3.addColorStop(0, '#fff8b0'); q3.addColorStop(.5, '#ff9020'); q3.addColorStop(1, 'rgba(220,40,0,0)'); g.fillStyle = q3; g.beginPath(); g.arc(0, -4, 14, 0, 7); g.fill(); g.restore(); }
  });
  if (tool === 'chainsaw' && down && scr === 'play') {
    g.save(); g.translate(mx, my); g.rotate(-.3 + Math.sin(tick * 1.3) * .03);
    g.fillStyle = '#d6451e'; g.strokeStyle = '#000'; g.lineWidth = 2; g.fillRect(-4, -12, 54, 24); g.strokeRect(-4, -12, 54, 24);
    g.fillStyle = '#bbb'; g.fillRect(-64, -6, 62, 12); g.strokeRect(-64, -6, 62, 12);
    g.fillStyle = '#222'; for (var t2 = 0; t2 < 8; t2++) { var tx2 = -62 + ((t2 * 8 + tick * 3) % 60); g.fillRect(tx2, -9, 3, 3); g.fillRect(tx2, 6, 3, 3); }
    g.restore();
  }
}
function render() {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  if (shk > .5) g.translate(rnd(-shk, shk) * .5, rnd(-shk, shk) * .5);
  updSph();
  bg(); g.drawImage(dc, 0, 0); drawPools(); drawBody(); drawBubble(); drawFx();
  if (flashT > 0) { g.fillStyle = 'rgba(255,255,255,' + Math.min(.6, flashT * .06) + ')'; g.fillRect(0, 0, W, H); }
  if (zeroG) { g.fillStyle = 'rgba(200,220,255,.9)'; g.font = 'bold 11px Verdana'; g.fillText('ZERO G', WL + 6, CEIL + 16); }
  g.restore();
}

// ---- UI ----
function hud() {
  $('hpfill').style.width = hp + '%'; $('hpfill').style.background = hp > 50 ? '#6c6' : hp > 25 ? '#ec4' : '#d44';
  $('spores').textContent = Math.floor(save.spores);
  $('ammobox').style.display = tool === 'gun' ? '' : 'none';
  $('ammo').textContent = reload > 0 ? 'reloading' : ammo + '/12';
}
function paintTools() {
  var box = $('tools'); box.innerHTML = '';
  TOOLS.forEach(function (t) {
    var b = document.createElement('button'); b.type = 'button';
    b.className = (tool === t.id || (t.id === 'gravity' && zeroG) ? 'on ' : '') + (save.owned[t.id] ? '' : 'lock');
    b.innerHTML = t.name + (save.owned[t.id] ? (t.id === 'gravity' ? '<small>' + (zeroG ? 'off' : 'on') + '</small>' : '') : '<small>' + t.cost + ' sp</small>');
    b.title = t.desc; b.setAttribute('data-tool', t.id);
    b.onclick = function () { ac(); sfx('beep'); pick(t.id); };
    box.appendChild(b);
  });
}
function paintShop() {
  $('shopsp').textContent = Math.floor(save.spores); var l = $('shoplist'); l.innerHTML = '';
  TOOLS.forEach(function (t) {
    var row = document.createElement('div'); row.className = 'item';
    row.innerHTML = '<b>' + t.name + '</b><span>' + t.desc + '</span>';
    var b = document.createElement('button'); b.type = 'button';
    if (save.owned[t.id]) { b.textContent = 'Owned'; b.disabled = true; }
    else {
      b.textContent = 'Buy ' + t.cost; b.setAttribute('data-buy', t.id); b.disabled = save.spores < t.cost;
      b.onclick = function () { if (save.spores >= t.cost) { save.spores -= t.cost; save.owned[t.id] = 1; persist(); sfx('buy'); paintShop(); paintTools(); hud(); } else sfx('nope'); };
    }
    row.appendChild(b); l.appendChild(row);
  });
}
function goreLabel() { $('o-gore').textContent = save.gore ? 'Full' : 'Less'; }
function show(name) {
  scr = name;
  var all = document.querySelectorAll('.scr'); for (var i = 0; i < all.length; i++) all[i].classList.remove('show');
  var e = $('scr-' + name); if (e) e.classList.add('show');
  paused = name !== 'play';
  if (name === 'shop') paintShop();
  if (name === 'options') { $('o-sound').textContent = save.sound ? 'On' : 'Off'; $('o-vol').value = save.vol; goreLabel(); }
}
function sub(name) { if (scr === 'menu' || scr === 'pause') backTo = scr; show(name); }
function pauseGame() { if (scr === 'play') { persist(); show('pause'); } }

document.addEventListener('click', function (ev) {
  var t = ev.target; ac();
  if (scr === 'splash') { sfx('beep'); show('title'); return; }
  if (!t.closest) return;
  var b = t.closest('[data-go]');
  if (b) { sfx('beep'); var n = b.getAttribute('data-go'); if (n === 'menu') show('menu'); else sub(n); return; }
  if (t.closest('[data-back]')) { sfx('back'); show(backTo); return; }
  if (t.closest('a.mb')) sfx('beep');
});
$('m-play').onclick = function () { sfx('beep'); show('play'); hud(); say(true); };
$('p-resume').onclick = function () { sfx('beep'); show('play'); };
$('p-quit').onclick = function () { sfx('back'); persist(); backTo = 'menu'; show('menu'); };
$('btnpause').onclick = pauseGame;
$('reboot').onclick = function () { reboot(); };
$('o-sound').onclick = function () { save.sound = save.sound ? 0 : 1; $('o-sound').textContent = save.sound ? 'On' : 'Off'; setVol(); persist(); sfx('beep'); };
$('o-gore').onclick = function () { save.gore = save.gore ? 0 : 1; goreLabel(); redecal(); persist(); sfx('beep'); };
$('o-vol').oninput = function () { save.vol = +this.value; setVol(); persist(); sfx('beep'); };
$('o-reset').onclick = function () { if (confirm('Erase spores and shop items?')) { save.spores = 0; save.owned = { grab: 1, fists: 1, knife: 1 }; tool = 'grab'; zeroG = false; GRAV = GRAV0; persist(); paintTools(); hud(); paintShop(); } };
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (scr === 'play') pauseGame(); else if (scr === 'pause') show('play');
    else if (scr === 'shop' || scr === 'options' || scr === 'credits' || scr === 'other') show(backTo);
  } else if (scr === 'play' && /^[0-9]$/.test(e.key)) { var ix = e.key === '0' ? 9 : +e.key - 1; if (TOOLS[ix]) pick(TOOLS[ix].id); }
  else if (scr === 'play' && (e.key === 'r' || e.key === 'R')) { if (tool === 'gun' && reload <= 0 && ammo < 12) startReload(); }
  else if (scr === 'splash') show('title');
  else if (scr === 'title' && (e.key === 'Enter' || e.key === ' ')) show('menu');
});
document.addEventListener('visibilitychange', function () { if (document.hidden) pauseGame(); });

// ---- pointer ----
function pos(e) { var r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * W; my = (e.clientY - r.top) / r.height * H; }
cv.addEventListener('pointerdown', function (e) {
  if (scr !== 'play') return; e.preventDefault(); ac(); pos(e); down = true;
  try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  if (tool === 'grab') { var gs = nearest(mx, my, 18); grab = gs >= 0 ? GP[gs] : -1; if (grab >= 0) { sfx('beep'); say(); } }
  else if (tool !== 'pee' && tool !== 'chainsaw') use(mx, my);
});
cv.addEventListener('pointermove', function (e) { pos(e); });
function up() { down = false; grab = -1; }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---- loop ----
var last = 0, acc = 0, splashT = 0;
function frame(t) {
  requestAnimationFrame(frame);
  acc += Math.min(100, t - last); last = t;
  if (scr === 'splash') { if (!splashT) splashT = t; if (t - splashT > 2400) show('title'); }
  while (acc >= 1000 / 60) { acc -= 1000 / 60; if (!paused) update(); }
  render();
}
function cnt(t) { var n = 0; dmg.forEach(function (m) { if (m.t === t) n++; }); return n; }
window.__bua = { state: function () { return { hp: hp, crashed: crashed, pg: pg, char: char, burn: burn, wet: wet, bruises: cnt('bruise'), cracks: cnt('crack'), dents: cnt('dent'), wounds: cnt('wound'), blisters: cnt('blister'), stains: cnt('stain'), bones: dmg.filter(function (m) { return m.bone; }).length, decals: decalOps.length, pools: pools.length, blood: bl.length, vom: vomA, ammo: ammo, reload: reload, zeroG: zeroG, shock: shock, bombs: bombs.length, gore: save.gore, spores: save.spores, scr: scr, head: [P[HEAD].x, P[HEAD].y], tool: tool, sph: SPH.map(function (s) { return [s.x, s.y, s.r]; }) }; } };
paintTools(); hud(); show('splash');
requestAnimationFrame(frame);
})();
