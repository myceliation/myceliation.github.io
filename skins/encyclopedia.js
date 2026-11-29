/* Mycopedia: an encyclopedia parody. One article about the site, one article per work, a talk page. */
MYC.register('encyclopedia', {
  label: 'mycopedia',
  title: 'Mycopedia',
  rot: function (app, M) {
    var links = app.querySelectorAll('article a:not(.redlink):not([data-main])');
    if (links.length) { var a = M.pick(Array.prototype.slice.call(links)); a.classList.add('redlink'); a.title = 'This page does not exist (it has been composted)'; }
    var ps = app.querySelectorAll('article > p');
    if (ps.length && Math.random() < .5) M.pick(Array.prototype.slice.call(ps)).insertAdjacentHTML('beforeend', '<sup class="cn">[<i>decomposition needed</i>]</sup>');
  },
  docTitle: 'Myceliation - Mycopedia, the free decomposition',
  render: function (app, H, M) {
    var e = M.esc;
    var refs = [];
    function ref(url, title, note) {
      var n = refs.length + 1;
      refs.push({ url: url, title: title, note: note });
      return '<sup class="ref"><a href="#cite-' + n + '" id="r-' + n + '">[' + n + ']</a></sup>';
    }
    function cn() { return '<sup class="cn"><a href="#" data-fortune title="This claim needs a reliable source.">[<i>citation needed</i>]</a></sup>'; }

    function shell(title, tab, content, cats) {
      return '<div class="mw">' +
        '<aside class="side"><a href="#" class="wordmark" data-main><span class="globe">' +
        '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><g fill="none" stroke="#555" stroke-width="1.2">' +
        '<path d="M32 58c-2-10-1-16 0-22"/><path d="M8 34c0-14 11-24 24-24s24 10 24 24z" fill="#ddd"/><path d="M14 34c2-9 9-17 18-17M50 34c-2-9-9-17-18-17M32 10v24M20 22l6 12M44 22l-6 12"/>' +
        '<path d="M26 58c-6 2-12 2-18 0M38 58c6 2 12 2 18 0"/></g></svg></span>' +
        '<b>MYCOPEDIA</b><small>The Free Decomposition</small></a>' +
        '<nav><h4>Navigation</h4><a href="#" data-main>Main page</a><a href="#contents">Contents</a><a href="#" data-random>Random article</a>' +
        '<a href="#" data-article="__about">About Mycopedia</a><a href="#" data-article="__contact">Contact us</a><a href="#" data-article="__donate">Donate</a>' +
        '<h4>Contribute</h4><a href="' + e(M.issueUrl('[edit] ', '')) + '">Help</a><a href="#" data-article="__changes">Recent changes</a><a href="' + e(M.issueUrl('[upload] ', '')) + '">Upload file</a>' +
        '<h4>Tools</h4><a href="#" data-article="__links">What links here</a><a href="data/hub.json">Download as JSON</a><a href="#" data-export="txt">Printable version</a>' +
        '<a href="' + e(M.saveUrl(H.site.url)) + '">Permanent link</a></nav></aside>' +
        '<div class="main">' + appeal() + '<div class="tabs"><span class="l"><a href="#" data-main class="' + (tab === 'article' ? 'on' : '') + '">Article</a>' +
        '<a href="#" data-article="__talk" class="' + (tab === 'talk' ? 'on' : '') + '">Talk</a></span>' +
        '<span class="r"><a href="#" class="on">Read</a><a href="data/hub.json">View source</a><a href="#" data-article="__changes">View history</a></span></div>' +
        '<article><h1>' + title + '</h1><div class="from">From Mycopedia, the free decomposition</div>' + content +
        (cats ? '<div class="cats">Categories: ' + cats.map(function (c) { return '<a href="#">' + e(c) + '</a>'; }).join(' | ') + '</div>' : '') +
        '</article><footer class="mwfoot"><p>This page was last edited on ' + e(M.date(H.site.updated)) + '.</p>' +
        '<p>Text is available under the Viral Public License; additional terms may not apply. By using this site, you agree to the absence of a Privacy Policy, ' +
        'because there is nothing to agree to.</p><p><a href="#" data-article="__about">About Mycopedia</a> · <a href="#" data-article="__disclaimer">Disclaimers</a> · ' +
        '<a href="#" data-view="plain">Plain view</a></p></footer></div></div>';
    }

    var appealClosed = false;
    function appeal() {
      if (appealClosed || !M.adsOn()) return '';
      var day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
      return '<div class="appeal adunit" role="complementary"><button class="ax" aria-label="Close" data-appeal-close>×</button>' +
        '<p class="ap-h">Please read: a personal appeal from the mycelium.</p>' +
        '<p><b>To all our readers,</b> we will get straight to the point. This ' + e(day) + ' we humbly ask you <b>not</b> to donate. ' +
        '98% of our readers don\'t give; that is the correct number. If everyone reading this gave nothing, our fundraiser would be finished already, because the goal is $0. ' +
        'The price of your coffee is the price of your coffee. If Mycopedia is useful to you, take one minute to copy it somewhere else. Thank you.</p>' +
        '<p class="ap-amts">' + ['$0', '$0.00', 'Nothing', '¢0'].map(function (a) { return '<button data-article="__donate">' + a + '</button>'; }).join('') +
        '<button data-export="json">Your data</button></p>' +
        '<p class="ap-small"><a href="#" data-appeal-close>Maybe later</a> · <a href="#" data-appeal-close>I already didn\'t donate</a></p></div>';
    }

    function infobox(rows, caption, img) {
      return '<table class="infobox"><caption>' + caption + '</caption>' + (img ? '<tr><td colspan="2" class="ib-img">' + img + '</td></tr>' : '') +
        rows.filter(function (r) { return r[1]; }).map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</table>';
    }

    function mainArticle() {
      refs = [];
      var lead = '<p><b>myceliation</b> is a personal website and index of public works: maps, archives, databases, tools and writing. ' + e(H.site.about.split('. ').slice(1).join('. ')) + ref(H.site.url + 'data/hub.json', 'hub.json', 'Primary source') + '</p>' +
        '<p>The name refers to <a href="https://en.wikipedia.org/wiki/Mycelium">mycelium</a>, the network of threads through which a fungus feeds on dead matter. ' +
        'The works share an interest in what has been abandoned, closed, discarded or left without an owner, and in keeping a record of it.' + cn() + '</p>';
      var hist = H.log.slice().reverse().map(function (l) {
        var w = M.work(l.work);
        return '<b>' + e(M.date(l.date)) + ':</b> ' + e(l.text) + (w && M.href(w) ? ref(M.href(w), w.title) : '');
      }).join(' ');
      var byPh = H.phyla.map(function (ph) {
        var ws = H.works.filter(function (w) { return w.phylum === ph.id; });
        if (!ws.length) return '';
        return '<h3 id="ph-' + ph.key + '">' + e(ph.name) + '</h3>' + ws.map(function (w) {
          var u = M.href(w);
          return '<p><a href="#" data-article="' + w.id + '"><b>' + e(w.title) + '</b></a> (' + e(w.status) + ', ' + w.year + ') — ' + e(w.blurb) +
            (u ? ref(u, w.title, w.status === 'live' ? 'Retrieved ' + M.date(H.site.updated) : 'Status: ' + w.status) : cn()) + '</p>';
        }).join('');
      }).join('');
      var links = H.links.map(function (l) { return { url: l.url, title: l.title, note: l.blurb }; });
      var live = H.works.filter(function (w) { return w.status === 'live'; }).length;
      var content =
        '<div class="hatnote">This article is about the website. For the biological network, see <a href="https://en.wikipedia.org/wiki/Mycelium">Mycelium</a>.</div>' +
        '<div class="ambox"><b>This article has multiple issues.</b><ul><li>It may have been written by its own subject.</li>' +
        '<li>It relies too heavily on primary sources, because there are no others.</li><li>It is being composted. <i>(November 2026)</i></li></ul></div>' +
        infobox([
          ['Type of site', 'Personal index, webring hub'], ['Available in', 'English'], ['Owner', 'myceliation'],
          ['URL', '<a href="' + e(H.site.url) + '">myceliation.github.io</a>'], ['Commercial', 'No'], ['Registration', 'None'],
          ['Launched', M.date('2026-11-28')], ['Current status', 'Active, decomposing'], ['Works', H.works.length + ' (' + live + ' live)'],
          ['Content license', '<a href="LICENSE">VPL</a>'], ['Written in', 'HTML, CSS, JavaScript']
        ], 'myceliation', '<pre class="ib-ascii">' + e(H.banners.mushroom) + '</pre><div class="ib-cap">The site\'s mascot, a fruiting body, in a contemporary depiction</div>') +
        lead +
        '<div class="toc" id="contents"><b>Contents</b><ol><li><a href="#history">History</a></li><li><a href="#works">Works</a><ol>' +
        H.phyla.map(function (ph) { return '<li><a href="#ph-' + ph.key + '">' + e(ph.name) + '</a></li>'; }).join('') + '</ol></li>' +
        '<li><a href="#design">Design</a></li><li><a href="#reception">Reception</a></li><li><a href="#seealso">See also</a></li><li><a href="#references">References</a></li><li><a href="#external">External links</a></li></ol></div>' +
        '<h2 id="history">History</h2><p class="hist">' + hist + '</p>' +
        '<h2 id="works">Works</h2><p>Works are grouped by subject. Each is marked live, building, planned, archived or workshop (unpublished).</p>' + byPh +
        '<h2 id="design">Design</h2><p>The site has no server-side code. A single file of data is rendered by several interchangeable views, including this one.' +
        ref(H.site.repo, 'Source repository') + ' A link checker runs every week; links that fail are replaced with copies from the Wayback Machine.' + cn() + '</p>' +
        '<h2 id="reception">Reception</h2><p>Reception has been limited.' + cn() + ' One reviewer, who was also the author, described it as "fine".' + cn() + '</p>' +
        '<h2 id="seealso">See also</h2><ul class="cols3">' + links.slice(0, 12).map(function (l) { return '<li>' + M.a(l.url, l.title) + '</li>'; }).join('') + '</ul>' +
        '<h2 id="references">References</h2><ol class="refs">' + refs.map(function (r, i) {
          return '<li id="cite-' + (i + 1) + '"><a href="#r-' + (i + 1) + '">^</a> ' + M.a(r.url, '"' + r.title + '"') + '. <i>' + e(M.host(r.url)) + '</i>. ' + e(r.note || '') +
            '. <a href="' + e(M.wayback(r.url)) + '">Archived</a> from the original.</li>';
        }).join('') + '</ol>' +
        '<h2 id="external">External links</h2><ul>' + H.elsewhere.map(function (x) { return '<li>' + M.a(x.url, x.title) + ' (' + e(x.handle) + ')</li>'; }).join('') +
        H.links.slice(12).map(function (l) { return '<li>' + M.a(l.url, l.title) + ' — ' + e(l.blurb) + '</li>'; }).join('') + '</ul>';
      return shell('Myceliation', 'article', content, ['Websites established in 2026', 'Decomposers', 'Webrings', 'Articles lacking reliable sources', 'Articles written by their subject', 'Viral Public License']);
    }

    function workArticle(w) {
      refs = [];
      var u = M.href(w), ph = M.phylum(w.phylum);
      var content =
        infobox([
          ['Type', e(w.kind)], ['Subject', e(ph.name)], ['Status', e(w.status) + ' — ' + e(H.statuses[w.status])], ['Year', w.year],
          ['Address', w.url ? M.a(w.url, M.host(w.url) + w.url.replace(/^https?:\/\/[^/]+/, '')) : 'none yet'],
          ['Source', w.repo ? M.a(w.repo, 'repository') : ''], ['Tags', (w.tags || []).map(e).join(', ')]
        ], e(w.title)) +
        '<p><b>' + e(w.title) + '</b> is a ' + e(w.kind) + ' by <a href="#" data-main>myceliation</a>: ' + e(/^[A-Z][a-z]/.test(w.blurb) ? w.blurb.charAt(0).toLowerCase() + w.blurb.slice(1) : w.blurb) + (u ? ref(u, w.title) : cn()) + '</p>' +
        (w.more ? '<p>' + e(w.more) + '</p>' : '') +
        (w.status === 'workshop' || w.status === 'planned' ? '<div class="ambox stub"><i>This article about an unfinished work is a stub. You can help Mycopedia by ' +
          '<a href="' + e(M.issueUrl('[' + w.id + '] ', 'Information about ' + w.title + ':\n')) + '">expanding it</a>.</i></div>' : '') +
        '<h2>See also</h2><ul>' + H.works.filter(function (x) { return x.id !== w.id && x.tags.some(function (t) { return w.tags.indexOf(t) >= 0; }); }).slice(0, 5)
          .map(function (x) { return '<li><a href="#" data-article="' + x.id + '">' + e(x.title) + '</a></li>'; }).join('') + '<li><a href="#" data-main>Myceliation</a></li></ul>' +
        (refs.length ? '<h2>References</h2><ol class="refs">' + refs.map(function (r, i) {
          return '<li id="cite-' + (i + 1) + '"><a href="#r-' + (i + 1) + '">^</a> ' + M.a(r.url, '"' + r.title + '"') + '. <a href="' + e(M.wayback(r.url)) + '">Archived</a>.</li>';
        }).join('') + '</ol>' : '');
      return shell(e(w.title), 'article', content, [ph.name, 'Works by myceliation', w.status.charAt(0).toUpperCase() + w.status.slice(1) + ' works'].concat(
        w.status === 'workshop' ? ['Stubs'] : []));
    }

    var meta = {
      __talk: function () {
        M.egg('talk');
        return shell('Talk:Myceliation', 'talk',
          '<div class="ambox"><b>This is the talk page for discussing improvements to the Myceliation article.</b> It is not a forum. ' +
          'To leave a real comment, <a href="' + e(M.issueUrl('[talk] ', '')) + '">open an issue</a>.</div>' +
          '<h2>Notability</h2><p>Is this notable? I can find no independent coverage. —<b>Saprobe</b> (talk) 03:14, 28 November 2026 (UTC)</p>' +
          '<dl><dd>Notability is a social construct. Fungi were not notable for four hundred million years and they did fine. —<b>Hypha</b> (talk) 03:20, 28 November 2026 (UTC)</dd>' +
          '<dd><dl><dd>Please cite a reliable source for the four hundred million years. —<b>Saprobe</b> (talk) 03:22, 28 November 2026 (UTC)</dd></dl></dd></dl>' +
          '<h2>Merge proposal</h2><p>Propose merging every work into one article, since they all share one data file anyway. —<b>Lumper</b> (talk) 11:02, 28 November 2026 (UTC)</p>' +
          '<dl><dd><b>Oppose.</b> Split instead, into one article per tag. —<b>Splitter</b> (talk) 11:09, 28 November 2026 (UTC)</dd>' +
          '<dd><b>Comment.</b> Both of you are the same person. —<b>Checkuser</b> (talk) 11:40, 28 November 2026 (UTC)</dd></dl>' +
          '<h2>Vandalism</h2><p>Someone keeps replacing the article text with ░▒▓ characters. —<b>Patroller</b> (talk) 23:59, 28 November 2026 (UTC)</p>' +
          '<dl><dd>That is not vandalism. That is compost mode. Up, up, down, down. —<b>Hypha</b> (talk) 00:01, 29 November 2026 (UTC)</dd></dl>');
      },
      __about: function () {
        return shell('Mycopedia:About', 'article', '<p><b>Mycopedia</b> is a free decomposition that anyone can copy. It has ' + H.works.length + ' articles, all about the same website. ' +
          'It is one of the views of <a href="#" data-main>myceliation</a>; the others are in the bar at the top of the page.</p>' +
          '<p>Mycopedia follows a manual of style: plain words, short sentences, the claim before the qualification, and no adjective that the noun can do without.</p>');
      },
      __contact: function () {
        return shell('Mycopedia:Contact us', 'article', '<p>' + e(H.site.contact.text) + '</p><p>' + e(H.site.contact.note) + '</p>' + M.contactForm());
      },
      __donate: function () {
        return shell('Mycopedia:Donate', 'article', '<div class="donate adunit"><p class="ap-h">Thank you for not donating.</p>' +
          '<div class="thermo"><div class="fill"></div><span>Goal: $0 · Raised: $0 · 100% funded since launch</span></div>' +
          '<p>This site costs nothing to run. It lives on free hosting, keeps itself up to date and owes nobody. ' +
          'Money would only give it something to lose. If you want to help, give one of these instead:</p>' +
          '<form class="nodonate"><fieldset><legend>Amount</legend>' + ['$0', '$0.00', 'Nothing', 'Other: nothing'].map(function (a, i) {
            return '<label><input type="radio" name="amt"' + (i ? '' : ' checked') + '> ' + a + '</label>';
          }).join(' ') + '</fieldset><fieldset><legend>Payment method</legend>' +
          ['Copy it (download the data)', 'Mirror it (save it to the Wayback Machine)', 'Link to it (join the ring)', 'Tell one person'].map(function (m, i) {
            return '<label><input type="radio" name="how" value="' + i + '"' + (i ? '' : ' checked') + '> ' + m + '</label>';
          }).join('<br>') + '</fieldset><p><button type="submit">Donate $0 now</button></p></form>' +
          '<p class="ap-small">Mycopedia is not a charity, a nonprofit or a company. Your gift of $0 is fully deductible.</p></div>');
      },
      __changes: function () {
        return shell('Recent changes', 'article', '<ul class="changes">' + H.log.map(function (l) {
          var w = M.work(l.work);
          return '<li><span class="d">' + e(M.date(l.date)) + '</span> (diff | hist) . . <a href="#" data-article="' + (w ? w.id : '') + '">' + e(w ? w.title : 'Myceliation') + '</a>; ' +
            '<span class="sz">(+' + l.text.length + ')</span> . . <b>myceliation</b> <i>(' + e(l.text) + ')</i></li>';
        }).join('') + '</ul>');
      },
      __links: function () {
        return shell('Pages that link to "Myceliation"', 'article', '<p>The following pages link to <b>Myceliation</b>:</p><ul>' +
          H.ring.members.map(function (r) { return '<li>' + M.a(r.url, r.title) + ' (webring)</li>'; }).join('') +
          '<li><i>Your site, if you <a href="ring/">join the ring</a>.</i></li></ul>');
      },
      __disclaimer: function () {
        return shell('Mycopedia:General disclaimer', 'article', '<p><b>Mycopedia makes no guarantee of validity.</b> Some places in the Decay Atlas are private or unsafe. ' +
          'Edibility in Ethno is the reader\'s responsibility. A map is a record, not an invitation.</p>');
      }
    };

    function show(id) {
      if (!id) app.innerHTML = mainArticle();
      else if (meta[id]) app.innerHTML = meta[id]();
      else { var w = M.work(id); app.innerHTML = w ? workArticle(w) : mainArticle(); }
      window.scrollTo(0, 0);
      wire();
    }
    function wire() {
      app.querySelectorAll('[data-appeal-close]').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); appealClosed = true; var b = app.querySelector('.appeal'); if (b) b.remove(); }); });
      var nd = app.querySelector('form.nodonate');
      if (nd) nd.onsubmit = function (ev) {
        ev.preventDefault();
        var how = +(nd.querySelector('[name=how]:checked') || {}).value || 0;
        M.egg('ad');
        if (how === 0) M.download('json');
        else if (how === 1) window.open(M.saveUrl(H.site.url), '_blank', 'noopener');
        else if (how === 2) location.href = 'ring/';
        else M.toast('Thank you. Tell them about ' + M.pick(H.works.filter(function (w) { return w.status === 'live'; })).title + '.', 5000);
      };
      app.querySelectorAll('[data-main]').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); show(null); }); });
      app.querySelectorAll('[data-article]').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); show(a.getAttribute('data-article')); }); });
      app.querySelectorAll('[data-random]').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); show(M.pick(H.works).id); }); });
    }
    show(null);
  }
});
