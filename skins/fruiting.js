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
      '<p class="msg">The visitor who has passed through every chamber of this house will have found, without seeking it, the fruiting body. It is the only part of the plant that shows above ground; the rest lies beneath, as it did before you came.</p>' +
      '<pre class="cap">' + e(H.banners.mushroom) + '</pre>' +
      '<h1>The spore print</h1><p class="sub">To take a spore print, the cap is laid gills downward upon paper and covered for a night. The spores fall in lines that follow the gills. Here every address on the site has been let fall in the same manner; each line may be followed.</p>' +
      '<div class="print" aria-label="Spore print of all links">' + gills + '<div class="stipe">' + n + '</div></div>' +
      '<h2>Specimens collected</h2><ul class="eggs">' + Object.keys(M.EGGS).map(function (k) {
        return '<li class="' + (eggs[k] ? 'got' : '') + '">' + (eggs[k] ? '● ' + e(M.EGGS[k]) : '○ ' + e(M.EGGS[k].replace(/[a-z]/gi, function (c, i) { return i % 3 ? '·' : c; }))) + '</li>';
      }).join('') + '</ul>' +
      '<p class="sub">' + Object.keys(eggs).length + ' of ' + Object.keys(M.EGGS).length + ' specimens. The collection is kept in this browser only, and is lost with it.</p>' +
      '<p class="sub"><a href="#" data-reset>Discard the collection and begin again</a> · <a href="#" data-view="plain">Return to the surface</a></p></div>';
    app.querySelector('[data-reset]').onclick = function (ev) {
      ev.preventDefault();
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('myc.') === 0) localStorage.removeItem(k); }); } catch (x) {}
      M.toast('Composted. The fruiting body is gone until you find it again.', 4000);
      setTimeout(function () { M.setView('plain'); }, 800);
    };
  }
});
