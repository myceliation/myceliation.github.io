/* myceliaslist: a classified-ads parody. Everything is free; nothing is for sale. */
MYC.register('classifieds', {
  label: 'myceliaslist',
  title: 'myceliaslist',
  rot: function (app, M) {
    var rows = app.querySelectorAll('ul.rows li:not(.flagged), .cat li:not(.flagged)');
    if (rows.length) { var li = M.pick(Array.prototype.slice.call(rows)); li.classList.add('flagged'); li.insertAdjacentHTML('beforeend', ' <span class="flag">[flagged for removal]</span>'); }
    app.querySelectorAll('.price').forEach(function (p) { if (Math.random() < .3) p.textContent = '$-0'; });
  },
  docTitle: 'myceliaslist: new jersey classifieds for decomposers',
  render: function (app, H, M) {
    var e = M.esc;
    var live = function (w) { return w.status === 'live' || w.status === 'archived'; };
    var CATS = [
      { key: 'community', name: 'community', subs: [
        ['webring', function () { return H.ring.members.map(function (r) { return { title: r.title, url: r.url, where: 'ring', note: 'member' }; }); }],
        ['folk & radio', function () { return links(3); }],
        ['events', function () { return works(function (w) { return w.id === 'shows' || w.id === 'things'; }); }],
        ['lost+found', function () { return works(function (w) { return w.status === 'archived'; }); }]
      ] },
      { key: 'housing', name: 'housing', subs: [
        ['abandoned (no utilities)', function () { return works(function (w) { return w.id === 'decay-atlas' || w.id === 'vap-archive'; }); }],
        ['vacation rentals', function () { return [{ title: 'off-grid refuge, rated theoretically, no landlord', url: M.work('decay-atlas').url, where: 'the northeast', note: 'see refuge rating' }]; }],
        ['housing wanted', function () { return [{ title: 'seeking: neighbors. hand-made sites only. will link back.', url: 'ring/', where: 'the small web', note: 'see the ring' }]; }]
      ] },
      { key: 'free', name: 'free stuff', subs: [
        ['public domain', function () { return links(5); }],
        ['books', function () { return H.links.filter(function (l) { return l.tags.indexOf('books') >= 0; }).map(link); }],
        ['data', function () { return works(function (w) { return w.kind === 'database'; }); }],
        ['everything else', function () { return works(live); }]
      ] },
      { key: 'services', name: 'services', subs: [
        ['tools', function () { return works(function (w) { return w.kind === 'tool'; }); }],
        ['maps', function () { return works(function (w) { return w.kind === 'map'; }); }],
        ['search', function () { return H.links.filter(function (l) { return l.tags.indexOf('search') >= 0 || l.tags.indexOf('archive') >= 0; }).map(link); }]
      ] },
      { key: 'gigs', name: 'gigs', subs: [
        ['help wanted', function () {
          return [
            { title: 'WANTED: exact locations of abandoned camps', url: null, where: 'nj', note: 'pay: credit on the map' },
            { title: 'WANTED: dead links, found and reported', url: null, where: 'anywhere', note: 'pay: gratitude' },
            { title: 'WANTED: better open datasets than the ones used here', url: null, where: 'online', note: 'pay: a link back' },
            { title: 'WANTED: hand-made sites for the ring', url: 'ring/', where: 'the small web', note: 'pay: an 88×31 button' }
          ];
        }],
        ['jobs', function () { return [{ title: 'no jobs. see gigs. see also: exit.', url: null, where: '', note: '' }]; }]
      ] },
      { key: 'forums', name: 'discussion forums', subs: M.tagCounts().slice(0, 18).map(function (t) {
        return [t.tag, function () { return M.items().filter(function (it) { return (it.tags || []).indexOf(t.tag) >= 0; }).map(function (it) { return { title: it.title, url: it.url, where: it.type, note: it.blurb }; }); }];
      }) },
      { key: 'resumes', name: 'resumes', subs: [
        ['elsewhere', function () { return H.elsewhere.map(function (x) { return { title: x.title + ' ' + x.handle, url: x.url, where: 'online', note: x.blurb }; }); }],
        ['works in progress', function () { return works(function (w) { return w.status === 'building' || w.status === 'planned'; }); }],
        ['workshop', function () { return works(function (w) { return w.status === 'workshop'; }); }]
      ] }
    ];
    function link(l) { return { title: l.title, url: l.url, where: M.host(l.url), note: l.blurb }; }
    function links(ph) { return H.links.filter(function (l) { return l.phylum === ph; }).map(link); }
    function works(f) { return H.works.filter(f).map(function (w) { return { title: w.title.toLowerCase(), url: M.href(w), where: w.tags[0] || w.kind, note: w.blurb, status: w.status }; }); }

    function cal() {
      var d = new Date(), y = d.getFullYear(), m = d.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      var logDays = {};
      H.log.forEach(function (l) { var p = l.date.split('-'); if (+p[0] === y && +p[1] === m + 1 && p[2]) logDays[+p[2]] = l.text; });
      var cells = [], i;
      for (i = 0; i < first; i++) cells.push('<td></td>');
      for (i = 1; i <= days; i++) cells.push('<td' + (i === d.getDate() ? ' class="today"' : '') + '>' + (logDays[i] ? '<a href="#" title="' + e(logDays[i]) + '" data-sub="log">' + i + '</a>' : i) + '</td>');
      var rows = [];
      for (i = 0; i < cells.length; i += 7) rows.push('<tr>' + cells.slice(i, i + 7).join('') + '</tr>');
      return '<table class="cal"><caption>event calendar</caption><tr><th>S</th><th>M</th><th>T</th><th>W</th><th>T</th><th>F</th><th>S</th></tr>' + rows.join('') + '</table>';
    }

    function left() {
      return '<div class="lc"><h1><a href="#" data-home>myceliaslist</a></h1>' +
        '<p><a href="#" data-post>create a posting</a></p><p><a href="#" data-acct>my account</a></p>' +
        '<form class="srch"><input name="q" placeholder="search myceliaslist" aria-label="search myceliaslist"></form>' + cal() +
        '<ul class="lnk"><li><a href="#" data-help="help">help, faq, abuse, legal</a></li><li><a href="#" data-help="scams">avoid scams &amp; fraud</a></li>' +
        '<li><a href="#" data-help="safety">personal safety tips</a></li><li><a href="LICENSE">terms of use</a></li><li><a href="#" data-help="privacy">privacy policy</a></li>' +
        '<li><a href="' + e(H.site.repo) + '">system status</a></li></ul>' +
        '<ul class="lnk"><li><a href="#" data-help="about">about myceliaslist</a></li><li><a href="#" data-sub="log">myceliaslist log</a></li>' +
        '<li><a href="feed.xml">rss</a></li></ul></div>';
    }

    function right() {
      return '<div class="rc"><select aria-label="language"><option>english</option><option>hyphal</option><option>latina</option></select>' +
        '<h4>nearby cl</h4><ul class="lnk">' + H.works.filter(function (w) { return w.url; }).map(function (w) {
          return '<li>' + M.a(w.url, w.url.replace(/^https?:\/\/myceliation\.github\.io\/?/, '').replace(/\/$/, '') || 'home') + '</li>';
        }).join('') + '</ul><h4>us cities</h4><ul class="lnk"><li><a href="#" data-help="cities">all of them, eventually</a></li></ul>' +
        '<h4>take a copy</h4><ul class="lnk">' + Object.keys(M.exportMeta).map(function (k) { return '<li><a href="#" data-export="' + k + '">' + k + '</a></li>'; }).join('') + '</ul></div>';
    }

    var HELP = {
      help: 'myceliaslist is a list. it is not a marketplace. nothing here is for sale and every price is $0.',
      scams: 'avoid scams: never pay for anything listed here. it is all free. anyone asking for money is not us.',
      safety: 'personal safety: some places in the decay atlas are private or unsafe. check a place before you go. a map is a record, not an invitation.',
      privacy: 'privacy policy: we collect nothing. this page has no cookies, no analytics and no account system.',
      about: 'myceliaslist is one of several views of myceliation. same data, different furniture.',
      cities: 'myceliaslist currently serves new jersey and roughly two rings of counties around it, expanding outward like a fairy ring.',
      acct: 'you do not have an account. nobody does. that is the feature.'
    };

    function home(msg) {
      app.innerHTML = '<div class="cl">' + left() + '<div class="cc">' +
        '<div class="loc"><b>new jersey</b> <span>and surrounding counties</span></div>' + (msg ? '<p class="msg">' + e(msg) + '</p>' : '') +
        '<div class="grid">' + CATS.map(function (c) {
          return '<div class="cat"><h2><a href="#" data-cat="' + c.key + '">' + e(c.name) + '</a></h2><ul class="' + (c.subs.length > 6 ? 'two' : '') + '">' +
            c.subs.map(function (s, i) { return '<li><a href="#" data-cat="' + c.key + '" data-i="' + i + '">' + e(s[0]) + '</a></li>'; }).join('') + '</ul></div>';
        }).join('') + '</div></div>' + right() + '</div>';
      wire();
    }

    function listing(title, rows) {
      var today = new Date();
      var mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][today.getMonth()] + ' ' + today.getDate();
      app.innerHTML = '<div class="cl">' + left() + '<div class="cc"><p class="crumb"><a href="#" data-home>NJ</a> &gt; ' + e(title) + '</p>' +
        '<p class="ct">' + rows.length + ' posting' + (rows.length === 1 ? '' : 's') + ' · sort: newest · <a href="#" data-home>back</a></p><ul class="rows">' +
        rows.map(function (r) {
          return '<li><span class="star" title="favorite">☆</span> <span class="dt">' + mo + '</span> ' + M.a(r.url, r.title) +
            ' <span class="price">$0</span>' + (r.where ? ' <span class="hood">(' + e(r.where) + ')</span>' : '') +
            (r.status === 'building' ? ' <span class="tag">pic</span>' : '') + (r.url ? ' <span class="tag">map</span>' : '') +
            (r.note ? '<div class="note">' + e(r.note) + '</div>' : '') + '</li>';
        }).join('') + '</ul></div>' + right() + '</div>';
      wire();
    }

    function post() {
      app.innerHTML = '<div class="cl">' + left() + '<div class="cc"><p class="crumb"><a href="#" data-home>NJ</a> &gt; create a posting</p>' +
        '<h2>create a posting</h2><p>' + e(H.site.contact.text) + '</p><p>' + e(H.site.contact.note) + '</p>' + M.contactForm({ kind: 'tip' }) + '</div>' + right() + '</div>';
      wire();
    }

    function wire() {
      app.querySelectorAll('[data-home]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); home(); }; });
      app.querySelectorAll('[data-post]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); post(); }; });
      app.querySelectorAll('[data-acct]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); home(HELP.acct); }; });
      app.querySelectorAll('[data-help]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); home(HELP[a.getAttribute('data-help')]); }; });
      app.querySelectorAll('[data-sub="log"]').forEach(function (a) {
        a.onclick = function (ev) {
          ev.preventDefault();
          listing('log', H.log.map(function (l) { var w = M.work(l.work); return { title: l.text.toLowerCase(), url: w ? M.href(w) : null, where: M.date(l.date).toLowerCase(), note: '' }; }));
        };
      });
      app.querySelectorAll('[data-cat]').forEach(function (a) {
        a.onclick = function (ev) {
          ev.preventDefault();
          var c = CATS.filter(function (x) { return x.key === a.getAttribute('data-cat'); })[0];
          var i = a.getAttribute('data-i');
          if (i === null) {
            var rows = [];
            c.subs.forEach(function (s) { rows = rows.concat(s[1]()); });
            listing(c.name, rows);
          } else listing(c.name + ' > ' + c.subs[+i][0], c.subs[+i][1]());
        };
      });
      var f = app.querySelector('form.srch');
      if (f) f.onsubmit = function (ev) {
        ev.preventDefault();
        listing('search: ' + f.elements.q.value, M.search(f.elements.q.value).map(function (it) { return { title: it.title.toLowerCase(), url: it.url, where: it.type, note: it.blurb }; }));
      };
      app.querySelectorAll('.star').forEach(function (s) { s.onclick = function () { s.textContent = s.textContent === '☆' ? '★' : '☆'; }; });
    }
    home();
  }
});
