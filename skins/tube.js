/* YouSpore: a video-site parody, c. 2006. Register: early video-site copy ("Broadcast Yourself",
   "Featured Videos", "Honors for this video", "Added", "From"). Playlists and featured videos are
   real YouTube embeds, loaded only when clicked (privacy-enhanced mode). The works list reads as
   "Most Viewed", but nothing is counted. */
MYC.register('tube', {
  label: 'youspore',
  title: 'YouSpore',
  docTitle: 'YouSpore - Spore Yourself.',
  render: function (app, H, M) {
    var e = M.esc, V = H.videos || { playlists: [], featured: [] };
    var stars = M.store.get('tube.stars', {});
    var NC = 'https://www.youtube-nocookie.com/embed/';

    function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
    function len(s) { var n = 30 + (s.length * 7) % 570; return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); }
    function rate(key) {
      var n = stars[key] || 0;
      return '<span class="ys-stars" data-key="' + e(key) + '">' + [1, 2, 3, 4, 5].map(function (i) { return '<i data-n="' + i + '" class="' + (i <= n ? 'on' : '') + '">★</i>'; }).join('') + '</span>';
    }
    function thumb(title, play) {
      return '<span class="ys-th" style="--h:' + hue(title) + '"' + (play ? ' data-play="' + e(play) + '"' : '') + '><b>' + e(title) + '</b><i>' + len(title) + '</i></span>';
    }
    function card(it) {
      return '<div class="ys-card">' + thumb(it.title) + '<div class="ys-meta"><a href="' + e(it.url) + '">' + e(it.title) + '</a>' +
        '<p>' + e(it.blurb || '') + '</p><small>Added: ' + e(String(it.year || '')) + ' &middot; From: ' + (it.outside ? 'elsewhere on the web' : '<a href="#" data-view="plain">myceliation</a>') + ' &middot; Views: not counted</small>' +
        '<div>' + rate('w-' + it.id) + '</div></div></div>';
    }

    var works = H.works.filter(function (w) { return w.status !== 'workshop' && M.href(w); })
      .map(function (w) { return { id: w.id, title: w.title, url: M.href(w), blurb: w.blurb, year: w.year }; });

    app.innerHTML = '<div class="ys">' +
      '<header class="ys-top"><span class="ys-logo">You<span>Spore</span></span><span class="ys-tag">Spore Yourself&trade;</span>' +
      '<nav class="ys-acct"><a href="#" data-view="plain">Sign Up</a> | <a href="LICENSE">My Account</a> | <a href="#ys-help">Help</a></nav></header>' +
      '<nav class="ys-tabs"><a href="#ys-feat" class="on">Videos</a><a href="#ys-lists">Playlists</a><a href="#ys-most">Channels</a><a href="#ys-lib" data-tab="lib">Library</a><a href="#ys-comm">Community</a></nav>' +
      '<form class="ys-search"><input type="text" name="q" placeholder="" aria-label="Search"> <button>Search</button></form>' +
      '<div class="ys-res" hidden></div>' +
      '<div class="ys-cols"><main>' +
      '<section id="ys-feat"><h2>Featured Videos</h2><div class="ys-player"><p>Click a picture to watch.</p></div>' +
      '<div class="ys-feat">' + V.featured.map(function (f) {
        return '<div class="ys-card">' + thumb(f.title, f.id) + '<div class="ys-meta"><a href="https://www.youtube.com/watch?v=' + e(f.id) + '">' + e(f.title) + '</a>' +
          '<small>From: ' + e(f.by) + '</small><div>' + rate('v-' + f.id) + '</div>' +
          '<p class="ys-hon">Honors for this video: #1 Most Emotional (All Time) &ndash; Music</p></div></div>';
      }).join('') + '</div></section>' +
      '<section id="ys-lists"><h2>Playlists</h2>' + V.playlists.map(function (p) {
        return '<div class="ys-card">' + thumb(p.title, 'list:' + p.list) + '<div class="ys-meta"><a href="https://www.youtube.com/playlist?list=' + e(p.list) + '">' + e(p.title) + '</a>' +
          '<p>' + e(p.blurb) + '</p><small>' + Number(p.count).toLocaleString('en-US') + ' videos</small></div></div>';
      }).join('') + '<p class="ys-note">' + e(V.note || '') + '</p></section>' +
      '<section id="ys-most"><h2>Most Viewed <small>(this channel&rsquo;s works)</small></h2>' + works.map(card).join('') + '</section>' +
      '<section id="ys-pl"><h2>Playlist Shelves <small>(from the real YouTube account)</small></h2><div class="ys-player ys-p2"></div><div class="ys-shelf"><p class="ys-note">Loading playlists...</p></div></section>' +
      '<section id="ys-watched"><h2>Most Watched <small>(channels)</small></h2><div class="ys-chans"><p class="ys-note">Loading channels...</p></div></section>' +
      '<section id="ys-lib" hidden><h2>Library <small>(music)</small></h2><div class="ys-player ys-p2"></div><ol class="ys-songs"><li class="ys-note">Loading songs...</li></ol></section>' +
      '</main><aside>' +
      '<div class="ys-box" id="ys-subs"><h3>Subscriptions</h3><ul class="ys-sublist"><li>Loading...</li></ul></div>' +
      '<div class="ys-box"><h3>Channel: myceliation</h3><p>' + e(H.site.tagline) + '</p><p>Videos: ' + works.length + '<br>Playlists: ' + V.playlists.length + '</p>' +
      '<p><a href="#" class="ys-sub">Subscribe</a></p></div>' +
      '<div class="ys-box"><h3>Elsewhere</h3><ul>' + H.elsewhere.map(function (x) { return '<li>' + M.a(x.url, x.title + ' ' + (x.handle || '')) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="ys-box" id="ys-comm"><h3>Post a Video Response</h3><p>Got a video you think belongs in the salty pond? Send it.</p>' + M.contactForm({ kind: 'video' }) + '</div>' +
      '<div class="ys-box" id="ys-help"><h3>Help</h3><p>Pictures here are colored cards, not frames from the videos. A video only loads from YouTube when you click it.</p></div>' +
      '</aside></div>' +
      '<footer class="ys-foot">Your Account | Help Center | Safety Tips | Copyright Notices | Developer APIs &middot; Copyleft &copy; ' + new Date().getFullYear() + ' myceliation. VPL.</footer></div>';

    var player = app.querySelector('.ys-player'), YS = null, gone = false;
    this._gone = function () { gone = true; };
    function ok(u) { return /^https?:\/\//.test(u) ? u : '#'; }
    function many(ids) { return NC + encodeURIComponent(ids[0]) + '?playlist=' + ids.slice(1, 100).map(encodeURIComponent).join(','); }
    fetch('data/youspore.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (D) {
      if (gone) return; YS = D;
      var q = function (s) { return app.querySelector(s); };
      q('.ys-sublist').innerHTML = D.subs.map(function (c) { return '<li><a href="' + e(ok(c[1])) + '">' + e(c[0]) + '</a></li>'; }).join('');
      q('#ys-subs h3').textContent = 'Subscriptions (' + D.subs.length + ')';
      q('.ys-chans').innerHTML = D.top.map(function (c) { return '<a class="ys-chan" style="--h:' + hue(c[0]) + '" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(c[0]) + '"><b>' + e(c[0]) + '</b><small>watched ' + c[1].toLocaleString('en-US') + ' times</small></a>'; }).join('');
      q('.ys-shelf').innerHTML = D.lists.map(function (p, i) {
        return '<div class="ys-card">' + thumb(p.title).replace('class="ys-th"', 'class="ys-th" data-pl="' + i + '"') + '<div class="ys-meta"><b>' + e(p.title) + '</b><p>' + p.videos.length + ' videos. Click the picture to play the first ' + Math.min(100, p.videos.length) + '.</p>' +
          '<small>' + p.videos.slice(0, 4).map(function (v) { return e(v[1]); }).join(' &middot; ') + ' ...</small></div></div>';
      }).join('');
      q('.ys-songs').innerHTML = D.songs.map(function (s) {
        return '<li><a href="#" data-song="' + e(s[3]) + '">' + e(s[0]) + '</a> <small>' + e(s[1]) + (s[2] ? ' &ndash; ' + e(s[2]) : '') + '</small></li>'; }).join('');
    }).catch(function () { if (gone) return; app.querySelectorAll('.ys-note').forEach(function (n) { if (/^Loading/.test(n.textContent)) n.textContent = 'This part could not load.'; });
      var sl = app.querySelector('.ys-sublist'); if (sl) sl.innerHTML = ''; });
    app.addEventListener('click', function (ev) {
      var tb = ev.target.closest('[data-tab]');
      var tabs = ev.target.closest('.ys-tabs a');
      if (tabs) {
        var lib = tb && tb.getAttribute('data-tab') === 'lib';
        app.querySelectorAll('.ys-tabs a').forEach(function (a) { a.classList.toggle('on', a === tabs); });
        app.querySelectorAll('main > section').forEach(function (sec) { sec.hidden = lib ? sec.id !== 'ys-lib' : sec.id === 'ys-lib'; });
        if (lib) ev.preventDefault();
      }
      var sg = ev.target.closest('[data-song]');
      var pl = ev.target.closest('[data-pl]');
      if (sg || pl) {
        ev.preventDefault();
        var box = ev.target.closest('section').querySelector('.ys-player');
        var src = sg ? NC + encodeURIComponent(sg.getAttribute('data-song')) : (YS && many(YS.lists[+pl.getAttribute('data-pl')].videos.map(function (v) { return v[0]; })));
        if (src) { box.innerHTML = '<iframe src="' + e(src) + '" title="Video player" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>'; box.scrollIntoView({ block: 'nearest' }); }
        return;
      }
      var th = ev.target.closest('[data-play]');
      if (th) {
        var v = th.getAttribute('data-play');
        var src = v.indexOf('list:') === 0 ? NC + 'videoseries?list=' + encodeURIComponent(v.slice(5)) : NC + encodeURIComponent(v);
        player.innerHTML = '<iframe src="' + e(src) + '" title="Video player" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
        player.scrollIntoView({ block: 'nearest' });
        return;
      }
      var st = ev.target.closest('.ys-stars [data-n]');
      if (st) {
        var box = st.parentNode, key = box.getAttribute('data-key'), n = +st.getAttribute('data-n');
        stars[key] = stars[key] === n ? 0 : n; M.store.set('tube.stars', stars);
        box.querySelectorAll('i').forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-n') <= stars[key]); });
        return;
      }
      if (ev.target.closest('.ys-sub')) { ev.preventDefault(); M.toast('You are now subscribed to myceliation. You will be notified of nothing.'); }
    });
    var form = app.querySelector('.ys-search'), res = app.querySelector('.ys-res');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = form.q.value.trim(); if (!q) { res.hidden = true; return; }
      var hits = M.search(q).slice(0, 20);
      res.hidden = false;
      res.innerHTML = '<h2>Search results for <i>' + e(q) + '</i> (' + hits.length + ')</h2>' +
        (hits.length ? hits.map(function (h) { return card({ id: h.id, title: h.title, url: h.url, blurb: h.blurb, year: h.year || '', outside: h.type === 'link' || h.status === 'outside' || h.type === 'elsewhere' }); }).join('') : '<p>No videos found for your search.</p>');
    });
  },
  destroy: function () { if (this._gone) this._gone(); }
});
