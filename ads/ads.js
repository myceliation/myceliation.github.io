(function () {
  'use strict';
  var line = document.getElementById('line');
  var yearEl = document.getElementById('year');
  var countEl = document.getElementById('count');
  var progEl = document.getElementById('prog');
  var blocker = document.getElementById('blocker');
  var floor = document.getElementById('floor');
  var stops = [], els = [], cur = -1;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function say(t) {
    floor.innerHTML = '<span>' + esc(t) + '</span>';
    clearTimeout(say.t);
    say.t = setTimeout(function () { floor.innerHTML = ''; }, 2200);
  }

  /* ---------- drawn mock-ups ---------- */
  var M = {};
  M.slogan = function (d) {
    var a = d.art || {};
    return '<div class="m m-slogan' + (a.style === 'mod' ? ' mod' : '') + '"' + (a.bg ? ' style="background:' + a.bg + (a.fg ? ';color:' + a.fg : '') + '"' : '') + '>' + esc(a.text || d.title) + '</div>';
  };
  M.burma = function () {
    var w = ['Hair on face', 'Grows back by noon', 'So shave again', 'Tomorrow soon', 'Burma-Shave'], h = '';
    w.forEach(function (t, i) {
      h += '<div style="background:' + (i === 4 ? '#c22' : '#fff') + ';color:' + (i === 4 ? '#fff' : '#c22') + ';border:3px solid #c22;padding:8px 4px;font:bold 12px Arial;width:19%;text-align:center">' + t + '</div>';
    });
    return '<div class="m" style="max-width:420px"><div style="display:flex;gap:2%;justify-content:center">' + h + '</div><svg viewBox="0 0 360 30" width="360" height="30"><rect y="14" width="360" height="16" fill="#666"/><path d="M0 22H360" stroke="#fff" stroke-dasharray="14 10" stroke-width="2"/></svg></div>';
  };
  M.santa = function () {
    return '<svg class="m" viewBox="0 0 200 200" width="200"><rect width="200" height="200" fill="#e8d4b0"/><circle cx="100" cy="115" r="62" fill="#fff"/><circle cx="100" cy="100" r="34" fill="#f2c8a0"/><path d="M52 90Q100 20 148 90L148 70Q100 0 52 70Z" fill="#c1121f"/><circle cx="100" cy="20" r="11" fill="#fff"/><rect x="48" y="78" width="104" height="14" rx="7" fill="#fff"/><circle cx="85" cy="100" r="4" fill="#222"/><circle cx="115" cy="100" r="4" fill="#222"/><path d="M78 125Q100 150 122 125Q100 112 78 125Z" fill="#c1121f"/><path d="M60 125Q100 195 140 125Q100 160 60 125Z" fill="#fff"/></svg>';
  };
  M.tv = function (d) {
    var t = (d.art && d.art.text) || '10 seconds';
    return '<svg class="m" viewBox="0 0 240 190" width="240"><rect x="10" y="10" width="220" height="150" rx="14" fill="#8a5a2b"/><rect x="24" y="24" width="150" height="120" rx="18" fill="#cfd8d0"/><circle cx="99" cy="84" r="40" fill="none" stroke="#333" stroke-width="3"/><circle cx="99" cy="84" r="3" fill="#333"/><path d="M99 84V58M99 84L116 92" stroke="#333" stroke-width="3"/><text x="99" y="138" text-anchor="middle" font-size="11" font-family="Arial">' + esc(t) + '</text><circle cx="202" cy="50" r="12" fill="#d9b27c"/><circle cx="202" cy="90" r="12" fill="#d9b27c"/><path d="M60 160L50 185M180 160L190 185" stroke="#5a3a1a" stroke-width="6"/></svg>';
  };
  M.marlboro = function () {
    return '<svg class="m" viewBox="0 0 300 160" width="300"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6b26b"/><stop offset="1" stop-color="#ffe9c4"/></linearGradient></defs><rect width="300" height="160" fill="url(#sk)"/><circle cx="220" cy="90" r="30" fill="#e8591a"/><rect y="110" width="300" height="50" fill="#a0522d"/><path d="M80 80H130L124 64Q105 50 86 64Z" fill="#3b2314"/><path d="M70 82Q105 94 140 82" stroke="#3b2314" stroke-width="5" fill="none"/><path d="M0 110L60 95L110 112L200 98L300 112V120H0Z" fill="#7b3f1e"/></svg>';
  };
  M.thinksmall = function () {
    return '<div class="m m-slogan mod" style="position:relative;height:200px;padding:0"><svg viewBox="0 0 60 30" width="60" style="position:absolute;left:14px;top:14px"><path d="M2 22Q4 8 22 8Q40 8 46 20L50 22V26H2Z" fill="#222"/><circle cx="14" cy="26" r="4" fill="#555"/><circle cx="40" cy="26" r="4" fill="#555"/></svg><div style="position:absolute;left:14px;bottom:30px;font:bold 26px Arial">Think small.</div><div style="position:absolute;left:14px;bottom:8px;font:11px Arial;color:#555;font-weight:normal">A small car. Plenty of white space.</div></div>';
  };
  M.hilltop = function () {
    var p = '';
    for (var i = 0; i < 14; i++) { var x = 30 + (i % 7) * 40, y = 70 + Math.floor(i / 7) * 16; p += '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#f4c7a1"/><rect x="' + (x - 5) + '" y="' + (y + 5) + '" width="10" height="9" fill="hsl(' + (i * 47) + ',65%,55%)"/>'; }
    return '<svg class="m" viewBox="0 0 320 150" width="320"><rect width="320" height="150" fill="#bfe6ff"/><path d="M0 150Q160 40 320 150Z" fill="#5aa95a"/>' + p + '</svg>';
  };
  M.apple = function () {
    return '<svg class="m" viewBox="0 0 300 160" width="300"><rect width="300" height="160" fill="#2b3a4a"/><rect x="40" y="20" width="220" height="110" fill="#8fa3b5" opacity=".5"/><circle cx="150" cy="75" r="26" fill="none" stroke="#fff" stroke-width="3"/><path d="M124 75H176M150 49V101" stroke="#fff" stroke-width="2" opacity=".5"/><text x="150" y="150" fill="#fff" text-anchor="middle" font-family="Courier New" font-size="16">1984</text></svg>';
  };
  M.banner = function () {
    return '<button type="button" class="m-banner" data-act="banner">Have you ever clicked your mouse right here? &nbsp;<u>YOU WILL.</u></button>';
  };
  M.millionth = function () {
    return '<div class="m m-million">CONGRATULATIONS!<br>You are the 1,000,000th visitor!<br><button type="button" data-act="million">CLICK HERE</button></div>';
  };
  M.flash = function () {
    return '<div class="m-flash"><i></i><u>*</u><b>WIN BIG!!!</b><span style="position:absolute;bottom:6px;left:8px;font:12px Arial">Loading... 99%</span></div>';
  };
  M.monkey = function () {
    return '<div class="m m-monkey" data-act="miss"><div class="t">HIT THE ASSISTANT AND WIN!</div>' +
      '<a href="../shame/?fight=1" data-act="mush" aria-label="Hit the assistant" style="display:inline-block">' +
      '<svg width="70" height="70" viewBox="0 0 70 70"><circle cx="35" cy="30" r="22" fill="#e8e8f0" stroke="#333" stroke-width="2"/>' +
      '<circle cx="27" cy="27" r="3" fill="#333"/><circle cx="43" cy="27" r="3" fill="#333"/><path d="M26 39q9 6 18 0" fill="none" stroke="#333" stroke-width="2"/>' +
      '<rect x="22" y="52" width="26" height="14" rx="4" fill="#9ab"/><text x="35" y="62" font-size="7" text-anchor="middle" fill="#fff" font-family="Arial">I CAN\'T</text></svg></a>' +
      '<div id="mmsg" style="font:12px Arial">Click it.</div></div>';
  };
  M.popups = function () {
    return '<div class="m m-pop"><div class="win"><div class="t">Special offer! <button type="button" tabindex="-1">x</button></div><div class="b">You have won a prize!</div></div><button type="button" data-act="flood">Open the pop-ups</button></div>';
  };
  M.skip = function () {
    return '<div class="m m-play" data-skip="1"><div class="lab">Ad &middot; 0:15</div><div class="big"></div><button type="button" disabled>Skip ad in 5</button><div class="bar2"></div></div>';
  };
  M.blocker = function () {
    return '<div class="m m-blk"><div class="n">0</div>ads blocked on this page<br><button type="button" data-act="blk" style="margin-top:8px">Turn blocker on or off</button></div>';
  };
  M.influencer = function () {
    return '<div class="m m-feed"><div class="h"><div class="av"></div><div>@someone<small>Paid partnership</small></div></div><div class="img"></div>Loving this tea! It is the only one I drink. #ad</div>';
  };
  M.cookie = function () {
    return '<div class="m m-box">We use cookies to show you ads. Is that all right?<div class="r"><button type="button" data-act="cookie">Accept all</button><button type="button" data-act="cookie2">Manage choices</button></div></div>';
  };
  M.feed = function (d) {
    var a = d.art || {};
    return '<div class="m m-feed"><div class="h"><div class="av"></div><div>' + esc(a.who || 'A shop') + '<small>Sponsored</small></div></div><div class="img"></div>' + esc(a.text || 'Buy now.') + '</div>';
  };
  M.email = function (d) {
    var a = d.art || {};
    return '<div class="m m-mail"><div class="hd"><b>To:</b> ' + esc(a.to || 'you') + '<br><b>Subject:</b> ' + esc(a.subject || 'Hello') + '</div><div class="bd">' + esc(a.text || '') + '</div>' + (a.side ? '<div class="sd">Ad: ' + esc(a.side) + '</div>' : '') + (a.foot ? '<div class="ft">' + esc(a.foot) + '</div>' : '') + '</div>';
  };
  M.search = function (d) {
    var a = d.art || {};
    return '<div class="m m-search"><div class="q">' + esc(a.q || 'shoes') + '</div><div class="a"><i>Ad</i><b>' + esc(a.head || 'Cheap shoes') + '</b><br>' + esc(a.text || 'Free delivery.') + '</div><div>A page that is not an ad<br><span style="color:#666">Plain results sit below the ads.</span></div></div>';
  };
  M.adbox = function () {
    return '<div class="m m-search"><div style="background:#ddd;height:10px;margin:4px 0"></div><div style="background:#ddd;height:10px;margin:4px 0;width:80%"></div><div class="a"><i>Ads by Google</i><br><b>Learn to knit</b><br>Free lessons.</div><div style="background:#ddd;height:10px;margin:4px 0"></div><div style="background:#ddd;height:10px;margin:4px 0;width:60%"></div></div>';
  };
  M.auction = function () {
    var r = ['Buyer A $1.20', 'Buyer B $0.85', 'Buyer C $2.10', 'Buyer D $0.40'], h = '';
    r.forEach(function (t, i) { h += '<div><span style="width:110px">' + t + '</span><i style="animation-delay:' + (i * .4) + 's"></i></div>'; });
    return '<div class="m m-auct">Page loading... one ad slot for sale' + h + 'Winner in 0.1 s</div>';
  };
  M.bar = function () {
    return '<div class="m m-bar">The browser blocked a pop-up window from this site. <u style="color:#06c">Options</u></div>';
  };
  M.prompt = function () {
    return '<div class="m m-box"><b>Allow this app to track your activity across other apps and websites?</b><div class="r"><button type="button">Ask app not to track</button><button type="button">Allow</button></div></div>';
  };
  M.daisy = function () {
    var p = '';
    for (var i = 0; i < 10; i++) p += '<ellipse cx="100" cy="40" rx="11" ry="30" fill="#fff" stroke="#999" transform="rotate(' + (i * 36) + ' 100 100)"/>';
    return '<svg class="m" viewBox="0 0 200 200" width="190"><rect width="200" height="200" fill="#cde8c0"/>' + p + '<circle cx="100" cy="100" r="16" fill="#f6c700"/></svg>';
  };
  M.radio = function () {
    return '<svg class="m" viewBox="0 0 240 150" width="240"><rect x="30" y="40" width="150" height="90" rx="12" fill="#a0521d"/><circle cx="75" cy="85" r="26" fill="#e9d8a6" stroke="#4a2a0c" stroke-width="3"/><path d="M120 62H165M120 80H165M120 98H165" stroke="#4a2a0c" stroke-width="4"/><path d="M195 60Q215 85 195 110M208 48Q238 85 208 122" fill="none" stroke="#e0482b" stroke-width="4"/></svg>';
  };

  function art(d) {
    var a = d.art || {};
    if (a.type === 'image') {
      return '<div class="ad"><img src="' + esc(a.src) + '" alt="' + esc(a.alt || d.title) + '" loading="lazy" data-img="1"></div>';
    }
    var f = M[a.name] || M.slogan;
    return '<div class="ad">' + f(d) + '</div>';
  }

  /* ---------- build ---------- */
  function build(data) {
    stops = data;
    line.innerHTML = '';
    data.forEach(function (d, i) {
      var li = document.createElement('li');
      li.className = 'stop';
      li.id = 's' + i;
      li.tabIndex = -1;
      var credit = d.art && d.art.type === 'image' && d.art.page ? '<div class="credit"><a href="' + esc(d.art.page) + '" target="_blank" rel="noopener">Image: Wikimedia Commons</a></div>' : '';
      li.innerHTML = '<div class="card">' + art(d) + '<div class="meta"><div class="y">' + esc(d.yearLabel) + '</div><h2>' + esc(d.title) + '</h2><p>' + esc(d.text) + '</p>' + credit + '</div></div>';
      line.appendChild(li);
      els.push(li);
    });
    countEl.textContent = data.length + ' stops';
    line.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t.tagName === 'IMG') {
        t.removeAttribute('src'); t.alt = 'Image did not load';
        t.parentNode.insertAdjacentHTML('beforeend', '<div class="m m-slogan" style="font-size:18px">' + esc(t.getAttribute('alt') || '') + '</div>');
        t.style.display = 'none';
      }
    }, true);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.05 });
      els.forEach(function (el) { io.observe(el); });
    } else els.forEach(function (el) { el.classList.add('in'); });
    initSkips();
    onScroll();
  }

  /* ---------- year counter ---------- */
  var tick = false;
  function onScroll() {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      tick = false;
      var mid = window.innerHeight * 0.55, best = -1, bd = 1e9;
      for (var i = 0; i < els.length; i++) {
        var r = els[i].getBoundingClientRect(), c = (r.top + r.bottom) / 2, dd = Math.abs(c - mid);
        if (r.bottom > 60 && r.top < window.innerHeight && dd < bd) { bd = dd; best = i; }
      }
      if (best >= 0 && best !== cur) {
        if (cur >= 0) els[cur].classList.remove('cur');
        cur = best; els[cur].classList.add('cur');
        yearEl.textContent = stops[cur].yearLabel;
        countEl.textContent = (cur + 1) + ' of ' + stops.length;
      }
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progEl.style.width = (h > 0 ? 100 * window.scrollY / h : 0) + '%';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- keyboard ---------- */
  function go(n) {
    n = Math.max(0, Math.min(els.length - 1, n));
    els[n].scrollIntoView({ block: 'center' });
    els[n].focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target.tagName;
    if (t === 'INPUT' && e.target !== blocker) return;
    var k = e.key, c = cur < 0 ? 0 : cur;
    if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'j' || k === 'PageDown') { e.preventDefault(); go(c + 1); }
    else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'k' || k === 'PageUp') { e.preventDefault(); go(c - 1); }
    else if (k === 'Home') { e.preventDefault(); window.scrollTo(0, 0); }
    else if (k === 'End') { e.preventDefault(); go(els.length - 1); }
    else if (k === 'b' && t !== 'INPUT') { blocker.click(); }
  });
  document.getElementById('top').addEventListener('click', function () { window.scrollTo(0, 0); });

  /* ---------- touch: swipe is plain scrolling ---------- */

  /* ---------- ad blocker ---------- */
  var blockedCount = 0;
  function setBlock(on) {
    document.body.classList.toggle('blocked', on);
    blocker.checked = on;
    if (on) {
      blockedCount = document.querySelectorAll('.ad').length + document.querySelectorAll('.fl').length;
      Array.prototype.forEach.call(document.querySelectorAll('.fl'), function (n) { n.remove(); });
    }
    Array.prototype.forEach.call(document.querySelectorAll('.m-blk .n'), function (n) { n.textContent = on ? blockedCount : 0; });
    say(on ? 'Ad blocker on' : 'Ad blocker off');
  }
  blocker.addEventListener('change', function () { setBlock(blocker.checked); });

  /* ---------- interactive bits ---------- */
  function flood() {
    if (document.body.classList.contains('blocked')) { say('Your ad blocker stopped the pop-ups.'); return; }
    var msgs = ['You have won a prize!', 'Your computer may be slow. Click to fix.', 'Your prize is waiting.', 'Free gift! Take the survey.', 'Congratulations, visitor!', 'Save 50% today only.', 'Click here to close this window.', 'Install our toolbar.'];
    for (var i = 0; i < 8; i++) {
      var w = document.createElement('div');
      w.className = 'win fl';
      w.style.left = (Math.random() * Math.max(10, window.innerWidth - 250)) + 'px';
      w.style.top = (70 + Math.random() * Math.max(10, window.innerHeight - 220)) + 'px';
      w.innerHTML = '<div class="t">Ad ' + (i + 1) + ' <button type="button" aria-label="Close" data-act="close">x</button></div><div class="b">' + msgs[i] + '<br><button type="button" data-act="decoy">OK</button></div>';
      document.body.appendChild(w);
    }
    say('8 pop-ups. Close each one with x.');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-act]');
    if (!a) return;
    var act = a.getAttribute('data-act');
    if (act === 'close') { a.closest('.fl').remove(); var n = document.querySelectorAll('.fl').length; say(n ? n + ' left' : 'All closed.'); }
    else if (act === 'decoy') { a.textContent = 'Another one!'; var b = document.createElement('div'); b.className = 'win fl'; b.style.left = Math.random() * (window.innerWidth - 250) + 'px'; b.style.top = (70 + Math.random() * 200) + 'px'; b.innerHTML = '<div class="t">Ad <button type="button" data-act="close">x</button></div><div class="b">You clicked OK. Here is another.</div>'; document.body.appendChild(b); }
    else if (act === 'flood') flood();
    else if (act === 'banner') say('You did.');
    else if (act === 'million') say('Nothing happened. Nobody won.');
    else if (act === 'mush') { e.stopPropagation(); }
    else if (act === 'miss') { var m2 = document.getElementById('mmsg'); if (m2) m2.textContent = 'Missed. Try again.'; }
    else if (act === 'blk') setBlock(!blocker.checked);
    else if (act === 'cookie') { a.parentNode.parentNode.innerHTML = 'Saved. You said yes to 412 partners.'; }
    else if (act === 'cookie2') { a.parentNode.parentNode.innerHTML = 'Manage choices: 412 switches, all on.'; }
  });

  function initSkips() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-skip]'), function (box) {
      var btn = box.querySelector('button'), bar = box.querySelector('.bar2'), big = box.querySelector('.big'), n, timer;
      function start() {
        clearInterval(timer); n = 5; big.textContent = ''; btn.disabled = true; btn.textContent = 'Skip ad in ' + n;
        bar.style.transition = 'none'; bar.style.width = '0';
        setTimeout(function () { bar.style.transition = 'width 15s linear'; bar.style.width = '100%'; }, 30);
        timer = setInterval(function () {
          n--;
          if (n > 0) btn.textContent = 'Skip ad in ' + n;
          else { clearInterval(timer); btn.disabled = false; btn.textContent = 'Skip ad'; }
        }, 1000);
      }
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        clearInterval(timer); big.textContent = 'Skipped. Here is your video.'; btn.disabled = true; btn.textContent = 'Done';
        setTimeout(start, 2500);
      });
      if ('IntersectionObserver' in window) {
        var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); start(); } }, { threshold: 0.5 });
        o.observe(box);
      } else start();
    });
  }

  document.getElementById('top').addEventListener('click', function () { go(0); });
  fetch('ads-data.json').then(function (r) { return r.json(); }).then(build).catch(function () {
    line.innerHTML = '<li class="loading">The data did not load. Reload the page.</li>';
  });
})();
