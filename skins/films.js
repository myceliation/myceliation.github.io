/* Letterbog: a film-diary parody, c. 2013. Register: lowercase-friendly social film site copy
   ("Favorite films", "Diary", "Watchlist"), four favorites on the profile, posters as text cards. */
MYC.register('films', {
  label: 'letterbog',
  title: 'Letterbog',
  docTitle: 'myceliation’s profile • Letterbog',
  render: function (app, H, M) {
    var e = M.esc, F = H.films || { favorites: [], loved: [], watched: [] };
    var stars = M.store.get('films.stars', {});
    function poster(f, big) {
      var h = 0, s = f.title; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
      var url = 'https://letterboxd.com/film/' + f.slug + '/';
      return '<a class="poster' + (big ? ' big' : '') + '" href="' + e(url) + '" style="--h:' + h + '" title="' + e(f.title + ' (' + f.year + ')') + '">' +
        '<span class="pt">' + e(f.title) + '</span><span class="py">' + f.year + '</span><span class="pd">' + e(f.director) + '</span></a>';
    }
    function starRow(f) {
      var n = stars[f.slug] || 0;
      return '<span class="stars" data-slug="' + e(f.slug) + '">' + [1, 2, 3, 4, 5].map(function (i) { return '<i data-n="' + i + '" class="' + (i <= n ? 'on' : '') + '">★</i>'; }).join('') + '</span>';
    }
    var all = F.favorites.concat(F.loved);
    app.innerHTML = '<div class="lb"><header class="top"><span class="logo"><i class="d1"></i><i class="d2"></i><i class="d3"></i> Letterbog</span>' +
      '<nav><a href="#" class="on">Films</a><a href="#diary">Diary</a><a href="#lists">Lists</a><a href="#watch">Watchlist</a></nav></header>' +
      '<section class="prof"><div class="av">m</div><div><h1>myceliation</h1><p>' + e(H.site.tagline) + '</p></div>' +
      '<div class="cnt"><b>' + (F.watched.length || all.length) + '</b><span>Films</span></div><div class="cnt"><b>' + F.favorites.length + '</b><span>Favorites</span></div><div class="cnt"><b>0</b><span>Followers</span></div></section>' +
      '<h2>Favorite films</h2><div class="favs">' + F.favorites.map(function (f) { return '<div>' + poster(f, true) + starRow(f) + '</div>'; }).join('') + '</div>' +
      '<h2>Favorite scene</h2><blockquote class="scene"><p>' + e(F.scene.text) + '</p><cite>— ' + e(F.scene.film) + ' (' + F.scene.year + ')</cite></blockquote>' +
      '<h2 id="lists">Also loved</h2><div class="row">' + F.loved.map(function (f) { return '<div>' + poster(f) + starRow(f) + '</div>'; }).join('') + '</div>' +
      '<h2 id="diary">Diary</h2>' + (F.watched.length ? '<table class="diary">' + F.watched.map(function (w) {
        return '<tr><td>' + e(w.date || '') + '</td><td>' + e(w.title) + '</td><td>' + (w.year || '') + '</td></tr>';
      }).join('') + '</table>' : '<p class="note seen-n">Loading the films I have seen…</p><p class="wl-tools"><input type="search" class="seen-q" placeholder="Search films seen" aria-label="Search films seen"></p><div class="seen-list"></div>') +
      '<h2 id="watch">Watchlist</h2><p class="note">From <a href="https://mycelium.myceliation.workers.dev/">Mycelium</a>. <span class="wl-n"></span></p>' +
      '<p class="wl-tools"><input type="search" class="wl-q" placeholder="Search the watchlist" aria-label="Search the watchlist"> <button type="button" class="wl-shuf">Shuffle</button></p><div class="wl-grid"></div>' +
      '<footer>Posters are text cards; film data and links lead to Letterboxd. Your star ratings stay in this browser.</footer></div>';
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
      return '<a class="poster" href="' + e(lbUrl(f)) + '" style="--h:' + h + '"><span class="pt">' + e(f[0]) + '</span><span class="py">' + (f[1] || '') + '</span></a>'; };
    var gone = false; this._gone = function () { gone = true; };
    function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
    var seenBox = app.querySelector('.seen-list');
    if (seenBox) get('data/films-seen.json').then(function (L) {
      if (gone) return;
      app.querySelector('.seen-n').textContent = L.length + ' films seen. Each one opens a Letterboxd search.';
      app.querySelector('.prof .cnt b').textContent = L.length;
      var draw = function (q) { q = (q || '').toLowerCase();
        var hit = L.filter(function (f) { return !q || f[0].toLowerCase().indexOf(q) >= 0 || String(f[1]) === q; });
        seenBox.innerHTML = '<ul class="seen-ul">' + hit.slice(0, 400).map(function (f) { return '<li><a href="' + e(lbUrl(f)) + '">' + e(f[0]) + '</a> <span class="note">' + (f[1] || '') + '</span></li>'; }).join('') + '</ul>' +
          (hit.length > 400 ? '<p class="note">and ' + (hit.length - 400) + ' more; search to find them.</p>' : ''); };
      draw(''); app.querySelector('.seen-q').addEventListener('input', function (ev) { draw(ev.target.value); });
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
