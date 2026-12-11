/* Saprophyte 98: a desktop with windows, a Start menu and a compost bin. */
MYC.register('desktop', {
  label: 'saprophyte 98',
  title: 'Saprophyte 98',
  rotChars: '\u2591\u2592\u2593\u2588\u2584\u2580',
  rot: function (app, M) {
    var ic = app.querySelectorAll('.desk > .icons .ic:not(.sag)');
    if (ic.length) { var i = M.pick(Array.prototype.slice.call(ic)); i.style.setProperty('--sag', (Math.random() * 30 - 15).toFixed(0) + 'deg'); i.classList.add('sag'); }
    var tt = app.querySelectorAll('.win .tt > span:first-child');
    tt.forEach(function (t) { if (Math.random() < .3 && t.textContent.indexOf('Not Responding') < 0) t.lastChild.nodeValue += ' (Not Responding)'; });
  },
  render: function (app, H, M) {
    var e = M.esc, z = 10, wins = {}, self = this;
    var ICON = {
      folder: '<svg viewBox="0 0 32 32"><path d="M2 8h11l3 3h14v17H2z" fill="#e8c35a" stroke="#000"/><path d="M2 12h28v16H2z" fill="#f5d878" stroke="#000"/></svg>',
      globe: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="#5aa0e8" stroke="#000"/><path d="M3 16h26M16 3c-6 7-6 19 0 26M16 3c6 7 6 19 0 26" fill="none" stroke="#000"/><path d="M8 9c3 2 5 0 7 3s-3 5 0 8M20 6c-1 4 4 5 6 9" fill="none" stroke="#2c6b2c" stroke-width="3"/></svg>',
      bin: '<svg viewBox="0 0 32 32"><path d="M7 9h18l-2 20H9z" fill="#9b7b4f" stroke="#000"/><path d="M5 7h22v3H5z" fill="#c9a676" stroke="#000"/><path d="M12 13v12M16 13v12M20 13v12" stroke="#000"/><path d="M10 6c2-3 5 0 7-3 2 2 4 1 5 3" fill="#6a8f3a" stroke="#000"/></svg>',
      note: '<svg viewBox="0 0 32 32"><path d="M6 3h15l5 5v21H6z" fill="#fff" stroke="#000"/><path d="M21 3v5h5" fill="none" stroke="#000"/><path d="M9 12h13M9 16h13M9 20h13M9 24h9" stroke="#36c"/></svg>',
      mail: '<svg viewBox="0 0 32 32"><path d="M3 8h26v17H3z" fill="#fff" stroke="#000"/><path d="M3 8l13 10L29 8" fill="none" stroke="#000"/></svg>',
      case: '<svg viewBox="0 0 32 32"><path d="M3 11h26v16H3z" fill="#b5651d" stroke="#000"/><path d="M12 11V7h8v4" fill="none" stroke="#000" stroke-width="2"/><path d="M3 17h26" stroke="#000"/></svg>',
      app: '<svg viewBox="0 0 32 32"><path d="M4 5h24v22H4z" fill="#c0c0c0" stroke="#000"/><path d="M4 5h24v5H4z" fill="#000080"/><path d="M8 14h16M8 18h12M8 22h14" stroke="#000"/></svg>',
      ring: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="none" stroke="#000" stroke-width="5"/><circle cx="16" cy="16" r="11" fill="none" stroke="#e8c35a" stroke-width="3"/></svg>',
      voice: '<svg viewBox="0 0 32 32"><path d="M4 12h6l8-6v20l-8-6H4z" fill="#c0c0c0" stroke="#000"/><path d="M22 11c2 3 2 7 0 10M25 8c4 5 4 11 0 16" fill="none" stroke="#000" stroke-width="2"/></svg>',
      run: '<svg viewBox="0 0 32 32"><path d="M3 6h26v20H3z" fill="#c0c0c0" stroke="#000"/><path d="M3 6h26v4H3z" fill="#000080"/><path d="M8 20l5-5-5-5" fill="none" stroke="#000" stroke-width="2"/><path d="M15 21h9" stroke="#000" stroke-width="2"/></svg>',
      globe2: '<svg viewBox="0 0 32 32"><circle cx="16" cy="14" r="11" fill="#cfe8ff" stroke="#000"/><path d="M8 25h16l2 5H6z" fill="#8b5a2b" stroke="#000"/><path d="M12 18c0-3 2-5 4-5s4 2 4 5z" fill="#b33"/><rect x="14.5" y="18" width="3" height="4" fill="#efe6d2"/><circle cx="11" cy="9" r="1" fill="#fff"/><circle cx="20" cy="7" r="1" fill="#fff"/><circle cx="22" cy="13" r="1" fill="#fff"/></svg>',
      midi: '<svg viewBox="0 0 32 32"><rect x="3" y="6" width="26" height="20" fill="#c0c0c0" stroke="#000"/><path d="M6 22V12h3v10M11 22V12h3v10M16 22V12h3v10M21 22V12h3v10" fill="#fff" stroke="#000"/><path d="M8 12v6M13 12v6M18 12v6M23 12v6" stroke="#000" stroke-width="2"/></svg>',
      spore: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="7" fill="#6a8f3a" stroke="#000"/><path d="M16 2v7M16 23v7M2 16h7M23 16h7M6 6l5 5M21 21l5 5M26 6l-5 5M11 21l-5 5" stroke="#000"/></svg>',
      shroom: '<svg viewBox="0 0 32 32"><path d="M3 16C3 8 9 4 16 4s13 4 13 12z" fill="#b33" stroke="#000"/><circle cx="10" cy="11" r="2" fill="#fff"/><circle cx="19" cy="8" r="2" fill="#fff"/><circle cx="23" cy="13" r="1.5" fill="#fff"/><path d="M12 16h8l1 12h-10z" fill="#f2e6cf" stroke="#000"/></svg>'
    };
    var wall = M.store.get('desktop.wall', '#3a6e5f');

    function workRows(list) {
      return '<table class="det"><tr><th>Name</th><th>Type</th><th>Status</th><th>Year</th></tr>' + list.map(function (w) {
        return '<tr><td>' + M.a(M.href(w), w.title) + '</td><td>' + e(w.kind) + '</td><td>' + e(w.status) + '</td><td>' + w.year + '</td></tr>';
      }).join('') + '</table>';
    }
    var APPS = {
      works: { title: 'My Works', icon: 'folder', w: 540, body: function () {
        var list = H.works.filter(function (w) { return w.status !== 'workshop' && w.status !== 'archived'; });
        return '<div class="tb"><span>File</span><span>Edit</span><span>View</span><span>Help</span></div><div class="icons in">' + list.map(function (w) {
          return '<a class="ic" href="#" data-prop="' + w.id + '" title="' + e(w.blurb) + '">' + ICON[w.url ? 'app' : 'note'] + '<span>' + e(w.title) + '</span></a>';
        }).join('') + '</div><div class="status">' + list.length + ' object(s)</div>';
      } },
      links: { title: 'Network Neighborhood', icon: 'globe', w: 520, body: function () {
        return '<div class="tb"><span>File</span><span>View</span><span>Go</span><span>Favorites</span></div><div class="pane">' + H.phyla.map(function (ph) {
          var ls = H.links.filter(function (l) { return l.phylum === ph.id; });
          return ls.length ? '<h4>' + e(ph.name) + '</h4><ul>' + ls.map(function (l) { return '<li>' + M.a(l.url, l.title) + ' — ' + e(l.blurb) + '</li>'; }).join('') + '</ul>' : '';
        }).join('') + '</div>';
      } },
      bin: { title: 'Compost Bin', icon: 'bin', w: 520, body: function () {
        var list = H.works.filter(function (w) { return w.status === 'archived' || w.status === 'workshop'; });
        return '<div class="tb"><span>File</span><span>Edit</span><span>View</span><span>Help</span></div><div class="pane"><p>These items have been archived or are not yet published. Items in the Compost Bin are not deleted. They are decomposed.</p>' + workRows(list) +
          '<p><button data-empty>Empty Compost Bin</button></p></div>';
      } },
      readme: { title: 'README.TXT - Notepad', icon: 'note', w: 560, body: function () {
        return '<div class="tb"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><textarea class="np" spellcheck="false">' + e(readme()) + '</textarea>';
      } },
      log: { title: 'LOG.TXT - Notepad', icon: 'note', w: 480, body: function () {
        return '<div class="tb"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><textarea class="np" spellcheck="false" readonly>' +
          e(H.log.map(function (l) { return l.date + '  ' + l.text; }).join('\r\n')) + '</textarea>';
      } },
      mail: { title: 'Outbox - New Message', icon: 'mail', w: 460, body: function () {
        return '<div class="pane"><p>' + e(H.site.contact.text) + '</p><p>' + e(H.site.contact.note) + '</p>' + M.contactForm() + '</div>';
      } },
      brief: { title: 'My Briefcase', icon: 'case', w: 420, body: function () {
        return '<div class="pane"><p>To keep a copy of this desktop on another disk, click a file below.</p><ul class="exp">' +
          Object.keys(M.exportMeta).map(function (k) { return '<li><a href="#" data-export="' + k + '">' + ICON.note + e(M.exportMeta[k][0]) + '</a></li>'; }).join('') +
          '</ul><p><a href="' + e(M.saveUrl(H.site.url)) + '">Save this site to the Wayback Machine</a></p></div>';
      } },
      ring: { title: H.ring.name, icon: 'ring', w: 340, body: function () {
        return '<div class="pane msgbox"><div class="mi">' + ICON.ring + '</div><p>Continue along the great wheel?</p></div><p class="btnrow">' +
          '<a class="btn" href="' + M.ringHref('prev') + '">&lt; Yes</a> <a class="btn" href="' + M.ringHref('next') + '">Yes &gt;</a> ' +
          '<a class="btn" href="' + M.ringHref('random') + '">Random</a> <button data-close>No</button></p>';
      } },
      fortune: { title: 'fortune.exe', icon: 'shroom', w: 340, body: function () {
        return '<div class="pane msgbox"><div class="mi">' + ICON.shroom + '</div><p>' + e(M.fortune()) + '</p></div><p class="btnrow"><button data-close>OK</button> <button data-again>Another</button></p>';
      } }
    };
    APPS.retrovox = { title: 'Retrovox', icon: 'voice', w: 400, body: function () {
      return '<div class="pane rv"><textarea class="np rv-t" spellcheck="false">Hello. I am a decomposer. Everything you own is already being eaten.</textarea>' +
        '<label>Voice <select class="rv-v"></select></label><label>Speed <input type="range" class="rv-r" min="0.3" max="3" step="0.05" value="0.9"></label>' +
        '<label>Pitch <input type="range" class="rv-p" min="0" max="2" step="0.05" value="0.5"></label>' +
        '<p class="btnrow"><button data-say>Speak</button> <button data-hush>Stop</button></p>' +
        '<p class="small">Note: This preview uses the voices installed on your computer. The full version of Retrovox, with Applio voice conversion, is not yet available.</p></div>';
    }, init: function (w) {
      var sel = w.querySelector('.rv-v'), synth = window.speechSynthesis;
      if (!synth) { w.querySelector('.rv').innerHTML = '<p>Retrovox cannot find a speech engine on this computer.</p>'; return; }
      function fill() {
        var vs = synth.getVoices();
        sel.innerHTML = vs.map(function (v, i) { return '<option value="' + i + '">' + e(v.name) + ' (' + e(v.lang) + ')</option>'; }).join('') || '<option>Default voice</option>';
      }
      fill(); synth.onvoiceschanged = fill;
      var st = document.createElement('p'); st.className = 'small rv-st'; st.textContent = 'Ready.';
      w.querySelector('.rv .btnrow').after(st);
      w.querySelector('[data-say]').onclick = function () {
        var text = w.querySelector('.rv-t').value.trim();
        if (!text) { st.textContent = 'Type something to say first.'; return; }
        synth.cancel();
        /* Chrome drops an utterance queued in the same tick as cancel(), and can stay paused;
           keep a reference so the utterance is not garbage-collected mid-sentence. */
        setTimeout(function () {
          var u = new SpeechSynthesisUtterance(text);
          var v = synth.getVoices()[+sel.value]; if (v) u.voice = v;
          u.rate = +w.querySelector('.rv-r').value; u.pitch = +w.querySelector('.rv-p').value;
          u.onstart = function () { st.textContent = 'Speaking…'; };
          u.onend = function () { st.textContent = 'Done.'; };
          u.onerror = function (ev) { st.textContent = 'The speech engine refused (' + (ev.error || 'unknown error') + '). Try another voice.'; };
          window.__rvU = u;
          synth.resume(); synth.speak(u); M.egg('say');
          st.textContent = 'Starting…';
          setTimeout(function () { if (!synth.speaking && st.textContent === 'Starting…') st.textContent = 'No sound? This browser has no working voice. Try Edge or Chrome, or pick another voice.'; }, 2500);
        }, 60);
      };
      w.querySelector('[data-hush]').onclick = function () { synth.cancel(); st.textContent = 'Stopped.'; };
    } };
    APPS.run = { title: 'Run', icon: 'run', w: 360, body: function () {
      return '<div class="pane msgbox"><div class="mi">' + ICON.run + '</div><p>Type the name of a program, folder, document, or view, and Saprophyte will open it for you.</p></div>' +
        '<form class="runf"><label>Open: <input class="runi" autocomplete="off" spellcheck="false"></label><p class="btnrow"><button type="submit">OK</button> <button type="button" data-close>Cancel</button></p></form>';
    }, init: function (w) {
      var f = w.querySelector('.runf'), inp = w.querySelector('.runi');
      setTimeout(function () { inp.focus(); }, 50);
      f.onsubmit = function (ev) {
        ev.preventDefault();
        var v = inp.value.trim().toLowerCase().replace(/\.(exe|com|bat|sys|vxd|txt|lnk)$/, '');
        close(w);
        if (!v) return;
        if (VIRUSES[v]) return infect(v);
        if (v === 'notepad') return open('readme');
        if (v === 'winver' || v === 'ver') return alertBox('About Saprophyte', 'Saprophyte 98, version 4.10.1998 (soil). This product is licensed to: Everyone. Physical memory available to Saprophyte: as much as rots.');
        if (v === 'compost') return M.toggleCompost();
        if (v === 'iexplore' || v === 'ad' || v === 'ads') return popAd(true);
        if (APPS[v]) return open(v);
        if (M.skins[v] && (!M.skins[v].hidden || M.store.get('unlocked', false))) return M.setView(v);
        var wk = M.work(v); if (wk) return open('prop', wk);
        alertBox(v, 'Cannot find the file \'' + v + '\' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.');
      };
    } };
    function wrap(t, n) {
      var out = [], line = '';
      String(t).split(' ').forEach(function (w) { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
      if (line) out.push(line);
      return out.join('\r\n');
    }
    function readme() {
      var rule = Array(73).join('-'), nl = '\r\n';
      var live = H.works.filter(function (w) { return w.status === 'live'; });
      return ['              MYCELIATION README.TXT', '              Saprophyte 98 Edition', '              ' + M.date(H.site.updated), '', '(c) Copyleft. All rights reversed.', rule, '',
        'How to Use This Document', '------------------------',
        wrap('To view README.TXT on screen in Notepad, maximize the Notepad window. To print README.TXT, click the File menu, and then click Print.', 72), '',
        'CONTENTS', '', '1. ABOUT MYCELIATION', '2. PROGRAMS ON THIS DESKTOP', '3. PUBLISHED WORKS', '4. KNOWN ISSUES', '5. LICENSE', rule, '',
        '1. ABOUT MYCELIATION', '', wrap(H.site.about, 72), '', rule, '',
        '2. PROGRAMS ON THIS DESKTOP', '',
        'My Works               Published works and works in progress.',
        'Network Neighborhood   Other sites this one depends on.',
        'Compost Bin            Archived and unpublished works.',
        'Outbox                 Send a tip, a source, or a correction.',
        'My Briefcase           Save a copy of this desktop to your disk.',
        'Webring                Visit other sites in the mycelial ring.',
        'Retrovox               Read text aloud.', '', rule, '',
        '3. PUBLISHED WORKS', ''].concat(live.map(function (w) { return wrap(w.title + ' (' + (M.href(w) || '') + ')', 72); }))
        .concat(['', rule, '', '4. KNOWN ISSUES', '',
          wrap('- Emptying the Compost Bin may affect the whole planet. Save your work first.', 72),
          wrap('- Some programs may be colonized by fungi. This is expected behavior.', 72),
          wrap('- To turn off pop-up advertisements, click Start, click Settings, and then clear the Show pop-up ads check box.', 72),
          wrap('- Changes you make to this file are not saved.', 72), '', rule, '',
          '5. LICENSE', '', wrap(H.site.license.name + '. ' + H.site.license.summary, 72), '']).join(nl);
    }
    APPS.beatup = { title: 'BEATUP.EXE', icon: 'app', w: 320, body: function () {
      return '<div class="pane msgbox"><div class="mi">' + ICON.app + '</div><p>Loading BEATUP.EXE... The assistant says it cannot help with that.</p></div>';
    }, init: function () { T(function () { location.href = 'shame/?fight=1'; }, 700); } };
    APPS.midi = { title: 'MIDI Player', icon: 'midi', w: 360, body: function () {
      return '<div class="pane">' + JUKEBOX.widget({ inst: 'square' }) + '<p class="small">All tunes are in the public domain. Instruments are synthesized; no sound files are used.</p></div>';
    }, init: function (w) { JUKEBOX.wire(w.querySelector('.jukebox'), function () { M.egg('midi'); }); } };
    APPS.pages = { title: 'My Pages', icon: 'folder', w: 380, body: function () {
      return '<div class="pane"><ul class="np">' + M.PAGES.map(function (q) { return '<li><a href="' + q[0] + '/">' + e(q[1]) + '.htm</a></li>'; }).join('') + '</ul></div>';
    } };
    APPS.gifs = { title: 'Animated GIFs', icon: 'folder', w: 560, body: function () {
      var by = {};
      M.gifList().forEach(function (g) { (by[g.cat] = by[g.cat] || []).push(g); });
      return '<div class="pane gifdir">' + Object.keys(by).sort().map(function (c) {
        return '<h4>' + e(c.toUpperCase()) + ' <small>(' + by[c].length + ' objects)</small></h4><div class="gifrow">' + by[c].map(function (g) { return M.gifImg(g, 'agif', 72); }).join('') + '</div>';
      }).join('') + '<p class="small">' + M.gifCredit() + ' Right-click any picture and choose Save Picture As to keep it.</p></div>';
    } };
    APPS.snowglobe = { title: 'Snow Globe', icon: 'globe2', w: 300, body: function () {
      return '<div class="pane sg"><canvas width="260" height="300" aria-label="A snow globe. Click or drag to shake it."></canvas>' +
        '<p class="btnrow"><button data-wind>Wind up</button> <button data-shake>Shake</button></p></div>';
    }, init: function (w) { snowGlobe(w); } };
    function snowGlobe(w) {
      var cv = w.querySelector('canvas'), g = cv.getContext('2d'), flakes = [], cx = 130, cy = 130, R = 112, alive = true;
      for (var i = 0; i < 140; i++) flakes.push({ x: cx + (Math.random() - .5) * 150, y: cy + 60 + Math.random() * 40, vx: 0, vy: 0, r: 1 + Math.random() * 1.8 });
      function shake(p) { flakes.forEach(function (f) { f.vx = (Math.random() - .5) * 6 * p; f.vy = -2 - Math.random() * 5 * p; }); }
      function draw() {
        if (!alive || !document.body.contains(cv)) return;
        g.clearRect(0, 0, 260, 300);
        var bg = g.createRadialGradient(cx - 30, cy - 40, 10, cx, cy, R); bg.addColorStop(0, '#eaf6ff'); bg.addColorStop(1, '#7fb2d9');
        g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, R, 0, 6.28); g.fill();
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 6.28); g.clip();
        g.fillStyle = '#f4f8fb'; g.beginPath(); g.ellipse(cx, cy + 92, 120, 34, 0, 0, 6.28); g.fill();
        g.fillStyle = '#efe6d2'; g.fillRect(cx - 18, cy + 30, 36, 34);
        g.fillStyle = '#6b3f1d'; g.fillRect(cx - 7, cy + 44, 14, 20);
        g.fillStyle = '#b33'; g.beginPath(); g.ellipse(cx, cy + 32, 46, 30, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#fff'; [[-25, 18], [0, 12], [22, 20], [-10, 22], [12, 26]].forEach(function (d) { g.beginPath(); g.arc(cx + d[0], cy + 32 - d[1], 4, 0, 6.28); g.fill(); });
        g.fillStyle = '#fff';
        flakes.forEach(function (f) {
          f.vy += .05; f.vx *= .985; f.vy *= .985; f.x += f.vx; f.y += f.vy * .5 + .25;
          var dx = f.x - cx, dy = f.y - cy, d = Math.sqrt(dx * dx + dy * dy);
          if (d > R - 3) { f.x = cx + dx / d * (R - 3); f.y = cy + dy / d * (R - 3); f.vx *= -.3; f.vy *= -.3; }
          if (f.y > cy + 80) { f.y = cy + 80 + Math.random() * 6; f.vy = 0; f.vx *= .5; }
          g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.28); g.fill();
        });
        g.restore();
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(cx - 20, cy - 30, 70, 3.6, 4.4); g.stroke();
        g.fillStyle = '#5a3a1e'; g.beginPath(); g.moveTo(cx - 90, cy + 98); g.lineTo(cx + 90, cy + 98); g.lineTo(cx + 110, 290); g.lineTo(cx - 110, 290); g.closePath(); g.fill();
        g.fillStyle = '#e8c35a'; g.font = 'bold 12px Tahoma, sans-serif'; g.textAlign = 'center'; g.fillText('GREETINGS FROM THE UNDERGROUND', cx, 278);
        requestAnimationFrame(draw);
      }
      cv.addEventListener('pointerdown', function () { shake(1); });
      cv.addEventListener('pointermove', function (e) { if (e.buttons) shake(.4); });
      w.querySelector('[data-shake]').onclick = function () { shake(1.2); };
      w.querySelector('[data-wind]').onclick = function () { JUKEBOX.play('jingle', 'musicbox'); shake(.6); };
      shake(1); draw();
    }

    /* ---------- the desktop buddy ---------- */
    var ELF_JOKES = [
      'Why did the mushroom get invited to every party? Because he was a fungi.',
      'What room has no doors and no windows? A mushroom.',
      'Why did the toadstool go to the doctor? It was feeling a little moldy.',
      'What did the log say to the fungus? You are breaking me down. In a good way.',
      'Knock knock. Who is there? Decay. Decay who? Decay is coming for all of us. Happy holidays!',
      "Why did the spore get a job at the bakery? It wanted to rise.",
      "Why was the mushroom so good at making friends? It had great spore-chemistry.",
      "What did the fungus tell the computer repair shop? My hard drive is full of mold.",
      "Why did the mushroom install a pop-up blocker? New windows kept sprouting everywhere.",
      "What do you call a mushroom with a dial-up connection? A modem with a cap.",
      "Why did the elf's computer smell funny? The cookies were growing mold.",
      "Why did the mushroom get kicked off the phone line? It kept leaving spore messages.",
      "What did the decomposer say when the laptop crashed? Give me a minute, I will recycle it.",
      "Why was the old computer so popular with fungi? It had a warm, damp motherboard.",
      "Why did the spore refuse the software upgrade? It liked being part of the old growth.",
      "What is a mushroom's favorite pop-up? A morel alert.",
      "Why did the mushroom keep clicking the ad? It promised fresh compost.",
      "What do you call a fungus that fixes dial-up? A techni-spore.",
      "Why did the elf bring a mushroom to the computer fair? To get a good byte.",
      "Why did the mushroom's website crash? Too many spore-requests.",
      "What did the mold say to the floppy disk? You are not obsolete, you are vintage.",
      "Why was the mushroom a bad roommate? It kept decomposing the furniture.",
      "Why did the toadstool join the choir? It had perfect spore-pitch.",
      "What did the fungus say after the power outage? I guess we are back to spore power.",
      "Why did the mushroom get a second monitor? To watch more windows pop up.",
      "What is a mushroom's favorite old computer sound? The dial-up tone, but with more hum.",
      "Why did the spore cross the road? To get to the other hide.",
      "Why did the elf's pop-up ad apologize? It finally realized it was in the way.",
      "What did the mushroom say to the spam folder? You are full of things I did not ask to grow.",
      "Why did the fungus get excited about the new modem? It had a faster spore rate.",
      "What do you call a mushroom that never stops talking? A chatty-cap.",
      "Why did the mushroom's computer need a bath? It had too much unread spam and a little mildew.",
      "Why did the mushroom put tinsel on his modem? He wanted a festive connection.",
      "What did the fungus sing at the holiday party? Deck the halls with boughs of moldy.",
      "Why was the spore so cheerful at Christmas? It knew the fruitcake would last all year.",
      "What did the elf say when the holiday lights would not work? Must be a loose spore.",
      "Why did the mushroom hang a stocking on the router? It was hoping for a fresh batch of cookies.",
      "What did the toadstool get for Christmas? A warm compost bin and a new pop-up blocker.",
      "Why did the fungus go caroling? It wanted to spread a little holiday spore-irit.",
      "What did the mushroom say at the holiday dinner? Pass the gravy, I am decomposing over here.",
      "Why did the elf's Christmas tree have mushrooms? The ornaments were growing on him.",
      "What do you call a mushroom in a Santa hat? A festive fun-guy.",
      "Why did the spore wait by the chimney? It heard Santa was bringing a fresh bag of compost.",
      "What did the mold say on New Year's Eve? Let us compost the old year and start fresh.",
      "Why was the mushroom invited to the office party? It was the only one who knew how to unplug the lights.",
      "What did the dial-up modem say on Christmas morning? I am still connecting, but the tinsel looks nice.",
      "Why did the elf's pop-up ad have a tiny fan? It was trying to cool its own spam.",
      "What did the fungus say when the holiday lights blinked? I think we have a spore connection.",
      "Why did the mushroom make a holiday wish on a floppy disk? It wanted a little more room to grow.",
      "Why did the mushroom start a band? It wanted to be a spore-star.",
      "What did the fungus say when the screen froze? I am mold and I cannot get up.",
      "Why did the elf keep a mushroom next to the keyboard? It was his personal spore-sistant.",
      "Why did the old computer sneeze? It caught a little spore-ware.",
      "What do you call a mushroom that sells pop-up ads? A fun-guy with no boundaries.",
      "Why did the toadstool get a promotion? It was outstanding in its field of decomposition.",
      "What did the spore say at the end of the dial-up call? I will be back in a minute, or maybe an hour.",
      "Why did the mushroom avoid the new computer? It had too many caps lock keys.",
      "What did the fungus say to the broken hard drive? You are not dead, you are just pre-compost.",
      "Why did the elf's email smell? A spore had gotten into the outbox.",
      "What do you call a mushroom that tells jokes online? A comic spore-respondent.",
      "Why did the mushroom keep a floppy disk? To store his favorite spore-mories.",
      "What did the mold say to the old monitor? You have a lovely glow, for something so dusty.",
      "Why did the spore go to the computer show? To see the latest in mold-ware.",
      "Why did the fungus get a dial-up account? It wanted to take its time spreading.",
      "What did the mushroom say when the power went out? At least the pop-ups have stopped."
    ];
    /* Sporzi on occasions: a greeting and a few fungus or decay jokes each, used in place of the normal ones */
    var ELF_OCC = {
      newyear: { hi: "Happy New Year! I'm Sporzi. Resolution: grow a little every day.", jokes: [
        "What is a mushroom's New Year resolution? To spend less time in the shade.",
        "Why did the fungus stay up until midnight? It wanted to see the year decompose into the next.",
        "What did the spore say at the stroke of twelve? Here is to a fresh start. Compost the old one.",
        "What did the mold say to the old calendar? Thanks for the memories. I will take it from here.",
        "Why does fungus love January? Everything is slowly breaking down, and it is all good."] },
      lunarnewyear: { hi: "Happy Lunar New Year! I'm Sporzi. Wishing you luck, health and good soil.", jokes: [
        "What did the mushroom put in its red envelope? A little spore of luck.",
        "Why was the fungus so lucky this year? It always grows where it is least expected.",
        "What do lanterns and mushrooms have in common? Both glow in the dark if you are patient.",
        "What did the spore wish for? A long, slow, wonderful year of growing.",
        "Why does the mold enjoy a new year? Plenty of fresh bread to try."] },
      valentine: { hi: "Happy Valentine's Day! I'm Sporzi. I have a soft spot for you.", jokes: [
        "What did one mushroom say to the other? You are a real fun-guy to be with.",
        "Why did the fungus fall in love with the log? It was the perfect host.",
        "What is a fungus's favorite love song? Spore, Sweet Spore.",
        "What did the mold say on Valentine's Day? I am growing on you.",
        "Why are mushrooms and decay such a good couple? They really break things down together."] },
      mardigras: { hi: "Happy Mardi Gras! I'm Sporzi. Beads on, caps up, let the good times grow!", jokes: [
        "What does a mushroom wear to Mardi Gras? A mask, a cap and a lot of beads of spores.",
        "Why did the fungus lead the parade? It is great at spreading a good time.",
        "What do you call a spore with beads? A festive little party-cle.",
        "What did the mold say to the king cake? I will take a slice. I am a good decomposer.",
        "Why was the mushroom so good at dancing? It had plenty of cap-ital moves."] },
      stpatrick: { hi: "Happy St Patrick's Day! I'm Sporzi. Top of the morning, and the bottom of the log!", jokes: [
        "Why do mushrooms love St Patrick's Day? It is the one day everybody is green with envy.",
        "What did the fungus find at the end of the rainbow? A damp, mossy spot, which was better than gold.",
        "What is a mushroom's favorite Irish word? Shamrock-oon, because it grows where the clover does.",
        "Why was the toadstool lucky? It grew in a ring, and a fairy ring at that.",
        "What did the mold say to the clover? You are looking green. I mean that kindly."] },
      easter: { hi: "Happy Easter! I'm Sporzi. Spring has sprung, and so have I.", jokes: [
        "What do you call a mushroom hiding in the grass? A very egg-celent find.",
        "Why did the spore hop along? It wanted to spread the joy, bunny style.",
        "What is a fungus's favorite spring job? Turning the old leaves into good dirt.",
        "What did the mushroom say to the egg? You have a lovely shell. I have a lovely cap.",
        "Why does everything grow after the rain? Because we all needed a good soak."] },
      aprilfools: { hi: "April Fools! I'm Sporzi. Do not worry, nothing is really moldy. Probably.", jokes: [
        "Why did the mushroom fool everyone? Nobody guessed it was only a cap.",
        "What did the fungus say on April first? I am not a plant. Fooled you, I never was.",
        "Why did the toadstool play a trick? It wanted to see who would take the bait. It was a spore sport.",
        "What did the mold say after the prank? I am sorry, it grows on you.",
        "What do you call a joke told by a spore? Hard to spot, but it spreads."] },
      mayday: { hi: "Happy May Day! I'm Sporzi. Flowers in my hair, spores in the air.", jokes: [
        "Why did the mushroom join the May Day dance? It already had a crown.",
        "What did the fungus say to the flower? You bloom, I fruit. We are both just showing off.",
        "Why is spring great for mold? Everything is wet and everyone is growing.",
        "What does a mushroom say when the sun comes up on May morning? Time to pop up!",
        "What did the spore bring to the spring party? A little underground gossip."] },
      midsummer: { hi: "Happy Midsummer! I'm Sporzi. The longest day, and the shadiest shade.", jokes: [
        "Why did the mushroom love the longest day? More time to grow, less time to wilt.",
        "What does a fungus wear to the beach? A sun hat, since it has no sunscreen.",
        "Why was the toadstool glowing at midsummer? It was in a very bright mood.",
        "What did the mold say to the fireflies? Nice lights. I only glow when I am old wood.",
        "What did the spore do on a sunny day? It floated off for a holiday."] },
      july4: { hi: "Happy Fourth of July! I'm Sporzi. Here is to sparklers and good company.", jokes: [
        "Why did the mushroom love fireworks? Anything that pops up is a friend of mine.",
        "What did the fungus say about the barbecue? Please save me the scraps. I will make the compost.",
        "What do you call a mushroom puffball on the Fourth? A natural firework.",
        "What did the spore say to the sparkler? You burn bright. I take my time.",
        "Why was the mold at the picnic? It was invited by the potato salad."] },
      halloween: { hi: "Happy Halloween! I'm Sporzi. This is my favorite time. Everything is decaying beautifully.", jokes: [
        "What is a mushroom's favorite Halloween treat? Anything with a little spore-ky flavor.",
        "Why did the fungus go to the haunted house? It felt right at home with the damp and the dark.",
        "What did the ghost say to the mushroom? You are the only one who is not afraid of decay.",
        "What do you call a skeleton covered in mold? A very well-preserved fungi-skeleton.",
        "What is a witch's favorite mushroom? The one that grows in a ring, naturally.",
        "Why was the pumpkin so happy? A little mold, and now it has character."] },
      muertos: { hi: "Happy Dia de Muertos! I'm Sporzi. We remember those who came before, and let the old leaves feed the new.", jokes: [
        "What does a fungus know that we sometimes forget? Everything that ends becomes soil for something beautiful.",
        "Why do marigolds and mushrooms get along? Both brighten the path for those coming home.",
        "What did the mushroom say about remembering? Nothing is truly gone. It goes into the earth and comes back up.",
        "What did the spore say at the ofrenda? Thank you for the memories, and thank you for the snacks.",
        "Why is decay not sad? Because it is how the world says, come back again."] },
      diwali: { hi: "Happy Diwali! I'm Sporzi. Light a lamp and let the dark corners glow.", jokes: [
        "What did the mushroom say about the diya? A little light is welcome, even for someone who likes the dark.",
        "Why do fungi love Diwali? They love anywhere light overcomes the dark, even in a forest.",
        "What do lamps and mushrooms have in common? They both light up the night, one with oil and one with luck.",
        "What did the spore say to the rangoli? Lovely pattern. I mostly make circles.",
        "Why was the fungus polite at the feast? It brought spore-ts of joy for everyone."] },
      thanksgiving: { hi: "Happy Thanksgiving! I'm Sporzi. I am thankful for logs, leaves and you.", jokes: [
        "What is a mushroom thankful for? Fallen leaves, damp weather and good friends.",
        "Why did the fungus bring a side dish? It heard the stuffing needed a little fun-guy.",
        "What did the mold say about the leftover pie? That is the best news I have had all week.",
        "What did the spore say at the table? Pass the gravy. I am decomposing over here.",
        "Why did the toadstool say grace? It wanted to thank the forest for being so soft."] },
      hanukkah: { hi: "Happy Hanukkah! I'm Sporzi. Wishing you eight bright nights.", jokes: [
        "What did the mushroom say about the candles? Eight nights of light, and I only need one dark log.",
        "Why did the fungus bring a dreidel? It wanted to see the spin on things.",
        "What do latkes and mushrooms have in common? Both are very good fried.",
        "What did the mold say to the latke? You are golden, and I am not. Enjoy it fast.",
        "Why was the spore so cheerful tonight? Nothing beats a warm room and good company."] },
      yule: { hi: "Happy Yule! I'm Sporzi. The longest night, and I love a good long night.", jokes: [
        "What did the mushroom say on the longest night? Finally, a night that suits me.",
        "Why does fungus love the winter solstice? The dark is cozy, and the soil is warm underneath.",
        "What did the spore say to the Yule log? You are going to make a lovely home for me.",
        "What did the holly say to the mushroom? We both look best in the shade.",
        "Why was the toadstool glad about the solstice? After tonight, the days get longer, and so does the grow time."] },
      christmas: { hi: "Merry Christmas! I'm Sporzi, your desktop buddy! I can tell jokes, sing carols and search the Internet for you!", jokes: null }
    };
    function elf() {
      if (app.querySelector('.elf')) return;
      var hol = M.holiday;
      var oc = M.occasionNow && M.occasionNow(), od = oc && ELF_OCC[oc.id];
      var el = document.createElement('div');
      el.className = 'elf' + (oc && od ? ' occ-' + oc.id + (oc.id === 'christmas' ? '' : ' costume') : '');
      el.innerHTML = '<div class="bubble"><p class="say"></p><p class="opts">' +
        ['joke:Tell me a joke', 'sing:Sing a song', 'fortune:Read my fortune', 'search:Search the Internet', 'fight:Fight me', 'bye:Go away'].map(function (o) {
          var p = o.split(':'); return '<button data-elf="' + p[0] + '">' + p[1] + '</button>';
        }).join('') + '</p></div>' +
        '<div class="body3d" title="Sporzi"><i class="hat"></i><i class="bell"></i><i class="head"></i><i class="eye l"></i><i class="eye r"></i><i class="grin"></i><i class="torso"></i><i class="cos a"></i><i class="cos b"></i><i class="cos c"></i></div>';
      desk.appendChild(el);
      var say = el.querySelector('.say');
      function talk(t, speak) {
        say.textContent = t; el.classList.add('open');
        if (speak && window.speechSynthesis) { speechSynthesis.cancel(); setTimeout(function () { var u = new SpeechSynthesisUtterance(t); u.pitch = 1.8; u.rate = 1.05; window.__elfU = u; speechSynthesis.resume(); speechSynthesis.speak(u); }, 60); }
      }
      talk(od ? od.hi : hol ? 'Merry Christmas! I\'m Sporzi, your desktop buddy! I can tell jokes, sing carols and search the Internet for you!' :
        'Hi! I\'m Sporzi, your desktop buddy! I can tell jokes, sing songs and search the Internet for you! (Sporzi does not collect your personal information. Unlike some buddies.)');
      el.querySelector('.body3d').onclick = function () { el.classList.toggle('open'); };
      el.querySelectorAll('[data-elf]').forEach(function (b) {
        b.onclick = function () {
          var a = b.getAttribute('data-elf');
          if (a === 'joke') talk(M.pick(od && od.jokes ? od.jokes : ELF_JOKES), true);
          else if (a === 'sing') { var t = hol ? M.pick(['jingle', 'wish', 'auld']) : M.pick(['greensleeves', 'ode', 'twinkle']); talk('La la la! Here is ' + JUKEBOX.TUNES[t].title + '!', false); JUKEBOX.play(t, M.pick(['kazoo', 'bagpipe', 'square'])); }
          else if (a === 'fortune') talk(M.fortune(), true);
          else if (a === 'search') { talk('Opening Spore! It is my favorite search engine. It is the only one I know.', false); T(function () { M.setView('search'); }, 1500); }
          else if (a === 'fight') { talk('Eek! Please be gentle. I only have one hat!', true); T(function () { location.href = 'shame/?fight=1'; }, 1800); }
          else if (a === 'bye') { talk('Okay! I will be back in two minutes. I always come back.', true); T(function () { el.remove(); T(elf, 120000); }, 2200); }
        };
      });
    }

    var DESK = ['works', 'links', 'bin', 'readme', 'log', 'mail', 'brief', 'ring', 'retrovox', 'midi', 'snowglobe', 'gifs', 'pages', 'fortune', 'beatup'];

    function open(key, extra) {
      var a = APPS[key];
      var id = key + (extra ? '-' + extra.id : '');
      if (wins[id]) { focus(wins[id]); return; }
      var w = document.createElement('div');
      w.className = 'win';
      var n = Object.keys(wins).length;
      var width = Math.min(a ? a.w : 380, window.innerWidth - 20);
      w.style.width = width + 'px';
      w.style.left = Math.max(5, Math.min(110 + n * 26, window.innerWidth - width - 10)) + 'px';
      w.style.top = (40 + n * 26) + 'px';
      var title = extra ? extra.title + ' Properties' : a.title;
      var body = extra ? props(extra) : a.body();
      w.innerHTML = '<div class="tt"><span>' + ICON[extra ? 'app' : a.icon] + e(title) + '</span><span class="tbtn"><button aria-label="Minimize" data-min>_</button><button aria-label="Close" data-close>×</button></span></div><div class="wb">' + body + '</div>';
      desk.appendChild(w);
      wins[id] = w; w._id = id;
      focus(w);
      drag(w);
      w.addEventListener('mousedown', function () { focus(w); });
      w.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { close(w); }; });
      w.querySelector('[data-min]').onclick = function () { w.style.display = 'none'; task(); };
      w.querySelectorAll('[data-prop]').forEach(function (b) {
        b.onclick = function (ev) { ev.preventDefault(); var wk = M.work(b.getAttribute('data-prop')); open('prop', wk); };
        b.ondblclick = function (ev) { ev.preventDefault(); var wk = M.work(b.getAttribute('data-prop')); if (M.href(wk)) location.href = M.href(wk); };
      });
      if (a && a.init && !extra) a.init(w);
      if (infected) w.classList.add('infected');
      var again = w.querySelector('[data-again]');
      if (again) again.onclick = function () { w.querySelector('.msgbox p').textContent = M.fortune(); };
      var empty = w.querySelector('[data-empty]');
      if (empty) empty.onclick = function () { apocalypse(); };
      task();
    }
    function props(wk) {
      return '<div class="pane"><div class="tabs"><span class="on">General</span></div><div class="propbox">' +
        '<p class="ph">' + ICON[wk.url ? 'app' : 'note'] + ' <b>' + e(wk.title) + '</b></p><hr>' +
        '<table class="pt"><tr><td>Type:</td><td>' + e(wk.kind) + '</td></tr><tr><td>Location:</td><td>' + (M.href(wk) ? M.a(M.href(wk), M.href(wk)) : 'none yet') + '</td></tr>' +
        '<tr><td>Status:</td><td>' + e(wk.status) + '</td></tr><tr><td>Created:</td><td>' + wk.year + '</td></tr><tr><td>Tags:</td><td>' + wk.tags.map(e).join(', ') + '</td></tr></table><hr>' +
        '<p>' + e(wk.blurb) + '</p>' + (wk.more ? '<p>' + e(wk.more) + '</p>' : '') + '</div>' +
        '<p class="btnrow">' + (M.href(wk) ? '<a class="btn" href="' + e(M.href(wk)) + '">Open</a> ' : '') + '<button data-close>OK</button></p></div>';
    }
    function alertBox(t, msg) {
      APPS.alert = { title: t, icon: 'app', w: 340, body: function () { return '<div class="pane msgbox"><div class="mi">' + ICON.app + '</div><p>' + e(msg) + '</p></div><p class="btnrow"><button data-close>OK</button></p>'; } };
      if (wins.alert) close(wins.alert);
      open('alert');
    }
    function close(w) { delete wins[w._id]; w.remove(); task(); }
    function focus(w) { w.style.zIndex = ++z; w.style.display = ''; Object.keys(wins).forEach(function (k) { wins[k].classList.toggle('active', wins[k] === w); }); task(); }
    function drag(w) {
      var tt = w.querySelector('.tt'), sx, sy, ox, oy;
      tt.addEventListener('pointerdown', function (ev) {
        if (ev.target.closest('button')) return;
        sx = ev.clientX; sy = ev.clientY; ox = w.offsetLeft; oy = w.offsetTop;
        tt.setPointerCapture(ev.pointerId);
        tt.onpointermove = function (m) {
          w.style.left = Math.max(-w.offsetWidth + 60, Math.min(window.innerWidth - 60, ox + m.clientX - sx)) + 'px';
          w.style.top = Math.max(0, oy + m.clientY - sy) + 'px';
        };
        tt.onpointerup = function () { tt.onpointermove = null; };
      });
    }
    function task() {
      var bar = app.querySelector('.tasks');
      bar.innerHTML = Object.keys(wins).map(function (k) {
        var w = wins[k];
        return '<button data-task="' + k + '" class="' + (w.classList.contains('active') && w.style.display !== 'none' ? 'on' : '') + '">' + e(w.querySelector('.tt span').textContent) + '</button>';
      }).join('');
      bar.querySelectorAll('[data-task]').forEach(function (b) {
        b.onclick = function () { var w = wins[b.getAttribute('data-task')]; if (w.style.display === 'none' || !w.classList.contains('active')) focus(w); else { w.style.display = 'none'; task(); } };
      });
    }
    function clock() {
      var c = app.querySelector('.clock');
      if (c) c.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }

    app.innerHTML = '<div class="desk" style="background-color:' + e(wall) + '"><div class="icons">' + DESK.map(function (k) {
      var a = APPS[k];
      return '<a class="ic" href="#" data-open="' + k + '">' + ICON[a.icon] + '<span>' + e(a.title.replace(' - Notepad', '').replace('.lnk', '')) + '</span></a>';
    }).join('') + '</div></div>' +
      '<div class="taskbar"><button class="start" aria-haspopup="menu">' + ICON.shroom + '<b>Start</b></button><div class="tasks"></div><div class="tray"><span title="No network activity is being tracked">◌</span> <span class="clock"></span></div></div>' +
      '<div class="startmenu" hidden><div class="side"><b>Saprophyte</b>98</div><ul>' +
      '<li class="sub">Programs ▸<ul>' + M.visible().map(function (n) { return '<li><a href="?view=' + n + '" data-view="' + n + '">' + e(M.skins[n].title) + '</a></li>'; }).join('') + '</ul></li>' +
      '<li class="sub">Documents ▸<ul>' + H.works.filter(function (w) { return M.href(w); }).map(function (w) { return '<li>' + M.a(M.href(w), w.title) + '</li>'; }).join('') + '</ul></li>' +
      '<li><a href="#" data-open="brief">Briefcase</a></li><li><a href="#" data-settings>Settings…</a></li><li><a href="#" data-open="run">Run…</a></li>' +
      '<li class="sep"></li><li><a href="#" data-shutdown>Shut Down…</a></li></ul></div>' +
      '<div class="off" hidden><p>It is now safe to turn off<br>your computer.</p><small>(click to turn it back on)</small></div>';
    var desk = app.querySelector('.desk');
    var menu = app.querySelector('.startmenu');

    app.querySelectorAll('[data-open]').forEach(function (a) {
      a.addEventListener('click', function (ev) { ev.preventDefault(); menu.hidden = true; if (window.innerWidth < 700 || ev.detail === 0 || a.closest('.startmenu')) open(a.getAttribute('data-open')); else a.classList.add('sel'); });
      a.addEventListener('dblclick', function (ev) { ev.preventDefault(); open(a.getAttribute('data-open')); });
      a.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') open(a.getAttribute('data-open')); });
    });
    desk.addEventListener('click', function (ev) { if (!ev.target.closest('.ic')) app.querySelectorAll('.ic.sel').forEach(function (i) { i.classList.remove('sel'); }); });
    app.querySelector('.start').onclick = function () { menu.hidden = !menu.hidden; };
    document.addEventListener('click', function f(ev) {
      if (!app.querySelector('.startmenu')) { document.removeEventListener('click', f); return; }
      if (!ev.target.closest('.startmenu') && !ev.target.closest('.start')) menu.hidden = true;
    });
    app.querySelector('[data-shutdown]').onclick = function (ev) {
      ev.preventDefault(); menu.hidden = true; M.egg('shutdown');
      var off = app.querySelector('.off'); off.hidden = false;
      off.onclick = function () { off.hidden = true; };
    };
    app.querySelector('[data-settings]').onclick = function (ev) {
      ev.preventDefault(); menu.hidden = true;
      var cols = [['Teal', '#3a6e5f'], ['Moss', '#4a5e2a'], ['Loam', '#4b3a2a'], ['Spore print', '#2b2b2b'], ['Classic', '#008080'], ['Lichen', '#7c8f72']];
      APPS.settings = { title: 'Display Properties', icon: 'app', w: 320, body: function () {
        return '<div class="pane"><div class="tabs"><span class="on">Background</span></div><p>Wallpaper:</p><ul class="walls">' +
          cols.map(function (c) { return '<li><a href="#" data-wall="' + c[1] + '"><i style="background:' + c[1] + '"></i>' + c[0] + '</a></li>'; }).join('') + '</ul>' +
          '<p><label><input type="checkbox" class="adsbox"' + (M.adsOn() ? ' checked' : '') + '> Show pop-up ads</label></p></div>';
      } };
      open('settings');
      var ab = app.querySelector('.adsbox'); if (ab) ab.onchange = function () { M.store.set('ads.off', !ab.checked); M.toast(ab.checked ? 'Ads are back. You asked for this.' : 'Ads are off.'); };
      app.querySelectorAll('[data-wall]').forEach(function (a) {
        a.onclick = function (e2) { e2.preventDefault(); wall = a.getAttribute('data-wall'); desk.style.backgroundColor = wall; M.store.set('desktop.wall', wall); };
      });
    };
    clock();
    M.timers.push(setInterval(clock, 10000));
    /* ---------- emptying the Compost Bin: see assets/compost98.js ---------- */
    var later = [], infected = false;
    function T(fn, ms) { later.push(setTimeout(fn, ms)); }
    self._later = later;
    function apocalypse() {
      M.egg('bsop');
      Object.keys(wins).forEach(function (k) { close(wins[k]); });
      var r = app.querySelector('[data-open="bin"] svg').getBoundingClientRect();
      self._ov = window.MYC_COMPOST98.run({ icon: ICON.bin, x: r.left, y: r.top, onDone: function () { self._ov = null; M.setView('desktop', false); } });
    }

    /* ---------- fungal viruses: a random chance on every visit, or Run… by name ---------- */
    var VIRUSES = {
      cordyceps: { file: 'CORDYCEPS.EXE', msg: 'Virus found: CORDYCEPS.EXE. Location: C:\\WINDOWS\\DESKTOP. Action taken: none. Programs on your desktop are now fruiting bodies. They will continue to work.', run: function () {
        app.querySelectorAll('.desk > .icons .ic').forEach(function (ic, i) {
          T(function () { ic.insertAdjacentHTML('afterbegin', '<span class="sprout">' + ICON.shroom + '</span>'); }, i * 350);
        });
      } },
      semiogen: { file: 'SEMIOGEN.VXD', msg: 'Virus found: SEMIOGEN.VXD. Location: C:\\WINDOWS\\SYSTEM. Action taken: none. The names of your icons are being replaced with new words. The new words do not mean anything yet.', run: function () {
        var labels = app.querySelectorAll('.desk > .icons .ic span'), syl = [];
        labels.forEach(function (l) { (l.textContent.match(/[^aeiou\s]*[aeiou]+/gi) || []).forEach(function (x) { syl.push(x.toLowerCase()); }); });
        var k = 0, id = setInterval(function () {
          labels.forEach(function (l) {
            var w = ''; for (var j = 0; j < 2 + (Math.random() * 2 | 0); j++) w += M.pick(syl);
            l.textContent = w.charAt(0).toUpperCase() + w.slice(1) + (Math.random() < .3 ? '.' + M.pick(['exe', 'sys', 'txt', 'myc']) : '');
          });
          if (++k > 14) clearInterval(id);
        }, 600);
        M.timers.push(id);
      } },
      rhizome: { file: 'RHIZOME.SYS', msg: 'Virus found: RHIZOME.SYS. Location: everywhere. Action taken: none. This file has no beginning and no end, so it cannot be removed.', run: function () { M.startHyphae(); } }
    };
    function infect(name) {
      var v = VIRUSES[name];
      if (!v || infected) return;
      infected = true;
      M.egg('virus');
      Object.keys(wins).forEach(function (k) { wins[k].classList.add('infected'); });
      APPS.virus = { title: v.file, icon: 'spore', w: 380, body: function () {
        return '<div class="pane msgbox"><div class="mi">' + ICON.spore + '</div><p>' + e(v.msg) + '</p></div><p class="btnrow"><button data-close>Let it grow</button> <button data-quarantine>Quarantine</button></p>';
      }, init: function (w) {
        w.querySelector('[data-quarantine]').onclick = function () { close(w); alertBox('Quarantine', 'Saprophyte cannot move this file to the Quarantine folder. The Quarantine folder is also infected.'); };
      } };
      open('virus');
      v.run();
    }
    if (Math.random() < .25) T(function () { infect(M.pick(Object.keys(VIRUSES))); }, 15000 + Math.random() * 25000);

    /* ---------- pop-up ads ---------- */
    var adN = 0, STYLES = ['gaudy', 'scan', 'bosch', 'alert', 'punch', 'gaudy', 'cd', 'scan', 'bosch', 'alert'];
    function popAd(force) {
      if (!force && (!M.adsOn() || document.querySelector('.apoc') || document.querySelectorAll('.win.adwin').length >= 4)) return;
      var ad = M.pick(M.adsFor('desktop')), st = STYLES[adN++ % STYLES.length];
      var body;
      if (st === 'punch') {
        body = '<div class="adunit ad-punch"><p class="ah">PUNCH THE MUSHROOM!</p><p>and WIN a FREE spore print!!</p><div class="track"><button class="target" aria-label="Punch the mushroom">' + ICON.shroom + '</button></div>' +
          '<p class="small">' + e(ad.head) + ' ' + M.adLink(ad, ad.cta + ' »') + '</p></div>';
      } else if (st === 'alert') {
        body = '<div class="adunit ad-alert pane msgbox"><div class="mi">' + ICON.app + '</div><div><p><b>' + e(ad.head) + '</b></p><p>' + e(ad.body) + '</p></div></div>' +
          '<p class="btnrow adunit">' + M.adLink(ad, ad.cta, 'btn') + ' <button data-close>Cancel</button></p>';
      } else if (st === 'scan') {
        body = '<div class="adunit ad-scan"><p class="ah">WARNING!! Your computer may be infected with SPORES!</p><p>Spore Scan 98 is checking C:\\ now...</p>' +
          '<div class="scanbar"><i></i></div><p class="found"><b class="n">0</b> spores found in C:\\WINDOWS\\SYSTEM</p>' +
          '<p class="go"><a href="#" class="btn" data-ad-action="virus">REMOVE ALL SPORES NOW!</a></p><p class="small">' + e(ad.head) + ' ' + M.adLink(ad, ad.cta) + '</p></div>';
      } else if (st === 'bosch') {
        body = '<div class="adunit ad-bosch"><div class="scene"></div><p class="ah">EARTHLY DELIGHTS TIMESHARE</p>' +
          '<p>Own one week a year in a GARDEN of fruit, glass spheres and owls!! Towers inspected by a qualified owl. Fire wing optional.</p>' +
          '<p class="go">' + M.adLink(ad, ad.cta + ' >>', 'btn') + '</p><p class="small">' + e(ad.head) + '. Painting after Hieronymus Bosch (public domain), redrawn by hand in pixels.</p></div>';
      } else if (st === 'cd') {
        body = '<div class="adunit ad-cd"><div class="disc"><span>' + e(ad.head) + '</span></div><p>' + e(ad.body) + '</p><p class="go">' + M.adLink(ad, 'INSTALL NOW!', 'btn') + '</p><p class="small">Free trial. Cancel anytime. There is nothing to cancel.</p></div>';
      } else {
        body = '<div class="adunit ad-gaudy"><p class="ah">' + e(ad.head) + '</p><p>' + e(ad.body) + '</p><p class="go">' + M.adLink(ad, '>>> ' + ad.cta + ' <<<', 'big') + '</p>' +
          '<p class="small">This is an advertisement for something free. <a href="#" data-noads>Never show ads</a></p></div>';
      }
      APPS['ad' + adN] = { title: st === 'alert' ? 'Important Message' : st === 'bosch' ? 'You Have Won A Garden!!! - Hyphal Navigator' : st === 'cd' ? 'SETUP.EXE' : st === 'scan' ? 'Spore Scan 98 - ALERT!!!' : 'Special Offer!!! - Hyphal Navigator', icon: st === 'alert' ? 'app' : 'globe', w: st === 'punch' ? 360 : 340,
        body: function () { return body; }, init: function (w) {
          w.classList.add('adwin');
          var sc = w.querySelector('.ad-bosch .scene');
          if (sc && window.MYCPAINT) sc.appendChild(MYCPAINT.bosch(120, 60, Math.floor(Math.random() * 1e6), { panel: Math.random() < .25 ? 'right' : 'centre' }));
          var vw = window.innerWidth, vh = window.innerHeight;
          w.style.left = Math.max(5, Math.random() * (vw - w.offsetWidth - 10)) + 'px';
          w.style.top = Math.max(30, Math.random() * (vh - 360)) + 'px';
          var x = w.querySelector('.tbtn [data-close]');
          if (Math.random() < .5) w.classList.add('adshake');
          /* as in 1999, closing some ads opens another one */
          if (st !== 'alert' && x && Math.random() < .45) x.addEventListener('click', function () { T(function () { popAd(true); }, 400); });
          if (st === 'scan') {
            var nEl = w.querySelector('.n'), cnt = 0;
            (function tick() { if (!w.isConnected) return; cnt += Math.floor(Math.random() * 97) + 3; nEl.textContent = cnt.toLocaleString(); if (cnt < 9999) T(tick, 120); })();
          }
          if (st === 'gaudy') {
            var dodged = false;
            x.addEventListener('mouseenter', function () { if (dodged) return; dodged = true; w.style.left = Math.max(5, w.offsetLeft - 120 + Math.random() * 240) + 'px'; w.style.top = Math.max(30, w.offsetTop - 60 + Math.random() * 120) + 'px'; });
          }
          var t = w.querySelector('.target');
          if (t) t.onclick = function () { t.classList.add('hit'); M.toast('You WIN! Your spore print is in the fruiting body view, if you can find it.'); M.egg('ad'); setTimeout(function () { t.classList.remove('hit'); }, 400); };
          var no = w.querySelector('[data-noads]');
          if (no) no.onclick = function (ev) { ev.preventDefault(); M.store.set('ads.off', true); close(w); M.toast('Ads are off. Turn them back on in Start → Settings.'); };
          var act = w.querySelector('[data-ad-action="virus"]');
          if (act) act.onclick = function (ev) { ev.preventDefault(); close(w); infect(M.pick(Object.keys(VIRUSES))); };
        } };
      open('ad' + adN);
    }
    function scheduleAd(ms) { T(function () { popAd(); scheduleAd(16000 + Math.random() * 20000); }, ms); }
    scheduleAd(9000 + Math.random() * 6000);

    /* a few animated GIFs loose on the wallpaper; Christmas ones in holiday mode */
    (function () {
      var desk = app.querySelector('.desk');
      var picks = M.gifPick(M.holiday ? ['xmas'] : ['skull', 'insect', 'frog', 'space', 'eye', 'skeleton', 'weird'], 4);
      picks.forEach(function (g, i) {
        var a = document.createElement('a');
        a.href = '#'; a.className = 'loosegif'; a.title = 'Animated GIFs';
        a.style.right = (12 + (i % 2) * 120 + Math.random() * 60) + 'px';
        a.style.top = (40 + Math.floor(i / 2) * 150 + Math.random() * 60) + 'px';
        a.innerHTML = M.gifImg(g, 'agif', 96);
        a.onclick = function (ev) { ev.preventDefault(); open('gifs'); };
        desk.appendChild(a);
      });
    })();
    T(elf, 7000);
    open('readme');
  },
  destroy: function () {
    (this._later || []).forEach(clearTimeout);
    if (this._ov) { this._ov.remove(); this._ov = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (window.JUKEBOX) JUKEBOX.stop();
  }
});
