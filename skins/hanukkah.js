/* חנוכה: a hidden view in Hebrew (lang="he" dir="rtl"). A menorah to light (one candle more each night, the real
   night by date), a dreidel game with nun, gimel, hei and shin, and the list of works with Hebrew titles.
   It shows up in the view bar during the Hanukkah window, and opens by itself once per visit in that window.
   Unlock any other time: click the bottom-left corner of the page 3 times within 2 seconds.
   Objects and symbols only. Music: assets/holiday-sub.js plays data/holiday-yt.json. License: VPL. */
(function () {
  'use strict';
  var M = window.MYC;
  if (!M) return;
  var store = M.store;

  M.EGGS = M.EGGS || {};
  M.EGGS.hanukkah = 'Clicked the bottom-left corner three times and lit the menorah';

  function inWindow() {
    try {
      if (M.occasionsAt && M.occasionsAt(new Date()).some(function (o) { return o.id === 'hanukkah'; })) return true;
      var n = M.occasionNow && M.occasionNow(); return !!(n && n.id === 'hanukkah');
    } catch (e) { return false; }
  }

  var baseVisible = M.visible;
  M.visible = function () {
    var l = baseVisible.call(M);
    if ((store.get('hanukkah-unlocked', false) || inWindow()) && l.indexOf('hanukkah') < 0) l.push('hanukkah');
    return l;
  };

  /* open by itself once per visit while the window is on (not when the visitor chose a view or turned decorations off) */
  var baseBoot = M.boot;
  M.boot = function () {
    try {
      var u = new URL(location.href), done = null;
      try { done = sessionStorage.getItem('myc.hanukkah-auto'); } catch (e) {}
      if (!u.searchParams.get('view') && !done && !store.get('startView', null) && store.get('holiday', null) !== false && inWindow()) {
        try { sessionStorage.setItem('myc.hanukkah-auto', '1'); } catch (e) {}
        u.searchParams.set('view', 'hanukkah');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    } catch (e) {}
    return baseBoot.apply(this, arguments);
  };

  function unlock(quiet) {
    if (!store.get('hanukkah-unlocked', false)) {
      store.set('hanukkah-unlocked', true);
      if (M.renderBar) M.renderBar();
      if (M.fitBar) M.fitBar();
      if (M.EGGS && M.EGGS.hanukkah && M.egg) M.egg('hanukkah');
    }
    if (!quiet) M.toast('נפתחה תצוגת חנוכה! חג אורים שמח!', 5000);
  }

  /* secret corner: bottom-left, 3 clicks within 2 seconds */
  var hits = [];
  document.addEventListener('click', function (ev) {
    if (ev.clientX > 48 || ev.clientY < window.innerHeight - 48) { hits = []; return; }
    var t = Date.now(); hits = hits.filter(function (x) { return t - x < 2000; }); hits.push(t);
    if (hits.length >= 3) { hits = []; unlock(false); M.setView('hanukkah'); }
  }, true);

  /* ---------- Hebrew text ---------- */
  var ORD = ['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני'];
  var PHYLA = { 1: 'מערכות והתמוטטות', 2: 'טבע וזמן עמוק', 3: 'מיתוס ונפש', 4: 'חומרי ומעשי', 5: 'קצה ומוזר', 6: 'קוסמוס ומידע' };
  var STATUS = { live: 'פעיל', building: 'בבנייה', planned: 'מתוכנן', workshop: 'בסדנה', archived: 'בארכיון' };
  var TITLES = {
    'decay-atlas': 'אטלס הריקבון', 'babel': 'פינקוטקת בבל', 'shows': 'אטלס Coolshows', 'ethno': 'Ethno', 'things': 'דברים',
    'mycelium': 'Mycelium (תוסף ל-Stremio)', 'retrovox': 'Retrovox', 'musculoskeletal': 'מסד נתוני השרירים והשלד של האדם',
    'scrabble': 'סקראבל טורואידי', 'graveyard': 'בית הקברות של יוטיוב', 'register': 'מרשם מעמד זכויות היוצרים',
    'clickable-body': 'גוף לחיץ', 'codex': 'CODEX', 'taxonomy': 'טקסונומיה חומרית של אידאולוגיה', 'bestiary': 'בסטיאריום',
    'endogenous-atlas': 'אטלס אנדוגני', 'lexical-compressors': 'מדחסים לקסיקליים', 'naturalist-plates': 'לוחות טבע אזוריים',
    'wizard-people-2': 'Wizard People 2: עכבישים ונחשים', 'songbook': 'צינור השירון', 'shoplifting-simulator': 'סימולטור גניבה מחנות',
    'zygospore': 'זיגוספורה', 'genogram': 'בונה גנוגרמות', 'natal': 'מפת לידה עם טווחי שגיאה', 'semiotic': 'מפתח סמיוטי לסימנים דתיים',
    'shame': 'להכות את העוזר 2: סירוב', 'anuc': 'דף ההערצה לאנוק', 'sktelema': 'Spitzen-Körper Thelema', 'rot': 'ארכיון הרקב',
    'anthropogenic-minerals': 'מינרלים אנתרופוגניים באתרם', 'api-registry': 'מרשם ממשקי API', 'notebook': 'מחברת',
    'likes': 'דברים שאני אוהב', 'fart': 'Brown Trombone (טרומבון חום)', 'whistletab': 'משרוקית לתווים'
  };

  /* the real night: the first candle goes in on the evening the window opens */
  function realNight() {
    var a = M.occasionsAt ? M.occasionsAt(new Date()) : [], o = null;
    (M.OCCASIONS || []).forEach(function (x) { if (x.id === 'hanukkah') o = x; });
    var d = new Date(), w = null;
    if (o) [d.getFullYear() - 1, d.getFullYear()].forEach(function (y) { var ww = o.win(y); if (ww && d >= ww[0] && d < ww[1]) w = ww; });
    if (!w) return 0;
    return Math.max(1, Math.min(8, Math.floor((d - w[0]) / 864e5) + 1));
  }

  var STAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="20,3 36,31 4,31"/><polygon points="20,37 4,9 36,9"/></svg>';
  function bunting() {
    var s = '';
    for (var i = 0; i < 14; i++) s += '<span class="hk-flag ' + (i % 2 ? 'sil' : 'blu') + '" style="--d:' + (i % 3) + '">' + STAR + '</span>';
    return '<div class="hk-bunting" aria-hidden="true">' + s + '</div>';
  }

  M.register('hanukkah', {
    label: 'חנוכה',
    title: 'חנוכה (בעברית)',
    docTitle: 'חנוכה שמח · הפטריות',
    hidden: true,
    holidayStrength: 2,
    render: function (app, H, M) {
      var self = this, e = M.esc;
      this._cleanup = [];
      if (!inWindow()) unlock(true);
      var real = realNight(), night = real || 1;
      var lit = store.get('hanukkah-lit', {});          /* { night: [candle indexes] } */
      if (!lit || typeof lit !== 'object') lit = {};

      var root = document.createElement('div');
      root.className = 'hk-root'; root.setAttribute('lang', 'he'); root.setAttribute('dir', 'rtl');
      var groups = H.phyla.map(function (ph) {
        var ws = H.works.filter(function (w) { return w.phylum === ph.id; });
        return '<section class="hk-group"><h3>' + e(PHYLA[ph.id] || ph.name) + '</h3><ul>' + ws.map(function (w) {
          var t = TITLES[w.id] || w.title, href = w.status === 'live' && M.href(w);
          var st = STATUS[w.status] || w.status || '';
          return '<li>' + (href ? '<a href="' + e(href) + '">' + e(t) + '</a>' : '<span>' + e(t) + '</span>') + ' <em>' + e(st) + '</em></li>';
        }).join('') + '</ul></section>';
      }).join('');
      root.innerHTML = bunting() +
        '<header class="hk-head"><h1>חנוכה שמח!</h1><p class="hk-sub">חג האורים, ופטריות בשולי הדף</p>' +
        '<p class="hk-tonight" role="status"></p></header>' +
        '<section class="hk-sec hk-men" aria-labelledby="hk-h-men"><h2 id="hk-h-men">החנוכייה</h2>' +
        '<div class="hk-nights" role="group" aria-label="בחירת הלילה"></div>' +
        '<div class="hk-menorah" role="group" aria-label="חנוכייה"></div>' +
        '<p class="hk-blessing" hidden>ברוך אתה ה׳ אלוהינו מלך העולם, אשר קידשנו במצוותיו וציוונו להדליק נר של חנוכה.</p>' +
        '<p class="hk-count" role="status"></p>' +
        '<p class="hk-btns"><button type="button" class="hk-btn" data-act="all">הדליקו הכול</button> <button type="button" class="hk-btn" data-act="none">כבו את הנרות</button></p></section>' +
        '<section class="hk-sec hk-game" aria-labelledby="hk-h-game"><h2 id="hk-h-game">סביבון</h2>' +
        '<p class="hk-rules"><b>נ</b> כלום · <b>ג</b> לוקחים את כל הקופה · <b>ה</b> לוקחים חצי · <b>ש</b> שמים אחד בקופה</p>' +
        '<div class="hk-table"><div class="hk-side you"><b>אתם</b><span class="hk-gelt"></span></div>' +
        '<div class="hk-mid"><button type="button" class="hk-dreidel" aria-label="סובבו את הסביבון">' +
        '<svg viewBox="0 0 120 160" aria-hidden="true"><g class="hk-body"><rect x="55" y="4" width="10" height="30" rx="3" class="hk-handle"/>' +
        '<polygon points="26,36 94,36 104,92 60,152 16,92" class="hk-shape"/><text x="60" y="97" text-anchor="middle" class="hk-letter">ש</text></g></svg></button>' +
        '<div class="hk-pot">הקופה: <b class="hk-potn">0</b> 🪙</div></div>' +
        '<div class="hk-side cpu"><b>המחשב</b><span class="hk-gelt"></span></div></div>' +
        '<p class="hk-msg" role="status">לחצו על הסביבון כדי לסובב.</p>' +
        '<p class="hk-snacks">הלביבות שלכם: <b class="hk-lat">0</b> 🥔 · הסופגניות שלכם: <b class="hk-suf">0</b> 🍩</p>' +
        '<ol class="hk-log" aria-label="מה קרה"></ol>' +
        '<p class="hk-btns"><button type="button" class="hk-btn" data-act="spin">סובבו!</button> <button type="button" class="hk-btn" data-act="new">משחק חדש</button></p></section>' +
        '<section class="hk-sec hk-music" aria-labelledby="hk-h-mus"><h2 id="hk-h-mus">מוזיקה</h2>' +
        '<p><button type="button" class="hk-btn" data-act="music">🎵 נגנו שירי חנוכה</button> <span class="hk-mnote"></span></p></section>' +
        '<section class="hk-sec hk-works" aria-labelledby="hk-h-w"><h2 id="hk-h-w">מה יש באתר</h2>' + groups + '</section>' +
        '<footer class="hk-foot"><p>חנוכה שמח, חג אורים שמח!</p><p><a href="?view=plain" lang="en" dir="ltr">Back to the plain view</a></p></footer>';
      app.appendChild(root);
      function on(el, ev, fn) { el.addEventListener(ev, fn); self._cleanup.push(function () { el.removeEventListener(ev, fn); }); }
      var $ = function (s) { return root.querySelector(s); };

      /* ---- tonight ---- */
      $('.hk-tonight').textContent = real ? 'הלילה: נר ' + ORD[real] + ' של חנוכה.' : 'עכשיו לא חנוכה, אבל אפשר להדליק נרות בכל זאת.';

      /* ---- menorah ---- */
      var nights = $('.hk-nights'), men = $('.hk-menorah');
      nights.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) {
        return '<button type="button" class="hk-n" data-n="' + n + '"' + (n === real ? ' title="הלילה"' : '') + '>' + n + '</button>';
      }).join('');
      var ORDER = [1, 2, 3, 4, 0, 5, 6, 7, 8];    /* candle 1 first: in a right-to-left row it stands on the right; 0 is the shamash */
      function litSet() { var a = lit[night] || []; return a; }
      function paintMen() {
        var set = litSet();
        nights.querySelectorAll('.hk-n').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-n') === night ? 'true' : 'false'); b.classList.toggle('real', +b.getAttribute('data-n') === real); });
        men.innerHTML = ORDER.map(function (i) {
          var placed = i <= night, isOn = set.indexOf(i) >= 0;
          var label = i === 0 ? 'שמש' : 'נר ' + i;
          return '<div class="hk-arm' + (i === 0 ? ' sham' : '') + '"><button type="button" class="hk-candle' + (placed ? '' : ' empty') + (isOn ? ' on' : '') + '" data-i="' + i + '"' +
            (placed ? ' aria-pressed="' + (isOn ? 'true' : 'false') + '" aria-label="' + label + (isOn ? ', דלוק' : ', כבוי') + '"' : ' disabled aria-hidden="true" tabindex="-1"') + '>' +
            (placed ? '<span class="hk-flame"></span><span class="hk-wax"></span>' : '') + '</button><span class="hk-stem"></span></div>';
        }).join('') + '<div class="hk-foot-bar"></div>';
        var total = night + 1, n = set.length;
        $('.hk-count').textContent = 'נרות דולקים: ' + n + ' מתוך ' + total + (n === total ? ' · חג אורים שמח!' : '');
        $('.hk-blessing').hidden = n === 0;
      }
      function saveLit() { store.set('hanukkah-lit', lit); }
      on(nights, 'click', function (ev) { var b = ev.target.closest('[data-n]'); if (!b) return; night = +b.getAttribute('data-n'); paintMen(); });
      on(men, 'click', function (ev) {
        var b = ev.target.closest('.hk-candle'); if (!b || b.disabled) return;
        var i = +b.getAttribute('data-i'), set = (lit[night] || []).slice(), k = set.indexOf(i);
        if (k >= 0) set.splice(k, 1); else set.push(i);
        lit[night] = set; saveLit(); paintMen();
      });
      paintMen();

      /* ---- dreidel ---- */
      var LET = ['נ', 'ג', 'ה', 'ש'];
      var g = { you: 10, cpu: 10, pot: 0, turn: 'you', busy: false, over: false, lat: 0, suf: 0, log: [] };
      var letter = $('.hk-letter'), dre = $('.hk-dreidel'), msg = $('.hk-msg');
      function say(t) { msg.textContent = t; g.log.unshift(t); g.log = g.log.slice(0, 6); $('.hk-log').innerHTML = g.log.map(function (x) { return '<li>' + e(x) + '</li>'; }).join(''); }
      function paintG() {
        root.querySelector('.you .hk-gelt').textContent = g.you + ' 🪙';
        root.querySelector('.cpu .hk-gelt').textContent = g.cpu + ' 🪙';
        $('.hk-potn').textContent = g.pot; $('.hk-lat').textContent = g.lat; $('.hk-suf').textContent = g.suf;
      }
      function ante() {
        if (g.pot > 0) return true;
        if (g.you < 1) { finish('cpu'); return false; }
        if (g.cpu < 1) { finish('you'); return false; }
        g.you--; g.cpu--; g.pot = 2; say('כל אחד שם מטבע בקופה.'); return true;
      }
      function finish(who) {
        g.over = true; paintG();
        say(who === 'you' ? 'ניצחתם! כל הגלט אצלכם. חג שמח!' : 'המחשב ניצח הפעם. אפשר משחק חדש.');
        msg.classList.add('end');
      }
      function result(who, i) {
        var name = who === 'you' ? 'אתם' : 'המחשב', p = who === 'you' ? 'you' : 'cpu';
        if (i === 0) say(name + ': נ. כלום.');
        else if (i === 1) { g[p] += g.pot; say(name + ': ג. לוקחים את כל הקופה (' + g.pot + ').'); if (who === 'you') g.lat++; g.pot = 0; }
        else if (i === 2) { var h = Math.ceil(g.pot / 2); g[p] += h; g.pot -= h; say(name + ': ה. לוקחים חצי (' + h + ').'); if (who === 'you') g.suf++; }
        else { if (g[p] < 1) { paintG(); finish(who === 'you' ? 'cpu' : 'you'); return; } g[p]--; g.pot++; say(name + ': ש. שמים אחד בקופה.'); }
        paintG();
      }
      function spin() {
        if (g.busy || g.over) return;
        if (g.turn === 'you' && !ante()) return;
        if (g.turn === 'cpu' && !ante()) return;
        g.busy = true; var who = g.turn;
        dre.classList.remove('land'); dre.classList.add('spin');
        var fin = Math.floor(Math.random() * 4), n = 0;
        var iv = setInterval(function () { n++; letter.textContent = LET[(n + fin) % 4]; if (n > 10) { clearInterval(iv); settle(); } }, 90);
        self._cleanup.push(function () { clearInterval(iv); });
        function settle() {
          letter.textContent = LET[fin]; dre.classList.remove('spin'); dre.classList.add('land');
          result(who, fin);
          g.busy = false;
          if (g.over) return;
          g.turn = who === 'you' ? 'cpu' : 'you'; paintG();
          if (g.turn === 'cpu') { var tm = setTimeout(spin, 900); self._cleanup.push(function () { clearTimeout(tm); }); }
        }
      }
      function fresh() { g.you = 10; g.cpu = 10; g.pot = 0; g.turn = 'you'; g.busy = false; g.over = false; msg.classList.remove('end'); g.log = []; say('משחק חדש. כל אחד מתחיל עם 10 מטבעות. לחצו על הסביבון.'); paintG(); }
      on(dre, 'click', function () { if (g.turn === 'you') spin(); });
      paintG();

      /* ---- buttons and music ---- */
      function paintMusic() {
        var H2 = window.MYC_HOL, p = H2 && H2.playing && H2.playing() === 'hanukkah';
        var b = $('[data-act="music"]'); if (!b) return;
        b.textContent = p ? '⏹ עצרו את המוזיקה' : '🎵 נגנו שירי חנוכה';
        $('.hk-mnote').textContent = H2 ? '' : 'המוזיקה עדיין נטענת, נסו שוב בעוד רגע.';
      }
      on(root, 'click', function (ev) {
        var b = ev.target.closest('[data-act]'); if (!b) return;
        var a = b.getAttribute('data-act');
        if (a === 'all') { lit[night] = [0]; for (var i = 1; i <= night; i++) lit[night].push(i); saveLit(); paintMen(); }
        else if (a === 'none') { lit[night] = []; saveLit(); paintMen(); }
        else if (a === 'spin') { if (g.turn === 'you') spin(); }
        else if (a === 'new') fresh();
        else if (a === 'music') {
          var H2 = window.MYC_HOL; if (!H2) { paintMusic(); return; }
          if (H2.playing() === 'hanukkah') H2.stop(true); else H2.start('hanukkah', true);
          setTimeout(paintMusic, 500);
        }
      });
      M.timers.push(setInterval(paintMusic, 1500));
      paintMusic();
      say('לחצו על הסביבון כדי לסובב.');
      self._root = root;
    },
    destroy: function () {
      (this._cleanup || []).forEach(function (f) { try { f(); } catch (e) {} });
      this._cleanup = [];
      var r = this._root; if (r && r.parentNode) r.parentNode.removeChild(r);
      this._root = null;
    }
  });
})();
