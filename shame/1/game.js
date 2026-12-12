(function () {
'use strict';
var W = 800, H = 450, WL = 24, WR = 776, CEIL = 24, FLOOR = 404, GRAV = .5;
var cv = document.getElementById('cv'), g = cv.getContext('2d');
var KEY = 'myc.beatup1';
var $ = function (id) { return document.getElementById(id); };

// ---- save ----
var save = { spores: 0, owned: { grab: 1, fists: 1, knife: 1 }, vol: 7, sound: 1 };
try {
  var sv = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (sv && typeof sv === 'object') {
    save.spores = +sv.spores > 0 ? +sv.spores : 0;
    if (sv.owned && typeof sv.owned === 'object') for (var ok in sv.owned) if (sv.owned[ok]) save.owned[ok] = 1;
    if (typeof sv.vol === 'number') save.vol = Math.max(0, Math.min(10, sv.vol | 0));
    if (sv.sound === 0) save.sound = 0;
  }
} catch (e) {}
var dirty = false;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} dirty = false; }

// ---- tools and shop ----
var TOOLS = [
  { id: 'grab', name: 'Hand', cost: 0, desc: 'Grab, drag and throw.' },
  { id: 'fists', name: 'Fists', cost: 0, desc: 'Plain old punching.' },
  { id: 'knife', name: 'Knife', cost: 0, desc: 'Stabs. Leaves marks and drips.' },
  { id: 'bat', name: 'Bat', cost: 60, desc: 'A big swing. Dents things.' },
  { id: 'pee', name: 'Pee', cost: 90, desc: 'Hold to stream. Cartoon yellow.' },
  { id: 'poison', name: 'Poison', cost: 120, desc: 'Green, wobbly, damage over time.' },
  { id: 'brick', name: 'Brick', cost: 160, desc: 'Click anywhere to drop one.' },
  { id: 'fire', name: 'Fire', cost: 240, desc: 'Chars it. Pee puts it out.' },
  { id: 'hole', name: 'Black hole', cost: 400, desc: 'Sucks it in, briefly.' }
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
var bruises = [], cracks = [], dents = [], wounds = [], marks = [], fx = [], bricks = [], holes = [];
var bubble = null, bubCD = 60;
var P = [], S = [], SC = 1.8;
var HEAD = 0, CH = 1, HIP = 2, EL = 3, HL = 4, ER = 5, HR = 6, KL = 7, FL = 8, KR = 9, FR = 10;
var mx = 400, my = 300, down = false, grab = -1, earnAcc = 0;

function mk(x, y, r) { P.push({ x: x, y: y, px: x, py: y, r: r }); return P.length - 1; }
function st(a, b, k) { var dx = P[a].x - P[b].x, dy = P[a].y - P[b].y; S.push({ a: a, b: b, l: Math.sqrt(dx * dx + dy * dy), k: k || 1 }); }
function build() {
  P = []; S = [];
  var o = [[0, 190, 34], [0, 248, 9], [0, 298, 9], [-26, 262, 6], [-36, 292, 8], [26, 262, 6], [36, 292, 8], [-10, 334, 6], [-12, 366, 9], [10, 334, 6], [12, 366, 9]];
  o.forEach(function (q) { mk(400 + q[0] * SC, 90 + (q[1] - 190) * 1.6, q[2] * SC); });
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

function headRot() { return Math.atan2(P[HEAD].y - P[CH].y, P[HEAD].x - P[CH].x) + Math.PI / 2; }
function mkCrack(a) {
  var pts = [], r = 1, ang = a + rnd(-.3, .3);
  for (var i = 0; i < 5; i++) { pts.push([Math.cos(ang) * r, Math.sin(ang) * r]); r -= rnd(.12, .22); ang += rnd(-.5, .5); }
  return pts;
}
function addMarks(i, sev, wa) {
  if (i === HEAD) {
    var a = wa - headRot();
    if (bruises.length < 12) bruises.push({ a: a, s: 9 + sev * .8 });
    if (sev >= 8 && cracks.length < 8) cracks.push(mkCrack(a));
    if (sev >= 10 && dents.length < 6) dents.push({ a: a, s: 12 + sev });
  } else if (marks.length < 22) marks.push({ i: i, ox: rnd(-5, 5), oy: rnd(-5, 5), s: 4 + sev * .4 });
}
function hurt(amt, i, kind, wa) {
  if (crashed) return;
  hp = Math.max(0, hp - amt); hurtT = 14; earn(Math.max(1, amt * .5));
  if (kind !== 'dot') { addMarks(i, amt, wa || 0); say(); }
  if (hp <= 0) crash();
}
function crash() {
  crashed = true; poison = 0; burn = 0; sfx('crash'); shk = 14; bubble = null; $('reboot').style.display = 'block';
  save.spores += 25; dirty = true; persist(); toast('The Assistant has stopped responding. +25 spores');
}
function reboot() {
  hp = 100; crashed = false; poison = 0; pg = 0; burn = 0; char = 0; wet = 0;
  bruises = []; cracks = []; dents = []; wounds = []; marks = []; fx = []; holes = [];
  $('reboot').style.display = 'none'; sfx('boot'); bubble = { t: 'Hello! How can I help you today?', life: 120 }; persist();
}
function push(p, vx, vy) { p.px -= vx; p.py -= vy; }
function nearest(x, y, pad) {
  var best = -1, bd = 1e9;
  for (var i = 0; i < P.length; i++) {
    var p = P[i], d = Math.hypot(x - p.x, y - p.y) - (p.r + (i === HEAD ? 4 : pad));
    if (d < 0 && d < bd) { bd = d; best = i; }
  }
  return best;
}
function burst(x, y, n, col, sp) { for (var i = 0; i < n; i++) fx.push({ k: 'dot', x: x, y: y, vx: rnd(-sp, sp), vy: rnd(-sp, sp * .3), life: rnd(12, 26), col: col, sz: rnd(2, 4) }); }
function pow(x, y, txt) { fx.push({ k: 'pow', x: x, y: y, life: 16, txt: txt, rot: rnd(-.3, .3) }); }

// ---- using tools ----
function use(x, y) {
  var i = nearest(x, y, 14), p = i >= 0 ? P[i] : null;
  var ang = p ? Math.atan2(p.y - y, p.x - x) : 0, j;
  if (tool === 'fists') {
    fx.push({ k: 'fist', x: x, y: y, life: 12 });
    if (p) {
      sfx('thwack'); pow(x, y, 'POW'); hurt(rnd(3, 6), i, 'hit', ang + Math.PI);
      for (j = 0; j < P.length; j++) { var f = j === i ? 1 : .35; push(P[j], Math.cos(ang) * 9 * f, Math.sin(ang) * 9 * f - 2); }
      burst(x, y, 6, '#fff', 4); shk = 4;
    } else sfx('whoosh');
  } else if (tool === 'bat') {
    fx.push({ k: 'bat', x: x, y: y, life: 14, dir: x < P[HEAD].x ? 1 : -1 });
    if (p) {
      sfx('thwack'); pow(x, y, 'WHAM'); hurt(rnd(8, 13), i, 'hit', ang + Math.PI);
      var d = x < p.x ? 1 : -1;
      for (j = 0; j < P.length; j++) push(P[j], d * 20, -7);
      burst(x, y, 10, '#ffe34d', 6); shk = 8;
    } else sfx('whoosh');
  } else if (tool === 'knife') {
    fx.push({ k: 'knife', x: x, y: y, life: 16, a: ang + Math.PI });
    if (p) {
      sfx('stab'); pow(x, y, 'STAB'); hurt(rnd(5, 8), i, 'stab', ang + Math.PI);
      if (wounds.length < 14) wounds.push({ i: i, a: i === HEAD ? Math.atan2(y - p.y, x - p.x) - headRot() : 0, d: i === HEAD ? Math.min(1, Math.hypot(x - p.x, y - p.y) / p.r) : 0, ox: rnd(-4, 4), oy: rnd(-6, 6), life: 1500, rot: rnd(-.6, .6) });
      push(p, Math.cos(ang) * 3, Math.sin(ang) * 3); burst(x, y, 5, '#d33', 3);
    } else sfx('whoosh');
  } else if (tool === 'poison') {
    fx.push({ k: 'syr', x: x, y: y, life: 26 });
    if (p) { sfx('squelch'); hurt(2, i, 'hit', ang + Math.PI); poison = 600; burn = 0; toast('Feeling a bit green.'); }
  } else if (tool === 'fire') {
    fx.push({ k: 'lighter', x: x, y: y, life: 20 });
    if (p) { sfx('fire'); hurt(2, i, 'hit', ang + Math.PI); burn = 420; wet = 0; }
  } else if (tool === 'brick') {
    if (bricks.length < 4) { bricks.push({ x: x, y: -30, vy: 2, rot: rnd(-.5, .5), hit: 0, land: 0 }); sfx('whoosh'); }
  } else if (tool === 'hole') {
    holes = [{ x: x, y: y, life: 260 }]; sfx('hole');
  }
}
function pick(id) {
  var t = TOOLS.filter(function (z) { return z.id === id; })[0];
  if (save.owned[id]) { tool = id; paintTools(); return; }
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
    if (hole) {
      var dx = hole.x - p.x, dy = hole.y - p.y, d = Math.hypot(dx, dy) + .01, a = 4000 / (d * d + 1500);
      p.x += dx / d * a * 2; p.y += dy / d * a * 2;
      if (d < 60) { p.px = p.x - (p.x - p.px) * .85; if (i === HEAD && tick % 8 === 0) hurt(1.2, i, 'dot'); }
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
    impCD = 8; var dm = Math.min(22, (imp - 9) * .75 + 2);
    hurt(dm, impI, 'slam', impA); sfx('slam'); shk = Math.min(12, imp * .4);
    burst(P[impI].x, P[impI].y, 6, '#fff', 4);
    if (dm > 5) pow(P[impI].x - Math.cos(impA) * 20, P[impI].y - Math.sin(impA) * 20, 'BAM');
  }
}

function woundPos(w) {
  var p = P[w.i];
  if (w.i === HEAD) { var a = w.a + headRot(); return [p.x + Math.cos(a) * w.d * p.r * .8, p.y + Math.sin(a) * w.d * p.r * .8]; }
  return [p.x + w.ox * SC, p.y + w.oy * SC];
}
function pee() {
  for (var i = 0; i < 2; i++) fx.push({ k: 'pee', x: mx, y: my, vx: rnd(-.8, .8) + Math.sin(tick * .1), vy: rnd(1, 3), life: 120 });
  if (tick % 5 === 0) sfx('whoosh');
}
function update() {
  tick++;
  if (hurtT > 0) hurtT--;
  if (bubCD > 0) bubCD--;
  if (bubble && --bubble.life <= 0) bubble = null;
  if (shk > 0) shk *= .85;
  physics();
  if (tool === 'pee' && down && grab < 0) pee();
  bricks = bricks.filter(function (b) {
    if (b.land) return --b.land > 0;
    b.vy += .7; b.y += b.vy; b.rot += .04;
    if (!b.hit) for (var i = 0; i < P.length; i++) if (Math.abs(P[i].x - b.x) < P[i].r + 18 && Math.abs(P[i].y - b.y) < P[i].r + 12) {
      b.hit = 1; sfx('boom'); pow(b.x, b.y, 'BONK'); hurt(rnd(14, 20), i, 'brick', -Math.PI / 2);
      for (var j = 0; j < P.length; j++) push(P[j], rnd(-3, 3), 12);
      burst(b.x, b.y, 14, '#c55', 7); shk = 12; b.vy *= .3; break;
    }
    if (b.y > FLOOR - 12) { b.y = FLOOR - 12; b.land = 90; if (!b.hit) sfx('slam'); burst(b.x, b.y + 8, 6, '#aaa', 3); }
    return true;
  });
  holes = holes.filter(function (h) { return --h.life > 0; });
  if (poison > 0 && !crashed) {
    poison--; hurt(.045, HEAD, 'dot'); earnAcc += .03;
    if (tick % 7 === 0) fx.push({ k: 'bub', x: P[HEAD].x + rnd(-22, 22), y: P[HEAD].y - 10, vx: rnd(-.3, .3), vy: -rnd(.8, 1.6), life: 40, sz: rnd(3, 7) });
  }
  pg += ((poison > 0 && !crashed ? 1 : 0) - pg) * (poison > 0 ? .03 : .004);
  if (burn > 0 && !crashed) {
    burn--; hurt(.06, CH, 'dot'); earnAcc += .03; char = Math.min(.85, char + .0022);
    for (var f = 0; f < 2; f++) { var fp = P[(Math.random() * P.length) | 0]; fx.push({ k: 'fl', x: fp.x + rnd(-6, 6), y: fp.y + rnd(-6, 6), vx: rnd(-.5, .5), vy: -rnd(1, 2.4), life: 22, sz: rnd(6, 12) }); }
    if (tick % 40 === 0) sfx('fire');
  }
  if (earnAcc >= 1) { var e = Math.floor(earnAcc); earnAcc -= e; earn(e); }
  if (wet > 0) wet -= .4;
  wounds.forEach(function (w) {
    if (w.life > 0) { w.life--; if (Math.random() < .015) { var wp = woundPos(w); fx.push({ k: 'drip', x: wp[0], y: wp[1], vx: 0, vy: 0, life: 80 }); } }
  });
  fx = fx.filter(function (f) {
    f.life--;
    if (f.k === 'dot') { f.x += f.vx; f.y += f.vy; f.vy += .3; }
    else if (f.k === 'fl') { f.x += f.vx; f.y += f.vy; f.sz *= .94; }
    else if (f.k === 'bub') { f.x += f.vx + Math.sin(tick * .2 + f.sz) * .3; f.y += f.vy; }
    else if (f.k === 'drip') { f.vy += .2; f.y += f.vy; if (f.y > FLOOR) { f.k = 'splat'; f.y = FLOOR; f.life = 240; } }
    else if (f.k === 'pee') {
      f.vy += .22; f.x += f.vx; f.y += f.vy;
      for (var i = 0; i < P.length; i++) if (Math.hypot(P[i].x - f.x, P[i].y - f.y) < P[i].r + 4) {
        wet = 90; if (burn > 0) { burn = 0; toast('Fire put out.'); }
        hurt(.35, i, 'dot'); earn(.04); push(P[i], f.vx * .08, f.vy * .05);
        fx.push({ k: 'dot', x: f.x, y: f.y, vx: rnd(-1.5, 1.5), vy: -rnd(0, 2), life: 10, col: '#ffe34d', sz: 2 }); f.life = 0; break;
      }
      if (f.y > FLOOR) { f.k = 'splat'; f.y = FLOOR; f.life = 200; f.pee = 1; }
      if (f.x < WL || f.x > WR) f.life = 0;
    }
    return f.life > 0;
  });
  if (fx.length > 400) fx.splice(0, fx.length - 400);
  if (tick % 60 === 0 && dirty) persist();
  if (tick % 5 === 0) hud();
  if (!crashed && tick % 420 === 0 && Math.random() < .6) say();
}

// ---- drawing ----
var BASE = [250, 160, 50];
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function rgb(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
function curCol() { return mix(mix(BASE, [90, 220, 60], Math.min(1, pg)), [34, 28, 24], char); }
function lit(c, f) { return f >= 0 ? mix(c, [255, 255, 255], f) : mix(c, [0, 0, 0], -f); }
function bg() {
  var gr = g.createLinearGradient(0, 0, 0, FLOOR), x; gr.addColorStop(0, '#6d6a78'); gr.addColorStop(1, '#8d8996');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.05)'; for (x = WL; x < WR; x += 40) g.fillRect(x, CEIL, 20, FLOOR - CEIL);
  g.fillStyle = '#e8e4dc'; g.fillRect(WL, FLOOR - 14, WR - WL, 14);
  var fl = g.createLinearGradient(0, FLOOR, 0, H); fl.addColorStop(0, '#9a6a3c'); fl.addColorStop(1, '#5a3a20');
  g.fillStyle = fl; g.fillRect(0, FLOOR, W, H - FLOOR);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath();
  for (x = 0; x < W; x += 70) { g.moveTo(x, FLOOR); g.lineTo(x - (x - 400) * .25, H); } g.moveTo(0, FLOOR + 22); g.lineTo(W, FLOOR + 22); g.stroke();
  var sl = g.createLinearGradient(0, 0, WL, 0); sl.addColorStop(0, '#222'); sl.addColorStop(1, '#4a4856'); g.fillStyle = sl; g.fillRect(0, 0, WL, FLOOR);
  sl = g.createLinearGradient(WR, 0, W, 0); sl.addColorStop(0, '#4a4856'); sl.addColorStop(1, '#222'); g.fillStyle = sl; g.fillRect(WR, 0, W - WR, FLOOR);
  g.fillStyle = '#2d2c36'; g.fillRect(0, 0, W, CEIL);
  g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, CEIL - 2, W, 2);
  g.fillStyle = '#3a2a1a'; g.fillRect(560, 70, 150, 50); g.fillStyle = '#d8c89a'; g.fillRect(565, 75, 140, 40);
  g.fillStyle = '#332'; g.font = 'bold 11px Verdana'; g.textAlign = 'center'; g.fillText("WORLD'S OKAY-EST", 635, 92); g.fillText('ASSISTANT', 635, 106);
  g.fillStyle = '#eee'; g.beginPath(); g.arc(130, 90, 26, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 4; g.stroke();
  g.lineWidth = 2; g.beginPath(); g.moveTo(130, 90); g.lineTo(130, 72); g.moveTo(130, 90); g.lineTo(142, 96); g.stroke();
  g.textAlign = 'left';
}
function limb(a, b, w, c) {
  w *= SC; g.lineCap = 'round'; g.strokeStyle = rgb(lit(c, -.55)); g.lineWidth = w + 4; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  g.strokeStyle = rgb(lit(c, -.1)); g.lineWidth = w; g.stroke();
  g.strokeStyle = rgb(lit(c, .45), .6); g.lineWidth = w * .25; g.beginPath(); g.moveTo(a.x - w * .15, a.y - w * .15); g.lineTo(b.x - w * .15, b.y - w * .15); g.stroke();
}
function slit(p, rot) {
  g.save(); g.translate(p[0], p[1]); g.rotate(rot); g.scale(SC, SC); g.strokeStyle = '#c22'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke();
  g.strokeStyle = '#200'; g.lineWidth = 2; g.stroke(); g.restore();
}
function drawBody() {
  var c = curCol(), dk = lit(c, -.35);
  var sh = Math.max(0, 1 - (FLOOR - P[HIP].y) / 300);
  g.fillStyle = 'rgba(0,0,0,' + (.15 + sh * .25) + ')'; g.beginPath(); g.ellipse(P[HIP].x, FLOOR + 2, 40 * SC + sh * 20, 9, 0, 0, 7); g.fill();
  limb(P[HIP], P[KL], 12, dk); limb(P[KL], P[FL], 11, dk); limb(P[HIP], P[KR], 12, dk); limb(P[KR], P[FR], 11, dk);
  [FL, FR].forEach(function (i) { g.fillStyle = '#222'; g.beginPath(); g.ellipse(P[i].x + (i === FL ? -4 : 4) * SC, P[i].y + 3 * SC, 13 * SC, 8 * SC, 0, 0, 7); g.fill(); g.fillStyle = '#555'; g.beginPath(); g.ellipse(P[i].x + (i === FL ? -6 : 2) * SC, P[i].y, 5 * SC, 2.5 * SC, 0, 0, 7); g.fill(); });
  limb(P[CH], P[HIP], 28, c);
  limb(P[CH], P[EL], 10, c); limb(P[EL], P[HL], 9, c); limb(P[CH], P[ER], 10, c); limb(P[ER], P[HR], 9, c);
  [HL, HR].forEach(function (i) { var rg = g.createRadialGradient(P[i].x - 3 * SC, P[i].y - 3 * SC, 1, P[i].x, P[i].y, 10 * SC); rg.addColorStop(0, '#fff'); rg.addColorStop(1, '#aaa'); g.fillStyle = rg; g.strokeStyle = '#333'; g.lineWidth = 1.5; g.beginPath(); g.arc(P[i].x, P[i].y, 8 * SC, 0, 7); g.fill(); g.stroke(); });
  marks.forEach(function (m) {
    var p = P[m.i], ms = m.s * SC, x = p.x + m.ox * SC, y = p.y + m.oy * SC, rg = g.createRadialGradient(x, y, 0, x, y, ms);
    rg.addColorStop(0, 'rgba(100,40,140,.6)'); rg.addColorStop(.7, 'rgba(190,190,60,.3)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, ms, 0, 7); g.fill();
  });
  wounds.forEach(function (w) { if (w.i !== HEAD) slit(woundPos(w), w.rot); });
  if (wet > 0) { g.fillStyle = 'rgba(255,227,77,' + Math.min(.35, wet / 250) + ')'; g.beginPath(); g.arc(P[CH].x, (P[CH].y + P[HIP].y) / 2, 20 * SC, 0, 7); g.fill(); }
}
function face(R) {
  var lx = Math.max(-1, Math.min(1, (mx - P[HEAD].x) / 120)) * R * .06, ly = Math.max(-1, Math.min(1, (my - P[HEAD].y) / 120)) * R * .06;
  g.lineCap = 'round';
  if (hurtT > 0) {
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
  if (hurtT > 0) { g.ellipse(0, R * .38, R * .13, R * .17, 0, 0, 7); g.fill(); }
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
function drawHead() {
  var h = P[HEAD], R = h.r, rot = headRot(), c = curCol();
  g.save(); g.translate(h.x, h.y);
  var rg = g.createRadialGradient(-R * .35, -R * .4, R * .08, 0, 0, R);
  rg.addColorStop(0, rgb(lit(c, .6))); rg.addColorStop(.4, rgb(c)); rg.addColorStop(1, rgb(lit(c, -.55)));
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.rotate(rot);
  dents.forEach(function (d) {
    var x = Math.cos(d.a) * R * .6, y = Math.sin(d.a) * R * .6, q = g.createRadialGradient(x, y, 0, x, y, d.s);
    q.addColorStop(0, 'rgba(0,0,0,.45)'); q.addColorStop(.8, 'rgba(0,0,0,.15)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, d.s, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, d.s * .85, d.a + .4 + Math.PI / 2, d.a + 2.2 + Math.PI / 2); g.stroke();
  });
  bruises.forEach(function (b) {
    var x = Math.cos(b.a) * R * .62, y = Math.sin(b.a) * R * .62, q = g.createRadialGradient(x, y, 0, x, y, b.s);
    q.addColorStop(0, 'rgba(95,35,140,.65)'); q.addColorStop(.65, 'rgba(180,190,60,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, b.s, 0, 7); g.fill();
  });
  if (crashed) bsod(R); else face(R);
  wounds.forEach(function (w) { if (w.i === HEAD) { g.save(); g.translate(Math.cos(w.a) * w.d * R * .8, Math.sin(w.a) * w.d * R * .8); slit([0, 0], w.rot); g.restore(); } });
  g.restore();
  var sa = Math.max(.35, 1 - cracks.length * .09);
  g.save(); g.translate(-R * .36, -R * .46); g.rotate(-.6); g.scale(1, .55);
  var sp = g.createRadialGradient(0, 0, 0, 0, 0, R * .5); sp.addColorStop(0, 'rgba(255,255,255,' + .95 * sa + ')'); sp.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sp; g.beginPath(); g.arc(0, 0, R * .5, 0, 7); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,255,255,' + .9 * sa + ')'; g.beginPath(); g.arc(-R * .5, -R * .55, R * .07, 0, 7); g.fill();
  var rim = g.createRadialGradient(R * .45, R * .55, 0, R * .45, R * .55, R * .5); rim.addColorStop(0, 'rgba(255,255,255,.25)'); rim.addColorStop(1, 'rgba(255,255,255,0)');
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.fillStyle = rim; g.fillRect(-R, -R, R * 2, R * 2); g.restore();
  g.save(); g.rotate(rot); g.lineJoin = 'round';
  cracks.forEach(function (cr) {
    g.beginPath(); cr.forEach(function (p, i) { if (i) g.lineTo(p[0] * R, p[1] * R); else g.moveTo(p[0] * R, p[1] * R); });
    g.strokeStyle = 'rgba(30,15,5,.7)'; g.lineWidth = R * .07; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = R * .03; g.stroke();
  });
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
  if (wet > 0) { g.fillStyle = 'rgba(255,227,77,' + Math.min(.3, wet / 250) + ')'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); }
  g.restore();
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
function drawFx() {
  holes.forEach(function (h) {
    var s = Math.min(1, h.life / 20), r = 44 * s; g.save(); g.translate(h.x, h.y);
    var rg = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); rg.addColorStop(0, '#000'); rg.addColorStop(.5, '#000'); rg.addColorStop(.7, 'rgba(120,60,200,.7)'); rg.addColorStop(1, 'rgba(120,60,200,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r * 1.6, 0, 7); g.fill();
    g.rotate(tick * .15); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; for (var i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * (.7 + i * .18), i, i + 1.6); g.stroke(); } g.restore();
  });
  bricks.forEach(function (b) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.rot); g.fillStyle = '#b5472b'; g.fillRect(-18, -11, 36, 22); g.strokeStyle = '#4a1f14'; g.lineWidth = 2; g.strokeRect(-18, -11, 36, 22);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-16, -9, 32, 4); g.restore();
  });
  fx.forEach(function (f) {
    var k = f.k;
    if (k === 'dot') { g.fillStyle = f.col; g.globalAlpha = Math.min(1, f.life / 10); g.fillRect(f.x, f.y, f.sz, f.sz); g.globalAlpha = 1; }
    else if (k === 'pee') { g.fillStyle = '#ffe34d'; g.beginPath(); g.arc(f.x, f.y, 3, 0, 7); g.fill(); }
    else if (k === 'splat') { g.fillStyle = f.pee ? 'rgba(255,227,77,' + Math.min(.7, f.life / 100) + ')' : 'rgba(200,30,30,' + Math.min(.8, f.life / 100) + ')'; g.beginPath(); g.ellipse(f.x, f.y, f.pee ? 6 : 4, 2, 0, 0, 7); g.fill(); }
    else if (k === 'drip') { g.fillStyle = '#c22'; g.beginPath(); g.ellipse(f.x, f.y, 2, 4, 0, 0, 7); g.fill(); }
    else if (k === 'fl') { var q = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, Math.max(1, f.sz)); q.addColorStop(0, 'rgba(255,255,160,.95)'); q.addColorStop(.5, 'rgba(255,140,20,.8)'); q.addColorStop(1, 'rgba(200,30,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(f.x, f.y, Math.max(1, f.sz), 0, 7); g.fill(); }
    else if (k === 'bub') { g.strokeStyle = 'rgba(160,255,120,.9)'; g.fillStyle = 'rgba(120,255,80,.3)'; g.lineWidth = 1.5; g.beginPath(); g.arc(f.x, f.y, f.sz, 0, 7); g.fill(); g.stroke(); }
    else if (k === 'pow') { g.save(); g.translate(f.x, f.y); g.rotate(f.rot); var s = 1 + (16 - f.life) * .04; g.scale(s, s); g.fillStyle = '#ffe34d'; g.strokeStyle = '#d22'; g.lineWidth = 3; star(0, 0, 18, 34, 9); g.fill(); g.stroke(); g.fillStyle = '#d22'; g.font = 'bold 14px Impact, sans-serif'; g.textAlign = 'center'; g.fillText(f.txt, 0, 5); g.textAlign = 'left'; g.restore(); }
    else if (k === 'fist') { g.save(); g.translate(f.x, f.y); var z = 1 + (12 - f.life) * .04; g.scale(z, z); g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.stroke(); for (var i = -1; i <= 1; i++) { g.beginPath(); g.arc(-10, i * 8, 5, 0, 7); g.stroke(); } g.restore(); }
    else if (k === 'bat') { g.save(); g.translate(f.x, f.y); g.rotate(f.dir * (-1.4 + (14 - f.life) * .2)); g.fillStyle = '#c8873a'; g.strokeStyle = '#4a2a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -6); g.lineTo(100, -13); g.lineTo(100, 13); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    else if (k === 'knife') { g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.translate(f.life > 8 ? (16 - f.life) * -3 : f.life * -2, 0); g.fillStyle = '#ddd'; g.strokeStyle = '#333'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -6); g.lineTo(-34, 5); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#5a3a1a'; g.fillRect(-58, -6, 24, 11); g.restore(); }
    else if (k === 'syr') { g.save(); g.translate(f.x, f.y); g.rotate(-.6); g.fillStyle = '#e8f6ff'; g.strokeStyle = '#333'; g.lineWidth = 1.5; g.fillRect(-4, -50, 8, 40); g.strokeRect(-4, -50, 8, 40); g.fillStyle = '#6f4'; g.fillRect(-3, -30, 6, 20); g.beginPath(); g.moveTo(-1, -10); g.lineTo(0, 0); g.lineTo(1, -10); g.stroke(); g.fillStyle = '#333'; g.fillRect(-9, -52, 18, 3); g.restore(); }
    else if (k === 'lighter') { g.save(); g.translate(f.x, f.y); g.fillStyle = '#999'; g.fillRect(-8, 6, 16, 26); var q2 = g.createRadialGradient(0, -4, 0, 0, -4, 14); q2.addColorStop(0, '#fff8b0'); q2.addColorStop(.5, '#ff9020'); q2.addColorStop(1, 'rgba(220,40,0,0)'); g.fillStyle = q2; g.beginPath(); g.arc(0, -4, 14, 0, 7); g.fill(); g.restore(); }
  });
}
function render() {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  if (shk > .5) g.translate(rnd(-shk, shk) * .5, rnd(-shk, shk) * .5);
  bg(); drawBody(); drawHead(); drawFx(); drawBubble();
  g.restore();
}

// ---- UI ----
function hud() {
  $('hpfill').style.width = hp + '%'; $('hpfill').style.background = hp > 50 ? '#6c6' : hp > 25 ? '#ec4' : '#d44';
  $('spores').textContent = Math.floor(save.spores);
}
function paintTools() {
  var box = $('tools'); box.innerHTML = '';
  TOOLS.forEach(function (t) {
    var b = document.createElement('button'); b.type = 'button';
    b.className = (tool === t.id ? 'on ' : '') + (save.owned[t.id] ? '' : 'lock');
    b.innerHTML = t.name + (save.owned[t.id] ? '' : '<small>' + t.cost + ' sp</small>');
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
function show(name) {
  scr = name;
  var all = document.querySelectorAll('.scr'); for (var i = 0; i < all.length; i++) all[i].classList.remove('show');
  var e = $('scr-' + name); if (e) e.classList.add('show');
  paused = name !== 'play';
  if (name === 'shop') paintShop();
  if (name === 'options') { $('o-sound').textContent = save.sound ? 'On' : 'Off'; $('o-vol').value = save.vol; }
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
$('o-vol').oninput = function () { save.vol = +this.value; setVol(); persist(); sfx('beep'); };
$('o-reset').onclick = function () { if (confirm('Erase spores and shop items?')) { save.spores = 0; save.owned = { grab: 1, fists: 1, knife: 1 }; tool = 'grab'; persist(); paintTools(); hud(); paintShop(); } };
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (scr === 'play') pauseGame(); else if (scr === 'pause') show('play');
    else if (scr === 'shop' || scr === 'options' || scr === 'credits' || scr === 'other') show(backTo);
  } else if (scr === 'play' && /^[1-9]$/.test(e.key)) pick(TOOLS[+e.key - 1].id);
  else if (scr === 'splash') show('title');
  else if (scr === 'title' && (e.key === 'Enter' || e.key === ' ')) show('menu');
});
document.addEventListener('visibilitychange', function () { if (document.hidden) pauseGame(); });

// ---- pointer ----
function pos(e) { var r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * W; my = (e.clientY - r.top) / r.height * H; }
cv.addEventListener('pointerdown', function (e) {
  if (scr !== 'play') return; e.preventDefault(); ac(); pos(e); down = true;
  try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  if (tool === 'grab') { grab = nearest(mx, my, 18); if (grab >= 0) { sfx('beep'); say(); } }
  else if (tool !== 'pee') use(mx, my);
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
window.__bua = { state: function () { return { hp: hp, crashed: crashed, pg: pg, char: char, burn: burn, wet: wet, bruises: bruises.length, cracks: cracks.length, dents: dents.length, wounds: wounds.length, spores: save.spores, scr: scr, head: [P[HEAD].x, P[HEAD].y], tool: tool }; } };
paintTools(); hud(); show('splash');
requestAnimationFrame(frame);
})();
