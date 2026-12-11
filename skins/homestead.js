/* homestead: a 1998 personal homepage. Marquee, counter, guestbook, MIDI, buttons. */
MYC.register('homestead', {
  label: 'homestead',
  title: 'Homestead',
  rot: function (app, M) {
    var b = app.querySelectorAll('.odo b');
    if (b.length) { var x = M.pick(Array.prototype.slice.call(b)); x.textContent = String((+x.textContent + 9) % 10); }
    var imgs = app.querySelectorAll('img:not(.broke)');
    if (imgs.length && Math.random() < .4) { var im = M.pick(Array.prototype.slice.call(imgs)); im.classList.add('broke'); im.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="88" height="31"><rect width="88" height="31" fill="#3a2a1a"/><text x="44" y="19" font-family="monospace" font-size="8" fill="#c9a676" text-anchor="middle">[composted]</text></svg>'); }
    var mq = app.querySelector('.mq span');
    if (mq) mq.style.animationDuration = (parseFloat(getComputedStyle(mq).animationDuration) + 6) + 's';
  },
  docTitle: '~*~ Welcome to myceliation\'s Homepage!! ~*~',
  render: function (app, H, M) {
    /* occasion extras: marquee line, jukebox tune and title, Anuc's Christmas covers */
    var OL = { newyear: 'HAPPY NEW YEAR', lunarnewyear: 'HAPPY LUNAR NEW YEAR', valentine: "HAPPY VALENTINE'S DAY", mardigras: 'HAPPY MARDI GRAS', stpatrick: "HAPPY ST PATRICK'S DAY",
      easter: 'HAPPY EASTER', aprilfools: "HAPPY APRIL FOOLS' DAY", mayday: 'HAPPY MAY DAY', midsummer: 'HAPPY MIDSUMMER', july4: 'HAPPY FOURTH OF JULY', halloween: 'HAPPY HALLOWEEN',
      muertos: 'HAPPY DIA DE MUERTOS', diwali: 'HAPPY DIWALI', thanksgiving: 'HAPPY THANKSGIVING', hanukkah: 'HAPPY HANUKKAH', yule: 'HAPPY YULE', christmas: 'MERRY CHRISTMAS' };
    var JT = { newyear: 'New Year', lunarnewyear: 'Lunar New Year', valentine: "Valentine's", mardigras: 'Mardi Gras', stpatrick: "St Patrick's", easter: 'Easter', aprilfools: "April Fools'",
      mayday: 'May Day', midsummer: 'Midsummer', july4: 'Fourth of July', halloween: 'Halloween', muertos: 'Dia de Muertos', diwali: 'Diwali', thanksgiving: 'Thanksgiving', hanukkah: 'Hanukkah', yule: 'Yule', christmas: 'Christmas' };
    var occ = M.occasionNow && M.occasionNow(), jbTune = '', jbTitle = 'MIDI Jukebox';
    if (occ && window.JUKEBOX) {
      var want = occ.id === 'yule' ? 'christmas' : occ.id;
      Object.keys(JUKEBOX.TUNES).some(function (k) { if (JUKEBOX.TUNES[k].season === want) { jbTune = k; return true; } return false; });
      if (jbTune) jbTitle = (JT[occ.id] || occ.name) + ' Jukebox!!';
    }
    var anuc = '';
    if (occ && (occ.id === 'christmas' || occ.id === 'yule' || occ.id === 'newyear')) {
      var AC = [['Chestnuts Roasting on an Open Fire', 'p77xela9ZNw'], ['Joy to the World', 'uPaSnP--tCs'], ['Jingle Bells', 'DH8NtfQEmko'], ['Santa Claus Is Coming to Town', 'HQ9CI101cgU'],
        ['All I Want for Christmas Is You', '67IvS5i3v1o'], ['Have Yourself a Merry Little Christmas', 'N64bwLiWlJE']];
      anuc = '<div class="box anuc-xmas" id="anuc-xmas"><h3>Anuc\'s Christmas covers!!</h3><ul class="nav">' + AC.map(function (c) {
        return '<li><a href="https://www.youtube.com/watch?v=' + c[1] + '" target="_blank" rel="noopener">' + M.esc(c[0]) + '</a></li>'; }).join('') +
        '</ul><small>cover videos by Anuc, they open on YouTube!!</small><br><a href="anuc/">See all of Anuc\'s page &raquo;</a></div>';
    }
    var wel = occ && OL[occ.id] ? '*** ' + OL[occ.id] + '!!! *** ' + (occ.emoji || '') + ' ***' : '*** WELCOME to my corner of the world wide web ***';

    var e = M.esc;
    var hits = M.store.get('home.hits', 0) + 1;
    M.store.set('home.hits', hits);
    var digits = String(hits).padStart(6, '0').split('').map(function (d) { return '<b>' + d + '</b>'; }).join('');
    var live = H.works.filter(function (w) { return w.url && w.status !== 'workshop'; });
    var palette = [['#2d1b0e', '#e8c35a'], ['#0b2d1a', '#9fe870'], ['#2a0d2e', '#ff8ef2'], ['#0d1f3a', '#7fd3ff'], ['#3a0d0d', '#ffb36b'], ['#1a1a1a', '#e0e0e0']];

    function button(w, i) {
      var c = palette[i % palette.length];
      var words = w.title.replace(/\(.*\)/, '').trim().split(' ');
      return '<a class="b88" href="' + e(M.href(w)) + '" style="background:' + c[0] + ';color:' + c[1] + '" title="' + e(w.title) + '"><span>' +
        e(words.slice(0, 2).join(' ')) + '</span><i>' + e(w.kind) + '</i></a>';
    }

    app.innerHTML =
      '<div class="hp">' +
      '<div class="uc">' + M.gifPick('construction', 1).map(function (g) { return M.gifImg(g, 'agif', 64); }).join('') + '<span>⚠ UNDER CONSTRUCTION ⚠</span> <small>this page is always under construction!! come back soon for more updates!!</small></div>' +
      '<pre class="wel">' + e(H.banners.homestead) + '</pre>' +
      '<p class="center gifs">' + M.gifPick(M.holiday ? ['xmas'] : ['skull', 'eye', 'skeleton', 'kaleidoscope'], 3).map(function (g) { return M.gifImg(g, 'agif', 90); }).join(' ') + '</p>' +
      '<h1 class="rainbow">to the HOMEPAGE of <u>myceliation</u>!!!</h1>' +
      '<div class="mq" aria-hidden="true"><span>' + wel + ' ' + e(H.site.tagline) + ' *** sign my guestbook!! *** ' +
      e(M.fortune()) + ' *** you are visitor #' + hits + ' *** </span></div>' +
      '<div class="bn468 adunit" aria-label="Advertisement"></div>' +
      '<table class="lay"><tr><td class="lcol">' +
      '<div class="box"><h3>~ Navigation ~</h3><ul class="nav">' +
      '<li><a href="#about">About Me</a></li><li><a href="#works">My Projects</a></li><li><a href="#links">Cool Links</a></li>' +
      '<li><a href="#ring">Webrings</a></li><li><a href="#gb">Guestbook</a></li><li><a href="#mail">E-Mail Me</a></li><li><a href="anuc/">My Anuc fan page!!</a></li></ul></div>' +
      '<div class="box"><h3>~ My Pages ~</h3><ul class="nav">' + M.PAGES.map(function (q) { return '<li><a href="' + q[0] + '/">' + e(q[1]) + '</a>' + (q[0] === 'anuc' || q[0] === 'toys' || q[0] === 'aquarium' ? ' <span class="new">NEW!</span>' : '') + '</li>'; }).join('') + '</ul></div>' +
      '<div class="box center"><h3>Hit Counter</h3><div class="odo">' + digits + '</div><small>You are visitor #' + hits + ' to this page!! (this counter only counts YOU, so i am not spying on you)</small></div>' +
      '<div class="box center"><h3>' + e(jbTitle) + '</h3>' + JUKEBOX.widget({ playLabel: '▶ play MIDI', inst: 'bagpipe', tune: jbTune }) + '<small>all songs are public domain!! pick the bagpipe, trust me</small></div>' + anuc +
      '<div class="box center skybox"><h3>My Sky Booklet</h3><p><small>Things fly across the stars behind this page!! Click them when they go over empty sky and they go in my booklet.</small></p><p class="sk-n">loading the sky...</p><div class="sk-track"><div class="sk-bar"></div></div><p><button type="button" class="midi sk-open" disabled>Open my booklet</button><br><a href="#" class="sk-reset"><small>Reset my booklet</small></a></p></div>' +
      '<div class="box center"><h3>Send a kiss</h3><button type="button" class="midi kiss-btn">Send a kiss</button><br><small>they float up and you can drag them anywhere!!</small></div>' +
      '<div class="box center"><h3>Awards</h3><div class="award">★ Site of the Day ★<br><small>awarded by myself<br>' + e(M.date(H.site.updated)) + '</small></div>' +
      '<div class="award">☠ Cool Site of the Decay ☠</div></div>' +
      '<div class="box center"><h3>My Pets</h3>' + M.gifPick(['frog', 'insect', 'computer'], 3).map(function (g) { return M.gifImg(g, 'agif', 80); }).join('<br>') + '<br><small>they are free!! ' + M.gifCredit() + '</small></div>' +
      '<div class="box center tiny"><p>Best viewed in <b>Netscape Navigator 4.0</b><br>at 800 × 600</p><p>This page is<br><b>Y2K COMPLIANT</b></p><p><a href="LICENSE">© all rights reversed</a></p></div>' +
      '</td><td class="mcol">' +
      '<div class="box" id="about"><h2>✧ About Me ✧</h2><p>Hi!! Welcome to my homepage on the World Wide Web!! My name is <b>myceliation</b> and this is my little corner of cyberspace. ' +
      'Here you will find all my projects, my favorite links, and lots more. Most of my stuff is about things that got left behind: abandoned places, wild food, old pictures, and books nobody owns anymore.</p>' +
      '<p><b>Things I like:</b> mushrooms, abandoned places, old maps, public domain stuff, free software, and anything nobody else wants.</p>' +
      '<p>I made this whole page myself in Notepad!! Feel free to take anything you want, it is all under the <a href="LICENSE">Viral Public License</a>. Just keep the license on it.</p></div>' +
      '<div class="box" id="works"><h2>✧ My Projects ✧</h2><ul class="proj">' + H.works.filter(function (w) { return w.status !== 'workshop'; }).map(function (w) {
        var tag = w.status === 'live' ? '<span class="new">NEW!</span>' : w.status === 'building' ? '<span class="uc-s">under construction</span>' : w.status === 'archived' ? '<span class="old">archived</span>' : '<span class="old">coming soon!</span>';
        return '<li>' + M.a(M.href(w), w.title) + ' ' + tag + '<br><small>' + e(w.blurb) + '</small></li>';
      }).join('') + '</ul><h3>Link to me!! Grab a button:</h3><p class="btns"><img src="img/button-88x31.svg" width="88" height="31" alt="myceliation 88x31 button"> ' +
      live.map(button).join(' ') + '</p></div>' +
      '<div class="box" id="links"><h2>✧ Cool Links ✧</h2><p>These are my favorite sites on the whole World Wide Web. Check them out!!</p><ul class="cool">' +
      H.links.map(function (l) { return '<li>' + M.a(l.url, l.title) + ' — ' + e(l.blurb) + '</li>'; }).join('') + '</ul>' +
      '<p>Find me elsewhere: ' + H.elsewhere.map(function (x) { return M.a(x.url, x.title); }).join(' | ') + '</p></div>' +
      '<div class="box" id="gb"><h2>✧ Guestbook ✧</h2><p>Please sign my guestbook before you go!! It only takes a minute. (Your entry will be public, so do not put anything private in it.)</p>' +
      '<p class="gbb"><a class="bigb" href="' + e(M.issueUrl('[guestbook] Hello from ', 'Name:\nWebsite:\nHow did you find this page:\nMessage:\n')) + '">✎ Sign My Guestbook</a> ' +
      '<a class="bigb" href="' + e(H.site.repo + '/issues?q=' + encodeURIComponent('[guestbook] in:title')) + '">📖 Read My Guestbook</a></p></div>' +
      '<div class="box" id="mail"><h2>✧ E-Mail Me ✧</h2>' + M.gifPick('web', 1).map(function (g) { return '<p class="center">' + M.gifImg(g, 'agif', 90) + '</p>'; }).join('') +
      '<p>' + e(H.site.contact.text) + '</p><p>' + e(H.site.contact.note) + '</p>' + M.contactForm({ kind: 'guestbook' }) + '</div>' +
      '</td></tr></table>' +
      '<div class="box center" id="ring"><h3>~ This site is a member of ' + e(H.ring.name) + ' ~</h3>' +
      M.ringBanner('classic') +
      '<p><small>' + e(H.ring.join) + '</small></p></div>' +
      '<div class="bn468 adunit" aria-label="Advertisement"></div><p class="center tiny">SporeExchange banner network · <a href="ring/">get your FREE banner</a></p>' +
      '<p class="center tiny">Last updated ' + (function (d) { var p = d.split('-'); return p[1] + '/' + p[2] + '/' + p[0].slice(2); })(H.site.updated) + '</p><p class="center tiny">Save this page to your hard drive: ' + M.exportButtons(' | ') + '</p>' +
      '<p class="center"><a href="#" data-view="plain">&lt;&lt; back to my main page</a></p>' +
      '</div>';

    var BN = ['bn-a', 'bn-b', 'bn-c', 'bn-d'], bi = 0;
    function banners() {
      if (!M.adsOn()) { app.querySelectorAll('.bn468').forEach(function (b) { b.hidden = true; }); return; }
      app.querySelectorAll('.bn468').forEach(function (b) {
        var ad = M.pick(M.adsFor('homestead'));
        b.className = 'bn468 adunit ' + BN[bi++ % BN.length];
        b.innerHTML = M.adLink(ad, '', 'bnlink') + '<span class="bh">' + e(ad.head) + '</span><span class="bb">' + e(ad.body) + '</span><span class="bc">' + e(ad.cta) + ' »</span>';
        var a = b.querySelector('a'); a.setAttribute('aria-label', ad.head + ': ' + ad.cta);
      });
    }
    banners();
    M.timers.push(setInterval(banners, 7000));

    JUKEBOX.wire(app.querySelector('.jukebox'), function () { M.egg('midi'); });
    var stopSky = sky();
    var stopKiss = kisses();
    this._ctx = function () { JUKEBOX.stop(); stopSky(); stopKiss(); };

    /* ---------- the sky booklet ---------- */
    function sky() {
      var S = 4, gone = false, raf = 0, list = [], parts = [], next = 0, last = 0, album = null, cv, g, SK = null;
      var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var IGNORE = '.box, a, button, input, select, textarea, label, summary, nav, p, h1, h2, h3, pre, li, .mq, .uc, #bar, .agif, .kiss, .skyalb, .bn468, .jukebox, [data-view]';
      var nEl = app.querySelector('.sk-n'), barEl = app.querySelector('.sk-bar'), openBtn = app.querySelector('.sk-open');
      function book() { var b = M.store.get('sky', {}); return b && typeof b === 'object' ? b : {}; }
      function count() { var b = book(), n = 0; SK.K.forEach(function (k) { if (b[k.id] && b[k.id].n) n++; }); return n; }
      function stamp() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
      function showDate(iso) { var p = String(iso).split('-'); return p.length === 3 ? p[1] + '/' + p[2] + '/' + p[0].slice(2) : iso; }
      function refresh() {
        if (!SK) return;
        var n = count(), N = SK.K.length;
        if (nEl) nEl.textContent = n + ' of ' + N;
        if (barEl) barEl.style.width = Math.round(100 * n / N) + '%';
        if (openBtn) openBtn.disabled = false;
      }
      function ensure(cb) {
        if (window.MYCSKY) { SK = window.MYCSKY; return cb(); }
        var sc = document.createElement('script'); sc.src = 'assets/sky.js'; sc.id = 'sky-js';
        sc.onload = function () { if (gone) return; SK = window.MYCSKY; cb(); };
        sc.onerror = function () { if (nEl) nEl.textContent = 'the sky is cloudy today (file missing)'; };
        document.head.appendChild(sc);
      }

      function start() {
        cv = document.createElement('canvas');
        cv.id = 'comets'; cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;image-rendering:pixelated';
        document.body.appendChild(cv);
        g = cv.getContext('2d');
        size(); addEventListener('resize', size);
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey);
        if (openBtn) openBtn.addEventListener('click', openAlbum);
        var rs = app.querySelector('.sk-reset'); if (rs) rs.addEventListener('click', function (ev) { ev.preventDefault(); reset(); });
        refresh();
        next = 1200;
        raf = requestAnimationFrame(frame);
      }
      function size() { cv.width = Math.ceil(innerWidth / S); cv.height = Math.ceil(innerHeight / S); }

      function spawn(k) {
        k = k || SK.pick();
        var w = cv.width, h = cv.height, o;
        if (reduce) {
          o = { k: k, x: 10 + Math.random() * (w - 20), y: 8 + Math.random() * h * .55, ux: Math.random() < .5 ? 1 : -1, uy: .2, vx: 0, vy: 0, age: 0, life: 6500, base: 0, ph: 0 };
        } else {
          var fromLeft = Math.random() < .5, sp = k.sp[0] + Math.random() * (k.sp[1] - k.sp[0]), dir = fromLeft ? 1 : -1;
          var vy = sp * k.vy * (Math.random() < .2 ? -.5 : 1);
          var y0 = k.g === 'meteor' ? Math.random() * h * .3 : 6 + Math.random() * h * .5;
          var len = Math.sqrt(sp * sp + vy * vy);
          o = { k: k, x: fromLeft ? -k.wd - 4 : w + k.wd + 4, y: y0, vx: dir * sp, vy: vy, ux: dir * sp / len, uy: vy / len, age: 0, life: 0, base: y0, ph: Math.random() * 6 };
        }
        list.push(o);
        return o;
      }
      function burst(o) {
        var cols = SK.colours(o.k), n = 26 + o.k.wd * 2;
        for (var i = 0; i < n; i++) {
          var a = Math.random() * 6.283, v = .4 + Math.random() * 1.6;
          parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .2, life: 28 + Math.random() * 26, c: cols[i % cols.length] });
        }
      }
      function frame(t) {
        if (gone) return;
        var dt = last ? Math.min(3, (t - last) / 16.7) : 1; last = t;
        if (t > next && list.length < 3) { spawn(); next = t + (reduce ? 7000 : 4500) + Math.random() * 6500; }
        g.clearRect(0, 0, cv.width, cv.height);
        list = list.filter(function (o) {
          var alpha = 1;
          if (reduce) {
            o.age += dt * 16.7; alpha = Math.min(1, o.age / 900, (o.life - o.age) / 900);
            if (o.age > o.life) return false;
          } else {
            o.x += o.vx * dt; o.base += o.vy * dt;
            o.y = o.base + (o.k.wob ? Math.sin(t / 420 + o.ph) * o.k.wob : 0);
            if (o.k.wob) { o.uy = o.vy / Math.max(.2, Math.abs(o.vx)) * Math.sign(o.vx) * .5; }
            if (o.x < -60 || o.x > cv.width + 60 || o.y > cv.height + 40 || o.y < -40) return false;
          }
          SK.drawKind(g, o.k, o.x, o.y, reduce ? 1 : o.ux, reduce ? .2 : o.uy, t, { alpha: alpha });
          return true;
        });
        parts = parts.filter(function (p) {
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .03 * dt; p.life -= dt;
          g.globalAlpha = Math.max(0, Math.min(1, p.life / 20)); g.fillStyle = p.c;
          g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); g.globalAlpha = 1;
          return p.life > 0;
        });
        raf = requestAnimationFrame(frame);
      }

      function onDown(ev) {
        if (gone || !SK || (ev.button && ev.button > 0)) return;
        var tg = ev.target;
        if (tg && tg.closest && tg.closest(IGNORE)) return;
        var cx = ev.clientX / S, cy = ev.clientY / S;
        for (var i = list.length - 1; i >= 0; i--) {
          var o = list[i], rx = Math.max(o.k.wd / 2 + 3, 6), ry = Math.max(o.k.h / 2 + 3, 6);
          if (Math.abs(cx - o.x) <= rx + 2 && Math.abs(cy - o.y) <= ry + 2) { list.splice(i, 1); catchIt(o); return; }
        }
      }
      function catchIt(o) {
        burst(o);
        var b = book(), e = b[o.k.id], fresh = !(e && e.n);
        b[o.k.id] = { n: (e && e.n || 0) + 1, d: e && e.d || stamp() };
        M.store.set('sky', b);
        refresh();
        M.toast(fresh ? 'You caught the ' + o.k.n + '!! NEW in your booklet (' + count() + ' of ' + SK.K.length + ').' : 'Caught another ' + o.k.n + '. You have seen ' + b[o.k.id].n + '.', 3500);
        if (album) buildAlbum();
      }

      /* the album */
      function openAlbum() {
        if (!SK || album) return;
        album = document.createElement('div');
        album.className = 'box skyalb'; album.setAttribute('role', 'dialog'); album.setAttribute('aria-label', 'My Sky Booklet');
        document.body.appendChild(album);
        buildAlbum();
        var cl = album.querySelector('.sk-close'); if (cl) cl.focus();
      }
      function closeAlbum() { if (album) { album.remove(); album = null; if (openBtn) openBtn.focus(); } }
      function onKey(ev) { if (ev.key === 'Escape' && album) closeAlbum(); }
      function buildAlbum() {
        var b = book(), keepScroll = album.scrollTop;
        album.innerHTML = '<h2>✧ My Sky Booklet ✧</h2><p class="center">You have found <b>' + count() + ' of ' + SK.K.length + '</b> things in the sky!! ' +
          '<button type="button" class="sk-close">Close the booklet</button> <a href="#" class="sk-reset2">Reset my booklet</a></p><div class="skygrid"></div>';
        var grid = album.querySelector('.skygrid');
        SK.K.forEach(function (k) {
          var e = b[k.id], got = !!(e && e.n), d = document.createElement('div');
          d.className = 'slot' + (got ? ' got' : '');
          d.innerHTML = '<div class="no">No. ' + String(k.no).padStart(2, '0') + (got ? ' · ' + SK.rarName(k) : '') + '</div><div class="pv"></div>' +
            '<div class="nm">' + M.esc(got ? k.n : '???') + '</div>' +
            (got ? '<div class="seen">first seen ' + M.esc(showDate(e.d)) + ' · seen ' + e.n + ' time' + (e.n > 1 ? 's' : '') + '</div><ul>' + k.f.map(function (x) { return '<li>' + M.esc(x) + '</li>'; }).join('') + '</ul>'
              : '<div class="seen">not seen yet</div>');
          d.querySelector('.pv').appendChild(SK.preview(k, got));
          grid.appendChild(d);
        });
        album.querySelector('.sk-close').addEventListener('click', closeAlbum);
        album.querySelector('.sk-reset2').addEventListener('click', function (ev) { ev.preventDefault(); reset(); });
        album.scrollTop = keepScroll;
      }
      function reset() {
        if (!confirm('Really throw away everything in My Sky Booklet? You will have to catch them all again!!')) return;
        M.store.set('sky', {}); refresh(); if (album) buildAlbum();
      }

      ensure(start);
      /* test hook: lets a tester make a particular object appear on purpose */
      window.__skyForce = function (id, px, py) {
        if (!SK || !cv) return null;
        var o = spawn(SK.by[id]); list.length = 0; list.push(o);
        if (px != null) { o.x = px / S; o.y = py / S; o.base = o.y; o.vx = 0; o.vy = 0; }
        return { x: o.x * S, y: o.y * S };
      };
      return function () {
        gone = true; cancelAnimationFrame(raf);
        removeEventListener('resize', size);
        document.removeEventListener('pointerdown', onDown);
        document.removeEventListener('keydown', onKey);
        closeAlbum(); if (cv) cv.remove();
        delete window.__skyForce;
        var sj = document.getElementById('sky-js'); if (sj && !window.MYCSKY) sj.remove();
      };
    }

    /* ---------- kisses ---------- */
    function kisses() {
      var CAP = 30, gone = false, els = [], btn = app.querySelector('.kiss-btn'), n = 0;
      var PAL = { r: '#e8203a', R: '#a00f26', p: '#ff7bb5', P: '#c43c82', w: '#ffffff', v: '#b27bff', V: '#6a3fb8' };
      var ART = [
        ['..rr...rr..', '.rrrr.rrrr.', 'rwrrrrrrrrr', 'rrrrrrrrrrr', '.rrrrrrrrr.', '..rrrrrrr..', '...rrrrr...', '....rrr....', '.....r.....'].map(function (r) { return r.replace(/^(.)/, '$1'); }),
        ['..pp...pp..', '.pwpp.pppp.', 'ppwpppppppp', 'pppppppppPP', '.pppppppPP.', '..pppppPP..', '...pppPP...', '....pPP....', '.....P.....'],
        ['..vv...vv..', '.vwvv.vvvv.', 'vvwvvvvvvvv', 'vvvvvvvvvVV', '.vvvvvvvVV.', '..vvvvvVV..', '...vvvVV...', '....vVV....', '.....V.....'],
        /* lips */
        ['.rrr...rrr.', 'rrrrrrrrrrr', 'RRRRRRRRRRR', 'rrrrrrrrrrr', '.rrrrrrrrr.', '...rrrrr...']
      ];
      function url(a) {
        var c = document.createElement('canvas'), x = c.getContext('2d'), Z = 4;
        c.width = a[0].length * Z; c.height = a.length * Z;
        a.forEach(function (row, y) { row.split('').forEach(function (ch, i) { if (ch !== '.') { x.fillStyle = PAL[ch]; x.fillRect(i * Z, y * Z, Z, Z); } }); });
        return c.toDataURL('image/png');
      }
      var URLS = ART.map(url);
      function drag(el) {
        var d = null;
        el.addEventListener('pointerdown', function (ev) {
          if (ev.button > 0) return;
          ev.preventDefault();
          var r = el.getBoundingClientRect();
          el.style.transition = 'none';
          el.style.left = (r.left + scrollX) + 'px'; el.style.top = (r.top + scrollY) + 'px';
          d = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
          try { el.setPointerCapture(ev.pointerId); } catch (x) {} el.classList.add('held');
        });
        el.addEventListener('pointermove', function (ev) {
          if (!d) return;
          el.style.left = (ev.clientX + scrollX - d.dx) + 'px'; el.style.top = (ev.clientY + scrollY - d.dy) + 'px';
        });
        function up() { d = null; el.classList.remove('held'); }
        el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      }
      function send() {
        if (gone || !btn) return;
        while (els.length >= CAP) els.shift().remove();
        var r = btn.getBoundingClientRect(), el = document.createElement('img'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.className = 'kiss'; el.alt = 'a kiss'; el.draggable = false; el.src = URLS[n++ % URLS.length];
        el.width = el.src ? 44 : 44;
        var x0 = r.left + scrollX + r.width / 2 - 22 + (Math.random() - .5) * 40, y0 = r.top + scrollY - 10;
        el.style.left = x0 + 'px'; el.style.top = y0 + 'px';
        document.body.appendChild(el); els.push(el); drag(el);
        if (reduce) { el.style.top = (y0 - 70) + 'px'; }
        else requestAnimationFrame(function () { requestAnimationFrame(function () {
          if (gone || el.classList.contains('held')) return;
          el.style.transition = 'top 1.6s cubic-bezier(.2,.7,.3,1), left 1.6s ease-in-out';
          el.style.top = (y0 - 90 - Math.random() * 90) + 'px'; el.style.left = (x0 + (Math.random() - .5) * 120) + 'px';
        }); });
      }
      if (btn) btn.addEventListener('click', send);
      return function () { gone = true; if (btn) btn.removeEventListener('click', send); els.forEach(function (e) { e.remove(); }); els = []; };
    }
  },
  destroy: function () { if (this._ctx) this._ctx(); }
});
