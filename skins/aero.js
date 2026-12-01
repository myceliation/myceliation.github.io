/* Saprophyte 7: a 2009-era glass desktop in the Frutiger Aero style. Register: Windows 7 interface
   copy of the time: friendly sentence case, "Libraries", "Getting Started", short helpful prompts. */
MYC.register('aero', {
  label: 'saprophyte 7',
  title: 'Saprophyte 7',
  render: function (app, H, M) {
    var e = M.esc, self = this;
    var lib = 'works', sel = null, q = '';
    var LIBS = {
      works: ['Works', function () { return H.works.filter(function (w) { return w.status !== 'workshop'; }); }],
      unpublished: ['Unpublished', function () { return H.works.filter(function (w) { return w.status === 'workshop'; }); }],
      links: ['Links', function () { return H.links.map(function (l) { return { id: 'link-' + M.slug(l.title), title: l.title, url: l.url, blurb: l.blurb, status: 'outside', kind: 'site', tags: l.tags }; }); }]
    };
    function icon(it) {
      var k = it.kind, c = { map: '#3aa0d8', archive: '#c08b2c', database: '#6a8f3a', podcast: '#8a5ac8', book: '#a07a3a', tool: '#7a6ad8', game: '#d85a8a', writing: '#888', site: '#5aa0c8', print: '#b3503a', wiki: '#555', page: '#d8a03a' }[k] || '#5aa0c8';
      return '<span class="ico" style="--c:' + c + '"><b>' + e((it.title || '?').charAt(0)) + '</b></span>';
    }
    function items() {
      var list = LIBS[lib][1]();
      if (q) list = list.filter(function (it) { return (it.title + ' ' + (it.blurb || '') + ' ' + (it.tags || []).join(' ')).toLowerCase().indexOf(q) >= 0; });
      return list;
    }
    function pane() {
      var list = items();
      return '<div class="tiles">' + list.map(function (it) {
        return '<button class="tile' + (sel === it.id ? ' on' : '') + '" data-sel="' + e(it.id) + '">' + icon(it) + '<span>' + e(it.title) + '</span></button>';
      }).join('') + (list.length ? '' : '<p class="none">No items match your search.</p>') + '</div>';
    }
    function details() {
      var it = null;
      Object.keys(LIBS).forEach(function (k) { LIBS[k][1]().forEach(function (x) { if (x.id === sel) it = x; }); });
      if (!it) return '<div class="det empty">' + items().length + ' items</div>';
      var u = it.url || it.repo;
      return '<div class="det">' + icon(it) + '<div><b>' + e(it.title) + '</b><br><span class="dim">' + e(it.kind || '') + (it.status ? ' · ' + e(it.status) : '') + '</span><br>' + e(it.blurb || '') +
        '</div>' + (u ? '<a class="btn" href="' + e(u) + '">Open</a>' : '') + '</div>';
    }
    function clockHands() {
      var d = new Date(), h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes() + d.getSeconds() / 60, s = d.getSeconds();
      var hh = app.querySelector('.hh'), mm = app.querySelector('.mm'), ss = app.querySelector('.ss'), tc = app.querySelector('.tclock');
      if (hh) { hh.style.transform = 'rotate(' + h * 30 + 'deg)'; mm.style.transform = 'rotate(' + m * 6 + 'deg)'; ss.style.transform = 'rotate(' + s * 6 + 'deg)'; }
      if (tc) tc.innerHTML = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '<br>' + d.toLocaleDateString();
    }
    var bubbles = '';
    for (var i = 0; i < 14; i++) bubbles += '<i class="bub" style="left:' + (Math.random() * 100).toFixed(1) + '%;--s:' + (20 + Math.random() * 70 | 0) + 'px;--d:' + (9 + Math.random() * 14).toFixed(1) + 's;--dl:-' + (Math.random() * 20).toFixed(1) + 's"></i>';
    var slides = H.works.filter(function (w) { return w.status === 'live'; });
    var live = H.works.filter(function (w) { return w.status === 'live'; }).length;

    app.innerHTML =
      '<div class="aero"><div class="wall">' + bubbles + '<div class="hill"></div><div class="rays"></div></div>' +
      '<div class="win7"><div class="cap"><span>Libraries ▸ ' + e(LIBS[lib][0]) + '</span><span class="wbtn"><i>–</i><i>□</i><i class="x" data-view="plain">✕</i></span></div>' +
      '<div class="addr"><span class="crumb">⊞ ▸ Libraries ▸ <b>' + e(LIBS[lib][0]) + '</b></span><input class="srch" placeholder="Search ' + e(LIBS[lib][0]) + '" aria-label="Search"></div>' +
      '<div class="tb"><span>Organize ▾</span><a href="#" data-export="json">Share with ▾</a><a href="#" data-export="bookmarks">Burn</a><span>New folder</span></div>' +
      '<div class="body"><nav class="nav"><b>★ Favorites</b><a href="#" data-lib="works">Desktop</a><a href="#" data-export="txt">Downloads</a><a href="#" data-view="feed">Recent Places</a>' +
      '<b>Libraries</b>' + Object.keys(LIBS).map(function (k) { return '<a href="#" data-lib="' + k + '"' + (k === lib ? ' class="on"' : '') + '>' + e(LIBS[k][0]) + '</a>'; }).join('') +
      '<b>Network</b><a href="ring/">The mycelial ring</a></nav><div class="main">' + pane() + '</div></div>' + details() + '</div>' +
      '<aside class="gadgets"><div class="gad clock"><div class="face"><i class="hh"></i><i class="mm"></i><i class="ss"></i></div></div>' +
      '<div class="gad slide"><p class="gt">Slide Show</p><a class="sl" href="#"></a></div>' +
      '<div class="gad meter"><p class="gt">Decomposition meter</p><div class="dials"><span><b class="d1">0</b>%<br>rot</span><span><b class="d2">0</b>%<br>spores</span></div></div>' +
      '<div class="gad heads"><p class="gt">Feed Headlines</p>' + H.log.slice(0, 4).map(function (l) { return '<p>' + e(l.text) + '</p>'; }).join('') + '<a href="feed.xml">View feed</a></div></aside>' +
      '<div class="tbar"><button class="orb" aria-label="Start">✿</button>' +
      '<a class="pin" href="#" data-lib="works" title="Works">📁</a><a class="pin" href="#" data-view="search" title="Spore">🔍</a><a class="pin" href="#" data-midi title="Jukebox">♫</a>' +
      '<span class="tray"><span class="tclock"></span></span></div>' +
      '<div class="start7" hidden><div class="left"><a href="#" data-gs>Getting Started</a><a href="#" data-midi>Jukebox</a>' +
      H.works.filter(function (w) { return w.url && w.status === 'live'; }).map(function (w) { return M.a(w.url, w.title); }).join('') +
      '<input class="ssrch" placeholder="Search programs and files" aria-label="Search programs and files"></div>' +
      '<div class="right"><b>myceliation</b><a href="#" data-lib="works">Documents</a><a href="https://myceliation.github.io/babel/">Pictures</a><a href="#" data-midi>Music</a>' +
      '<a href="https://myceliation.github.io/toroidal-scrabble/">Games</a><a href="#" data-holiday>Control Panel: holiday mode</a><a href="#" data-ads>Control Panel: ads</a>' +
      '<a href="#" data-view="plain" class="shut">Shut down ▸</a></div></div>' +
      '<div class="gs" hidden><div class="gsin"><h2>Welcome to Saprophyte 7</h2><p>Get started with your works. ' + live + ' are live, and ' + H.links.length + ' links lead elsewhere.</p>' +
      '<ul><li><a href="#" data-lib="works">See your works in one place</a></li><li><a href="#" data-export="json">Back up your files</a></li><li><a href="ring/">Connect to a network</a></li>' +
      '<li><a href="#" data-midi>Play music</a></li><li><a href="#" data-holiday>Personalize Saprophyte</a></li></ul><p class="small">Show this window at startup: always.</p><button data-gsclose>Close</button></div></div>' +
      '<div class="jb7" hidden>' + JUKEBOX.widget({ inst: 'theremin' }) + '<button data-jbclose>Close</button></div>' +
      '</div>';

    function refresh() {
      app.querySelector('.main').innerHTML = pane();
      var d = app.querySelector('.det'); d.outerHTML = details();
      app.querySelector('.cap span').textContent = 'Libraries ▸ ' + LIBS[lib][0];
      app.querySelector('.crumb b').textContent = LIBS[lib][0];
      app.querySelectorAll('[data-lib]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-lib') === lib && !!a.closest('.nav')); });
      wireTiles();
    }
    function wireTiles() {
      app.querySelectorAll('[data-sel]').forEach(function (b) {
        b.onclick = function () { sel = b.getAttribute('data-sel'); refresh(); };
        b.ondblclick = function () { var it = null; LIBS[lib][1]().forEach(function (x) { if (x.id === sel) it = x; }); var u = it && (it.url || it.repo); if (u) location.href = u; };
      });
    }
    wireTiles();
    var start = app.querySelector('.start7'), gs = app.querySelector('.gs'), jb = app.querySelector('.jb7');
    JUKEBOX.wire(jb, function () { M.egg('midi'); });
    app.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-lib],[data-midi],[data-gs],[data-gsclose],[data-jbclose],[data-ads],.orb');
      if (!t) { if (!ev.target.closest('.start7')) start.hidden = true; return; }
      ev.preventDefault();
      if (t.classList.contains('orb')) { start.hidden = !start.hidden; return; }
      start.hidden = true;
      if (t.hasAttribute('data-lib')) { lib = t.getAttribute('data-lib'); sel = null; q = ''; app.querySelector('.srch').value = ''; refresh(); }
      else if (t.hasAttribute('data-midi')) jb.hidden = false;
      else if (t.hasAttribute('data-jbclose')) { jb.hidden = true; JUKEBOX.stop(); }
      else if (t.hasAttribute('data-gs')) gs.hidden = false;
      else if (t.hasAttribute('data-gsclose')) gs.hidden = true;
      else if (t.hasAttribute('data-ads')) { var off = !M.adsOn(); M.store.set('ads.off', !off); M.toast(off ? 'Ads are on.' : 'Ads are off.'); }
    });
    app.querySelector('.srch').oninput = function (ev) { q = ev.target.value.toLowerCase(); app.querySelector('.main').innerHTML = pane(); wireTiles(); };
    app.querySelector('.ssrch').onkeydown = function (ev) { if (ev.key === 'Enter') { q = ev.target.value.toLowerCase(); lib = 'works'; start.hidden = true; app.querySelector('.srch').value = q; refresh(); } };
    var si = 0, sl = app.querySelector('.sl');
    function slide() { var w = slides[si++ % slides.length]; sl.href = w.url; sl.innerHTML = '<b>' + e(w.title) + '</b><span>' + e(w.blurb) + '</span>'; }
    function meter() { var a = app.querySelector('.d1'), b = app.querySelector('.d2'); if (a) { a.textContent = 60 + (Math.random() * 39 | 0); b.textContent = Math.random() * 100 | 0; } }
    slide(); meter(); clockHands();
    M.timers.push(setInterval(clockHands, 1000), setInterval(slide, 6000), setInterval(meter, 2500));
    if (!M.store.get('aero.gs', false)) { gs.hidden = false; M.store.set('aero.gs', true); }
    self._stop = function () { JUKEBOX.stop(); };
  },
  destroy: function () { if (this._stop) this._stop(); }
});
