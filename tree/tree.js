/* License: Viral Public License (VPL), see ../LICENSE
   A section through the soil under the site, drawn procedurally as SVG in the manner of a
   soil-profile plate. The mushroom is the front page; the cords are the six phyla; each
   hyphal tip is a work; the mat near the surface holds the views and pages. The crystals
   are the idea sources (the Likes). Nothing is placed by hand: the layout comes from the
   data in ../data/hub.js. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- fixed lists ---------- */
  var VIEWS = ['plain', 'search', 'encyclopedia', 'gwern', 'classifieds', 'desktop', 'terminal', 'homestead',
    'feed', 'music', 'films', 'tube', 'aero', 'graph', 'nokia', 'fruiting'];
  var PAGES = ['notebook', 'likes', 'ring', 'law', 'anuc', 'zygospore', 'semiotic', 'genogram', 'natal',
    'shame', 'aquarium', 'debug', 'idiot'];
  var NOT_REQUIRED = { fruiting: 1 };
  var BLURBS = {
    plain: 'The index as a plain list of links.',
    search: 'The index with a search box.',
    encyclopedia: 'The index set out as an encyclopedia article.',
    gwern: 'The index in a long, quiet reading layout with margin notes.',
    classifieds: 'The index as a page of small newspaper ads.',
    desktop: 'The index as an old desktop, with windows and icons.',
    terminal: 'The index as a command line.',
    homestead: 'The index as a personal homepage from the early web.',
    feed: 'The index as a scrolling feed of updates.',
    music: 'A view built around the music lists.',
    films: 'A view built around the film lists.',
    tube: 'A view built around the video playlists.',
    aero: 'The index in a glassy, mid-2000s window style.',
    graph: 'The index as a network of connected dots.',
    nokia: 'The index on the small screen of an old phone.',
    fruiting: 'The last view: the index as the fruiting body of the network.',
    notebook: 'A register of ideas and half-built projects.',
    likes: 'A list of things liked, sorted into the six phyla.',
    ring: 'The webring: sites that document, preserve or decompose something.',
    law: 'A joke law firm page.',
    anuc: 'An appreciation page for a musician.',
    zygospore: 'A small tool and game page.',
    semiotic: 'A semiotic index of religious signs.',
    genogram: 'A genogram (family diagram) builder.',
    natal: 'A birth chart with error bars.',
    shame: 'A small game about refusals.',
    aquarium: 'Drifting plankton drawn by code, laid out like a plate in a natural-history book.',
    debug: 'A debug console left on by mistake.',
    idiot: 'A page that insults you politely.'
  };

  /* ---------- helpers ---------- */
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function trunc(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function bez(p0, p1, p2, p3, t) {
    var u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
  }
  function pts(a) { return a.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L'); }

  /* ---------- lock state ---------- */
  function readJSON(k) {
    try { var v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; }
  }
  var unlocked = readJSON('myc.unlocked') === true;
  var seenRaw = readJSON('myc.seen'), seen = {};
  if (seenRaw && typeof seenRaw === 'object') {
    if (Array.isArray(seenRaw)) seenRaw.forEach(function (k) { seen[k] = 1; });
    else for (var sk in seenRaw) if (seenRaw[sk]) seen[sk] = 1;
  }

  /* ---------- data ---------- */
  var HUB = window.HUB || { phyla: [], works: [], site: {}, likes: { groups: [] } };
  var PH = HUB.phyla || [], WORKS = HUB.works || [];
  var W = 2200, H = 1250, GY = 260, CX = 1100;
  var SITE = (HUB.site && HUB.site.name) || 'myceliation';
  function workUrl(w) { return /^https?:\/\//i.test(w.url || '') ? w.url : '../?view=encyclopedia'; }

  var STOP = {};
  ('that this with from have their they them were been being will would could should about into over under than then there ' +
   'these those which while where when what your more most some such only also very much many each other another because ' +
   'between through after before again just like make made work works page pages site sites list lists thing things data well ' +
   'even both same used using uses based help here ones part parts every still little long things').split(' ').forEach(function (s) { STOP[s] = 1; });
  function words(s) {
    var m = (s || '').toLowerCase().match(/[a-z]{4,}/g) || [], o = {};
    m.forEach(function (w) {
      if (STOP[w]) return;
      if (w.length > 4 && w.charAt(w.length - 1) === 's' && w.charAt(w.length - 2) !== 's') w = w.slice(0, -1);
      o[w] = 1;
    });
    return o;
  }

  /* ---------- svg scaffolding ---------- */
  var svg = document.getElementById('svg'), stage = document.getElementById('stage');
  var defs = el('defs', null, svg);
  function grad(id, type, stops, attrs) {
    var g = el(type, attrs ? Object.assign({ id: id }, attrs) : { id: id }, defs);
    stops.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] === undefined ? 1 : s[2] }, g); });
    return g;
  }
  var V = { x1: 0, y1: 0, x2: 0, y2: 1 };
  grad('sky', 'linearGradient', [[0, '#03050a'], [0.7, '#0b1020'], [1, '#1a2036']], V);
  grad('glowL', 'radialGradient', [[0, '#f6f2b8', 0.55], [0.5, '#bfe39a', 0.16], [1, '#bfe39a', 0]]);
  grad('glowG', 'radialGradient', [[0, '#fff1a6', 0.95], [0.35, '#ffc84a', 0.45], [1, '#ffb030', 0]]);
  grad('cap', 'linearGradient', [[0, '#f0e1bb'], [1, '#b49a68']], V);
  grad('stem', 'linearGradient', [[0, '#a89470'], [0.45, '#eadcb6'], [1, '#9c875f']], { x1: 0, y1: 0, x2: 1, y2: 0 });
  grad('fade', 'linearGradient', [[0, '#000', 0], [0.6, '#000', 0.88], [1, '#000', 1]], V);
  var LY = [
    { n: 'humus', y: GY, c0: '#614832', c1: '#523c29' },
    { n: 'topsoil', y: 350, c0: '#4d3926', c1: '#40301f' },
    { n: 'subsoil', y: 560, c0: '#44301f', c1: '#352619' },
    { n: 'clay', y: 800, c0: '#34302d', c1: '#272421' },
    { n: 'bedrock', y: 1000, c0: '#232126', c1: '#121115' }
  ];
  LY.forEach(function (l, i) { grad('ly' + i, 'linearGradient', [[0, l.c0], [1, l.c1]], V); });

  var world = el('g', { id: 'world' }, svg);
  var gSky = el('g', null, world), gSoil = el('g', null, world), gDec = el('g', null, world), gMat = el('g', null, world),
    gCord = el('g', null, world), gConn = el('g', null, world), gCry = el('g', null, world), gSplit = el('g', null, world),
    gTip = el('g', null, world), gMush = el('g', null, world), gOver = el('g', null, world), gLbl = el('g', null, world);

  /* ---------- a tapering, wobbling hypha ---------- */
  function strand(p0, p1, p2, p3, w0, w1, key, layer, o) {
    o = o || {};
    var r = rng(hash(key)), dx = p3[0] - p0[0], dy = p3[1] - p0[1], len = Math.sqrt(dx * dx + dy * dy) * 1.12 + 4;
    var n = Math.max(8, Math.ceil(len / 7));
    var amp = o.amp !== undefined ? o.amp : Math.min(8, 0.1 * Math.max(w0, w1) + 1 + len * 0.008);
    var a1 = r() * 6.28, a2 = r() * 6.28, a3 = r() * 6.28;
    var L = [], R = [], C = [], T = [], WW = [], i, t;
    for (i = 0; i <= n; i++) {
      t = i / n;
      var c = bez(p0, p1, p2, p3, t), c2 = bez(p0, p1, p2, p3, Math.min(1, t + 0.01)), c1 = bez(p0, p1, p2, p3, Math.max(0, t - 0.01));
      var tx = c2[0] - c1[0], ty = c2[1] - c1[1], tl = Math.sqrt(tx * tx + ty * ty) || 1;
      tx /= tl; ty /= tl;
      var nx = -ty, ny = tx, env = Math.sin(Math.PI * t);
      var wob = amp * env * (Math.sin(t * 8 + a1) * 0.7 + Math.sin(t * 19 + a2) * 0.3);
      var w = (w1 + (w0 - w1) * Math.pow(1 - t, 1.2)) * (1 + 0.07 * Math.sin(t * 12 + a2) + 0.04 * Math.sin(t * 29 + a3));
      c = [c[0] + nx * wob, c[1] + ny * wob];
      C.push(c); T.push([tx, ty]); WW.push(w);
      L.push([c[0] + nx * w / 2, c[1] + ny * w / 2]); R.push([c[0] - nx * w / 2, c[1] - ny * w / 2]);
    }
    var d = 'M' + pts(L) + 'L' + pts(R.slice().reverse()) + 'Z';
    var path = el('path', { d: d, fill: o.fill || '#e8dec2', 'fill-opacity': o.op === undefined ? 1 : o.op }, layer);
    if (o.cls) path.setAttribute('class', o.cls);
    if (o.core && w0 > 8) {
      el('path', { d: 'M' + pts(C), fill: 'none', stroke: '#6b5b3c', 'stroke-width': '0.9', 'stroke-opacity': '.55', 'stroke-dasharray': '3 4' }, layer);
    }
    return { C: C, T: T, WW: WW, n: n, end: C[n], el: path };
  }
  function twig(p, ang, len, w, depth, key, layer, fill, op) {
    var r = rng(hash(key)), cs = Math.cos(ang), sn = Math.sin(ang), bend = (r() - 0.5) * len * 0.5;
    var q = [p[0] + cs * len, p[1] + sn * len];
    var info = strand(p, [p[0] + cs * len * 0.35 - sn * bend, p[1] + sn * len * 0.35 + cs * bend],
      [p[0] + cs * len * 0.7 + sn * bend * 0.5, p[1] + sn * len * 0.7 - cs * bend * 0.5], q, w, w * 0.4, key, layer, { fill: fill, op: op, amp: 1 });
    if (depth > 0) for (var k = 0; k < 2; k++) {
      var i = Math.floor(info.n * (0.4 + 0.4 * r())), c = info.C[i];
      twig(c, ang + (k ? 1 : -1) * (0.45 + 0.5 * r()), len * (0.5 + 0.3 * r()), w * 0.62, depth - 1, key + '.' + k, layer, fill, op);
    }
  }

  /* ---------- sky and ground ---------- */
  function drawSky() {
    el('rect', { x: -900, y: -400, width: W + 1800, height: GY + 400, fill: 'url(#sky)' }, gSky);
    var r = rng(11), d = '', i;
    for (i = 0; i < 90; i++) { var x = r() * W, y = r() * (GY - 40); d += 'M' + f1(x) + ' ' + f1(y) + 'h' + f1(0.1 + r() * 0.2); }
    el('path', { d: d, stroke: '#cfd6e8', 'stroke-width': f1(1.4), 'stroke-linecap': 'round', 'stroke-opacity': '.45', fill: 'none' }, gSky);
    var h = '';
    for (i = 0; i < 160; i++) { var hx = r() * W, hy = 20 + r() * (GY - 30); h += 'M' + f1(hx) + ' ' + f1(hy) + 'l' + f1(10 + r() * 22) + ' ' + f1((r() - 0.5) * 1.2); }
    el('path', { d: h, stroke: '#8d9ab8', 'stroke-width': '0.6', 'stroke-opacity': '.14', fill: 'none' }, gSky);
  }
  function bnd(i, x) {
    if (i >= LY.length) return H + 30;
    var y = LY[i].y;
    if (i === 0) return y + 2.5 * Math.sin(x / 90) + 2 * Math.sin(x / 31);
    var ph = i * 1.7;
    return y + 11 * Math.sin(x / 150 + ph) + 6 * Math.sin(x / 53 + ph * 2) + (i === 4 ? 9 * Math.sin(x / 19) : 0);
  }
  function drawSoil() {
    var r = rng(5), i, x, X0 = -600, X1 = W + 600;
    LY.forEach(function (l, li) {
      var top = [], bot = [];
      for (x = X0 - 30; x <= X1 + 30; x += 25) { top.push([x, bnd(li, x)]); bot.push([x, bnd(li + 1, x)]); }
      el('path', { d: 'M' + pts(top) + 'L' + pts(bot.reverse()) + 'Z', fill: 'url(#ly' + li + ')' }, gSoil);
      var light = '', dark = '', mid = '', n, y, a, len;
      function pos() { x = X0 + r() * (X1 - X0); var y0 = bnd(li, x), y1 = bnd(li + 1, x); return [x, y0 + 3 + r() * Math.max(1, y1 - y0 - 6)]; }
      var area = (X1 - X0) * (bnd(li + 1, W / 2) - bnd(li, W / 2));
      if (li === 0) {
        for (n = 0; n < area / 140; n++) { var p = pos(); a = (r() - 0.5) * 0.9; len = 7 + r() * 14;
          dark += 'M' + f1(p[0]) + ' ' + f1(p[1]) + 'q' + f1(len / 2) + ' ' + f1(-3 + r() * 6) + ' ' + f1(len * Math.cos(a)) + ' ' + f1(len * Math.sin(a)); }
        for (n = 0; n < area / 160; n++) { var q = pos(); light += 'M' + f1(q[0]) + ' ' + f1(q[1]) + 'h.1'; }
      } else if (li === 1) {
        for (n = 0; n < area / 120; n++) { var q1 = pos(); light += 'M' + f1(q1[0]) + ' ' + f1(q1[1]) + 'h.1'; }
        for (n = 0; n < area / 300; n++) { var p1 = pos(); a = r() * 3.14; len = 3 + r() * 6; dark += 'M' + f1(p1[0]) + ' ' + f1(p1[1]) + 'l' + f1(len * Math.cos(a)) + ' ' + f1(len * Math.sin(a)); }
      } else if (li === 2) {
        for (n = 0; n < area / 200; n++) { var q2 = pos(); light += 'M' + f1(q2[0]) + ' ' + f1(q2[1]) + 'h.1'; }
        for (n = 0; n < area / 150; n++) { var p2 = pos(); len = 8 + r() * 10; dark += 'M' + f1(p2[0]) + ' ' + f1(p2[1]) + 'l' + f1(len * 0.82) + ' ' + f1(len * 0.57); }
        for (n = 0; n < area / 500; n++) { var p3 = pos(); mid += 'M' + f1(p3[0]) + ' ' + f1(p3[1]) + 'l' + f1(5 + r() * 6) + ' ' + f1(-3 - r() * 4); }
      } else if (li === 3) {
        for (n = 0; n < area / 110; n++) { var p4 = pos(); len = 24 + r() * 70; dark += 'M' + f1(p4[0]) + ' ' + f1(p4[1]) + 'q' + f1(len / 2) + ' ' + f1((r() - 0.5) * 3) + ' ' + f1(len) + ' ' + f1((r() - 0.5) * 2); }
        for (n = 0; n < area / 400; n++) { var q4 = pos(); light += 'M' + f1(q4[0]) + ' ' + f1(q4[1]) + 'h.1'; }
        for (n = 0; n < area / 600; n++) { var p5 = pos(); len = 20 + r() * 50; mid += 'M' + f1(p5[0]) + ' ' + f1(p5[1]) + 'h' + f1(len); }
      } else {
        for (n = 0; n < area / 90; n++) { var p6 = pos(); len = 6 + r() * 9; dark += 'M' + f1(p6[0]) + ' ' + f1(p6[1]) + 'l' + f1(len) + ' ' + f1(len); }
        for (n = 0; n < area / 140; n++) { var p7 = pos(); len = 5 + r() * 8; light += 'M' + f1(p7[0]) + ' ' + f1(p7[1]) + 'l' + f1(len) + ' ' + f1(-len); }
        for (n = 0; n < 16; n++) {
          var p8 = pos(), cd = 'M' + f1(p8[0]) + ' ' + f1(p8[1]), cx = p8[0], cy = p8[1];
          for (var k = 0; k < 7; k++) { cx += 14 + r() * 26; cy += (r() - 0.5) * 36; cd += 'L' + f1(cx) + ' ' + f1(cy); }
          mid += cd;
        }
      }
      el('path', { d: dark, fill: 'none', stroke: '#0a0705', 'stroke-opacity': '.38', 'stroke-width': '0.9', 'stroke-linecap': 'round' }, gSoil);
      el('path', { d: light, fill: 'none', stroke: '#e0c79a', 'stroke-opacity': '.32', 'stroke-width': '1.9', 'stroke-linecap': 'round' }, gSoil);
      if (mid) el('path', { d: mid, fill: 'none', stroke: '#d8c49c', 'stroke-opacity': '.14', 'stroke-width': '0.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gSoil);
      if (li > 0) {
        var bl = []; for (x = X0 - 30; x <= X1 + 30; x += 25) bl.push([x, bnd(li, x)]);
        el('path', { d: 'M' + pts(bl), fill: 'none', stroke: '#0a0705', 'stroke-width': '1.4', 'stroke-opacity': '.8' }, gSoil);
      }
    });
    /* grass line and blades */
    var gl = []; for (x = X0 - 30; x <= X1 + 30; x += 25) gl.push([x, bnd(0, x)]);
    el('path', { d: 'M' + pts(gl), fill: 'none', stroke: '#8aa55a', 'stroke-width': '2' }, gSoil);
    var bl2 = '', bd = '';
    for (i = 0; i < 800; i++) {
      var gx = X0 + r() * (X1 - X0), gh = 6 + r() * 16, lean = (r() - 0.5) * 8, gy = bnd(0, gx);
      bl2 += 'M' + f1(gx) + ' ' + f1(gy) + 'q' + f1(lean * 0.3) + ' ' + f1(-gh * 0.6) + ' ' + f1(lean) + ' ' + f1(-gh);
    }
    for (i = 0; i < 460; i++) {
      var hx = X0 + r() * (X1 - X0), hh = 4 + r() * 8, hy = bnd(0, hx);
      bd += 'M' + f1(hx) + ' ' + f1(hy) + 'l' + f1((r() - 0.5) * 4) + ' ' + f1(-hh);
    }
    el('path', { d: bl2, fill: 'none', stroke: '#6d8a47', 'stroke-width': '1.1', 'stroke-linecap': 'round' }, gSoil);
    el('path', { d: bd, fill: 'none', stroke: '#3d5429', 'stroke-width': '1', 'stroke-linecap': 'round' }, gSoil);
  }

  /* ---------- stones, roots, a bottle and two fossils ---------- */
  function blob(cx, cy, rx, ry, key) {
    var r = rng(hash(key)), n = 9, P = [], i;
    for (i = 0; i < n; i++) { var a = i / n * 6.283, k = 0.78 + r() * 0.4; P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    var d = 'M' + f1((P[0][0] + P[n - 1][0]) / 2) + ' ' + f1((P[0][1] + P[n - 1][1]) / 2);
    for (i = 0; i < n; i++) { var q = P[(i + 1) % n], p = P[i]; d += 'Q' + f1(p[0]) + ' ' + f1(p[1]) + ' ' + f1((p[0] + q[0]) / 2) + ' ' + f1((p[1] + q[1]) / 2); }
    return d + 'Z';
  }
  function drawDecor() {
    var r = rng(21), i;
    var shades = ['#74695a', '#665d50', '#5a5247', '#4d463e', '#403b36'];
    for (i = 0; i < 34; i++) {
      var x = 60 + r() * (W - 120), y = GY + 40 + r() * (H - GY - 100), s = 7 + r() * 26;
      if (Math.abs(x - CX) < 60 && y < GY + 120) continue;
      var lvl = Math.min(4, Math.floor((y - GY) / 270)), rx = s * (1 + r() * 0.5), ry = s * (0.6 + r() * 0.4);
      el('path', { d: blob(x, y, rx, ry, 'st' + i), fill: shades[lvl], stroke: '#0b0805', 'stroke-width': '1.1', 'stroke-linejoin': 'round' }, gDec);
      var hd = '', k;
      for (k = 0; k < 4 + Math.floor(s / 6); k++) { var hx = x - rx * 0.1 + r() * rx * 0.7, hy = y + ry * (0.1 + r() * 0.5); hd += 'M' + f1(hx) + ' ' + f1(hy) + 'l' + f1(rx * 0.25) + ' ' + f1(-ry * 0.15); }
      el('path', { d: hd, fill: 'none', stroke: '#0b0805', 'stroke-width': '0.7', 'stroke-opacity': '.6', 'stroke-linecap': 'round' }, gDec);
      el('path', { d: 'M' + f1(x - rx * 0.5) + ' ' + f1(y - ry * 0.3) + 'q' + f1(rx * 0.2) + ' ' + f1(-ry * 0.5) + ' ' + f1(rx * 0.6) + ' ' + f1(-ry * 0.45), fill: 'none', stroke: '#c9bba0', 'stroke-opacity': '.35', 'stroke-width': '1' }, gDec);
    }
    /* plant roots */
    [[96, 330], [470, 270], [1770, 300], [2110, 380]].forEach(function (rt, ri) {
      var p0 = [rt[0], GY], depth = rt[1];
      var info = strand(p0, [rt[0] + 20, GY + depth * 0.3], [rt[0] - 26, GY + depth * 0.7], [rt[0] + 12, GY + depth], 5.5, 1.4, 'root' + ri, gDec, { fill: '#8b6b45', op: 0.9, amp: 3 });
      for (var k = 0; k < 7; k++) {
        var i2 = Math.floor(info.n * (0.12 + 0.8 * (k + r() * 0.5) / 7)), c = info.C[i2];
        twig(c, (k % 2 ? 0.25 : 0.75) * Math.PI + (r() - 0.5) * 0.4, 36 + r() * 55, 2.4, 1, 'rt' + ri + '_' + k, gDec, '#8b6b45', 0.85);
      }
    });
    /* buried bottle */
    var b = el('g', { transform: 'translate(300 500) rotate(-28)' }, gDec);
    el('path', { d: 'M-7 -52 L-7 -34 C-7 -24 -17 -20 -17 -6 L-17 52 Q-17 60 -9 60 L9 60 Q17 60 17 52 L17 -6 C17 -20 7 -24 7 -34 L7 -52 Z', fill: '#2d6a5a', 'fill-opacity': '.82', stroke: '#06100d', 'stroke-width': '1.6', 'stroke-linejoin': 'round' }, b);
    el('rect', { x: -9, y: -58, width: 18, height: 7, rx: 2, fill: '#3b8470', stroke: '#06100d', 'stroke-width': '1.4' }, b);
    el('path', { d: 'M-11 -2 L-11 50 M-5 -30 L-5 -38', fill: 'none', stroke: '#b9e8d6', 'stroke-opacity': '.5', 'stroke-width': '2', 'stroke-linecap': 'round' }, b);
    el('path', { d: 'M-17 18 L17 18 M-17 36 L17 36', stroke: '#06100d', 'stroke-opacity': '.5', 'stroke-width': '1' }, b);
    el('path', { d: 'M3 -2 l8 20 M6 6 l5 14 M9 16 l3 8 M0 24 l9 22 M4 36 l5 12', stroke: '#06100d', 'stroke-opacity': '.38', 'stroke-width': '.8', fill: 'none' }, b);
    /* ammonite */
    var am = el('g', { transform: 'translate(2030 900) rotate(20)' }, gDec), sp = [], rb = '', th;
    for (th = 0.4; th < 17; th += 0.28) sp.push([Math.cos(th) * 3.4 * Math.exp(0.17 * th), Math.sin(th) * 3.4 * Math.exp(0.17 * th)]);
    el('path', { d: 'M' + pts(sp), fill: 'none', stroke: '#0b0805', 'stroke-width': '14', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, am);
    el('path', { d: 'M' + pts(sp), fill: 'none', stroke: '#a7a08f', 'stroke-width': '11', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, am);
    for (th = 3; th < 17; th += 0.5) { var rr = 3.4 * Math.exp(0.17 * th), ca = Math.cos(th), sa = Math.sin(th); rb += 'M' + f1(ca * (rr - 5)) + ' ' + f1(sa * (rr - 5)) + 'L' + f1(ca * (rr + 5)) + ' ' + f1(sa * (rr + 5)); }
    el('path', { d: rb, stroke: '#4d473c', 'stroke-width': '.9', fill: 'none' }, am);
    /* bivalve */
    var bv = el('g', { transform: 'translate(360 1110) rotate(-10)' }, gDec), rbs = '';
    el('path', { d: 'M-30 8 Q-32 -34 0 -38 Q32 -34 30 8 Q0 18 -30 8 Z', fill: '#8e897b', stroke: '#0b0805', 'stroke-width': '1.4' }, bv);
    for (i = -4; i <= 4; i++) rbs += 'M' + f1(i * 1.6) + ' 8L' + f1(i * 7) + ' -34';
    el('path', { d: rbs + 'M-24 -10Q0 -20 24 -10M-18 -22Q0 -29 18 -22', stroke: '#3f3a31', 'stroke-width': '.8', fill: 'none' }, bv);
  }

  /* ---------- the mushroom ---------- */
  function drawMushroom() {
    var a = el('a', { href: '../', 'aria-label': SITE + ', the front page', class: 'hubmush' }, gMush);
    var capY = GY - 124, r = rng(31), i;
    el('path', { d: 'M' + (CX - 17) + ' ' + (capY + 8) + 'C' + (CX - 14) + ' ' + (GY - 70) + ' ' + (CX - 24) + ' ' + (GY - 26) + ' ' + (CX - 38) + ' ' + (GY + 3) +
      'L' + (CX + 38) + ' ' + (GY + 3) + 'C' + (CX + 24) + ' ' + (GY - 26) + ' ' + (CX + 14) + ' ' + (GY - 70) + ' ' + (CX + 17) + ' ' + (capY + 8) + 'Z',
      fill: 'url(#stem)', stroke: '#0a0705', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }, a);
    var sh = '';
    for (i = 0; i < 30; i++) { var yy = capY + 20 + r() * (GY - capY - 26), half = 15 + (yy - capY) / (GY - capY) * 18; sh += 'M' + f1(CX + half * (0.1 + r() * 0.7)) + ' ' + f1(yy) + 'l' + f1((r() - 0.5) * 2) + ' ' + f1(6 + r() * 10); }
    el('path', { d: sh, stroke: '#3a2e1c', 'stroke-width': '0.8', 'stroke-opacity': '.65', fill: 'none', 'stroke-linecap': 'round' }, a);
    el('path', { d: 'M' + (CX - 19) + ' ' + (capY + 40) + 'Q' + CX + ' ' + (capY + 58) + ' ' + (CX + 19) + ' ' + (capY + 40) + 'L' + (CX + 24) + ' ' + (capY + 52) + 'Q' + CX + ' ' + (capY + 72) + ' ' + (CX - 24) + ' ' + (capY + 52) + 'Z',
      fill: '#d8c8a0', stroke: '#0a0705', 'stroke-width': '1.4' }, a);
    var g = '';
    for (var x = -118; x <= 118; x += 6.5) { var u = x / 125, y2 = 24 * (1 - u * u); g += 'M' + f1(CX + x) + ' ' + f1(capY + 1) + 'L' + f1(CX + x * 0.98) + ' ' + f1(capY + y2); }
    el('path', { d: 'M' + (CX - 125) + ' ' + capY + 'Q' + CX + ' ' + (capY + 48) + ' ' + (CX + 125) + ' ' + capY + 'Z', fill: '#4a3a24', stroke: '#0a0705', 'stroke-width': '1.4' }, a);
    el('path', { d: g, stroke: '#cdb98a', 'stroke-width': '0.7', 'stroke-opacity': '.8', fill: 'none' }, a);
    el('path', { d: 'M' + (CX - 125) + ' ' + capY + 'C' + (CX - 125) + ' ' + (capY - 118) + ' ' + (CX + 125) + ' ' + (capY - 118) + ' ' + (CX + 125) + ' ' + capY + 'Q' + CX + ' ' + (capY + 14) + ' ' + (CX - 125) + ' ' + capY + 'Z',
      fill: 'url(#cap)', stroke: '#0a0705', 'stroke-width': '2', 'stroke-linejoin': 'round' }, a);
    var ht = '';
    for (i = 0; i < 70; i++) {
      var th = Math.PI * (0.02 + 0.96 * r()), ex = CX + Math.cos(th) * 123 * -1, ey = capY - Math.sin(th) * 86;
      var side = ex > CX ? 1 : 0.35, ln = 8 + r() * 24 * side;
      if (r() > 0.25 + 0.75 * (ex > CX ? 1 : 0.3)) continue;
      ht += 'M' + f1(ex) + ' ' + f1(ey) + 'L' + f1(ex + (CX - ex) * ln / 130) + ' ' + f1(ey + (capY - ey) * ln / 90 + 2);
    }
    el('path', { d: ht, stroke: '#3a2c18', 'stroke-width': '0.8', 'stroke-opacity': '.7', fill: 'none', 'stroke-linecap': 'round' }, a);
    var sp = '';
    for (i = 0; i < 9; i++) { var sx = CX - 80 + r() * 160, sy = capY - 10 - r() * 52; if (Math.pow((sx - CX) / 118, 2) + Math.pow((capY - sy) / 82, 2) > 0.8) continue; sp += 'M' + f1(sx) + ' ' + f1(sy) + 'h' + f1(3 + r() * 5); }
    el('path', { d: sp, stroke: '#fff7e0', 'stroke-width': '3', 'stroke-opacity': '.8', fill: 'none', 'stroke-linecap': 'round' }, a);
    el('rect', { x: CX - 130, y: capY - 100, width: 260, height: GY - capY + 100, fill: 'transparent' }, a);
    return a;
  }

  /* ---------- data to geometry ---------- */
  var cords = [], tips = [], matNodes = [], crystals = [], conns = [], tipList = [];
  (function planCords() {
    var cnt = PH.map(function (p) { return WORKS.filter(function (w) { return w.phylum === p.id; }).length; });
    var wt = cnt.map(function (n) { return n + 3; }), sum = wt.reduce(function (a, b) { return a + b; }, 0), cum = 0;
    PH.forEach(function (p, i) {
      var jr = rng(hash('cord' + p.id)), x = 250 + 1700 * (cum + wt[i] / 2) / sum; cum += wt[i];
      cords.push({ ph: p, i: i, n: cnt[i], tx: x, ty: 780 + 16 * cnt[i] + (jr() - 0.5) * 50, works: [] });
    });
  })();
  var cordOf = {}; cords.forEach(function (c) { cordOf[c.ph.id] = c; });
  WORKS.forEach(function (w) { if (cordOf[w.phylum]) cordOf[w.phylum].works.push(w); });

  function drawCords() {
    var base = [CX, GY + 8];
    cords.forEach(function (c) {
      var dx = c.tx - CX, dy = c.ty - GY, key = 'cord' + c.ph.id;
      var p1 = [CX + dx * 0.34, GY + dy * 0.1], p2 = [c.tx - dx * 0.1, c.ty - dy * 0.32];
      var w0 = 9 + 1.4 * c.n;
      if (!unlocked) {
        var pe = bez(base, p1, p2, [c.tx, c.ty], 0.16);
        strand(base, [base[0] + (pe[0] - base[0]) * 0.4, base[1] + (pe[1] - base[1]) * 0.3], [pe[0] - 4, pe[1] - 20], pe, w0, w0 * 0.7, key, gCord, { core: false });
        return;
      }
      var info = strand(base, p1, p2, [c.tx, c.ty], w0, 3.6, key, gCord, { core: true });
      c.info = info;
      var r = rng(hash(key + 't')), n = c.works.length;
      c.works.forEach(function (w, i) {
        var t = n === 1 ? 0.66 : 0.32 + 0.62 * (i + 0.5) / n;
        var k = Math.floor(info.n * t), pc = info.C[k], tg = info.T[k];
        var side = (i + (hash(key) & 1)) % 2 ? 1 : -1;
        var ang = side * (0.95 + r() * 0.45), ca = Math.cos(ang), sa = Math.sin(ang);
        var dxn = tg[0] * ca - tg[1] * sa, dyn = tg[0] * sa + tg[1] * ca;
        if (dyn < -0.15) { dxn = dxn; dyn = -dyn * 0.5; }
        var L = (i % 2 ? 95 : 150) + r() * 60;
        var tipP = [Math.max(70, Math.min(W - 70, pc[0] + dxn * L)), Math.max(GY + 200, pc[1] + dyn * L + 14)];
        var bw = 3 + 1.2 * Math.min(2, c.n / 4);
        var bi = strand(pc, [pc[0] + dxn * L * 0.3 + tg[0] * 14, pc[1] + dyn * L * 0.3 + tg[1] * 14], [tipP[0] - dxn * L * 0.2, tipP[1] - dyn * L * 0.2 - 4], tipP, bw + 1.4, bw * 0.55, 'wb' + w.id, gCord, { fill: '#eadfc4' });
        tips.push({ w: w, x: tipP[0], y: tipP[1], cord: c, conns: [], feeds: [] });
      });
      /* hairs off the cord */
      for (var h = 0; h < 5 + c.n; h++) {
        var kk = Math.floor(info.n * (0.12 + 0.86 * r())), pp = info.C[kk], sd = r() < 0.5 ? -1 : 1;
        twig(pp, Math.atan2(info.T[kk][1], info.T[kk][0]) + sd * (0.9 + r() * 0.5), 38 + r() * 55, 2.6, 1, key + 'h' + h, gCord, '#d9cfb2', 0.85);
      }
      /* the end of the cord frays into three */
      var ee = info.end;
      for (var f = -1; f <= 1; f++) twig(ee, Math.PI * 0.5 + f * 0.55, 46 + r() * 30, 3.2, 1, key + 'e' + f, gCord, '#d9cfb2', 0.85);
      /* loops: a branch leaves the cord and fuses back into it */
      var nl = c.n > 6 ? 3 : c.n > 2 ? 2 : 1;
      for (var q = 0; q < nl; q++) {
        var t1 = 0.28 + (0.6 / nl) * q + r() * 0.08, i1 = Math.floor(info.n * t1), i2 = Math.floor(info.n * (t1 + 0.1 + r() * 0.06));
        var s2 = (q + c.i) % 2 ? 1 : -1, a = info.C[i1], b = info.C[i2], bu = 34 + r() * 28;
        var nx1 = -info.T[i1][1] * s2, ny1 = info.T[i1][0] * s2, nx2 = -info.T[i2][1] * s2, ny2 = info.T[i2][0] * s2;
        strand(a, [a[0] + nx1 * bu + info.T[i1][0] * 10, a[1] + ny1 * bu + info.T[i1][1] * 10], [b[0] + nx2 * bu - info.T[i2][0] * 10, b[1] + ny2 * bu - info.T[i2][1] * 10], b, 3.2, 3.2, key + 'L' + q, gCord, { fill: '#e2d8bc', amp: 2.5 });
      }
    });
    if (!unlocked) return;
    /* cross links between neighbouring cords */
    for (var i = 0; i + 1 < cords.length; i++) {
      var A = cords[i].info, B = cords[i + 1].info, r2 = rng(hash('x' + i));
      for (var m = 0; m < 2; m++) {
        var ta = 0.36 + 0.4 * (m + r2() * 0.6) / 2, tb = ta + (r2() - 0.5) * 0.1;
        var ia = Math.floor(A.n * ta), ib = Math.floor(B.n * tb), pa = A.C[ia], pb = B.C[ib], sag = 40 + r2() * 40;
        strand(pa, [pa[0] + (pb[0] - pa[0]) * 0.3, pa[1] + (pb[1] - pa[1]) * 0.3 + sag], [pa[0] + (pb[0] - pa[0]) * 0.7, pa[1] + (pb[1] - pa[1]) * 0.7 + sag], pb, 3.4, 3.4, 'xl' + i + m, gCord, { fill: '#d9cfb2', op: 0.9, amp: 3 });
      }
    }
  }

  /* ---------- the shallow mat: views and pages ---------- */
  function drawMat() {
    var base = [CX, GY + 10], r = rng(77), nv = VIEWS.length, np = PAGES.length, i;
    var left = strand(base, [CX - 200, GY + 32], [CX - 600, GY + 22], [110, GY + 52], 11, 3, 'matL', gMat, { fill: '#d9ceae', op: 0.9 });
    var right = strand(base, [CX + 200, GY + 32], [CX + 600, GY + 22], [W - 110, GY + 56], 11, 3, 'matR', gMat, { fill: '#d9ceae', op: 0.9 });
    function row(list, y0, dx0, kind) {
      var out = [], step = (W - 300) / (list.length - 1);
      list.forEach(function (name, k) {
        var x = 150 + dx0 + k * step * (1 - dx0 * 0 / W), y = y0 + 14 * Math.sin(k * 1.7 + dx0) + (r() - 0.5) * 10;
        out.push({ name: name, kind: kind, x: Math.min(W - 80, x), y: y });
      });
      return out;
    }
    var rv = row(VIEWS, GY + 58, 0, 'view'), rp = row(PAGES, GY + 124, 40, 'page');
    function chain(arr, tag) {
      for (var k = 0; k + 1 < arr.length; k++) {
        var a = arr[k], b = arr[k + 1];
        strand([a.x, a.y], [a.x + (b.x - a.x) * 0.4, a.y + 8], [a.x + (b.x - a.x) * 0.6, b.y - 8], [b.x, b.y], 3.2, 2.4, tag + k, gMat, { fill: '#cfc4a4', op: 0.85, amp: 2 });
      }
    }
    chain(rv, 'mv'); chain(rp, 'mp');
    for (i = 0; i < rp.length; i++) {
      var p = rp[i], best = null, bd = 1e9;
      rv.forEach(function (v) { var d = Math.abs(v.x - p.x); if (d < bd) { bd = d; best = v; } });
      strand([best.x, best.y], [best.x + 6, best.y + 20], [p.x - 6, p.y - 20], [p.x, p.y], 2.6, 2.6, 'mx' + i, gMat, { fill: '#c4b998', op: 0.8, amp: 2 });
    }
    [rv[Math.floor(nv / 2) - 1], rv[Math.floor(nv / 2) + 1]].forEach(function (v, k) {
      strand([CX, GY + 22], [CX + (k ? 40 : -40), GY + 40], [v.x, v.y - 16], [v.x, v.y], 4, 2.4, 'mb' + k, gMat, { fill: '#d9ceae', op: 0.9 });
    });
    rv.concat(rp).forEach(function (n) {
      var isV = n.kind === 'view', lf = isV ? { name: n.name, meta: 'view', blurb: BLURBS[n.name] || '', url: '../?view=' + n.name } : { name: n.name, meta: 'page', blurb: BLURBS[n.name] || '', url: '../' + n.name + '/' };
      var a = el('a', { class: 'mat', transform: 'translate(' + f1(n.x) + ' ' + f1(n.y) + ')', 'aria-label': lf.name + ', ' + lf.meta, href: lf.url }, gMat);
      el('circle', { class: 'halo', cx: 0, cy: 0, r: 11 }, a);
      if (isV) el('circle', { cx: 0, cy: 0, r: 4.6, fill: '#bcd0b4', stroke: '#0a0705', 'stroke-width': '1.2' }, a);
      else el('path', { d: 'M0 -6L6 0L0 6L-6 0Z', fill: '#e3d2a0', stroke: '#0a0705', 'stroke-width': '1.2' }, a);
      el('circle', { cx: 0, cy: 0, r: 12, fill: 'transparent' }, a);
      bindTip(a, lf, null);
      addLabel(n.name, n.x, n.y, 'mat', 10.5, 3, 1.5, 6, null);
      matNodes.push(n);
    });
  }

  /* ---------- crystals: the idea sources ---------- */
  var GEMS = [['#7b4bb0', '#cdaaf0'], ['#c8922a', '#f6dc90'], ['#cf6f80', '#f6c6cc'], ['#2f9060', '#98e0b8'],
    ['#3563b8', '#98baf0'], ['#a82a38', '#ee8c96'], ['#239a9a', '#92e6e0'], ['#aeb4bc', '#ffffff'], ['#bf6226', '#f6b072']];
  var tipOf = {};
  function buildCrystals() {
    var groups = (HUB.likes && HUB.likes.groups) || [], r = rng(99), i;
    var workWords = tips.map(function (t) { return words((t.w.tags || []).join(' ') + ' ' + (t.w.blurb || '')); });
    groups.forEach(function (g) {
      var cd = cordOf[g.phylum];
      (g.items || []).forEach(function (txt, k) {
        var cw = words(txt), m = [];
        tips.forEach(function (t, ti) {
          var sc = 0; for (var w in cw) if (workWords[ti][w]) sc++;
          if (sc) m.push({ t: t, s: sc });
        });
        crystals.push({ text: txt, phylum: g.phylum, cord: cd, m: m, key: 'c' + g.phylum + '_' + k });
      });
    });
    /* cap the links per work at 9, strongest first */
    var per = {};
    crystals.forEach(function (c) { c.m.forEach(function (x) { (per[x.t.w.id] = per[x.t.w.id] || []).push({ c: c, s: x.s }); }); });
    for (var id in per) {
      per[id].sort(function (a, b) { return b.s - a.s; });
      per[id].slice(9).forEach(function (x) { x.c.m = x.c.m.filter(function (y) { return y.t.w.id !== id; }); });
    }
    /* place them near their cord, and near the tips they feed */
    var placed = [];
    function ok(x, y, rr) {
      if (x < 60 || x > W - 60 || y < GY + 190 || y > H - 80) return false;
      for (var j = 0; j < placed.length; j++) { var q = placed[j]; if (Math.hypot(q.x - x, q.y - y) < rr + q.r + 8) return false; }
      for (j = 0; j < tips.length; j++) if (Math.hypot(tips[j].x - x, tips[j].y - y) < rr + 18) return false;
      return true;
    }
    crystals.forEach(function (c, ci) {
      c.r = 6 + 1.8 * Math.min(4, c.m.length) + (hash(c.key) % 5);
      var ax, ay;
      if (c.m.length) {
        var top = c.m.slice().sort(function (a, b) { return b.s - a.s; }).slice(0, 3), sx = 0, sy = 0;
        top.forEach(function (x) { sx += x.t.x; sy += x.t.y; });
        ax = sx / top.length; ay = sy / top.length;
      } else if (c.cord && c.cord.info) {
        var kk = Math.floor(c.cord.info.n * (0.25 + 0.72 * r())), pp = c.cord.info.C[kk]; ax = pp[0]; ay = pp[1];
      } else { ax = CX; ay = 700; }
      var x = ax, y = ay + 40, a;
      for (a = 0; a < 140; a++) {
        var ang = r() * 6.283, rad = 34 + r() * (50 + a * 5);
        x = ax + Math.cos(ang) * rad * 1.15; y = ay + Math.sin(ang) * rad;
        if (ok(x, y, c.r)) break;
      }
      c.x = Math.max(60, Math.min(W - 60, x)); c.y = Math.max(GY + 190, Math.min(H - 80, y));
      placed.push({ x: c.x, y: c.y, r: c.r });
    });
  }
  function crystalShape(g, c) {
    var h = hash(c.key), r = rng(h), gem = GEMS[h % GEMS.length], type = (h >> 4) % 3, R = c.r, i, P = [];
    var rot = (r() - 0.5) * 110;
    var s = el('g', { transform: 'rotate(' + f1(rot) + ')' }, g);
    if (type === 1) { /* prism */
      var w = R * 0.62, hh = R * 1.15;
      el('path', { d: 'M' + f1(-w) + ' ' + f1(hh * 0.6) + 'L' + f1(-w) + ' ' + f1(-hh * 0.3) + 'L0 ' + f1(-hh) + 'L' + f1(w) + ' ' + f1(-hh * 0.3) + 'L' + f1(w) + ' ' + f1(hh * 0.6) + 'Z', fill: gem[0], stroke: '#0b0805', 'stroke-width': '1.3', 'stroke-linejoin': 'round' }, s);
      el('path', { d: 'M' + f1(-w * 0.2) + ' ' + f1(hh * 0.6) + 'L' + f1(-w * 0.2) + ' ' + f1(-hh * 0.35) + 'L0 ' + f1(-hh) + 'L' + f1(-w) + ' ' + f1(-hh * 0.3) + 'L' + f1(-w) + ' ' + f1(hh * 0.6) + 'Z', fill: gem[1], 'fill-opacity': '.5' }, s);
      el('path', { d: 'M' + f1(-w * 0.2) + ' ' + f1(hh * 0.6) + 'L' + f1(-w * 0.2) + ' ' + f1(-hh * 0.35) + 'M' + f1(w * 0.45) + ' ' + f1(hh * 0.6) + 'L' + f1(w * 0.45) + ' ' + f1(-hh * 0.33) + 'M' + f1(-w * 0.2) + ' ' + f1(-hh * 0.35) + 'L0 ' + f1(-hh), fill: 'none', stroke: '#0b0805', 'stroke-width': '0.8', 'stroke-opacity': '.7' }, s);
    } else { /* faceted nodule, or a geode with a coloured heart */
      var n = 5 + (h >> 8) % 3;
      for (i = 0; i < n; i++) { var a = i / n * 6.283 + r() * 0.4, k = 0.8 + r() * 0.35; P.push([Math.cos(a) * R * k, Math.sin(a) * R * k]); }
      var fill = type === 2 ? '#5d554a' : gem[0];
      el('path', { d: 'M' + pts(P) + 'Z', fill: fill, stroke: '#0b0805', 'stroke-width': '1.3', 'stroke-linejoin': 'round' }, s);
      if (type === 2) {
        var Q = P.map(function (p, j) { return [p[0] * 0.58 + (j % 2 ? 0.4 : -0.3), p[1] * 0.58]; });
        el('path', { d: 'M' + pts(Q) + 'Z', fill: gem[0], stroke: '#0b0805', 'stroke-width': '.8' }, s);
        el('path', { d: 'M' + pts(Q.slice(0, 3)) + 'L0 0Z', fill: gem[1], 'fill-opacity': '.6' }, s);
      } else {
        for (i = 0; i < n; i += 2) el('path', { d: 'M0 0L' + f1(P[i][0]) + ' ' + f1(P[i][1]) + 'L' + f1(P[(i + 1) % n][0]) + ' ' + f1(P[(i + 1) % n][1]) + 'Z', fill: gem[1], 'fill-opacity': (0.28 + 0.2 * (i % 3)).toFixed(2) }, s);
        var d = ''; for (i = 0; i < n; i++) d += 'M0 0L' + f1(P[i][0]) + ' ' + f1(P[i][1]);
        el('path', { d: d, fill: 'none', stroke: '#0b0805', 'stroke-width': '.7', 'stroke-opacity': '.65' }, s);
      }
    }
    el('path', { d: 'M' + f1(-R * 0.35) + ' ' + f1(-R * 0.15) + 'l' + f1(R * 0.25) + ' ' + f1(-R * 0.3), stroke: '#fff', 'stroke-opacity': '.7', 'stroke-width': '1', 'stroke-linecap': 'round', fill: 'none' }, g);
  }
  function drawCrystals() {
    buildCrystals();
    var phName = {}; PH.forEach(function (p) { phName[p.id] = p.name; });
    crystals.forEach(function (c) {
      var feeds = c.m.map(function (x) { return x.t; });
      c.feeds = feeds;
      var a = el('g', { class: 'crystal', transform: 'translate(' + f1(c.x) + ' ' + f1(c.y) + ')', tabindex: '0', role: 'img', 'aria-label': 'Idea source: ' + c.text }, gCry);
      el('circle', { class: 'halo', cx: 0, cy: 0, r: c.r + 7 }, a);
      crystalShape(a, c);
      el('circle', { cx: 0, cy: 0, r: Math.max(c.r + 4, 12), fill: 'transparent' }, a);
      c.el = a; c.conns = [];
      c.feeds.forEach(function (t) { t.feeds.push(c); });
      var obj = { name: c.text, meta: 'Idea source · ' + (phName[c.phylum] || ''), blurb: feeds.length ? 'Feeds ' + feeds.map(function (t) { return t.w.title; }).join(', ') + '.' : 'Not linked to a work yet.', url: null };
      bindTip(a, obj, c);
      addLabel(trunc(c.text, 34), c.x, c.y, 'cry', 10, 4, 3.2, c.r, null);
    });
    /* hyphae from each tip to the crystals it grew from */
    crystals.forEach(function (c) {
      c.m.forEach(function (x) {
        var t = x.t, r = rng(hash(c.key + t.w.id)), dx = c.x - t.x, dy = c.y - t.y, len = Math.hypot(dx, dy) || 1;
        var nx = -dy / len, ny = dx / len, sag = (r() - 0.5) * Math.min(90, len * 0.45);
        var info = strand([t.x, t.y], [t.x + dx * 0.33 + nx * sag, t.y + dy * 0.33 + ny * sag], [t.x + dx * 0.66 + nx * sag * 0.6, t.y + dy * 0.66 + ny * sag * 0.6], [c.x, c.y], 2.6, 1.1, 'cn' + c.key + t.w.id, gConn, { fill: '#e3bd55', op: 0.78, cls: 'conn', amp: 2 });
        t.conns.push(info.el); c.conns.push(info.el); conns.push(info.el);
      });
    });
    crystals.forEach(function (c) {
      if (c.m.length < 2) return;
      el('circle', { cx: f1(c.x), cy: f1(c.y), r: 24 + c.r, fill: 'url(#glowG)', 'pointer-events': 'none', class: 'split' }, gSplit);
      el('circle', { cx: f1(c.x), cy: f1(c.y), r: 3.4, fill: '#fff6bd', stroke: '#c9902a', 'stroke-width': '1', 'pointer-events': 'none', class: 'splitcore' }, gSplit);
    });
  }

  /* ---------- tips: one per work ---------- */
  function tipShape(a, w) {
    var st = w.status, r = rng(hash(w.id));
    if (st === 'live') {
      el('circle', { cx: 0, cy: 0, r: 26, fill: 'url(#glowL)', 'pointer-events': 'none' }, a);
      el('circle', { cx: 0, cy: 0, r: 6.4, fill: '#f6f0c2', stroke: '#0a0705', 'stroke-width': '1.3' }, a);
      el('circle', { cx: -1.5, cy: -1.5, r: 2, fill: '#fff', 'fill-opacity': '.8' }, a);
    } else if (st === 'archived') {
      el('ellipse', { cx: 0, cy: 0, rx: 8.5, ry: 6, fill: '#85837d', stroke: '#3c3a36', 'stroke-width': '1.3', transform: 'rotate(' + f1(r() * 60 - 30) + ')' }, a);
      el('path', { d: 'M-6 -3L6 -3M-7 0L7 0M-6 3L6 3', stroke: '#3c3a36', 'stroke-width': '.8', 'stroke-opacity': '.8' }, a);
      el('path', { d: 'M-6 -4l3 -1', stroke: '#c8c6bf', 'stroke-width': '1' }, a);
    } else if (st === 'planned') {
      el('circle', { cx: 0, cy: 0, r: 5.6, fill: 'none', stroke: '#d6cfb6', 'stroke-width': '1.5', 'stroke-dasharray': '2.2 2' }, a);
    } else {
      el('circle', { cx: 0, cy: 0, r: 5.6, fill: '#bdb6a0', 'fill-opacity': '.9', stroke: '#0a0705', 'stroke-width': '1.2' }, a);
      el('circle', { cx: 0, cy: 0, r: 2, fill: 'none', stroke: '#6b6554', 'stroke-width': '.8' }, a);
    }
  }
  function drawTips() {
    tips.forEach(function (t) {
      var w = t.w, meta = [w.kind, w.status, w.year].filter(Boolean).join(' · ');
      var a = el('a', { class: 'tip st-' + w.status, transform: 'translate(' + f1(t.x) + ' ' + f1(t.y) + ')', 'aria-label': w.title + (meta ? ', ' + meta : ''), href: workUrl(w) }, gTip);
      el('circle', { class: 'halo', cx: 0, cy: 0, r: 15 }, a);
      tipShape(a, w);
      el('circle', { cx: 0, cy: 0, r: 15, fill: 'transparent' }, a);
      t.el = a;
      var obj = { name: w.title, meta: meta, blurb: w.blurb || '', url: workUrl(w), feeds: t.feeds };
      bindTip(a, obj, t);
      addLabel(w.title, t.x, t.y, 'wk st-' + w.status, 11.5, 2, 0, 8, null);
    });
  }

  /* ---------- labels: placed on screen so they never overlap ---------- */
  var labs = [], cv = document.createElement('canvas').getContext('2d'), gLblEls = [];
  function addLabel(text, x, y, cls, size, prio, minZ, rw, modes, italic) {
    var t = el('text', { class: 'lbl ' + cls, display: 'none', 'dominant-baseline': 'central' }, gLbl);
    t.textContent = text;
    cv.font = (italic ? 'italic ' : '') + '100px Georgia, "Times New Roman", serif';
    var w1 = cv.measureText(text).width / 100 * 1.05 + 0.02;
    labs.push({ t: t, x: x, y: y, size: size, prio: prio, minZ: minZ, rw: rw, w1: w1, modes: modes || ['r', 'l', 't', 'b', 'tr', 'br', 'tl', 'bl'], idx: labs.length });
    return t;
  }
  var tools = document.getElementById('tools');
  function layoutLabels() {
    var b = box(), placed = [], zr = S / fitS, sr = stage.getBoundingClientRect(), tr = tools.getBoundingClientRect();
    placed.push([tr.left - sr.left - 2, tr.top - sr.top - 2, tr.right - sr.left + 2, tr.bottom - sr.top + 2]);
    var order = labs.slice().sort(function (a, c) { return a.prio - c.prio || a.idx - c.idx; });
    var small = b.w < 560 ? 0.92 : 1;
    order.forEach(function (L) {
      var t = L.t, sx = TX + L.x * S, sy = TY + L.y * S;
      if (zr < L.minZ - 1e-6 || sx < -30 || sx > b.w + 30 || sy < -30 || sy > b.h + 30) { t.setAttribute('display', 'none'); return; }
      var fs = L.size * small, w = L.w1 * fs, h = fs * 1.3, rad = Math.min(24, L.rw * S + 3), done = false;
      for (var i = 0; i < L.modes.length && !done; i++) {
        var m = L.modes[i], l, tp, an, ax;
        if (m === 'r') { l = sx + rad; tp = sy - h / 2; an = 'start'; ax = l; }
        else if (m === 'l') { l = sx - rad - w; tp = sy - h / 2; an = 'end'; ax = sx - rad; }
        else if (m === 't') { l = sx - w / 2; tp = sy - rad - h; an = 'middle'; ax = sx; }
        else if (m === 'b') { l = sx - w / 2; tp = sy + rad; an = 'middle'; ax = sx; }
        else if (m === 'tr') { l = sx + rad * 0.55; tp = sy - rad * 0.55 - h; an = 'start'; ax = l; }
        else if (m === 'tl') { l = sx - rad * 0.55 - w; tp = sy - rad * 0.55 - h; an = 'end'; ax = sx - rad * 0.55; }
        else if (m === 'br') { l = sx + rad * 0.55; tp = sy + rad * 0.55; an = 'start'; ax = l; }
        else { l = sx - rad * 0.55 - w; tp = sy + rad * 0.55; an = 'end'; ax = sx - rad * 0.55; }
        var rc = [l - 1, tp, l + w + 1, tp + h];
        if (rc[0] < 1 || rc[2] > b.w - 1 || rc[1] < 1 || rc[3] > b.h - 1) continue;
        var bad = false;
        for (var j = 0; j < placed.length; j++) {
          var q = placed[j];
          if (Math.min(rc[2], q[2]) - Math.max(rc[0], q[0]) > -2 && Math.min(rc[3], q[3]) - Math.max(rc[1], q[1]) > -1) { bad = true; break; }
        }
        if (bad) continue;
        placed.push(rc); done = true;
        t.setAttribute('x', f1((ax - TX) / S)); t.setAttribute('y', f1((tp + h / 2 - TY) / S));
        t.setAttribute('text-anchor', an); t.setAttribute('font-size', f1(fs / S * 100) / 100);
        t.setAttribute('stroke-width', f1(3.2 / S * 100) / 100);
        t.removeAttribute('display');
      }
      if (!done) t.setAttribute('display', 'none');
    });
  }
  var lyT = 0;
  function scheduleLayout() { if (lyT) return; lyT = requestAnimationFrame(function () { lyT = 0; layoutLabels(); }); }
  function addHorizonLabels() {
    LY.forEach(function (l, i) {
      var y = (bnd(i, 40) + bnd(i + 1, 40)) / 2;
      if (!unlocked && y > GY + 110) return;
      addLabel(l.n, 18, y, 'hz', 10.5, 0, 0, 0, ['r'], true);
    });
    for (var d = 10; d * 10 + GY < H - 20; d += 10) {
      if (!unlocked && d * 10 > 100) break;
      if (d % 20) continue;
      addLabel(d + ' cm', W - 16, GY + d * 10, 'rule', 9.5, 0.5, 0, 0, ['l']);
    }
  }
  function drawRule() {
    var d = '', y;
    for (y = GY, i = 0; y <= H; y += 50, i++) { var len = i % 2 ? 7 : 13; d += 'M' + (W - 4) + ' ' + y + 'h' + (-len); }
    el('path', { d: 'M' + (W - 4) + ' ' + GY + 'V' + H + d, stroke: '#b9a784', 'stroke-width': '1', 'stroke-opacity': '.6', fill: 'none' }, gDec);
  }
  var i;

  /* ---------- tooltip ---------- */
  var tip = document.getElementById('tip'), lastPtr = 'mouse', tooltipFor = null;
  var S = 1, TX = 0, TY = 0, fitS = 1, dragging = false, moved = false;
  function hot(list, on) { (list || []).forEach(function (e) { if (on) e.classList.add('hot'); else e.classList.remove('hot'); }); }
  function showTip(a, o, owner) {
    tip.innerHTML = '';
    var b = document.createElement('b'); b.textContent = o.name; tip.appendChild(b);
    if (o.meta) { var m = document.createElement('span'); m.className = 'meta'; m.textContent = o.meta; tip.appendChild(m); }
    var p = document.createElement('span'); p.textContent = o.blurb || 'No description yet.'; tip.appendChild(p);
    if (o.feeds && o.feeds.length) {
      var f = document.createElement('span'); f.className = 'feeds';
      f.textContent = 'Grew from: ' + o.feeds.slice(0, 6).map(function (c) { return trunc(c.text, 40); }).join('; ') + (o.feeds.length > 6 ? ' and ' + (o.feeds.length - 6) + ' more.' : '.');
      tip.appendChild(f);
    }
    if (o.url) {
      tip.appendChild(document.createElement('br'));
      var l = document.createElement('a'); l.href = o.url; l.textContent = 'Open'; tip.appendChild(l);
    }
    tip.hidden = false;
    var sr = stage.getBoundingClientRect(), ar = a.getBoundingClientRect();
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = ar.left - sr.left + ar.width / 2 - tw / 2, y = ar.bottom - sr.top + 6;
    if (y + th > sr.height - 4) y = ar.top - sr.top - th - 6;
    x = Math.max(4, Math.min(sr.width - tw - 4, x)); y = Math.max(4, y);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    if (tooltipFor && tooltipFor.owner && tooltipFor.owner !== owner) hot(tooltipFor.owner.conns, false);
    tooltipFor = { o: o, owner: owner };
    if (owner) hot(owner.conns, true);
  }
  function hideTip() {
    tip.hidden = true;
    if (tooltipFor && tooltipFor.owner) hot(tooltipFor.owner.conns, false);
    tooltipFor = null;
  }
  function bindTip(a, o, owner) {
    a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !dragging) showTip(a, o, owner); });
    a.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') setTimeout(function () { if (!tip.matches(':hover') && tooltipFor && tooltipFor.o === o) hideTip(); }, 150);
    });
    a.addEventListener('focus', function () { showTip(a, o, owner); });
    a.addEventListener('blur', function () { if (tooltipFor && tooltipFor.o === o && !tip.matches(':hover')) hideTip(); });
    a.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); return; }
      if (!o.url) { showTip(a, o, owner); return; }
      if (lastPtr === 'touch' && !(tooltipFor && tooltipFor.o === o)) { e.preventDefault(); showTip(a, o, owner); }
    });
  }
  tip.addEventListener('pointerleave', function () { hideTip(); });

  /* ---------- locked state ---------- */
  function drawLockCover() {
    el('rect', { x: -900, y: GY + 100, width: W + 1800, height: 120, fill: 'url(#fade)' }, gOver);
    el('rect', { x: -900, y: GY + 219, width: W + 1800, height: H + 600, fill: '#000' }, gOver);
  }

  /* ---------- go ---------- */
  drawSky(); drawSoil(); drawDecor(); drawRule();
  if (unlocked) { drawCords(); drawMat(); drawCrystals(); drawTips(); }
  else drawCords();
  drawMushroom();
  var hubLab = addLabel(SITE, CX, GY - 44, 'hub', 19, 0, 0, 42, ['r', 'l']);
  if (!unlocked) drawLockCover();
  addHorizonLabels();
  if (unlocked) {
    cords.forEach(function (c) {
      if (!c.info) return;
      var e = c.info.end;
      addLabel(c.ph.name, e[0], e[1] + 6, 'phy', 14, 1, 0, 10, ['b', 'r', 'l', 't']);
    });
  }

  /* ---------- pan and zoom ---------- */
  var ptrs = {}, startPan = null, startPinch = null;
  function apply() { world.setAttribute('transform', 'translate(' + f1(TX) + ' ' + f1(TY) + ') scale(' + S.toFixed(4) + ')'); }
  function box() { return { w: stage.clientWidth, h: stage.clientHeight }; }
  function bounds() {
    if (unlocked) return { x0: 0, y0: 0, x1: W, y1: H };
    var b = box(), hw = b.w < 560 ? 330 : 700;
    return { x0: CX - hw, y0: 0, x1: CX + hw, y1: GY + 240 };
  }
  function clampPan() {
    var b = box(), bd = bounds(), m = 80;
    var minTX = b.w - bd.x1 * S - m, maxTX = -bd.x0 * S + m;
    TX = minTX > maxTX ? (minTX + maxTX) / 2 : Math.max(minTX, Math.min(maxTX, TX));
    var minTY = b.h - bd.y1 * S - m, maxTY = -bd.y0 * S + m;
    TY = minTY > maxTY ? (minTY + maxTY) / 2 : Math.max(minTY, Math.min(maxTY, TY));
  }
  function fit() {
    var b = box(), bd = bounds(), bw = bd.x1 - bd.x0, bh = bd.y1 - bd.y0;
    fitS = Math.min(b.w / bw, b.h / bh) * 0.98;
    S = fitS;
    TX = b.w / 2 - (bd.x0 + bw / 2) * S;
    TY = b.h / 2 - (bd.y0 + bh / 2) * S;
    if (unlocked && b.w < 560) {
      S = Math.max(fitS, b.w / 900);
      TX = b.w / 2 - CX * S;
      TY = 6 - 20 * S;
    }
    clampPan(); apply(); layoutLabels();
  }
  function zoomAt(px, py, f) {
    var ns = Math.max(fitS * 0.85, Math.min(fitS * 14, S * f)); f = ns / S;
    TX = px - (px - TX) * f; TY = py - (py - TY) * f; S = ns; clampPan(); apply(); scheduleLayout();
  }
  function local(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  svg.addEventListener('pointerdown', function (e) {
    ptrs[e.pointerId] = local(e); lastPtr = e.pointerType; moved = false;
    var ids = Object.keys(ptrs);
    if (ids.length === 1) startPan = { p: local(e), tx: TX, ty: TY };
    if (ids.length === 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      startPinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: S, tx: TX, ty: TY, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
      moved = true;
    }
  });
  window.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) return;
    var p = local(e); ptrs[e.pointerId] = p;
    var ids = Object.keys(ptrs);
    if (ids.length >= 2 && startPinch) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      var ns = Math.max(fitS * 0.85, Math.min(fitS * 14, startPinch.s * d / Math.max(1, startPinch.d)));
      var f = ns / startPinch.s;
      TX = c[0] - (startPinch.c[0] - startPinch.tx) * f; TY = c[1] - (startPinch.c[1] - startPinch.ty) * f; S = ns;
      clampPan(); apply(); hideTip(); scheduleLayout();
    } else if (startPan && ids.length === 1) {
      var dx = p[0] - startPan.p[0], dy = p[1] - startPan.p[1];
      if (!dragging && Math.hypot(dx, dy) > 5) { dragging = true; moved = true; svg.classList.add('drag'); hideTip(); }
      if (dragging) { TX = startPan.tx + dx; TY = startPan.ty + dy; clampPan(); apply(); }
    }
  });
  function endPtr(e) {
    delete ptrs[e.pointerId];
    var n = Object.keys(ptrs).length;
    if (n < 2) startPinch = null;
    if (n === 0) {
      var was = dragging;
      startPan = null; dragging = false; svg.classList.remove('drag');
      setTimeout(function () { moved = false; }, 0);
      if (was) scheduleLayout();
    }
  }
  window.addEventListener('pointerup', endPtr);
  window.addEventListener('pointercancel', endPtr);
  svg.addEventListener('wheel', function (e) {
    e.preventDefault(); var p = local(e); zoomAt(p[0], p[1], Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)));
  }, { passive: false });
  svg.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('a, .crystal')) hideTip(); });
  document.getElementById('zin').addEventListener('click', function () { var b = box(); zoomAt(b.w / 2, b.h / 2, 1.5); });
  document.getElementById('zout').addEventListener('click', function () { var b = box(); zoomAt(b.w / 2, b.h / 2, 1 / 1.5); });
  document.getElementById('zfit').addEventListener('click', fit);
  var rzT = 0;
  window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { clampPan(); apply(); layoutLabels(); }, 100); });

  /* ---------- plain list and lock box ---------- */
  function buildList() {
    var bx = document.getElementById('list');
    function group(title, items) {
      if (!items.length) return;
      var h = document.createElement('h3'); h.textContent = title; bx.appendChild(h);
      var ul = document.createElement('ul');
      items.forEach(function (it) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = it.url; a.textContent = it.name; li.appendChild(a); ul.appendChild(li);
      });
      bx.appendChild(ul);
    }
    PH.forEach(function (p) {
      group(p.name, WORKS.filter(function (w) { return w.phylum === p.id; }).map(function (w) { return { name: w.title, url: workUrl(w) }; }));
    });
    group('Views', VIEWS.map(function (v) { return { name: v, url: '../?view=' + v }; }));
    group('Pages', PAGES.map(function (v) { return { name: v, url: '../' + v + '/' }; }));
  }
  function buildFogBox() {
    var f = document.getElementById('fog'); f.hidden = false;
    var p = document.createElement('p');
    p.textContent = 'The rest of the map stays dark until you have seen every view of the site.';
    f.appendChild(p);
    var left = VIEWS.filter(function (v) { return !NOT_REQUIRED[v] && !seen[v]; });
    if (left.length) {
      var c = document.createElement('p'); c.className = 'unseen'; c.textContent = 'Views you have not seen yet (' + left.length + '):'; f.appendChild(c);
      var ul = document.createElement('ul');
      left.forEach(function (v) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = '../?view=' + v; a.textContent = v; li.appendChild(a); ul.appendChild(li);
      });
      f.appendChild(ul);
    } else {
      var d = document.createElement('p'); d.className = 'unseen'; d.textContent = 'You have seen every view. Open the front page once more and the map should open.'; f.appendChild(d);
    }
  }
  if (!unlocked) { buildFogBox(); document.getElementById('listh').parentNode.hidden = true; }
  else buildList();
  fit();
  window.__tree = {
    unlocked: unlocked, fit: fit, size: [W, H], tips: tips, crystals: crystals, conns: conns, works: WORKS.length,
    splits: crystals.filter(function (c) { return c.m.length > 1; }).length,
    visibleLabels: function () { return labs.filter(function (l) { return !l.t.hasAttribute('display'); }).map(function (l) { return l.t; }); },
    relayout: layoutLabels
  };
})();
