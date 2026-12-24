/* Sean Raj Madanu — portfolio behaviour.
   Small on purpose: theme, nav, reveal, image fallbacks, local clock. */
(function () {
  'use strict';

  /* ---- theme ------------------------------------------------- */
  var root = document.documentElement;
  try {
    var saved = localStorage.getItem('srm-theme');
    if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
  } catch (e) { /* private mode, blocked storage — the media query still works */ }

  function currentTheme() {
    var attr = root.getAttribute('data-theme');
    if (attr) return attr;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.theme-toggle');
    if (!btn) return;
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('srm-theme', next); } catch (e) {}
    btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  });

  /* ---- way back to Sunlit Grove ------------------------------ */
  /* Sunlit Grove leaves its own address in this tab when someone opens it, so
     the button only appears for people who arrived from there. */
  try {
    var grove = sessionStorage.getItem('grove-return');
    if (grove && grove.indexOf('/3dgrove/') === 0) {
      var back = document.createElement('a');
      back.className = 'grove-back';
      back.href = grove;
      /* the same pixel lettering as the signpost in the grove */
      back.innerHTML = '<span class="grove-back__plate"><svg viewBox="0 0 8 7" width="16" height="14" aria-hidden="true"><path fill="currentColor" d="M3 0h1v3h4v1h-4v3h-1v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1z"/></svg><svg class="grove-back__long" viewBox="0 0 79 7" width="158" height="14" aria-hidden="true"><path fill="currentColor" d="M0 0h4v1h-4zM0 1h1v1h-1zM4 1h1v1h-1zM0 2h1v1h-1zM4 2h1v1h-1zM0 3h4v1h-4zM0 4h1v1h-1zM4 4h1v1h-1zM0 5h1v1h-1zM4 5h1v1h-1zM0 6h4v1h-4zM7 0h3v1h-3zM6 1h1v1h-1zM10 1h1v1h-1zM6 2h1v1h-1zM10 2h1v1h-1zM6 3h5v1h-5zM6 4h1v1h-1zM10 4h1v1h-1zM6 5h1v1h-1zM10 5h1v1h-1zM6 6h1v1h-1zM10 6h1v1h-1zM13 0h4v1h-4zM12 1h1v1h-1zM12 2h1v1h-1zM12 3h1v1h-1zM12 4h1v1h-1zM12 5h1v1h-1zM13 6h4v1h-4zM18 0h1v1h-1zM22 0h1v1h-1zM18 1h1v1h-1zM21 1h1v1h-1zM18 2h1v1h-1zM20 2h1v1h-1zM18 3h2v1h-2zM18 4h1v1h-1zM20 4h1v1h-1zM18 5h1v1h-1zM21 5h1v1h-1zM18 6h1v1h-1zM22 6h1v1h-1zM28 0h5v1h-5zM30 1h1v1h-1zM30 2h1v1h-1zM30 3h1v1h-1zM30 4h1v1h-1zM30 5h1v1h-1zM30 6h1v1h-1zM35 0h3v1h-3zM34 1h1v1h-1zM38 1h1v1h-1zM34 2h1v1h-1zM38 2h1v1h-1zM34 3h1v1h-1zM38 3h1v1h-1zM34 4h1v1h-1zM38 4h1v1h-1zM34 5h1v1h-1zM38 5h1v1h-1zM35 6h3v1h-3zM45 0h4v1h-4zM44 1h1v1h-1zM44 2h1v1h-1zM45 3h3v1h-3zM48 4h1v1h-1zM48 5h1v1h-1zM44 6h4v1h-4zM50 0h1v1h-1zM54 0h1v1h-1zM50 1h1v1h-1zM54 1h1v1h-1zM50 2h1v1h-1zM54 2h1v1h-1zM50 3h1v1h-1zM54 3h1v1h-1zM50 4h1v1h-1zM54 4h1v1h-1zM50 5h1v1h-1zM54 5h1v1h-1zM51 6h3v1h-3zM56 0h1v1h-1zM60 0h1v1h-1zM56 1h2v1h-2zM60 1h1v1h-1zM56 2h2v1h-2zM60 2h1v1h-1zM56 3h1v1h-1zM58 3h1v1h-1zM60 3h1v1h-1zM56 4h1v1h-1zM59 4h2v1h-2zM56 5h1v1h-1zM59 5h2v1h-2zM56 6h1v1h-1zM60 6h1v1h-1zM62 0h1v1h-1zM62 1h1v1h-1zM62 2h1v1h-1zM62 3h1v1h-1zM62 4h1v1h-1zM62 5h1v1h-1zM62 6h5v1h-5zM68 0h5v1h-5zM70 1h1v1h-1zM70 2h1v1h-1zM70 3h1v1h-1zM70 4h1v1h-1zM70 5h1v1h-1zM68 6h5v1h-5zM74 0h5v1h-5zM76 1h1v1h-1zM76 2h1v1h-1zM76 3h1v1h-1zM76 4h1v1h-1zM76 5h1v1h-1zM76 6h1v1h-1z"/></svg><svg class="grove-back__word" viewBox="0 0 29 7" width="58" height="14" aria-hidden="true"><path fill="currentColor" d="M1 0h4v1h-4zM0 1h1v1h-1zM0 2h1v1h-1zM0 3h1v1h-1zM3 3h2v1h-2zM0 4h1v1h-1zM4 4h1v1h-1zM0 5h1v1h-1zM4 5h1v1h-1zM1 6h4v1h-4zM6 0h4v1h-4zM6 1h1v1h-1zM10 1h1v1h-1zM6 2h1v1h-1zM10 2h1v1h-1zM6 3h4v1h-4zM6 4h1v1h-1zM8 4h1v1h-1zM6 5h1v1h-1zM9 5h1v1h-1zM6 6h1v1h-1zM10 6h1v1h-1zM13 0h3v1h-3zM12 1h1v1h-1zM16 1h1v1h-1zM12 2h1v1h-1zM16 2h1v1h-1zM12 3h1v1h-1zM16 3h1v1h-1zM12 4h1v1h-1zM16 4h1v1h-1zM12 5h1v1h-1zM16 5h1v1h-1zM13 6h3v1h-3zM18 0h1v1h-1zM22 0h1v1h-1zM18 1h1v1h-1zM22 1h1v1h-1zM18 2h1v1h-1zM22 2h1v1h-1zM18 3h1v1h-1zM22 3h1v1h-1zM18 4h1v1h-1zM22 4h1v1h-1zM19 5h1v1h-1zM21 5h1v1h-1zM20 6h1v1h-1zM24 0h5v1h-5zM24 1h1v1h-1zM24 2h1v1h-1zM24 3h4v1h-4zM24 4h1v1h-1zM24 5h1v1h-1zM24 6h5v1h-5z"/></svg></span>';
      back.setAttribute('aria-label', 'Back to Sunlit Grove');
      document.body.appendChild(back);
    }
  } catch (e) { /* blocked storage — no button */ }

  /* ---- mobile nav -------------------------------------------- */
  var navBtn = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.nav');
  if (navBtn && nav) {
    navBtn.addEventListener('click', function () {
      var open = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', String(!open));
      navBtn.setAttribute('aria-expanded', String(!open));
    });
    nav.addEventListener('click', function (ev) {
      if (ev.target.tagName === 'A' && window.innerWidth <= 760) {
        nav.setAttribute('data-open', 'false');
        navBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---- reveal on scroll -------------------------------------- */
  var targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    Array.prototype.forEach.call(targets, function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) show(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    Array.prototype.forEach.call(targets, function (el) { io.observe(el); });

    function show(el) {
      if (el.classList.contains('is-in')) return;
      var delay = parseInt(el.getAttribute('data-delay') || '0', 10);
      setTimeout(function () { el.classList.add('is-in'); }, delay);
      io.unobserve(el);
    }

    /* Safety net. An observer on a hidden or restored-from-bfcache page can
       miss its first callback, which would leave content stuck at opacity 0.
       Anything already within the viewport gets shown outright.            */
    function sweep() {
      Array.prototype.forEach.call(document.querySelectorAll('.reveal:not(.is-in)'), function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 1.05) show(el);
      });
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) sweep(); });
    window.addEventListener('pageshow', sweep);
    window.addEventListener('load', sweep);
    setTimeout(sweep, 900);
  }

  /* ---- image slots -------------------------------------------
     Photos live in assets/img/. Each slot is declared without an
     extension; we probe the common formats in turn and fall back to
     a labelled placeholder only once every one of them has failed.
     That way you can drop in .png, .webp, .avif or .heic without
     touching the markup.                                          */
  var EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif',
              'JPG', 'JPEG', 'PNG', 'WEBP',
              'heic', 'HEIC', 'heif', 'tif', 'tiff', 'gif'];

  Array.prototype.forEach.call(document.querySelectorAll('img[data-slot]'), function (img) {
    var base = img.getAttribute('data-slot');
    var i = 0;

    function placeholder() {
      var ph = document.createElement('div');
      ph.className = 'ph';
      ph.setAttribute('role', 'img');
      ph.setAttribute('aria-label', img.alt || 'Photograph slot');
      ph.innerHTML = 'Photo slot<span>' + base + '.*</span>';
      if (img.parentNode) img.parentNode.replaceChild(ph, img);
    }

    function nextFormat() {
      i += 1;
      if (i < EXTS.length) { img.src = base + '.' + EXTS[i]; return; }
      placeholder();
    }

    /* Gallery frames follow the photograph, not the other way round: a
       portrait shot in a landscape slot would be cropped to nothing. */
    function fitFrame() {
      var fig = img.closest && img.closest('.shot');
      if (!fig || !img.naturalWidth) return;
      var portrait = img.naturalHeight > img.naturalWidth * 1.05;
      fig.classList.toggle('shot--tall', portrait);
      if (portrait) fig.classList.remove('shot--wide');
    }

    img.addEventListener('error', nextFormat);
    img.addEventListener('load', fitFrame);
    if (img.complete) { img.naturalWidth === 0 ? nextFormat() : fitFrame(); }
  });

  /* ---- local time in Los Angeles ------------------------------ */
  var clock = document.querySelector('[data-clock]');
  if (clock) {
    var tick = function () {
      try {
        clock.textContent = new Intl.DateTimeFormat('en-US', {
          hour: 'numeric', minute: '2-digit',
          timeZone: 'America/Los_Angeles'
        }).format(new Date()) + ' in Los Angeles';
      } catch (e) { clock.textContent = 'Los Angeles, California'; }
    };
    tick();
    setInterval(tick, 30000);
  }

  /* ---- section motion -----------------------------------------
     Sections contract slightly and dim as they leave the viewport,
     the same gesture the opening curtain makes.                    */
  (function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var items = document.querySelectorAll('main > section, main > article');
    if (!items.length || !('IntersectionObserver' in window)) return;

    var live = [];
    Array.prototype.forEach.call(items, function (el) {
      if (!el.classList.contains('curtain') && !el.classList.contains('section--pin')) {
        el.classList.add('sect-motion');
      }
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = live.indexOf(e.target);
        if (e.isIntersecting && i === -1) live.push(e.target);
        else if (!e.isIntersecting && i !== -1) {
          live.splice(i, 1);
          e.target.style.transform = '';
          e.target.style.opacity = '';
        }
      });
      if (live.length) tick();
    }, { rootMargin: '12% 0px 12% 0px' });
    Array.prototype.forEach.call(items, function (el) {
      if (!el.classList.contains('curtain') && !el.classList.contains('section--pin')) io.observe(el);
    });

    function tick() {
      var vh = window.innerHeight;
      for (var k = 0; k < live.length; k++) {
        var el = live[k], r = el.getBoundingClientRect();
        var arriving = (vh - r.top) / (vh * 0.40);
        var leaving  = r.bottom / (vh * 0.42);
        var p = Math.min(arriving, leaving, 1);
        if (p < 0) p = 0;
        var e = p * p * (3 - 2 * p);
        el.style.transform = 'scale(' + (0.978 + 0.022 * e).toFixed(4) + ')';
        el.style.opacity = (0.52 + 0.48 * e).toFixed(3);
      }
    }

    var pending = false;
    function onScroll() {
      if (pending || !live.length) return;
      pending = true;
      requestAnimationFrame(function () { tick(); pending = false; });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    tick();
  })();

  /* ---- reading progress ---------------------------------------- */
  (function () {
    var bar = document.createElement('div');
    bar.className = 'progress';
    document.body.appendChild(bar);
    var pending = false;
    function draw() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? window.scrollY / h : 0;
      bar.style.width = (Math.min(1, Math.max(0, p)) * 100).toFixed(2) + '%';
      bar.style.opacity = p > 0.004 ? '1' : '0';
    }
    window.addEventListener('scroll', function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { draw(); pending = false; });
    }, { passive: true });
    window.addEventListener('resize', draw);
    draw();
  })();

  /* ---- staggered arrival for grouped items ---------------------
     Rows of a table, cards in a grid and steps of a diagram arrive
     in sequence rather than all at once.                          */
  (function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    var groups = document.querySelectorAll(
      'table.data tbody, .worklist, .grid, .facts, .spec, .flow, .deflist, .contact-list');
    if (!groups.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var kids = e.target.children, n = 0;
        for (var i = 0; i < kids.length && i < 14; i++) {
          (function (el, d) {
            setTimeout(function () { el.classList.add('is-in'); }, d);
          })(kids[i], n * 45);
          n++;
        }
        for (var j = 14; j < kids.length; j++) kids[j].classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

    Array.prototype.forEach.call(groups, function (g) {
      Array.prototype.forEach.call(g.children, function (k) { k.classList.add('stagger'); });
      io.observe(g);
    });
  })();

  /* ---- the orb: drag it, let go, it drifts on -------------------
     Position is driven here rather than by a CSS keyframe, because a
     keyframe would snap back to its own timeline the moment you let
     go. A spring pulls it toward a wandering target; dragging just
     overrides that, and releasing hands the spring your throw.     */
  (function () {
    var orb = document.querySelector('.orb');
    if (!orb) return;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var PAD = 18;
    var x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0;
    var dragging = false, moved = 0, grabX = 0, grabY = 0;
    var lastX = 0, lastY = 0, lastT = 0;

    function limits() {
      return { maxX: Math.max(PAD, window.innerWidth  - orb.offsetWidth  - PAD),
               maxY: Math.max(PAD, window.innerHeight - orb.offsetHeight - PAD) };
    }
    function clamp() {
      var l = limits();
      if (x < PAD)    { x = PAD;    vx =  Math.abs(vx) * 0.4; }
      if (y < PAD)    { y = PAD;    vy =  Math.abs(vy) * 0.4; }
      if (x > l.maxX) { x = l.maxX; vx = -Math.abs(vx) * 0.4; }
      if (y > l.maxY) { y = l.maxY; vy = -Math.abs(vy) * 0.4; }
    }
    function apply() { orb.style.translate = Math.round(x) + 'px ' + Math.round(y) + 'px'; }

    // The drift stays in a band down the right-hand edge, so it never
    // wanders across the reading column. Dragging can put it anywhere;
    // letting go, it makes its way back to the right.
    function pickTarget() {
      var l = limits();
      var band = Math.min(150, l.maxX * 0.28);
      tx = l.maxX - Math.random() * band;
      ty = PAD + Math.random() * l.maxY;
    }

    function remember() {
      try {
        localStorage.setItem('srm-orb', JSON.stringify({
          x: x / Math.max(1, window.innerWidth),
          y: y / Math.max(1, window.innerHeight)
        }));
      } catch (e) {}
    }

    // start where it was last left, even across pages
    var l0 = limits();
    x = l0.maxX; y = l0.maxY;
    try {
      var saved = JSON.parse(localStorage.getItem('srm-orb') || 'null');
      if (saved && isFinite(saved.x) && isFinite(saved.y)) {
        x = saved.x * window.innerWidth;
        y = saved.y * window.innerHeight;
      }
    } catch (e) {}
    clamp(); apply(); pickTarget();

    /* Nova is this same orb, and one Groo Money screenshot has it in frame.
       When that picture scrolls into view the orb flies over, says so, and
       then goes back to drifting. Once per visit to the page.
       data-nova on the link is where Nova sits in the picture, "x% y%".   */
    var greeting = false;
    var nova = (function () {
      var link = document.querySelector('[data-nova]');
      var label = orb.querySelector('.orb__label');
      var img = link && link.querySelector('img');
      if (!img || !label) return null;

      var at = link.getAttribute('data-nova').split(' ').map(parseFloat);
      var usual = label.textContent;
      var viewer = document.querySelector('.shot-viewer');
      var seenAt = 0, arrivedAt = 0, done = false;

      var ring = document.createElement('span');
      ring.className = 'nova-ring';
      ring.setAttribute('aria-hidden', 'true');
      ring.style.left = at[0] + '%';
      ring.style.top = at[1] + '%';
      link.appendChild(ring);

      function finish() {
        greeting = false;
        done = arrivedAt > 0;          // cut off on the way over: try again later
        seenAt = arrivedAt = 0;
        orb.classList.remove('is-greeting');
        link.classList.remove('is-nova');
        vx = vy = 0; pickTarget();
        // swap the words back only once the bubble has faded
        setTimeout(function () { if (!greeting) label.textContent = usual; }, 260);
      }

      return function (now) {
        if (done) return;
        var r = img.getBoundingClientRect();
        var spotY = r.top + r.height * at[1] / 100;
        var inView = img.complete && !dragging && !(viewer && viewer.open) &&
                     spotY > window.innerHeight * 0.12 && spotY < window.innerHeight * 0.85;

        if (!inView) { if (greeting) finish(); seenAt = 0; return; }
        if (!seenAt) seenAt = now;
        if (!greeting) {
          if (now - seenAt < 300) return;    // just scrolling past
          greeting = true;
          orb.classList.remove('is-announcing');
        }

        // level with Nova, just off the right-hand edge of the phone
        tx = Math.min(limits().maxX, r.right + 14);
        ty = spotY - orb.offsetHeight / 2;
        if (!arrivedAt && (reduce || Math.abs(tx - x) + Math.abs(ty - y) < 24)) {
          arrivedAt = now;
          label.textContent = 'Hey, that\u2019s me, Nova!';
          orb.classList.add('is-greeting');
          link.classList.add('is-nova');
        }
        if (arrivedAt && now - arrivedAt > 5500) finish();
      };
    })();
    if (nova && reduce) setInterval(function () { nova(performance.now()); }, 200);

    function frame() {
      if (nova) nova(performance.now());
      if (greeting) {
        x += (tx - x) * 0.09;
        y += (ty - y) * 0.09;
        clamp(); apply();
      } else if (!dragging) {
        var dx = tx - x, dy = ty - y;
        if (Math.abs(dx) + Math.abs(dy) < 26) pickTarget();
        vx += dx * 0.00028;            // a very soft pull
        vy += dy * 0.00028;
        vx *= 0.99; vy *= 0.99;        // drag, so a throw settles
        var sp = Math.sqrt(vx * vx + vy * vy);
        if (sp > 1.6) { vx = vx / sp * 1.6; vy = vy / sp * 1.6; }
        x += vx; y += vy;
        clamp(); apply();
      }
      requestAnimationFrame(frame);
    }
    if (!reduce) requestAnimationFrame(frame);

    orb.addEventListener('pointerdown', function (e) {
      dragging = true; moved = 0;
      grabX = e.clientX - x; grabY = e.clientY - y;
      lastX = e.clientX; lastY = e.clientY; lastT = performance.now();
      vx = vy = 0;
      orb.classList.add('is-dragging');
      try { orb.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });

    orb.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var nx = e.clientX - grabX, ny = e.clientY - grabY;
      moved += Math.abs(nx - x) + Math.abs(ny - y);
      x = nx; y = ny;
      clamp(); apply();
      var now = performance.now(), dt = Math.max(8, now - lastT);
      vx = (e.clientX - lastX) / dt * 15;   // carry the throw into the spring
      vy = (e.clientY - lastY) / dt * 15;
      lastX = e.clientX; lastY = e.clientY; lastT = now;
    });

    function release() {
      if (!dragging) return;
      dragging = false;
      orb.classList.remove('is-dragging');
      var sp = Math.sqrt(vx * vx + vy * vy);
      if (sp > 14) { vx = vx / sp * 14; vy = vy / sp * 14; }
      pickTarget();
      remember();
    }
    orb.addEventListener('pointerup', release);
    orb.addEventListener('pointercancel', release);
    orb.addEventListener('lostpointercapture', release);

    // a drag must not also count as a click through to the contact page
    orb.addEventListener('click', function (e) {
      if (moved > 8) { e.preventDefault(); e.stopPropagation(); }
    });

    window.addEventListener('resize', function () { clamp(); apply(); pickTarget(); });
    window.addEventListener('pagehide', remember);

    /* It says what it is without being asked — but only a few times, and
       with a widening gap. Two quick hellos, then it backs off and stops;
       nobody needs telling four times that this is the contact button. */
    (function announce() {
      if (/contact\.html$/.test(location.pathname)) return;   // already there
      if (reduce) return;
      var gaps = [3400, 12000, 34000, 80000];
      var shown = 0, hovering = false, timer = null;

      orb.addEventListener('pointerenter', function () { hovering = true; });
      orb.addEventListener('pointerleave', function () { hovering = false; });
      orb.addEventListener('click', function () { shown = gaps.length; });

      function schedule() {
        if (shown >= gaps.length) return;
        timer = setTimeout(function () {
          if (dragging || hovering || greeting || document.hidden) { schedule(); return; }
          orb.classList.add('is-announcing');
          setTimeout(function () {
            orb.classList.remove('is-announcing');
            shown++;
            schedule();
          }, shown < 2 ? 2400 : 1900);
        }, gaps[shown]);
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden && timer) { clearTimeout(timer); timer = null; schedule(); }
      });
      schedule();
    })();
  })();

  /* ---- the way back ---------------------------------------------
     Going to Contact should not cost you your place. Any link to the
     contact page records where you were first, and the contact page
     offers to take you back there.                                  */
  (function () {
    var PAGE_NAMES = {
      'index': 'About', 'work': 'Work', 'lab': 'Lab',
      'workshop': 'Workshop', 'trails': 'Trails & Travel',
      'project-perception': 'Robot Perception Verification System',
      'project-productivity': 'Context-Aware AI Productivity Assistant',
      'project-air-mouse': 'Webcam Air Mouse',
      'project-student-bazaar': 'Student Bazaar',
      'project-racing-trainer': 'Racing Trainer'
    };
    function store(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
    function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

    var here = document.body.getAttribute('data-page') || '';
    var onContact = here === 'contact';

    if (!onContact) {
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a) return;
        var href = a.getAttribute('href') || '';
        if (!/(^|\/)contact\.html(\?|#|$)/.test(href)) return;
        store('srm-return', JSON.stringify({
          href: location.pathname + location.search,
          y: Math.round(window.scrollY),
          label: PAGE_NAMES[here] || document.title.split('\u2014')[0].trim(),
          page: here
        }));
      }, true);
      return;
    }

    var slot = document.querySelector('[data-continue]');
    if (!slot) return;
    var ret;
    try { ret = JSON.parse(read('srm-return') || 'null'); } catch (e) { ret = null; }
    if (!ret || !ret.href) return;

    // hand the destination its scroll position, then flag the arrival
    try {
      store('srm-scroll:' + new URL(ret.href, location.href).pathname, String(ret.y || 0));
    } catch (e) {}

    var url = ret.href + (ret.href.indexOf('?') > -1 ? '&' : '?') + 'resume=1';
    var a = document.createElement('a');
    a.className = 'continue-btn';
    a.href = url;
    a.innerHTML = '<span>Continue reading &mdash; <span class="where">' +
                  ret.label.replace(/</g, '&lt;') +
                  '</span></span><span class="arrow" aria-hidden="true">&rarr;</span>';
    slot.appendChild(a);
    slot.removeAttribute('hidden');
  })();

  /* ---- where a visitor lands ----------------------------------
     Arriving fresh should always start at the welcome screen, but a
     reload should leave you exactly where you were. The browser's own
     restoration cannot tell those apart, so it is turned off and the
     two cases handled separately.                                   */
  (function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* The scroll cue used to be a plain jump to #work, which rewrote the
       address bar. Reopening that URL later dropped you at Work instead of
       the welcome. Scroll to it, but leave the address alone. */
    var cue = document.querySelector('.curtain__scroll');
    if (cue) {
      cue.addEventListener('click', function (e) {
        var target = document.querySelector(cue.getAttribute('href') || '');
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        try { history.replaceState(null, '', location.pathname + location.search); } catch (err) {}
      });
    }

    var key;
    try {
      if (!window.sessionStorage) return;
      key = 'srm-scroll:' + location.pathname;
    } catch (e) { return; }

    try { history.scrollRestoration = 'manual'; } catch (e) {}

    function navType() {
      try {
        var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
        if (n && n.type) return n.type;
        if (performance.navigation) {
          return performance.navigation.type === 1 ? 'reload'
               : performance.navigation.type === 2 ? 'back_forward' : 'navigate';
        }
      } catch (e) {}
      return 'navigate';
    }

    function save() {
      try { sessionStorage.setItem(key, String(Math.round(window.scrollY))); } catch (e) {}
    }

    function place() {
      // coming back from Contact: restore the exact spot, then tidy the URL
      if (/[?&]resume=1\b/.test(location.search)) {
        var back = parseInt(sessionStorage.getItem(key) || '', 10);
        if (isFinite(back) && back > 0) {
          window.scrollTo({ top: back, left: 0, behavior: 'instant' });
        }
        var clean = location.search.replace(/([?&])resume=1&?/, '$1').replace(/[?&]$/, '');
        try { history.replaceState(null, '', location.pathname + clean + location.hash); } catch (e) {}
        window.dispatchEvent(new Event('scroll'));
        return;
      }
      if (location.hash) return;                 // an explicit anchor wins
      var t = navType();
      if (t === 'reload' || t === 'back_forward') {
        var y = parseInt(sessionStorage.getItem(key) || '', 10);
        if (isFinite(y) && y > 0) {
          window.scrollTo({ top: y, left: 0, behavior: 'instant' });
        }
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        save();
      }
      // let the header, progress bar and section motion catch up
      window.dispatchEvent(new Event('scroll'));
    }

    if (document.readyState === 'complete') place();
    else window.addEventListener('load', place);

    var pending = false;
    window.addEventListener('scroll', function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { save(); pending = false; });
    }, { passive: true });
    window.addEventListener('pagehide', save);
  })();

  /* ---- résumé: view or download ---------------------------------
     Every résumé link becomes a control that opens out into View
     and Download. Built here rather than in the markup so all
     eleven pages stay in step, and so the plain link still works
     if this script never runs.                                    */
  (function () {
    var links = document.querySelectorAll('a[href$="Sean-Raj-Madanu-Resume.pdf"]');
    if (!links.length) return;
    var PDF = 'assets/Sean-Raj-Madanu-Resume.pdf';
    var viewer = null, lastFocus = null;

    function nativeViewer() {
      return window.matchMedia('(hover: none)').matches ||
             window.matchMedia('(max-width: 760px)').matches;
    }

    function build() {
      viewer = document.createElement('div');
      viewer.className = 'viewer';
      viewer.setAttribute('role', 'dialog');
      viewer.setAttribute('aria-modal', 'true');
      viewer.setAttribute('aria-label', 'Résumé');
      viewer.hidden = true;
      viewer.innerHTML =
        '<div class="viewer__bar">' +
          '<span class="viewer__title">Sean Raj Madanu &mdash; R\u00e9sum\u00e9</span>' +
          '<a class="btn" href="' + PDF + '" download>Download</a>' +
          '<button class="viewer__close" type="button" aria-label="Close">&#10005;</button>' +
        '</div>' +
        '<iframe class="viewer__frame" title="R\u00e9sum\u00e9" src=""></iframe>';
      document.body.appendChild(viewer);
      viewer.querySelector('.viewer__close').addEventListener('click', close);
      viewer.addEventListener('mousedown', function (e) {
        if (e.target === viewer) close();          // click the backdrop
      });
      return viewer;
    }

    function open() {
      if (!viewer) build();
      lastFocus = document.activeElement;
      var frame = viewer.querySelector('.viewer__frame');
      if (!frame.getAttribute('src')) frame.setAttribute('src', PDF + '#view=Fit&pagemode=none');
      viewer.hidden = false;
      document.body.classList.add('viewer-open');
      viewer.querySelector('.viewer__close').focus();
      document.addEventListener('keydown', onKey);
    }

    function close() {
      if (!viewer || viewer.hidden) return;
      viewer.hidden = true;
      document.body.classList.remove('viewer-open');
      document.removeEventListener('keydown', onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function onKey(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      // keep the keyboard inside the dialog while it is open
      var f = viewer.querySelectorAll('a[href], button');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    Array.prototype.forEach.call(links, function (a) {
      if (!a.classList.contains('btn')) {
        // a plain link, in the footer: straight to the viewer
        a.addEventListener('click', function (e) {
          if (nativeViewer()) { a.target = '_blank'; a.rel = 'noopener'; return; }
          e.preventDefault();
          open();
        });
        return;
      }
      var variant = a.className;                       // keep btn / btn--ghost
      var wrap = document.createElement('span');
      wrap.className = 'resume';
      var main = document.createElement('button');
      main.type = 'button';
      main.className = variant;
      // it no longer downloads on its own — Download is one of the two
      // choices it opens — so calling it "Download résumé" would mislead
      main.textContent = 'R\u00e9sum\u00e9';
      var opts = document.createElement('span');
      opts.className = 'resume__options';
      var view = document.createElement('a');
      view.className = 'btn btn--ghost';
      view.textContent = 'View';
      view.href = PDF;                      // a real link, so no popup blocking
      view.target = '_blank';
      view.rel = 'noopener';
      var dl = document.createElement('a');
      dl.className = 'btn btn--ghost';
      dl.href = PDF;
      dl.setAttribute('download', '');
      dl.textContent = 'Download';
      opts.appendChild(view); opts.appendChild(dl);
      wrap.appendChild(main); wrap.appendChild(opts);
      a.parentNode.replaceChild(wrap, a);

      view.addEventListener('click', function (e) {
        if (nativeViewer()) return;         // let the browser take it
        e.preventDefault();
        open();
      });
      // no hover on touch, so the main button reveals the pair instead
      main.addEventListener('click', function () {
        var isOpen = wrap.classList.toggle('is-open');
        main.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) {
          view.focus();
        } else {
          // focus was moved into the menu when it opened, so :focus-within
          // would hold it open even after the class comes off
          if (wrap.contains(document.activeElement)) main.focus();
        }
      });
      // and clicking anywhere else, or Escape, puts it away
      document.addEventListener('click', function (e) {
        if (wrap.contains(e.target)) return;
        if (!wrap.classList.contains('is-open')) return;
        wrap.classList.remove('is-open');
        main.setAttribute('aria-expanded', 'false');
      });
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !wrap.classList.contains('is-open')) return;
        wrap.classList.remove('is-open');
        main.setAttribute('aria-expanded', 'false');
        main.focus();
      });
      main.setAttribute('aria-expanded', 'false');
      main.setAttribute('aria-haspopup', 'true');
    });
  })();

  /* ---- share ----------------------------------------------------
     The QR encodes location.origin, so it points at wherever the site
     is actually being served from — localhost, a phone on the same
     network, or the real domain later. Nothing to regenerate.      */
  (function () {
    var trigger = document.querySelector('[data-share]');
    if (!trigger || typeof QR === 'undefined') return;
    var panel = null, lastFocus = null;

    function url() {
      // The site may live in a subdirectory — on GitHub Pages it sits at
      // /portfolio/ — so take the folder this page is in rather than the
      // bare origin, which would point at the wrong place entirely.
      return location.origin + location.pathname.replace(/[^/]*$/, '');
    }

    function drawQR(canvas, text) {
      var m = QR.encode(text), n = m.length, quiet = 4, px = 8;
      canvas.width = canvas.height = (n + quiet * 2) * px;
      var g = canvas.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = '#111111';
      for (var r = 0; r < n; r++)
        for (var c = 0; c < n; c++)
          if (m[r][c]) g.fillRect((c + quiet) * px, (r + quiet) * px, px, px);
    }

    function build() {
      panel = document.createElement('div');
      panel.className = 'share';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      panel.setAttribute('aria-label', 'Share this site');
      panel.hidden = true;
      panel.innerHTML =
        '<div class="share__card">' +
          '<button class="share__close" type="button" aria-label="Close">&#10005;</button>' +
          '<p class="share__title">Scan or copy</p>' +
          '<canvas class="share__qr"></canvas>' +
          '<p class="share__url"></p>' +
          '<div class="share__row">' +
            '<button class="btn" type="button" data-copy>Copy link</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(panel);

      panel.querySelector('.share__close').addEventListener('click', close);
      panel.addEventListener('mousedown', function (e) { if (e.target === panel) close(); });

      var copy = panel.querySelector('[data-copy]');
      copy.addEventListener('click', function () {
        var link = url();
        function done() { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy link'; }, 1600); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).then(done, fallback);
        } else fallback();
        function fallback() {
          var t = document.createElement('textarea');
          t.value = link; t.setAttribute('readonly', '');
          t.style.position = 'fixed'; t.style.opacity = '0';
          document.body.appendChild(t); t.select();
          try { document.execCommand('copy'); done(); } catch (e) {}
          document.body.removeChild(t);
        }
      });

      // where the OS offers a share sheet, use it
      if (navigator.share) {
        var native = document.createElement('button');
        native.type = 'button';
        native.className = 'btn btn--ghost';
        native.textContent = 'Share\u2026';
        native.addEventListener('click', function () {
          navigator.share({ title: 'Sean Raj Madanu', url: url() }).catch(function () {});
        });
        panel.querySelector('.share__row').appendChild(native);
      }
      return panel;
    }

    function open() {
      if (!panel) build();
      lastFocus = document.activeElement;
      try { drawQR(panel.querySelector('.share__qr'), url()); }
      catch (e) { panel.querySelector('.share__qr').hidden = true; }
      panel.querySelector('.share__url').textContent = url();
      panel.hidden = false;
      document.body.classList.add('viewer-open');
      panel.querySelector('.share__close').focus();
      document.addEventListener('keydown', onKey);
    }
    function close() {
      if (!panel || panel.hidden) return;
      panel.hidden = true;
      document.body.classList.remove('viewer-open');
      document.removeEventListener('keydown', onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var f = panel.querySelectorAll('button');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    trigger.addEventListener('click', open);
  })();

  /* ---- current year ------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
