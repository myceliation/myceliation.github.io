/* 中文模式: a hidden view. Affectionate parody of a 2013-era Chinese super-app homepage.
   Unlock: type 8888 (outside inputs) or open ?view=zh. Data: data/zh.json, radio/data/my-phone.json. License: VPL. */
(function () {
  'use strict';
  var M = window.MYC;
  if (!M) return;
  var store = M.store;

  /* the view bar lists hidden views once unlocked; wrap visible() so core needs no change */
  var baseVisible = M.visible;
  M.visible = function () {
    var l = baseVisible.call(M);
    if (store.get('zh-unlocked', false) && l.indexOf('zh') < 0) l.push('zh');
    return l;
  };

  /* 1-in-100 takeover: on a main-site load with no ?view=, Chinese mode may take over. ?zh=force always does (for testing). */
  var takeover = false;
  var baseBoot = M.boot;
  M.boot = function () {
    try {
      var u = new URL(location.href), force = u.searchParams.get('zh') === 'force';
      if (M.skins.zh && !u.searchParams.get('view') && (force || Math.random() < 0.01)) {
        takeover = true;
        store.set('zh-unlocked', true);
        u.searchParams.delete('zh');
        u.searchParams.set('view', 'zh');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    } catch (e) {}
    return baseBoot.apply(this, arguments);
  };

  function unlock(quiet) {
    if (store.get('zh-unlocked', false)) return;
    store.set('zh-unlocked', true);
    if (!quiet) M.toast('解锁了中文模式! 发财!', 5000);
    if (M.renderBar) M.renderBar();
    if (M.fitBar) M.fitBar();
    if (M.EGGS && M.EGGS.zh && M.egg) M.egg('zh');
  }

  /* 8888 anywhere outside an input */
  var buf = '';
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) { buf = ''; return; }
    if (e.key && e.key.length === 1) {
      buf = (buf + e.key).slice(-4);
      if (buf === '8888') { buf = ''; unlock(false); music(true); }
    }
  });

  /* music: a YouTube no-cookie playlist of red songs and folk instrumentals (data/zh-music.json), full volume,
     with a mute chip. Starts after a key press (8888) or when the view is opened; "mute" is kept for the session. */
  var frame = null, chip = null, musicP = null;
  function mute(remember) {
    if (frame) { frame.remove(); frame = null; }
    if (chip) { chip.remove(); chip = null; }
    if (remember) { try { sessionStorage.setItem('myc.zh-music', 'mute'); } catch (e) {} }
  }
  function music(force) {
    if (frame) return;
    try { if (force) sessionStorage.removeItem('myc.zh-music'); else if (sessionStorage.getItem('myc.zh-music') === 'mute') return; } catch (e) {}
    (musicP || (musicP = fetch('data/zh-music.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (x) { musicP = null; throw x; })))
      .then(function (Z) {
        if (frame || !Z.videos || !Z.videos.length) return;
        if (window.MYC_HOL && window.MYC_HOL.stop) window.MYC_HOL.stop(false);
        var ids = Z.videos.map(function (v) { return encodeURIComponent(v.id); });
        frame = document.createElement('iframe');
        frame.id = 'zh-music-frame'; frame.title = Z.label || '音乐'; frame.setAttribute('allow', 'autoplay; encrypted-media');
        frame.style.cssText = 'position:fixed;left:-400px;bottom:0;width:200px;height:200px;border:0';
        frame.src = 'https://www.youtube-nocookie.com/embed/' + ids[0] + '?autoplay=1&loop=1&playlist=' + ids.join(',');
        document.body.appendChild(frame);
        chip = document.createElement('div'); chip.id = 'zh-music-chip'; chip.setAttribute('role', 'status'); chip.setAttribute('lang', 'zh-CN');
        chip.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:9999;background:#c8102e;color:#ffeb99;border:2px solid #f5c542;border-radius:1rem;padding:.2rem .8rem;font:13px/1.4 "Microsoft YaHei","PingFang SC",sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.4)';
        chip.appendChild(document.createTextNode('♪ 正在播放: ' + (Z.label || '') + ' ('));
        var b = document.createElement('button'); b.type = 'button'; b.textContent = '静音';
        b.style.cssText = 'border:0;background:none;color:#fff;text-decoration:underline;cursor:pointer;font:inherit;padding:0';
        b.addEventListener('click', function () { mute(true); });
        chip.appendChild(b); chip.appendChild(document.createTextNode(')'));
        document.body.appendChild(chip);
      }).catch(function () {});
  }

  /* shared, fetched once */
  var zhP = null, songP = null;
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function getZh() { return zhP || (zhP = getJSON('data/zh.json').catch(function (x) { zhP = null; throw x; })); }
  function getSongs() { return songP || (songP = getJSON('radio/data/my-phone.json').catch(function (x) { songP = null; throw x; })); }

  function hue(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }

  function level(c) {
    if (c < 400) return ['需要堆肥', '您的菌丝有些干燥，请多喝水、多腐烂。'];
    if (c < 560) return ['待发酵', '您的菌丝正在努力，请继续保持潮湿。'];
    if (c < 700) return ['良好', '您的菌丝表现良好，孢子很满意。'];
    if (c < 800) return ['优秀', '您的菌丝四通八达，邻居的橡树向您致意。'];
    return ['极优', '您已成为森林地下的模范公民。蘑菇将在雨后为您鼓掌。'];
  }

  M.register('zh', {
    label: '中文',
    title: '中文模式',
    docTitle: '菌丝门户 · 中文模式',
    hidden: true,
    render: function (app, H, M) {
      var self = this, e = M.esc, gone = false;
      this._gone = function () { gone = true; };
      this._cleanup = [];
      function on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); self._cleanup.push(function () { el.removeEventListener(ev, fn, opt); }); }
      unlock(true);
      if (takeover) {
        /* browsers block sound before a gesture: start the music on the first one */
        takeover = false;
        var go = function () { document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); music(true); };
        document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
        this._cleanup.push(function () { document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); });
      } else music(false);
      if (!store.get('zh-seen', false)) { store.set('zh-seen', true); }

      var credit = +store.get('zh-credit', 600); if (!isFinite(credit)) credit = 600;
      var readPhyla = {}, likes = store.get('zh-likes', {}), shuffles = [];

      var root = document.createElement('div');
      root.className = 'zh-root locked';
      root.setAttribute('lang', 'zh-CN');
      root.innerHTML =
        '<section class="zh-lock" aria-label="解锁">' +
          '<div class="zh-lock-top"><b>菌丝门户</b><span class="zh-sig">▂▄▆█ 孢子网络</span></div>' +
          '<div class="zh-clock"><div class="zh-time"></div><div class="zh-date"></div></div>' +
          '<div class="zh-slider" id="zh-slider"><div class="zh-track"><span class="zh-sltxt">滑动解锁菌丝</span></div>' +
          '<button type="button" class="zh-knob" aria-label="滑动解锁菌丝（按回车键也可以）"><i></i></button></div>' +
          '<p class="zh-lock-note">向右滑动，进入菌丝世界</p>' +
        '</section>' +
        '<div class="zh-main" hidden>' +
          '<header class="zh-head"><span class="zh-logo">菌</span><div><h1>菌丝门户</h1><p class="zh-tag"></p></div>' +
          '<div class="zh-pill" title="信用分">信用分 <b class="zh-cr">600</b></div></header>' +
          '<div class="zh-load" role="status">载入中……</div>' +
        '</div>';
      app.appendChild(root);


      /* ---- pop-up ads: original CSS/SVG parody of 2000s-2010s portal and download-site pop-ups ---- */
      var ADS = [
        { t: '是兄弟就来砍我', b: '兄弟齐心 其利断金! 10万人同时在线', c: '马上进入', k: 'game', tag: '热' },
        { t: '传奇 一刀999级', b: '一刀999级! 开服送屠龙! 不花钱也能玩', c: '点击下载', k: 'game', tag: '爆' },
        { t: '点击领取红包', b: '菌丝红包已到账! 手慢无', c: '领取红包', k: 'red', tag: '新' },
        { t: '恭喜您中奖了!', b: '您是第 9999999 位访客! 奖品: 一朵蘑菇', c: '立即领奖', k: 'win', tag: '爆' },
        { t: '高速下载', b: '全网最快 无需等待 绿色无毒 (真的)', c: '高速下载', k: 'dl', tag: '热' },
        { t: '美女在线', b: '附近的蘑菇正在等您 (不是真的人)', c: '在线聊天', k: 'chat', tag: '新' },
        { t: '扫一扫 送大礼', b: '扫描二维码 领取孢子大礼包', c: '扫码领取', k: 'qr', tag: '新' }
      ];
      var adBox = document.createElement('div'); adBox.className = 'zh-ads'; adBox.setAttribute('aria-hidden', 'true');
      var adAll = document.createElement('button'); adAll.type = 'button'; adAll.className = 'zh-adall'; adAll.textContent = '关闭全部'; adAll.hidden = true;
      root.appendChild(adBox); root.appendChild(adAll);
      var adTimer = 0, adN = 0, adOn = false;
      function qr(seed) {
        var n = 11, r = '', x = seed * 7919 + 13;
        for (var i = 0; i < n * n; i++) {
          x = (x * 1103515245 + 12345) & 0x7fffffff;
          var cx = i % n, cy = (i / n) | 0;
          var fin = (cx < 3 && cy < 3) || (cx > 7 && cy < 3) || (cx < 3 && cy > 7);
          if (fin ? (cx % 8 !== 1 || cy % 8 !== 1) && !((cx === 1 || cx === 9) && (cy === 1 || cy === 9) && false) : (x >> 8) & 1) r += '<rect x="' + cx + '" y="' + cy + '" width="1" height="1"/>';
        }
        return '<svg class="zh-adqr" viewBox="0 0 11 11" shape-rendering="crispEdges" fill="#000"><rect width="11" height="11" fill="#fff"/>' + r + '</svg>';
      }
      function adCount() { return adBox.children.length; }
      function adSync() { adAll.hidden = adCount() === 0; }
      function spawnAd() {
        if (gone || adCount() >= 6) return;
        var a = ADS[Math.floor(Math.random() * ADS.length)];
        var d = document.createElement('div'); d.className = 'zh-ad zh-ad-' + a.k;
        var w = Math.min(230, window.innerWidth - 16), h = 150;
        d.style.width = w + 'px';
        d.style.left = Math.max(4, Math.random() * (window.innerWidth - w - 8)) + 'px';
        d.style.top = Math.max(40, Math.random() * (window.innerHeight - h - 60)) + 'px';
        var art = a.k === 'qr' ? qr(++adN) : '<span class="zh-adart zh-adart-' + a.k + '" aria-hidden="true"></span>';
        d.innerHTML = '<div class="zh-adbar"><span class="zh-adtag">' + e(a.tag) + '!</span><b></b><button type="button" class="zh-adx" aria-label="关闭">✕</button></div>' +
          '<div class="zh-adbody">' + art + '<p></p></div><span class="zh-adcta"></span>';
        d.querySelector('b').textContent = a.t; d.querySelector('p').textContent = a.b; d.querySelector('.zh-adcta').textContent = a.c;
        var x = d.querySelector('.zh-adx'), dodged = Math.random() < 0.4 ? 0 : 1;
        function dodge(ev) {
          if (dodged) return false;
          dodged = 1;
          if (ev) { ev.preventDefault(); ev.stopPropagation(); }
          d.style.left = Math.max(4, Math.random() * (window.innerWidth - w - 8)) + 'px';
          d.style.top = Math.max(40, Math.random() * (window.innerHeight - h - 60)) + 'px';
          return true;
        }
        x.addEventListener('mouseenter', function () { dodge(); });
        x.addEventListener('pointerdown', dodge);
        x.addEventListener('click', function (ev) { if (dodge(ev)) return; ev.stopPropagation(); d.remove(); adSync(); });
        adBox.appendChild(d); adSync();
      }
      function adLoop() {
        adTimer = setTimeout(function () { if (document.visibilityState !== 'hidden') spawnAd(); adLoop(); }, 3000 + Math.random() * 2500);
      }
      function startAds() {
        if (adOn || gone) return; adOn = true;
        setTimeout(function () { if (!gone) spawnAd(); }, 1200);
        adLoop();
      }
      function clearAds() { adBox.innerHTML = ''; adSync(); }
      adAll.addEventListener('click', clearAds);
      this._cleanup.push(function () { clearTimeout(adTimer); adOn = false; clearAds(); });

      /* ---- lock screen ---- */
      var tm = root.querySelector('.zh-time'), dt = root.querySelector('.zh-date');
      function tick() {
        var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
        tm.textContent = p(d.getHours()) + ':' + p(d.getMinutes());
        dt.textContent = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + '日一二三四五六'.charAt(d.getDay());
      }
      tick(); M.timers.push(setInterval(tick, 20000));

      var slider = root.querySelector('#zh-slider'), knob = slider.querySelector('.zh-knob'), sltxt = slider.querySelector('.zh-sltxt');
      var dragging = false, sx = 0, pos = 0, max = 1;
      function setPos(p) { pos = Math.max(0, Math.min(max, p)); knob.style.transform = 'translateX(' + pos + 'px)'; sltxt.style.opacity = String(Math.max(0, 1 - pos / (max * 0.6))); }
      function reveal() {
        if (!root.classList.contains('locked')) return;
        root.classList.remove('locked'); root.classList.add('open');
        root.querySelector('.zh-lock').hidden = true;
        root.querySelector('.zh-main').hidden = false;
        window.scrollTo(0, 0);
        if (!built) build();
        startAds();
      }
      knob.addEventListener('pointerdown', function (ev) {
        dragging = true; sx = ev.clientX - pos; max = slider.clientWidth - knob.offsetWidth - 8;
        knob.classList.add('drag'); try { knob.setPointerCapture(ev.pointerId); } catch (x) {}
        ev.preventDefault();
      });
      knob.addEventListener('pointermove', function (ev) { if (dragging) setPos(ev.clientX - sx); });
      function end() {
        if (!dragging) return; dragging = false; knob.classList.remove('drag');
        if (pos >= max * 0.85) { setPos(max); reveal(); } else { knob.classList.add('back'); setPos(0); setTimeout(function () { knob.classList.remove('back'); }, 250); }
      }
      knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);
      knob.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowRight') { ev.preventDefault(); max = slider.clientWidth - knob.offsetWidth - 8; setPos(max); setTimeout(reveal, 150); }
      });

      /* ---- main content ---- */
      var built = false, Z = null;
      var main = root.querySelector('.zh-main');
      getZh().then(function (z) { Z = z; if (!gone) { main.querySelector('.zh-tag').textContent = z.site.tagline; if (!root.classList.contains('locked') && !built) build(); } })
        .catch(function () { if (!gone) main.querySelector('.zh-load').textContent = '中文数据载入失败。'; });

      function saveCredit() { store.set('zh-credit', credit); }
      function paintCredit(msg) {
        var l = level(credit);
        root.querySelectorAll('.zh-cr').forEach(function (n) { n.textContent = credit; });
        var lv = root.querySelector('.zh-lv'); if (lv) { lv.textContent = l[0]; }
        var ms = root.querySelector('.zh-crmsg'); if (ms) ms.textContent = msg || l[1];
        var bar = root.querySelector('.zh-crbar i'); if (bar) bar.style.width = Math.max(2, Math.min(100, (credit - 300) / 6.5)) + '%';
      }
      function addCredit(n, msg) {
        credit += n; saveCredit();
        paintCredit(msg);
        var f = root.querySelector('.zh-float');
        if (f) { f.textContent = (n > 0 ? '+' : '') + n; f.className = 'zh-float ' + (n > 0 ? 'up' : 'down'); void f.offsetWidth; f.classList.add('go'); }
      }

      function build() {
        if (built || !Z || root.classList.contains('locked')) return;
        built = true;
        main.querySelector('.zh-load').remove();
        var work = {}, fortunes = Z.fortunes || [];
        var phHtml = H.phyla.map(function (ph) {
          var zp = (Z.phyla || {})[String(ph.id)] || { name: ph.name, blurb: ph.blurb };
          var ws = H.works.filter(function (w) { return w.phylum === ph.id; });
          return '<details class="zh-ph" data-ph="' + e(ph.id) + '"><summary><span class="zh-phn">' + e(zp.name) + '</span><span class="zh-cnt">' + ws.length + '</span></summary>' +
            '<p class="zh-phb">' + e(zp.blurb) + '</p><ul class="zh-apps">' + ws.map(function (w) {
              var zw = (Z.works || {})[w.id] || { title: w.title, blurb: w.blurb };
              var st = (Z.statuses || {})[w.status] || w.status || '';
              var live = w.status === 'live' && M.href(w);
              var ch = Array.from(zw.title)[0] || '菌';
              var inner = '<span class="zh-ico" style="--h:' + hue(w.id) + '"><b>' + e(ch) + '</b></span><span class="zh-at"><strong>' + e(zw.title) + '</strong><small>' + e(zw.blurb) + '</small><em class="zh-st' + (live ? ' live' : '') + '">' + e(st) + '</em></span>';
              return '<li>' + (live ? '<a href="' + e(M.href(w)) + '">' + inner + '</a>' : '<span class="zh-off">' + inner + '</span>') + '</li>';
            }).join('') + '</ul></details>';
        }).join('');

        var firstDay = Math.floor(Date.now() / 864e5), fi = firstDay % (fortunes.length || 1);
        var fkey = String(firstDay);
        main.insertAdjacentHTML('beforeend',
          '<div class="zh-float" aria-hidden="true"></div>' +
          '<nav class="zh-tabs" aria-label="栏目"><button type="button" data-go="zh-portal">门户</button><button type="button" data-go="zh-chart">热歌榜</button><button type="button" data-go="zh-fort">每日一签</button><button type="button" data-go="zh-score">信用分</button></nav>' +
          '<section class="zh-sec" id="zh-portal"><h2><span>菌丝大全</span><small>点开分类，看看有什么</small></h2>' + phHtml + '</section>' +
          '<section class="zh-sec" id="zh-chart"><h2><span>热歌榜 Top 100</span><button type="button" class="zh-btn zh-shuf">换一批</button></h2>' +
          '<div class="zh-chart"><p class="zh-note">榜单载入中……</p></div></section>' +
          '<section class="zh-sec" id="zh-fort"><h2><span>每日一签</span><small>今日运势</small></h2>' +
          '<div class="zh-fortune"><div class="zh-seal" aria-hidden="true"><span>菌<br>签</span></div><p class="zh-ftxt"></p>' +
          '<button type="button" class="zh-btn zh-like" aria-pressed="false">♥ 赞这一签</button></div></section>' +
          '<section class="zh-sec" id="zh-score"><h2><span>信用分</span><small class="zh-lv"></small></h2>' +
          '<div class="zh-meter"><div class="zh-big"><b class="zh-cr"></b><span>分</span></div><div class="zh-crbar"><i></i></div>' +
          '<p class="zh-crmsg" role="status"></p>' +
          '<p class="zh-rules">赞签 +5 · 读分类 +2 · 狂点换一批 −1 · 堆肥回收 +10</p>' +
          '<p class="zh-compost">堆肥角：<a href="?view=plain">普通版</a> <a href="?view=terminal">终端版</a> <a href="?view=encyclopedia">百科版</a></p></div></section>' +
          '<section class="zh-sec zh-about"><h2><span>关于</span></h2><p></p></section>' +
          '<footer class="zh-foot"><p>备案号: 菌ICP备00000000号</p><p>本站为玩笑戏仿，信用分仅供一笑，不会真的评判任何人。</p><p><a href="?view=plain">返回普通模式</a></p></footer>');
        main.querySelector('.zh-about p').textContent = Z.site.about;
        paintCredit();

        /* fortune */
        var ftxt = main.querySelector('.zh-ftxt'), like = main.querySelector('.zh-like');
        ftxt.textContent = fortunes[fi] || '';
        function paintLike() { var on = !!likes[fkey]; like.setAttribute('aria-pressed', on); like.classList.toggle('on', on); like.textContent = on ? '♥ 已赞' : '♡ 赞这一签'; }
        paintLike();
        on(like, 'click', function () {
          if (likes[fkey]) { delete likes[fkey]; store.set('zh-likes', likes); paintLike(); addCredit(-5, '您收回了赞。菌丝表示理解。'); }
          else { likes[fkey] = 1; store.set('zh-likes', likes); paintLike(); addCredit(5, '感谢点赞！您的菌丝表现良好。'); }
        });

        /* phyla */
        main.querySelectorAll('.zh-ph').forEach(function (d) {
          d.addEventListener('toggle', function () {
            var id = d.getAttribute('data-ph');
            if (d.open && !readPhyla[id]) { readPhyla[id] = 1; addCredit(2, '您阅读了一个分类，孢子加分。'); }
          });
        });

        /* tabs */
        on(main.querySelector('.zh-tabs'), 'click', function (ev) {
          var b = ev.target.closest('[data-go]'); if (!b) return;
          var t = document.getElementById(b.getAttribute('data-go')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        /* compost: any ?view= link outside the bar */
        on(document, 'click', function (ev) {
          var a = ev.target.closest && ev.target.closest('a[href*="?view="]');
          if (!a || a.closest('#bar')) return;
          credit += 10; saveCredit();
          M.toast('堆肥回收 +10', 2500);
        }, true);

        chart();
      }

      /* ---- chart ---- */
      var songs = null, picks = [], moves = [];
      function sample() {
        var a = songs, n = Math.min(100, a.length), seen = {}, out = [];
        while (out.length < n) { var i = Math.floor(Math.random() * a.length); if (!seen[i]) { seen[i] = 1; out.push(a[i]); } }
        picks = out;
        moves = out.map(function () {
          var r = Math.random();
          if (r < 0.15) return '<span class="mv new">新</span>';
          var n = 1 + Math.floor(Math.random() * 9);
          if (r < 0.55) return '<span class="mv up">▲' + n + '</span>';
          if (r < 0.9) return '<span class="mv dn">▼' + (1 + (n % 5)) + '</span>';
          return '<span class="mv eq">—</span>';
        });
      }
      function paintChart() {
        var box = root.querySelector('.zh-chart'); if (!box) return;
        box.innerHTML = '<ol class="zh-rows">' + picks.map(function (s, i) {
          return '<li class="zh-row" data-i="' + i + '" tabindex="0" role="button" aria-label="播放 ' + e(s[1]) + '"><span class="rk' + (i < 3 ? ' top' : '') + '">' + (i + 1) + '</span>' +
            '<span class="sg"><b>' + e(s[1]) + '</b><small>' + e(s[2]) + '</small></span>' + moves[i] + '<span class="pl">▶</span></li>';
        }).join('') + '</ol>';
      }
      function chart() {
        getSongs().then(function (a) { if (gone) return; songs = a; sample(); paintChart(); })
          .catch(function () { var b = root.querySelector('.zh-chart'); if (!gone && b) b.innerHTML = '<p class="zh-note">榜单暂时载入失败。</p>'; });
      }
      function play(li) {
        var s = picks[+li.getAttribute('data-i')]; if (!s) return;
        root.querySelectorAll('.zh-player').forEach(function (n) { n.remove(); });
        root.querySelectorAll('.zh-row.cur').forEach(function (n) { n.classList.remove('cur'); });
        li.classList.add('cur');
        var p = document.createElement('li'); p.className = 'zh-player';
        p.innerHTML = '<iframe title="' + e(s[1]) + '" src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(s[0]) + '?autoplay=1" allow="autoplay; encrypted-media" allowfullscreen loading="lazy"></iframe>';
        li.parentNode.insertBefore(p, li.nextSibling);
      }
      on(root, 'click', function (ev) {
        var li = ev.target.closest('.zh-row'); if (li) { play(li); return; }
        if (ev.target.closest('.zh-shuf')) {
          if (!songs) return;
          var now = Date.now(); shuffles = shuffles.filter(function (t) { return now - t < 10000; }); shuffles.push(now);
          sample(); paintChart();
          if (shuffles.length > 3) addCredit(-1, '换得太勤快了。菌丝需要时间长大，请耐心。');
        }
      });
      on(root, 'keydown', function (ev) {
        if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('zh-row')) { ev.preventDefault(); play(ev.target); }
      });
      self._root = root;
    },
    destroy: function () {
      if (this._gone) this._gone();
      (this._cleanup || []).forEach(function (f) { try { f(); } catch (e) {} });
      this._cleanup = [];
      var r = this._root; if (r && r.parentNode) r.parentNode.removeChild(r);
      this._root = null;
    }
  });
})();
