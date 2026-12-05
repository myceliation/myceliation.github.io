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
      '<div class="mq" aria-hidden="true"><span>*** WELCOME to my corner of the world wide web *** ' + e(H.site.tagline) + ' *** sign my guestbook!! *** ' +
      e(M.fortune()) + ' *** you are visitor #' + hits + ' *** </span></div>' +
      '<div class="bn468 adunit" aria-label="Advertisement"></div>' +
      '<table class="lay"><tr><td class="lcol">' +
      '<div class="box"><h3>~ Navigation ~</h3><ul class="nav">' +
      '<li><a href="#about">About Me</a></li><li><a href="#works">My Projects</a></li><li><a href="#links">Cool Links</a></li>' +
      '<li><a href="#ring">Webrings</a></li><li><a href="#gb">Guestbook</a></li><li><a href="#mail">E-Mail Me</a></li></ul></div>' +
      '<div class="box center"><h3>Hit Counter</h3><div class="odo">' + digits + '</div><small>You are visitor #' + hits + ' to this page!! (this counter only counts YOU, so i am not spying on you)</small></div>' +
      '<div class="box center"><h3>MIDI Jukebox</h3>' + JUKEBOX.widget({ playLabel: '▶ play MIDI', inst: 'bagpipe' }) + '<small>all songs are public domain!! pick the bagpipe, trust me</small></div>' +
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
    var stopSky = comets();
    this._ctx = function () { JUKEBOX.stop(); stopSky(); };

    /* Pixel comets that cross the starfield behind the page boxes, drawn at one third of
       screen resolution and scaled up without smoothing. */
    function comets() {
      var cv = document.createElement('canvas'), S = 3, raf = 0, list = [], next = 0, gone = false;
      cv.id = 'comets'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;image-rendering:pixelated';
      document.body.appendChild(cv);
      var g = cv.getContext('2d');
      function size() { cv.width = Math.ceil(innerWidth / S); cv.height = Math.ceil(innerHeight / S); }
      size(); addEventListener('resize', size);
      var HEAD = ['#ffffff', '#fff6c0', '#c8f0ff', '#ffd0f0'];
      function spawn() {
        var w = cv.width, h = cv.height, fromLeft = Math.random() < .5, sp = .6 + Math.random() * 1.2;
        list.push({ x: fromLeft ? -5 : w + 5, y: Math.random() * h * .5, vx: (fromLeft ? 1 : -1) * sp, vy: sp * (.25 + Math.random() * .45),
          len: 10 + Math.floor(Math.random() * 18), c: M.pick(HEAD), big: Math.random() < .3 });
      }
      function frame(t) {
        if (gone) return;
        if (t > next) { spawn(); next = t + 3500 + Math.random() * 6000; }
        g.clearRect(0, 0, cv.width, cv.height);
        list = list.filter(function (c) {
          c.x += c.vx; c.y += c.vy;
          for (var i = c.len; i > 0; i--) {
            /* ordered dither: the tail thins out towards its end */
            if ((i * 7) % 10 >= 10 - 10 * (1 - i / c.len)) continue;
            g.fillStyle = i < 3 ? c.c : (i < c.len / 2 ? '#8fb8ff' : '#4a5a9a');
            g.fillRect(Math.round(c.x - c.vx * i), Math.round(c.y - c.vy * i), 1, 1);
          }
          g.fillStyle = c.c; g.fillRect(Math.round(c.x), Math.round(c.y), c.big ? 2 : 1, c.big ? 2 : 1);
          return c.x > -40 && c.x < cv.width + 40 && c.y < cv.height + 40;
        });
        raf = requestAnimationFrame(frame);
      }
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(frame);
      return function () { gone = true; cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); };
    }
  },
  destroy: function () { if (this._ctx) this._ctx(); }
});
