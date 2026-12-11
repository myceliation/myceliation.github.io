/* Sporify: a music-streaming parody, c. 2015. Register: short interface labels ("Your Library",
   "Made For You", "Liked Songs"), playlist headers with a byline and a track count. Tracks open a
   YouTube search; only the public-domain jukebox plays sound here.
   Visitors can make their own playlists (stored in M.store 'sporify-mine'). The "emotional"
   playlist is hidden until a visitor's own playlist reaches 3 songs ('sporify-emotional'). */
MYC.register('music', {
  label: 'sporify',
  title: 'Sporify',
  docTitle: 'Sporify – myceliation',
  render: function (app, H, M) {
    var e = M.esc, self = this;
    var SECRET = 'emotional', MINE_KEY = 'sporify-mine', OPEN_KEY = 'sporify-emotional';
    var all = (H.music && H.music.playlists || []).slice();
    var allowed = {};   /* only links that already exist in the data may be stored */
    all.forEach(function (p) { p.tracks.forEach(function (t) { allowed[t.link] = true; }); });
    var unlocked = M.store.get(OPEN_KEY, false) === true;
    var mine = loadMine();
    var timers = [], pending = null, drag = null, ov = null, armDelete = false;
    var canDrag = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    var inst = 'square', nowIdx = -1;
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
    function main() {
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
        '<p class="lh">Your Library</p><a href="#" data-pl="jukebox">Made For You</a><a href="#" data-pl="favorites">Liked Songs</a><a href="#" data-pl="radio">Radio</a>' +
        '<p class="lh">Playlists</p>' + lists().map(function (l) {
          return '<a href="#" data-pl="' + e(l.id) + '" class="' + (cur === l.id ? 'on' : '') + '">' + e(l.title) + (l.id === SECRET ? ' <span class="badge">unlocked</span>' : '') + '</a>';
        }).join('') +
        '<a href="#" data-pl="christmas" class="' + (cur === 'christmas' ? 'on' : '') + '">Christmas</a>' +
        '<a href="#" data-pl="jukebox" class="' + (cur === 'jukebox' ? 'on' : '') + '">Public Domain Jukebox</a>' +
        '<p class="lh">Your Playlists</p>' + mine.map(function (p) {
          return '<a href="#" data-pl="' + e(p.id) + '" data-drop="' + e(p.id) + '" class="mp' + (cur === p.id ? ' on' : '') + '">' + e(p.name) + '</a>';
        }).join('') +
        '<a href="#" data-pl="create" class="mk' + (cur === 'create' ? ' on' : '') + '">+ Create playlist</a></nav>';
    }
    function render() {
      var old = app.querySelector('.mn'), top = old ? old.scrollTop : 0, oldCur = old && old.getAttribute('data-cur');
      app.innerHTML = '<div class="sp">' + side() +
        '<main class="mn" data-cur="' + e(cur) + '">' + main() + '</main>' +
        '<footer class="player"><div class="np"><b class="nt">Nothing playing</b><span class="na">Pick a tune from the jukebox</span></div>' +
        '<div class="ctl"><button data-prev aria-label="Previous">⏮</button><button class="pp" data-pp aria-label="Play or pause">▶</button><button data-next aria-label="Next">⏭</button></div>' +
        '<div class="vol">🔊 <span class="vb"><i></i></span></div></footer></div>';
      if (oldCur === cur) app.querySelector('.mn').scrollTop = top;
      wire();
    }
    var keys = Object.keys(JUKEBOX.TUNES);
    function playIdx(i) {
      nowIdx = (i + keys.length) % keys.length;
      var k = keys[nowIdx], t = JUKEBOX.TUNES[k];
      JUKEBOX.play(k, inst, function () { playIdx(nowIdx + 1); });
      M.egg('midi');
      app.querySelector('.nt').textContent = t.title;
      app.querySelector('.na').textContent = t.year + ' · ' + JUKEBOX.INSTRUMENTS[inst];
      app.querySelector('.pp').textContent = '⏸';
      app.querySelectorAll('tr[data-tune]').forEach(function (r, j) { r.classList.toggle('now', j === nowIdx); });
    }
    function wire() {
      app.querySelectorAll('[data-pl]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); cur = a.getAttribute('data-pl'); armDelete = false; if (cur !== 'create') pending = null; render(); }; });
      var s = app.querySelector('.inst'); if (s) s.onchange = function () { inst = s.value; };
      app.querySelectorAll('tr[data-tune]').forEach(function (r) { r.ondblclick = function () { playIdx(keys.indexOf(r.getAttribute('data-tune'))); }; r.onclick = function () { if (window.matchMedia('(hover: none)').matches) playIdx(keys.indexOf(r.getAttribute('data-tune'))); }; });
      var pa = app.querySelector('[data-playall]'); if (pa) pa.onclick = function () { playIdx(0); };
      app.querySelector('[data-pp]').onclick = function () {
        if (app.querySelector('.pp').textContent === '⏸') { JUKEBOX.stop(); app.querySelector('.pp').textContent = '▶'; }
        else playIdx(nowIdx < 0 ? 0 : nowIdx);
      };
      app.querySelector('[data-next]').onclick = function () { playIdx(nowIdx + 1); };
      app.querySelector('[data-prev]').onclick = function () { playIdx(nowIdx - 1); };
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
    self._stop = function () {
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
