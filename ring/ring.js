/* the mycelial ring: a webring banner for other people's sites.
   Paste this where the banner should appear:
     <script src="https://myceliation.github.io/ring/ring.js" data-style="classic" async></script>
   data-style can be "classic" (the default table banner), "mini" (one line) or "text" (plain links).
   No tracking, no requests except the 88x31 image: it only draws links. License: Viral Public License. */
(function () {
  var HOME = 'https://myceliation.github.io/';
  function build(style, opts) {
    opts = opts || {};
    var base = opts.base || HOME + 'ring/', img = opts.img || HOME + 'img/ring-88x31.svg';
    var here = encodeURIComponent(opts.here || location.href);
    function go(dir) { return base + '?go=' + dir + '&amp;from=' + here; }
    var a = 'color:#e8c35a;text-decoration:underline';
    if (style === 'text') {
      return '<p class="mycring" style="text-align:center">' +
        '<a href="' + go('prev') + '">&larr; prev</a> &middot; <a href="' + base + '">the mycelial ring</a> &middot; ' +
        '<a href="' + go('random') + '">random</a> &middot; <a href="' + go('next') + '">next &rarr;</a></p>';
    }
    if (style === 'mini') {
      return '<span class="mycring" role="navigation" aria-label="the mycelial ring" style="display:inline-flex;gap:.6em;align-items:center;padding:.2em .7em;' +
        'border:1px solid #c9a676;background:#14120e;color:#f4f1ea;font:12px/1.5 Verdana,Geneva,sans-serif">' +
        '<a style="' + a + '" href="' + go('prev') + '" title="previous site">&laquo;</a>' +
        '<a style="' + a + ';font-weight:bold;text-decoration:none" href="' + base + '">&#8280; the mycelial ring</a>' +
        '<a style="' + a + '" href="' + go('random') + '" title="random site">?</a>' +
        '<a style="' + a + '" href="' + go('next') + '" title="next site">&raquo;</a></span>';
    }
    return '<table class="mycring" role="navigation" aria-label="the mycelial ring" style="margin:1em auto;border:3px ridge #9a8f74;background:#14120e;color:#f4f1ea;' +
      'font:12px/1.5 Verdana,Geneva,sans-serif;border-collapse:separate;border-spacing:0">' +
      '<tr><td rowspan="2" style="padding:6px;border-right:1px solid #5a5040;vertical-align:middle"><a href="' + base + '">' +
      '<img src="' + img + '" width="88" height="31" alt="the mycelial ring" style="display:block;border:0"></a></td>' +
      '<td style="padding:5px 12px 1px;text-align:center">This site is a member of<br><a href="' + base + '" style="' + a + ';font-weight:bold;text-decoration:none">the mycelial ring</a></td></tr>' +
      '<tr><td style="padding:1px 12px 6px;text-align:center;font-family:\'Courier New\',monospace;white-space:nowrap">' +
      '[ <a style="' + a + '" href="' + go('prev') + '">&lt;&lt; Prev</a> | <a style="' + a + '" href="' + go('random') + '">Random</a> | ' +
      '<a style="' + a + '" href="' + base + '">List</a> | <a style="' + a + '" href="' + go('next') + '">Next &gt;&gt;</a> ]</td></tr>' +
      '<tr><td colspan="2" style="font-size:10px;text-align:center;padding:2px 8px;border-top:1px solid #5a5040;color:#9a8f74">' +
      'hand-made sites that document, preserve or decompose something &middot; <a style="color:#9a8f74" href="' + base + '#join">join</a></td></tr></table>';
  }
  window.MYCRING = { build: build };
  var s = document.currentScript;
  if (!s || s.hasAttribute('data-manual')) return;
  var box = document.createElement('div');
  box.innerHTML = build(s.getAttribute('data-style') || 'classic');
  if (s.parentNode && s.parentNode !== document.head) s.parentNode.insertBefore(box.firstChild, s);
  else document.body.appendChild(box.firstChild);
})();
