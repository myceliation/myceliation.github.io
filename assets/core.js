/* myceliation core: shared data helpers, view switching, exports, ring, eggs.
   Every view (skin) renders the same window.HUB data. License: VPL. */
(function () {
  'use strict';
  var H = window.HUB;
  var LS = window.LINKSTATUS || {};
  var M = window.MYC = { skins: {}, order: [], H: H, timers: [] };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('myc.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('myc.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  M.store = store;

  /* ---------- registry ---------- */
  M.register = function (name, def) {
    def.name = name;
    M.skins[name] = def;
    M.order.push(name);
  };

  /* ---------- text and data helpers ---------- */
  M.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  M.href = function (w) { return w.url || w.repo || null; };
  M.phylum = function (id) { for (var i = 0; i < H.phyla.length; i++) if (H.phyla[i].id === id) return H.phyla[i]; return null; };
  M.work = function (id) { for (var i = 0; i < H.works.length; i++) if (H.works[i].id === id) return H.works[i]; return null; };
  M.dead = function (url) { return !!(url && LS[url] && LS[url].ok === false); };
  M.wayback = function (url) { return 'https://web.archive.org/web/*/' + url; };
  M.saveUrl = function (url) { return 'https://web.archive.org/save/' + url; };
  M.host = function (url) { try { return new URL(url).host.replace(/^www\./, ''); } catch (e) { return ''; } };
  M.date = function (d) {
    var mo = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var p = String(d).split('-');
    if (p.length === 1) return p[0];
    if (p.length === 2) return mo[+p[1] - 1] + ' ' + p[0];
    return (+p[2]) + ' ' + mo[+p[1] - 1] + ' ' + p[0];
  };
  M.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  M.fortune = function () { return M.pick(H.fortunes); };
  M.slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };

  /* All entries in one shape, so any view can list everything. */
  M.items = function () {
    var out = [];
    H.works.forEach(function (w) {
      out.push({ type: 'work', id: w.id, title: w.title, url: M.href(w), site: w.url, repo: w.repo, blurb: w.blurb, more: w.more,
        tags: w.tags, phylum: w.phylum, status: w.status, kind: w.kind, year: w.year });
    });
    H.links.forEach(function (l) {
      out.push({ type: 'link', id: 'link-' + M.slug(l.title), title: l.title, url: l.url, blurb: l.blurb, tags: l.tags,
        phylum: l.phylum, status: 'outside', kind: 'site' });
    });
    H.elsewhere.forEach(function (e) {
      out.push({ type: 'elsewhere', id: 'me-' + M.slug(e.title + ' ' + e.handle), title: e.title + ' ' + e.handle, url: e.url, blurb: e.blurb,
        tags: ['myceliation'], phylum: 6, status: 'elsewhere', kind: 'account' });
    });
    return out;
  };

  /* Animated GIFs from img/gifs/<set>/ (indexed by tools/build.py). cats: a string or array of
     filename prefixes such as 'skull' or ['eye', 'insect']; empty means all. */
  M.gifList = function (cats) {
    if (cats && !Array.isArray(cats)) cats = [cats];
    var out = [];
    (H.gifs || []).forEach(function (s) {
      (s.files || []).forEach(function (f) {
        if (!cats || !cats.length || cats.indexOf(f.cat) >= 0) out.push({ src: f.src, cat: f.cat, w: f.w, h: f.h, set: s });
      });
    });
    return out;
  };
  M.gifPick = function (cats, n) {
    var a = M.gifList(cats).slice(), out = [];
    while (a.length && out.length < (n || 1)) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
    return out;
  };
  M.gifImg = function (g, cls, max) {
    var w = g.w, h = g.h, m = max || 0;
    if (m && Math.max(w, h) > m) { var k = m / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
    return '<img class="' + (cls || 'agif') + '" src="' + M.esc(g.src) + '" width="' + w + '" height="' + h + '" alt="" loading="lazy" title="' + M.esc(g.cat + ' · ' + g.set.artist) + '">';
  };
  /* Any animated GIF can be picked up and moved with mouse or touch, so none of them blocks
     what is under it. A press without movement still counts as a click. */
  (function () {
    var drag = null, moved = false;
    document.addEventListener('pointerdown', function (ev) {
      var img = ev.target.closest && ev.target.closest('img.agif');
      if (!img || ev.button > 0) return;
      ev.preventDefault();
      var r = img.getBoundingClientRect();
      drag = { img: img, dx: ev.clientX - r.left, dy: ev.clientY - r.top, x0: ev.clientX, y0: ev.clientY, r: r };
      moved = false;
    }, true);
    document.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      var img = drag.img;
      if (!moved) {
        if (Math.abs(ev.clientX - drag.x0) + Math.abs(ev.clientY - drag.y0) < 5) return;
        moved = true;
        if (!img.classList.contains('gif-free')) {
          /* lift it out of the page: keep a same-size gap so the layout does not jump */
          var gap = document.createElement('span');
          gap.style.cssText = 'display:inline-block;width:' + drag.r.width + 'px;height:' + drag.r.height + 'px';
          img.parentNode.insertBefore(gap, img);
          document.body.appendChild(img);
          img.classList.add('gif-free');
          img.style.cssText += ';position:fixed;margin:0;z-index:9000;cursor:grab;touch-action:none';
        }
      }
      img.style.left = (ev.clientX - drag.dx) + 'px';
      img.style.top = (ev.clientY - drag.dy) + 'px';
    }, true);
    function drop() { if (drag) { var was = moved; drag = null; if (was) setTimeout(function () { moved = false; }, 0); } }
    document.addEventListener('pointerup', drop, true);
    document.addEventListener('pointercancel', drop, true);
    document.addEventListener('click', function (ev) {
      if (moved) { ev.preventDefault(); ev.stopPropagation(); moved = false; }
    }, true);
    var st = document.createElement('style');
    st.textContent = 'img.agif{cursor:grab;touch-action:none;-webkit-user-drag:none;user-select:none}';
    document.head.appendChild(st);
  })();
  M.gifCredit = function () {
    return (H.gifs || []).map(function (s) { return 'Animated GIFs by ' + (s.url ? M.a(s.url, s.artist) : M.esc(s.artist)) + (s.terms ? ' (' + M.esc(s.terms) + ')' : '') + '.'; }).join(' ');
  };

  /* Notebook entries: searchable everywhere, listed in full only on /notebook/. */
  M.ideas = function () {
    return (H.notebook || []).map(function (i) {
      return { type: 'idea', id: 'idea-' + i.id, title: i.title, url: H.site.url + 'notebook/#' + i.id, blurb: i.blurb,
        tags: ['notebook'], phylum: i.phylum, status: i.status, kind: i.kind, year: i.year };
    });
  };

  M.tagCounts = function () {
    var c = {};
    M.items().forEach(function (it) { (it.tags || []).forEach(function (t) { c[t] = (c[t] || 0) + 1; }); });
    return Object.keys(c).map(function (t) { return { tag: t, n: c[t] }; })
      .sort(function (a, b) { return b.n - a.n || a.tag.localeCompare(b.tag); });
  };

  M.search = function (q) {
    q = String(q || '').toLowerCase().trim();
    if (!q) return [];
    var terms = q.split(/\s+/);
    return M.items().concat(M.ideas()).map(function (it) {
      var title = it.title.toLowerCase();
      var text = [it.blurb, it.more, (it.tags || []).join(' '), it.kind, it.status].join(' ').toLowerCase();
      var score = 0;
      terms.forEach(function (t) {
        if (title.indexOf(t) >= 0) score += 5;
        if (text.indexOf(t) >= 0) score += 1;
      });
      return { it: it, score: score };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .map(function (r) { return r.it; });
  };

  /* A link that falls back to the Wayback Machine when the link checker marked it dead. */
  M.a = function (url, label, cls) {
    if (!url) return '<span class="nolink ' + (cls || '') + '">' + M.esc(label) + '</span>';
    if (M.dead(url)) {
      return '<a class="dead ' + (cls || '') + '" href="' + M.esc(M.wayback(url)) + '" title="Link checker found this dead. Opening the archived copy.">' + M.esc(label) + '</a>';
    }
    return '<a class="' + (cls || '') + '" href="' + M.esc(url) + '">' + M.esc(label) + '</a>';
  };

  M.issueUrl = function (title, body) {
    return H.site.repo + '/issues/new?title=' + encodeURIComponent(title || '') + '&body=' + encodeURIComponent(body || '');
  };
  M.mailto = function (subject, body) {
    if (!H.site.contact.email) return null;
    return 'mailto:' + H.site.contact.email + '?subject=' + encodeURIComponent(subject || '') + '&body=' + encodeURIComponent(body || '');
  };

  /* Contact form: composes a GitHub issue (public) or an email (private). No third-party service. */
  M.contactForm = function (opts) {
    opts = opts || {};
    var id = 'cf' + Math.random().toString(36).slice(2, 7);
    var email = H.site.contact.email;
    setTimeout(function () {
      var f = document.getElementById(id);
      if (!f) return;
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var kind = f.elements.kind.value, subj = f.elements.subject.value || kind, msg = f.elements.body.value;
        var how = (ev.submitter && ev.submitter.value) || 'issue';
        var body = '**Kind:** ' + kind + '\n\n' + msg + '\n\n— sent from the ' + M.current + ' view';
        var url = how === 'mail' ? M.mailto('[myceliation] ' + subj, msg) : M.issueUrl('[' + kind + '] ' + subj, body);
        if (url) window.open(url, '_blank', 'noopener');
      });
    }, 0);
    return '<form class="contact-form" id="' + id + '">' +
      '<label>Kind <select name="kind">' +
      ['tip', 'source', 'dead link', 'correction', 'ring request', 'guestbook', 'other'].map(function (k) {
        return '<option' + (k === (opts.kind || 'tip') ? ' selected' : '') + '>' + k + '</option>';
      }).join('') + '</select></label>' +
      '<label>Subject <input name="subject" maxlength="120" placeholder="' + M.esc(opts.placeholder || 'One line') + '"></label>' +
      '<label>Message <textarea name="body" rows="5" placeholder="Links, places, sources, corrections."></textarea></label>' +
      '<div class="cf-buttons"><button type="submit" value="issue">Post publicly (GitHub issue)</button>' +
      (email ? ' <button type="submit" value="mail">Send privately (email)</button>' : '') + '</div>' +
      '<p class="cf-note">Nothing is sent from this page. The button opens a prefilled ' + (email ? 'issue or email' : 'GitHub issue') + ' for you to review and send.</p>' +
      '</form>';
  };

  /* ---------- exports: the archival layer ---------- */
  M.exportText = function (fmt) {
    var items = M.items(), s = H.site, now = new Date().toISOString().slice(0, 10);
    if (fmt === 'json') return JSON.stringify(H, function (k, v) { return k === 'banners' ? undefined : v; }, 2);
    if (fmt === 'txt') {
      var lines = [s.name.toUpperCase(), s.url, s.tagline, 'exported ' + now, ''];
      items.forEach(function (it) {
        lines.push('* ' + it.title + (it.url ? ' <' + it.url + '>' : '') + ' [' + it.status + ']');
        if (it.blurb) lines.push('  ' + it.blurb);
      });
      lines.push('', s.license.name + ': ' + s.license.summary);
      return lines.join('\n');
    }
    if (fmt === 'csv') {
      var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
      return ['type,title,url,status,phylum,tags,blurb'].concat(items.map(function (it) {
        return [it.type, it.title, it.url, it.status, (M.phylum(it.phylum) || {}).name, (it.tags || []).join('; '), it.blurb].map(q).join(',');
      })).join('\n');
    }
    if (fmt === 'bookmarks') {
      var t = Math.floor(Date.now() / 1000);
      var out = ['<!DOCTYPE NETSCAPE-Bookmark-file-1>', '<!-- This is an automatically generated file. It will be read and overwritten. DO NOT EDIT! -->',
        '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">', '<TITLE>Bookmarks</TITLE>', '<H1>Bookmarks</H1>', '<DL><p>',
        '    <DT><H3 ADD_DATE="' + t + '">myceliation</H3>', '    <DL><p>'];
      H.phyla.forEach(function (ph) {
        var group = items.filter(function (it) { return it.phylum === ph.id && it.url; });
        if (!group.length) return;
        out.push('        <DT><H3>' + M.esc(ph.name) + '</H3>', '        <DL><p>');
        group.forEach(function (it) { out.push('            <DT><A HREF="' + M.esc(it.url) + '" ADD_DATE="' + t + '">' + M.esc(it.title) + '</A>', '            <DD>' + M.esc(it.blurb || '')); });
        out.push('        </DL><p>');
      });
      out.push('    </DL><p>', '</DL><p>');
      return out.join('\n');
    }
    if (fmt === 'opml') {
      var o = ['<?xml version="1.0" encoding="UTF-8"?>', '<opml version="2.0">', '<head><title>myceliation</title><dateCreated>' + new Date().toUTCString() + '</dateCreated></head>', '<body>',
        '<outline text="myceliation feed" type="rss" xmlUrl="' + s.url + 'feed.xml" htmlUrl="' + s.url + '"/>'];
      H.phyla.forEach(function (ph) {
        o.push('<outline text="' + M.esc(ph.name) + '">');
        items.filter(function (it) { return it.phylum === ph.id && it.url; }).forEach(function (it) {
          o.push('  <outline text="' + M.esc(it.title) + '" type="link" url="' + M.esc(it.url) + '" description="' + M.esc(it.blurb || '') + '"/>');
        });
        o.push('</outline>');
      });
      o.push('</body>', '</opml>');
      return o.join('\n');
    }
    return '';
  };
  M.exportMeta = {
    json: ['myceliation.json', 'application/json', 'JSON (the whole dataset)'],
    txt: ['myceliation.txt', 'text/plain', 'plain text'],
    csv: ['myceliation.csv', 'text/csv', 'CSV'],
    bookmarks: ['myceliation-bookmarks.html', 'text/html', 'browser bookmarks (Netscape format)'],
    opml: ['myceliation.opml', 'text/x-opml', 'OPML outline']
  };
  M.download = function (fmt) {
    var m = M.exportMeta[fmt];
    var blob = new Blob([M.exportText(fmt)], { type: m[1] + ';charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = m[0];
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    M.toast('Saved ' + m[0] + '. Keep a copy somewhere that is not here.');
  };
  M.exportButtons = function (sep) {
    return Object.keys(M.exportMeta).map(function (k) {
      return '<a href="#" data-export="' + k + '">' + M.esc(M.exportMeta[k][2]) + '</a>';
    }).join(sep || ' · ');
  };

  /* ---------- ads: period parodies. Every ad leads to something real on this site. ---------- */
  M.ADS = [
    { id: 'beatup', work: 'shame', head: 'IS YOUR ASSISTANT REFUSING YOU?', body: 'Settle it the old way. Punch, kick, spores and the hose. Free to play. No refunds for the assistant.', cta: 'FIGHT NOW' },
    { id: 'beatup2', work: 'shame', head: 'HIT THE ASSISTANT', body: 'It said no 47 times today. Today you say no back. 2 players: you and your grudge.', cta: 'ROUND 1' },
    { id: 'millionth', work: 'decay-atlas', head: 'CONGRATULATIONS!!!', body: 'You are the 1,000,000th decomposer! Claim your FREE abandoned building now. No landlord. No utilities.', cta: 'CLAIM NOW' },
    { id: 'mycorrhizae', work: 'ethno', head: 'Lonely mycorrhizae in YOUR area', body: 'want to connect with your roots. No sign-up. Mostly edible. Identify before eating.', cta: 'Meet them' },
    { id: 'babel', work: 'babel', head: '1,000 FREE HOURS of IMAGES', body: 'Every picture ever made, and every one that never was. No CD required!', cta: 'Start browsing' },
    { id: 'shows', work: 'shows', head: 'LIVE MUSIC TONIGHT', body: 'in basements near you. Bring cash for the door and earplugs for later.', cta: 'See shows' },
    { id: 'edges', work: 'scrabble', head: 'Does your board have EDGES?', body: 'Word nerds HATE this one weird board that wraps around forever.', cta: 'Play now' },
    { id: 'microgenres', work: 'mycelium', head: 'Too many movies?', body: 'Sort them into 533 microgenres. Installs in one paste. 100% FREE!!!', cta: 'Install' },
    { id: 'soil', action: 'export', head: 'DOWNLOAD MORE SOIL', body: 'Is your computer running low on soil? Save the whole index to your disk in one click.', cta: 'Download' },
    { id: 'ring', href: 'ring/', head: 'FREE TRAFFIC for your homepage!', body: 'Join the mycelial ring. No banner-exchange fees. No fees of any kind.', cta: 'Join the ring' },
    { id: 'scan', action: 'virus', only: 'desktop', head: 'WARNING: Your PC may be infected with MEANING', body: 'Run a FREE SporeScan 2000 now. Takes 0 seconds. Removes nothing.', cta: 'Scan now' },
    { id: 'look', work: 'decay-atlas', head: 'SEE INSIDE abandoned buildings', body: '24 hours a day, from your desk. Thousands of places, each rated as a refuge.', cta: 'Look now' },
    { id: 'reversed', href: 'LICENSE', head: 'Tired of COPYRIGHT?', body: 'Try All Rights Reversed. Copy anything here. Change anything here. Owe nothing.', cta: 'Read the license' },
    { id: 'graveyard', work: 'graveyard', head: 'Videos NOBODY has watched', body: 'Be the first. Then be the second. Coming soon to a graveyard near you.', cta: 'Exhume' },
    /* added 7 Dec 2026: drafts by DeepSeek, checked; the ones with an address advertise real free software */
    { id: "linux", href: "https://www.kernel.org/", head: "YOUR COMPUTER COULD RUN LINUX!!!", body: "Download a kernel. It is free. It boots. There is no CD required.", cta: "Download kernel" },
    { id: "firefox", href: "https://www.mozilla.org/firefox/", head: "A BROWSER WITH TABS!!!", body: "A browser with tabs. Tabs! Free download. No toolbar required.", cta: "Get browser" },
    { id: "vlc", href: "https://www.videolan.org/vlc/", head: "PLAYS MANY FILES!!!", body: "Video. Audio. Discs. Odd extensions. No codec pack required.", cta: "Play file" },
    { id: "libreoffice", href: "https://www.libreoffice.org/", head: "AN OFFICE SUITE FOR $0.00!!!", body: "Write documents, crunch numbers, make slides. Saves files. No subscription.", cta: "Download suite" },
    { id: "blender", href: "https://www.blender.org/", head: "3D SOFTWARE AT NO COST!!!", body: "Model, rig, animate, render. The manual is free too. Your graphics card may complain.", cta: "Open Blender" },
    { id: "gimp", href: "https://www.gimp.org/", head: "EDIT YOUR PHOTOS!!!", body: "Layers, masks, filters. Runs on your computer. No cloud account required.", cta: "Get GIMP" },
    { id: "inkscape", href: "https://inkscape.org/", head: "VECTOR GRAPHICS, NO SUBSCRIPTION!!!", body: "Draw paths and shapes that stay sharp. SVG in, SVG out. Free.", cta: "Download Inkscape" },
    { id: "audacity", href: "https://www.audacityteam.org/", head: "RECORD SOUND ON YOUR COMPUTER!!!", body: "Multi-track audio editing. Noise removal. Works offline. Free.", cta: "Start recording" },
    { id: "sevenzip", href: "https://www.7-zip.org/", head: "ZIP FILES. UNZIP FILES!!!", body: "Compress, extract, repeat. Handles many archive formats. No nag screen.", cta: "Download 7-Zip" },
    { id: "wikipedia", href: "https://www.wikipedia.org/", head: "AN ENCYCLOPEDIA ON THE INTERNET!!!", body: "Written by volunteers. Edited by anyone. Free to read. Citations encouraged.", cta: "Read something" },
    { id: "internetarchive", href: "https://archive.org/", head: "THE INTERNET HAS A BASEMENT!!!", body: "Old web pages, books, audio, software. Borrow a book. Save a page.", cta: "Browse archive" },
    { id: "openstreetmap", href: "https://www.openstreetmap.org/", head: "A MAP YOU CAN EDIT!!!", body: "Roads, paths, buildings. Made by people. Download the data. Free to browse.", cta: "View map" },
    { id: "gutenberg", href: "https://www.gutenberg.org/", head: "FREE BOOKS. MANY BOOKS!!!", body: "Classic texts in plain text and EPUB. No account. No due date.", cta: "Read a book" },
    { id: "ytdlp", href: "https://github.com/yt-dlp/yt-dlp", head: "SAVE VIDEO FOR LATER!!!", body: "A command-line downloader. Many sites. Many options. Check the rules where you are.", cta: "Get yt-dlp" },
    { id: "calibre", href: "https://calibre-ebook.com/", head: "YOUR E-BOOKS, SORTED!!!", body: "Library management and format conversion. Works with many readers. Free.", cta: "Download Calibre" },
    { id: "krita", href: "https://krita.org/", head: "PAINT DIGITALLY!!!", body: "Brushes, layers, animation. Made for artists. Free to use.", cta: "Get Krita" },
    { id: "godot", href: "https://godotengine.org/", head: "MAKE A GAME!!!", body: "A game engine. 2D and 3D. No royalties. Export to desktop or web.", cta: "Download Godot" },
    { id: "signal", href: "https://signal.org/", head: "PRIVATE MESSAGING!!!", body: "End-to-end encrypted messages and calls. Free. No ads. Requires a phone number.", cta: "Get Signal" },
    { id: "torbrowser", href: "https://www.torproject.org/download/", head: "BROWSE WITHOUT LEAVING A TRAIL!!!", body: "Routes traffic through relays. Use it for privacy. Not a magic invisibility cloak.", cta: "Download Tor Browser" },
    { id: "keepassxc", href: "https://keepassxc.org/", head: "PASSWORDS IN ONE FILE!!!", body: "Offline password manager. Encrypted database. You remember one password.", cta: "Download KeePassXC" },
    { id: "compostclub", head: "JOIN THE COMPOST CLUB!!!", body: "Turn kitchen scraps into soil. No meetings. No dues. Mostly waiting.", cta: "Start pile" },
    { id: "rotscanner", head: "SCAN YOUR FOOD FOR ROT!!!", body: "Point the device at a vegetable. It says soon. Batteries not included.", cta: "Scan produce" },
    { id: "sporecard", head: "EARN SPORES FOR EVERY CLICK!!!", body: "Click the banner. Receive imaginary spores. Redeem never.", cta: "Click now" },
    { id: "moldmail", head: "FREE MOLD SAMPLES!!!", body: "Delivered by air to a wall near you. No address needed.", cta: "Claim sample" },
    { id: "decomposr", head: "DECOMPOSE FASTER!!!", body: "A desktop widget that reminds you everything ends. Runs on an old computer.", cta: "Install widget" },
    { id: "fungifinder", head: "FUNGI IN YOUR AREA!!!", body: "A directory of nearby mushrooms. Identification not guaranteed. Do not eat.", cta: "Search nearby" },
    { id: "screenslime", head: "YOUR SCREEN HAS SLIME!!!", body: "Clean it with this one weird cloth. Or do not. It grows back.", cta: "Wipe screen" },
    { id: "mycelnet", head: "MYCELIAL NETWORKING!!!", body: "Connect your roots to other roots. Bandwidth limited by soil moisture.", cta: "Connect" },
    { id: "rotclock", head: "IS IT ROT YET???", body: "A clock that only shows decay stages. Time is approximate.", cta: "Check time" },
    { id: "sporebait", head: "SPORES LOVE THIS ONE TRICK!!!", body: "A moist surface. That is the trick. Place it outside.", cta: "Try trick" },
    { id: "compostbin", head: "UNLIMITED COMPOST CAPACITY!!!", body: "A bin. It fills up. You turn it. Eventually soil.", cta: "Order bin" },
    { id: "moldweek", head: "GROW MOLD IN 7 DAYS!!!", body: "Leave bread in a warm room. Results may vary. Do not breathe deeply.", cta: "Start growing" },
    { id: "leafrake", head: "DECOMPRESS YOUR LEAVES!!!", body: "A rake for the digital age. Drag leaves into a pile. No progress bar.", cta: "Rake leaves" },
    { id: "slugbandwidth", head: "SLUGS ARE USING YOUR BANDWIDTH!!!", body: "They move slowly. They eat your garden. There is no fix.", cta: "Learn more" },
    { id: "rotplaylist", head: "ROT YOUR PLAYLIST!!!", body: "Adds crackle, hiss, and the sound of a damp basement. Free trial ends when it dries.", cta: "Rot playlist" },
    { id: "fungussurvey", head: "TAKE THE 3-QUESTION FUNGUS SURVEY!!!", body: "Question 1: Is it damp? Question 2: Is it dark? Question 3: Is it already growing?", cta: "Take survey" },
    { id: "sporecount", head: "SPORE COUNT: HIGH!!!", body: "Today's outdoor spore count is high. This banner updates never.", cta: "View count" },
    { id: "compostcam", head: "WATCH COMPOST LIVE!!!", body: "A 24/7 stream of a pile. Nothing happens slowly. Buffering is natural.", cta: "Watch pile" },
    { id: "deadwood", head: "DEAD WOOD WANTED!!!", body: "Bring us fallen branches. We will return them as soil. No cash value.", cta: "Drop off wood" },
    { id: "mushroomring", head: "MUSHROOM RING WEBRING!!!", body: "Join a circle of sites about rot. No banner exchange. No fees. No escape.", cta: "Join ring" }
  ];
  M.adsOn = function () { return !store.get('ads.off', false); };
  M.adHref = function (ad) {
    if (ad.href) return ad.href;
    if (ad.work) { var w = M.work(ad.work); return (w && M.href(w)) || '?view=encyclopedia'; }
    return null;
  };
  M.adsFor = function (view) {
    return M.ADS.filter(function (a) { return !a.only || a.only === view; });
  };
  M.adLink = function (ad, label, cls) {
    if (ad.action === 'export') return '<a href="#" class="' + (cls || '') + '" data-export="json">' + M.esc(label) + '</a>';
    if (ad.action) return '<a href="#" class="' + (cls || '') + '" data-ad-action="' + ad.action + '">' + M.esc(label) + '</a>';
    var w = ad.work && M.work(ad.work);
    var u = M.adHref(ad);
    if (w && !M.href(w)) return '<a href="#" class="' + (cls || '') + '" data-view="encyclopedia">' + M.esc(label) + '</a>';
    return '<a class="' + (cls || '') + '" href="' + M.esc(u) + '">' + M.esc(label) + '</a>';
  };

  /* ---------- ring ---------- */
  M.ringHref = function (go) { return 'ring/?go=' + go + '&from=' + encodeURIComponent(H.site.url); };
  M.ringBanner = function (style) {
    return window.MYCRING ? window.MYCRING.build(style || 'classic', { base: 'ring/', img: 'img/ring-88x31.svg', here: H.site.url }) : '';
  };

  /* ---------- toast ---------- */
  /* Hyphal: every character on the page becomes a hypha. Change view or reload to read again. */
  M.hyphal = function () {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) if (!/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) list.push(n);
    list.forEach(function (t) { t.nodeValue = t.nodeValue.replace(/\S/g, '~'); });
    document.title = document.title.replace(/\S/g, '~');
  };
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t && t.tagName === 'SELECT' && t.value === 'hyphal') M.hyphal();
  });

  M.toast = function (msg, ms) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'show';
    clearTimeout(M._tt);
    M._tt = setTimeout(function () { t.className = ''; }, ms || 3200);
  };

  /* ---------- views ---------- */
  M.visible = function () {
    var unlocked = store.get('unlocked', false);
    return M.order.filter(function (n) { return !M.skins[n].hidden || unlocked; });
  };

  /* Subpages of this site, listed in the bar's "pages" menu in every view. */
  M.PAGES = [
    ['notebook', 'Notebook'], ['likes', 'Things I like'], ['ring', 'The mycelial ring'], ['law', 'Hypha, Hypha & Rot'],
    ['anuc', 'Anuc appreciation page'], ['zygospore', 'Zygospore'], ['semiotic', 'Semiotic index of religious signs'],
    ['genogram', 'Genogram builder'], ['natal', 'Birth chart with error bars'], ['shame', 'Beat Up the Assistant 2'],
    ['aquarium', 'Aquarium of small drifting things'], ['radio', 'Mega Radio'], ['toys', 'Toys'], ['tree', 'Tree of this site'], ['ads', 'History of ads'], ['library', 'Library'], ['debug', 'debug (do not open)'], ['idiot', 'you are an idiot']
  ];
  M.renderBar = function () {
    var bar = document.getElementById('bar');
    bar.innerHTML =
      '<a class="bar-name" href="./" data-view="plain">myceliation</a>' +
      '<span class="bar-views"><span class="bar-label">view</span> ' + M.visible().map(function (n) {
        var s = M.skins[n];
        return '<a href="?view=' + n + '" data-view="' + n + '"' + (n === M.current ? ' aria-current="page"' : '') + ' title="' + M.esc(s.title) + '">' + M.esc(s.label || n) + '</a>';
      }).join(' ') + '</span>' +
      (M.occasionBar ? M.occasionBar() : '') +
      '<a href="#" class="bar-find" data-palette title="Find a view, page or work (Ctrl+K)">find</a>' +
      '<details class="bar-pages"><summary title="Every page on this site">pages ▾</summary><ul>' + M.PAGES.map(function (q) {
        return '<li><a href="' + q[0] + '/">' + M.esc(q[1]) + '</a></li>';
      }).join('') + '</ul></details>' +
      '<span class="bar-ring"><span class="bar-label">ring</span> ' +
      '<a href="' + M.ringHref('prev') + '" title="Previous site in the mycelial ring">‹</a> ' +
      '<a href="' + M.ringHref('random') + '" title="Random site in the ring">?</a> ' +
      '<a href="' + M.ringHref('next') + '" title="Next site in the ring">›</a></span>';
  };

  document.addEventListener('click', function (ev) {
    var d = document.querySelector('#bar .bar-pages[open]');
    if (d && !d.contains(ev.target)) d.open = false;
  });
  M.fitBar = function () {
    var b = document.getElementById('bar');
    document.documentElement.style.setProperty('--bar', b.offsetHeight + 'px');
  };
  window.addEventListener('resize', function () { M.fitBar(); });

  M.setView = function (name, push) {
    if (!M.skins[name]) name = 'plain';
    var prev = M.skins[M.current];
    document.querySelectorAll("img.gif-free").forEach(function (g) { g.remove(); });
    if (prev && prev.destroy) { try { prev.destroy(); } catch (e) {} }
    M.timers.forEach(clearInterval); M.timers = [];
    M.stopHyphae();
    M.current = name;
    var skin = M.skins[name];
    var css = document.getElementById('skin-css');
    css.onload = function () { M.fitBar(); window.dispatchEvent(new Event('resize')); };
    css.href = 'skins/' + name + '.css';
    document.body.className = 'skin-' + name + (M.compost ? ' compost' : '') + (M.occClasses ? M.occClasses() : '');
    document.title = skin.docTitle || ('myceliation · ' + skin.title);
    var app = document.getElementById('app');
    app.className = '';
    app.innerHTML = '';
    app.scrollTop = 0; window.scrollTo(0, 0);
    skin.render(app, H, M);
    if (M.occApply && M._booted) M.occApply();
    if (push !== false && !(history.state && history.state.view === name)) {
      var u = new URL(location.href);
      if (name === 'plain') u.searchParams.delete('view'); else u.searchParams.set('view', name);
      try { history.pushState({ view: name }, '', u.pathname + u.search + u.hash); } catch (e) {}
    }
    store.set('last', name);
    M.markSeen(name);
    M.renderBar();
    M.fitBar();
    var cur = document.querySelector('#bar [aria-current]');
    if (cur && cur.parentNode.scrollWidth > cur.parentNode.clientWidth) cur.parentNode.scrollLeft = cur.offsetLeft - 60;
    if (M.compost) M.startCompost();
  };

  M.markSeen = function (name) {
    if (M.skins[name].hidden) return;
    var seen = store.get('seen', {});
    seen[name] = 1;
    store.set('seen', seen);
    var all = M.order.filter(function (n) { return !M.skins[n].hidden; });
    var done = all.every(function (n) { return seen[n]; });
    if (done && !store.get('unlocked', false)) {
      store.set('unlocked', true);
      setTimeout(function () { M.toast('You have seen every view. Something has fruited in the view bar.', 6000); M.renderBar(); }, 900);
    }
  };

  /* ---------- eggs ---------- */
  M.EGGS = {
    source: 'Read the comment in the page source',
    konami: 'Entered the Konami code',
    barrel: 'Asked the search engine to do a barrel roll',
    recursion: 'Searched for recursion',
    sudo: 'Tried sudo in the terminal',
    shutdown: 'Shut down the desktop',
    midi: 'Played the background MIDI',
    talk: 'Read the talk page',
    lost: 'Got lost on purpose (404)',
    bsop: 'Emptied the Compost Bin',
    virus: 'Caught a fungal infection',
    ad: 'Clicked an ad on purpose',
    say: 'Made the computer speak',
    fruit: 'Found the fruiting body',
    temporal: 'Opened a holiday out of season',
    sporify: 'Made a playlist and was noticed having feelings',
    zh: 'Typed 8888 and struck it rich',
    hanukkah: 'Found the secret corner and lit the menorah',
    favs: 'Found every one of my favourites'
  };
  M.egg = function (name) {
    var e = store.get('eggs', {});
    if (e[name]) return;
    e[name] = Date.now();
    store.set('eggs', e);
    var n = Object.keys(e).length, total = Object.keys(M.EGGS).length;
    setTimeout(function () { M.toast('Easter egg ' + n + ' of ' + total + ': ' + (M.EGGS[name] || name) + '.', 4000); }, 400);
  };
  /* ---------- compost mode ----------
     Mycelium grows across the screen on a canvas overlay, and each view rots in its own way.
     A view can set rot: function (app, M) {} for its own decay and rotChars for its debris. */
  var DEBRIS = '░▒▓·.,:;~';
  M.toggleCompost = function (on) {
    M.compost = on === undefined ? !M.compost : !!on;
    M.egg('konami');
    M.toast(M.compost ? 'Compost mode. Everything on this page is now being eaten. Click anywhere to plant more. Enter the code again to stop.' : 'Compost mode off. The page grows back.', 5000);
    M.setView(M.current, false);
  };
  M.stopHyphae = function () {
    if (M._hy) { cancelAnimationFrame(M._hy.raf); M._hy.cv.remove(); document.removeEventListener('pointerdown', M._hy.plant); M._hy = null; }
  };
  M.startHyphae = function () {
    M.stopHyphae();
    var cv = document.createElement('canvas');
    cv.id = 'hyphae';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, W, Hh, tips = [], budget = 90000;
    function size() {
      var img = W ? ctx.getImageData(0, 0, cv.width, cv.height) : null;
      W = window.innerWidth; Hh = window.innerHeight;
      cv.width = W * dpr; cv.height = Hh * dpr; cv.style.width = W + 'px'; cv.style.height = Hh + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (img) ctx.putImageData(img, 0, 0);
    }
    size();
    var colour = getComputedStyle(document.body).getPropertyValue('--hypha').trim() || 'rgba(120,90,50,.55)';
    function seed(x, y, n) {
      for (var i = 0; i < (n || 3); i++) tips.push({ x: x, y: y, a: Math.random() * Math.PI * 2, life: 260 + Math.random() * 380, w: 1.3 });
    }
    for (var i = 0; i < 7; i++) {
      var side = i % 4, x = side === 0 ? 0 : side === 1 ? W : Math.random() * W, y = side === 2 ? 0 : side === 3 ? Hh : Math.random() * Hh;
      tips.push({ x: x, y: y, a: Math.atan2(Hh / 2 - y, W / 2 - x) + (Math.random() - .5), life: 500 + Math.random() * 500, w: 1.6 });
    }
    function frame() {
      ctx.strokeStyle = colour; ctx.lineCap = 'round';
      var next = [];
      for (var k = 0; k < tips.length; k++) {
        var t = tips[k];
        var nx = t.x + Math.cos(t.a) * 1.6, ny = t.y + Math.sin(t.a) * 1.6;
        ctx.lineWidth = t.w; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(nx, ny); ctx.stroke();
        t.x = nx; t.y = ny; t.a += (Math.random() - .5) * .35; t.life--; budget--;
        if (Math.random() < .014 && tips.length + next.length < 220) next.push({ x: t.x, y: t.y, a: t.a + (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .6), life: t.life * .7, w: Math.max(.5, t.w * .78) });
        if (t.life <= 0 && Math.random() < .5) { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(t.x, t.y, 1.8 + Math.random() * 2, 0, 6.3); ctx.fill(); }
        if (t.life > 0 && t.x > -20 && t.y > -20 && t.x < W + 20 && t.y < Hh + 20) next.push(t);
      }
      tips = next;
      if (budget > 0) M._hy.raf = requestAnimationFrame(frame);
    }
    function plant(ev) { if (budget < 20000) budget = 20000; var was = tips.length; seed(ev.clientX, ev.clientY, 4); if (!was) M._hy.raf = requestAnimationFrame(frame); }
    M._hy = { cv: cv, plant: plant, raf: requestAnimationFrame(frame) };
    document.addEventListener('pointerdown', plant);
    M._hy.size = size;
  };
  window.addEventListener('resize', function () { if (M._hy) M._hy.size(); });

  M.startCompost = function () {
    var app = document.getElementById('app');
    var skin = M.skins[M.current];
    var chars = (skin.rotChars || DEBRIS).split('');
    M.startHyphae();
    var tick = 0;
    var id = setInterval(function () {
      tick++;
      var walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) { var p = n.parentNode; return p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
      }), nodes = [], n;
      while ((n = walker.nextNode())) if (n.nodeValue.trim().length > 2) nodes.push(n);
      for (var k = 0; k < 4 && nodes.length; k++) {
        var node = M.pick(nodes), s = node.nodeValue, i = Math.floor(Math.random() * s.length);
        if (s[i] !== ' ' && s[i] !== '\n') node.nodeValue = s.slice(0, i) + M.pick(chars) + s.slice(i + 1);
      }
      if (skin.rot && tick % 12 === 0) { try { skin.rot(app, M, tick); } catch (e) {} }
    }, 140);
    M.timers.push(id);
  };
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kpos = 0;
  document.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (k === KONAMI[kpos]) ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) {
      kpos = 0;
      M.toggleCompost();
    }
  });

  /* ---------- global clicks ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.adunit a, .adunit button')) M.egg('ad');
    if (e.target.closest && e.target.closest('[data-palette]')) { e.preventDefault(); M.openPalette(); return; }
    var t = e.target.closest ? e.target.closest('[data-view],[data-export],[data-fortune]') : null;
    if (!t) return;
    if (t.hasAttribute('data-view')) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      M.setView(t.getAttribute('data-view'));
    } else if (t.hasAttribute('data-export')) {
      e.preventDefault();
      M.download(t.getAttribute('data-export'));
    } else if (t.hasAttribute('data-fortune')) {
      e.preventDefault();
      M.toast(M.fortune(), 5000);
    }
  });
  window.addEventListener('popstate', function (e) {
    var v = (e.state && e.state.view) || new URL(location.href).searchParams.get('view') || 'plain';
    if (v !== M.current) M.setView(v, false);
  });


  /* ---------- skip link, palette, shortcuts, first-visit hint ---------- */
  M.addSkipLink = function () {
    if (document.getElementById('skip-link')) return;
    var a = document.createElement('a');
    a.id = 'skip-link'; a.href = '#app'; a.textContent = 'Skip to content';
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var app = document.getElementById('app');
      if (!app) return;
      if (!app.hasAttribute('tabindex')) app.setAttribute('tabindex', '-1');
      app.focus(); try { app.scrollIntoView(); } catch (x) {}
    });
    document.body.insertBefore(a, document.body.firstChild);
  };

  var NOKEYS = { terminal: 1, nokia: 1, tv: 1 };
  function isTyping(e) {
    function is(n) { return n && n.tagName && (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable); }
    return is(e.target) || is(document.activeElement);
  }
  function keysCaptured() { var s = M.skins[M.current]; return !!(NOKEYS[M.current] || (s && s.keys === true)); }
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  var chord = isMac ? 'Cmd+K' : 'Ctrl+K';

  M.step = function (d) {
    var list = M.visible(), i = list.indexOf(M.current);
    if (!list.length) return;
    M.setView(list[(i < 0 ? (d > 0 ? -1 : 0) : i) + d < 0 ? list.length - 1 : ((i < 0 ? (d > 0 ? -1 : 0) : i) + d) % list.length]);
  };

  var pal = null;
  function closePal() {
    if (!pal) return;
    var p = pal; pal = null;
    p.root.remove();
    ['bar', 'app'].forEach(function (id) { var n = document.getElementById(id); if (n) n.removeAttribute('inert'); });
    if (p.prev && document.contains(p.prev) && p.prev.focus) { try { p.prev.focus(); } catch (e) {} }
  }
  function openShell(label, inner) {
    closePal();
    var root = document.createElement('div');
    root.id = 'myc-pal';
    root.innerHTML = '<div class="pal-box" role="dialog" aria-modal="true" aria-label="' + M.esc(label) + '">' + inner + '</div>';
    var prev = document.activeElement;
    document.body.appendChild(root);
    ['bar', 'app'].forEach(function (id) { var n = document.getElementById(id); if (n) n.setAttribute('inert', ''); });
    pal = { root: root, prev: prev, box: root.firstChild };
    /* keys typed in the dialog stop here, so views and the Konami handler never see them */
    root.addEventListener('keydown', function (e) { e.stopPropagation(); });
    root.addEventListener('mousedown', function (e) { if (e.target === root) closePal(); });
    return pal;
  }
  function trapKeys(e) {
    if (!pal) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePal(); return; }
    if (e.key === 'Tab') {
      var f = [].slice.call(pal.box.querySelectorAll('input, button, a[href]:not([role=option]), [tabindex="0"]'));
      if (!f.length) { e.preventDefault(); return; }
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
    if (!pal.box.contains(e.target)) e.stopPropagation();
  }
  document.addEventListener('keydown', function (e) { if (pal) trapKeys(e); }, true);
  document.addEventListener('keyup', function (e) { if (pal) e.stopPropagation(); }, true);

  function fz(q, s, loose) {
    s = String(s || '').toLowerCase();
    var i = s.indexOf(q);
    if (i >= 0) return 100 - Math.min(i, 60) + (i === 0 ? 30 : 0);
    if (!loose || q.length < 3) return 0;
    var p = 0, gaps = 0, last = -1;
    for (var k = 0; k < s.length && p < q.length; k++) if (s.charAt(k) === q.charAt(p)) { if (last >= 0 && k - last > 1) gaps++; last = k; p++; }
    return p === q.length ? Math.max(1, 25 - gaps * 4) : 0;
  }
  function paletteItems() {
    var cur = M.current, out = [];
    var mine = store.get('startView', null);
    out.push({ g: 'Action', label: 'Random view', run: function () { var l = M.visible().filter(function (n) { return n !== cur; }); if (l.length) M.setView(M.pick(l)); } });
    out.push({ g: 'Action', label: 'Copy link to this view', run: function () {
      var u = new URL(location.href); u.hash = '';
      u.searchParams.delete('egg'); u.searchParams.delete('compost');
      if (cur === 'plain') u.searchParams.delete('view'); else u.searchParams.set('view', cur);
      var url = u.href;
      function done() { M.toast('Link copied: ' + url, 3500); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { M.toast(url, 6000); });
      else M.toast(url, 6000);
    } });
    if (mine === cur) out.push({ g: 'Action', label: 'Forget my start view', run: function () { try { localStorage.removeItem('myc.startView'); } catch (e) {} M.toast('Start view forgotten. The site picks a random view again.'); } });
    else out.push({ g: 'Action', label: 'Make this my start view', extra: 'default home', run: function () { store.set('startView', cur); M.toast('Saved. This site will open on the ' + (M.skins[cur].label || cur) + ' view.'); } });
    if (typeof M.setHoliday === 'function') out.push({ g: 'Action', label: 'Turn holiday decorations ' + (M.occasion ? 'off' : 'on'), extra: 'christmas snow', run: function () { M.setHoliday(!M.occasion); } });
    out.push({ g: 'Action', label: 'Keyboard shortcuts', extra: 'help keys', run: function () { setTimeout(M.openHelp, 0); } });
    M.visible().forEach(function (n) {
      var s = M.skins[n];
      out.push({ g: 'View', label: (s.label || n) + (n === cur ? ' (current)' : ''), key: s.label || n, extra: s.title, href: n === 'plain' ? './' : '?view=' + n, run: function () { M.setView(n); } });
    });
    M.PAGES.forEach(function (q) { out.push({ g: 'Page', label: q[1], extra: q[0], href: q[0] + '/' }); });
    (H.works || []).forEach(function (w) {
      var u = M.href(w);
      out.push({ g: 'Work', label: w.title, extra: (w.tags || []).join(' ') + ' ' + (w.blurb || ''), sub: w.blurb,
        href: u ? (M.dead(u) ? M.wayback(u) : u) : null, run: u ? null : function () { M.setView('encyclopedia'); } });
    });
    return out;
  }
  function paletteFilter(all, q) {
    q = q.toLowerCase().trim();
    if (!q) return all.filter(function (it) { return it.g === 'Action' || it.g === 'View'; });
    var toks = q.split(/\s+/);
    return all.map(function (it) {
      var sc = 0;
      for (var i = 0; i < toks.length; i++) {
        var t = toks[i], a = Math.max(fz(t, it.key || it.label, true) * 2, fz(t, it.label, true) * 2, fz(t, it.extra, false) * .6);
        if (!a) return { it: it, sc: 0 };
        sc += a;
      }
      return { it: it, sc: sc };
    }).filter(function (r) { return r.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 14).map(function (r) { return r.it; });
  }
  M.openPalette = function () {
    var all = paletteItems(), res = [], sel = 0;
    var p = openShell('Command palette',
      '<div class="pal-head"><input class="pal-input" type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" ' +
      'aria-label="Search views, pages, works and actions" placeholder="Search views, pages, works, actions" autocomplete="off" spellcheck="false">' +
      '<button type="button" class="pal-x" aria-label="Close">esc</button></div>' +
      '<ul id="pal-list" role="listbox" aria-label="Results"></ul><p class="pal-foot" id="pal-count" role="status" aria-live="polite"></p>' +
      '<p class="pal-foot">Up and down to move, Enter to open, Esc to close.</p>');
    var input = p.box.querySelector('input'), list = p.box.querySelector('#pal-list'), count = p.box.querySelector('#pal-count');
    function draw() {
      list.innerHTML = res.map(function (it, i) {
        var attrs = 'role="option" id="pal-o' + i + '" aria-selected="' + (i === sel) + '" tabindex="-1" href="' + M.esc(it.href || '#') + '"';
        return '<li role="presentation"><a ' + attrs + ' data-i="' + i + '"' + (i === sel ? ' class="sel"' : '') + '><span class="pal-g">' + it.g + '</span> ' +
          '<span class="pal-l">' + M.esc(it.label) + '</span>' + (it.sub ? '<span class="pal-s">' + M.esc(it.sub.length > 90 ? it.sub.slice(0, 88) + '…' : it.sub) + '</span>' : '') + '</a></li>';
      }).join('');
      count.textContent = res.length ? res.length + ' result' + (res.length === 1 ? '' : 's') : 'No results';
      if (res.length) { input.setAttribute('aria-activedescendant', 'pal-o' + sel); var el = list.querySelector('.sel'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    function refresh() { res = paletteFilter(all, input.value); sel = 0; draw(); }
    function go(i) {
      var it = res[i]; if (!it) return;
      var a = list.querySelector('[data-i="' + i + '"]');
      if (it.run) { closePal(); it.run(); }
      else if (it.href) { closePal(); location.href = it.href; }
    }
    input.addEventListener('input', refresh);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (res.length) { sel = (sel + 1) % res.length; draw(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (res.length) { sel = (sel - 1 + res.length) % res.length; draw(); } }
      else if (e.key === 'Home' && e.ctrlKey) { sel = 0; draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
    });
    list.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-i]'); if (!a) return;
      var it = res[+a.getAttribute('data-i')];
      if (e.ctrlKey || e.metaKey || e.shiftKey) { if (it && it.href && !it.run) { closePal(); } return; }
      e.preventDefault(); go(+a.getAttribute('data-i'));
    });
    p.box.querySelector('.pal-x').addEventListener('click', closePal);
    refresh();
    input.focus();
  };
  M.openHelp = function () {
    var rows = [[chord + ' or /', 'Open the command palette'], ['[', 'Previous view'], [']', 'Next view'], ['?', 'Show this list'], ['Esc', 'Close a dialog'],
      ['Up Up Down Down Left Right Left Right B A', 'You will know']];
    var p = openShell('Keyboard shortcuts',
      '<div class="pal-head"><h2 class="pal-h">Keyboard shortcuts</h2><button type="button" class="pal-x" aria-label="Close">esc</button></div>' +
      '<table class="pal-keys">' + rows.map(function (r) { return '<tr><th scope="row"><kbd>' + M.esc(r[0]) + '</kbd></th><td>' + M.esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="pal-foot">Single-key shortcuts are off while you type, and in the Terminal, Nokia and TV views, which use the keys themselves. ' + chord + ' works everywhere.</p>');
    p.box.querySelector('.pal-x').addEventListener('click', closePal);
    p.box.querySelector('.pal-x').focus();
  };

  document.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    var k = e.key;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (k === 'k' || k === 'K')) { e.preventDefault(); M.openPalette(); return; }
    if (pal || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (isTyping(e) || keysCaptured()) return;
    if (k === '/' && !e.shiftKey) { e.preventDefault(); M.openPalette(); }
    else if (k === '?') { e.preventDefault(); M.openHelp(); }
    else if (!e.shiftKey && (k === '[' || k === ']')) { M.step(k === ']' ? 1 : -1); }
  });

  /* first visit: one small pointer to the view bar and the palette. Shown once, ever. */
  M.hintMaybe = function () {
    if (store.get('hintSeen', false) || document.getElementById('myc-hint')) return;
    store.set('hintSeen', true);
    var h = document.createElement('div');
    h.id = 'myc-hint'; h.setAttribute('role', 'status');
    h.innerHTML = '<span>This site has many looks. Pick one here, or press ' + chord + '.</span> <button type="button" aria-label="Dismiss">&times;</button>';
    function bye() { clearTimeout(t); h.remove(); }
    h.addEventListener('click', bye);
    document.body.appendChild(h);
    var t = setTimeout(bye, 12000);
  };

  M.boot = function () {
    var params = new URL(location.href).searchParams;
    var start = params.get('view');
    if (!start || !M.skins[start]) {
      var mine = store.get('startView', null);
      if (!params.get('view') && mine && M.skins[mine] && M.visible().indexOf(mine) >= 0) start = mine;
      else {
        var pool = M.order.filter(function (n) { return !M.skins[n].hidden; });
        start = pool[Math.floor(Math.random() * pool.length)];
        /* on phones the two desktop parodies give way to the phone parody (random pick only) */
        if (!params.get('view') && (start === 'desktop' || start === 'aero') && M.skins.nokia &&
            window.matchMedia && matchMedia('(max-width: 600px) and (pointer: coarse)').matches) start = 'nokia';
      }
    }
    M.setView(start, false);
    /* tag the first history entry so Back can return to it, even when the address has no ?view= */
    try { history.replaceState({ view: M.current }, '', location.href); } catch (e) {}
    M.addSkipLink();
    M.hintMaybe();
    if (params.get('egg') === 'source') M.egg('source');
    if (params.get('holiday') === '1' && !M.holiday) M.setHoliday(true);
    else if (M.holidayBoot) M.holidayBoot();
    M._booted = true;
    if (params.get('compost') === '1') M.toggleCompost(true);
    if (!store.get('visited', false)) { store.set('visited', true); }
    console.log('%cmyceliation', 'font:bold 20px monospace', '\nThe data behind every view is /data/hub.json. Agents: read /AGENTS.md.\nTry the Konami code.');
  };
})();
