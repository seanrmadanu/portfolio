/* Opening artwork.
   The picture is Sean's own image (assets/img/hero.jpg), a vertical piece that
   is expanded to cover any viewport. It already carries its woven texture, so
   nothing is redrawn over it — instead a band of light travels along the weave
   and the frame drifts very slowly, which animates the surface without
   touching the artwork itself.

   Scrolling collapses the stage from full height down to the masthead, so the
   same picture becomes the navigation bar's background. */
(function () {
  'use strict';

  var SRC   = 'assets/img/hero.jpg';
  var FOCAL = 0.20;                 // sit the tall image high in the frame
  var ANGLE = -0.30 * Math.PI;      // the weave runs along this direction

  var stage  = document.querySelector('.stage');
  var canvas = stage && stage.querySelector('canvas');
  if (!stage || !canvas || !canvas.getContext) return;

  var ctx    = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root   = document.documentElement;
  var mast   = document.querySelector('.masthead');

  var img = new Image();
  var ready = false;
  var W = 0, H = 0, dpr = 1, cssW = 0, cssH = 0;
  var dw = 0, dh = 0, dx = 0, dy = 0;

  function fit() {
    if (!ready) return;
    // cover: fill the frame, crop the overflow, favour the upper third
    var scale = Math.max(W / img.width, H / img.height);
    dw = img.width * scale;
    dh = img.height * scale;
    dx = (W - dw) / 2;
    dy = -(dh - H) * FOCAL;
    if (dy > 0) dy = 0;
    if (dh + dy < H) dy = H - dh;
  }

  function size() {
    dpr  = Math.min(window.devicePixelRatio || 1, 2);
    cssW = stage.clientWidth || window.innerWidth;
    cssH = window.innerHeight;
    W = Math.round(cssW * dpr);
    H = Math.round(cssH * dpr);
    canvas.width = W; canvas.height = H;
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    fit();
  }

  var DX = Math.cos(ANGLE), DY = Math.sin(ANGLE);

  function paint(ts) {
    if (!ready) return;

    ctx.clearRect(0, 0, W, H);

    // a barely-there drift keeps the surface from feeling like a flat JPEG
    var breathe = reduce ? 0 : Math.sin(ts * 0.00007) * (H * 0.008);
    ctx.drawImage(img, dx, dy + breathe, dw, dh);

    if (reduce) return;

    // light travelling along the weave
    var period = 11000, p = (ts % period) / period;
    var span = Math.sqrt(W * W + H * H);
    var t0 = (p * 1.9 - 0.45) * span;
    var g = ctx.createLinearGradient(
      W / 2 + DX * (t0 - span * 0.26), H / 2 + DY * (t0 - span * 0.26),
      W / 2 + DX * (t0 + span * 0.26), H / 2 + DY * (t0 + span * 0.26));
    g.addColorStop(0.00, 'rgba(255,255,255,0)');
    g.addColorStop(0.50, 'rgba(255,250,240,0.10)');
    g.addColorStop(1.00, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  function render(ts) { paint(ts); raf = requestAnimationFrame(render); }

  var raf = null;
  function start() { if (raf === null) raf = requestAnimationFrame(render); }
  function stop()  { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } }

  /* ---------- scroll choreography ---------- */
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function onScroll() {
    var vh = window.innerHeight;
    var navH = mast ? mast.offsetHeight : 68;
    var p = Math.min(1, Math.max(0, window.scrollY / (vh * 0.78)));
    root.style.setProperty('--curtain', p.toFixed(4));
    root.style.setProperty('--wm', Math.min(1, Math.max(0, (p - 0.42) / 0.34)).toFixed(3));
    stage.style.height = (vh + (navH - vh) * ease(p)) + 'px';
    // clear bar over the welcome screen; glass once the page moves
    if (mast) mast.classList.toggle('masthead--glass', window.scrollY > 8);
    if (p >= 1) stop(); else start();
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    // the glass is a single class flip, so do it straight away rather than
    // waiting on a frame — it stays responsive even when rAF is throttled
    if (mast) mast.classList.toggle('masthead--glass', window.scrollY > 8);
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });

  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      size(); onScroll();
      if (raf === null) paint(performance.now());
    }, 160);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { stop(); return; }
    if (window.scrollY < window.innerHeight) start();
    else paint(performance.now());   // collapsed strip: one frame is enough
  });

  img.onload = function () {
    ready = true; size(); onScroll();
    if (raf === null) paint(performance.now()); else start();
  };
  img.onerror = function () { stage.classList.add('stage--fallback'); };
  img.src = SRC;

  if (mast) mast.classList.add('masthead--onart');
  size();
  onScroll();
})();
