/* Spore: a search engine parody that searches only this site's data. */
MYC.register('search', {
  label: 'spore',
  title: 'Spore Search',
  rotChars: '\u00bf?\u2026\u00b7',
  rot: function (app, M) {
    var rs = app.querySelectorAll('.r:not(.rotted)');
    if (rs.length) {
      var r = M.pick(Array.prototype.slice.call(rs));
      r.classList.add('rotted');
      var p = r.querySelector('p');
      if (p) p.textContent = 'In response to a decomposition request, this result has been removed from Spore.';
    }
    var st = app.querySelector('.stats');
    if (st) st.textContent = st.textContent.replace(/About (\d+)/, function (m, n) { return 'About ' + Math.max(0, n - 1); });
  },
  docTitle: 'Spore',
  render: function (app, H, M) {
    var e = M.esc;
    var LOGO = '<span class="lg"><b class="c1">S</b><b class="c2">p</b><b class="c3">o</b><b class="c4">r</b><b class="c1">e</b></span>';
    var TABS = [['all', 'All'], ['map', 'Maps'], ['archive', 'Archives'], ['database', 'Databases'], ['tool', 'Tools'], ['writing', 'Writing'], ['site', 'Elsewhere']];
    var tab = 'all', page = 0, PER = 8;

    function home() {
      app.innerHTML =
        '<div class="home">' +
        '<div class="toplinks"><a href="#" data-q="tag:abandoned places">Maps</a> <a href="#" data-q="archive">Archives</a> <span class="apps" title="Apps">⋮⋮⋮</span></div>' +
        '<h1 class="logo">' + LOGO + '</h1>' +
        '<form class="sb" role="search"><input name="q" aria-label="Search" autocomplete="off" autofocus placeholder="Search the mycelium">' +
        '<div class="btns"><button type="submit">Spore Search</button> <button type="button" class="lucky">I\'m Feeling Saprotrophic</button></div></form>' +
        '<p class="langs">Spore offered in: <a href="#" data-q="latin">Latina</a> <a href="#" data-q="hyphal">Hyphal</a> <a href="#" data-q="plain text">Plain text</a></p>' +
        '<p class="doodle">Today\'s doodle: <a href="#" data-fortune>' + e(M.fortune()) + '</a></p>' +
        '</div>' + footer();
      wire();
    }

    function footer() {
      return '<footer class="sfoot"><span>New Jersey, and slowly everywhere else</span><nav>' +
        '<a href="#" data-q="about">About</a> <a href="#" data-q="advertising">Advertising</a> <a href="#" data-q="privacy">Privacy</a> ' +
        '<a href="#" data-q="terms">Terms</a> <a href="#" data-q="how search works">How Search works</a></nav></footer>';
    }

    function special(q) {
      var l = q.toLowerCase().trim();
      if (l === 'recursion') { M.egg('recursion'); return '<p class="dym">Did you mean: <a href="#" data-q="recursion"><b><i>recursion</i></b></a></p>'; }
      if (l === 'do a barrel roll') { M.egg('barrel'); app.classList.add('roll'); setTimeout(function () { app.classList.remove('roll'); }, 2100); }
      if (l === 'askew' || l === 'tilt') app.classList.add('askew');
      if (l === 'rot' || l === 'decay' || l === 'compost') M.toast('Try the Konami code for that.', 3000);
      var canned = {
        'about': 'Spore indexes 1 website. It is this one. It has no crawler, no ranking model and no advertisers, and it fits in one file.',
        'advertising': 'Spore does not sell advertising. The only sponsored result is the truth, and nobody paid for it.',
        'privacy': 'Spore keeps nothing. Your searches stay in your browser and leave when you close the tab.',
        'terms': 'By using Spore you agree to nothing. Everything here is under the Viral Public License.',
        'how search works': 'Spore splits your query into words, gives 5 points for each word in a title and 1 for each word anywhere else, and sorts. That is the whole algorithm.',
        'hyphal': '~~~~ ~~ ~~~~~~~ ~~~ ~~~~~~ ~~ ~~~~~~~~~. (Hyphal has no vowels and is spoken through soil.)',
        'latin': 'Quaere et invenies. Most of the results are in English anyway.'
      };
      if (canned[l]) return '<div class="answer"><p>' + e(canned[l]) + '</p></div>';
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
      var secs = ((performance.now() - t0) / 1000).toFixed(4);
      var top = special(q);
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
      var paa = '';
      var withMore = filtered.filter(function (it) { return it.more; }).slice(0, 3);
      if (withMore.length && page === 0) {
        paa = '<div class="paa"><h3>People also ask</h3>' + withMore.map(function (it) {
          return '<details><summary>What is ' + e(it.title) + '?</summary><p>' + e(it.blurb) + ' ' + e(it.more) + '</p></details>';
        }).join('') + '</div>';
      }
      var rows = shown.map(function (it, i) {
        var host = it.url ? M.host(it.url) : 'no address yet';
        var path = it.url ? it.url.replace(/^https?:\/\/[^/]+/, '').replace(/\/$/, '').split('/').filter(Boolean).join(' › ') : '';
        var html = '<div class="r"><div class="cite"><span class="fav">' + e((it.title[0] || '?').toUpperCase()) + '</span><span>' + e(host) +
          (path ? ' <span class="path">› ' + e(path) + '</span>' : '') + '</span></div>' +
          '<h3>' + M.a(it.url, it.title) + '</h3>' +
          '<p>' + (it.status !== 'outside' && it.status !== 'elsewhere' ? '<span class="sdate">' + e(it.status) + ' — </span>' : '') + hl(it.blurb) + '</p>' +
          (it.url ? '<p class="cached"><a href="' + e(M.wayback(it.url)) + '">Cached</a> · <a href="#" data-q="' + e((it.tags || [])[0] ? 'tag:' + it.tags[0] : it.kind) + '">Similar</a></p>' : '') +
          '</div>';
        if (i === 1 && paa) html += paa;
        return html;
      }).join('');
      if (shown.length === 1 && paa) rows += paa;
      var none = !filtered.length ?
        '<div class="none"><p>Your search - <b>' + e(q) + '</b> - did not match any documents.</p><p>Suggestions:</p><ul>' +
        '<li>Make sure all words are spelled correctly.</li><li>Try one of these instead: ' +
        M.tagCounts().slice(0, 10).map(function (t) { return '<a href="#" data-q="tag:' + e(t.tag) + '">' + e(t.tag) + '</a>'; }).join(', ') +
        '.</li><li>Consider that it may not exist yet. <a href="#contact" data-tip>Tell myceliation it should.</a></li></ul></div>' : '';
      var pager = pages > 1 ? '<nav class="pager"><span class="pl">Sp' + Array.apply(null, Array(pages)).map(function (_, i) {
        return '<a href="#" data-page="' + i + '"' + (i === page ? ' class="on"' : '') + '>o<small>' + (i + 1) + '</small></a>';
      }).join('') + 're</span></nav>' : '';

      app.innerHTML =
        '<div class="serp"><header class="shead"><a href="#" class="logo sm" data-home>' + LOGO + '</a>' +
        '<form class="sb sm" role="search"><input name="q" aria-label="Search" value="' + e(q) + '" autocomplete="off"><button type="submit" aria-label="Search">⌕</button></form></header>' +
        '<nav class="tabs">' + TABS.map(function (t) { return '<a href="#" data-tab="' + t[0] + '"' + (t[0] === tab ? ' class="on"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav>' +
        '<div class="body"><p class="stats">About ' + filtered.length + ' result' + (filtered.length === 1 ? '' : 's') + ' (' + secs + ' seconds)</p>' +
        top + sponsored() + rows + none + pager +
        '<div class="tip" id="contact" hidden><h3>Suggest something for the index</h3>' + M.contactForm({ kind: 'tip', placeholder: q }) + '</div>' +
        '</div></div>' + footer();
      wire(q);
    }

    function sponsored() {
      if (!M.adsOn() || page > 0) return '';
      var ad = M.pick(M.adsFor('search')), u = M.adHref(ad);
      return '<div class="r spons adunit"><div class="cite"><b>Sponsored</b><span>' + e(u ? (M.host(u) || 'myceliation.github.io') : 'myceliation.github.io') + '</span></div>' +
        '<h3>' + M.adLink(ad, ad.head.charAt(0) + ad.head.slice(1).toLowerCase()) + '</h3><p>' + e(ad.body) + ' <b>' + e(ad.cta) + '.</b></p>' +
        '<p class="cached">Why this ad? Nobody paid for it. · <a href="#" data-q="advertising">About Spore ads</a></p></div>';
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
      app.querySelectorAll('[data-q]').forEach(function (a) {
        a.addEventListener('click', function (ev) { ev.preventDefault(); tab = 'all'; go(a.getAttribute('data-q')); });
      });
      app.querySelectorAll('[data-tab]').forEach(function (a) {
        a.addEventListener('click', function (ev) { ev.preventDefault(); tab = a.getAttribute('data-tab'); page = 0; results(q); });
      });
      app.querySelectorAll('[data-page]').forEach(function (a) {
        a.addEventListener('click', function (ev) { ev.preventDefault(); page = +a.getAttribute('data-page'); results(q); });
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
