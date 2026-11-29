/* fruiting body: the hidden view. Unlocked by visiting every other view. A spore print of the whole list. */
MYC.register('fruiting', {
  label: 'fruiting body',
  title: 'Fruiting body',
  hidden: true,
  docTitle: 'myceliation · fruiting body',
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
      '<p class="msg">You have seen every view. The network was here the whole time; this is only the part that shows above ground.</p>' +
      '<pre class="cap">' + e(H.banners.mushroom) + '</pre>' +
      '<h1>spore print</h1><p class="sub">Every address on the site, laid out the way a cap drops its spores on paper. Each line is a link.</p>' +
      '<div class="print" aria-label="Spore print of all links">' + gills + '<div class="stipe">' + n + '</div></div>' +
      '<h2>Eggs found</h2><ul class="eggs">' + Object.keys(M.EGGS).map(function (k) {
        return '<li class="' + (eggs[k] ? 'got' : '') + '">' + (eggs[k] ? '● ' + e(M.EGGS[k]) : '○ ' + e(M.EGGS[k].replace(/[a-z]/gi, function (c, i) { return i % 3 ? '·' : c; }))) + '</li>';
      }).join('') + '</ul>' +
      '<p class="sub">' + Object.keys(eggs).length + ' of ' + Object.keys(M.EGGS).length + '. Progress lives in this browser only.</p>' +
      '<p class="sub"><a href="#" data-reset>Forget everything (reset views, eggs and counters)</a> · <a href="#" data-view="plain">return to the surface</a></p></div>';
    app.querySelector('[data-reset]').onclick = function (ev) {
      ev.preventDefault();
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('myc.') === 0) localStorage.removeItem(k); }); } catch (x) {}
      M.toast('Composted. The fruiting body is gone until you find it again.', 4000);
      setTimeout(function () { M.setView('plain'); }, 800);
    };
  }
});
