/* Holiday engine: every holiday and season has a date-and-time window. The one that is on now
   decorates the site, more or less strongly depending on the view: the plain page only shows a
   small emblem in the bar, the busy views get falling things, and Homestead, Saprophyte 98 and 7
   get the full treatment with tiled borders. The emblem in the bar turns decorations off and on.
   Temporal access (an easter egg): hold the emblem down, or shift-click it, to open any holiday
   at any time; ?occasion=ID in the address does the same. License: VPL. */
(function () {
  'use strict';
  var M = window.MYC;

  /* ---------- dates ---------- */
  function D(y, m, d, h) { return new Date(y, m - 1, d, h || 0); }
  function addDays(dt, n) { var x = new Date(dt); x.setDate(x.getDate() + n); return x; }
  function easter(y) { /* anonymous Gregorian computus */
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31);
    return D(y, mo, ((h + l - 7 * m + 114) % 31) + 1);
  }
  function nthWeekday(y, m, wd, n) { var first = D(y, m, 1).getDay(); return D(y, m, 1 + ((wd - first + 7) % 7) + 7 * (n - 1)); }
  /* lunisolar dates by table (first day); outside the table the occasion is skipped */
  var LUNAR = { 2024: [2, 10], 2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8] };
  var DIWALI = { 2024: [11, 1], 2025: [10, 21], 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2], 2033: [10, 22], 2034: [11, 10], 2035: [10, 30] };
  var HANUKKAH = { 2024: [12, 25], 2025: [12, 14], 2026: [12, 4], 2027: [12, 24], 2028: [12, 12], 2029: [12, 1], 2030: [12, 20], 2031: [12, 9], 2032: [11, 27], 2033: [12, 16], 2034: [12, 6], 2035: [12, 25] };
  function table(t, y, before, after, hour) { var v = t[y]; if (!v) return null; var s = D(y, v[0], v[1], hour || 0); return [addDays(s, -before), addDays(s, after)]; }

  /* ---------- occasions ----------
     win(y): [start, end) for the occasion that starts in year y. p: priority when two overlap
     (the highest wins; the rest show as extra emblems). fx: what falls or floats. tune: the
     season name used by the MIDI jukebox. peak(d): true at the most intense hours. */
  var OCC = [
    { id: 'newyear', name: 'New Year', emoji: '🎆', p: 9, fx: 'fireworks', tune: 'newyear', accent: '#ffd700',
      win: function (y) { return [D(y, 12, 31, 12), D(y + 1, 1, 1, 18)]; }, peak: function (d) { return d.getMonth() === 0 && d.getHours() < 2 || d.getMonth() === 11 && d.getHours() >= 23; } },
    { id: 'lunarnewyear', name: 'Lunar New Year', emoji: '🏮', p: 7, fx: 'lanterns', tune: 'winter', accent: '#d4001a',
      win: function (y) { return table(LUNAR, y, 1, 15); } },
    { id: 'valentine', name: "St Valentine's Day", emoji: '💘', p: 7, fx: 'hearts', tune: 'winter', accent: '#e0115f',
      win: function (y) { return [D(y, 2, 13, 12), D(y, 2, 15)]; } },
    { id: 'mardigras', name: 'Mardi Gras', emoji: '🎭', p: 7, fx: 'confetti', tune: 'spring', accent: '#6a0dad', colors: ['#6a0dad', '#00a650', '#ffc72c'],
      win: function (y) { var e = easter(y); return [addDays(e, -52), addDays(e, -46)]; } },
    { id: 'stpatrick', name: "St Patrick's Day", emoji: '☘', p: 7, fx: 'leaves', tune: 'stpatrick', accent: '#169b62', colors: ['#169b62', '#2db84d', '#0b6e3a'],
      win: function (y) { return [D(y, 3, 16, 12), D(y, 3, 18)]; } },
    { id: 'easter', name: 'Easter', emoji: '🥚', p: 7, fx: 'petals', tune: 'easter', accent: '#b39ddb', colors: ['#f8bbd0', '#b3e5fc', '#fff59d', '#c5e1a5', '#d1c4e9'],
      win: function (y) { var e = easter(y); return [addDays(e, -7), addDays(e, 2)]; } },
    { id: 'aprilfools', name: "April Fools' Day", emoji: '🃏', p: 8, fx: 'confetti', tune: 'spring', accent: '#ff00ff',
      win: function (y) { return [D(y, 4, 1), D(y, 4, 1, 12)]; } },
    { id: 'mayday', name: 'May Day and Beltane', emoji: '🌸', p: 7, fx: 'petals', tune: 'spring', accent: '#ec407a', colors: ['#f8bbd0', '#ffffff', '#f48fb1'],
      win: function (y) { return [D(y, 4, 30, 18), D(y, 5, 2)]; } },
    { id: 'midsummer', name: 'Midsummer', emoji: '🌞', p: 7, fx: 'fireflies', tune: 'summer', accent: '#f9a825',
      win: function (y) { return [D(y, 6, 20), D(y, 6, 25)]; }, peak: function (d) { return d.getDate() === 23 && d.getHours() >= 18; } },
    { id: 'july4', name: 'Fourth of July', emoji: '🎇', p: 7, fx: 'fireworks', tune: 'july4', accent: '#b22234', colors: ['#b22234', '#ffffff', '#3c3b6e'],
      win: function (y) { return [D(y, 7, 3, 18), D(y, 7, 5, 2)]; }, peak: function (d) { return d.getDate() === 4 && d.getHours() >= 20; } },
    { id: 'halloween', name: 'Halloween and Samhain', emoji: '🎃', p: 7, fx: 'bats', tune: 'halloween', accent: '#ff7518',
      win: function (y) { return [D(y, 10, 24), D(y, 11, 1, 6)]; }, peak: function (d) { return d.getMonth() === 9 && d.getDate() === 31 && d.getHours() >= 17 || d.getMonth() === 10; } },
    { id: 'muertos', name: 'Día de Muertos', emoji: '💀', p: 7, fx: 'petals', tune: 'halloween', accent: '#ff8f00', colors: ['#ff8f00', '#ffb300', '#e65100', '#c2185b'],
      win: function (y) { return [D(y, 11, 1, 6), D(y, 11, 3)]; } },
    { id: 'diwali', name: 'Diwali', emoji: '🪔', p: 7, fx: 'sparks', tune: 'autumn', accent: '#ff9933',
      win: function (y) { return table(DIWALI, y, 2, 3, 0); } },
    { id: 'thanksgiving', name: 'Thanksgiving', emoji: '🍂', p: 6, fx: 'leaves', tune: 'autumn', accent: '#bf5700', colors: ['#bf5700', '#d2691e', '#8b4513', '#e0a030'],
      win: function (y) { var t = nthWeekday(y, 11, 4, 4); return [addDays(t, -1), addDays(t, 3)]; } },
    { id: 'hanukkah', name: 'Hanukkah', emoji: '🕎', p: 4, fx: 'sparks', tune: 'winter', accent: '#1e5aa8', colors: ['#ffffff', '#9ec9ff', '#ffd700'],
      win: function (y) { return table(HANUKKAH, y, 0, 8, 17); } },
    { id: 'yule', name: 'Winter solstice and Yule', emoji: '🌲', p: 4, fx: 'snow', tune: 'christmas', accent: '#1b5e20',
      win: function (y) { return [D(y, 12, 20, 18), D(y, 12, 23)]; } },
    { id: 'christmas', name: 'Christmas', emoji: '🎄', p: 5, fx: 'snow', tune: 'christmas', accent: '#c8102e', christmas: true,
      win: function (y) { return [D(y, 12, 1), D(y + 1, 1, 7)]; }, peak: function (d) { return d.getMonth() === 11 && (d.getDate() === 24 && d.getHours() >= 16 || d.getDate() === 25); } }
  ];
  /* seasons: the quiet baseline when no holiday is on */
  var SEASONS = [
    { id: 'winter', name: 'Winter', emoji: '❄', p: 0, fx: 'snow', tune: 'winter', accent: '#9ec9ff', season: true, light: true,
      win: function (y) { return [D(y, 12, 21), D(y + 1, 3, 20)]; } },
    { id: 'spring', name: 'Spring', emoji: '🌱', p: 0, fx: 'petals', tune: 'spring', accent: '#8bc34a', season: true, light: true, colors: ['#f8bbd0', '#ffffff'],
      win: function (y) { return [D(y, 3, 20), D(y, 6, 21)]; } },
    { id: 'summer', name: 'Summer', emoji: '☀', p: 0, fx: 'fireflies', tune: 'summer', accent: '#fbc02d', season: true, light: true,
      win: function (y) { return [D(y, 6, 21), D(y, 9, 22)]; } },
    { id: 'autumn', name: 'Autumn', emoji: '🍁', p: 0, fx: 'leaves', tune: 'autumn', accent: '#d2691e', season: true, light: true, colors: ['#bf5700', '#d2691e', '#8b4513', '#e0a030'],
      win: function (y) { return [D(y, 9, 22), D(y, 12, 21)]; } }
  ];
  var ALL = OCC.concat(SEASONS);
  function byId(id) { for (var i = 0; i < ALL.length; i++) if (ALL[i].id === id) return ALL[i]; return null; }

  function activeAt(d) {
    var y = d.getFullYear(), out = [];
    ALL.forEach(function (o) {
      [y - 1, y].some(function (yy) { var w = o.win(yy); if (w && d >= w[0] && d < w[1]) { out.push(o); return true; } return false; });
    });
    return out.sort(function (a, b) { return b.p - a.p; });
  }
  M.occasionsAt = activeAt;
  M.OCCASIONS = ALL;
  /* season names for the MIDI jukebox: tunes from every active occasion rotate in */
  M.occasionSeasons = function (d) {
    var list = pinned ? [pinned] : activeAt(d || new Date()), out = [];
    list.forEach(function (o) { if (out.indexOf(o.tune) < 0) out.push(o.tune); if (o.season && out.indexOf(o.id) < 0) out.push(o.id); });
    return out;
  };

  /* ---------- strength per view ----------
     0 nothing, 1 emblem only, 2 light particles, 3 particles, tiled borders and peak effects. */
  var STRENGTH = { plain: 1, gwern: 1, encyclopedia: 1, search: 1, feed: 1, graph: 2, music: 2, films: 2, tube: 2, classifieds: 2, terminal: 2, fruiting: 1, nokia: 1,
    aero: 3, desktop: 3, homestead: 3, tv: 2 };
  function strength() { var s = M.skins[M.current]; return s && typeof s.holidayStrength === 'number' ? s.holidayStrength : (STRENGTH[M.current] || 1); }

  var pref = M.store.get('holiday', null);          /* null: automatic; false: off */
  var pinned = null;                                 /* set by temporal access */
  function current() { if (pref === false) return null; return pinned || activeAt(new Date())[0] || null; }
  /* the occasion on now (or pinned), never a plain season; null when none or when decorations are off */
  M.occasionNow = function () { var o = current(); return o && !o.season ? o : null; };
  function refreshFlag() { var o = current(); M.holiday = !!(o && (o.christmas || o.id === 'yule' || o.id === 'newyear')); M.occasion = o; }
  refreshFlag();

  /* ---------- tiles ---------- */
  var SANTA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M9 17c2-10 16-13 22-6l5 9-4 1-4-6c-4-3-12-3-15 4z" fill="#c8102e"/>' +
    '<circle cx="36" cy="21" r="3" fill="#fff"/><rect x="7" y="15" width="25" height="5" rx="2.5" fill="#fff"/><circle cx="20" cy="24" r="7" fill="#f1c9a5"/>' +
    '<circle cx="17.5" cy="22.5" r="1" fill="#222"/><circle cx="22.5" cy="22.5" r="1" fill="#222"/><circle cx="20" cy="25.5" r="1.4" fill="#e07a7a"/>' +
    '<path d="M11 26c2 11 16 11 18 0-3 3-6 4-9 4s-6-1-9-4z" fill="#fff"/></svg>';
  function tile(o) {
    var svg = o.christmas ? SANTA : (window.MYC_TILES && window.MYC_TILES[o.id]);
    return svg ? 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")' : 'none';
  }

  /* ---------- particles ---------- */
  var cv, ctx, raf, parts = [], W, H, fx, cols, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RAINBOW = ['#ff4040', '#ffd700', '#40c040', '#40a0ff', '#c060ff', '#ff80c0'];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function make(o, any) {
    var c = pick(cols), y = any ? rnd(0, H) : -10;
    switch (fx) {
      case 'lanterns': case 'hearts': case 'sparks':
        return { x: rnd(0, W), y: any ? rnd(0, H) : H + 20, vy: -rnd(.3, fx === 'sparks' ? 1.6 : .9), w: rnd(0, 6.28), r: fx === 'sparks' ? rnd(1, 2.2) : rnd(5, 10), c: c, life: rnd(.5, 1) };
      case 'fireflies':
        return { x: rnd(0, W), y: rnd(H * .3, H), vx: rnd(-.3, .3), vy: rnd(-.3, .3), w: rnd(0, 6.28), r: rnd(1.2, 2.4), c: '#e8ff70' };
      case 'bats':
        return { x: any ? rnd(0, W) : -30, y: rnd(20, H * .6), vx: rnd(.8, 2.2), w: rnd(0, 6.28), r: rnd(6, 12), c: '#111' };
      case 'fireworks':
        return { x: rnd(W * .1, W * .9), y: H + 5, vy: -rnd(4, 7), top: rnd(H * .1, H * .45), c: c, sparks: null };
      default: /* snow, leaves, petals, confetti */
        return { x: rnd(0, W), y: y, vy: rnd(.3, 1.4), w: rnd(0, 6.28), r: fx === 'snow' ? rnd(.8, 3.2) : rnd(3, 7), rot: rnd(0, 6.28), vr: rnd(-.05, .05), c: c };
    }
  }
  function drawHeart(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y + r * .4); ctx.bezierCurveTo(x - r, y - r * .5, x - r * .3, y - r * 1.1, x, y - r * .3);
    ctx.bezierCurveTo(x + r * .3, y - r * 1.1, x + r, y - r * .5, x, y + r * .4); ctx.fill(); }
  function step() {
    ctx.clearRect(0, 0, W, H);
    var night = new Date().getHours(); night = night >= 19 || night < 6;
    parts.forEach(function (p, i) {
      if (fx === 'fireworks') {
        if (!p.sparks) { p.y += p.vy; ctx.fillStyle = '#fff'; ctx.fillRect(p.x, p.y, 2, 4);
          if (p.y <= p.top) { p.sparks = []; for (var k = 0; k < 40; k++) { var a = k / 40 * 6.28, s = rnd(1, 3.2); p.sparks.push([p.x, p.y, Math.cos(a) * s, Math.sin(a) * s]); } p.t = 0; } }
        else { p.t++; ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - p.t / 70);
          p.sparks.forEach(function (s) { s[0] += s[2]; s[1] += s[3]; s[3] += .05; ctx.fillRect(s[0], s[1], 2, 2); });
          ctx.globalAlpha = 1; if (p.t > 70) parts[i] = make(); }
        return;
      }
      if (!reduce) {
        if (fx === 'fireflies') { p.w += .03; p.x += p.vx + Math.sin(p.w) * .3; p.y += p.vy + Math.cos(p.w * .7) * .3; if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) parts[i] = make(null, true); }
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
  function particles(o, share) {
    if (cv) { cancelAnimationFrame(raf); cv.remove(); cv = null; }
    if (!o || share <= 0) return;
    cv = document.createElement('canvas'); cv.id = 'snow'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv); ctx = cv.getContext('2d'); size();
    fx = o.fx; cols = o.colors || (fx === 'snow' ? ['rgba(255,255,255,.9)'] : fx === 'confetti' ? RAINBOW : fx === 'hearts' ? ['#e0115f', '#ff6f91', '#ffb3c6'] :
      fx === 'lanterns' ? ['#d4001a', '#e8341c'] : fx === 'sparks' ? ['#ffd700', '#ff9933', '#fff3b0'] : fx === 'fireworks' ? RAINBOW : [o.accent]);
    var base = fx === 'fireworks' ? 5 : fx === 'bats' ? 14 : fx === 'lanterns' ? 22 : Math.min(160, Math.round(W * H / 9000));
    var n = Math.max(fx === 'fireworks' ? 1 : 3, Math.round(base * share));
    parts = []; for (var i = 0; i < n; i++) parts.push(make(o, true));
    step();
  }
  window.addEventListener('resize', size);

  /* ---------- apply ---------- */
  M.occClasses = function () {
    var o = current(), s = strength();
    if (!o || !s) return '';
    return ' occ occ-' + o.id + ' occ-s' + s + (s >= 3 && !o.season ? ' holiday' : '') + (M.holiday ? ' xmas' : '');
  };
  M.occApply = function () {
    refreshFlag();
    var o = current(), s = strength(), b = document.body;
    b.className = b.className.replace(/\s*\b(occ(-\S+)?|holiday|xmas)\b/g, '') + M.occClasses();
    if (o) { document.documentElement.style.setProperty('--santa', tile(o)); document.documentElement.style.setProperty('--occ-accent', o.accent); }
    var peak = o && o.peak && o.peak(new Date());
    var share = !o || s < 2 ? 0 : s === 2 ? (o.light ? 0 : .35) : (o.light ? .3 : peak ? 1.6 : 1);
    particles(o, share);
  };
  M.occasionBar = function () {
    var o = current(), auto = activeAt(new Date());
    var main = o || auto[0];
    var extra = (pinned ? [] : auto.slice(1)).filter(function (x) { return !x.season; }).map(function (x) { return '<span title="Also: ' + M.esc(x.name) + '">' + x.emoji + '</span>'; }).join('');
    var H = window.HUB || {};
    return '<span class="bar-hol"><a href="#" data-holiday title="' + M.esc((main ? main.name : 'Holidays') + (o ? ': decorations on. Click to turn them off.' : ': decorations off. Click to turn them on.')) + '">' +
      (main ? main.emoji : '❄') + (o ? ' on' : '') + '</a>' + (extra ? ' ' + extra : '') +
      (o && !o.season ? ' <a href="#" data-occcard title="Old recordings and facts for ' + M.esc(o.name) + '">📻 radio</a>' : '') +
      (M.holiday && H.holiday && H.holiday.playlist ? ' <a href="' + M.esc(H.holiday.playlist) + '">🎄 playlist</a>' : '') +
      (M.holiday && H.holiday && H.holiday.theme ? ' <a href="' + M.esc(H.holiday.theme) + '" title="Holiday theme: Grinch&rsquo;s Ultimatum by Pilotredsun, played by Latchezar Dimitrov">🎻 theme</a>' : '') + '</span>';
  };
  function rerender() { var keep = M.current; M.renderBar(); M.setView(keep, false); document.dispatchEvent(new Event('myc-holiday-change')); }
  M.setHoliday = function (on) {
    pref = on ? null : false; M.store.set('holiday', pref);
    if (!on) pinned = null;
    refreshFlag(); rerender();
    var o = current();
    M.toast(on ? (o ? o.name + ' decorations on.' : 'Decorations on, but nothing is being celebrated right now.') : 'Holiday decorations off.');
  };
  M.setOccasion = function (id) {
    var o = byId(id); if (!o) return;
    pinned = o; pref = null; refreshFlag(); rerender(); M.egg('temporal');
    M.toast('Temporal access: it is now ' + o.name + '. Reload the page to return to the present.', 4500);
  };
  M.holidayBoot = function () { M.occApply(); };

  /* holiday card: public-domain recordings (before 1926, streamed from the Internet Archive) and a few facts */
  var cardData = null;
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function occCard() {
    var old = document.getElementById('occ-card'); if (old) { old.remove(); return; }
    var o = current(); if (!o || o.season) return;
    var d = document.createElement('div'); d.id = 'occ-card'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', o.name + ' radio');
    d.innerHTML = '<button type="button" class="x" aria-label="Close">×</button><h3>' + o.emoji + ' ' + M.esc(o.name) + '</h3><p class="occ-wait">Tuning in…</p>';
    document.body.appendChild(d);
    d.querySelector('.x').addEventListener('click', function () { d.remove(); });
    (cardData ? Promise.resolve(cardData) : Promise.all([getJSON('data/holiday-audio.json'), getJSON('data/occasion-facts.json')]).then(function (r) { cardData = r; return r; }))
      .then(function (r) {
        if (!d.isConnected) return;
        var A = r[0][o.id] || [], F = r[1][o.id] || {};
        var fact = (F.facts || [])[Math.floor(Math.random() * ((F.facts || []).length || 1))];
        d.querySelector('.occ-wait').outerHTML = (F.greeting ? '<p><b>' + M.esc(F.greeting) + '</b></p>' : '') +
          (fact ? '<p class="occ-fact">' + M.esc(fact) + '</p>' : '') +
          (A.length ? '<ol class="occ-tracks">' + A.map(function (t) {
            return '<li><span>' + M.esc(t.t) + (t.by ? ', ' + M.esc(t.by) : '') + ' (' + t.y + ')</span><audio controls preload="none" src="' + M.esc(t.src) + '"></audio>' +
              '<a href="https://archive.org/details/' + encodeURIComponent(t.id) + '">source</a></li>'; }).join('') + '</ol><p class="occ-note">Recordings made before 1926 are in the public domain in the United States. They play from the Internet Archive.</p>'
            : '<p class="occ-note">No old recordings for this one yet.</p>');
        d.querySelectorAll('audio').forEach(function (a) { a.addEventListener('play', function () { d.querySelectorAll('audio').forEach(function (b) { if (b !== a) b.pause(); }); }); });
      }).catch(function () { var w = d.querySelector('.occ-wait'); if (w) w.textContent = 'The radio could not tune in.'; });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-occcard]'); if (!t) return;
    e.preventDefault(); occCard();
  });

  /* temporal access chooser */
  function chooser() {
    var old = document.getElementById('occ-chooser'); if (old) { old.remove(); return; }
    var d = document.createElement('div'); d.id = 'occ-chooser';
    d.innerHTML = '<p><b>Temporal access</b> · pick a day to visit</p><ul>' + ALL.map(function (o) {
      return '<li><button data-occ="' + o.id + '">' + o.emoji + ' ' + M.esc(o.name) + '</button></li>'; }).join('') + '</ul><p><button data-occ="">Back to the present</button></p>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) { var b = ev.target.closest('[data-occ]'); if (!b) return; d.remove();
      var id = b.getAttribute('data-occ'); if (id) M.setOccasion(id); else { pinned = null; refreshFlag(); rerender(); } });
  }
  var hold, held = false;
  document.addEventListener('pointerdown', function (e) {
    if (!(e.target.closest && e.target.closest('[data-holiday]'))) return;
    held = false; hold = setTimeout(function () { held = true; chooser(); }, 700);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { clearTimeout(hold); }); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-holiday]');
    if (!t) return;
    e.preventDefault();
    if (held) { held = false; return; }
    if (e.shiftKey) { chooser(); return; }
    M.setHoliday(current() === null);
  });
  var q = new URLSearchParams(location.search).get('occasion');
  if (q && byId(q)) { pinned = byId(q); pref = null; refreshFlag(); setTimeout(function () { M.egg('temporal'); }, 1500); }
  /* music: assets/holiday-sub.js (music part only) starts the occasion's songs on the first click, tap or key press */
  window.MYC_HOL_NOW = function () { return M.occasionNow(); };
  (function () {
    var s = document.createElement('script'); s.src = 'assets/holiday-sub.js'; s.setAttribute('data-music-only', '1');
    (document.head || document.documentElement).appendChild(s);
  })();
})();
