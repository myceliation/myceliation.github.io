/* Hyphae: a social-feed parody with no algorithm, no ads and no followers to farm. */
MYC.register('feed', {
  label: 'hyphae',
  title: 'Hyphae',
  rot: function (app, M) {
    var ps = app.querySelectorAll('.post .pb > p:not(.tomb)');
    if (!ps.length) return;
    var p = M.pick(Array.prototype.slice.call(ps));
    p.className = 'tomb';
    p.textContent = M.pick(['This post is unavailable.', 'This post has been decomposed.', 'This post was deleted by the soil.', 'Something went wrong. Try reloading. It will not help.']);
  },
  docTitle: 'myceliation (@myceliation) / Hyphae',
  render: function (app, H, M) {
    var e = M.esc;
    var fruits = M.store.get('feed.fruits', {});
    var tab = 'posts';

    function rel(d) {
      var p = d.split('-'), then = new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1), days = Math.round((Date.now() - then) / 864e5);
      if (days < 1) return 'today';
      if (days < 7) return days + 'd';
      return M.date(d).replace(/^(\d+) (\w{3})\w* (\d+)$/, '$2 $1, $3').replace(/^(\w{3})\w* (\d{4})$/, '$1 $2');
    }

    function posts() {
      var list = H.log.map(function (l, i) {
        var w = M.work(l.work);
        return { id: 'log' + i, date: l.date, text: l.text, work: w };
      });
      H.works.filter(function (w) { return w.status === 'live' || w.status === 'building'; }).forEach(function (w) {
        list.push({ id: 'w-' + w.id, date: String(w.year), text: w.blurb + (w.more ? '\n\n' + w.more : ''), work: w, card: true });
      });
      return list;
    }

    function post(p) {
      var w = p.work, u = w ? M.href(w) : H.site.url;
      var f = !!fruits[p.id], fc = f ? 1 : 0;
      var tags = w ? w.tags.slice(0, 3).map(function (t) { return '<a href="#" data-tag="' + e(t) + '">#' + e(t.replace(/\s+/g, '')) + '</a>'; }).join(' ') : '';
      return '<article class="post"><div class="av">' + avatar() + '</div><div class="pb">' +
        '<header><b>myceliation</b> <span class="h">@myceliation · ' + e(rel(p.date)) + '</span></header>' +
        '<p>' + e(p.text).replace(/\n/g, '<br>') + (tags ? '<br>' + tags : '') + '</p>' +
        (w && (p.card || u) ? '<a class="card" href="' + e(u || '#') + '"><span class="ch">' + e(u ? M.host(u) : 'unpublished') + '</span><b>' + e(w.title) + '</b><span>' + e(w.blurb) + '</span></a>' : '') +
        '<footer><a href="' + e(M.issueUrl('Re: ' + (w ? w.title : 'myceliation'), '')) + '" title="Reply (opens a GitHub issue)">💬 <span></span></a>' +
        '<a href="#" data-share="' + e(u || H.site.url) + '" title="Respore (copy link)">⟲ <span></span></a>' +
        '<a href="#" data-fruit="' + p.id + '" class="' + (f ? 'on' : '') + '" title="Fruit">' + (f ? '🍄' : '♡') + ' <span>' + fc + '</span></a>' +
        (u ? '<a href="' + e(M.wayback(u)) + '" title="Archived copies">⌛</a>' : '<span></span>') + '</footer></div></article>';
    }
    function promoted() {
      var ad = M.pick(M.adsFor('feed'));
      return '<article class="post promo adunit"><div class="av"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#4b3a2a"/><path d="M6 26c6-6 22-6 28 0" stroke="#c9a676" stroke-width="3" fill="none"/><circle cx="20" cy="15" r="5" fill="#c9a676"/></svg></div>' +
        '<div class="pb"><header><b>The Soil</b> <span class="h">@thesoil</span></header><p><b>' + e(ad.head) + '</b> ' + e(ad.body) + '</p>' +
        '<p>' + M.adLink(ad, ad.cta + ' →', 'pcta') + '</p><p class="h small">↗ Promoted by The Soil. Nobody paid for this.</p></div></article>';
    }
    function avatar() {
      return '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#2f3b2a"/><path d="M8 22c0-8 5-13 12-13s12 5 12 13z" fill="#c9a676"/><path d="M17 22h6l1 9h-8z" fill="#efe6d2"/><circle cx="15" cy="16" r="1.6" fill="#fff"/><circle cx="23" cy="13" r="1.6" fill="#fff"/></svg>';
    }

    function center() {
      if (tab === 'notifications') return '<div class="empty"><h3>Nothing to see here, yet</h3><p>You have 0 notifications. Nobody is watching. That is the point.</p></div>';
      if (tab === 'messages') return '<div class="empty"><h3>Send a message</h3><p>' + e(H.site.contact.text) + '</p><p>' + e(H.site.contact.note) + '</p>' + M.contactForm() + '</div>';
      if (tab === 'explore') return '<div class="explore"><h3>Explore</h3><ul>' + M.tagCounts().map(function (t) {
        return '<li><a href="#" data-tag="' + e(t.tag) + '"><span class="h">Trending in the soil</span><b>#' + e(t.tag.replace(/\s+/g, '')) + '</b><span class="h">' + t.n + ' post' + (t.n === 1 ? '' : 's') + '</span></a></li>';
      }).join('') + '</ul></div>';
      var list = posts();
      if (tab.indexOf('tag:') === 0) {
        var t = tab.slice(4);
        list = list.filter(function (p) { return p.work && p.work.tags.indexOf(t) >= 0; });
      }
      return '<div class="prof"><div class="cover"></div><div class="pi"><div class="bigav">' + avatar() + '</div>' +
        '<a class="follow" href="feed.xml">Follow (RSS)</a><h2>myceliation</h2><p class="h">@myceliation</p><p>' + e(H.site.tagline) + '</p>' +
        '<p class="h">📍 Underground · 🔗 <a href="' + e(H.site.url) + '">myceliation.github.io</a> · 📅 Joined November 2026</p>' +
        '<p><b>0</b> <span class="h">Following</span> &nbsp; <b>∞</b> <span class="h">Decomposers</span></p></div>' +
        '<nav class="ptabs"><a href="#" data-tab="posts" class="' + (tab === 'posts' ? 'on' : '') + '">Posts</a><a href="#" data-tab="explore">Tags</a>' +
        (tab.indexOf('tag:') === 0 ? '<a class="on" href="#">#' + e(tab.slice(4)) + '</a>' : '') + '</nav></div>' +
        '<div class="pin">📌 Pinned: <a href="#" data-view="plain">everything on this feed is also in the plain view</a>. There is no algorithm and no engagement count. The only number you will see is your own fruit.</div>' +
        list.map(function (p, i) { return post(p) + ((i === 1 || i % 5 === 4) && M.adsOn() ? promoted() : ''); }).join('') + '<p class="end">You have reached the end. There is no infinite scroll here. Go outside, or <a href="#" data-view="search">search</a>.</p>';
    }

    function render() {
      app.innerHTML = '<div class="fx"><nav class="lr"><a class="logo" href="#" data-tab="posts" aria-label="Hyphae home">' +
        '<svg viewBox="0 0 32 32" width="30" height="30"><path d="M16 30V14M16 14c-6-1-9-6-10-11M16 14c6-1 9-6 10-11M16 20c-4 0-7-2-9-5M16 20c4 0 7-2 9-5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg></a>' +
        [['posts', '⌂', 'Home'], ['explore', '#', 'Explore'], ['notifications', '🔔', 'Notifications'], ['messages', '✉', 'Messages']].map(function (x) {
          return '<a href="#" data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '"><span class="i">' + x[1] + '</span><span class="t">' + x[2] + '</span></a>';
        }).join('') + '<a href="#" data-export="json"><span class="i">⇩</span><span class="t">Download your data</span></a>' +
        '<a class="spore" href="' + e(M.issueUrl('[post] ', '')) + '">Spore</a></nav>' +
        '<main class="cf">' + center() + '</main>' +
        '<aside class="rr"><form class="fs"><input name="q" placeholder="Search Hyphae" aria-label="Search"></form>' +
        '<div class="panel"><h3>What\'s rotting</h3>' + M.tagCounts().slice(0, 6).map(function (t) {
          return '<a href="#" data-tag="' + e(t.tag) + '"><span class="h">Trending in decomposition</span><b>#' + e(t.tag.replace(/\s+/g, '')) + '</b><span class="h">' + t.n + ' spores</span></a>';
        }).join('') + '</div>' +
        '<div class="panel"><h3>Who to follow</h3>' + H.links.slice().sort(function () { return Math.random() - .5; }).slice(0, 3).map(function (l) {
          return '<div class="wtf"><b>' + e(l.title) + '</b><span class="h">' + e(M.host(l.url)) + '</span>' + M.a(l.url, 'Visit', 'fbtn') + '</div>';
        }).join('') + '</div>' +
        '<p class="h small">Terms of Service: none · Privacy Policy: none · Cookie Policy: there are no cookies · Ads info: there are no ads · © all rights reversed</p></aside></div>';
      wire();
    }

    function wire() {
      app.querySelectorAll('[data-tab]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); tab = a.getAttribute('data-tab'); render(); window.scrollTo(0, 0); }; });
      app.querySelectorAll('[data-tag]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); tab = 'tag:' + a.getAttribute('data-tag'); render(); window.scrollTo(0, 0); }; });
      app.querySelectorAll('[data-fruit]').forEach(function (a) {
        a.onclick = function (ev) {
          ev.preventDefault();
          var id = a.getAttribute('data-fruit'); fruits[id] = !fruits[id]; if (!fruits[id]) delete fruits[id];
          M.store.set('feed.fruits', fruits);
          var n = +a.querySelector('span').textContent + (fruits[id] ? 1 : -1);
          a.className = fruits[id] ? 'on' : '';
          a.innerHTML = (fruits[id] ? '🍄' : '♡') + ' <span>' + n + '</span>';
        };
      });
      app.querySelectorAll('[data-share]').forEach(function (a) {
        a.onclick = function (ev) {
          ev.preventDefault();
          var u = a.getAttribute('data-share');
          if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { M.toast('Link copied. Respore it anywhere.'); }, function () { M.toast(u); });
          else M.toast(u);
        };
      });
      var f = app.querySelector('form.fs');
      f.onsubmit = function (ev) {
        ev.preventDefault();
        var r = M.search(f.elements.q.value);
        var t = r.filter(function (it) { return it.type === 'work'; })[0];
        if (t && t.tags && t.tags[0]) { tab = 'tag:' + t.tags[0]; render(); } else M.toast('No posts found. Try a tag from What\'s rotting.');
      };
    }
    render();
  }
});
