/* network: the list as a mycelium on agar. Nodes darken with the number of links (after CODEX). */
MYC.register('graph', {
  label: 'network',
  title: 'Network',
  docTitle: 'myceliation · network',
  render: function (app, H, M) {
    var e = M.esc, self = this;
    app.innerHTML = '<div class="gx"><canvas aria-label="Network of works, links and tags. Use the list view for the same information as text."></canvas>' +
      '<div class="gtools"><input class="gq" placeholder="highlight…" aria-label="Highlight nodes"> <button data-z="1.25" aria-label="Zoom in">+</button><button data-z="0.8" aria-label="Zoom out">−</button>' +
      '<button data-reset>reset</button> <label><input type="checkbox" class="gl" checked> links out</label> <label><input type="checkbox" class="gw" checked> workshop</label></div>' +
      '<aside class="gcard" hidden></aside>' +
      '<div class="glegend"><b>Fig. 1.</b> Works (large), outside sources (medium) and shared tags (small), joined to six subjects. Shade is proportional to the number of connections; pale nodes have few. Drag to move; scroll or pinch to zoom; select a node for details. <a href="#" data-view="plain">The same data as a list.</a></div></div>';
    var cv = app.querySelector('canvas'), ctx = cv.getContext('2d'), card = app.querySelector('.gcard');
    var W, Hh, dpr = window.devicePixelRatio || 1;
    var view = { x: 0, y: 0, k: 1 };
    var nodes = [], edges = [], byId = {}, hover = null, sel = null, query = '';
    var showLinks = true, showWork = true, alpha = 1, t0 = performance.now(), raf;

    function build() {
      nodes = []; edges = []; byId = {};
      function add(n) { n.x = (Math.random() - .5) * 400; n.y = (Math.random() - .5) * 400; n.vx = 0; n.vy = 0; n.deg = 0; nodes.push(n); byId[n.id] = n; return n; }
      function link(a, b) { edges.push({ a: a, b: b }); a.deg++; b.deg++; }
      var root = add({ id: 'root', kind: 'root', label: 'myceliation', r: 11 });
      H.phyla.forEach(function (ph) { link(root, add({ id: 'ph' + ph.id, kind: 'phylum', label: ph.name, r: 8, ph: ph })); });
      var counts = {};
      M.tagCounts().forEach(function (t) { counts[t.tag] = t.n; });
      M.items().forEach(function (it) {
        if (it.type === 'link' && !showLinks) return;
        if (it.status === 'workshop' && !showWork) return;
        var n = add({ id: it.id, kind: it.type, label: it.title, r: it.type === 'work' ? (it.status === 'live' ? 7 : 5.5) : 3.5, it: it });
        link(n, byId['ph' + it.phylum]);
        (it.tags || []).forEach(function (t) {
          if (counts[t] < 2) return;
          var tid = 'tag:' + t;
          var tn = byId[tid] || add({ id: tid, kind: 'tag', label: t, r: 2.2 });
          link(n, tn);
        });
      });
      nodes = nodes.filter(function (n) { return n.kind !== 'tag' || n.deg > 1; });
      var keep = {}; nodes.forEach(function (n) { keep[n.id] = 1; });
      edges = edges.filter(function (ed) { return keep[ed.a.id] && keep[ed.b.id]; });
      var maxd = 1; nodes.forEach(function (n) { if (n.deg > maxd) maxd = n.deg; });
      nodes.forEach(function (n) { n.dark = Math.pow(n.deg / maxd, .45); });
      var q = [root], seen = { root: 0 }; root.depth = 0;
      while (q.length) {
        var c = q.shift();
        edges.forEach(function (ed) {
          var o = ed.a === c ? ed.b : ed.b === c ? ed.a : null;
          if (o && seen[o.id] === undefined) { seen[o.id] = c.depth + 1; o.depth = c.depth + 1; q.push(o); }
        });
      }
      root.fx = 0; root.fy = 0;
      alpha = 1; t0 = performance.now();
    }

    function size() {
      var r = app.querySelector('.gx').getBoundingClientRect();
      W = r.width; Hh = Math.max(360, window.innerHeight - r.top);
      cv.width = W * dpr; cv.height = Hh * dpr; cv.style.width = W + 'px'; cv.style.height = Hh + 'px';
      if (!view.init) { view.x = W / 2; view.y = Hh / 2; view.k = Math.min(1, W / 900); view.init = true; }
    }

    function tick() {
      if (alpha > .01) {
        for (var i = 0; i < nodes.length; i++) {
          var a = nodes[i];
          for (var j = i + 1; j < nodes.length; j++) {
            var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + .01;
            if (d2 > 90000) continue;
            var f = 900 / d2 * alpha;
            a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
          }
        }
        edges.forEach(function (ed) {
          var a = ed.a, b = ed.b, dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          var len = (a.kind === 'phylum' || b.kind === 'phylum') ? 120 : 55;
          if (a.kind === 'root' || b.kind === 'root') len = 140;
          var f = (d - len) / d * .03 * alpha;
          a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
        });
        nodes.forEach(function (n) {
          if (n === dragN) return;
          n.vx -= n.x * .002 * alpha; n.vy -= n.y * .002 * alpha;
          n.vx *= .82; n.vy *= .82;
          if (n.fx !== undefined) { n.x = n.fx; n.y = n.fy; n.vx = n.vy = 0; return; }
          n.x += Math.max(-20, Math.min(20, n.vx)); n.y += Math.max(-20, Math.min(20, n.vy));
        });
        alpha *= .992;
      }
      draw();
      raf = requestAnimationFrame(tick);
    }

    function col(n, a) {
      var l = 86 - n.dark * 70;
      if (n.kind === 'tag') return 'hsla(30,25%,' + Math.min(80, l + 6) + '%,' + a + ')';
      if (n.kind === 'link') return 'hsla(95,25%,' + l + '%,' + a + ')';
      return 'hsla(28,40%,' + l + '%,' + a + ')';
    }
    function match(n) { return query && n.label.toLowerCase().indexOf(query) >= 0; }
    function neighbors(n) { var s = {}; edges.forEach(function (ed) { if (ed.a === n) s[ed.b.id] = 1; if (ed.b === n) s[ed.a.id] = 1; }); return s; }

    function draw() {
      var grow = Math.min(1, (performance.now() - t0) / 2600);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, Hh);
      ctx.translate(view.x, view.y); ctx.scale(view.k, view.k);
      var focus = hover || sel, nb = focus ? neighbors(focus) : null;
      edges.forEach(function (ed) {
        var d = Math.max(ed.a.depth || 0, ed.b.depth || 0) / 3;
        var p = Math.max(0, Math.min(1, grow * 1.6 - d * .6));
        if (p <= 0) return;
        var on = focus && (ed.a === focus || ed.b === focus);
        var a = ed.a, b = ed.b, mx = (a.x + b.x) / 2 + (a.y - b.y) * .12, my = (a.y + b.y) / 2 + (b.x - a.x) * .12;
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        if (p >= 1) ctx.quadraticCurveTo(mx, my, b.x, b.y);
        else { var qx = a.x + (mx - a.x) * p, qy = a.y + (my - a.y) * p, ex = (1 - p) * (1 - p) * a.x + 2 * (1 - p) * p * mx + p * p * b.x, ey = (1 - p) * (1 - p) * a.y + 2 * (1 - p) * p * my + p * p * b.y; ctx.quadraticCurveTo(qx, qy, ex, ey); }
        ctx.strokeStyle = on ? 'rgba(90,50,20,.85)' : focus ? 'rgba(120,95,60,.08)' : 'rgba(120,95,60,.22)';
        ctx.lineWidth = (on ? 1.4 : .7) / Math.sqrt(view.k);
        ctx.stroke();
      });
      nodes.forEach(function (n) {
        var dim = focus && n !== focus && !nb[n.id];
        var vis = Math.max(0, Math.min(1, grow * 1.6 - (n.depth || 0) / 3 * .6));
        if (vis <= 0) return;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * vis, 0, Math.PI * 2);
        ctx.fillStyle = col(n, dim ? .18 : 1); ctx.fill();
        if (match(n) || n === sel) { ctx.lineWidth = 2 / view.k; ctx.strokeStyle = '#b3401f'; ctx.stroke(); }
        var showLabel = n.kind === 'root' || n.kind === 'phylum' || n === focus || (nb && nb[n.id]) || match(n) || (n.kind === 'work' && view.k > .55) || view.k > 1.8;
        if (showLabel && !dim) {
          ctx.font = (n.kind === 'phylum' || n.kind === 'root' ? 'bold ' : '') + (n.kind === 'tag' ? 10 : 12) / Math.sqrt(view.k) + 'px ui-monospace, Menlo, Consolas, monospace';
          ctx.fillStyle = n.kind === 'tag' ? 'rgba(90,70,45,.85)' : '#2a1d10';
          ctx.fillText(n.kind === 'tag' ? '#' + n.label : n.label, n.x + n.r + 3, n.y + 4);
        }
      });
    }

    function fit() {
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      nodes.forEach(function (n) { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); });
      var k = Math.min((W - 60) / (x1 - x0 + 160), (Hh - 60) / (y1 - y0 + 40), 1.4);
      view.k = k; view.x = W / 2 - (x0 + x1) / 2 * k; view.y = Hh / 2 - (y0 + y1) / 2 * k;
    }
    function toWorld(cx, cy) { return { x: (cx - view.x) / view.k, y: (cy - view.y) / view.k }; }
    function hit(cx, cy) {
      var p = toWorld(cx, cy), best = null, bd = Infinity;
      nodes.forEach(function (n) { var d = Math.hypot(n.x - p.x, n.y - p.y); if (d < Math.max(n.r + 4, 9 / view.k) && d < bd) { bd = d; best = n; } });
      return best;
    }
    function show(n) {
      sel = n;
      if (!n) { card.hidden = true; return; }
      var html = '<button class="x" aria-label="Close">×</button>';
      if (n.it) {
        var it = n.it;
        html += '<p class="k">' + e(it.type === 'work' ? it.kind + ' · ' + it.status : it.type) + '</p><h3>' + M.a(it.url, it.title) + '</h3><p>' + e(it.blurb) + '</p>' +
          (it.more ? '<p class="more">' + e(it.more) + '</p>' : '') + '<p class="k">' + n.deg + ' thread' + (n.deg === 1 ? '' : 's') + '</p>' +
          (it.url ? '<p>' + M.a(it.url, 'open →') + ' · <a href="' + e(M.wayback(it.url)) + '">wayback</a></p>' : '');
      } else if (n.ph) {
        html += '<p class="k">subject</p><h3>' + e(n.ph.name) + '</h3><p>' + e(n.ph.blurb) + '</p><p class="k">' + n.deg + ' threads</p>';
      } else if (n.kind === 'tag') {
        var its = M.items().filter(function (it) { return (it.tags || []).indexOf(n.label) >= 0; });
        html += '<p class="k">tag</p><h3>#' + e(n.label) + '</h3><ul>' + its.map(function (it) { return '<li>' + M.a(it.url, it.title) + '</li>'; }).join('') + '</ul>';
      } else {
        html += '<p class="k">root</p><h3>myceliation</h3><p>' + e(H.site.tagline) + '</p>';
      }
      card.innerHTML = html; card.hidden = false;
      card.querySelector('.x').onclick = function () { show(null); };
    }

    var dragN = null, panning = null, moved = false, pts = {};
    cv.addEventListener('pointerdown', function (ev) {
      cv.setPointerCapture(ev.pointerId);
      pts[ev.pointerId] = { x: ev.offsetX, y: ev.offsetY };
      moved = false;
      if (Object.keys(pts).length > 1) { dragN = null; panning = null; return; }
      var n = hit(ev.offsetX, ev.offsetY);
      if (n && n.kind !== 'root') { dragN = n; alpha = Math.max(alpha, .3); }
      else panning = { x: ev.offsetX, y: ev.offsetY, vx: view.x, vy: view.y };
    });
    cv.addEventListener('pointermove', function (ev) {
      var ids = Object.keys(pts);
      if (ids.length === 2 && pts[ev.pointerId]) {
        var o = pts[ids[0]], p = pts[ids[1]], d0 = Math.hypot(o.x - p.x, o.y - p.y);
        pts[ev.pointerId] = { x: ev.offsetX, y: ev.offsetY };
        o = pts[ids[0]]; p = pts[ids[1]];
        var d1 = Math.hypot(o.x - p.x, o.y - p.y);
        if (d0 > 0) zoom(d1 / d0, (o.x + p.x) / 2, (o.y + p.y) / 2);
        moved = true; return;
      }
      if (pts[ev.pointerId]) pts[ev.pointerId] = { x: ev.offsetX, y: ev.offsetY };
      if (dragN) { var w = toWorld(ev.offsetX, ev.offsetY); dragN.x = w.x; dragN.y = w.y; dragN.vx = dragN.vy = 0; moved = true; alpha = Math.max(alpha, .2); return; }
      if (panning) { view.x = panning.vx + ev.offsetX - panning.x; view.y = panning.vy + ev.offsetY - panning.y; if (Math.abs(ev.offsetX - panning.x) + Math.abs(ev.offsetY - panning.y) > 3) moved = true; return; }
      var h = hit(ev.offsetX, ev.offsetY);
      if (h !== hover) { hover = h; cv.style.cursor = h ? 'pointer' : 'grab'; }
    });
    function up(ev) {
      delete pts[ev.pointerId];
      if (!moved) show(hit(ev.offsetX, ev.offsetY));
      dragN = null; panning = null;
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', function (ev) { delete pts[ev.pointerId]; dragN = null; panning = null; });
    cv.addEventListener('pointerleave', function () { hover = null; });
    function zoom(f, cx, cy) {
      var nk = Math.max(.25, Math.min(5, view.k * f));
      view.x = cx - (cx - view.x) * nk / view.k; view.y = cy - (cy - view.y) * nk / view.k; view.k = nk;
    }
    cv.addEventListener('wheel', function (ev) { ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.12 : 1 / 1.12, ev.offsetX, ev.offsetY); }, { passive: false });
    app.querySelectorAll('[data-z]').forEach(function (b) { b.onclick = function () { zoom(+b.getAttribute('data-z'), W / 2, Hh / 2); }; });
    app.querySelector('[data-reset]').onclick = function () { fit(); show(null); };
    app.querySelector('.gq').oninput = function (ev) { query = ev.target.value.toLowerCase().trim(); };
    app.querySelector('.gl').onchange = function (ev) { showLinks = ev.target.checked; build(); };
    app.querySelector('.gw').onchange = function (ev) { showWork = ev.target.checked; build(); };
    this._resize = function () { size(); };
    window.addEventListener('resize', this._resize);
    size(); build();
    for (var i = 0; i < 120; i++) { alpha = 1; (function pre() {
      for (var a = 0; a < nodes.length; a++) for (var b = a + 1; b < nodes.length; b++) {
        var A = nodes[a], B = nodes[b], dx = A.x - B.x, dy = A.y - B.y, d2 = dx * dx + dy * dy + .01;
        if (d2 > 90000) continue; var f = 900 / d2; A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f;
      }
      edges.forEach(function (ed) { var A = ed.a, B = ed.b, dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var len = (A.kind === 'phylum' || B.kind === 'phylum') ? 120 : 55; if (A.kind === 'root' || B.kind === 'root') len = 140;
        var f = (d - len) / d * .03; A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f; });
      nodes.forEach(function (n) { n.vx -= n.x * .002; n.vy -= n.y * .002; n.vx *= .82; n.vy *= .82;
        if (n.fx !== undefined) { n.x = n.fx; n.y = n.fy; return; } n.x += Math.max(-20, Math.min(20, n.vx)); n.y += Math.max(-20, Math.min(20, n.vy)); });
    })(); }
    fit();
    alpha = .3; t0 = performance.now();
    raf = requestAnimationFrame(tick);
    self._stop = function () { cancelAnimationFrame(raf); };
  },
  destroy: function () { if (this._stop) this._stop(); if (this._resize) window.removeEventListener('resize', this._resize); }
});
