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
      }).join('') + '</table>' : '<p class="note">No diary entries yet. ' + e(F.note) + '</p>') +
      '<h2 id="watch">Watchlist</h2><p class="note">Coming from <a href="https://mycelium.myceliation.workers.dev/">Mycelium</a>.</p>' +
      '<footer>Posters are text cards; film data and links lead to Letterboxd. Your star ratings stay in this browser.</footer></div>';
    app.querySelectorAll('.stars').forEach(function (s) {
      s.addEventListener('click', function (ev) {
        var i = ev.target.closest('[data-n]'); if (!i) return;
        var slug = s.getAttribute('data-slug'), n = +i.getAttribute('data-n');
        stars[slug] = stars[slug] === n ? 0 : n; M.store.set('films.stars', stars);
        s.querySelectorAll('i').forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-n') <= stars[slug]); });
      });
    });
  }
});
