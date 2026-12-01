/* Sporify: a music-streaming parody, c. 2015. Register: short interface labels ("Your Library",
   "Made For You", "Liked Songs"), playlist headers with a byline and a track count. Tracks open a
   YouTube search; only the public-domain jukebox plays sound here. */
MYC.register('music', {
  label: 'sporify',
  title: 'Sporify',
  docTitle: 'Sporify – myceliation',
  render: function (app, H, M) {
    var e = M.esc, self = this;
    var lists = (H.music && H.music.playlists || []).slice();
    var cur = lists[0] ? lists[0].id : 'jukebox', inst = 'square', nowIdx = -1;
    function grad(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return 'linear-gradient(135deg, hsl(' + h + ',45%,45%), hsl(' + ((h + 60) % 360) + ',40%,20%))'; }
    function header(title, by, n, kind) {
      return '<header class="ph" style="--g:' + grad(title) + '"><div class="cover" style="background:' + grad(title) + '"><span>' + e(title.charAt(0)) + '</span></div>' +
        '<div><p class="k">' + e(kind || 'Playlist') + '</p><h1>' + e(title) + '</h1><p class="by">Created by <b>' + e(by) + '</b> · ' + n + ' song' + (n === 1 ? '' : 's') + '</p></div></header>';
    }
    function main() {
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
      var p = lists.filter(function (x) { return x.id === cur; })[0];
      return header(p.title, p.by, p.tracks.length) +
        '<table class="tracks"><thead><tr><th>#</th><th>Title</th><th>Artist</th><th></th></tr></thead><tbody>' + p.tracks.map(function (t, i) {
          return '<tr><td>' + (i + 1) + '</td><td><a href="' + e(t.link) + '"><b>' + e(t.title) + '</b></a></td><td>' + e(t.artist) + (t.year ? ' (' + t.year + ')' : '') + '</td><td><a class="ext" href="' + e(t.link) + '" title="Open">↗</a></td></tr>';
        }).join('') + '</tbody></table><p class="foot">' + e(H.music.note) + '</p>';
    }
    function render() {
      app.innerHTML = '<div class="sp"><nav class="side"><p class="logo">◉ Sporify</p>' +
        '<a href="#" data-pl="jukebox" class="' + (cur === 'jukebox' ? 'on' : '') + '">Home</a><a href="#" data-view="search">Search</a>' +
        '<p class="lh">Your Library</p><a href="#" data-pl="jukebox">Made For You</a><a href="#" data-pl="favorites">Liked Songs</a><a href="#" data-pl="radio">Radio</a>' +
        '<p class="lh">Playlists</p>' + lists.map(function (l) { return '<a href="#" data-pl="' + l.id + '" class="' + (cur === l.id ? 'on' : '') + '">' + e(l.title) + '</a>'; }).join('') +
        '<a href="#" data-pl="christmas" class="' + (cur === 'christmas' ? 'on' : '') + '">Christmas</a>' +
        '<a href="#" data-pl="jukebox" class="' + (cur === 'jukebox' ? 'on' : '') + '">Public Domain Jukebox</a></nav>' +
        '<main class="mn">' + main() + '</main>' +
        '<footer class="player"><div class="np"><b class="nt">Nothing playing</b><span class="na">Pick a tune from the jukebox</span></div>' +
        '<div class="ctl"><button data-prev aria-label="Previous">⏮</button><button class="pp" data-pp aria-label="Play or pause">▶</button><button data-next aria-label="Next">⏭</button></div>' +
        '<div class="vol">🔊 <span class="vb"><i></i></span></div></footer></div>';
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
      app.querySelectorAll('[data-pl]').forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); cur = a.getAttribute('data-pl'); render(); }; });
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
    render();
    self._stop = function () { JUKEBOX.stop(); };
  },
  destroy: function () { if (this._stop) this._stop(); }
});
