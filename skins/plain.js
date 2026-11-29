/* plain: the index as a bare academic homepage of the 1990s.
   Register: W3C "Style Guide for Online Hypertext" (Berners-Lee, 1992-98) and
   Nielsen's "How Users Read on the Web" (1997): say what a page is, use meaningful
   link text, keep lists scannable, sign and date the page. */
MYC.register('plain', {
  label: 'plain',
  title: 'Index',
  docTitle: 'myceliation',
  render: function (app, H, M) {
    var e = M.esc;
    var sort = M.store.get('plain.sort', 'status');
    var GROUPS = [['live', 'Published'], ['building', 'In progress'], ['planned', 'Planned'], ['archived', 'Archived']];

    function item(w) {
      var extra = [];
      if (w.repo && w.url) extra.push(M.a(w.repo, 'source'));
      if (w.url) extra.push('<a href="' + e(M.wayback(w.url)) + '">archived copies</a>');
      return '<li>' + M.a(M.href(w), w.title) + '. ' + e(w.blurb) + (extra.length ? ' <span class="aux">[' + extra.join(', ') + ']</span>' : '') + '</li>';
    }
    function projects() {
      var list = H.works.filter(function (w) { return w.status !== 'workshop'; });
      if (sort === 'subject') {
        return H.phyla.map(function (ph) {
          var ws = list.filter(function (w) { return w.phylum === ph.id; });
          return ws.length ? '<h3>' + e(ph.name) + '</h3><ul>' + ws.map(item).join('') + '</ul>' : '';
        }).join('');
      }
      if (sort === 'az') return '<ul>' + list.slice().sort(function (a, b) { return a.title.localeCompare(b.title); }).map(item).join('') + '</ul>';
      return GROUPS.map(function (g) {
        var ws = list.filter(function (w) { return w.status === g[0]; });
        return ws.length ? '<h3>' + g[1] + '</h3><ul>' + ws.map(item).join('') + '</ul>' : '';
      }).join('');
    }
    var sorts = [['status', 'status'], ['subject', 'subject'], ['az', 'title']];
    var views = M.visible().filter(function (n) { return n !== 'plain'; });
    var mail = H.site.contact.email;

    app.innerHTML =
      '<div class="page">' +
      '<h1>myceliation</h1>' +
      '<p>' + e(H.site.about) + '</p>' +
      '<p class="card">' +
      (mail ? '<b>Mail:</b> <a href="mailto:' + e(mail) + '">' + e(mail) + '</a><br>' : '') +
      '<b>Elsewhere:</b> ' + H.elsewhere.map(function (x) { return M.a(x.url, x.title + ' ' + x.handle); }).join(', ') + '<br>' +
      '<b>Updates:</b> <a href="feed.xml">Atom feed</a>, or the <a href="#log">log</a> below</p>' +
      '<p class="views">Other views of this page: ' + views.map(function (n) {
        return '<a href="?view=' + n + '" data-view="' + n + '">' + e(M.skins[n].label) + '</a>';
      }).join(', ') + '.</p>' +
      '<p class="toc">On this page: <a href="#projects">Projects</a> | <a href="#unpublished">Unpublished</a> | <a href="#links">Links</a> | ' +
      '<a href="#ring">Ring</a> | <a href="#copy">Take a copy</a> | <a href="#contact">Send something</a> | <a href="#log">Log</a></p>' +
      '<hr>' +

      '<h2 id="projects">Projects</h2><p class="sorter">Sorted by ' + sorts.map(function (s) {
        return s[0] === sort ? '<b>' + s[1] + '</b>' : '<a href="#" data-sort="' + s[0] + '">' + s[1] + '</a>';
      }).join(' | ') + '</p><div id="worklist">' + projects() + '</div>' +

      '<h2 id="unpublished">Unpublished</h2><ul>' + H.works.filter(function (w) { return w.status === 'workshop'; }).map(function (w) {
        return '<li><i>' + e(w.title) + '</i>. ' + e(w.blurb) + '</li>';
      }).join('') + '</ul>' +

      '<h2 id="links">Links</h2><p>Sites this one depends on or learns from.</p>' +
      H.phyla.map(function (ph) {
        var ls = H.links.filter(function (l) { return l.phylum === ph.id; });
        return ls.length ? '<h3>' + e(ph.name) + '</h3><ul>' + ls.map(function (l) { return '<li>' + M.a(l.url, l.title) + '. ' + e(l.blurb) + '</li>'; }).join('') + '</ul>' : '';
      }).join('') +

      '<h2 id="ring">The mycelial ring</h2><p>' + e(H.ring.blurb) + ' <a href="ring/">List of member sites</a>.</p>' +
      M.ringBanner('classic') +
      '<p>To put this banner on your own page, paste this line where it should appear:</p>' +
      '<pre>&lt;script src="https://myceliation.github.io/ring/ring.js" data-style="classic" async&gt;&lt;/script&gt;</pre>' +
      '<p>Buttons for linking back: <img src="img/button-88x31.svg" width="88" height="31" alt="myceliation"> <img src="img/ring-88x31.svg" width="88" height="31" alt="the mycelial ring"></p>' +

      '<h2 id="copy">Take a copy</h2><p>Web pages move and disappear. Save this list as ' + M.exportButtons(', ') + '. ' +
      'You can also <a href="' + e(M.saveUrl(H.site.url)) + '">ask the Wayback Machine to save this page</a>. ' +
      'A link marked † failed the last weekly link check and now goes to an archived copy.</p>' +

      '<h2 id="contact">Send something</h2><p>' + e(H.site.contact.text) + ' ' + e(H.site.contact.note) + '</p>' + M.contactForm() +

      '<h2 id="log">Log</h2><dl class="log">' + H.log.map(function (l) {
        return '<dt>' + e(M.date(l.date)) + '</dt><dd>' + e(l.text) + '</dd>';
      }).join('') + '</dl>' +

      '<hr><address>This page is maintained by myceliation' + (mail ? ' (<a href="mailto:' + e(mail) + '">' + e(mail) + '</a>)' : '') + '.<br>' +
      'Written by hand in a text editor. No cookies, no tracking, nothing loaded from other sites.<br>' +
      'Everything here is under the <a href="LICENSE">' + e(H.site.license.name) + '</a>. ' + e(H.site.license.summary) + '<br>' +
      'Last modified: ' + e(M.date(H.site.updated)) + '. <a href="data/hub.json">Data</a> · <a href="' + e(H.site.repo) + '">Source</a> · ' +
      '<a href="humans.txt">humans.txt</a> · <a href="llms.txt">llms.txt</a></address>' +
      '<p class="fortune"><a href="#" data-fortune>' + e(M.fortune()) + '</a></p>' +
      '</div>';

    function wireSort() {
      app.querySelectorAll('[data-sort]').forEach(function (a) {
        a.addEventListener('click', function (ev) {
          ev.preventDefault();
          sort = a.getAttribute('data-sort');
          M.store.set('plain.sort', sort);
          app.querySelector('#worklist').innerHTML = projects();
          app.querySelector('.sorter').innerHTML = 'Sorted by ' + sorts.map(function (s) {
            return s[0] === sort ? '<b>' + s[1] + '</b>' : '<a href="#" data-sort="' + s[0] + '">' + s[1] + '</a>';
          }).join(' | ');
          wireSort();
        });
      });
    }
    wireSort();
  }
});
