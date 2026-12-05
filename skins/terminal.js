/* terminal: a BBS-style shell over the same data. Type help. */
MYC.register('terminal', {
  label: 'terminal',
  title: 'Terminal',
  rotChars: '\ufffd#%&$@0123456789abcdef',
  rot: function (app, M) {
    var out = app.querySelector('.out');
    if (!out) return;
    var hex = Math.floor(Math.random() * 0xffffff).toString(16);
    var lines = ['segmentation fault (core dumped into the soil)', 'warning: inode 0x' + hex + ' has begun to fruit', 'kernel: hypha detected in /dev/null; it is eating the nothing',
      'fsck: 3 orphaned files found; adopting them', 'warning: memory is decomposing faster than it is allocated', 'mycelium[' + (Math.random() * 9999 | 0) + ']: connected to ' + M.pick(M.H.works).id];
    var d = document.createElement('div'); d.className = 'err'; d.textContent = M.pick(lines); out.appendChild(d);
  },
  docTitle: 'myceliation: tty1',
  render: function (app, H, M) {
    var e = M.esc;
    var hist = M.store.get('term.hist', []), hpos = hist.length;
    /* phosphor: random green or amber on each load, unless the visitor chose one with `color` */
    var color = M.store.get('term.color', null) || (Math.random() < .5 ? 'green' : 'amber');
    app.innerHTML = '<div class="term c-' + color + '"><div class="out" aria-live="polite"></div>' +
      '<form class="line"><label><span class="ps">guest@myceliation:~$</span> <input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="command"></label></form></div>';
    var term = app.querySelector('.term'), out = app.querySelector('.out'), input = app.querySelector('input');
    var ids = H.works.map(function (w) { return w.id; });

    function print(html, cls) { var d = document.createElement('div'); d.className = cls || ''; d.innerHTML = html; out.appendChild(d); }
    function pre(text) { print('<pre>' + e(text) + '</pre>'); }
    function pad(s, n) { s = String(s); return s.length >= n ? s.slice(0, n - 1) + '…' : s + Array(n - s.length + 1).join(' '); }
    function lsrow(w) {
      return '<span class="dim">' + pad(w.status, 10) + '</span>' + pad(w.kind, 10) + '<a href="#" data-cmd="cat ' + w.id + '">' + e(w.id) + '</a>' + pad('', Math.max(1, 22 - w.id.length)) + e(w.title);
    }

    var CMDS = {
      help: ['print this manual', function () {
        pre('MSH(1)                  myceliation shell manual                  MSH(1)\n\n' +
          'NAME\n     msh - the myceliation shell\n\nSYNOPSIS\n     command [argument ...]\n\nDESCRIPTION\n' +
          '     msh reads one command per line. Commands operate on the works and\n     links listed in hub.json.\n\nCOMMANDS\n' +
          Object.keys(CMDS).filter(function (k) { return !CMDS[k][2]; }).map(function (k) { return '     ' + pad(k, 13) + CMDS[k][0]; }).join('\n') +
          '\n\nKEYS\n     Tab completes command names and work ids. Up and Down recall\n     history. Ctrl-L clears the screen. Underlined words are commands;\n     click one to run it.\n\n' +
          'FILES\n     /data/hub.json    the only data file\n\nBUGS\n     Everything decomposes. See compost.\n');
      }],
      ls: ['list works; filter by status, kind or subject', function (a) {
        var f = a[0];
        var list = H.works.filter(function (w) {
          if (!f) return true;
          var ph = M.phylum(w.phylum);
          return w.status === f || w.kind === f || ph.key === f;
        });
        if (!list.length) return print('ls: ' + e(f) + ': no such status, kind or subject (subjects: ' + H.phyla.map(function (p) { return p.key; }).join(' ') + ')', 'err');
        print('<pre>' + list.map(lsrow).join('\n') + '\n\n' + list.length + ' item(s)</pre>');
      }],
      cat: ['print one work: cat id', function (a) {
        var w = M.work(a[0]);
        if (!w) return print('cat: ' + e(a[0] || '') + ': no such work (try <a href="#" data-cmd="ls">ls</a>)', 'err');
        var u = M.href(w), ph = M.phylum(w.phylum);
        print('<pre><b>' + e(w.title.toUpperCase()) + '</b>\n' + e(Array(w.title.length + 1).join('=')) + '\n' +
          'status   ' + e(w.status) + '\nkind     ' + e(w.kind) + '\nsubject  ' + e(ph.name) + '\nyear     ' + w.year + '\n' +
          'address  ' + (u ? M.a(u, u) : 'none') + '\n' + (w.repo ? 'source   ' + M.a(w.repo, w.repo) + '\n' : '') +
          'tags     ' + w.tags.map(function (t) { return '<a href="#" data-cmd="grep ' + e(t) + '">' + e(t) + '</a>'; }).join(', ') + '\n\n' +
          e(wrap(w.blurb + (w.more ? ' ' + w.more : ''), 72)) + (u ? '\n\n<a href="#" data-cmd="open ' + w.id + '">open ' + w.id + '</a>' : '') + '</pre>');
      }],
      open: ['open a work in the browser: open id', function (a) {
        var w = M.work(a[0]), u = w && M.href(w);
        if (!u) return print('open: ' + e(a[0] || '') + ': no address', 'err');
        print('Opening ' + e(u) + ' …');
        setTimeout(function () { location.href = u; }, 600);
      }],
      grep: ['search all entries: grep word ...', function (a) {
        var r = M.search(a.join(' '));
        if (!r.length) return print('grep: no matches', 'err');
        print('<pre>' + r.map(function (it) {
          return (it.type === 'work' ? '<a href="#" data-cmd="cat ' + it.id + '">' + e(it.id) + '</a>' + pad('', Math.max(1, 24 - it.id.length)) : pad(it.type, 24)) + M.a(it.url, it.title);
        }).join('\n') + '</pre>');
      }],
      tags: ['list tags by frequency', function () {
        print('<pre>' + M.tagCounts().slice(0, 40).map(function (t) {
          return pad(Array(Math.min(t.n, 8) + 1).join('█'), 9) + '<a href="#" data-cmd="grep ' + e(t.tag) + '">' + e(t.tag) + '</a>';
        }).join('\n') + '</pre>');
      }],
      links: ['list sites this one links to', function () {
        print('<pre>' + H.links.map(function (l) { return M.a(l.url, pad(l.title, 30)) + e(l.blurb); }).join('\n') + '</pre>');
      }],
      log: ['print the change log', function () { pre(H.log.map(function (l) { return pad(l.date, 12) + l.text; }).join('\n')); }],
      ring: ['webring: ring [next | prev | random]', function (a) {
        var g = a[0];
        if (g === 'next' || g === 'prev' || g === 'random') { print('Following the ring ' + e(g) + ' …'); setTimeout(function () { location.href = M.ringHref(g); }, 500); return; }
        print('<pre>' + e(H.ring.name) + '\n' + e(wrap(H.ring.blurb, 72)) + '\n\n' + H.ring.members.map(function (m) { return '  ' + M.a(m.url, m.title); }).join('\n') +
          '\n\n<a href="#" data-cmd="ring prev">ring prev</a>  <a href="#" data-cmd="ring random">ring random</a>  <a href="#" data-cmd="ring next">ring next</a></pre>');
      }],
      contact: ['print contact details', function () {
        print('<pre>' + e(wrap(H.site.contact.text, 72)) + '\n' + e(wrap(H.site.contact.note, 72)) + '</pre>' + M.contactForm());
      }],
      export: ['save the data: export json | txt | csv | bookmarks | opml', function (a) {
        if (!M.exportMeta[a[0]]) return print('usage: export ' + Object.keys(M.exportMeta).map(function (k) { return '<a href="#" data-cmd="export ' + k + '">' + k + '</a>'; }).join('|'));
        M.download(a[0]); print('Wrote ' + e(M.exportMeta[a[0]][0]) + ' to your downloads.');
      }],
      view: ['switch view: view name', function (a) {
        if (!a[0] || !M.skins[a[0]] || (M.skins[a[0]].hidden && !M.store.get('unlocked', false))) {
          return print('views: ' + M.visible().map(function (n) { return '<a href="#" data-cmd="view ' + n + '">' + n + '</a>'; }).join(' '));
        }
        M.setView(a[0]);
      }],
      fortune: ['print a random adage', function () { pre(M.fortune()); }],
      say: ['speak text aloud: say text ...', function (a) {
        var t = a.join(' ') || M.fortune();
        if (!window.speechSynthesis) return print('say: this computer has no speech engine.', 'err');
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(t); u.rate = .85; u.pitch = .4;
        window.speechSynthesis.speak(u); M.egg('say'); pre('(speaking) ' + t);
      }],
      compost: ['toggle compost mode', function () { M.toggleCompost(); }],
      mushroomsay: ['a mushroom says text', function (a) {
        var msg = a.length ? a.join(' ') : M.fortune();
        var line = Array(msg.length + 3).join('-');
        pre(' ' + line + '\n< ' + msg + ' >\n ' + line + '\n        \\\n         \\   .-"""-.\n          \\ / o  o \\\n           (________)\n              |  |\n              |__|');
      }],
      color: ['set phosphor: color green | amber | white | blue', function (a) {
        var c = a[0];
        if (['green', 'amber', 'white', 'blue'].indexOf(c) < 0) return print('usage: color green|amber|white|blue', 'err');
        term.className = 'term c-' + c; color = c; M.store.set('term.color', c);
      }],
      whoami: ['print user name', function () { pre('guest'); }],
      date: ['print date and time', function () { pre(new Date().toString()); }],
      uname: ['print system name', function () { pre('Myceliation myceliation.github.io 4.4-SAPROTROPH Myceliation 4.4-SAPROTROPH #0: ' + H.site.updated + ' GENERIC i386'); }],
      history: ['print command history', function () { pre(hist.map(function (h, i) { return pad(i + 1, 5) + h; }).join('\n')); }],
      clear: ['clear the screen', function () { out.innerHTML = ''; }],
      motd: ['print the login message', function () { motd(); }],
      sudo: ['', function () { M.egg('sudo'); print('guest is not in the sudoers file. This incident will be composted.', 'err'); }, true],
      rm: ['', function () { print('rm: permission denied (everything here is already decomposing)', 'err'); }, true],
      exit: ['', function () { print('logout: there is no login to leave. try <a href="#" data-cmd="view plain">view plain</a>'); }, true],
      vim: ['', function () { print('vim: not installed. use ed(1).'); }, true],
      ':q': ['', function () { print('?'); }, true],
      emacs: ['', function () { print('emacs: not installed. M-x compost-mode is bound to the Konami code.'); }, true],
      ping: ['', function () { pre('PING myceliation.github.io: 56 data bytes\n64 bytes: icmp_seq=0 ttl=64 time=0.000 ms (it is already here)'); }, true],
      cd: ['', function () { pre('cd: no directories; the network is flat'); }, true],
      pwd: ['', function () { pre('/home/guest/underground'); }, true],
      hello: ['', function () { pre('hello.'); }, true],
      starwars: ['watch Star Wars in text (opens asciimation.co.nz)', function () { CMDS.telnet[1](['towel.blinkenlights.nl']); }],
      telnet: ['open a telnet session: telnet towel.blinkenlights.nl', function (a) {
        if (!a[0]) return print('usage: telnet host', 'err');
        if (!/towel|blinkenlights|starwars|asciimation/i.test(a[0])) return print('telnet: ' + e(a[0]) + ': Connection refused. The host has decomposed.', 'err');
        var win = window.open('https://www.asciimation.co.nz/', '_blank', 'noopener');
        pre('Trying 94.142.241.111...\nConnected to towel.blinkenlights.nl.\nEscape character is \'^]\'.\n\n' +
          (win ? 'The towel no longer answers. Episode IV, in text, opened in a new window.' : 'The towel no longer answers. Episode IV, in text: https://www.asciimation.co.nz/') + '\nConnection closed by foreign host.');
      }],
      sl: ['steam locomotive (for when you meant ls)', function () {
        var art = ['  (@@)  (  )  (@)  ( )   @@    ()    @     O', ' (   )', '  (@@@@)', '    (    )', '   ___ __', '  |_o_|  \\__        .--------.', ' _|___|_____\\_____o_|  SAP98 |__',
          '|  ___    |    |   |        |  |', '|_|   |___|____|___|________|__|_', '  (O)  (O)   (O)      (O)  (O)'];
        var d = document.createElement('pre'); d.className = 'sl'; out.appendChild(d);
        var W = 78, x = W, wid = 0;
        art.forEach(function (l) { wid = Math.max(wid, l.length); });
        input.disabled = true;
        (function go() {
          var pad = Array(Math.max(0, x) + 1).join(' ');
          d.textContent = art.map(function (l) { return (pad + (x < 0 ? l.slice(-x) : l)).slice(0, W); }).join('\n');
          x -= 2;
          if (x > -wid) setTimeout(go, 40); else { d.remove(); input.disabled = false; input.focus(); }
        })();
      }],
      matrix: ['falling code until you press a key', function () {
        var cv = document.createElement('canvas'), g = cv.getContext('2d');
        cv.className = 'mtx'; cv.width = Math.ceil(term.clientWidth / 10); cv.height = Math.ceil(window.innerHeight / 18);
        cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;image-rendering:pixelated;z-index:50;background:#000;';
        document.body.appendChild(cv);
        var fg = getComputedStyle(term).getPropertyValue('--fg').trim() || '#9ef7a4';
        var cols = [], CW = 10, CH = 18;
        cv.width = Math.ceil(window.innerWidth / CW) * CW; cv.height = Math.ceil(window.innerHeight / CH) * CH;
        for (var i = 0; i < cv.width / CW; i++) cols.push(Math.floor(Math.random() * -40));
        var glyphs = 'ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789~:.=*+-<>¦', t;
        g.font = '16px monospace';
        function tick() {
          g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, cv.width, cv.height);
          g.fillStyle = fg;
          cols.forEach(function (y, i) { if (y >= 0) g.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * CW, y * CH); cols[i] = y * CH > cv.height && Math.random() > .97 ? 0 : y + 1; });
        }
        t = setInterval(tick, 55);
        function stop() { clearInterval(t); cv.remove(); document.removeEventListener('keydown', stop, true); cv.removeEventListener('pointerdown', stop); input.focus(); }
        setTimeout(function () { document.addEventListener('keydown', stop, true); cv.addEventListener('pointerdown', stop); }, 300);
      }],
      tree: ['print every work as a tree, by subject', function () {
        var lines = ['/'];
        H.phyla.forEach(function (ph, pi) {
          var ws = H.works.filter(function (w) { return w.phylum === ph.id; }), last = pi === H.phyla.length - 1;
          lines.push((last ? '`-- ' : '|-- ') + ph.name.toLowerCase().replace(/\s+/g, '-'));
          ws.forEach(function (w, wi) { lines.push((last ? '    ' : '|   ') + (wi === ws.length - 1 ? '`-- ' : '|-- ') + w.id); });
        });
        lines.push('', H.phyla.length + ' directories, ' + H.works.length + ' files');
        pre(lines.join('\n'));
      }],
      yes: ['print y until it stops', function (a) { pre(Array(240).join((a.join(' ') || 'y') + '\n')); }],
      cowsay: ['', function (a) { CMDS.mushroomsay[1](a); }, true],
      xyzzy: ['', function () { pre('Nothing happens.'); }, true],
      make: ['', function (a) { print('make: *** No rule to make target \'' + e(a.join(' ') || 'all') + '\'.  Stop.', 'err'); }, true]
    };
    CMDS.dir = CMDS.ls; CMDS.type = CMDS.cat; CMDS.man = CMDS.help; CMDS.cls = CMDS.clear; CMDS.search = CMDS.grep; CMDS.cowsay = CMDS.mushroomsay;
    ['dir', 'type', 'man', 'cls', 'search', 'cowsay'].forEach(function (k) { CMDS[k] = [CMDS[k][0], CMDS[k][1], true]; });

    function wrap(s, n) {
      var words = String(s).split(' '), lines = [], cur = '';
      words.forEach(function (w) { if ((cur + ' ' + w).trim().length > n) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
      if (cur) lines.push(cur);
      return lines.join('\n');
    }
    function run(line) {
      line = line.trim();
      print('<span class="ps">guest@myceliation:~$</span> ' + e(line), 'echo');
      if (!line) return;
      hist.push(line); if (hist.length > 100) hist.shift(); hpos = hist.length; M.store.set('term.hist', hist);
      var parts = line.split(/\s+/), cmd = parts[0].toLowerCase(), args = parts.slice(1);
      if (cmd === 'rm' || CMDS[cmd]) CMDS[cmd][1](args);
      else if (M.work(cmd)) CMDS.cat[1]([cmd]);
      else print('msh: ' + e(cmd) + ': command not found (type <a href="#" data-cmd="help">help</a>)', 'err');
      window.scrollTo(0, document.body.scrollHeight);
    }
    function motd() {
      var live = H.works.filter(function (w) { return w.status === 'live'; }).length;
      print('<pre class="banner">' + e(H.banners.terminal) + '</pre>');
      var d = new Date();
      pre('Last login: ' + d.toString().slice(0, 24) + ' on ttyp0\n' +
        'Myceliation 4.4-SAPROTROPH (GENERIC) #0: ' + H.site.updated + '\n\n' +
        'Welcome to myceliation. ' + H.works.length + ' works (' + live + ' live), ' + H.links.length + ' links out.\n' +
        'All files are under the Viral Public License. Copy them.\n\n' + M.fortune() + '\n');
      print('Type <a href="#" data-cmd="help">help</a> for the manual, <a href="#" data-cmd="ls live">ls live</a> for published works, or <a href="#" data-cmd="tags">tags</a> for subjects.');
    }

    app.querySelector('form.line').addEventListener('submit', function (ev) { ev.preventDefault(); var v = input.value; input.value = ''; run(v); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowUp' && hist.length) { ev.preventDefault(); hpos = Math.max(0, hpos - 1); input.value = hist[hpos] || ''; }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); hpos = Math.min(hist.length, hpos + 1); input.value = hist[hpos] || ''; }
      else if (ev.key === 'Tab') {
        ev.preventDefault();
        var parts = input.value.split(' '), last = parts[parts.length - 1];
        var pool = parts.length === 1 ? Object.keys(CMDS).filter(function (k) { return !CMDS[k][2]; }) : ids.concat(Object.keys(M.exportMeta), M.order);
        var m = pool.filter(function (x) { return x.indexOf(last) === 0; });
        if (m.length === 1) { parts[parts.length - 1] = m[0]; input.value = parts.join(' ') + ' '; }
        else if (m.length > 1) print(m.join('  '), 'dim');
      }
      else if (ev.key === 'l' && ev.ctrlKey) { ev.preventDefault(); out.innerHTML = ''; }
    });
    term.addEventListener('click', function (ev) {
      var c = ev.target.closest('[data-cmd]');
      if (c) { ev.preventDefault(); run(c.getAttribute('data-cmd')); input.focus(); return; }
      if (!ev.target.closest('a,input,textarea,select,button') && !window.getSelection().toString()) input.focus();
    });
    motd();
    input.focus();
  }
});
