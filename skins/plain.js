/* plain: the default view. An early-web directory with real sort orders. */
MYC.register('plain', {
  label: 'plain',
  title: 'Index',
  docTitle: 'myceliation',
  render: function (app, H, M) {
    var e = M.esc;
    var sort = M.store.get('plain.sort', 'status');
    var order = ['live', 'building', 'planned', 'archived'];

    function workRow(w) {
      var u = M.href(w), ph = M.phylum(w.phylum);
      var meta = [e(w.kind), w.year, e(ph.name)];
      if (w.repo && w.url) meta.push(M.a(w.repo, 'source'));
      if (w.url) meta.push('<a href="' + e(M.wayback(w.url)) + '" title="Archived copies">wayback</a>');
      return '<dt>' + M.a(u, w.title) + ' <span class="st st-' + w.status + '" title="' + e(H.statuses[w.status]) + '">' + w.status + '</span></dt>' +
        '<dd><p>' + e(w.blurb) + (w.more ? ' ' + e(w.more) : '') + '</p><p class="meta">' + meta.join(' · ') + '</p></dd>';
    }

    function works() {
      var list = H.works.filter(function (w) { return w.status !== 'workshop'; });
      var groups = [];
      if (sort === 'status') {
        order.forEach(function (s) {
          groups.push([s.charAt(0).toUpperCase() + s.slice(1), H.statuses[s], list.filter(function (w) { return w.status === s; })]);
        });
      } else if (sort === 'phylum') {
        H.phyla.forEach(function (ph) { groups.push([ph.name, ph.blurb, list.filter(function (w) { return w.phylum === ph.id; })]); });
      } else if (sort === 'kind') {
        var kinds = {};
        list.forEach(function (w) { (kinds[w.kind] = kinds[w.kind] || []).push(w); });
        Object.keys(kinds).sort().forEach(function (k) { groups.push([k.charAt(0).toUpperCase() + k.slice(1) + 's', '', kinds[k]]); });
      } else {
        groups.push(['A to Z', '', list.slice().sort(function (a, b) { return a.title.localeCompare(b.title); })]);
      }
      return groups.filter(function (g) { return g[2].length; }).map(function (g) {
        return '<h3>' + e(g[0]) + '</h3>' + (g[1] ? '<p class="gnote">' + e(g[1]) + '</p>' : '') + '<dl>' + g[2].map(workRow).join('') + '</dl>';
      }).join('');
    }

    var sorts = [['status', 'status'], ['phylum', 'subject'], ['kind', 'kind'], ['az', 'A–Z']];
    var workshop = H.works.filter(function (w) { return w.status === 'workshop'; });

    app.innerHTML =
      '<div class="page">' +
      '<header><pre class="banner" aria-label="myceliation">' + e(H.banners.plain) + '</pre>' +
      '<p class="tagline">' + e(H.site.tagline) + '</p></header>' +
      '<p>' + e(H.site.about) + '</p>' +
      '<p class="viewnote">This is the plain view. The bar at the top switches to the others. ' +
      'Each one is the same list, arranged differently.</p>' +
      '<nav class="toc" aria-label="Contents"><b>Contents</b> ' +
      [['works', 'Works'], ['workshop', 'Workshop'], ['links', 'Links out'], ['elsewhere', 'Elsewhere'], ['log', 'Log'],
        ['ring', 'Ring'], ['contact', 'Contact'], ['archive', 'Take a copy'], ['colophon', 'Colophon']].map(function (x) {
        return '<a href="#' + x[0] + '">' + x[1] + '</a>';
      }).join(' · ') + '</nav>' +

      '<section id="works"><h2>Works</h2><p class="sorter">Sort by ' + sorts.map(function (s) {
        return '<a href="#" data-sort="' + s[0] + '"' + (s[0] === sort ? ' class="on"' : '') + '>' + s[1] + '</a>';
      }).join(' · ') + '</p><div id="worklist">' + works() + '</div></section>' +

      '<section id="workshop"><h2>Workshop</h2><p>Unpublished work. It is listed so the shape of the whole is visible. ' +
      'Some of it will be published; some of it will rot here.</p><ul class="compact">' + workshop.map(function (w) {
        return '<li><b>' + e(w.title) + '</b>. ' + e(w.blurb) + '</li>';
      }).join('') + '</ul></section>' +

      '<section id="links"><h2>Links out</h2><p>Other sites that this one depends on, borrows from or admires.</p><div class="cols">' +
      H.phyla.map(function (ph) {
        var ls = H.links.filter(function (l) { return l.phylum === ph.id; });
        if (!ls.length) return '';
        return '<div class="col"><h3>' + e(ph.name) + '</h3><ul>' + ls.map(function (l) {
          return '<li>' + M.a(l.url, l.title) + ': ' + e(l.blurb) + '</li>';
        }).join('') + '</ul></div>';
      }).join('') + '</div></section>' +

      '<section id="elsewhere"><h2>Elsewhere</h2><ul>' + H.elsewhere.map(function (x) {
        return '<li>' + M.a(x.url, x.title) + ' <span class="meta">' + e(x.handle) + '</span>. ' + e(x.blurb) + '</li>';
      }).join('') + '</ul></section>' +

      '<section id="log"><h2>Log</h2><table class="log"><tbody>' + H.log.map(function (l) {
        var w = M.work(l.work);
        return '<tr><td class="d">' + e(M.date(l.date)) + '</td><td>' + (w ? M.a(M.href(w), w.title) + '. ' : '') + e(l.text) + '</td></tr>';
      }).join('') + '</tbody></table><p class="meta">Also as an <a href="feed.xml">Atom feed</a>.</p></section>' +

      '<section id="ring"><h2>Ring</h2><p><b>' + e(H.ring.name) + '.</b> ' + e(H.ring.blurb) + '</p>' +
      '<p class="ringnav">' +
      '<a href="' + M.ringHref('prev') + '">← previous</a> · <a href="' + M.ringHref('random') + '">random</a> · ' +
      '<a href="' + M.ringHref('next') + '">next →</a> · <a href="ring/">all members</a></p>' +
      M.ringBanner('classic') +
      '<p>' + e(H.ring.join) + ' The banner above is what the ring looks like on a member\'s page; paste this line where it should go:</p>' +
      '<pre class="code">&lt;script src="https://myceliation.github.io/ring/ring.js" data-style="classic" async&gt;&lt;/script&gt;</pre>' +
      '<p class="meta">Other styles: <code>data-style="mini"</code> (one line) or <code>"text"</code> (plain links). <a href="ring/">More on the ring page</a>.</p>' +
      '<p><img src="img/button-88x31.svg" width="88" height="31" alt="myceliation 88 by 31 button"> <img src="img/ring-88x31.svg" width="88" height="31" alt="the mycelial ring 88 by 31 button"> ' +
      'Buttons for linking back.</p></section>' +

      '<section id="contact"><h2>Contact</h2><p>' + e(H.site.contact.text) + '</p><p>' + e(H.site.contact.note) + '</p>' +
      M.contactForm() + '</section>' +

      '<section id="archive"><h2>Take a copy</h2><p>Websites disappear. This list should not depend on this one. ' +
      'Download it in any of these formats and keep it somewhere else:</p><p class="exports">' + M.exportButtons() + '</p>' +
      '<p>Or <a href="' + e(M.saveUrl(H.site.url)) + '">ask the Wayback Machine to save this page now</a>. ' +
      'Every work above also has a <i>wayback</i> link to its archived copies. A link marked † was dead the last time the ' +
      'link checker ran, and now points to its archived copy instead.</p></section>' +

      '<section id="colophon"><h2>Colophon</h2><p>Hand-written HTML, CSS and JavaScript. No framework, no build step that a browser needs, ' +
      'no trackers, no cookies, no fonts or scripts loaded from anywhere else. One data file, <a href="data/hub.json">hub.json</a>, ' +
      'feeds every view. A link checker and a rebuild run on GitHub Actions, so the site keeps itself without anyone attending to it.</p>' +
      '<p>Everything here is under the <a href="LICENSE">' + e(H.site.license.name) + '</a>. ' + e(H.site.license.summary) + '</p>' +
      '<p class="meta">Last updated ' + e(M.date(H.site.updated)) + '. ' +
      '<a href="humans.txt">humans.txt</a> · <a href="llms.txt">llms.txt</a> · <a href="sitemap.xml">sitemap</a> · ' +
      '<a href="' + e(H.site.repo) + '">source</a></p>' +
      '<p class="fortune"><a href="#" data-fortune>' + e(M.fortune()) + '</a></p></section>' +
      '</div>';

    app.querySelectorAll('[data-sort]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        sort = a.getAttribute('data-sort');
        M.store.set('plain.sort', sort);
        app.querySelector('#worklist').innerHTML = works();
        app.querySelectorAll('[data-sort]').forEach(function (b) { b.classList.toggle('on', b === a); });
      });
    });
  }
});
