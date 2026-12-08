/* fruiting body: the hidden view. Unlocked by visiting every other view. A spore print of the whole list. License: VPL. */
var MYC_FRUITING = (function () {
  var live = null;
  function stop() {
    if (!live) return;
    live.dead = true;
    if (live.raf) cancelAnimationFrame(live.raf);
    window.removeEventListener('resize', live.onResize);
    live.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    live = null;
  }
  function start(app, M) {
    var st = live = { nodes: [], dead: false, raf: 0 };
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function add(tag, cls, parent) { var n = document.createElement(tag); n.className = cls; (parent || document.body).appendChild(n); if (!parent) st.nodes.push(n); return n; }
    /* painting */
    var back = add('canvas', 'fr-paint'); back.setAttribute('aria-hidden', 'true');
    function paintIt() {
      if (st.dead || !window.MYCASH) return;
      var vw = window.innerWidth || 800, vh = window.innerHeight || 600, h = 150, w = Math.max(90, Math.min(300, Math.round(h * vw / vh)));
      var src = window.MYCASH.paint(w, h, 1900);
      back.width = w; back.height = h; back.getContext('2d').drawImage(src, 0, 0);
    }
    if (window.MYCASH) paintIt();
    else {
      var sc = document.createElement('script'); sc.src = 'assets/paint-ash.js';
      sc.onload = paintIt; sc.onerror = function () { /* page shows normally without the painting */ };
      document.head.appendChild(sc); st.nodes.push(sc);
    }
    add('div', 'fr-vig').setAttribute('aria-hidden', 'true');
    /* drifting ash */
    var ash = add('canvas', 'fr-ash'); ash.setAttribute('aria-hidden', 'true');
    var ag = ash.getContext('2d'), parts = [], AW = 0, AH = 0;
    function sizeAsh() { AW = ash.width = window.innerWidth; AH = ash.height = window.innerHeight; }
    sizeAsh();
    var count = AW < 600 ? 45 : 90;
    for (var i = 0; i < count; i++) parts.push({ x: Math.random() * AW, y: Math.random() * AH, v: .15 + Math.random() * .45, s: Math.random() < .2 ? 2 : 1, p: Math.random() * 6.28, a: .12 + Math.random() * .28 });
    function drawAsh(move) {
      ag.clearRect(0, 0, AW, AH);
      parts.forEach(function (q) {
        if (move) { q.y += q.v; q.p += .01; q.x += Math.sin(q.p) * .3 + .08; if (q.y > AH) { q.y = -3; q.x = Math.random() * AW; } if (q.x > AW) q.x = 0; }
        ag.fillStyle = 'rgba(214,200,170,' + q.a + ')'; ag.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s);
      });
    }
    /* spore print */
    var print = app.querySelector('.print'), sp = null, sg, SW = 0, gillsN = 84, dep = 0;
    if (print) {
      sp = document.createElement('canvas'); sp.className = 'fr-spores'; sp.setAttribute('aria-hidden', 'true');
      print.insertBefore(sp, print.firstChild); sg = sp.getContext('2d');
      var sizeSp = function () { SW = sp.width = sp.height = Math.max(120, print.clientWidth || 300); sg.fillStyle = '#0b0a09'; sg.fillRect(0, 0, SW, SW); dep = 0; deposit(calm ? 9000 : 1500); };
      var deposit = function (k) {
        var c = SW / 2;
        for (var j = 0; j < k; j++) {
          var gi = Math.floor(Math.random() * gillsN), rr = (.1 + Math.pow(Math.random(), .7) * .88) * c;
          var ang = gi / gillsN * 6.2832 + (Math.random() + Math.random() - 1) * .018 * (1 + rr / c);
          sg.fillStyle = 'rgba(224,210,176,' + (.1 + Math.random() * .3) + ')';
          sg.fillRect(Math.round(c + Math.cos(ang) * rr), Math.round(c + Math.sin(ang) * rr), 1, 1);
        }
        dep += k;
      };
      sizeSp();
    }
    st.onResize = function () { sizeAsh(); if (sp) sizeSp(); paintIt(); };
    window.addEventListener('resize', st.onResize);
    if (calm) { drawAsh(false); return; }
    var last = 0;
    (function loop(t) {
      if (st.dead) return;
      st.raf = requestAnimationFrame(loop);
      if (t - last < 33) return;
      last = t;
      drawAsh(true);
      if (sp && dep < 60000) deposit(14);
    })(0);
  }
  return { start: start, stop: stop };
})();
MYC.register('fruiting', {
  label: 'fruiting body',
  title: 'Fruiting body',
  hidden: true,
  docTitle: 'myceliation · fruiting body',
  destroy: function () { MYC_FRUITING.stop(); },
  render: function (app, H, M) {
    var e = M.esc;
    M.egg('fruit');
    var items = M.items().filter(function (it) { return it.url; });
    var n = items.length;
    var gills = items.map(function (it, i) {
      var deg = i / n * 360;
      return '<a class="gill" href="' + e(it.url) + '" style="--r:' + deg.toFixed(2) + 'deg" title="' + e(it.blurb || '') + '"><span>' + e(it.title) + '</span></a>';
    }).join('');
    var eggs = M.store.get('eggs', {});
    app.innerHTML = '<div class="fb">' +
      '<p class="msg">The visitor who has passed through every chamber of this house will have found, without seeking it, the fruiting body. It is the only part of the plant that shows above ground; the rest lies beneath, as it did before you came.</p>' +
      '<pre class="cap">' + e(H.banners.mushroom) + '</pre>' +
      '<h1>The spore print</h1><p class="sub">To take a spore print, the cap is laid gills downward upon paper and covered for a night. The spores fall in lines that follow the gills. Here every address on the site has been let fall in the same manner; each line may be followed.</p>' +
      '<div class="print" aria-label="Spore print of all links">' + gills + '<div class="stipe">' + n + '</div></div>' +
      '<h2>Specimens collected</h2><ul class="eggs">' + Object.keys(M.EGGS).map(function (k) {
        return '<li class="' + (eggs[k] ? 'got' : '') + '">' + (eggs[k] ? '● ' + e(M.EGGS[k]) : '○ ' + e(M.EGGS[k].replace(/[a-z]/gi, function (c, i) { return i % 3 ? '·' : c; }))) + '</li>';
      }).join('') + '</ul>' +
      '<p class="sub">' + Object.keys(eggs).length + ' of ' + Object.keys(M.EGGS).length + ' specimens. The collection is kept in this browser only, and is lost with it.</p>' +
      '<p class="sub"><a href="#" data-reset>Discard the collection and begin again</a> · <a href="#" data-view="plain">Return to the surface</a></p></div>';
    MYC_FRUITING.stop();
    try { MYC_FRUITING.start(app, M); } catch (x) {}
    app.querySelector('[data-reset]').onclick = function (ev) {
      ev.preventDefault();
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('myc.') === 0) localStorage.removeItem(k); }); } catch (x) {}
      M.toast('Composted. The fruiting body is gone until you find it again.', 4000);
      setTimeout(function () { M.setView('plain'); }, 800);
    };
  }
});
