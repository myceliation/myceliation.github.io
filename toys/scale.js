/* License: VPL (Viral Public License) - see ../LICENSE */
(function () {
'use strict';

var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- tiny pixel drawing kit on a 64 x 40 canvas ---------- */
function kit(cv) {
  var c = cv.getContext('2d');
  var k = {
    bg: function (col) { c.fillStyle = col; c.fillRect(0, 0, 64, 40); },
    r: function (x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    p: function (x, y, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); },
    e: function (cx, cy, rx, ry, col, top) {          /* filled ellipse; top = upper half only */
      c.fillStyle = col;
      for (var y = -ry; y <= (top ? 0 : ry); y++) for (var x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) c.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
      }
    },
    l: function (x0, y0, x1, y1, col, w) {
      var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; c.fillStyle = col;
      for (var i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w || 1, w || 1);
    }
  };
  return k;
}
function rng(seed) { var s = seed; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function human(g, x, base, h) {      /* simple person, h pixels tall */
  var hd = Math.max(1, Math.round(h * 0.14));
  g.r(x - Math.max(1, hd / 2), base - h, Math.max(1, hd), hd, '#3a2a1a');
  g.r(x - 1, base - h + hd, Math.max(2, h * 0.14), Math.round(h * 0.4), '#2a4a6a');
  g.r(x - 1, base - Math.round(h * 0.46), 1, Math.round(h * 0.46), '#2a2a2a');
  g.r(x, base - Math.round(h * 0.46), 1, Math.round(h * 0.46), '#2a2a2a');
}
function ground(g, y, col) { g.r(0, y, 64, 40 - y, col || '#5b4330'); }

/* ---------- entries ---------- */
var E = [
  { name: 'A gut bacterium', size: 2e-6, text: 'about 2 micrometres long', cmp: true,
    fact: 'A common gut bacterium, shown for comparison. Fungal spores are mostly a little bigger than this.',
    draw: function (g) { g.bg('#e8e1d0'); g.e(30, 20, 13, 5, '#4a6a30'); g.e(30, 20, 11, 3, '#7a9a50');
      for (var i = 0; i < 14; i++) g.p(44 + i, 20 + Math.round(2.5 * Math.sin(i / 1.6)), '#4a6a30'); } },
  { name: 'A hypha', size: 5e-6, text: 'usually 2 to 10 micrometres wide',
    fact: 'A hypha is one thread of a fungus. It grows from its tip and can branch. A mass of hyphae is called a mycelium.',
    draw: function (g) { g.bg('#5b4330'); g.r(2, 17, 58, 7, '#8a7a5a'); g.r(2, 18, 58, 5, '#efe6c8');
      g.r(34, 4, 7, 14, '#8a7a5a'); g.r(35, 4, 5, 15, '#efe6c8'); g.r(18, 17, 1, 7, '#8a7a5a'); g.r(46, 17, 1, 7, '#8a7a5a');
      g.r(34, 9, 7, 1, '#8a7a5a'); g.e(60, 20, 3, 3, '#efe6c8'); } },
  { name: 'A mushroom spore', size: 6.5e-6, text: 'about 5 to 8 micrometres long (button mushroom)',
    fact: 'A mushroom drops enormous numbers of spores. Each is far too small to see, and can grow into a hypha if it lands somewhere damp with food.',
    draw: function (g) { g.bg('#e8e1d0'); g.e(32, 20, 10, 7, '#5a3a1a'); g.e(32, 20, 9, 6, '#8a5a2e'); g.e(29, 18, 4, 2, '#b98a54'); g.r(41, 22, 3, 2, '#5a3a1a'); } },
  { name: 'A baker’s yeast cell', size: 7.5e-6, text: 'about 5 to 10 micrometres across',
    fact: 'Yeast is a single-celled fungus. It makes new cells by budding: a small bulge grows on the side and then pinches off. It is the yeast in bread and beer.',
    draw: function (g) { g.bg('#e8e1d0'); g.e(27, 23, 11, 11, '#8a7a4a'); g.e(27, 23, 10, 10, '#d9c892'); g.e(26, 20, 4, 4, '#efe3b4');
      g.e(41, 14, 6, 6, '#8a7a4a'); g.e(41, 14, 5, 5, '#d9c892'); } },
  { name: 'A human hair', size: 7e-5, text: 'about 0.07 mm wide, and it varies a lot', cmp: true,
    fact: 'Shown for comparison. A hypha is far thinner than a hair, so a mould is made of threads you cannot pick out one by one. In the picture the hypha is the thin pale line.',
    draw: function (g) { g.bg('#e8e1d0'); g.r(25, 0, 14, 40, '#2a1c10'); g.r(27, 0, 3, 40, '#4a3420'); g.r(35, 0, 2, 40, '#1a1008');
      for (var y = 2; y < 40; y += 6) g.r(25, y, 14, 1, '#3a2a18'); g.l(4, 36, 60, 6, '#f6efd2', 1); } },
  { name: 'Bootlace cords', size: 3e-3, text: 'a few millimetres thick (honey fungus)',
    fact: 'Honey fungus (Armillaria) grows black cords called rhizomorphs through soil and under bark. They carry it from one piece of dead or living wood to the next.',
    draw: function (g) { g.bg('#5b4330'); var r = rng(4); for (var i = 0; i < 40; i++) g.p(r() * 64, r() * 40, r() < .5 ? '#7a5a3e' : '#46321f');
      g.l(0, 31, 30, 22, '#14100a', 3); g.l(30, 22, 64, 11, '#14100a', 3); g.l(30, 22, 44, 38, '#14100a', 2); g.l(18, 26, 26, 4, '#14100a', 2); g.l(48, 14, 56, 2, '#14100a', 2); } },
  { name: 'A mould colony on bread', size: 3e-2, text: 'a few centimetres across',
    fact: 'The fuzz you see is mostly spore-making structures. The feeding threads grow down into the bread, where you cannot see them.',
    draw: function (g) { g.bg('#cdbfa0'); g.r(12, 4, 40, 32, '#9a6a2a'); g.r(14, 6, 36, 28, '#e8c888'); var r = rng(9);
      for (var i = 0; i < 160; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * 12; g.p(31 + Math.cos(a) * d * 1.2, 20 + Math.sin(a) * d, ['#5a9a4a', '#3c7a38', '#bcd9a0', '#7ab46a'][Math.floor(r() * 4)]); } } },
  { name: 'Turkey tail', size: 4e-2, text: 'a few centimetres across',
    fact: 'A thin, shelf-shaped fungus that grows on dead wood and breaks it down. Its coloured bands look like a turkey’s tail.',
    draw: function (g) { g.bg('#cfd8c8'); g.r(0, 30, 64, 10, '#4a3322'); g.r(0, 30, 64, 2, '#6a4a30');
      var cols = ['#5a4a3a', '#b08a5a', '#e8e0d0', '#3a6a7a', '#8a5a3a', '#d8c8a0']; for (var i = 0; i < 12; i++) g.e(32, 31, 24 - i * 2, 20 - i * 1.6, cols[i % cols.length], true); } },
  { name: 'A button mushroom', size: 7.5e-2, text: 'cap usually 5 to 10 cm across',
    fact: 'The mushroom is only the fruiting body, made to spread spores. Most of the fungus is mycelium in the compost or soil beneath.',
    draw: function (g) { g.bg('#cfd8c8'); ground(g, 34, '#5b4330'); g.r(27, 18, 10, 16, '#d6cdb6'); g.r(29, 18, 6, 16, '#e8e0cc'); g.e(32, 19, 16, 11, '#e8dfcc', true); g.e(32, 19, 14, 9, '#f6f0e2', true); g.r(18, 19, 28, 2, '#a98a78'); } },
  { name: 'A fly agaric', size: 1.2e-1, text: 'cap often about 8 to 20 cm across',
    fact: 'The red-and-white toadstool of picture books. It is poisonous. It lives in partnership with tree roots, trading minerals for sugar.',
    draw: function (g) { g.bg('#cfd8c8'); ground(g, 35, '#4a6a30'); g.r(27, 17, 10, 19, '#e8e2d2'); g.r(24, 25, 16, 2, '#cfc8b4'); g.e(32, 19, 20, 14, '#8a1a16', true); g.e(32, 19, 19, 13, '#c4322a', true);
      [[22, 10], [32, 7], [41, 11], [27, 14], [37, 15], [17, 15], [47, 16]].forEach(function (p) { g.r(p[0], p[1], 3, 2, '#f6f0e2'); }); g.r(14, 19, 36, 1, '#e8e2d2'); } },
  { name: 'A giant puffball', size: 5e-1, text: 'can reach 50 cm or more across',
    fact: 'A large puffball can release trillions of spores. When it is ripe, a raindrop or a footstep puffs them out in a cloud.',
    draw: function (g) { g.bg('#cfd8c8'); ground(g, 35, '#4a6a30'); g.e(32, 22, 20, 14, '#cfc8b4'); g.e(32, 21, 19, 13, '#efe9dc'); g.e(26, 15, 8, 5, '#fbf8f0');
      for (var x = 2; x < 62; x += 3) g.r(x, 33, 1, 3, '#5a8a3a'); } },
  { name: 'An adult person', size: 1.7, text: 'about 1.5 to 1.9 m tall', cmp: true,
    fact: 'Shown for comparison. From here on the entries are bigger than you are.',
    draw: function (g) { g.bg('#cfd8c8'); ground(g, 36, '#4a6a30'); human(g, 32, 36, 32); } },
  { name: 'A fairy ring', size: 5, text: 'often a few metres across',
    fact: 'A fungus in the grass spreads outward from a centre point and uses up what is inside, so the living edge becomes a ring. Mushrooms or darker, greener grass often show where that edge is.',
    draw: function (g) { g.bg('#6a9a4a'); var r = rng(3); for (var i = 0; i < 90; i++) g.p(r() * 64, r() * 40, r() < .5 ? '#5a8a3a' : '#7aaa5a');
      for (var a = 0; a < 6.283; a += 0.1) { g.p(32 + Math.cos(a) * 22, 20 + Math.sin(a) * 14, '#3c6a28'); g.p(32 + Math.cos(a) * 23, 20 + Math.sin(a) * 15, '#4a7a30'); }
      for (var b = 0; b < 6.283; b += 0.45) g.r(32 + Math.cos(b) * 22.5, 20 + Math.sin(b) * 14.5, 2, 2, '#efe6c8'); } },
  { name: 'Prototaxites', size: 8, text: 'up to about 8 m tall (fossil)',
    fact: 'A fossil trunk-like organism from around 400 million years ago, when land plants were small. People still argue about what it was; it has often been called a giant fungus. A person is drawn beside it.',
    draw: function (g) { g.bg('#d8d2b8'); ground(g, 36, '#8a7a5a'); g.r(22, 3, 12, 33, '#6a5a3a'); g.r(24, 3, 8, 33, '#8a7a52');
      for (var y = 5; y < 36; y += 4) g.r(22, y, 12, 1, '#5a4a2e'); g.r(24, 3, 3, 33, '#a8966a'); human(g, 46, 36, 7); } },
  { name: 'A blue whale', size: 30, text: 'up to about 30 m long', cmp: true,
    fact: 'Shown for comparison. The biggest animal alive is tiny next to the biggest fungus.',
    draw: function (g) { g.bg('#2a5a8a'); g.r(0, 0, 64, 5, '#8abada'); g.e(30, 22, 25, 8, '#5a7a9a'); g.e(30, 24, 25, 5, '#9ab4ca'); g.l(54, 20, 62, 12, '#5a7a9a', 3); g.l(55, 22, 63, 28, '#5a7a9a', 3); g.p(12, 19, '#0a1a2a'); g.l(10, 26, 24, 27, '#6a8aaa'); } },
  { name: 'A football pitch', size: 105, text: 'about 100 m long', cmp: true,
    fact: 'Shown for comparison. Pitch sizes vary a little, but about 100 m is typical.',
    draw: function (g) { g.bg('#3a7a30'); for (var x = 0; x < 64; x += 8) g.r(x, 0, 4, 40, '#438a38'); g.r(3, 3, 58, 1, '#f4f4f4'); g.r(3, 36, 58, 1, '#f4f4f4'); g.r(3, 3, 1, 34, '#f4f4f4'); g.r(60, 3, 1, 34, '#f4f4f4'); g.r(31, 3, 1, 34, '#f4f4f4');
      g.e(32, 20, 6, 6, '#f4f4f4'); g.e(32, 20, 5, 5, '#3f8434'); g.r(3, 12, 8, 1, '#f4f4f4'); g.r(3, 27, 8, 1, '#f4f4f4'); g.r(10, 12, 1, 16, '#f4f4f4'); g.r(53, 12, 8, 1, '#f4f4f4'); g.r(53, 27, 8, 1, '#f4f4f4'); g.r(53, 12, 1, 16, '#f4f4f4'); } },
  { name: 'A coast redwood', size: 116, text: 'the tallest known is about 116 m',
    fact: 'Shown for comparison, and it is a living thing that fungi work with and on: its roots meet fungal partners, and fungi also break down its fallen wood.',
    draw: function (g) { g.bg('#cfe0ea'); ground(g, 36, '#4a3322'); g.r(29, 4, 6, 32, '#7a4a2a'); g.r(30, 4, 2, 32, '#9a6a3e');
      for (var y = 6; y < 34; y += 3) { var w = 3 + Math.floor((y - 6) / 4); g.r(32 - w - 2, y, w + 2, 2, '#2a5a2a'); g.r(33, y + 1, w + 2, 2, '#2e6a2e'); g.r(32 - w, y - 1, 2, 1, '#3c7a3c'); }
      g.r(31, 1, 2, 4, '#2a5a2a'); g.r(44, 31, 1, 5, '#3a2a1a'); g.r(44, 29, 1, 2, '#3a2a1a'); } },
  { name: 'The Oregon honey fungus', size: 3500, text: 'about 9.6 square km (3.7 square miles) of area; as a circle it would be about 3.5 km across',
    fact: 'An Armillaria in the Blue Mountains of Oregon is the largest known single fungus by area. Most of it is underground, and it kills trees by rotting their roots. Estimates of its age run from about 2,000 to 8,000 years.',
    draw: function (g) { g.bg('#3a5a2e'); var r = rng(12); for (var i = 0; i < 160; i++) g.p(r() * 64, r() * 40, ['#2e4a24', '#4a6e3a', '#26401e'][Math.floor(r() * 3)]);
      [[30, 20, 12], [20, 24, 8], [40, 14, 8], [44, 26, 7], [24, 10, 6], [36, 31, 6], [12, 17, 4], [52, 20, 4]].forEach(function (d) { g.e(d[0], d[1], d[2] * 1.2, d[2] * 0.8, '#b0803a'); });
      for (var j = 0; j < 90; j++) { var x = 8 + r() * 48, y = 8 + r() * 26; g.p(x, y, r() < .5 ? '#d8b060' : '#8a5a22'); } } }
];
E.sort(function (a, b) { return a.size - b.size; });

/* ---------- build the page ---------- */
var list = document.getElementById('list');
var ruler = document.getElementById('ruler');
var here = document.getElementById('here');
var LO = -6, SPAN = 10;               /* 1 micrometre to 10 km */
function frac(m) { return (Math.log(m) / Math.LN10 - LO) / SPAN; }
function ratioText(a, b) {
  var q = b / a;
  if (q < 1.5) return 'about the same size';
  if (q < 10) return 'about ' + (Math.round(q * 2) / 2) + ' times bigger';
  var n = Math.round(q / Math.pow(10, Math.floor(Math.log(q) / Math.LN10) - 1)) * Math.pow(10, Math.floor(Math.log(q) / Math.LN10) - 1);
  return 'about ' + n.toLocaleString('en') + ' times bigger';
}

E.forEach(function (e, i) {
  if (i > 0) {
    var gap = document.createElement('p'); gap.className = 'gap'; gap.textContent = ratioText(E[i - 1].size, e.size); list.appendChild(gap);
  }
  var s = document.createElement('section'); s.className = 'card'; s.id = 'e' + i;
  var cv = document.createElement('canvas'); cv.width = 64; cv.height = 40; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Pixel picture: ' + e.name);
  e.draw(kit(cv));
  var d = document.createElement('div');
  var h = document.createElement('h2'); h.textContent = e.name;
  if (e.cmp) { var tag = document.createElement('span'); tag.className = 'cmp'; tag.textContent = 'for comparison'; h.appendChild(tag); }
  var sz = document.createElement('p'); sz.className = 'size'; sz.textContent = 'Size: ' + e.text;
  var f = document.createElement('p'); f.textContent = e.fact;
  var lb = document.createElement('div'); lb.className = 'logbar'; lb.title = 'Position on the log scale';
  var li = document.createElement('i'); li.style.width = Math.max(1, frac(e.size) * 100) + '%'; lb.appendChild(li);
  d.appendChild(h); d.appendChild(sz); d.appendChild(f); d.appendChild(lb);
  s.appendChild(cv); s.appendChild(d); list.appendChild(s);

  var t = document.createElement('button'); t.type = 'button'; t.className = 'tick' + (e.cmp ? '' : ' fung');
  t.style.left = (frac(e.size) * 100) + '%'; t.title = e.name; t.setAttribute('aria-label', e.name);
  t.addEventListener('click', function () { go(i); });
  ruler.appendChild(t); e.tick = t; e.el = s;
});

var cur = 0;
function mark(i) {
  cur = i;
  E.forEach(function (e, k) { e.tick.classList.toggle('on', k === i); });
  here.textContent = E[i].name + ' (' + (i + 1) + ' of ' + E.length + ')';
}
function go(i) {
  i = Math.max(0, Math.min(E.length - 1, i));
  E[i].el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  mark(i);
}
function onScroll() {
  var line = window.innerHeight * 0.45, best = 0;
  for (var i = 0; i < E.length; i++) if (E[i].el.getBoundingClientRect().top < line) best = i;
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) best = E.length - 1;
  if (best !== cur) mark(best);
}
window.addEventListener('scroll', onScroll, { passive: true });
document.getElementById('prev').addEventListener('click', function () { go(cur - 1); });
document.getElementById('next').addEventListener('click', function () { go(cur + 1); });
ruler.addEventListener('click', function (ev) {
  if (ev.target !== ruler) return;
  var r = ruler.getBoundingClientRect(), f = (ev.clientX - r.left) / r.width, best = 0, bd = 9;
  E.forEach(function (e, k) { var dd = Math.abs(frac(e.size) - f); if (dd < bd) { bd = dd; best = k; } });
  go(best);
});
mark(0);
})();
