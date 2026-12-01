/* Holiday mode: snowfall over every view and squashed, stretched Santas along the top and bottom edges.
   On by default from 1 December to 6 January; the ❄ in the view bar turns it on or off. License: VPL. */
(function () {
  'use strict';
  var M = window.MYC;
  function inSeason() { var d = new Date(), m = d.getMonth(), day = d.getDate(); return (m === 11) || (m === 0 && day <= 6); }
  var pref = M.store.get('holiday', null);
  M.holiday = pref === null ? inSeason() : !!pref;

  /* An original, deliberately crude Santa, drawn as SVG and used as a repeating border tile. */
  var SANTA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M9 17c2-10 16-13 22-6l5 9-4 1-4-6c-4-3-12-3-15 4z" fill="#c8102e"/>' +
    '<circle cx="36" cy="21" r="3" fill="#fff"/><rect x="7" y="15" width="25" height="5" rx="2.5" fill="#fff"/><circle cx="20" cy="24" r="7" fill="#f1c9a5"/>' +
    '<circle cx="17.5" cy="22.5" r="1" fill="#222"/><circle cx="22.5" cy="22.5" r="1" fill="#222"/><circle cx="20" cy="25.5" r="1.4" fill="#e07a7a"/>' +
    '<path d="M11 26c2 11 16 11 18 0-3 3-6 4-9 4s-6-1-9-4z" fill="#fff"/></svg>';
  var tile = 'url("data:image/svg+xml,' + encodeURIComponent(SANTA) + '")';

  var cv, raf, flakes = [];
  function start() {
    if (cv) return;
    document.documentElement.style.setProperty('--santa', tile);
    document.body.classList.add('holiday');
    cv = document.createElement('canvas');
    cv.id = 'snow'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, W, H;
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener('resize', size);
    var n = Math.min(160, Math.round(W * H / 9000));
    flakes = [];
    for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: .8 + Math.random() * 2.4, s: .3 + Math.random() * 1.1, w: Math.random() * 6.28 });
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function frame() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      flakes.forEach(function (f) {
        if (!reduce) { f.y += f.s; f.w += .02; f.x += Math.sin(f.w) * .4; }
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
      });
      raf = requestAnimationFrame(frame);
    }
    frame();
  }
  function end() {
    document.body.classList.remove('holiday');
    if (cv) { cancelAnimationFrame(raf); cv.remove(); cv = null; }
  }
  M.setHoliday = function (on) {
    M.holiday = !!on; M.store.set('holiday', M.holiday);
    if (M.holiday) start(); else end();
    M.renderBar();
    M.toast(M.holiday ? 'Holiday mode on. It will snow until you turn it off.' : 'Holiday mode off.');
  };
  M.holidayBoot = function () { if (M.holiday) start(); };
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-holiday]');
    if (t) { e.preventDefault(); M.setHoliday(!M.holiday); }
  });
})();
