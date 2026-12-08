/* The sky booklet: pixel-art things that cross the Homestead starfield. Drawn from small
   text grids plus procedural tails. Licence: Viral Public License (VPL). */
(function () {
  'use strict';
  var P = { w: '#ffffff', y: '#ffe66b', o: '#ff9a3c', r: '#ff4a4a', g: '#6fe08a', l: '#b6ff5a', b: '#5a8cff', c: '#7fe8ff',
    p: '#c07bff', m: '#ff7be0', k: '#24203a', s: '#c3cadb', d: '#7a8196', t: '#d8b878', n: '#8b5a2b' };

  var T = {
    ion: { len: 30, cols: ['#e8ffff', '#6fd0ff', '#2a4fb0'], wid: 1 },
    dust: { len: 22, cols: ['#fff6c0', '#e8c36a', '#8a6a3a'], wid: 4, curve: 8 }
  };
  function tail(o, extra) { var r = {}, k; for (k in o) r[k] = o[k]; for (k in (extra || {})) r[k] = extra[k]; return r; }

  /* sp: speed range in low-res px per frame; vy: share of the speed that goes up/down; wob: wobble;
     rar: 10 common, 5 uncommon, 2 rare, 1 very rare. Sprites face right. */
  var K = [
    /* ---- comets ---- */
    { id: 'halley', n: 'Halley-type comet', g: 'comet', rar: 5, sp: [.3, .5], vy: .25,
      s: ['.yyy.', 'ywwwy', 'ywwwy', '.yyy.'], tails: [tail(T.dust, { len: 26, cols: ['#ffffff', '#bfe6ff', '#4a5a9a'], wid: 3, curve: 3 })],
      f: ['Halley\'s Comet comes back about every 76 years. It was last close to the Sun in February 1986.', 'It is due again in 2061. Mark the calendar.', 'The nucleus is a dirty lump about 15 km long.'] },
    { id: 'ion', n: 'Ion-tail comet', g: 'comet', rar: 10, sp: [.3, .55], vy: .3,
      s: ['.ccc.', 'cwwwc', '.ccc.'], tails: [T.ion],
      f: ['The thin blue tail is gas that sunlight has electrically charged.', 'The solar wind pushes it, so it points straight away from the Sun.', 'It can be millions of kilometres long.'] },
    { id: 'dust', n: 'Dust-tail comet', g: 'comet', rar: 10, sp: [.3, .5], vy: .3,
      s: ['.yyy.', 'ywwwy', '.yyy.'], tails: [T.dust],
      f: ['The broad yellowish tail is made of dust grains pushed off by sunlight.', 'It is the curved one. The dust keeps some of the comet\'s own motion, so it bends along the orbit.', 'Dust tails shine by reflecting sunlight.'] },
    { id: 'twin', n: 'Twin-tail comet', g: 'comet', rar: 5, sp: [.3, .5], vy: .3,
      s: ['.ccy.', 'cwwwy', '.ccy.'], tails: [T.ion, tail(T.dust, { curve: -9 })],
      f: ['Most bright comets grow two tails at once, a blue straight one and a pale curved one.', 'The two tails often fan out at an angle to each other.', 'Different material, different push, different shape.'] },
    { id: 'anti', n: 'Anti-tail comet', g: 'comet', rar: 2, sp: [.3, .45], vy: .25,
      s: ['.ooo.', 'owwwo', '.ooo.'], tails: [tail(T.dust, { len: 18 }), { len: 9, cols: ['#fff6c0', '#ffe9a0', '#8a7a60'], wid: 0, dir: -1 }],
      f: ['A spike that seems to point toward the Sun, which tails are not supposed to do.', 'It is a trick of perspective: we see the flat sheet of dust edge-on from Earth.', 'Comet Arend-Roland showed a famous one in 1957.'] },
    { id: 'green', n: 'Green-head comet', g: 'comet', rar: 5, sp: [.3, .5], vy: .3,
      s: ['.ggg.', 'gwwwg', 'gwwwg', '.ggg.'], tails: [tail(T.ion, { len: 18, cols: ['#e8fff0', '#b8e8d8', '#3a5a7a'] })],
      f: ['The fuzzy head glows green because of diatomic carbon (C2) lit up by sunlight.', 'The tail does not glow green. Only the head does.', 'The colour is easy to see in photographs and hard to see by eye.'] },
    { id: 'graze', n: 'Sungrazer', g: 'comet', rar: 2, sp: [.6, .9], vy: .15,
      s: ['.ooo.', 'owwwo', '.ooo.'], tails: [tail(T.dust, { len: 38, cols: ['#ffffff', '#ffd070', '#ff7a30'], wid: 3, curve: 2 })],
      f: ['A comet that passes within a few hundred thousand kilometres of the Sun\'s surface.', 'Many of them are in one big family, the Kreutz group, which came from one old comet that broke apart.', 'Lots of them do not survive the trip.'] },
    { id: 'broken', n: 'Broken comet', g: 'comet', rar: 2, sp: [.3, .45], vy: .25,
      s: ['.y.......', 'yw..y....', '.y.yw.y..', '....y.yw.', '.......y.'], tails: [tail(T.ion, { len: 12, wid: 0, cols: ['#fff', '#bfe6ff', '#4a5a9a'] })],
      f: ['Comets are loosely packed and can split into pieces, sometimes for no clear reason.', 'Comet 73P/Schwassmann-Wachmann 3 fell apart in 1995 and has been crumbling since.', 'Shoemaker-Levy 9 was torn apart by Jupiter in 1992. The pieces hit the planet in July 1994.'] },
    /* ---- meteors ---- */
    { id: 'shoot', n: 'Shooting star', g: 'meteor', rar: 10, sp: [2.2, 3.2], vy: .55,
      s: ['ww'], tails: [{ len: 14, cols: ['#ffffff', '#c8f0ff', '#4a5a9a'], wid: 0 }],
      f: ['A meteor. Most are a grain of sand or smaller.', 'It burns up about 100 km above the ground. The glow is the air around it, super heated.', 'You can see several an hour on any clear dark night.'] },
    { id: 'fire', n: 'Fireball', g: 'meteor', rar: 5, sp: [1.6, 2.4], vy: .5,
      s: ['.ow.', 'owwo', '.ow.'], tails: [{ len: 18, cols: ['#ffffff', '#ffb050', '#a03020'], wid: 2, spark: 1 }],
      f: ['A meteor brighter than the planet Venus.', 'These are usually pebble-sized or bigger.', 'Sometimes a fireball makes a sound a minute or so after it passes.'] },
    { id: 'bolide', n: 'Bolide', g: 'meteor', rar: 2, sp: [1.4, 2], vy: .55,
      s: ['..yy..', '.yoow.', 'yowwow', '.yoow.', '..yy..'], tails: [{ len: 26, cols: ['#fff6c0', '#ff8a30', '#802020'], wid: 3, spark: 1 }],
      f: ['A fireball that explodes in the air.', 'The Chelyabinsk one in February 2013 was around 20 metres wide.', 'Its blast broke windows over a large area. Most of the damage was from the shock wave.'] },
    { id: 'perseid', n: 'Perseid', g: 'meteor', rar: 5, sp: [2, 2.8], vy: .5,
      s: ['ww'], tails: [{ len: 18, cols: ['#ffffff', '#ffe9a0', '#8a7a60'], wid: 1 }],
      f: ['The Perseids are the August meteor shower, peaking around 12 August.', 'They are dust from comet Swift-Tuttle.', 'They seem to spread out from the constellation Perseus.'] },
    { id: 'gem', n: 'Geminid', g: 'meteor', rar: 5, sp: [1.3, 1.9], vy: .5,
      s: ['gw'], tails: [{ len: 15, cols: ['#f0fff0', '#b8f080', '#4a7a4a'], wid: 1 }],
      f: ['The Geminids peak around 13 and 14 December.', 'They come from an asteroid called 3200 Phaethon, not from a comet, which is odd.', 'They are slowish and often look yellowish or greenish.'] },
    { id: 'leo', n: 'Leonid', g: 'meteor', rar: 2, sp: [3, 4], vy: .55,
      s: ['cw'], tails: [{ len: 32, cols: ['#ffffff', '#9fd0ff', '#3a50a0'], wid: 0 }],
      f: ['The Leonids peak in mid-November. They are dust from comet Tempel-Tuttle.', 'They are very fast, about 70 km every second.', 'Every 33 years or so the shower turns into a storm. Big ones were seen in 1833 and 1966.'] },
    /* ---- satellites and aircraft ---- */
    { id: 'iss', n: 'Space station', g: 'satellite', rar: 5, sp: [.7, .9], vy: .12,
      s: ['bb.s.bb', 'bbsssbb', 'bb.s.bb'], tails: [],
      f: ['The International Space Station is about 400 km up and goes round the Earth in about 90 minutes.', 'It is one of the brightest things in the night sky, brighter than most stars.', 'It crosses the sky in a few minutes and never blinks.'] },
    { id: 'sat', n: 'Satellite', g: 'satellite', rar: 10, sp: [.4, .6], vy: .1,
      s: ['.w.', 'www', '.w.'], tails: [],
      f: ['A steady dot moving slowly across the stars. It does not blink.', 'You see it because it is still in sunlight while you are in the dark. Dusk and dawn work best.', 'It fades out when it moves into the Earth\'s shadow.'] },
    { id: 'train', n: 'Satellite train', g: 'satellite', rar: 2, sp: [.45, .6], vy: .1,
      s: ['w..w..w..w..w..w'], tails: [],
      f: ['A line of evenly spaced lights, all moving the same way.', 'It is a batch of satellites a short while after launch, before they spread out.', 'It lasts for a few days after the launch and then is gone.'] },
    { id: 'plane', n: 'Aeroplane (not a UFO)', g: 'satellite', rar: 10, sp: [.35, .5], vy: .08,
      s: ['...s...', 'g.sss.r', '..sss..', '...s...'], tails: [],
      f: ['Red light on one wing, green on the other, and a flashing white one.', 'If it blinks and you can hear it, it is probably this.', 'Still counts. Write it down.'] },
    /* ---- UFOs ---- */
    { id: 'saucer', n: 'Saucer', g: 'ufo', rar: 10, sp: [.35, .55], vy: .2, wob: 4,
      s: ['....ccc....', '...ccccc...', '.sssssssss.', 'sdyydyydyds', '..ddddddd..'], tails: [],
      f: ['Catalogue entry: a disc with a dome. The "flying saucer" name goes back to a newspaper story in 1947.', 'Reported size: from a dinner plate to a football field. Reliability of this figure: low.', 'Most common shape in the old drawings.'] },
    { id: 'cigar', n: 'Cigar', g: 'ufo', rar: 5, sp: [.3, .45], vy: .1, wob: 2,
      s: ['.sssssssssss.', 'sdyydyydyyds.', '.sssssssssss.'], tails: [],
      f: ['Catalogue entry: a long tube with little lit windows.', 'Reported to be "about the size of a bus, or a long hill".', 'It never seems to be in a hurry.'] },
    { id: 'tri', n: 'Triangle', g: 'ufo', rar: 5, sp: [.3, .5], vy: .15, wob: 2,
      s: ['....s....', '...sss...', '..sssss..', '.sssrsss.', 'wsssssssw'], tails: [],
      f: ['Catalogue entry: a dark triangle with a light at each corner.', 'Reports say it is silent and very large and very slow.', 'It is always seen from a car, near a field.'] },
    { id: 'sphere', n: 'Sphere', g: 'ufo', rar: 5, sp: [.4, .7], vy: .3, wob: 5,
      s: ['..sss..', '.swsssd', 'ssssddd', 'sssdddd', 'ssdddd.', '.dddd..', '..ddd..'], tails: [],
      f: ['Catalogue entry: a plain shiny ball. It has no features.', 'It stops, thinks about it, and then goes.', 'There is no good guess about what it wants.'] },
    { id: 'tictac', n: 'Tic-tac', g: 'ufo', rar: 2, sp: [.8, 1.4], vy: .2, wob: 1,
      s: ['.wwwwwww.', 'wwwwwwwws', '.wwwwwww.'], tails: [],
      f: ['Catalogue entry: a smooth white capsule with no wings or markings.', 'Named after the sweet. Reported to turn and leave very quickly.', 'Pilots have described one in official reports, and the files are available to read.'] },
    { id: 'lamp', n: 'Lampshade', g: 'ufo', rar: 5, sp: [.3, .5], vy: .15, wob: 3,
      s: ['..ttttt..', '.ttttttt.', 'ttttttttt', '.yyyyyyy.', '..yyyyy..'], tails: [],
      f: ['Catalogue entry: a wide cone with a warm light underneath.', 'It looks like it came from someone\'s living room.', 'Please put it back.'] },
    { id: 'boom', n: 'Boomerang', g: 'ufo', rar: 5, sp: [.35, .55], vy: .15, wob: 3,
      s: ['s.......s', 'ss.....ss', '.sss.sss.', '..sssss..', '...rrr...'], tails: [],
      f: ['Catalogue entry: a flat V with a red glow in the middle.', 'It is wide, quiet and always going somewhere else.', 'It does not come back.'] },
    { id: 'cube', n: 'Cube', g: 'ufo', rar: 2, sp: [.3, .5], vy: .2, wob: 2,
      s: ['bbbbbb', 'bccccb', 'bcwwcb', 'bcwwcb', 'bccccb', 'bbbbbb'], tails: [],
      f: ['Catalogue entry: a glowing cube. Edges: sharp.', 'It is often found inside a larger sphere. That is a different catalogue number.', 'It does not roll.'] },
    { id: 'gem2', n: 'Diamond', g: 'ufo', rar: 5, sp: [.35, .55], vy: .2, wob: 3,
      s: ['...p...', '..ppp..', '.pwppp.', 'ppppppp', '.ppppp.', '..ppp..', '...p...'], tails: [],
      f: ['Catalogue entry: a four-pointed shape, bright from every side.', 'It is hard to say how far away it is.', 'It sparkles, then it does not.'] },
    { id: 'orbs', n: 'Orb cluster', g: 'ufo', rar: 10, sp: [.35, .55], vy: .2, wob: 5,
      s: ['oo..oo..oo', 'oy..oy..oy'], tails: [],
      f: ['Catalogue entry: three glowing balls that stay in a row.', 'They sometimes change places. Nobody has been able to say why.', 'Usually a lens flare, a lantern or an insect. Usually.'] },
    /* ---- rare ---- */
    { id: 'teapot', n: 'Orbiting teapot', g: 'rare', rar: 1, sp: [.25, .35], vy: .1, wob: 3,
      s: ['....bb......', '..wwwwww..w.', 'w.wwwwwwwww.', 'w.wwwwwwww..', 'ww.wwwwwww..', '...bbbbbb...'], tails: [],
      f: ['A famous thought experiment says: suppose there is a china teapot circling the Sun between Earth and Mars, too small to see.', 'You cannot prove it is not there. That is not a reason to believe it is.', 'You have seen it. Good for you.'] },
    { id: 'spore', n: 'Spore cloud', g: 'rare', rar: 1, sp: [.2, .3], vy: .1, wob: 6,
      s: ['.l.g..l..', 'g..l.g..g', '.gl..l.g.', 'l..g..l..', '..l.g...l'], tails: [],
      f: ['A drifting puff of tiny cells. One mushroom can drop billions of these.', 'They are about as wide as a hair is thick, or smaller. Most land nowhere useful.', 'They have been found high up in the air, carried a very long way.'] },
    { id: 'fruit', n: 'Fruiting body', g: 'rare', rar: 1, sp: [.25, .35], vy: .1, wob: 3,
      s: ['..mmmm..', '.mmwmmm.', 'mmmmmmmm', '.t.tt.t.', '...tt...', '...tt...'], tails: [],
      f: ['Catalogue entry: a cap on a stalk, with lights under the cap.', 'Most of the creature stays underground and out of sight. This is only the part that comes out to spread spores.', 'We are not sure who is looking at who.'] }
  ];
  var BY = {};
  K.forEach(function (k, i) { k.no = i + 1; k.h = Math.max(k.s.length, 1); k.wd = Math.max.apply(null, k.s.map(function (r) { return r.length; })); BY[k.id] = k; });

  function drawTail(g, t, x, y, ux, uy, time) {
    var nx = -uy, ny = ux, s = t.dir || 1, L = t.len, wid = t.wid || 0, curve = t.curve || 0, tm = t.spark ? Math.floor(time / 70) % 4 : 0;
    for (var i = 2; i <= L; i++) {
      var f = i / L, hw = Math.round(wid * f);
      for (var j = -hw; j <= hw; j++) {
        /* ordered dither: the tail thins out towards its end and towards its edges */
        var keep = (i * 7 + j * 13 + j * j * 3 + tm * 5) % 10;
        var lim = 10 * (1 - f) * (1 - Math.abs(j) / (hw + 1.5));
        if (keep >= lim * 1.5 + 2 + (f < .2 ? 10 : 0)) continue;
        var off = j + curve * f * f;
        g.fillStyle = f < .25 ? t.cols[0] : f < .6 ? t.cols[1] : t.cols[2];
        g.fillRect(Math.round(x - s * ux * i + nx * off), Math.round(y - s * uy * i + ny * off), 1, 1);
      }
    }
  }
  /* Draw one object. (x, y) is the middle of the sprite; (ux, uy) the direction it moves. */
  function drawKind(g, k, x, y, ux, uy, time, o) {
    o = o || {};
    if (!o.sil) {
      g.globalAlpha = o.alpha == null ? 1 : o.alpha;
      for (var i = 0; i < k.tails.length; i++) drawTail(g, k.tails[i], x - (ux >= 0 ? -1 : 1) * 0, y, ux, uy, time);
    }
    var flip = ux < 0, ox = Math.round(x - k.wd / 2), oy = Math.round(y - k.h / 2);
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    for (var r = 0; r < k.s.length; r++) {
      var row = k.s[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(flip ? row.length - 1 - c : c);
        if (ch === '.') continue;
        if (k.id === 'plane' && (ch === 'r' || ch === 'g') && Math.floor(time / 500) % 2) continue;
        g.fillStyle = o.sil ? '#34305c' : P[ch];
        g.fillRect(ox + c, oy + r, 1, 1);
      }
    }
    g.globalAlpha = 1;
  }
  /* A small canvas showing the object with its tail, for the album. */
  function preview(k, collected) {
    var cv = document.createElement('canvas'); cv.width = 56; cv.height = 24;
    cv.className = 'skypv'; cv.setAttribute('aria-hidden', 'true');
    var g = cv.getContext('2d');
    drawKind(g, k, 41, 12, 1, 0.2, 0, { sil: !collected });
    return cv;
  }
  function colours(k) {
    var seen = {}, out = [];
    k.s.join('').split('').forEach(function (ch) { if (ch !== '.' && !seen[ch]) { seen[ch] = 1; out.push(P[ch]); } });
    return out;
  }
  function pickKind() {
    var tot = 0; K.forEach(function (k) { tot += k.rar; });
    var r = Math.random() * tot;
    for (var i = 0; i < K.length; i++) { r -= K[i].rar; if (r <= 0) return K[i]; }
    return K[0];
  }
  window.MYCSKY = { K: K, by: BY, drawKind: drawKind, preview: preview, colours: colours, pick: pickKind,
    rarName: function (k) { return k.rar >= 10 ? 'common' : k.rar >= 5 ? 'uncommon' : k.rar >= 2 ? 'rare' : 'very rare'; } };
})();
