/* giger.js - original procedural biomechanical backdrop (ribbed tunnel, tubes, vertebrae).
   Low-res canvas, ordered dither, silver-grey. Nothing here copies any existing artwork. */
(function () {
  var c = document.getElementById('bg');
  if (!c) { c = document.createElement('canvas'); c.id = 'bg'; document.body.insertBefore(c, document.body.firstChild); }
  c.setAttribute('aria-hidden', 'true');
  var ctx = c.getContext('2d'), W = 180, H = 100, img, t = 0, timer = 0;
  var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // 4x4 Bayer
  var L = 7; // grey levels
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function size() {
    var vw = Math.max(window.innerWidth, 1), vh = Math.max(window.innerHeight, 1);
    W = vw < 600 ? 110 : 180;
    H = Math.max(40, Math.min(300, Math.round(W * vh / vw)));
    c.width = W; c.height = H; img = ctx.createImageData(W, H);
    draw();
  }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sstep(a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function field(x, y) {
    var cx = W * 0.5 + Math.sin(t * 0.05) * 3, cy = H * 0.42;
    var nx = (x - cx) / W, ny = (y - cy) / W * 1.15;
    var r = Math.sqrt(nx * nx + ny * ny) + 0.0001;
    var a = Math.atan2(ny, nx);
    var z = 1 / (r + 0.07);                         // depth down the tunnel
    var aw = a + 0.35 * Math.sin(z * 1.1 + 1.0) + 0.1 * Math.sin(z * 0.37 - t * 0.05);
    // tubes running toward the vanishing point: round shading across each one
    var N = 11, u = (aw * N) / (Math.PI * 2);
    var f = u - Math.floor(u);
    var cyl = Math.sqrt(Math.max(0, 1 - Math.pow(f * 2 - 1, 2)));
    // vertebra rings along the tunnel, sharp ridge with soft falloff
    var ph = z * 2.2 - t * 0.04;
    var s = Math.sin(ph * 3.1416);
    var ring = Math.pow(0.5 + 0.5 * s, 1.4);
    var gap = Math.pow(0.5 - 0.5 * s, 10) * 1.6;           // dark seam between vertebrae
    // fine cables laid over the tubes
    var cab = 0.5 + 0.5 * Math.sin(aw * 90 + z * 0.8);
    var rim = Math.pow(1 - cyl, 3);
    var v = 0.12 + 0.62 * cyl * (0.3 + 0.7 * ring) + 0.1 * cab * cyl - 0.2 * rim;
    v -= 0.45 * gap;
    // pale spinal column at the centre, segmented
    var sx = Math.abs(nx), seg = 0.5 + 0.5 * Math.sin(ny * 70 - t * 0.02);
    var col = sstep(0.07, 0.0, sx - 0.02 * Math.sin(ny * 9));
    v = v * (1 - col) + col * (0.35 + 0.35 * seg * (1 - sx * 9));
    v *= sstep(0.02, 0.22, r);                      // dark mouth of the tunnel
    v *= 1 - 0.55 * sstep(0.35, 0.95, r);           // vignette
    return clamp(v);
  }
  function draw() {
    if (!img) return;
    var d = img.data, x, y, i = 0, v, g, lv, fr, th;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      v = field(x, y) * (L - 1);
      lv = Math.floor(v); fr = v - lv;
      th = (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      if (fr > th) lv++;
      g = lv / (L - 1) * 0.62;                       // keep it dim: text must read
      d[i++] = Math.round(g * 215); d[i++] = Math.round(g * 235); d[i++] = Math.round(g * 225); d[i++] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  function tick() { t++; draw(); }
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(size, 150); });
  size();
  if (!reduce) setInterval(function () { if (!document.hidden) tick(); }, 140);
})();
