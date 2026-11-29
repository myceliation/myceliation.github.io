/* sidenotes: the index as a long-form essay, after the style of Gwern.net.
   Register: careful first-person essay prose with explicit uncertainty. Each work gets an
   estimative confidence word from Sherman Kent's and Kesselman's scales, a sidenote, a
   link icon and a hover popup. Dates and status lead; claims are hedged, not inflated. */
MYC.register('gwern', {
  label: 'sidenotes',
  title: 'Sidenotes',
  docTitle: 'Myceliation · sidenotes',
  render: function (app, H, M) {
    var e = M.esc, self = this;
    var CONF = { live: 'highly likely', archived: 'certain', building: 'possible', planned: 'unlikely', workshop: 'remote' };
    var mode = M.store.get('gwern.mode', 'auto');
    function icon(url) {
      if (!url) return '';
      var h = M.host(url), t = '';
      if (/github\.(com|io)$/.test(h)) t = /\.io$/.test(h) ? '' : 'GH';
      else if (/archive\.org$/.test(h)) t = 'IA';
      else if (/wiki(pedia|media)\.org$/.test(h)) t = 'W';
      else if (/openstreetmap/.test(h)) t = 'OSM';
      else if (/gutenberg/.test(h)) t = 'PG';
      else if (/x\.com$/.test(h)) t = '𝕏';
      else if (/substack/.test(h)) t = 'SS';
      else if (/instagram/.test(h)) t = 'IG';
      else if (/workers\.dev$/.test(h)) t = 'CF';
      else if (/netlify/.test(h)) t = 'N';
      else if (/inaturalist/.test(h)) t = 'iNat';
      return t ? '<span class="li">' + t + '</span>' : '';
    }
    function link(it) {
      if (!it.url) return '<b>' + e(it.title) + '</b>';
      return '<a href="' + e(M.dead(it.url) ? M.wayback(it.url) : it.url) + '" data-pop="' + e(it.id) + '">' + e(it.title) + '</a>' + icon(it.url);
    }
    var byId = {};
    M.items().forEach(function (it) { byId[it.id] = it; });

    var nWorks = H.works.length, nLive = H.works.filter(function (w) { return w.status === 'live'; }).length;
    var secs = H.phyla.map(function (ph, i) {
      var ws = H.works.filter(function (w) { return w.phylum === ph.id; });
      if (!ws.length) return '';
      return '<section><h2 id="' + ph.key + '"><a href="#' + ph.key + '" class="hl">¶</a>' + e(ph.name) + '</h2><p class="secab">' + e(ph.blurb) + '</p>' +
        ws.map(function (w) {
          var it = byId[w.id];
          return '<div class="ent"><p>' + link(it) + ' (' + w.year + '; ' + e(w.kind) + ') ' + e(w.blurb) + '</p>' +
            '<aside class="sn"><span class="tag">status: ' + e(w.status) + '; confidence: <i>' + CONF[w.status] + '</i></span>' +
            (w.more ? ' ' + e(w.more) : '') + (w.repo ? ' Source: ' + M.a(w.repo, 'repository') + '.' : '') + '</aside></div>';
        }).join('') + '</section>';
    }).join('');

    app.innerHTML =
      '<div class="gw mode-' + mode + '"><div class="modes">' + ['auto', 'light', 'dark'].map(function (m) {
        return '<button data-mode="' + m + '"' + (m === mode ? ' class="on"' : '') + '>' + m + '</button>';
      }).join('') + '</div>' +
      '<header><h1>Myceliation</h1><p class="desc">An annotated index of maps, archives, databases, tools and writing about what is left over, ' +
      'with an estimate of how likely each one is to still be there when you look.</p>' +
      '<p class="meta"><span>created: 28 Nov 2026</span> · <span>modified: ' + e(M.date(H.site.updated)) + '</span> · ' +
      '<span>status: <i>in progress</i></span> · <span>confidence: <i>likely</i></span> · <span>importance: 6</span></p></header>' +
      '<div class="abstract"><p>This page lists ' + nWorks + ' works, ' + nLive + ' of them live, and ' + H.links.length + ' outside sources they depend on. ' +
      'Each entry gives a year, a kind, a one-line description and, in the margin, a confidence that the work exists in the form described, ' +
      'using the estimative words <i>certain</i>, <i>highly likely</i>, <i>possible</i>, <i>unlikely</i> and <i>remote</i>. ' +
      'Archived work is certain because it no longer changes. Unpublished work is remote because nobody else can check it yet.</p></div>' +
      '<div class="body"><p class="first"><span class="dc">T</span>he works below share a subject more than a method. Most of them document something that has stopped being maintained: a building, an image, a text, a video with no viewers, a plant no one picks. ' +
      'I group them by subject, not by date.' +
      '<span class="fnref"><a href="#fn1" id="fr1">1</a></span> All of it is under the <a href="LICENSE">Viral Public License</a>, so anything here can be copied, changed and republished, provided the copy carries the same license.</p>' +
      secs +
      '<section><h2 id="links"><a href="#links" class="hl">¶</a>External links</h2><ul class="ext">' + H.links.map(function (l) {
        var it = byId['link-' + M.slug(l.title)];
        return '<li>' + link(it) + ': ' + e(l.blurb) + '</li>';
      }).join('') + '</ul></section>' +
      '<section><h2 id="elsewhere"><a href="#elsewhere" class="hl">¶</a>Elsewhere</h2><ul class="ext">' + H.elsewhere.map(function (x) {
        var it = byId['me-' + M.slug(x.title + ' ' + x.handle)];
        return '<li>' + link(it) + ' (' + e(x.handle) + ')</li>';
      }).join('') + '</ul></section>' +
      '<section><h2 id="backlinks"><a href="#backlinks" class="hl">¶</a>Backlinks</h2><ul class="ext">' + H.ring.members.filter(function (m) { return m.url !== H.site.url; }).map(function (m) {
        return '<li>' + M.a(m.url, m.title) + ' (via <a href="ring/">the mycelial ring</a>)</li>';
      }).join('') + '</ul></section>' +
      '<section><h2 id="footnotes"><a href="#footnotes" class="hl">¶</a>Footnotes</h2><ol class="fns">' +
      '<li id="fn1">The subjects follow six clusters of interest: systems and collapse; nature and deep time; myth and mind; material and practical; edge and weird; cosmos and information. ' +
      'They overlap; a work goes under the one it would be most embarrassing to leave out of. <a href="#fr1">↩</a></li></ol></section>' +
      '<section class="colophon"><p>Comments, corrections and dead links: ' + (H.site.contact.email ? '<a href="mailto:' + e(H.site.contact.email) + '">' + e(H.site.contact.email) + '</a>, or ' : '') +
      '<a href="' + e(M.issueUrl('[sidenotes] ', '')) + '">open an issue</a>. Download the data as ' + M.exportButtons(', ') + '.</p><p class="end">⁂</p></section>' +
      '</div><div class="pop" hidden></div></div>';

    var root = app.querySelector('.gw'), pop = app.querySelector('.pop'), timer, hideT;
    app.querySelectorAll('[data-mode]').forEach(function (b) {
      b.onclick = function () {
        mode = b.getAttribute('data-mode'); M.store.set('gwern.mode', mode);
        root.className = 'gw mode-' + mode;
        app.querySelectorAll('[data-mode]').forEach(function (x) { x.classList.toggle('on', x === b); });
      };
    });
    function showPop(a) {
      var it = byId[a.getAttribute('data-pop')];
      if (!it) return;
      pop.innerHTML = '<p class="pt">' + e(it.title) + icon(it.url) + '</p><p class="pu">' + e(it.url || '') + '</p><p>' + e(it.blurb || '') + '</p>' +
        (it.more ? '<p>' + e(it.more) + '</p>' : '') + (it.tags && it.tags.length ? '<p class="ptags">' + it.tags.map(e).join(', ') + '</p>' : '') +
        (it.url ? '<p class="parch"><a href="' + e(M.wayback(it.url)) + '">archived copies</a></p>' : '');
      pop.hidden = false;
      var r = a.getBoundingClientRect(), pw = Math.min(380, window.innerWidth - 20);
      pop.style.width = pw + 'px';
      var left = Math.min(window.innerWidth - pw - 10, Math.max(10, r.left));
      var top = r.bottom + 6;
      if (top + pop.offsetHeight > window.innerHeight - 10) top = Math.max(10, r.top - pop.offsetHeight - 6);
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
    }
    if (window.matchMedia('(hover: hover)').matches) {
      app.addEventListener('mouseover', function (ev) {
        var a = ev.target.closest('[data-pop]');
        if (a) { clearTimeout(hideT); clearTimeout(timer); timer = setTimeout(function () { showPop(a); }, 350); }
        else if (ev.target.closest('.pop')) clearTimeout(hideT);
      });
      app.addEventListener('mouseout', function (ev) {
        if (ev.target.closest('[data-pop]') || ev.target.closest('.pop')) { clearTimeout(timer); hideT = setTimeout(function () { pop.hidden = true; }, 300); }
      });
    }
    self._hide = function () { clearTimeout(timer); clearTimeout(hideT); };
  },
  destroy: function () { if (this._hide) this._hide(); }
});
