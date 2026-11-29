/* Hyphae: a microblog parody set in 2009. Register: 140-character updates, "What are you
   doing?", @replies, favorites with a star, "about 2 hours ago from web". No algorithm. */
MYC.register('feed', {
  label: 'hyphae',
  title: 'Hyphae',
  docTitle: 'Hyphae / myceliation',
  rot: function (app, M) {
    var ps = app.querySelectorAll('.tl li .txt:not(.tomb)');
    if (!ps.length) return;
    var p = M.pick(Array.prototype.slice.call(ps));
    p.classList.add('tomb');
    p.textContent = M.pick(['This update has been decomposed.', 'This status is unavailable.', 'Hyphae is over capacity. Please wait a moment and try again.']);
  },
  render: function (app, H, M) {
    var e = M.esc;
    var favs = M.store.get('feed.fruits', {});
    var tab = 'home';

    function ago(d) {
      var p = d.split('-'), then = new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1), days = Math.round((Date.now() - then) / 864e5);
      if (!p[1]) return 'sometime in ' + p[0] + ' from web';
      if (days < 1) return 'about ' + Math.max(1, new Date().getHours()) + ' hours ago from web';
      if (days === 1) return 'about 1 day ago from web';
      if (days < 30) return 'about ' + days + ' days ago from web';
      return M.date(d) + ' from web';
    }
    function short(u) { return u ? u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : ''; }
    function clip(text, url) {
      var room = 140 - (url ? short(url).length + 1 : 0);
      return text.length > room ? text.slice(0, room - 1).replace(/\s+\S*$/, '') + '…' : text;
    }
    function updates() {
      var list = H.log.map(function (l, i) { return { id: 'log' + i, date: l.date, text: l.text, work: M.work(l.work) }; });
      H.works.filter(function (w) { return w.status === 'live' || w.status === 'building'; }).forEach(function (w) {
        list.push({ id: 'w-' + w.id, date: String(w.year), text: (w.status === 'live' ? w.title + ': ' : 'working on ' + w.title + ': ') + w.blurb.charAt(0).toLowerCase() + w.blurb.slice(1), work: w });
      });
      return list;
    }
    function av(size) {
      return '<svg viewBox="0 0 40 40" width="' + size + '" height="' + size + '" aria-hidden="true"><rect width="40" height="40" fill="#2f3b2a"/><path d="M8 22c0-8 5-13 12-13s12 5 12 13z" fill="#c9a676"/><path d="M17 22h6l1 9h-8z" fill="#efe6d2"/><circle cx="15" cy="16" r="1.6" fill="#fff"/><circle cx="23" cy="13" r="1.6" fill="#fff"/></svg>';
    }
    function hashify(s) {
      return s.replace(/#([a-z0-9]+)/gi, function (m, t) { return '<a href="#" data-tag="' + t.toLowerCase() + '">#' + t + '</a>'; });
    }
    function update(p) {
      var w = p.work, u = w ? M.href(w) : null, f = !!favs[p.id];
      var tag = w && w.tags[0] ? ' #' + w.tags[0].replace(/\s+/g, '') : '';
      var body = clip(p.text, u ? u + tag : tag);
      return '<li><span class="av">' + av(48) + '</span><span class="bd"><b><a href="#" data-tab="home">myceliation</a></b> ' +
        '<span class="txt">' + hashify(e(body)) + (u ? ' <a href="' + e(u) + '">' + e(short(u)) + '</a>' : '') + hashify(e(tag)) + '</span>' +
        '<span class="meta">' + e(ago(p.date)) + ' · <a href="' + e(M.issueUrl('@myceliation ', '')) + '">reply</a> · <a href="#" data-share="' + e(u || H.site.url) + '">respore</a>' +
        (u ? ' · <a href="' + e(M.wayback(u)) + '">archived</a>' : '') + '</span></span>' +
        '<a href="#" class="star' + (f ? ' on' : '') + '" data-fav="' + p.id + '" title="' + (f ? 'un-favorite this update' : 'favorite this update') + '">' + (f ? '★' : '☆') + '</a></li>';
    }
    function promoted() {
      var ad = M.pick(M.adsFor('feed'));
      return '<li class="promo adunit"><span class="av"><svg viewBox="0 0 40 40" width="48" height="48" aria-hidden="true"><rect width="40" height="40" fill="#4b3a2a"/><path d="M6 26c6-6 22-6 28 0" stroke="#c9a676" stroke-width="3" fill="none"/><circle cx="20" cy="15" r="5" fill="#c9a676"/></svg></span>' +
        '<span class="bd"><b>thesoil</b> <span class="txt">' + e(clip(ad.head + ' ' + ad.body, null)) + ' ' + M.adLink(ad, ad.cta) + '</span>' +
        '<span class="meta">Promoted by The Soil. Nobody paid for this.</span></span></li>';
    }
    function main() {
      if (tab === 'replies') return '<h2>@Replies</h2><p class="empty">No one has replied to you yet. When someone does, it will show up here.</p>';
      if (tab === 'dm') return '<h2>Direct Messages</h2><p class="empty">' + e(H.site.contact.text) + ' ' + e(H.site.contact.note) + '</p>' + M.contactForm();
      if (tab === 'favs') {
        var fl = updates().filter(function (p) { return favs[p.id]; });
        return '<h2>Favorites</h2>' + (fl.length ? '<ol class="tl">' + fl.map(update).join('') + '</ol>' : '<p class="empty">You haven\'t marked any updates as favorites yet. Click the star next to an update to save it here.</p>');
      }
      var list = updates();
      var head = 'Home';
      if (tab.indexOf('tag:') === 0) {
        var t = tab.slice(4);
        head = 'Real-time results for #' + t;
        list = list.filter(function (p) { return p.work && p.work.tags.some(function (x) { return x.replace(/\s+/g, '') === t; }); });
      }
      return '<form class="what"><label for="what">What are you doing?</label><span class="count">140</span>' +
        '<textarea id="what" maxlength="140" rows="2"></textarea><button type="submit">update</button></form>' +
        '<h2>' + e(head) + '</h2><ol class="tl">' + list.map(function (p, i) { return update(p) + ((i === 2 || i % 6 === 5) && M.adsOn() ? promoted() : ''); }).join('') + '</ol>' +
        '<p class="more"><button data-more>more</button></p>';
    }
    function render() {
      var nUp = updates().length;
      app.innerHTML = '<div class="tw"><header class="top"><a href="#" data-tab="home" class="logo">hyphae</a><nav><a href="#" data-tab="home">Home</a> <a href="#" data-tab="dm">Profile</a> <a href="#" data-export="json">Settings</a> <a href="?view=plain" data-view="plain">Sign out</a></nav></header>' +
        '<div class="cols"><main class="col">' + main() + '</main>' +
        '<aside class="side"><div class="me">' + av(31) + ' <b>myceliation</b><br><span class="sm">' + nUp + ' updates</span></div>' +
        '<table class="stats"><tr><td><b>0</b><br>following</td><td><b>∞</b><br>followers</td><td><b>' + nUp + '</b><br>updates</td></tr></table>' +
        '<ul class="menu">' + [['home', 'Home'], ['replies', '@myceliation'], ['dm', 'Direct Messages'], ['favs', 'Favorites']].map(function (x) {
          return '<li' + (tab === x[0] ? ' class="on"' : '') + '><a href="#" data-tab="' + x[0] + '">' + x[1] + '</a></li>';
        }).join('') + '</ul>' +
        '<form class="fs"><input name="q" aria-label="Search"> <button type="submit">Search</button></form>' +
        '<h4>Trending Topics</h4><ul class="trends">' + M.tagCounts().slice(0, 10).map(function (t) {
          return '<li><a href="#" data-tag="' + e(t.tag.replace(/\s+/g, '')) + '">' + e(t.tag) + '</a></li>';
        }).join('') + '</ul>' +
        '<h4>Suggested Users</h4><ul class="sugg">' + H.links.slice().sort(function () { return Math.random() - .5; }).slice(0, 4).map(function (l) {
          return '<li>' + M.a(l.url, l.title) + '</li>';
        }).join('') + '</ul><p class="sm"><a href="feed.xml">RSS feed of myceliation\'s updates</a></p></aside></div>' +
        '<footer class="foot">© 2026 Hyphae · <a href="#" data-view="plain">About Us</a> · <a href="#" data-tab="dm">Contact</a> · <a href="ring/">Blog</a> · <a href="data/hub.json">API</a> · <a href="LICENSE">Terms</a> · <a href="LICENSE">Privacy</a></footer></div>';
      wire();
    }
    function wire() {
      app.querySelectorAll('[data-tab]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); tab = a.getAttribute('data-tab'); render(); window.scrollTo(0, 0); }; });
      app.querySelectorAll('[data-tag]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); tab = 'tag:' + a.getAttribute('data-tag'); render(); window.scrollTo(0, 0); }; });
      app.querySelectorAll('[data-fav]').forEach(function (a) {
        a.onclick = function (ev) {
          ev.preventDefault();
          var id = a.getAttribute('data-fav'); if (favs[id]) delete favs[id]; else favs[id] = 1;
          M.store.set('feed.fruits', favs);
          a.classList.toggle('on', !!favs[id]); a.textContent = favs[id] ? '★' : '☆';
        };
      });
      app.querySelectorAll('[data-share]').forEach(function (a) {
        a.onclick = function (ev) {
          ev.preventDefault();
          var u = a.getAttribute('data-share');
          if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { M.toast('Link copied.'); }, function () { M.toast(u); });
          else M.toast(u);
        };
      });
      var what = app.querySelector('form.what');
      if (what) {
        var ta = what.querySelector('textarea'), ct = what.querySelector('.count');
        ta.oninput = function () { ct.textContent = 140 - ta.value.length; };
        what.onsubmit = function (ev) {
          ev.preventDefault();
          if (!ta.value.trim()) return;
          window.open(M.issueUrl('[hyphae] ' + ta.value.slice(0, 60), ta.value), '_blank', 'noopener');
        };
      }
      var more = app.querySelector('[data-more]');
      if (more) more.onclick = function () { more.outerHTML = '<span class="sm">No more updates.</span>'; };
      var f = app.querySelector('form.fs');
      f.onsubmit = function (ev) {
        ev.preventDefault();
        var r = M.search(f.elements.q.value).filter(function (it) { return it.type === 'work'; })[0];
        if (r && r.tags && r.tags[0]) { tab = 'tag:' + r.tags[0].replace(/\s+/g, ''); render(); } else M.toast('No results for ' + f.elements.q.value + '.');
      };
    }
    render();
  }
});
