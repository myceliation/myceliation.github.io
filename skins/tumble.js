/* Sporelr: a 2012-era blog-dashboard parody. Register: dark dashboard, white post cards, square avatars,
   post-type bar, notes, reblog chains, tags, endless scroll. Likes, reblogs and theme stay in this browser. */
MYC.register('tumble', {
  label: 'sporelr',
  title: 'Sporelr',
  docTitle: 'Dashboard • Sporelr',
  render: function (app, H, M) {
    var self = this, e = M.esc, gone = false, listeners = [], timers = [], io = null;
    self._gone = function () {
      gone = true;
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
      if (io) io.disconnect();
      listeners = []; timers = []; io = null;
    };
    function on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); listeners.push([el, ev, fn, opt]); }

    var BLOGS = ['spore-print-enthusiast', 'damp-and-dignified', 'gill-me-softly', 'log-of-the-lichen', 'mycelial-tea-party',
      'the-rotting-library', 'chanterelle-chanterelle', 'puffball-diaries', 'underhill-news', 'cap-and-stipe', 'ink-cap-poetry', 'slow-fruiting'];
    var ME = 'myceliation';
    var st = M.store.get('sporelr', null) || {};
    st.likes = st.likes || {}; st.reb = st.reb || []; st.follow = st.follow || {}; st.theme = st.theme || {};

    function save() { M.store.set('sporelr', st); }
    function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
    function rnd(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
    function avatar(name, size) {
      var h = hash(name) % 360;
      return '<svg viewBox="0 0 40 40" width="' + size + '" height="' + size + '" aria-hidden="true"><rect width="40" height="40" fill="hsl(' + h + ',28%,38%)"/>' +
        '<path d="M7 24c0-9 5-14 13-14s13 5 13 14z" fill="hsl(' + ((h + 40) % 360) + ',45%,72%)"/><path d="M17 24h6l1 9h-8z" fill="#f2ecdc"/>' +
        '<circle cx="15" cy="18" r="1.6" fill="#fff"/><circle cx="24" cy="15" r="1.6" fill="#fff"/></svg>';
    }
    function tagify(t) { return String(t).toLowerCase().replace(/[^a-z0-9 ]+/g, '').trim(); }

    /* ---------- the posts ---------- */
    var CHATS = [
      [['Morel', 'Why did the mushroom get invited to every party?'], ['Chanterelle', 'No idea.'], ['Morel', 'He is a fungi to be with.']],
      [['Puffball', 'I have a lot on my mind.'], ['Shiitake', 'Like what?'], ['Puffball', 'Spores.']],
      [['Oyster', 'Why are you so quiet?'], ['Truffle', 'I like to keep things underground.']],
      [['Lichen', 'We are in a relationship.'], ['Alga', 'We are in a symbiosis.'], ['Lichen', 'That is what I said.']],
      [['Stinkhorn', 'Nobody ever sits next to me at lunch.'], ['Button', 'I wonder why.'], ['Stinkhorn', 'I wonder too.']],
      [['Mycelium', 'I texted every mushroom in the forest at once.'], ['Birch', 'Did they reply?'], ['Mycelium', 'Slowly. I am still on read.']]
    ];
    var gifs = (M.gifPick ? M.gifPick(null, 8) : []);
    var tracks = [];
    ((H.music && H.music.playlists) || []).forEach(function (p) { (p.tracks || []).forEach(function (t) { tracks.push({ t: t, pl: p.title }); }); });
    var HOT = ['mushrooms', 'decay', 'forest floor', 'spore print', 'damp', 'rot', 'moss', 'lichen', 'fungi', 'compost'];

    function mk(id, type, o) {
      var r = rnd(hash(id));
      o.id = id; o.type = type;
      o.author = o.author || BLOGS[Math.floor(r() * BLOGS.length)];
      o.notes = o.notes != null ? o.notes : Math.floor(r() * r() * 900) + 3;
      if (o.chain === undefined) o.chain = r() < 0.4 ? BLOGS[Math.floor(r() * BLOGS.length)] : null;
      o.tags = o.tags || [];
      o.age = Math.floor(r() * 300) + 1;
      return o;
    }
    function build() {
      var list = [];
      H.works.forEach(function (w) {
        var tags = (w.tags || []).slice(0, 5).map(tagify).filter(Boolean);
        if (w.status === 'live' && w.url) {
          list.push(mk('w-' + w.id, 'link', { title: w.title, url: w.url, host: M.host(w.url), body: w.blurb, tags: tags, author: ME, chain: null }));
        } else {
          list.push(mk('w-' + w.id, 'text', { title: w.title + (w.status && w.status !== 'live' ? ' (' + w.status + ')' : ''), body: w.blurb, more: w.more, tags: tags, author: ME, chain: null }));
        }
      });
      (H.fortunes || []).forEach(function (f, i) {
        var r = rnd(hash('q' + i));
        list.push(mk('q-' + i, 'quote', { body: f, source: 'a fortune from the soil', tags: ['fortune', HOT[Math.floor(r() * HOT.length)]] }));
      });
      CHATS.forEach(function (c, i) {
        var r = rnd(hash('c' + i));
        list.push(mk('c-' + i, 'chat', { lines: c, tags: ['fungus jokes', 'chat', HOT[Math.floor(r() * HOT.length)]] }));
      });
      tracks.slice(0, 12).forEach(function (o, i) {
        list.push(mk('a-' + i, 'audio', { title: o.t.title, artist: o.t.artist, link: o.t.link, tags: ['music', 'listening', 'playlist'] }));
      });
      gifs.forEach(function (g, i) {
        var r = rnd(hash('p' + i));
        list.push(mk('p-' + i, 'photo', { gif: g, tags: ['gif', g.cat, HOT[Math.floor(r() * HOT.length)]] }));
      });
      /* deterministic shuffle, then the fake staff pick goes third */
      var r2 = rnd(4242);
      for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(r2() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
      list.splice(2, 0, mk('staff-1', 'text', { staff: true, author: 'sporelr-staff', chain: null, notes: 4096,
        title: 'Staff picks: blogs that are growing in the dark',
        body: 'Every week we pick a few blogs that came up through the leaf litter. This week: damp, quiet and well rotted.', tags: ['staff picks', 'blogs'] }));
      return list;
    }
    var ALL = build();
    var byId = {}; ALL.forEach(function (p) { byId[p.id] = p; });

    /* ---------- one card ---------- */
    var LABEL = { text: 'Text', photo: 'Photo', quote: 'Quote', link: 'Link', chat: 'Chat', audio: 'Audio', video: 'Video' };
    function notes(p) { return p.notes + (st.likes[p.id] ? 1 : 0) + (st.reb.indexOf(p.id) >= 0 ? 1 : 0); }
    function body(p) {
      if (p.type === 'link') return '<h3><a href="' + e(p.url) + '">' + e(p.title) + '</a></h3><p class="host">' + e(p.host) + '</p><p>' + e(p.body) + '</p>';
      if (p.type === 'text') return '<h3>' + e(p.title) + '</h3><p>' + e(p.body) + '</p>' + (p.more ? '<p class="more">' + e(p.more) + '</p>' : '');
      if (p.type === 'quote') return '<blockquote class="q">' + e(p.body) + '</blockquote><p class="src">' + e(p.source) + '</p>';
      if (p.type === 'chat') return '<h3>Overheard in the leaf litter</h3><ul class="chat">' + p.lines.map(function (l) { return '<li><b>' + e(l[0]) + ':</b> ' + e(l[1]) + '</li>'; }).join('') + '</ul>';
      if (p.type === 'audio') return '<div class="aud"><span class="play" aria-hidden="true">&#9654;</span><span><b>' + e(p.title) + '</b><br>' + e(p.artist) + '</span><a href="' + e(p.link) + '">Listen</a></div>';
      if (p.type === 'photo') return '<div class="ph">' + M.gifImg(p.gif, 'agif', 480) + '</div>';
      return '';
    }
    function card(p, mine) {
      var liked = !!st.likes[p.id], reb = st.reb.indexOf(p.id) >= 0;
      var who = mine ? ME : p.author;
      var chain = mine ? 'you reblogged this' : p.staff ? 'Staff pick' : p.chain ? e(p.author) + ' reblogged this from ' + e(p.chain) : '';
      if (mine) chain = 'you reblogged this from ' + e(p.author);
      return '<article class="post t-' + p.type + (p.staff ? ' staff' : '') + (mine ? ' mine' : '') + '" data-id="' + e(p.id) + '"><div class="av">' + avatar(who, 56) + '</div>' +
        '<div class="card"><header><a href="#" data-blog="' + e(who) + '"><b>' + e(who) + '</b></a> <span class="ty">' + LABEL[p.type] + '</span>' +
        (chain ? '<div class="chain">' + (mine ? e('you reblogged this from ') + e(p.author) : chain) + '</div>' : '') + '</header>' +
        '<div class="bd">' + body(p) + '</div>' +
        '<div class="tags">' + p.tags.map(function (t) { return '<a href="#" data-tag="' + e(t) + '">#' + e(t) + '</a>'; }).join(' ') + '</div>' +
        '<footer><span class="nt"><b>' + notes(p).toLocaleString() + '</b> notes</span><span class="act">' +
        '<button type="button" class="like' + (liked ? ' on' : '') + '" data-like="' + e(p.id) + '" aria-pressed="' + liked + '" title="Like">&#9829;<i> ' + (liked ? 'Liked' : 'Like') + '</i></button>' +
        '<button type="button" class="rb' + (reb ? ' on' : '') + '" data-reb="' + e(p.id) + '" aria-pressed="' + reb + '" title="Reblog">&#8635;<i> ' + (reb ? 'Reblogged' : 'Reblog') + '</i></button></span></footer></div></article>';
    }

    /* ---------- page shell ---------- */
    var types = ['text', 'photo', 'quote', 'link', 'chat', 'audio', 'video'];
    var ico = { text: 'Aa', photo: '\u25A3', quote: '\u201C', link: '\u221E', chat: '\u2026', audio: '\u266B', video: '\u25B6' };
    app.innerHTML = '<div class="sp"><header class="sp-top"><span class="logo">sporelr</span>' +
      '<form class="srch" role="search"><input type="search" class="q" placeholder="Search the dashboard" aria-label="Search the dashboard"></form>' +
      '<nav><a href="#" data-tab="dash" class="on">Dashboard</a><a href="#" data-tab="blog">Your blog</a></nav></header>' +
      '<div class="sp-wrap"><main class="sp-main">' +
      '<div class="types" role="group" aria-label="Post types">' + types.map(function (t) { return '<button type="button" data-type="' + t + '"><b>' + ico[t] + '</b><span>' + LABEL[t] + '</span></button>'; }).join('') + '</div>' +
      '<p class="filt" hidden></p><div class="feed"></div><div class="sentinel" aria-hidden="true"></div><p class="more-btn-wrap"><button type="button" class="more-btn">Load more posts</button></p></main>' +
      '<aside class="sp-side"><section class="me"><div class="hdr"></div><div class="mid"><span class="av">' + avatar(ME, 64) + '</span><b>' + ME + '</b><span class="fan">Fandom: Mycology</span></div>' +
      '<p class="tl">' + e(H.site.tagline || '') + '</p><button type="button" class="theme-btn">Customize theme</button>' +
      '<div class="theme" hidden><label>Background <input type="color" data-th="bg"></label><label>Accent <input type="color" data-th="accent"></label>' +
      '<label>Header GIF <select data-th="gif"><option value="">None</option></select></label><button type="button" class="th-reset">Reset</button></div></section>' +
      '<section class="box"><h4>Radar</h4><div class="radar"></div></section>' +
      '<section class="box"><h4>Recommended blogs</h4><ul class="rec"></ul></section>' +
      '<section class="box"><h4>Activity</h4><svg class="act-g" viewBox="0 0 240 70" role="img" aria-label="Activity graph"></svg><p class="cap">Spore activity, last 24 hours</p></section>' +
      '<section class="box"><h4>Ask ' + ME + ' anything</h4><form class="ask"><input type="text" maxlength="120" placeholder="Ask a question" aria-label="Question"><button type="submit">Ask</button></form></section>' +
      '</aside></div></div>';
    var $ = function (s) { return app.querySelector(s); };
    var root = $('.sp'), feed = $('.feed'), sentinel = $('.sentinel'), moreBtn = $('.more-btn'), filt = $('.filt'), q = $('.q');

    /* ---------- sidebar ---------- */
    var rad = $('.radar'), rg = gifs[0];
    rad.innerHTML = rg ? M.gifImg(rg, 'agif', 220) + '<p>' + e(M.fortune()) + '</p>' : '<p>' + e(M.fortune()) + '</p>';
    function recs() {
      $('.rec').innerHTML = BLOGS.slice(0, 5).map(function (b) {
        var f = !!st.follow[b];
        return '<li><span class="av">' + avatar(b, 32) + '</span><a href="#" data-blog="' + e(b) + '">' + e(b) + '</a><button type="button" data-fol="' + e(b) + '"' + (f ? ' class="on"' : '') + '>' + (f ? 'Following' : 'Follow') + '</button></li>';
      }).join('');
    }
    recs();
    var bars = '', r3 = rnd(99);
    for (var b = 0; b < 24; b++) { var hh = 8 + Math.floor(r3() * 54); bars += '<rect x="' + (b * 10 + 1) + '" y="' + (68 - hh) + '" width="8" height="' + hh + '"/>'; }
    $('.act-g').innerHTML = bars;

    /* theme */
    var sel = $('[data-th="gif"]');
    gifs.forEach(function (g, i) { var o = document.createElement('option'); o.value = g.src; o.textContent = 'GIF ' + (i + 1) + ' (' + g.cat + ')'; sel.appendChild(o); });
    function applyTheme() {
      var t = st.theme;
      root.style.setProperty('--bg', t.bg || '');
      root.style.setProperty('--accent', t.accent || '');
      if (!t.bg) root.style.removeProperty('--bg'); if (!t.accent) root.style.removeProperty('--accent');
      $('.hdr').style.backgroundImage = t.gif ? 'url("' + t.gif.replace(/"/g, '') + '")' : '';
      app.querySelectorAll('[data-th]').forEach(function (i) {
        var k = i.getAttribute('data-th');
        i.value = t[k] || (k === 'bg' ? '#36465d' : k === 'accent' ? '#6fb3d9' : '');
      });
    }
    applyTheme();

    /* ---------- feed state and endless scroll ---------- */
    var view = 'dash', tag = '', type = '', text = '', shown = 0, loop = 0, cursor = 0;
    function pool() {
      var l = ALL.filter(function (p) {
        if (tag && p.tags.indexOf(tag) < 0) return false;
        if (type && p.type !== type) return false;
        if (text) {
          var hay = (p.title || '') + ' ' + (p.body || '') + ' ' + (p.artist || '') + ' ' + p.tags.join(' ') + ' ' + p.author + ' ' + (p.lines ? p.lines.join(' ') : '');
          if (hay.toLowerCase().indexOf(text) < 0) return false;
        }
        return true;
      });
      return l;
    }
    var cur = [];
    function reset() {
      feed.innerHTML = ''; shown = 0; loop = 0; cursor = 0;
      if (view === 'blog') {
        cur = st.reb.map(function (id) { return byId[id]; }).filter(Boolean).reverse();
        feed.innerHTML = cur.length ? cur.map(function (p) { return card(p, true); }).join('') : '<div class="empty">You have not reblogged anything yet. Go to the Dashboard and press Reblog.</div>';
        moreBtn.parentNode.hidden = true; sentinel.hidden = true;
      } else {
        cur = pool();
        moreBtn.parentNode.hidden = false; sentinel.hidden = false;
        var mineTop = st.reb.slice().reverse().map(function (id) { return byId[id]; }).filter(function (p) { return p && cur.indexOf(p) >= 0; });
        feed.innerHTML = mineTop.map(function (p) { return card(p, true); }).join('');
        cur = cur.filter(function (p) { return mineTop.indexOf(p) < 0; });   /* a reblog shows once, at the top */
        if (!cur.length && !mineTop.length) feed.innerHTML = '<div class="empty">Nothing here. The spores are still looking.</div>';
        else more();
      }
      var bits = []; if (tag) bits.push('#' + tag); if (type) bits.push(LABEL[type] + ' posts'); if (text) bits.push('\u201C' + text + '\u201D');
      filt.hidden = !bits.length;
      filt.innerHTML = bits.length ? 'Showing ' + e(bits.join(' + ')) + ' <a href="#" data-clear>Clear</a>' : '';
      app.querySelectorAll('[data-tab]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-tab') === view); });
      app.querySelectorAll('[data-type]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-type') === type); });
    }
    function more() {
      if (gone || view !== 'dash' || !cur.length) return;
      var html = '';
      for (var i = 0; i < 10; i++) {
        if (cursor >= cur.length) {
          cursor = 0; loop++;
          html += '<div class="end">You\u2019ve reached the end of the internet. Starting over.</div>';
          if (cur.length < 3) break;
        }
        html += card(cur[cursor++], false);
      }
      feed.insertAdjacentHTML('beforeend', html);
      shown += 10;
    }
    var ticking = false;
    function check() {
      ticking = false;
      if (gone || view !== 'dash' || sentinel.hidden) return;
      if (sentinel.getBoundingClientRect().top < window.innerHeight + 400) { more(); }
    }
    function sched() { if (!ticking) { ticking = true; timers.push(setTimeout(check, 60)); } }
    on(window, 'scroll', sched, { passive: true });
    on(moreBtn, 'click', more);

    /* ---------- events ---------- */
    function refresh(id) {
      app.querySelectorAll('.post[data-id="' + id + '"]').forEach(function (a) {
        var p = byId[id], liked = !!st.likes[id], reb = st.reb.indexOf(id) >= 0;
        a.querySelector('.nt b').textContent = notes(p).toLocaleString();
        var l = a.querySelector('.like'); l.classList.toggle('on', liked); l.setAttribute('aria-pressed', liked); l.querySelector('i').textContent = liked ? ' Liked' : ' Like';
        var r = a.querySelector('.rb'); r.classList.toggle('on', reb); r.setAttribute('aria-pressed', reb); r.querySelector('i').textContent = reb ? ' Reblogged' : ' Reblog';
      });
    }
    on(app, 'click', function (ev) {
      var t = ev.target, a;
      if ((a = t.closest('[data-like]'))) {
        var id = a.getAttribute('data-like'); if (st.likes[id]) delete st.likes[id]; else st.likes[id] = 1;
        save(); refresh(id); return;
      }
      if ((a = t.closest('[data-reb]'))) {
        var rid = a.getAttribute('data-reb'), ix = st.reb.indexOf(rid);
        if (ix >= 0) { st.reb.splice(ix, 1); save(); reset(); }
        else {
          st.reb.push(rid); save();
          if (view === 'dash') { feed.insertAdjacentHTML('afterbegin', card(byId[rid], true)); refresh(rid); }
          M.toast('Reblogged to your blog.', 1800);
        }
        if (ix >= 0) M.toast('Reblog removed.', 1500);
        refresh(rid); return;
      }
      if ((a = t.closest('[data-tag]'))) { ev.preventDefault(); tag = a.getAttribute('data-tag'); view = 'dash'; reset(); window.scrollTo(0, 0); return; }
      if ((a = t.closest('[data-type]'))) { var ty = a.getAttribute('data-type'); type = type === ty ? '' : ty; view = 'dash'; reset(); return; }
      if ((a = t.closest('[data-tab]'))) { ev.preventDefault(); view = a.getAttribute('data-tab'); reset(); return; }
      if (t.closest('[data-clear]')) { ev.preventDefault(); tag = ''; type = ''; text = ''; q.value = ''; reset(); return; }
      if ((a = t.closest('[data-blog]'))) { ev.preventDefault(); M.toast(a.getAttribute('data-blog') + '.sporelr is private. The spores prefer it that way.', 2600); return; }
      if ((a = t.closest('[data-fol]'))) { var b = a.getAttribute('data-fol'); if (st.follow[b]) delete st.follow[b]; else st.follow[b] = 1; save(); recs(); return; }
      if (t.closest('.theme-btn')) { var th = $('.theme'); th.hidden = !th.hidden; return; }
      if (t.closest('.th-reset')) { st.theme = {}; save(); applyTheme(); return; }
    });
    on(app, 'input', function (ev) {
      var i = ev.target.closest && ev.target.closest('[data-th]');
      if (i) { st.theme[i.getAttribute('data-th')] = i.value; save(); applyTheme(); }
    });
    on(app, 'change', function (ev) {
      var i = ev.target.closest && ev.target.closest('select[data-th]');
      if (i) { st.theme.gif = i.value; save(); applyTheme(); }
    });
    on($('.srch'), 'submit', function (ev) { ev.preventDefault(); });
    on(q, 'input', function () { text = q.value.trim().toLowerCase(); view = 'dash'; reset(); });
    on($('.ask'), 'submit', function (ev) {
      ev.preventDefault(); ev.target.reset();
      M.toast('Thanks for asking. The spores will answer eventually.', 3000);
    });

    /* rare, harmless toast */
    function nudge() {
      if (gone) return;
      if (Math.random() < 0.25) M.toast('Someone is reblogging you right now.', 2600);
      timers.push(setTimeout(nudge, 40000 + Math.random() * 40000));
    }
    timers.push(setTimeout(nudge, 30000 + Math.random() * 30000));

    reset();
  },
  destroy: function () { if (this._gone) this._gone(); }
});
