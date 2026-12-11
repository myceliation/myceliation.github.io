/* License: Viral Public License (VPL), see ../LICENSE
   A phylogenetic tree of the site, drawn procedurally as SVG in the manner of
   Ernst Haeckel's hand-drawn trees (public domain). Nothing is placed by hand:
   the layout comes from the data in ../data/hub.js. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#3b2a1a', BARK = '#dcc99f', BARK_D = '#c9b27f';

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
  function wN(n) { return 3 + 4.2 * Math.pow(n, 0.55); }
  function trunc(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }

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

  /* ---------- the data as a tree ---------- */
  var HUB = window.HUB || { phyla: [], works: [], site: {} };

  function workUrl(w) { return /^https?:\/\//i.test(w.url || '') ? w.url : '../?view=encyclopedia'; }
  function leafFor(w) {
    var st = w.status === 'live' ? 'live' : w.status === 'archived' ? 'dead'
      : (w.status === 'planned' || w.status === 'idea') ? 'seed' : 'bud';
    return { type: 'leaf', name: w.title, state: st, url: workUrl(w), blurb: w.blurb || '',
      meta: [w.kind, w.status, w.year].filter(Boolean).join(' · '), key: 'w:' + w.id };
  }
  function build() {
    var rt = { type: 'root', name: (HUB.site && HUB.site.name) || 'myceliation', kids: [] };
    (HUB.phyla || []).forEach(function (ph) {
      var node = { type: 'phylum', name: ph.name, blurb: ph.blurb, kids: [], key: 'p:' + ph.id };
      var byKind = {}, order = [];
      (HUB.works || []).forEach(function (w) {
        if (w.phylum !== ph.id) return;
        if (!byKind[w.kind]) { byKind[w.kind] = { type: 'kind', name: w.kind, kids: [], key: 'k:' + ph.id + w.kind }; order.push(w.kind); }
        byKind[w.kind].kids.push(leafFor(w));
      });
      order.sort();
      order.forEach(function (k) {
        byKind[k].kids.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
        node.kids.push(byKind[k]);
      });
      if (node.kids.length) rt.kids.push(node);
    });
    var clade = { type: 'phylum', name: 'Views and pages', blurb: 'The ways of looking at the front page, and the small pages beside it.', kids: [], key: 'p:views', clade: true };
    var kv = { type: 'kind', name: 'views', kids: [], key: 'k:views' }, kp = { type: 'kind', name: 'pages', kids: [], key: 'k:pages' };
    VIEWS.forEach(function (v) {
      kv.kids.push({ type: 'leaf', name: v, state: 'live', url: '../?view=' + v, blurb: BLURBS[v] || '', meta: 'view', key: 'v:' + v });
    });
    PAGES.forEach(function (v) {
      kp.kids.push({ type: 'leaf', name: v, state: 'live', url: '../' + v + '/', blurb: BLURBS[v] || '', meta: 'page', key: 'g:' + v });
    });
    clade.kids.push(kv, kp);
    rt.kids.push(clade);
    return rt;
  }

  /* ---------- layout ---------- */
  var SP = 31, KGAP = 12, PGAP = 30, GROUND = 1740, H = 1800, MARG = 70;
  var root = build();
  var leaves = [];
  (function count(n) {
    if (n.type === 'leaf') { n.n = 1; leaves.push(n); return 1; }
    n.n = 0; n.kids.forEach(function (k) { n.n += count(k); }); return n.n;
  })(root);

  (function placeX() {
    var x = MARG;
    root.kids.forEach(function (ph, pi) {
      if (pi) x += PGAP;
      ph.kids.forEach(function (kd, ki) {
        if (ki) x += KGAP;
        kd.kids.forEach(function (lf) { lf.x = x; x += SP; });
      });
    });
    root.W = x - SP + MARG;
    function mean(n) {
      if (n.type === 'leaf') return n.x;
      var s = 0; n.kids.forEach(function (k) { s += mean(k); });
      n.x = s / n.kids.length; return n.x;
    }
    mean(root);
  })();
  var W = Math.max(root.W, 600), CX = W / 2;
  (function placeY() {
    var half = W / 2;
    function drop(x) { var u = Math.min(1, Math.abs(x - CX) / half); return u * u; }
    function jit(n, a) { return (rng(hash(n.key || n.name))() - 0.5) * 2 * a; }
    root.y = 1250;
    root.kids.forEach(function (ph) {
      ph.y = 930 + 330 * drop(ph.x) + jit(ph, 40);
      ph.kids.forEach(function (kd) {
        kd.y = Math.min(ph.y - 150, 600 + 330 * drop(kd.x) + jit(kd, 50));
        kd.kids.forEach(function (lf) {
          lf.y = Math.min(kd.y - 130, 300 + 330 * drop(lf.x) + 70 * rng(hash(lf.key))());
        });
      });
    });
  })();
  var topY = 1e9; leaves.forEach(function (l) { if (l.y < topY) topY = l.y; });

  /* ---------- svg scaffolding ---------- */
  var svg = document.getElementById('svg'), stage = document.getElementById('stage');
  var defs = el('defs', null, svg);
  var ff = el('filter', { id: 'fogf', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  el('feColorMatrix', { type: 'saturate', values: '0' }, ff);
  el('feGaussianBlur', { stdDeviation: '2.2' }, ff);
  var rg = el('radialGradient', { id: 'puff' }, defs);
  el('stop', { offset: '0', 'stop-color': '#c4c1ba', 'stop-opacity': '.95' }, rg);
  el('stop', { offset: '1', 'stop-color': '#c4c1ba', 'stop-opacity': '0' }, rg);
  var world = el('g', { id: 'world' }, svg);
  var gGround = el('g', null, world), gBranch = el('g', null, world), gHatch = el('g', null, world),
    gTwig = el('g', null, world), gLeaf = el('g', null, world), gLbl = el('g', null, world);

  /* ---------- branches ---------- */
  function bez(p0, p1, p2, p3, t) {
    var u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
  }
  function pstr(pts) { return 'M' + pts.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L'); }
  /* Draws one tapering, wobbling limb. Returns sample info for labels and leaves. */
  function limb(p0, p3, w0, w1, key, layer, o) {
    o = o || {};
    var r = rng(hash(key)), dx = p3[0] - p0[0], dy = Math.abs(p0[1] - p3[1]);
    var p1 = o.p1 || [p0[0] + dx * (0.55 + 0.25 * r()), p0[1] - dy * (0.02 + 0.12 * r())];
    var p2 = o.p2 || [p3[0] - dx * 0.05 * (r() - 0.3), p3[1] + dy * (0.38 + 0.15 * r())];
    var len = Math.sqrt(dx * dx + dy * dy) * 1.1, n = Math.max(6, Math.ceil(len / 6));
    var ph1 = r() * 6.28, ph2 = r() * 6.28, ph3 = r() * 6.28, amp = Math.min(11, 0.15 * Math.max(w0, w1) + 1.8);
    var L = [], R = [], C = [], T = [], WW = [], i, t;
    for (i = 0; i <= n; i++) {
      t = i / n;
      var c = bez(p0, p1, p2, p3, t), c2 = bez(p0, p1, p2, p3, Math.min(1, t + 0.01)), c1 = bez(p0, p1, p2, p3, Math.max(0, t - 0.01));
      var tx = c2[0] - c1[0], ty = c2[1] - c1[1], tl = Math.sqrt(tx * tx + ty * ty) || 1;
      tx /= tl; ty /= tl;
      var nx = -ty, ny = tx, env = Math.sin(Math.PI * Math.min(1, t * 1.15));
      var wob = amp * env * (Math.sin(t * 9 + ph1) * 0.7 + Math.sin(t * 21 + ph2) * 0.3);
      var w = (w1 + (w0 - w1) * Math.pow(1 - t, 1.15)) * (1 + 0.1 * Math.sin(t * 13 + ph2) + 0.06 * Math.sin(t * 31 + ph3));
      c = [c[0] + nx * wob, c[1] + ny * wob];
      C.push(c); T.push([tx, ty]); WW.push(w);
      L.push([c[0] + nx * w / 2, c[1] + ny * w / 2]); R.push([c[0] - nx * w / 2, c[1] - ny * w / 2]);
    }
    var rev = R.slice().reverse();
    el('path', { d: pstr(L) + 'L' + rev.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L') + 'Z', fill: o.fill || BARK, stroke: 'none' }, layer);
    var sw = Math.max(1, Math.min(1.8, 0.7 + w0 / 40));
    el('path', { d: pstr(L), fill: 'none', stroke: INK, 'stroke-width': f1(sw), 'stroke-linejoin': 'round' }, layer);
    el('path', { d: pstr(R), fill: 'none', stroke: INK, 'stroke-width': f1(sw), 'stroke-linejoin': 'round' }, layer);
    if (w0 > 7 && !o.nohatch) {
      var d = '';
      for (i = 1; i < n; i++) {
        var wv = WW[i], a = R[i], tx2 = T[i][0], ty2 = T[i][1], nx2 = -ty2, ny2 = tx2;
        var k = 0.55 * wv * (0.6 + 0.8 * r());
        d += 'M' + f1(a[0]) + ' ' + f1(a[1]) + 'l' + f1(nx2 * k + tx2 * 3) + ' ' + f1(ny2 * k + ty2 * 3);
        if (wv > 12 && i % 2 === 0) {
          var b = C[i], k2 = 0.2 * wv * r();
          d += 'M' + f1(b[0] + nx2 * wv * 0.1) + ' ' + f1(b[1] + ny2 * wv * 0.1) + 'l' + f1(tx2 * 4 + nx2 * k2 * 0.3) + ' ' + f1(ty2 * 4 + ny2 * k2 * 0.3);
        }
      }
      el('path', { d: d, fill: 'none', stroke: INK, 'stroke-width': '0.7', 'stroke-opacity': '0.6', 'stroke-linecap': 'round' }, gHatch);
      var nk = w0 > 24 ? 3 : w0 > 12 ? 1 : 0, q;
      for (q = 0; q < nk; q++) {
        var ki = Math.max(2, Math.min(n - 2, Math.floor(n * (0.2 + 0.6 * r())))), kc = C[ki], kw = WW[ki];
        var sd = r() < 0.5 ? -1 : 1, kx = kc[0] - T[ki][1] * sd * kw * 0.12, ky = kc[1] + T[ki][0] * sd * kw * 0.12;
        var ang = Math.atan2(T[ki][1], T[ki][0]) * 57.3, rot = 'rotate(' + f1(ang) + ' ' + f1(kx) + ' ' + f1(ky) + ')';
        el('ellipse', { cx: f1(kx), cy: f1(ky), rx: f1(kw * 0.2), ry: f1(kw * 0.12), transform: rot, fill: BARK_D, stroke: INK, 'stroke-width': '0.8' }, gHatch);
        el('ellipse', { cx: f1(kx), cy: f1(ky), rx: f1(kw * 0.1), ry: f1(kw * 0.05), transform: rot, fill: 'none', stroke: INK, 'stroke-width': '0.6' }, gHatch);
      }
      var ns = w0 > 24 ? 6 : w0 > 12 ? 2 : 0;
      for (q = 0; q < ns; q++) {
        var si = Math.floor(n * (0.15 + 0.7 * r())), sc = C[si], sdr = r() < 0.5 ? -1 : 1;
        var ln = 18 + r() * 34, ang2 = Math.atan2(T[si][1], T[si][0]) + sdr * (0.6 + r() * 0.5);
        var ex = sc[0] + Math.cos(ang2) * ln, ey = sc[1] + Math.sin(ang2) * ln, mx = (sc[0] + ex) / 2 + (r() - 0.5) * 8, my = (sc[1] + ey) / 2 + (r() - 0.5) * 8;
        var fx = mx + Math.cos(ang2 + sdr * 0.7) * ln * 0.45, fy = my + Math.sin(ang2 + sdr * 0.7) * ln * 0.45;
        el('path', { d: 'M' + f1(sc[0]) + ' ' + f1(sc[1]) + 'Q' + f1(mx) + ' ' + f1(my) + ' ' + f1(ex) + ' ' + f1(ey) + 'M' + f1(mx) + ' ' + f1(my) + 'L' + f1(fx) + ' ' + f1(fy),
          fill: 'none', stroke: INK, 'stroke-width': f1(Math.min(1.8, Math.max(1.1, w0 * 0.04))), 'stroke-linecap': 'round' }, gTwig);
      }
    }
    var mi = Math.floor(n * (o.lt || 0.5));
    return { mid: C[mi], tan: T[mi], w: WW[mi], end: C[n], endT: T[n], C: C, T: T, WW: WW, n: n };
  }

  /* ---------- leaves ---------- */
  var LEAF_FILL = ['#98a45f', '#8f9a5c', '#a3ac68', '#86955a'];
  function leafShape(g, state, key) {
    var r = rng(hash(key));
    if (state === 'live') {
      var fill = LEAF_FILL[Math.floor(r() * LEAF_FILL.length)];
      el('path', { d: 'M0 0C-8 -5 -8 -14 0 -21C8 -14 8 -5 0 0Z', fill: fill, stroke: INK, 'stroke-width': '1.1', 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M0 0L0 -18M0 -6L-4 -10M0 -6L4 -10M0 -11L-3.5 -14.5M0 -11L3.5 -14.5', fill: 'none', stroke: INK, 'stroke-width': '0.6', 'stroke-opacity': '.75' }, g);
    } else if (state === 'bud') {
      el('path', { d: 'M0 0C-5 -4 -5 -10 0 -15C5 -10 5 -4 0 0Z', fill: '#c9987a', stroke: INK, 'stroke-width': '1.1' }, g);
      el('path', { d: 'M0 0C-6 -1 -7 -6 -4 -9M0 0C6 -1 7 -6 4 -9M0 -2L0 -12', fill: 'none', stroke: INK, 'stroke-width': '0.7' }, g);
    } else if (state === 'seed') {
      el('path', { d: 'M0 0L0 -3', stroke: INK, 'stroke-width': '1', fill: 'none' }, g);
      el('ellipse', { cx: 0, cy: -9, rx: 4.2, ry: 6, fill: '#d6b566', stroke: INK, 'stroke-width': '1.1' }, g);
      el('path', { d: 'M-4 -11C-1 -9 1 -9 4 -11M-3.5 -7C-1 -5.5 1 -5.5 3.5 -7', fill: 'none', stroke: INK, 'stroke-width': '0.6' }, g);
    } else {
      el('path', { d: 'M0 0L0 -11L-5 -19M0 -8L5 -13M0 -11L1.5 -21M-5 -19L-8 -20', fill: 'none', stroke: '#6b5a47', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      el('path', { d: 'M1.5 -21L3 -23M5 -13L8 -14', fill: 'none', stroke: INK, 'stroke-width': '0.8' }, g);
    }
  }

  /* ---------- labels ---------- */
  var labelRecords = [], placed = [];
  function hit(r) {
    for (var i = 0; i < placed.length; i++) {
      var q = placed[i];
      if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0.5 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0.5) return true;
    }
    return false;
  }
  /* Writes a name beside a limb, trying other spots along it until it clears the other labels. */
  function sideLabel(info, text, cls, offset, lt0) {
    var tries = [lt0, 0.3, 0.6, 0.2, 0.7, 0.4, 0.5, 0.15, 0.8], best = null;
    var t = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'lbl ' + cls }, gLbl);
    t.textContent = text;
    for (var s = 0; s < 2 && !best; s++) {
      for (var i = 0; i < tries.length; i++) {
        var k = Math.max(1, Math.min(info.n - 1, Math.floor(info.n * tries[i])));
        var tan = info.T[k], mid = info.C[k], w = info.WW[k];
        var ang = Math.atan2(tan[1], tan[0]) * 180 / Math.PI;
        if (ang > 90) ang -= 180; else if (ang < -90) ang += 180;
        var nx = -tan[1], ny = tan[0], side = (mid[0] >= CX ? 1 : -1) * (s ? -1 : 1);
        if (nx * side < 0) { nx = -nx; ny = -ny; }
        var d = w / 2 + offset, x = mid[0] + nx * d, y = mid[1] + ny * d;
        t.setAttribute('x', f1(x)); t.setAttribute('y', f1(y));
        t.setAttribute('transform', 'rotate(' + f1(ang) + ' ' + f1(x) + ' ' + f1(y) + ')');
        var rc = t.getBoundingClientRect();
        if (!hit(rc)) { best = rc; break; }
      }
    }
    if (!best) best = t.getBoundingClientRect();
    placed.push(best);
    labelRecords.push(t);
    return t;
  }

  /* ---------- tooltip ---------- */
  var tip = document.getElementById('tip'), lastPtr = 'mouse', tooltipFor = null;
  var S = 1, TX = 0, TY = 0, fitS = 1, dragging = false, moved = false;
  function showTip(a, lf) {
    tip.innerHTML = '';
    var b = document.createElement('b'); b.textContent = lf.name; tip.appendChild(b);
    var m = document.createElement('span'); m.className = 'meta'; m.textContent = lf.meta; tip.appendChild(m);
    var p = document.createElement('span'); p.textContent = lf.blurb || 'No description yet.'; tip.appendChild(p);
    tip.appendChild(document.createElement('br'));
    var l = document.createElement('a'); l.href = lf.url; l.textContent = 'Open'; tip.appendChild(l);
    tip.hidden = false;
    var sr = stage.getBoundingClientRect(), ar = a.getBoundingClientRect();
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = ar.left - sr.left + ar.width / 2 - tw / 2, y = ar.bottom - sr.top + 6;
    if (y + th > sr.height - 4) y = ar.top - sr.top - th - 6;
    x = Math.max(4, Math.min(sr.width - tw - 4, x)); y = Math.max(4, y);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tooltipFor = lf;
  }
  function hideTip() { tip.hidden = true; tooltipFor = null; }
  function bindLeaf(a, lf) {
    a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !dragging) showTip(a, lf); });
    a.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') setTimeout(function () { if (!tip.matches(':hover') && tooltipFor === lf) hideTip(); }, 150);
    });
    a.addEventListener('focus', function () { showTip(a, lf); });
    a.addEventListener('blur', function () { if (tooltipFor === lf && !tip.matches(':hover')) hideTip(); });
    a.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); return; }
      if (lastPtr === 'touch' && tooltipFor !== lf) { e.preventDefault(); showTip(a, lf); }
    });
  }
  tip.addEventListener('pointerleave', function () { hideTip(); });

  /* ---------- draw ---------- */
  var trunkTop = [CX + 6, root.y], trunkBase = [CX, GROUND];
  var wRoot = wN(root.n);
  function drawGround() {
    var d = '', r = rng(7), i;
    for (i = 0; i < 70; i++) {
      var x = CX - 360 + r() * 720, y = GROUND + 2 + r() * 38, l = 10 + r() * 36 * (1 - Math.abs(x - CX) / 420);
      if (l > 4) d += 'M' + f1(x) + ' ' + f1(y) + 'l' + f1(l) + ' ' + f1(r() * 2 - 1);
    }
    el('path', { d: d, fill: 'none', stroke: INK, 'stroke-width': '0.8', 'stroke-opacity': '.55', 'stroke-linecap': 'round' }, gGround);
    el('path', { d: 'M' + (CX - 380) + ' ' + GROUND + 'Q' + CX + ' ' + (GROUND - 6) + ' ' + (CX + 380) + ' ' + GROUND, fill: 'none', stroke: INK, 'stroke-width': '1.2' }, gGround);
    for (i = -3; i <= 3; i++) {
      if (!i) continue;
      var s = i < 0 ? -1 : 1, m = Math.abs(i);
      limb([CX + s * 6, GROUND - 40], [CX + s * (70 + m * 55), GROUND + 6 + m * 4], wRoot * 0.3, 4, 'root' + i, gBranch, { p1: [CX + s * 30, GROUND - 25], p2: [CX + s * (40 + m * 30), GROUND - 8] });
    }
  }

  function drawTree() {
    drawGround();
    limb(trunkBase, trunkTop, wRoot * 1.3, wRoot * 0.95, 'trunk', gBranch, { p1: [CX - 22, 1560], p2: [CX + 26, 1420] });
    var kids = root.kids.slice().sort(function (a, b) { return Math.abs(a.x - CX) - Math.abs(b.x - CX); });
    kids.forEach(function (ph, rank) {
      var sgn = ph.x >= CX ? 1 : -1, ya = 1290 + rank * 52, p0 = [CX + sgn * 4, ya];
      var w = wN(ph.n);
      ph.info = limb(p0, [ph.x, ph.y], w * 1.12, w * 0.92, ph.key, gBranch, { lt: 0.45 });
    });
    if (!unlocked) return;
    root.kids.forEach(function (ph) {
      sideLabel(ph.info, ph.name, 'phy', 12, 0.45);
      ph.kids.forEach(function (kd) {
        var w = wN(kd.n);
        var ki = limb([ph.x, ph.y], [kd.x, kd.y], w * 1.1, w * 0.9, kd.key, gBranch, { lt: 0.42 });
        sideLabel(ki, kd.name, 'kind', 8, 0.42);
        kd.kids.forEach(function (lf) {
          var li = limb([kd.x, kd.y], [lf.x, lf.y], 4.4, 2.2, lf.key, gTwig, { nohatch: true });
          var ang = Math.atan2(li.endT[0], -li.endT[1]) * 180 / Math.PI;
          var a = el('a', { class: 'leaf', transform: 'translate(' + f1(li.end[0]) + ' ' + f1(li.end[1]) + ')', 'aria-label': lf.name + (lf.meta ? ', ' + lf.meta : '') }, gLeaf);
          a.setAttribute('href', lf.url);
          el('circle', { class: 'halo', cx: 0, cy: -10, r: 15 }, a);
          var g = el('g', { transform: 'rotate(' + f1(Math.max(-35, Math.min(35, ang))) + ')' }, a);
          leafShape(g, lf.state, lf.key);
          el('circle', { cx: 0, cy: -10, r: 14, fill: 'transparent' }, a);
          var tx = el('text', { class: 'lbl leaf', transform: 'translate(4 -27) rotate(-90)' }, a);
          tx.textContent = trunc(lf.name, 26);
          labelRecords.push(tx);
          lf.el = a;
          bindLeaf(a, lf);
        });
      });
    });
    var rl = el('text', { x: CX, y: GROUND + 34, 'text-anchor': 'middle', class: 'lbl root' }, gLbl);
    rl.textContent = root.name;
  }

  function drawFog() {
    var gp = el('g', { id: 'fogpuffs' }, world);
    root.kids.forEach(function (ph) {
      el('ellipse', { cx: f1(ph.x), cy: f1(ph.y - 20), rx: 90, ry: 70, fill: 'url(#puff)' }, gp);
    });
    el('ellipse', { cx: CX, cy: 1100, rx: W * 0.42, ry: 260, fill: 'url(#puff)', opacity: '.45' }, gp);
    var rl = el('text', { x: CX, y: GROUND + 34, 'text-anchor': 'middle', class: 'lbl root fogt' }, gLbl);
    rl.textContent = root.name;
  }

  /* ---------- pan and zoom ---------- */
  var ptrs = {}, startPan = null, startPinch = null;
  function apply() { world.setAttribute('transform', 'translate(' + f1(TX) + ' ' + f1(TY) + ') scale(' + S.toFixed(4) + ')'); }
  function box() { return { w: stage.clientWidth, h: stage.clientHeight }; }
  function bounds() {
    return unlocked ? { x0: 0, y0: topY - 210, x1: W, y1: H } : { x0: 0, y0: 800, x1: W, y1: H };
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
    fitS = Math.min(b.w / bw, b.h / bh) * 0.97;
    S = fitS;
    TX = b.w / 2 - (bd.x0 + bw / 2) * S;
    TY = b.h - (bd.y1 + 6) * S;
    if (unlocked && b.w < 560) {
      S = Math.max(fitS, b.w / 800);
      TX = b.w / 2 - CX * S;
      TY = b.h * 0.5 - (topY + 500) * S;
    }
    clampPan(); apply();
  }
  function zoomAt(px, py, f) {
    var ns = Math.max(fitS * 0.85, Math.min(fitS * 14, S * f)); f = ns / S;
    TX = px - (px - TX) * f; TY = py - (py - TY) * f; S = ns; clampPan(); apply();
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
      clampPan(); apply(); hideTip();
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
      startPan = null; dragging = false; svg.classList.remove('drag');
      setTimeout(function () { moved = false; }, 0);
    }
  }
  window.addEventListener('pointerup', endPtr);
  window.addEventListener('pointercancel', endPtr);
  svg.addEventListener('wheel', function (e) {
    e.preventDefault(); var p = local(e); zoomAt(p[0], p[1], Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)));
  }, { passive: false });
  svg.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('a')) hideTip(); });
  document.getElementById('zin').addEventListener('click', function () { var b = box(); zoomAt(b.w / 2, b.h / 2, 1.5); });
  document.getElementById('zout').addEventListener('click', function () { var b = box(); zoomAt(b.w / 2, b.h / 2, 1 / 1.5); });
  document.getElementById('zfit').addEventListener('click', fit);
  var rzT = 0;
  window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { clampPan(); apply(); }, 100); });

  /* ---------- plain list and fog box ---------- */
  function buildList() {
    var bx = document.getElementById('list');
    root.kids.forEach(function (ph) {
      var h = document.createElement('h3'); h.textContent = ph.name; bx.appendChild(h);
      ph.kids.forEach(function (kd) {
        var ul = document.createElement('ul');
        kd.kids.forEach(function (lf) {
          var li = document.createElement('li'), a = document.createElement('a');
          a.href = lf.url; a.textContent = lf.name; li.appendChild(a); ul.appendChild(li);
        });
        bx.appendChild(ul);
      });
    });
  }
  function buildFogBox() {
    var f = document.getElementById('fog'); f.hidden = false;
    var p = document.createElement('p');
    p.textContent = 'This tree grows as you explore. Visit every view of the site to see all of it.';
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
      var d = document.createElement('p'); d.className = 'unseen'; d.textContent = 'You have seen every view. Open the front page once more and the tree should wake.'; f.appendChild(d);
    }
  }

  /* ---------- go ---------- */
  drawTree();
  if (!unlocked) {
    gBranch.setAttribute('filter', 'url(#fogf)'); gBranch.setAttribute('opacity', '.62');
    gHatch.setAttribute('filter', 'url(#fogf)'); gHatch.setAttribute('opacity', '.5');
    gTwig.setAttribute('filter', 'url(#fogf)'); gTwig.setAttribute('opacity', '.5');
    gGround.setAttribute('opacity', '.5');
    drawFog(); buildFogBox();
    document.getElementById('listh').parentNode.hidden = true;
  } else { buildList(); }
  fit();
  window.__tree = { unlocked: unlocked, labels: labelRecords, leaves: leaves, fit: fit, size: [W, H] };
})();
