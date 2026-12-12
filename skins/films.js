/* Letterbog: a film-diary parody, c. 2013. Register: lowercase-friendly social film site copy
   ("Favorite films", "Diary", "Watchlist"), posters as text cards, with a Wikipedia thumbnail where one exists.
   The seven favorite and loved films are mixed into the seen grid. Clicking each one gives a small prize
   ('films-favs-found'); finding all seven shows the Favorite films section. */
MYC.register('films', {
  label: 'letterbog',
  title: 'Letterbog',
  docTitle: 'myceliation’s profile • Letterbog',
  render: function (app, H, M) {
    var e = M.esc, F = H.films || { favorites: [], loved: [], watched: [] };
    var stars = M.store.get('films.stars', {});
    var posters = {}, timers = [];
    function pimg(t, y) {
      var u = posters[t + '|' + y];
      return (typeof u === 'string' && u.indexOf('https://upload.wikimedia.org/') === 0) ? '<img src="' + e(u) + '" alt="Poster of ' + e(t) + ' (' + y + ')" loading="lazy" decoding="async" width="200" height="300">' : '';
    }
    function poster(f, big) {
      var h = 0, s = f.title; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
      var url = 'https://letterboxd.com/film/' + f.slug + '/', im = pimg(f.title, f.year);
      return '<a class="poster' + (big ? ' big' : '') + (im ? ' has-img' : '') + '" data-k="' + e(f.title + '|' + f.year) + '" href="' + e(url) + '" style="--h:' + h + '" title="' + e(f.title + ' (' + f.year + ')') + '">' + im +
        '<span class="pt">' + e(f.title) + '</span><span class="py">' + f.year + '</span><span class="pd">' + e(f.director) + '</span></a>';
    }
    function starRow(f) {
      var n = stars[f.slug] || 0;
      return '<span class="stars" data-slug="' + e(f.slug) + '">' + [1, 2, 3, 4, 5].map(function (i) { return '<i data-n="' + i + '" class="' + (i <= n ? 'on' : '') + '">★</i>'; }).join('') + '</span>';
    }
    var all = F.favorites.concat(F.loved);
    var FKEY = 'films-favs-found', favKeys = all.map(function (f) { return f.title + '|' + f.year; });
    var foundF = M.store.get(FKEY, []); if (!Array.isArray(foundF)) foundF = [];
    foundF = foundF.filter(function (k) { return favKeys.indexOf(k) >= 0; });
    var allFound = function () { return favKeys.length > 0 && foundF.length >= favKeys.length; };
    var showFavs = allFound();
    app.innerHTML = '<div class="lb"><header class="top"><span class="logo"><i class="d1"></i><i class="d2"></i><i class="d3"></i> Letterbog</span>' +
      '<nav><a href="#" class="on">Films</a><a href="#diary">Diary</a><a href="#lists">Lists</a><a href="#watch">Watchlist</a></nav></header>' +
      '<section class="prof"><div class="av">m</div><div><h1>myceliation</h1><p>' + e(H.site.tagline) + '</p></div>' +
      '<div class="cnt"><b>' + (F.watched.length || all.length) + '</b><span>Films</span></div><div class="cnt"><b>' + F.favorites.length + '</b><span>Favorites</span></div><div class="cnt"><b>0</b><span>Followers</span></div></section>' +
      '<p class="note fav-lock"' + (showFavs ? ' hidden' : '') + '>Favorite films are hidden. Find them in the list below, or <a href="#" class="fav-show">show them anyway</a>.</p>' +
      '<div class="favwrap"' + (showFavs ? '' : ' hidden') + '><h2>Favorite films</h2><div class="favs">' + F.favorites.map(function (f) { return '<div>' + poster(f, true) + starRow(f) + '</div>'; }).join('') + '</div></div>' +
      '<h2>Favorite scene</h2><blockquote class="scene"><p>' + e(F.scene.text) + '</p><cite>— ' + e(F.scene.film) + ' (' + F.scene.year + ')</cite></blockquote>' +
      '<div class="favwrap"' + (showFavs ? '' : ' hidden') + '><h2 id="lists">Also loved</h2><div class="row">' + F.loved.map(function (f) { return '<div>' + poster(f) + starRow(f) + '</div>'; }).join('') + '</div></div>' +
      '<h2 id="diary">Diary</h2>' + (F.watched.length ? '<table class="diary">' + F.watched.map(function (w) {
        return '<tr><td>' + e(w.date || '') + '</td><td>' + e(w.title) + '</td><td>' + (w.year || '') + '</td></tr>';
      }).join('') + '</table>' : '<p class="note seen-n">Loading the films I have seen…</p><p class="wl-tools"><input type="search" class="seen-q" placeholder="Search films seen" aria-label="Search films seen"></p><div class="seen-list"></div>') +
      '<h2 id="watch">Watchlist</h2><p class="note">From <a href="https://mycelium.myceliation.workers.dev/">Mycelium</a>. <span class="wl-n"></span></p>' +
      '<p class="wl-tools"><input type="search" class="wl-q" placeholder="Search the watchlist" aria-label="Search the watchlist"> <button type="button" class="wl-shuf">Shuffle</button></p><div class="wl-grid"></div>' +
      '<footer>Poster images come from Wikipedia. Films without one get a text card. Links lead to Letterboxd. Your star ratings stay in this browser.</footer></div>';
    app.querySelectorAll('.stars').forEach(function (s) {
      s.addEventListener('click', function (ev) {
        var i = ev.target.closest('[data-n]'); if (!i) return;
        var slug = s.getAttribute('data-slug'), n = +i.getAttribute('data-n');
        stars[slug] = stars[slug] === n ? 0 : n; M.store.set('films.stars', stars);
        s.querySelectorAll('i').forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-n') <= stars[slug]); });
      });
    });
    /* seen list and watchlist come from the Mycelium add-on, loaded only when this view opens */
    var lbUrl = function (f) { return 'https://letterboxd.com/search/films/' + encodeURIComponent(f[0] + (f[1] ? ' ' + f[1] : '')) + '/'; };
    var card = function (f) { var h = 0; for (var i = 0; i < f[0].length; i++) h = (h * 31 + f[0].charCodeAt(i)) % 360;
      var im = pimg(f[0], f[1]);
      return '<a class="poster' + (im ? ' has-img' : '') + '" data-k="' + e(f[0] + '|' + f[1]) + '" href="' + e(lbUrl(f)) + '" style="--h:' + h + '" title="' + e(f[0] + (f[1] ? ' (' + f[1] + ')' : '')) + '">' + im + '<span class="pt">' + e(f[0]) + '</span><span class="py">' + (f[1] || '') + '</span></a>'; };
    var gone = false; this._gone = function () { gone = true; timers.forEach(clearTimeout); timers = []; };
    function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
    /* a broken image falls back to the text card */
    app.addEventListener('error', function (ev) { var t = ev.target; if (t && t.tagName === 'IMG' && t.parentNode) { t.parentNode.classList.remove('has-img'); t.parentNode.removeChild(t); } }, true);
    function confetti() {
      var c = document.createElement('div'), cols = ['#c08b2c', '#6a8f3a', '#7a4b2a', '#4aa3df', '#fff'], h = '';
      c.className = 'lb-conf'; c.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 40; i++) h += '<i style="left:' + Math.floor(Math.random() * 100) + '%;background:' + cols[i % 5] + ';animation-delay:' + (Math.random() * .4).toFixed(2) + 's;--r:' + Math.floor(Math.random() * 720 - 360) + 'deg"></i>';
      c.innerHTML = h; app.appendChild(c);
      timers.push(setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 2600));
    }
    function revealFavs() {
      showFavs = true;
      app.querySelectorAll('.favwrap').forEach(function (n) { n.hidden = false; });
      var l = app.querySelector('.fav-lock'); if (l) l.hidden = true;
    }
    var showLink = app.querySelector('.fav-show');
    if (showLink) showLink.addEventListener('click', function (ev) { ev.preventDefault(); revealFavs(); });
    /* the first click on a hidden favorite gives the prize; later clicks follow the link */
    function prize(ev) {
      var a = ev.target.closest ? ev.target.closest('.seen-list .poster[data-k]') : null;
      if (!a) return;
      var k = a.getAttribute('data-k');
      if (favKeys.indexOf(k) < 0 || foundF.indexOf(k) >= 0) return;
      ev.preventDefault();
      foundF.push(k); M.store.set(FKEY, foundF);
      confetti();
      M.toast('You found one of my favourites (' + foundF.length + ' of ' + favKeys.length + ')', 4000);
      if (allFound() && !showFavs) { revealFavs(); timers.push(setTimeout(function () { M.toast('That is all of them. Favorite films are now on the page.', 4000); }, 1800)); }
    }
    app.addEventListener('click', prize);
    var PER = 120, shownN = PER;
    var P = get('data/film-posters.json').then(function (d) { if (d && typeof d === 'object') posters = d; }, function () {});
    P.then(function () {
      if (gone) return;
      app.querySelectorAll('.poster[data-k]:not(.has-img)').forEach(function (a) {
        var k = a.getAttribute('data-k'), i = k.lastIndexOf('|'), im = pimg(k.slice(0, i), k.slice(i + 1));
        if (im) { a.insertAdjacentHTML('afterbegin', im); a.classList.add('has-img'); }
      });
    });
    var seenBox = app.querySelector('.seen-list');
    if (seenBox) P.then(function () { return get('data/films-seen.json'); }).then(function (L) {
      if (gone) return;
      app.querySelector('.seen-n').textContent = L.length + ' films seen. Each one opens a Letterboxd search.';
      app.querySelector('.prof .cnt b').textContent = L.length;
      var draw = function (q) { q = (q || '').toLowerCase();
        var hit = L.filter(function (f) { return !q || f[0].toLowerCase().indexOf(q) >= 0 || String(f[1]) === q; });
        seenBox.innerHTML = '<div class="row seen-grid">' + hit.slice(0, shownN).map(card).join('') + '</div>' +
          (hit.length > shownN ? '<p class="wl-tools"><button type="button" class="seen-more">Show more</button> <span class="note">' + (hit.length - shownN) + ' left</span></p>' : ''); };
      draw(''); app.querySelector('.seen-q').addEventListener('input', function (ev) { shownN = PER; draw(ev.target.value); });
      seenBox.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('.seen-more')) { shownN += PER; draw(app.querySelector('.seen-q').value); } });
    }).catch(function () { var n = app.querySelector('.seen-n'); if (n) n.textContent = 'The seen list could not load.'; });
    get('data/films-watchlist.json').then(function (W) {
      if (gone) return;
      var grid = app.querySelector('.wl-grid'), q = app.querySelector('.wl-q');
      app.querySelector('.wl-n').textContent = W.length.toLocaleString() + ' films waiting. Here are a few.';
      var pick = function () { var out = []; for (var i = 0; i < 24; i++) out.push(W[Math.floor(Math.random() * W.length)]); return out; };
      var draw = function () { var v = q.value.trim().toLowerCase();
        var L = v ? W.filter(function (f) { return f[0].toLowerCase().indexOf(v) >= 0; }).slice(0, 48) : pick();
        grid.innerHTML = '<div class="row">' + L.map(card).join('') + '</div>' + (v && !L.length ? '<p class="note">Not on the list.</p>' : ''); };
      draw(); q.addEventListener('input', draw); app.querySelector('.wl-shuf').addEventListener('click', function () { q.value = ''; draw(); });
    }).catch(function () { var n = app.querySelector('.wl-n'); if (n) n.textContent = 'The watchlist could not load.'; });
  },
  destroy: function () { if (this._gone) this._gone(); }
});
