/* Sporify: a music-streaming parody, c. 2015. Register: short interface labels ("Your Library",
   "Made For You", "Liked Songs"), playlist headers with a byline and a track count. Tracks open a
   YouTube search; only the public-domain jukebox plays sound here.
   Visitors can make their own playlists (stored in M.store 'sporify-mine'). The "emotional"
   playlist is hidden until a visitor's own playlist reaches 3 songs ('sporify-emotional').
   Library, wishlist and radio stations load with fetch when the view opens. Playing a hidden
   favourite gives a small prize ('sporify-favs-found'); finding all of them adds a playlist. */
MYC.register('music', {
  label: 'sporify',
  title: 'Sporify',
  docTitle: 'Sporify – myceliation',
  render: function (app, H, M) {
    var e = M.esc, self = this;
    var SECRET = 'emotional', MINE_KEY = 'sporify-mine', OPEN_KEY = 'sporify-emotional';
    var all = (H.music && H.music.playlists || []).slice();
    var allowed = {};   /* only links that already exist in the data may be stored */
    function ytSearch(t) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent((t.title || t.t || '') + ' ' + (t.artist || t.a || '')); }
    all.forEach(function (p) { p.tracks.forEach(function (t) { if (!t.link) t.link = ytSearch(t); allowed[t.link] = true; }); });
    var gone = false;
    var lib = null, wish = null, stations = null, favDefs = null, stFiles = {}, stPick = {}, stBad = {};
    var shown = [], queue = [], qi = -1, ytOn = false, confTimer = 0;
    var FOUND_KEY = 'sporify-favs-found';
    var found = loadFound();
    function loadFound() { var r = M.store.get(FOUND_KEY, []); return Array.isArray(r) ? r.filter(function (x) { return typeof x === 'string'; }) : []; }
    function fkey(t, a) { return String(t || '').toLowerCase().replace(/\s+/g, ' ').trim() + '|' + String(a || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
    function favOpen() { return !!favDefs && favDefs.length > 0 && found.length >= favDefs.length; }
    var unlocked = M.store.get(OPEN_KEY, false) === true;
    var mine = loadMine();
    var timers = [], pending = null, drag = null, ov = null, armDelete = false;
    var canDrag = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    var inst = 'square', nowIdx = -1, mode = 'tune', chipOn = false;
    var cur = lists()[0] ? lists()[0].id : 'jukebox';

    function lists() { return all.filter(function (l) { return l.id !== SECRET || unlocked; }); }
    function loadMine() {
      var raw = M.store.get(MINE_KEY, []), out = [];
      if (!Array.isArray(raw)) return out;
      raw.forEach(function (p) {
        if (!p || typeof p.id !== 'string' || typeof p.name !== 'string' || !Array.isArray(p.tracks)) return;
        out.push({
          id: p.id, name: p.name.slice(0, 40), cover: (p.cover | 0) % 6,
          tracks: p.tracks.filter(function (t) { return t && allowed[t.link] && typeof t.title === 'string'; }).map(function (t) {
            return { title: t.title, artist: String(t.artist || ''), year: t.year, link: t.link };
          })
        });
      });
      return out;
    }
    function save() { M.store.set(MINE_KEY, mine); }
    function findMine(id) { return mine.filter(function (p) { return p.id === id; })[0]; }
    function srcTrack(pid, i) {
      var p = all.filter(function (x) { return x.id === pid; })[0];
      var t = p && p.tracks[i];
      return t ? { title: t.title, artist: t.artist, year: t.year, link: t.link } : null;
    }

    /* ---------- covers ---------- */
    function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    function grad(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return 'linear-gradient(135deg, hsl(' + h + ',45%,45%), hsl(' + ((h + 60) % 360) + ',40%,20%))'; }
    function pixels(name, k) {
      var seed = hash(name + '#' + k), hue = hash(name) % 360, cells = '';
      function rnd() { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
      for (var y = 0; y < 8; y++) for (var x = 0; x < 4; x++) if (rnd() > 0.5) {
        cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/><rect x="' + (7 - x) + '" y="' + y + '" width="1" height="1"/>';
      }
      return '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><rect width="8" height="8" fill="hsl(' + hue + ',40%,18%)"/><g fill="hsl(' + ((hue + k * 40) % 360) + ',65%,62%)">' + cells + '</g></svg>';
    }

    /* ---------- headers and views ---------- */
    function header(title, by, n, kind) {
      return '<header class="ph" style="--g:' + grad(title) + '"><div class="cover" style="background:' + grad(title) + '"><span>' + e(title.charAt(0)) + '</span></div>' +
        '<div><p class="k">' + e(kind || 'Playlist') + '</p><h1>' + e(title) + '</h1><p class="by">Created by <b>' + e(by) + '</b> · ' + n + ' song' + (n === 1 ? '' : 's') + '</p></div></header>';
    }
    function mineView(p) {
      var n = p.tracks.length, covers = '';
      for (var k = 0; k < 6; k++) covers += '<button type="button" class="cv' + (k === p.cover ? ' on' : '') + '" data-act="cover" data-k="' + k + '" aria-label="Cover ' + (k + 1) + '" aria-pressed="' + (k === p.cover) + '">' + pixels(p.name, k) + '</button>';
      return '<header class="ph" style="--g:' + grad(p.name) + '"><div class="cover pix">' + pixels(p.name, p.cover) + '</div>' +
        '<div><p class="k">Your playlist</p><h1>' + e(p.name) + '</h1><p class="by">Created by <b>you</b> · ' + n + ' song' + (n === 1 ? '' : 's') + '</p></div></header>' +
        '<div class="mops"><label>Name <input class="nm" type="text" maxlength="40" value="' + e(p.name) + '" data-enter="rename"></label>' +
        '<button type="button" class="btn" data-act="rename">Rename</button>' +
        (armDelete ? '<span class="sure">Delete this playlist? <button type="button" class="btn danger" data-act="del-yes">Delete</button> <button type="button" class="btn" data-act="del-no">Keep</button></span>'
          : '<button type="button" class="btn" data-act="del">Delete playlist</button>') + '</div>' +
        '<div class="mops"><span class="lbl">Cover</span><span class="covers">' + covers + '</span></div>' +
        (n ? '<table class="tracks mine" data-drop="' + e(p.id) + '"><thead><tr><th>#</th><th>Title</th><th>Artist</th><th></th></tr></thead><tbody>' + p.tracks.map(function (t, i) {
          return '<tr' + (canDrag ? ' draggable="true"' : '') + ' data-row="' + i + '"><td>' + (i + 1) + '</td><td><a href="' + e(t.link) + '"><b>' + e(t.title) + '</b></a></td><td>' + e(t.artist) + (t.year ? ' (' + e(t.year) + ')' : '') + '</td>' +
            '<td class="rc"><button type="button" class="ib" data-act="up" data-i="' + i + '" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>▲</button>' +
            '<button type="button" class="ib" data-act="down" data-i="' + i + '" aria-label="Move down"' + (i === n - 1 ? ' disabled' : '') + '>▼</button>' +
            '<button type="button" class="ib" data-act="rm" data-i="' + i + '" aria-label="Remove from playlist">✕</button>' +
            '<a class="ext" href="' + e(t.link) + '" title="Open" aria-label="Open">↗</a></td></tr>';
        }).join('') + '</tbody></table>' : '') +
        '<p class="empty dz" data-drop="' + e(p.id) + '">' + (n ? '' : 'This playlist is empty. ') + 'Add songs with the + button on any other playlist.<span class="deskonly"> You can also drag a song onto this playlist.</span>' +
        (n < 3 && !unlocked ? ' Add a few and see what happens.' : '') + '</p>';
    }
    function createView() {
      return '<header class="ph" style="--g:' + grad('Create playlist') + '"><div class="cover pix">' + pixels('new', 0) + '</div><div><p class="k">Playlist</p><h1>Create playlist</h1><p class="by">Name it. Fill it. Nobody is watching.</p></div></header>' +
        '<div class="mops"><label>Name <input class="nm nm-new" type="text" maxlength="40" placeholder="My Playlist" data-enter="create"></label>' +
        '<button type="button" class="btn go" data-act="create">Create</button></div>' +
        (pending ? '<p class="empty">“' + e(pending.title) + '” will be added to it.</p>' : '<p class="empty">After that, open any playlist and press + on a song to add it.</p>') +
        (mine.length ? '<p class="empty">You have ' + mine.length + ' playlist' + (mine.length === 1 ? '' : 's') + ' already.</p>' : '');
    }
    /* ---------- library, wishlist, stations ---------- */
    function watch(id) { return 'https://www.youtube.com/watch?v=' + encodeURIComponent(id); }
    function mkRow(t, a, al, id) { return { t: String(t || ''), a: String(a || ''), al: String(al || ''), id: id || '', link: id ? watch(id) : ytSearch({ title: t, artist: a }) }; }
    function libRows() {
      if (!lib) return [];
      var rows = lib.slice();
      if (favDefs) {
        var have = {}; rows.forEach(function (r) { have[fkey(r.t, r.a)] = 1; });
        var em = all.filter(function (p) { return p.id === SECRET; })[0];
        if (em) em.tracks.forEach(function (t) {
          var k = fkey(t.title, t.artist);
          if (have[k] || !favDefs.some(function (d) { return fkey(d.title, d.artist) === k; })) return;
          var m = /[?&]v=([\w-]{11})/.exec(t.link || ''); have[k] = 1;
          rows.push(mkRow(t.title, t.artist, '', m ? m[1] : ''));
        });
        rows.sort(function (x, y) { return x.t.localeCompare(y.t); });
      }
      return rows;
    }
    function isFound(r) { return found.indexOf(fkey(r.t, r.a)) >= 0; }
    function foundCount() { return favDefs ? favDefs.filter(function (d) { return found.indexOf(fkey(d.title, d.artist)) >= 0; }).length : 0; }
    function rowsHtml(rows, album) {
      return '<table class="tracks yt"><thead><tr><th>#</th><th>Title</th><th>Artist</th>' + (album ? '<th class="al">Album</th>' : '') + '<th></th></tr></thead><tbody>' + rows.map(function (r, i) {
        return '<tr data-yi="' + i + '"><td><button type="button" class="ib pl" data-act="yt" data-i="' + i + '" aria-label="Play ' + e(r.t) + '">▶</button></td><td><b>' + e(r.t) + '</b></td><td>' + e(r.a) + '</td>' +
          (album ? '<td class="al">' + e(r.al) + '</td>' : '') + '<td class="rc"><a class="ext" href="' + e(r.link) + '" rel="noopener">open on YouTube</a></td></tr>';
      }).join('') + '</tbody></table>';
    }
    function libView() {
      if (!lib) return header('Library', 'myceliation', 0, 'Liked Songs') + '<p class="empty">' + (lib === false ? 'The library did not load.' : 'Loading…') + '</p>';
      var rows = libRows(); shown = chipOn ? rows.filter(isFound) : rows;
      return header('Library', 'myceliation', rows.length, 'Liked Songs') +
        (favDefs && favDefs.length ? '<div class="acts"><button type="button" class="chip' + (chipOn ? ' on' : '') + '" data-act="chip" aria-pressed="' + chipOn + '">♥ #favs?</button></div>' : '') +
        (chipOn && !shown.length ? '<p class="empty">None yet.</p>' : '') + (shown.length ? rowsHtml(shown, true) : '');
    }
    function favsView() {
      var rows = libRows(), out = [];
      (favDefs || []).forEach(function (d) { var k = fkey(d.title, d.artist); rows.some(function (r) { if (fkey(r.t, r.a) === k) { out.push(r); return true; } }); });
      shown = out;
      return header('Guy’s actual favourites', 'myceliation', out.length, 'Playlist') + rowsHtml(out, true) + '<p class="foot">You found them all.</p>';
    }
    function wishView(i) {
      var sec = wish && wish[i];
      if (!sec) return header('Wishlist', 'myceliation', 0, 'Wishlist') + '<p class="empty">' + (wish === false ? 'The wishlist did not load.' : 'Loading…') + '</p>';
      return header(sec.name, 'myceliation', sec.items.length, 'Wishlist') +
        '<table class="tracks"><thead><tr><th>#</th><th>Name</th><th>Kind</th><th></th></tr></thead><tbody>' + sec.items.map(function (it, j) {
          return '<tr><td>' + (j + 1) + '</td><td><a href="' + e(it.u) + '" rel="noopener"><b>' + e(it.n) + '</b></a></td><td>' + e(it.k) + '</td><td class="rc"><a class="ext" href="' + e(it.u) + '" rel="noopener">open</a></td></tr>';
        }).join('') + '</tbody></table>';
    }
    function stationView(id) {
      var st = (stations || []).filter(function (x) { return x.id === id; })[0];
      if (!st) return header('Radio', 'myceliation', 0, 'Station') + '<p class="empty">' + (stations === false ? 'The stations did not load.' : 'Loading…') + '</p>';
      var tr = stPick[id], head = header('Radio: ' + st.name, 'myceliation', tr ? tr.length : 0, 'Station');
      if (!tr) return head + '<p class="empty">' + (stBad[id] ? 'This station did not load.' : 'Loading…') + '</p>';
      shown = tr;
      return head + '<div class="acts"><button type="button" class="btn go" data-act="shuffle" data-id="' + e(id) + '">Shuffle</button> <a class="ext" href="radio/">Open in Mega Radio</a></div>' + rowsHtml(tr, false);
    }
    function pickStation(id) {
      var f = stFiles[id]; if (!f || !f.length) return;
      var idx = {}, out = [], n = Math.min(50, f.length);
      while (out.length < n) { var j = Math.floor(Math.random() * f.length); if (idx[j]) continue; idx[j] = 1; var x = f[j]; if (x && x[0]) out.push(mkRow(x[1], x[2], '', x[0])); else n = Math.min(n, f.length - 1); }
      stPick[id] = out;
    }
    function getJ(u, ok, bad) {
      fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (!gone) ok(d); }).catch(function () { if (!gone && bad) bad(); });
    }
    function viewOpen() { return cur === 'lib' || cur === 'favs' || /^(wl|st)-/.test(cur); }
    function refresh() { if (gone) return; if (viewOpen()) render(); else renderSide(); }
    function loadStation(id) {
      if (stFiles[id] || stBad[id] === 0 || !(stations || []).some(function (x) { return x.id === id; })) return;
      stBad[id] = 0;
      getJ('radio/data/' + encodeURIComponent(id) + '.json', function (d) { stBad[id] = 0; stFiles[id] = Array.isArray(d) ? d : []; pickStation(id); if (cur === 'st-' + id) render(); },
        function () { stBad[id] = 1; if (cur === 'st-' + id) render(); });
    }
    function loadData() {
      getJ('data/youspore.json', function (d) {
        lib = (d.songs || []).filter(function (s) { return s && s[0]; }).map(function (s) { return mkRow(s[0], s[1], s[2], /^[\w-]{11}$/.test(s[3] || '') ? s[3] : ''); });
        refresh();
      }, function () { lib = false; refresh(); });
      getJ('data/sporify-wishlist.json', function (d) {
        wish = (d.wishlist || []).filter(function (x) { return x && x.items && x.items.length; }).map(function (x) {
          return { name: String(x.name), items: x.items.filter(function (it) { return it && /^https:\/\//.test(it.u || ''); }) };
        });
        refresh();
      }, function () { wish = false; refresh(); });
      getJ('radio/data/stations.json', function (d) { stations = Array.isArray(d) ? d.filter(function (x) { return x && x.id && x.name; }) : []; refresh(); }, function () { stations = false; refresh(); });
      getJ('data/sporify-favs.json', function (d) { favDefs = Array.isArray(d) ? d.filter(function (x) { return x && x.title; }) : []; refresh(); }, function () { favDefs = []; });
    }

    /* ---------- the prize ---------- */
    function confetti() {
      var c = document.createElement('div'), cols = ['#6cbd47', '#c08b2c', '#e0115f', '#4aa3df', '#fff'], h = '';
      c.className = 'sp-conf'; c.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 40; i++) h += '<i style="left:' + Math.floor(Math.random() * 100) + '%;background:' + cols[i % 5] + ';animation-delay:' + (Math.random() * .4).toFixed(2) + 's;--r:' + Math.floor(Math.random() * 720 - 360) + 'deg"></i>';
      c.innerHTML = h; app.appendChild(c);
      timers.push(setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 2600));
    }
    function prize(r) {
      if (!favDefs) return;
      var k = fkey(r.t, r.a);
      if (found.indexOf(k) >= 0 || !favDefs.some(function (d) { return fkey(d.title, d.artist) === k; })) return;
      found.push(k); M.store.set(FOUND_KEY, found);
      var n = foundCount(), N = favDefs.length;
      confetti();
      M.toast('You found one of my favourites (' + n + ' of ' + N + ')', 4000);
      if (n >= N) { if (M.EGGS && M.EGGS.favs) M.egg('favs'); refresh(); }
    }

    /* ---------- the YouTube player ---------- */
    function stopYt() {
      ytOn = false;
      var y = app.querySelector('.yt-box'), pl = app.querySelector('.player');
      if (y) y.innerHTML = '';
      if (pl) pl.classList.remove('yton');
    }
    function playQ(i) {
      if (!queue.length) return;
      qi = (i + queue.length) % queue.length;
      var r = queue[qi], y = app.querySelector('.yt-box'), pl = app.querySelector('.player');
      JUKEBOX.stop(); mode = 'yt'; ytOn = true;
      app.querySelector('.nt').textContent = r.t;
      app.querySelector('.na').textContent = r.a + (r.id ? '' : ' · no preview');
      app.querySelector('.pp').textContent = '⏸';
      if (r.id) {
        y.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(r.id) + '?autoplay=1&amp;rel=0" title="' + e(r.t) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
        pl.classList.add('yton');
      } else { y.innerHTML = ''; pl.classList.remove('yton'); }
      app.querySelectorAll('tr[data-yi]').forEach(function (tr) { tr.classList.toggle('now', shown[+tr.getAttribute('data-yi')] === r); });
      prize(r);
    }

    function main() {
      shown = [];
      if (cur === 'lib') return libView();
      if (cur === 'favs') { if (favOpen()) return favsView(); cur = 'jukebox'; }
      var mw = /^wl-(\d+)$/.exec(cur); if (mw) return wishView(+mw[1]);
      if (/^st-/.test(cur)) return stationView(cur.slice(3));
      if (cur === 'create') return createView();
      var m = findMine(cur);
      if (m) return mineView(m);
      if (cur === 'jukebox') {
        var keys = Object.keys(JUKEBOX.TUNES);
        return header('Public Domain Jukebox', 'myceliation', keys.length, 'Made For You') +
          '<div class="acts"><button class="bigplay" data-playall aria-label="Play">▶</button><label>Instrument <select class="inst">' + Object.keys(JUKEBOX.INSTRUMENTS).map(function (k) {
            return '<option value="' + k + '"' + (k === inst ? ' selected' : '') + '>' + e(JUKEBOX.INSTRUMENTS[k]) + '</option>';
          }).join('') + '</select></label></div>' +
          '<table class="tracks"><thead><tr><th>#</th><th>Title</th><th>Source</th><th>Length</th></tr></thead><tbody>' + keys.map(function (k, i) {
            var t = JUKEBOX.TUNES[k], secs = Math.round(t.notes.reduce(function (s, n) { return s + n[1]; }, 0) * t.beat);
            return '<tr data-tune="' + k + '" class="' + (nowIdx === i ? 'now' : '') + '"><td>' + (i + 1) + '</td><td><b>' + e(t.title) + '</b></td><td>' + e(t.year) + '</td><td>0:' + (secs < 10 ? '0' : '') + secs + '</td></tr>';
          }).join('') + '</tbody></table><p class="foot">These tunes are in the public domain and are synthesized in your browser. Double-click a row to play it.</p>';
      }
      if (cur === 'christmas') {
        var pl = H.holiday && H.holiday.playlist;
        return header('Christmas', 'myceliation', 0) + '<p class="empty">' + (pl ? '<a class="ext" href="' + e(pl) + '">Open the Christmas playlist ↗</a>' : 'The Christmas playlist has no address yet. Add it to hub.json under holiday.playlist.') + '</p>' +
          '<p class="empty">Or play the holiday tunes in the <a href="#" data-pl="jukebox">Public Domain Jukebox</a>.</p>';
      }
      var p = lists().filter(function (x) { return x.id === cur; })[0];
      if (!p) { cur = 'jukebox'; return main(); }
      return header(p.title, p.by, p.tracks.length) +
        '<table class="tracks"><thead><tr><th>#</th><th>Title</th><th>Artist</th><th></th></tr></thead><tbody>' + p.tracks.map(function (t, i) {
          return '<tr' + (canDrag ? ' draggable="true"' : '') + ' data-src="' + e(p.id) + '" data-i="' + i + '"><td>' + (i + 1) + '</td><td><a href="' + e(t.link) + '"><b>' + e(t.title) + '</b></a></td><td>' + e(t.artist) + (t.year ? ' (' + t.year + ')' : '') + '</td>' +
            '<td class="rc"><button type="button" class="ib add" data-act="add" data-src="' + e(p.id) + '" data-i="' + i + '" aria-label="Add to playlist" title="Add to playlist">+</button><a class="ext" href="' + e(t.link) + '" title="Open">↗</a></td></tr>';
        }).join('') + '</tbody></table><p class="foot">' + e(H.music.note) + '</p>';
    }
    function side() {
      return '<nav class="side"><p class="logo">◉ Sporify</p>' +
        '<a href="#" data-pl="jukebox" class="' + (cur === 'jukebox' ? 'on' : '') + '">Home</a><a href="#" data-view="search">Search</a>' +
        '<p class="lh">Your Library</p><a href="#" data-pl="lib" class="' + (cur === 'lib' ? 'on' : '') + '">Library</a><a href="#" data-pl="jukebox">Made For You</a><a href="#" data-pl="favorites">Liked Songs</a><a href="#" data-pl="radio">Radio</a>' +
        '<p class="lh">Playlists</p>' + lists().map(function (l) {
          return '<a href="#" data-pl="' + e(l.id) + '" class="' + (cur === l.id ? 'on' : '') + '">' + e(l.title) + (l.id === SECRET ? ' <span class="badge">unlocked</span>' : '') + '</a>';
        }).join('') +
        (favOpen() ? '<a href="#" data-pl="favs" class="' + (cur === 'favs' ? 'on' : '') + '">Guy’s actual favourites</a>' : '') +
        '<a href="#" data-pl="christmas" class="' + (cur === 'christmas' ? 'on' : '') + '">Christmas</a>' +
        '<a href="#" data-pl="jukebox" class="' + (cur === 'jukebox' ? 'on' : '') + '">Public Domain Jukebox</a>' +
        '<p class="lh">Your Playlists</p>' + mine.map(function (p) {
          return '<a href="#" data-pl="' + e(p.id) + '" data-drop="' + e(p.id) + '" class="mp' + (cur === p.id ? ' on' : '') + '">' + e(p.name) + '</a>';
        }).join('') +
        '<a href="#" data-pl="create" class="mk' + (cur === 'create' ? ' on' : '') + '">+ Create playlist</a>' +
        (wish && wish.length ? '<p class="lh">Wishlist</p>' + wish.map(function (w, i) {
          return '<a href="#" data-pl="wl-' + i + '" class="' + (cur === 'wl-' + i ? 'on' : '') + '">' + e(w.name) + '</a>';
        }).join('') : '') +
        (stations && stations.length ? '<p class="lh">Stations</p>' + stations.map(function (s) {
          return '<a href="#" data-pl="st-' + e(s.id) + '" class="' + (cur === 'st-' + s.id ? 'on' : '') + '">Radio: ' + e(s.name) + '</a>';
        }).join('') : '') + '</nav>';
    }
    function footer() {
      return '<footer class="player"><div class="np"><div class="yt-box"></div><div class="nx"><b class="nt">Nothing playing</b><span class="na">Pick a tune from the jukebox</span></div></div>' +
        '<div class="ctl"><button data-prev aria-label="Previous">⏮</button><button class="pp" data-pp aria-label="Play or pause">▶</button><button data-next aria-label="Next">⏭</button></div>' +
        '<div class="vol">🔊 <span class="vb"><i></i></span></div></footer>';
    }
    function mainEl() { return '<main class="mn" data-cur="' + e(cur) + '">' + main() + '</main>'; }
    function render() {
      var old = app.querySelector('.mn'), top = old ? old.scrollTop : 0, oldCur = old && old.getAttribute('data-cur');
      var sd = app.querySelector('.side'), sy = sd ? sd.scrollTop : 0, sx = sd ? sd.scrollLeft : 0, sp = app.querySelector('.sp');
      if (!sp) app.innerHTML = '<div class="sp">' + side() + mainEl() + footer() + '</div>';
      else { var m = mainEl(); sd.outerHTML = side(); old.outerHTML = m; }
      if (oldCur === cur) app.querySelector('.mn').scrollTop = top;
      sd = app.querySelector('.side'); sd.scrollTop = sy; sd.scrollLeft = sx;
      wire();
    }
    function renderSide() {
      var sd = app.querySelector('.side'); if (!sd) return;
      var sy = sd.scrollTop, sx = sd.scrollLeft;
      sd.outerHTML = side(); sd = app.querySelector('.side'); sd.scrollTop = sy; sd.scrollLeft = sx; wire();
    }
    var keys = Object.keys(JUKEBOX.TUNES);
    function playIdx(i) {
      nowIdx = (i + keys.length) % keys.length;
      var k = keys[nowIdx], t = JUKEBOX.TUNES[k];
      stopYt(); mode = 'tune';
      JUKEBOX.play(k, inst, function () { playIdx(nowIdx + 1); });
      M.egg('midi');
      app.querySelector('.nt').textContent = t.title;
      app.querySelector('.na').textContent = t.year + ' · ' + JUKEBOX.INSTRUMENTS[inst];
      app.querySelector('.pp').textContent = '⏸';
      app.querySelectorAll('tr[data-tune]').forEach(function (r, j) { r.classList.toggle('now', j === nowIdx); });
    }
    function wire() {
      app.querySelectorAll('[data-pl]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); cur = a.getAttribute('data-pl'); armDelete = false; if (cur !== 'create') pending = null; if (/^st-/.test(cur)) loadStation(cur.slice(3)); render(); }; });
      var s = app.querySelector('.inst'); if (s) s.onchange = function () { inst = s.value; };
      app.querySelectorAll('tr[data-tune]').forEach(function (r) { r.ondblclick = function () { playIdx(keys.indexOf(r.getAttribute('data-tune'))); }; r.onclick = function () { if (window.matchMedia('(hover: none)').matches) playIdx(keys.indexOf(r.getAttribute('data-tune'))); }; });
      var pa = app.querySelector('[data-playall]'); if (pa) pa.onclick = function () { playIdx(0); };
      app.querySelector('[data-pp]').onclick = function () {
        if (ytOn) { stopYt(); app.querySelector('.pp').textContent = '▶'; return; }
        if (mode === 'yt' && queue.length) { playQ(qi); return; }
        if (app.querySelector('.pp').textContent === '⏸') { JUKEBOX.stop(); app.querySelector('.pp').textContent = '▶'; }
        else playIdx(nowIdx < 0 ? 0 : nowIdx);
      };
      app.querySelector('[data-next]').onclick = function () { if (mode === 'yt' && queue.length) playQ(qi + 1); else playIdx(nowIdx + 1); };
      app.querySelector('[data-prev]').onclick = function () { if (mode === 'yt' && queue.length) playQ(qi - 1); else playIdx(nowIdx - 1); };
    }

    /* ---------- own playlists ---------- */
    function cleanName(v) { return String(v || '').replace(/\s+/g, ' ').trim().slice(0, 40); }
    function addTrack(m, t) {
      for (var i = 0; i < m.tracks.length; i++) if (m.tracks[i].link === t.link && m.tracks[i].title === t.title) { M.toast('That song is already on ' + m.name + '.'); return false; }
      m.tracks.push(t); save();
      M.toast('Added to ' + m.name + '.');
      maybeUnlock(m);
      return true;
    }
    function maybeUnlock(m) {
      if (unlocked || m.tracks.length < 3) return;
      unlocked = true; M.store.set(OPEN_KEY, true);
      if (M.EGGS && M.EGGS.sporify) M.egg('sporify');
      render();
      reveal();
    }
    function closeOv() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; if (restore && restore.focus) { try { restore.focus(); } catch (x) {} } restore = null; }
    var restore = null;
    function openOv(cls, html) {
      closeOv();
      restore = document.activeElement;
      ov = document.createElement('div');
      ov.className = 'ov ' + cls;
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = html;
      (app.querySelector('.sp') || app).appendChild(ov);
      var f = ov.querySelector('button'); if (f) f.focus();
    }
    function addSheet(t) {
      pending = t;
      openOv('sheet', '<div class="card"><p class="k">Add to playlist</p><p class="st">“' + e(t.title) + '”</p>' +
        mine.map(function (p) { return '<button type="button" class="btn wide" data-act="addto" data-mid="' + e(p.id) + '">' + e(p.name) + ' <small>' + p.tracks.length + '</small></button>'; }).join('') +
        '<button type="button" class="btn wide go" data-act="addnew">+ New playlist</button>' +
        '<button type="button" class="btn wide" data-act="closeov">Cancel</button></div>');
    }
    function reveal() {
      openOv('reveal', '<div class="card wrapped"><p class="k">Sporify Wrapped</p><div class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<p class="r1">Your year in songs, so far: three.</p><p class="r2">Feelings detected: <b>yes</b></p>' +
        '<p class="r3">We noticed you have feelings. One more playlist has appeared.</p>' +
        '<button type="button" class="btn go" data-act="goem">Take me to it</button> <button type="button" class="btn" data-act="closeov">Not now</button></div>');
    }
    function move(i, d) {
      var m = findMine(cur); if (!m) return;
      var j = i + d; if (j < 0 || j >= m.tracks.length) return;
      var t = m.tracks.splice(i, 1)[0]; m.tracks.splice(j, 0, t); save(); render();
      var b = app.querySelector('[data-act="' + (d < 0 ? 'up' : 'down') + '"][data-i="' + j + '"]:not([disabled])') || app.querySelector('[data-act="' + (d < 0 ? 'down' : 'up') + '"][data-i="' + j + '"]');
      if (b) b.focus();
    }
    function act(name, el) {
      var m = findMine(cur), i = parseInt(el.getAttribute('data-i'), 10), t;
      if (name === 'yt') { if (shown[i]) { queue = shown.slice(); playQ(i); } return; }
      if (name === 'chip') { chipOn = !chipOn; render(); var c = app.querySelector('.chip'); if (c) c.focus(); return; }
      if (name === 'shuffle') { var sid = el.getAttribute('data-id'); pickStation(sid); render(); return; }
      if (name === 'add') { t = srcTrack(el.getAttribute('data-src'), i); if (!t) return; if (!mine.length) { pending = t; cur = 'create'; render(); return; } addSheet(t); }
      else if (name === 'addto') { var tm = findMine(el.getAttribute('data-mid')); var pt = pending; pending = null; closeOv(); if (tm && pt) addTrack(tm, pt); }
      else if (name === 'addnew') { closeOv(); cur = 'create'; armDelete = false; render(); }
      else if (name === 'closeov') closeOv();
      else if (name === 'goem') { closeOv(); cur = SECRET; render(); }
      else if (name === 'create') {
        var inp = app.querySelector('.nm-new'), nm = cleanName(inp && inp.value);
        if (!nm) { M.toast('Name it first.'); if (inp) inp.focus(); return; }
        var np = { id: 'mine-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), name: nm, cover: 0, tracks: [] };
        mine.push(np); save(); cur = np.id; armDelete = false;
        var pt2 = pending; pending = null;
        render();
        if (pt2) addTrack(np, pt2);
      }
      else if (name === 'rename' && m) {
        var nm2 = cleanName(app.querySelector('.nm').value);
        if (!nm2) { M.toast('A playlist needs a name.'); return; }
        m.name = nm2; save(); render(); M.toast('Renamed.');
      }
      else if (name === 'cover' && m) { m.cover = parseInt(el.getAttribute('data-k'), 10) % 6; save(); render(); }
      else if (name === 'up') move(i, -1);
      else if (name === 'down') move(i, 1);
      else if (name === 'rm' && m) { m.tracks.splice(i, 1); save(); render(); }
      else if (name === 'del') { armDelete = true; render(); }
      else if (name === 'del-no') { armDelete = false; render(); }
      else if (name === 'del-yes' && m) { mine = mine.filter(function (p) { return p !== m; }); save(); armDelete = false; cur = 'jukebox'; render(); M.toast('Playlist deleted.'); }
    }

    /* delegated listeners, all removed in destroy */
    function onClick(ev) {
      var el = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (el && app.contains(el)) { ev.preventDefault(); act(el.getAttribute('data-act'), el); return; }
      if (ov && ev.target === ov) closeOv();
    }
    function onKey(ev) {
      if (ev.key === 'Escape' && ov) { closeOv(); return; }
      if (ev.key === 'Enter' && ev.target.getAttribute && ev.target.getAttribute('data-enter')) { ev.preventDefault(); act(ev.target.getAttribute('data-enter'), ev.target); }
    }
    function dropTarget(ev) { var d = ev.target.closest ? ev.target.closest('[data-drop]') : null; return d && app.contains(d) ? d : null; }
    function clearOver() { app.querySelectorAll('.over').forEach(function (n) { n.classList.remove('over'); }); }
    function onDragStart(ev) {
      var r = ev.target.closest ? ev.target.closest('tr[draggable]') : null; if (!r) return;
      if (r.hasAttribute('data-src')) drag = { t: srcTrack(r.getAttribute('data-src'), parseInt(r.getAttribute('data-i'), 10)) };
      else { var m = findMine(cur), i = parseInt(r.getAttribute('data-row'), 10); drag = m && m.tracks[i] ? { from: i, t: m.tracks[i] } : null; }
      if (drag && ev.dataTransfer) { ev.dataTransfer.effectAllowed = 'copyMove'; try { ev.dataTransfer.setData('text/plain', drag.t.title); } catch (x) {} }
    }
    function onDragOver(ev) {
      if (!drag) return;
      var row = ev.target.closest ? ev.target.closest('tr[data-row]') : null, d = dropTarget(ev);
      if (!row && !d) return;
      ev.preventDefault(); clearOver();
      if (row && drag.from != null) row.classList.add('over'); else if (d) d.classList.add('over');
    }
    function onDrop(ev) {
      if (!drag) return;
      var row = ev.target.closest ? ev.target.closest('tr[data-row]') : null, d = dropTarget(ev), dr = drag;
      drag = null; clearOver();
      if (row && dr.from != null) {
        ev.preventDefault();
        var m = findMine(cur), j = parseInt(row.getAttribute('data-row'), 10);
        if (m && j !== dr.from) { var t = m.tracks.splice(dr.from, 1)[0]; m.tracks.splice(j, 0, t); save(); render(); }
        return;
      }
      if (d) {
        ev.preventDefault();
        var tm = findMine(d.getAttribute('data-drop'));
        if (tm && dr.t) addTrack(tm, { title: dr.t.title, artist: dr.t.artist, year: dr.t.year, link: dr.t.link });
        if (tm && tm.id === cur) render();
      }
    }
    function onDragEnd() { drag = null; clearOver(); }
    app.addEventListener('click', onClick);
    app.addEventListener('dragstart', onDragStart);
    app.addEventListener('dragover', onDragOver);
    app.addEventListener('drop', onDrop);
    app.addEventListener('dragend', onDragEnd);
    document.addEventListener('keydown', onKey);

    render();
    loadData();
    self._stop = function () {
      gone = true; stopYt();
      JUKEBOX.stop();
      timers.forEach(clearTimeout); timers = [];
      app.removeEventListener('click', onClick);
      app.removeEventListener('dragstart', onDragStart);
      app.removeEventListener('dragover', onDragOver);
      app.removeEventListener('drop', onDrop);
      app.removeEventListener('dragend', onDragEnd);
      document.removeEventListener('keydown', onKey);
      restore = null; closeOv();
    };
  },
  destroy: function () { if (this._stop) { this._stop(); this._stop = null; } }
});
