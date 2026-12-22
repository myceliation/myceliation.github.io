/* LibrarySpore: catalogue of books.json. License: VPL. Renders one page at a time. */
(function () {
  'use strict';
  var B = [], view = [], authorsN = 0, tagsN = 0;
  var D = { view: 'grid', sort: 'title', group: 'none', q: '', tag: '', lang: '', cov: '0', per: '50', p: '1', seed: '1' };
  var S = {};
  var $ = function (id) { return document.getElementById(id); };
  var broken = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function readHash() {
    S = {};
    for (var k in D) S[k] = D[k];
    var h = location.hash.replace(/^#/, '');
    if (!h) return;
    h.split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i < 1) return;
      var k = kv.slice(0, i);
      if (k in D) { try { S[k] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); } catch (e) {} }
    });
  }
  function writeHash() {
    var parts = [];
    for (var k in D) if (S[k] !== D[k] && !(k === 'seed' && S.sort !== 'random')) parts.push(k + '=' + encodeURIComponent(S[k]));
    var h = parts.length ? '#' + parts.join('&') : '';
    if (h !== location.hash) history.replaceState(null, '', location.pathname + location.search + h);
  }

  /* ---------- prepare ---------- */
  function prep() {
    var au = {}, tg = {}, i, b, j;
    var ta = document.createElement('textarea');
    function dec(x) { if (typeof x !== 'string' || x.indexOf('&') < 0) return x; ta.innerHTML = x; return ta.value; }
    for (i = 0; i < B.length; i++) {
      b = B[i];
      b.t = dec(b.t); b.p = dec(b.p);
      if (b.a) b.a = b.a.map(dec);
      b._t = b.t.toLowerCase().replace(/^[^a-z0-9\u00c0-\uffff]+/, '').replace(/^(the|a|an) /, '');
      var a0 = b.a && b.a[0] ? b.a[0] : '';
      var w = a0.trim().split(/\s+/);
      b._a = a0 ? (w.length > 1 ? w[w.length - 1] + ' ' + w.slice(0, -1).join(' ') : a0).toLowerCase() : '';
      b._p = (b.p || '').toLowerCase();
      b._h = (b.t + ' ' + (b.a || []).join(' ') + ' ' + (b.g || []).join(' ') + ' ' + (b.p || '')).toLowerCase();
      if (b.a) for (j = 0; j < b.a.length; j++) au[b.a[j]] = 1;
      if (b.g) for (j = 0; j < b.g.length; j++) tg[b.g[j]] = (tg[b.g[j]] || 0) + 1;
    }
    authorsN = Object.keys(au).length;
    var names = Object.keys(tg);
    tagsN = names.length;
    names.sort(function (x, y) { return tg[y] - tg[x] || (x < y ? -1 : 1); });
    var top = names.slice(0, 60), max = tg[top[0]] || 1, min = tg[top[top.length - 1]] || 1;
    top.sort(function (x, y) { return x.toLowerCase() < y.toLowerCase() ? -1 : 1; });
    $('cloud').innerHTML = top.map(function (n) {
      var f = max === min ? 1 : (Math.log(tg[n]) - Math.log(min)) / (Math.log(max) - Math.log(min));
      return '<a href="#tag=' + encodeURIComponent(n) + '" data-tag="' + esc(n) + '" style="font-size:' + (11 + Math.round(f * 15)) + 'px" title="' + tg[n] + '">' + esc(n) + '</a>';
    }).join(' ');
    $('counts').textContent = B.length.toLocaleString() + ' books, ' + authorsN.toLocaleString() + ' authors, ' + tagsN.toLocaleString() + ' tags';
    var langs = {};
    B.forEach(function (x) { if (x.l) langs[x.l] = (langs[x.l] || 0) + 1; });
    var dn; try { dn = new Intl.DisplayNames(['en'], { type: 'language' }); } catch (e) {}
    Object.keys(langs).sort(function (x, y) { return langs[y] - langs[x]; }).forEach(function (l) {
      var o = document.createElement('option');
      o.value = l;
      var nm; try { nm = dn ? dn.of(l) : l; } catch (e) { nm = l; }
      o.textContent = (nm || l) + ' (' + langs[l] + ')';
      $('lang').appendChild(o);
    });
  }

  /* ---------- filter, sort, group ---------- */
  function cmpStr(x, y) { return x < y ? -1 : x > y ? 1 : 0; }
  function missLast(kx, ky, dir) { // numbers; missing go last
    if (kx == null && ky == null) return 0;
    if (kx == null) return 1;
    if (ky == null) return -1;
    return dir * (kx - ky);
  }
  function rnd(id) {
    var x = (id * 2654435761 + (+S.seed) * 40503) >>> 0;
    x = ((x ^ (x >>> 15)) * 2246822519) >>> 0;
    x = ((x ^ (x >>> 13)) * 3266489917) >>> 0;
    return (x ^ (x >>> 16)) >>> 0;
  }
  var SORTS = {
    title: function (x, y) { return cmpStr(x._t, y._t); },
    titled: function (x, y) { return cmpStr(y._t, x._t); },
    author: function (x, y) { return (!x._a - !y._a) || cmpStr(x._a, y._a) || cmpStr(x._t, y._t); },
    yeard: function (x, y) { return missLast(x.y, y.y, -1) || cmpStr(x._t, y._t); },
    yearo: function (x, y) { return missLast(x.y, y.y, 1) || cmpStr(x._t, y._t); },
    added: function (x, y) { return cmpStr(y.add, x.add) || cmpStr(x._t, y._t); },
    rating: function (x, y) { return missLast(x.r, y.r, -1) || cmpStr(x._t, y._t); },
    publisher: function (x, y) { return (!x._p - !y._p) || cmpStr(x._p, y._p) || cmpStr(x._t, y._t); },
    random: function (x, y) { return rnd(x.id) - rnd(y.id); }
  };
  function groupKey(b) {
    switch (S.group) {
      case 'author': return b.a && b.a[0] ? b.a[0] : '';
      case 'decade': return b.y ? String(Math.floor(b.y / 10) * 10) + 's' : '';
      case 'tag': return b.g && b.g[0] ? b.g[0] : '';
      case 'publisher': return b.p || '';
      case 'series': return b.s || '';
    }
    return '';
  }
  function compute() {
    var q = S.q.trim().toLowerCase(), terms = q ? q.split(/\s+/) : [];
    var cov = S.cov === '1';
    view = B.filter(function (b) {
      if (cov && !b.cv) return false;
      if (S.lang && b.l !== S.lang) return false;
      if (S.tag && !(b.g && b.g.indexOf(S.tag) >= 0)) return false;
      for (var i = 0; i < terms.length; i++) if (b._h.indexOf(terms[i]) < 0) return false;
      return true;
    });
    view.sort(SORTS[S.sort] || SORTS.title);
    if (S.group !== 'none') {
      var cnt = {};
      view.forEach(function (b) { b._g = groupKey(b); cnt[b._g] = (cnt[b._g] || 0) + 1; });
      view._cnt = cnt;
      view.sort(function (x, y) {
        if (x._g === y._g) return 0;
        if (!x._g) return 1;
        if (!y._g) return -1;
        return cmpStr(x._g.toLowerCase(), y._g.toLowerCase());
      });
    }
  }

  /* ---------- render ---------- */
  var PALETTE = ['#6b3a2a', '#3f5a45', '#3d4f6b', '#7a5a2a', '#5a3d5e', '#2f5b5b', '#7a3340', '#55583a'];
  function cover(b, big) {
    if (b.cv) return '<button type="button" class="cover" data-id="' + b.id + '" aria-label="Details"><img loading="lazy" decoding="async" width="' + (big ? 96 : 32) + '" height="' + (big ? 144 : 48) + '" src="covers/' + b.id + '.jpg" alt="' + esc(b.t) + '"></button>';
    return '<button type="button" class="cover" data-id="' + b.id + '" aria-label="Details">' + spine(b) + '</button>';
  }
  function spine(b) {
    return '<span class="spine" style="background-color:' + PALETTE[b.id % PALETTE.length] + '"><span class="sp">' + esc(b.t) + '</span></span>';
  }
  function authors(b) { return b.a ? b.a.join(', ') : ''; }
  function link(b, text) { return '<a href="' + esc(b.u) + '" target="_blank" rel="noopener">' + esc(text) + '</a>'; }
  function stars(r) { return r ? '<span class="star" title="' + r + '">' + '★★★★★'.slice(0, r) + '☆☆☆☆☆'.slice(0, 5 - r) + '</span>' : ''; }
  function tagLinks(b) {
    return (b.g || []).map(function (t) { return '<span class="tag' + (S.tag === t ? ' on' : '') + '" data-tag="' + esc(t) + '">' + esc(t) + '</span>'; }).join(' ');
  }
  function gHead(b) {
    var k = b._g || '(none)';
    return k + '<small>' + view._cnt[b._g] + '</small>';
  }
  var TH = [['', 'Cover', ''], ['title', 'Title', 'titled'], ['author', 'Author', ''], ['yeard', 'Year', 'yearo'], ['publisher', 'Publisher', ''], ['', 'Tags', ''], ['rating', 'Rating', ''], ['added', 'Added', '']];

  var INF_STEP = 100, infN = INF_STEP, infLast = null, io = null;
  function rowHtml(b, grouped) {
    var h = '';
    if (S.view === 'table') {
      if (grouped && (infLast === null || b._g !== infLast)) { h += '<tr class="gr"><td colspan="8">' + gHead(b) + '</td></tr>'; infLast = b._g; }
      return h + '<tr><td class="c">' + cover(b, false) + '</td><td>' + link(b, b.t) + '</td><td>' + esc(authors(b)) + '</td><td>' + (b.y || '') + '</td><td>' + esc(b.p || '') + '</td><td>' + tagLinks(b) + '</td><td>' + stars(b.r) + '</td><td>' + esc(b.add) + '</td></tr>';
    }
    if (grouped && (infLast === null || b._g !== infLast)) { h += '<h2 class="ghead">' + gHead(b) + '</h2>'; infLast = b._g; }
    return h + '<div class="item">' + cover(b, true) + '<div class="t" title="' + esc(b.t) + '">' + link(b, b.t) + '</div><div class="au">' + esc(authors(b)) + '</div></div>';
  }
  function render() {
    var inf = S.per === 'inf';
    var per = inf ? view.length || 1 : (+S.per || 50), pages = Math.max(1, Math.ceil(view.length / per));
    var p = inf ? 1 : Math.min(Math.max(1, +S.p || 1), pages);
    S.p = String(p);
    if (inf) infN = INF_STEP;
    var from = (p - 1) * per, items = inf ? view.slice(0, infN) : view.slice(from, from + per), html = '', i;
    var grouped = S.group !== 'none';
    infLast = null;
    var body = '';
    for (i = 0; i < items.length; i++) body += rowHtml(items[i], grouped);
    if (S.view === 'table') {
      html = '<div class="wrap"><table><thead><tr>' + TH.map(function (h) {
        if (!h[0]) return '<th>' + h[1] + '</th>';
        var cur = S.sort === h[0] || (h[2] && S.sort === h[2]);
        var next = h[2] && S.sort === h[0] ? h[2] : h[0];
        return '<th class="' + (cur ? 'cur' : '') + '"><a href="#sort=' + next + '" data-sort="' + next + '">' + h[1] + (cur ? (S.sort === h[2] || S.sort === 'added' ? ' ▼' : ' ▲') : '') + '</a></th>';
      }).join('') + '</tr></thead><tbody id="rows">' + body + '</tbody></table></div>';
    } else html = '<div class="grid" id="rows">' + body + '</div>';
    if (!items.length) html = '<p>No books match.</p>';
    if (inf && items.length < view.length) html += '<div id="more" style="height:40px;text-align:center;color:#8a6d4b">Loading more…</div>';
    $('results').innerHTML = html;
    setStatus(inf ? 1 : from + 1, items.length);
    var pg = '<button type="button" data-p="' + (p - 1) + '"' + (p <= 1 ? ' disabled' : '') + '>« Prev</button><span>Page ' + p + ' of ' + pages + '</span><button type="button" data-p="' + (p + 1) + '"' + (p >= pages ? ' disabled' : '') + '>Next »</button>';
    $('pagerTop').innerHTML = $('pagerBot').innerHTML = pages > 1 && !inf ? pg : '';
    syncControls();
    watchMore();
    window.LIB_STATE = { shown: items.length, total: view.length };
  }
  function setStatus(from, n) {
    $('status').textContent = view.length ? from + '–' + (from + n - 1) + ' of ' + view.length.toLocaleString() : '0 books';
  }
  function more() {
    var rows = $('rows'), m = $('more');
    if (!rows || !m) return;
    var grouped = S.group !== 'none', next = view.slice(infN, infN + INF_STEP), h = '';
    for (var i = 0; i < next.length; i++) h += rowHtml(next[i], grouped);
    rows.insertAdjacentHTML('beforeend', h);
    infN += next.length;
    setStatus(1, infN);
    window.LIB_STATE = { shown: infN, total: view.length };
    if (infN >= view.length) { m.remove(); return; }
    if (io) { io.unobserve(m); io.observe(m); }
  }
  function watchMore() {
    if (io) io.disconnect();
    var m = $('more');
    if (!m || !('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) more(); }, { rootMargin: '800px' });
    io.observe(m);
  }
  function syncControls() {
    $('q').value !== S.q && ($('q').value = S.q);
    $('sort').value = S.sort; $('group').value = S.group; $('lang').value = S.lang; $('per').value = S.per;
    $('cov').checked = S.cov === '1';
    var a = $('active');
    if (S.tag) { a.hidden = false; a.innerHTML = 'Tag: <b>' + esc(S.tag) + '</b><button type="button" id="clrtag">Clear</button>'; } else a.hidden = true;
    var tabs = $('tabs').querySelectorAll('li');
    for (var i = 1; i < tabs.length; i++) tabs[i].className = tabs[i].firstChild.getAttribute('data-view') === S.view ? 'on' : '';
    var cl = $('cloud').querySelectorAll('a');
    for (i = 0; i < cl.length; i++) cl[i].className = cl[i].getAttribute('data-tag') === S.tag ? 'on' : '';
  }
  function refresh(keepPage) {
    if (!keepPage) S.p = '1';
    compute(); render(); writeHash();
  }

  /* ---------- details ---------- */
  var byId = null;
  function openPop(id) {
    if (!byId) { byId = {}; B.forEach(function (b) { byId[b.id] = b; }); }
    var b = byId[id]; if (!b) return;
    var rows = [['Author', authors(b)], ['Year', b.y], ['Publisher', b.p], ['Series', b.s ? b.s + (b.si ? ' #' + b.si : '') : ''], ['Rating', b.r ? b.r + ' of 5' : ''], ['Tags', (b.g || []).join(', ')], ['Language', b.l], ['Format', b.f], ['Added', b.add], ['ID', b.id]];
    var h = '<div class="box"><button type="button" class="x" aria-label="Close">×</button><h2>' + esc(b.t) + '</h2><div class="pc">' + (b.cv ? '<img width="96" height="144" src="covers/' + b.id + '.jpg" alt="">' : '') + '</div><dl>';
    rows.forEach(function (r) { if (r[1] !== '' && r[1] != null) h += '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; });
    h += '<dt>Link</dt><dd>' + link(b, 'Public listing') + '</dd></dl></div>';
    $('pop').innerHTML = h; $('pop').hidden = false;
    $('pop').querySelector('.x').focus();
  }
  function closePop() { $('pop').hidden = true; }

  /* ---------- events ---------- */
  function bind() {
    var qt;
    $('q').addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(function () { S.q = $('q').value; refresh(); }, 150); });
    ['sort', 'group', 'lang', 'per'].forEach(function (id) {
      $(id).addEventListener('change', function () { S[id] = $(id).value; if (id === 'sort' && S.sort === 'random') S.seed = String(1 + Math.floor(Math.random() * 99999)); refresh(); });
    });
    $('cov').addEventListener('change', function () { S.cov = $('cov').checked ? '1' : '0'; refresh(); });
    document.addEventListener('click', function (e) {
      var t = e.target, el;
      if ((el = t.closest('[data-tag]'))) { e.preventDefault(); S.tag = S.tag === el.getAttribute('data-tag') ? '' : el.getAttribute('data-tag'); refresh(); return; }
      if (t.id === 'clrtag') { S.tag = ''; refresh(); return; }
      if ((el = t.closest('[data-sort]'))) { e.preventDefault(); S.sort = el.getAttribute('data-sort'); refresh(); return; }
      if ((el = t.closest('[data-view]'))) { e.preventDefault(); S.view = el.getAttribute('data-view'); refresh(true); return; }
      if ((el = t.closest('[data-p]')) && !el.disabled) { S.p = el.getAttribute('data-p'); render(); writeHash(); window.scrollTo(0, $('controls').offsetTop); return; }
      if ((el = t.closest('.cover'))) { openPop(+el.getAttribute('data-id')); return; }
      if (t.closest('.x') || t === $('pop')) closePop();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
    document.addEventListener('error', function (e) {
      var im = e.target;
      if (im && im.tagName === 'IMG' && im.closest && im.closest('.cover')) {
        broken++; window.LIB_BROKEN = broken;
        var btn = im.closest('.cover'), t = im.alt;
        btn.innerHTML = '<span class="spine" style="background-color:' + PALETTE[(+btn.getAttribute('data-id')) % PALETTE.length] + '"><span class="sp">' + esc(t) + '</span></span>';
      }
    }, true);
    window.addEventListener('hashchange', function () { readHash(); refresh(true); });
  }

  var t0 = performance.now();
  fetch('books.json').then(function (r) { return r.json(); }).then(function (d) {
    B = d; prep(); bind(); readHash(); compute(); render();
    window.LIB_FIRST_RENDER_MS = Math.round(performance.now() - t0);
    window.LIB_READY = true;
  }).catch(function () { $('counts').textContent = 'Could not load the catalogue.'; });
})();
