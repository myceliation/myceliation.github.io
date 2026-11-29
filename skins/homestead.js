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
      '<div class="uc"><span>⚠ UNDER CONSTRUCTION ⚠</span> <small>this page is always under construction!! come back soon for more updates!!</small></div>' +
      '<pre class="wel">' + e(H.banners.homestead) + '</pre>' +
      '<h1 class="rainbow">to the HOMEPAGE of <u>myceliation</u>!!!</h1>' +
      '<div class="mq" aria-hidden="true"><span>*** WELCOME to my corner of the world wide web *** ' + e(H.site.tagline) + ' *** sign my guestbook!! *** ' +
      e(M.fortune()) + ' *** you are visitor #' + hits + ' *** </span></div>' +
      '<div class="bn468 adunit" aria-label="Advertisement"></div>' +
      '<table class="lay"><tr><td class="lcol">' +
      '<div class="box"><h3>~ Navigation ~</h3><ul class="nav">' +
      '<li><a href="#about">About Me</a></li><li><a href="#works">My Projects</a></li><li><a href="#links">Cool Links</a></li>' +
      '<li><a href="#ring">Webrings</a></li><li><a href="#gb">Guestbook</a></li><li><a href="#mail">E-Mail Me</a></li></ul></div>' +
      '<div class="box center"><h3>Hit Counter</h3><div class="odo">' + digits + '</div><small>You are visitor #' + hits + ' to this page!! (this counter only counts YOU, so i am not spying on you)</small></div>' +
      '<div class="box center"><h3>MIDI Jukebox</h3><button class="midi">▶ play background MIDI</button><br><small>now playing: "Greensleeves" (traditional, c. 1580). public domain!!</small></div>' +
      '<div class="box center"><h3>Awards</h3><div class="award">★ Site of the Day ★<br><small>awarded by myself<br>' + e(M.date(H.site.updated)) + '</small></div>' +
      '<div class="award">☠ Cool Site of the Decay ☠</div></div>' +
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
      '<div class="box" id="mail"><h2>✧ E-Mail Me ✧</h2><pre class="env" aria-hidden="true">  _______\n |\\     /|\n | \\   / |\n |  \\_/  |\n |_______|</pre>' +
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

    var playing = null;
    app.querySelector('.midi').addEventListener('click', function (ev) {
      var btn = ev.currentTarget;
      if (playing) { playing.close(); playing = null; btn.textContent = '▶ play background MIDI'; return; }
      M.egg('midi');
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return M.toast('Your browser cannot play MIDI. Neither could most of them in 1998.');
      var ctx = new AC(); playing = ctx; btn.textContent = '■ stop';
      var N = { E4: 329.63, 'G#4': 415.3, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46 };
      var tune = [['A4', 2], ['C5', 4], ['D5', 2], ['E5', 3], ['F5', 1], ['E5', 2], ['D5', 4], ['B4', 2], ['G4', 3], ['A4', 1], ['B4', 2], ['C5', 4], ['A4', 2],
        ['A4', 3], ['G#4', 1], ['A4', 2], ['B4', 4], ['G#4', 2], ['E4', 4], ['A4', 2], ['C5', 4], ['D5', 2], ['E5', 3], ['F5', 1], ['E5', 2], ['D5', 4], ['B4', 2],
        ['G4', 3], ['A4', 1], ['B4', 2], ['C5', 3], ['B4', 1], ['A4', 2], ['G#4', 3], ['F5', 1], ['G#4', 2], ['A4', 6]];
      var t = ctx.currentTime + .05, beat = .19;
      tune.forEach(function (n) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square'; o.frequency.value = N[n[0]];
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + n[1] * beat * .95);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + n[1] * beat);
        t += n[1] * beat;
      });
      var stopAt = (t - ctx.currentTime) * 1000 + 200;
      setTimeout(function () { if (playing === ctx) { ctx.close(); playing = null; btn.textContent = '▶ play background MIDI'; } }, stopAt);
    });
    this._ctx = function () { if (playing) playing.close(); };
  },
  destroy: function () { if (this._ctx) this._ctx(); }
});
