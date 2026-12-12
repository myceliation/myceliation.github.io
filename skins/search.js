/* Spore: a search engine parody, set around 2003. It searches only this site's data.
   Register: the terse interface copy of early-2000s search pages. Results list a title,
   a snippet and a green address line; no cards, no favicons, no "people also ask". */
MYC.register('search', {
  label: 'spore',
  title: 'Spore Search',
  docTitle: 'Spore',
  rotChars: '¿?…·',
  rot: function (app, M) {
    var rs = app.querySelectorAll('.r:not(.rotted):not(.spons)');
    if (rs.length) {
      var r = M.pick(Array.prototype.slice.call(rs));
      r.classList.add('rotted');
      var p = r.querySelector('.snip');
      if (p) p.textContent = 'In response to a complaint we received under the Decomposition Act, we have removed this result from this page.';
    }
  },
  render: function (app, H, M) {
    var e = M.esc;
    var LOGO = '<span class="lg"><b class="c1">S</b><b class="c2">p</b><b class="c3">o</b><b class="c4">r</b><b class="c1">e</b></span>';
    var TABS = [['all', 'Web'], ['map', 'Maps'], ['archive', 'Archives'], ['database', 'Databases'], ['tool', 'Tools'], ['writing', 'Writing'], ['site', 'Directory']];
    var tab = 'all', page = 0, PER = 8;

    function tabs(cls) {
      return '<p class="' + cls + '">' + TABS.map(function (t) {
        return t[0] === tab ? '<b>' + t[1] + '</b>' : '<a href="#" data-tab="' + t[0] + '">' + t[1] + '</a>';
      }).join('&nbsp;&nbsp;&nbsp; ') + '&nbsp;&nbsp;&nbsp; <a href="#" data-q="tag:abandoned places">more&nbsp;»</a></p>';
    }

    var lat = M.store.get('spore-latin', false);
    var LA = {"Advanced Search": "Quaestio Provecta", "Preferences": "Optiones", "Language Tools": "Instrumenta Linguae", "Spore Search": "Quaere Sporas", "I'm Feeling Saprotrophic": "Saprotrophus Sentio", "Spore offered in: ": "Spora praebetur in: ", "Make Spore Your Homepage!": "Fac Sporam Paginam Tuam Domesticam!", "Advertising&nbsp;Programs": "Res&nbsp;Venales", "Business Solutions": "Solutiones Negotiorum", "About Spore": "De Spora", "Searching 1 web page": "Unam paginam quaerens"};
    function T(t) { return lat ? (LA[t] || t) : t; }

    function home() {
      app.innerHTML =
        '<div class="home">' +
        '<h1 class="logo">' + LOGO + '</h1>' +
        '<form class="sb" role="search">' + tabs('htabs') +
        '<div class="boxrow"><input name="q" aria-label="Search" autocomplete="off" autofocus size="41" maxlength="2048">' +
        '<span class="side"><a href="#" data-q="how search works">' + T('Advanced Search') + '</a><br><a href="#" data-q="privacy">' + T('Preferences') + '</a><br><a href="#" data-q="latin">' + T('Language Tools') + '</a></span></div>' +
        '<div class="btns"><button type="submit">' + T('Spore Search') + '</button> <button type="button" class="lucky">' + T('I\'m Feeling Saprotrophic') + '</button></div></form>' +
        '<p class="langs">' + T('Spore offered in: ') + '<a href="#" data-q="latin">' + (lat ? 'English' : 'Latinx') + '</a> <a href="#" data-q="hyphal">Hyphal</a></p>' +
        '<p class="hp"><a href="#" data-homepage>' + T('Make Spore Your Homepage!') + '</a></p>' +
        '</div>' + footer();
      wire();
    }

    function footer() {
      return '<footer class="sfoot"><p><a href="#" data-q="advertising">' + T('Advertising&nbsp;Programs') + '</a> - <a href="#" data-q="terms">' + T('Business Solutions') + '</a> - ' +
        '<a href="#" data-q="about">' + T('About Spore') + '</a></p><p class="copy">©2026 Spore - ' + T('Searching 1 web page') + '</p></footer>';
    }

    function special(q) {
      var l = q.toLowerCase().trim();
      if (l === 'recursion') { M.egg('recursion'); return '<p class="dym">Did you mean: <a href="#" data-q="recursion"><b><i>recursion</i></b></a></p>'; }
      if (l === 'do a barrel roll') { M.egg('barrel'); app.classList.add('roll'); setTimeout(function () { app.classList.remove('roll'); }, 2100); }
      if (l === 'hyphal') { M.hyphal(); return ''; }
      if (l === 'latin') { lat = !lat; M.store.set('spore-latin', lat); M.toast(lat ? 'Spora nunc Latine loquitur.' : 'Spore is back in English.', 2500); home(); return null; }
      if (l === 'askew' || l === 'tilt') app.classList.add('askew');
      if (l === 'rot' || l === 'decay' || l === 'compost') M.toast('Try the Konami code.', 3000);
      var canned = {
        'about': 'Spore indexes one web site. It has no crawler and no advertisers, and the whole index fits in one file.',
        'advertising': 'Spore does not sell advertising. Sponsored Links are chosen at random from this site and nobody pays for them.',
        'privacy': 'Spore does not keep your searches. They stay in your browser and are gone when you close the window.',
        'terms': 'By using Spore you agree to nothing. Everything on this site is under the Viral Public License.',
        'how search works': 'Spore splits your query into words. A word found in a title scores 5; a word found anywhere else scores 1. Results are sorted by score.',
                'latin': 'Quaere et invenies. Most results are in English.'
      };
      if (canned[l]) return '<p class="answer">' + e(canned[l]) + '</p>';
      return '';
    }

    function results(q) {
      var t0 = performance.now();
      var all;
      var tm = q.match(/^tag:(.+)$/i);
      if (tm) all = M.items().filter(function (it) { return (it.tags || []).indexOf(tm[1].trim().toLowerCase()) >= 0; });
      else all = M.search(q);
      var filtered = all.filter(function (it) {
        if (tab === 'all') return true;
        if (tab === 'site') return it.type !== 'work';
        return it.type === 'work' && it.kind === tab;
      });
      var secs = ((performance.now() - t0) / 1000 + .01).toFixed(2);
      var top = special(q);
      if (top === null) return;
      var pages = Math.max(1, Math.ceil(filtered.length / PER));
      if (page >= pages) page = 0;
      var shown = filtered.slice(page * PER, page * PER + PER);
      var terms = q.replace(/^tag:/i, '').toLowerCase().split(/\s+/).filter(Boolean);
      function hl(s) {
        s = e(s || '');
        terms.forEach(function (t) {
          if (t.length < 2) return;
          s = s.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<b>$1</b>');
        });
        return s;
      }
      function kb(it) { return Math.max(1, Math.round(((it.blurb || '').length + (it.more || '').length) / 60)) + 'k'; }
      var rows = shown.map(function (it) {
        var addr = it.url ? it.url.replace(/^https?:\/\/(www\.)?/, '') : 'no address yet';
        return '<div class="r"><h3>' + M.a(it.url, it.title) + '</h3>' +
          '<div class="snip">' + hl(it.blurb) + (it.status !== 'outside' && it.status !== 'elsewhere' ? ' <span class="st">[' + e(it.status) + ']</span>' : '') + '</div>' +
          '<div class="url">' + e(addr) + ' - ' + kb(it) + (it.url ? ' - <a href="' + e(M.wayback(it.url)) + '">Cached</a> - <a href="#" data-q="' + e((it.tags || [])[0] ? 'tag:' + it.tags[0] : it.kind) + '">Similar&nbsp;pages</a>' : '') + '</div></div>';
      }).join('');
      var none = !filtered.length ?
        '<div class="none"><p>Your search - <b>' + e(q) + '</b> - did not match any documents.</p><p>Suggestions:</p><ul>' +
        '<li>Make sure all words are spelled correctly.</li><li>Try different keywords.</li><li>Try more general keywords.</li>' +
        '<li>Try one of these: ' + M.tagCounts().slice(0, 8).map(function (t) { return '<a href="#" data-q="tag:' + e(t.tag) + '">' + e(t.tag) + '</a>'; }).join(', ') + '.</li>' +
        '<li><a href="#contact" data-tip>Suggest a site</a> for the index.</li></ul></div>' : '';
      var related = filtered.length && page === 0 ? '<p class="related">Searches related to: <b>' + e(q) + '</b><br>' +
        M.tagCounts().filter(function (t) { return filtered.some(function (it) { return (it.tags || []).indexOf(t.tag) >= 0; }); }).slice(0, 6)
          .map(function (t) { return '<a href="#" data-q="tag:' + e(t.tag) + '">' + e(t.tag) + '</a>'; }).join('&nbsp;&nbsp; ') + '</p>' : '';
      var pager = pages > 1 ? '<nav class="pager"><span class="pl">Result&nbsp;Page:&nbsp; Sp' + Array.apply(null, Array(pages)).map(function (_, i) {
        return '<a href="#" data-page="' + i + '"' + (i === page ? ' class="on"' : '') + '>o<small>' + (i + 1) + '</small></a>';
      }).join('') + 're' + (page + 1 < pages ? ' <a href="#" data-page="' + (page + 1) + '" class="nx">Next</a>' : '') + '</span></nav>' : '';

      app.innerHTML =
        '<div class="serp"><header class="shead"><a href="#" class="logo sm" data-home>' + LOGO + '</a>' +
        '<form class="sb sm" role="search">' + tabs('htabs') + '<input name="q" aria-label="Search" value="' + e(q) + '" autocomplete="off" size="41"> <button type="submit">Search</button></form></header>' +
        '<div class="stats"><b>' + (tab === 'all' ? 'Web' : e(TABS.filter(function (t) { return t[0] === tab; })[0][1])) + '</b>' +
        '<span>' + (filtered.length ? 'Results <b>' + (page * PER + 1) + '</b> - <b>' + (page * PER + shown.length) + '</b> of about <b>' + filtered.length + '</b>' : 'Results <b>0</b>') +
        ' for <b>' + e(q) + '</b>. (<b>' + secs + '</b> seconds)</span></div>' +
        '<div class="body">' + top + sponsored() + rows + none + related + pager +
        '<div class="tip" id="contact" hidden><h3>Suggest a site</h3>' + M.contactForm({ kind: 'tip', placeholder: q }) + '</div>' +
        '<form class="sb bottom" role="search"><input name="q" aria-label="Search" value="' + e(q) + '" size="41"> <button type="submit">Search</button></form>' +
        '</div></div>' + footer();
      wire(q);
    }

    function sponsored() {
      if (!M.adsOn() || page > 0) return '';
      var ad = M.pick(M.adsFor('search')), u = M.adHref(ad);
      return '<div class="spons adunit"><span class="lab">Sponsored Link</span>' +
        '<h3>' + M.adLink(ad, ad.head.charAt(0) + ad.head.slice(1).toLowerCase()) + '</h3><div>' + e(ad.body) + '</div>' +
        '<div class="url">' + e(u && /^https?:/.test(u) ? u.replace(/^https?:\/\//, '') : 'myceliation.github.io') + '</div></div>';
    }

    function go(q) { page = 0; if (!q.trim()) home(); else results(q); }

    function wire(q) {
      app.querySelectorAll('form.sb').forEach(function (f) {
        f.addEventListener('submit', function (ev) { ev.preventDefault(); go(f.elements.q.value); });
      });
      var lucky = app.querySelector('.lucky');
      if (lucky) lucky.addEventListener('click', function () {
        var live = H.works.filter(function (w) { return w.url && (w.status === 'live' || w.status === 'archived'); });
        var w = M.pick(live);
        M.toast('Feeling saprotrophic. Opening ' + w.title + '.');
        setTimeout(function () { location.href = w.url; }, 900);
      });
      var hp = app.querySelector('[data-homepage]');
      if (hp) hp.addEventListener('click', function (ev) { ev.preventDefault(); M.toast('Drag the Spore logo onto your Home button. Then press Home.', 4000); });
      app.querySelectorAll('[data-q]').forEach(function (a) {
        a.addEventListener('click', function (ev) { ev.preventDefault(); tab = 'all'; go(a.getAttribute('data-q')); });
      });
      app.querySelectorAll('[data-tab]').forEach(function (a) {
        a.addEventListener('click', function (ev) {
          ev.preventDefault(); tab = a.getAttribute('data-tab'); page = 0;
          var box = app.querySelector('form.sb input[name=q]');
          if (q) results(q); else { home(); if (box) app.querySelector('form.sb input[name=q]').focus(); }
        });
      });
      app.querySelectorAll('[data-page]').forEach(function (a) {
        a.addEventListener('click', function (ev) { ev.preventDefault(); page = +a.getAttribute('data-page'); results(q); window.scrollTo(0, 0); });
      });
      app.querySelectorAll('[data-home]').forEach(function (a) {
        a.addEventListener('click', function (ev) { ev.preventDefault(); tab = 'all'; home(); });
      });
      var tip = app.querySelector('[data-tip]');
      if (tip) tip.addEventListener('click', function (ev) { ev.preventDefault(); app.querySelector('#contact').hidden = false; });
    }

    var startQ = new URL(location.href).searchParams.get('q');
    if (startQ) go(startQ); else home();
  }
});
