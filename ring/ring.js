/* the mycelial ring: a webring banner for other people's sites.
   Paste this where the banner should appear:
     <script src="https://myceliation.github.io/ring/ring.js" data-style="soil" async></script>
   data-style picks the look. Each one copies an era of web design:
     soil (default), classic, 88x31, aero, terminal, plain, wiki, tube, mini, text.
   An unknown value gives the default. Every style has the same links: previous, random, next.
   No tracking, no requests except the 88x31 image in "classic": it only draws links.
   The styles are scoped to classes that start with "myc-ring-" and are added once.
   License: Viral Public License. */
(function () {
  var HOME = 'https://myceliation.github.io/';
  var STYLES = ['soil', 'classic', '88x31', 'aero', 'terminal', 'plain', 'wiki', 'tube', 'mini', 'text'];
  var DEFAULT = 'soil';

  /* A small seamless soil tile, drawn once on a tiny canvas with a fixed seed. */
  function soilTile() {
    try {
      var N = 48, c = document.createElement('canvas');
      c.width = c.height = N;
      var ctx = c.getContext('2d');
      if (!ctx) return '';
      var seed = 0x6d79636f;
      var rnd = function () {
        seed = (seed + 0x6D2B79F5) | 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      var img = ctx.createImageData(N, N), b = img.data;
      var put = function (x, y, hex) {
        x = ((x % N) + N) % N; y = ((y % N) + N) % N;
        var i = (y * N + x) * 4;
        b[i] = (hex >> 16) & 255; b[i + 1] = (hex >> 8) & 255; b[i + 2] = hex & 255; b[i + 3] = 255;
      };
      var loam = [0x2a1c11, 0x2a1c11, 0x2f2014, 0x241810, 0x33231a];
      var x, y, i, k, n;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) put(x, y, loam[Math.floor(rnd() * loam.length)]);
      for (i = 0; i < 20; i++) {              /* crumbs: lumps with a shadow underneath */
        var cx = Math.floor(rnd() * N), cy = Math.floor(rnd() * N), w = 2 + Math.floor(rnd() * 3), h = 1 + Math.floor(rnd() * 2);
        var col = rnd() < .5 ? 0x3b2a1b : 0x453120;
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) put(cx + x, cy + y, col);
        for (x = 0; x < w; x++) put(cx + x + 1, cy + h, 0x1a110a);
      }
      for (i = 0; i < 26; i++) put(Math.floor(rnd() * N), Math.floor(rnd() * N), 0x5e4e3c);   /* grit */
      for (i = 0; i < 7; i++) put(Math.floor(rnd() * N), Math.floor(rnd() * N), 0x6b5b47);
      var walk = function (len, hex, keep, wob) {
        var px = rnd() * N, py = rnd() * N, a = rnd() * 6.28;
        for (k = 0; k < len; k++) {
          a += (rnd() - .5) * wob;
          px += Math.cos(a); py += Math.sin(a);
          if (rnd() < keep) put(Math.round(px), Math.round(py), hex);
        }
      };
      for (n = 0; n < 6; n++) walk(10 + Math.floor(rnd() * 8), 0x5a4128, 1, .9);        /* root hairs */
      for (n = 0; n < 4; n++) walk(14 + Math.floor(rnd() * 12), 0x655c47, .9, .7);      /* hyphae */
      ctx.putImageData(img, 0, 0);
      return c.toDataURL('image/png');
    } catch (e) { return ''; }
  }

  function css() {
    var t = soilTile();
    var soilBg = t ? 'background:#2a1c11 url("' + t + '") 0 0/96px 96px repeat;image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:pixelated;' : 'background:#2a1c11;';
    var R = '.myc-ring{all:initial;display:block;box-sizing:border-box;max-width:100%;margin:1em auto;font:12px/1.5 Verdana,Geneva,sans-serif;text-align:center}' +
      '.myc-ring *{box-sizing:border-box}' +
      '.myc-ring a{cursor:pointer}';
    /* soil */
    R += '.myc-ring-soil{max-width:26em;padding:8px 12px;border:3px ridge #7a5a35;color:#f3ead8;text-shadow:0 1px 0 #1a110a,0 0 3px #1a110a;' + soilBg + '}' +
      '.myc-ring-soil .myc-ring-t{font-weight:bold;letter-spacing:.08em;display:block}' +
      '.myc-ring-soil a.myc-ring-a{color:#ffe3a0;text-decoration:underline}' +
      '.myc-ring-soil .myc-ring-t a.myc-ring-a{text-decoration:none;color:#f3ead8}' +
      '.myc-ring-soil .myc-ring-n{display:block;margin:2px 0;font-family:"Courier New",monospace}' +
      '.myc-ring-soil .myc-ring-s{display:block;font-size:10px;color:#f3ead8}';
    /* 88x31 buttons */
    R += '.myc-ring-b88{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;max-width:100%}' +
      '.myc-ring-b88 a.myc-ring-a{display:flex;flex-direction:column;align-items:center;justify-content:center;width:88px;height:31px;overflow:hidden;color:#fff;text-decoration:none;' +
      'font:bold 11px/1.1 Verdana,Geneva,sans-serif;border:2px outset #9fb4cc;text-shadow:1px 1px 0 #000}' +
      '.myc-ring-b88 a.myc-ring-a i{font:normal 8px/1 Verdana,Geneva,sans-serif;letter-spacing:.03em;display:block;margin-bottom:1px}' +
      '.myc-ring-b88 a.myc-ring-b1{background:#0b2f5b}.myc-ring-b88 a.myc-ring-b2{background:#5a1030}.myc-ring-b88 a.myc-ring-b3{background:#0b4a2a}';
    /* aero */
    R += '.myc-ring-aero{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 8px;width:fit-content;padding:6px 16px;border-radius:22px;border:1px solid #05223f;color:#fff;' +
      'background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.03) 50%,rgba(0,0,0,0) 50%),linear-gradient(#0b3d70,#082f58 50%,#06284b 50%,#0a3a6a);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 2px 6px rgba(0,0,0,.35);text-shadow:0 -1px 0 rgba(0,0,0,.7)}' +
      '.myc-ring-aero a.myc-ring-a{color:#fff;text-decoration:none;padding:1px 9px;border-radius:12px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}' +
      '.myc-ring-aero a.myc-ring-h{border:0;background:none;box-shadow:none;font-weight:bold;padding:1px 4px}';
    /* terminal */
    R += '.myc-ring-term{max-width:26em;text-align:left;padding:6px 10px;background:#000;color:#33ff66;border:1px solid #1d9a43;font:13px/1.5 "Courier New",Courier,monospace}' +
      '.myc-ring-term a.myc-ring-a{color:#33ff66;text-decoration:none;white-space:nowrap}' +
      '.myc-ring-term a.myc-ring-a:hover{background:#33ff66;color:#000}' +
      '.myc-ring-term span{display:block}';
    /* plain */
    R += '.myc-ring-plain{margin:1em 0;padding:0}.myc-ring-plain ul{margin:0;padding-left:1.4em}';
    /* wiki navbox */
    R += '.myc-ring-wiki{max-width:34em;border:1px solid #a2a9b1;background:#f8f9fa;color:#202122;font:12px/1.6 Arial,Helvetica,sans-serif;text-align:center}' +
      '.myc-ring-wiki .myc-ring-t{display:block;background:#cedff2;padding:3px 8px;font-weight:bold;color:#202122}' +
      '.myc-ring-wiki .myc-ring-r{display:flex;flex-wrap:wrap;border-top:1px solid #a2a9b1}' +
      '.myc-ring-wiki .myc-ring-k{flex:0 0 7em;background:#eaf3ff;padding:2px 6px;font-weight:bold;color:#202122}' +
      '.myc-ring-wiki .myc-ring-v{flex:1 1 10em;padding:2px 6px;color:#202122}' +
      '.myc-ring-wiki a.myc-ring-a{color:#0645ad;text-decoration:none}.myc-ring-wiki a.myc-ring-a:hover{text-decoration:underline}';
    /* tube */
    R += '.myc-ring-tube{max-width:20em;text-align:left;background:#fff;color:#222;border:1px solid #9b9b9b;border-radius:4px;font:12px/1.5 Arial,Helvetica,sans-serif}' +
      '.myc-ring-tube .myc-ring-t{display:block;padding:3px 8px;font-weight:bold;color:#222;background:linear-gradient(#f4f4f4,#d4d4d4);border-bottom:1px solid #9b9b9b;border-radius:3px 3px 0 0}' +
      '.myc-ring-tube ul{list-style:none;margin:0;padding:6px 8px}.myc-ring-tube li{margin:0;padding:2px 0}' +
      '.myc-ring-tube li:before{content:"";display:inline-block;border:4px solid transparent;border-left:7px solid #c00;border-right:0;margin-right:6px}' +
      '.myc-ring-tube a.myc-ring-a{color:#0033cc;font-weight:bold;text-decoration:none}.myc-ring-tube a.myc-ring-a:hover{text-decoration:underline}' +
      '.myc-ring-tube small{display:block;color:#444;font-size:10px;padding:0 8px 6px}';
    return R;
  }
  function inject() {
    if (typeof document === 'undefined' || document.getElementById('myc-ring-css')) return;
    var st = document.createElement('style');
    st.id = 'myc-ring-css';
    st.appendChild(document.createTextNode(css()));
    (document.head || document.documentElement).appendChild(st);
  }

  function build(style, opts) {
    opts = opts || {};
    style = String(style == null ? '' : style).replace(/^\s+|\s+$/g, '').toLowerCase();
    if (STYLES.indexOf(style) < 0) style = DEFAULT;
    var base = opts.base || HOME + 'ring/', img = opts.img || HOME + 'img/ring-88x31.svg';
    var here = encodeURIComponent(opts.here || location.href);
    function go(dir) { return base + '?go=' + dir + '&amp;from=' + here; }
    var a = 'color:#e8c35a;text-decoration:underline';
    var NAME = 'the mycelial ring';
    var P = go('prev'), RN = go('random'), NX = go('next');
    function L(href, txt, extra, title) {
      return '<a class="myc-ring-a' + (extra ? ' ' + extra : '') + '" href="' + href + '"' + (title ? ' title="' + title + '"' : '') + '>' + txt + '</a>';
    }
    var nav = ' role="navigation" aria-label="' + NAME + '"';
    if (style === 'text') {
      return '<p class="mycring" style="text-align:center">' +
        '<a href="' + P + '">&larr; prev</a> &middot; <a href="' + base + '">the mycelial ring</a> &middot; ' +
        '<a href="' + RN + '">random</a> &middot; <a href="' + NX + '">next &rarr;</a></p>';
    }
    if (style === 'mini') {
      return '<span class="mycring" role="navigation" aria-label="the mycelial ring" style="display:inline-flex;gap:.6em;align-items:center;padding:.2em .7em;' +
        'border:1px solid #c9a676;background:#14120e;color:#f4f1ea;font:12px/1.5 Verdana,Geneva,sans-serif">' +
        '<a style="' + a + '" href="' + P + '" title="previous site">&laquo;</a>' +
        '<a style="' + a + ';font-weight:bold;text-decoration:none" href="' + base + '">&#8280; the mycelial ring</a>' +
        '<a style="' + a + '" href="' + RN + '" title="random site">?</a>' +
        '<a style="' + a + '" href="' + NX + '" title="next site">&raquo;</a></span>';
    }
    if (style === 'classic') {
      return '<table class="mycring" role="navigation" aria-label="the mycelial ring" style="max-width:100%;margin:1em auto;border:3px ridge #9a8f74;background:#14120e;color:#f4f1ea;' +
        'font:12px/1.5 Verdana,Geneva,sans-serif;border-collapse:separate;border-spacing:0">' +
        '<tr><td rowspan="2" style="padding:6px;border-right:1px solid #5a5040;vertical-align:middle"><a href="' + base + '">' +
        '<img src="' + img + '" width="88" height="31" alt="the mycelial ring" style="display:block;border:0"></a></td>' +
        '<td style="padding:5px 12px 1px;text-align:center">This site is a member of<br><a href="' + base + '" style="' + a + ';font-weight:bold;text-decoration:none">the mycelial ring</a></td></tr>' +
        '<tr><td style="padding:1px 12px 6px;text-align:center;font-family:\'Courier New\',monospace">' +
        '[ <a style="' + a + '" href="' + P + '">&lt;&lt; Prev</a> | <a style="' + a + '" href="' + RN + '">Random</a> | ' +
        '<a style="' + a + '" href="' + base + '">List</a> | <a style="' + a + '" href="' + NX + '">Next &gt;&gt;</a> ]</td></tr>' +
        '<tr><td colspan="2" style="font-size:10px;text-align:center;padding:2px 8px;border-top:1px solid #5a5040;color:#9a8f74">' +
        'hand-made sites that document, preserve or decompose something &middot; <a style="color:#9a8f74" href="' + base + '#join">join</a></td></tr></table>';
    }
    inject();
    if (style === 'plain') {
      return '<div class="myc-ring-plain"' + nav + '><a href="' + base + '">' + NAME + '</a><ul>' +
        '<li><a href="' + P + '">previous site</a></li><li><a href="' + RN + '">random site</a></li><li><a href="' + NX + '">next site</a></li></ul></div>';
    }
    if (style === '88x31') {
      return '<div class="myc-ring myc-ring-b88"' + nav + '>' +
        L(P, '<i>mycelial ring</i>&laquo; prev', 'myc-ring-b1', 'previous site') +
        L(RN, '<i>mycelial ring</i>random', 'myc-ring-b2', 'random site') +
        L(NX, '<i>mycelial ring</i>next &raquo;', 'myc-ring-b3', 'next site') + '</div>';
    }
    if (style === 'aero') {
      return '<div class="myc-ring myc-ring-aero"' + nav + '>' + L(base, '&#8280; ' + NAME, 'myc-ring-h') +
        L(P, '&laquo; prev') + L(RN, 'random') + L(NX, 'next &raquo;') + '</div>';
    }
    if (style === 'terminal') {
      return '<div class="myc-ring myc-ring-term"' + nav + '><span>$ ring --member ' + NAME.replace(/ /g, '-') + '</span><span>' +
        '[ ' + L(P, '&lt; prev') + ' ] [ ' + L(RN, 'random') + ' ] [ ' + L(NX, 'next &gt;') + ' ]</span><span>' + L(base, '[ list all sites ]') + '</span></div>';
    }
    if (style === 'wiki') {
      return '<div class="myc-ring myc-ring-wiki"' + nav + '><span class="myc-ring-t">' + L(base, NAME) + '</span>' +
        '<div class="myc-ring-r"><span class="myc-ring-k">Move along</span><span class="myc-ring-v">' + L(P, '&larr; previous') + ' &middot; ' + L(RN, 'random') + ' &middot; ' + L(NX, 'next &rarr;') + '</span></div>' +
        '<div class="myc-ring-r"><span class="myc-ring-k">About</span><span class="myc-ring-v">Hand-made sites &middot; ' + L(base, 'all members') + '</span></div></div>';
    }
    if (style === 'tube') {
      return '<div class="myc-ring myc-ring-tube"' + nav + '><span class="myc-ring-t">' + NAME + '</span><ul>' +
        '<li>' + L(P, 'Previous site') + '</li><li>' + L(RN, 'Random site') + '</li><li>' + L(NX, 'Next site') + '</li></ul>' +
        '<small>' + L(base, 'See all sites in the ring', '') + '</small></div>';
    }
    /* soil (default) */
    return '<div class="myc-ring myc-ring-soil"' + nav + '><span class="myc-ring-t">' + L(base, '&#8280; ' + NAME) + '</span>' +
      '<span class="myc-ring-n">[ ' + L(P, '&laquo; prev') + ' | ' + L(RN, 'random') + ' | ' + L(base, 'list') + ' | ' + L(NX, 'next &raquo;') + ' ]</span>' +
      '<span class="myc-ring-s">hand-made sites that document, preserve or decompose something</span></div>';
  }
  window.MYCRING = { build: build, styles: STYLES.slice(), defaultStyle: DEFAULT };
  var s = document.currentScript;
  if (!s || s.hasAttribute('data-manual')) return;
  var box = document.createElement('div');
  box.innerHTML = build(s.getAttribute('data-style') || DEFAULT);
  if (s.parentNode && s.parentNode !== document.head) s.parentNode.insertBefore(box.firstChild, s);
  else document.body.appendChild(box.firstChild);
})();
