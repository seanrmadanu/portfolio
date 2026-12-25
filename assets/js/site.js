(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  root.className = root.className.replace('no-js', 'js');

  /* the first-visit intro and its Replay button: assets/js/intro.js */

  /* ---- theme ---- */
  var btn = d.querySelector('.theme');
  if (btn) {
    btn.addEventListener('click', function () {
      var cur = root.getAttribute('data-theme');
      if (!cur) cur = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      var next = cur === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('srm-theme', next); } catch (e) {}
    });
  }

  /* ---- mobile nav ---- */
  var tog = d.querySelector('.nav-toggle'), nav = d.querySelector('.nav');
  if (tog && nav) {
    tog.addEventListener('click', function () {
      var open = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', String(!open));
      tog.setAttribute('aria-expanded', String(!open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && innerWidth <= 860) {
        nav.setAttribute('data-open', 'false');
        tog.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---- breadcrumb: the section and subsection on screen ----
     Names are read here, before the scramble below touches the headings. */
  (function () {
    var list = d.querySelector('.crumbs ol'), head = d.querySelector('.masthead');
    if (!list || !head) return;
    function entry(box, title) {
      if (!title) return null;
      var name = title.textContent.replace('\u2197', '').trim();
      if (!box.id) {
        // a project can be a tool card too, so number a repeated name
        var id = 's-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), n = 1, free = id;
        while (d.getElementById(free)) free = id + '-' + (++n);
        box.id = free;
      }
      return { box: box, name: name };
    }
    var page = list.children.length > 1 ? list.lastElementChild.textContent.trim() : '';
    var sections = [].map.call(d.querySelectorAll('main section'), function (box) {
      var s = entry(box, box.querySelector('.shead__t'));
      if (!s || s.name === page) return null;
      s.subs = [].map.call(box.querySelectorAll('.project-frame, .tools-grid > *, #current > div:not(.shead), #drivetrain .grid'), function (sub) {
        return entry(sub, sub.querySelector('h3'));
      }).filter(Boolean);
      return s;
    }).filter(Boolean);
    if (!sections.length) return;

    // the item a line across the page (y) runs through; side by side means no single one
    function at(items, y) {
      var hit = items.filter(function (i) {
        var r = i.box.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      });
      return hit.length === 1 ? hit[0] : null;
    }
    var shown = [null, null], live = [], queued = false;
    function update() {
      queued = false;
      var top = head.offsetHeight, room = innerHeight - top;
      var section = at(sections, top + room * .35);
      var next = [section, section && at(section.subs, top + room * .2)];
      next.forEach(function (item, i) {
        if (item === shown[i]) return;
        if (live[i]) live[i].remove();
        live[i] = null;
        shown[i] = item;
        if (!item) return;
        var li = d.createElement('li'), a = d.createElement('a');
        li.className = 'crumb crumb--live';
        a.href = '#' + item.box.id;
        a.textContent = item.name;
        li.appendChild(a);
        list.insertBefore(li, i ? null : live[1] || null);
        live[i] = li;
      });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    addEventListener('load', queue);
    update();
  })();

  /* ---- SD cards: a stack to swipe on a phone ----
     Swipe left for the next card, right for the one before. A tap on the
     front card opens it; the dots and keyboard focus work too. */
  (function () {
    var row = d.querySelector('.desk__row');
    if (!row) return;
    var cards = [].slice.call(row.querySelectorAll('.folder')), n = cards.length;
    var phone = matchMedia('(max-width: 700px)');
    var front = 0, from = null, dx = 0, moved = false;
    var dots = d.createElement('div');
    dots.className = 'deck__dots';
    cards.forEach(function (card, i) {
      card.draggable = false;
      var b = d.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show ' + card.querySelector('.folder__name').textContent);
      b.addEventListener('click', function () { show(i); });
      dots.appendChild(b);
      card.addEventListener('focus', function () { if (phone.matches && from === null) show(i); });
      card.addEventListener('click', function (e) {
        if (!phone.matches) return;
        if (moved || i !== front) e.preventDefault();
        if (!moved) show(i);
      });
    });

    // back: the previous card waits right behind the front one, not the next
    function stack(back) {
      cards.forEach(function (card, i) {
        var pos = (i - front + n) % n;
        if (back && pos) pos = n - pos;
        card.style.setProperty('--pos', pos);
        card.toggleAttribute('data-front', !pos);
        if (pos) dots.children[i].removeAttribute('aria-current');
        else dots.children[i].setAttribute('aria-current', 'true');
      });
    }
    function show(i) { front = (i + n) % n; stack(); }
    function setup() {
      row.classList.toggle('is-deck', phone.matches);
      if (phone.matches) { row.after(dots); stack(); } else dots.remove();
    }

    row.addEventListener('pointerdown', function (e) {
      moved = false;
      if (!phone.matches || !e.isPrimary || e.button) return;
      from = e.clientX; dx = 0;
    });
    row.addEventListener('pointermove', function (e) {
      if (from === null || !e.isPrimary) return;
      dx = e.clientX - from;
      if (!moved && Math.abs(dx) > 8) {
        moved = true;
        row.classList.add('is-dragging');
        try { row.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (!moved) return;
      stack(dx > 0);
      cards[front].style.setProperty('--drag', dx + 'px');
    });
    function release(e) {
      if (from === null || !e.isPrimary) return;
      from = null;
      row.classList.remove('is-dragging');
      cards[front].style.removeProperty('--drag');
      if (e.type === 'pointerup' && Math.abs(dx) > 45) show(front + (dx < 0 ? 1 : -1));
      else stack();
    }
    row.addEventListener('pointerup', release);
    row.addEventListener('pointercancel', release);
    phone.addEventListener('change', setup);
    setup();
  })();

  /* ---- reveal ---- */
  var items = d.querySelectorAll('.reveal');
  var showAll = function () {
    items.forEach(function (el) { el.style.transitionDelay = '0ms'; el.classList.add('is-in'); });
  };
  if ('IntersectionObserver' in window && items.length) {
    var seen = false;
    var io = new IntersectionObserver(function (entries) {
      seen = true;
      entries.forEach(function (en) {
        // reveal when in view, or when already scrolled past (deep links, restored scroll)
        if (en.isIntersecting || en.boundingClientRect.top < 0) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    items.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 5, 4) * 45 + 'ms';
      io.observe(el);
    });
    // safety net: if the observer never reports (background/throttled page),
    // never leave content permanently invisible
    setTimeout(function () { if (!seen) { io.disconnect(); showAll(); } }, 2500);
  } else {
    showAll();
  }

  /* ---- text scramble ----
     Measured off the reference clip (reference/scramble.mp4), frame by
     frame at 30fps:

       head   the visible length grows at ~37 characters a second
       lock   settled characters follow at ~24/s, starting 0.17s later
       noise  the unsettled tail re-randomises every ~66ms, not every
              frame -- consecutive frames in the clip repeat

     So a short headline resolves in just under a second, left to right,
     with a tail of symbols running ahead of the settled text.  Spaces are
     never scrambled; the clip keeps them, which is what holds the word
     shapes together while the rest is still noise.

     It works on text nodes rather than textContent so <br>, <em> and
     anything else inline survives, and it only runs on display text --
     body copy scrambling is noise you have to read through. */
  var SCRAM = '.hero__t,.hero__tag,.pagehead__t,.shead__t,.shead__no,' +
              '.shead__meta,.card__t,.card__no,.index__t,.index__no,' +
              '.folder__name,.folder__n,.plate__label,' +
              '.mcard__role,' +
              '.spec__k,.spec__v,.tag,.sd__line';
  var GLYPH = '!@#$%^&*()/\|+';
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var jobs = [], pumping = false;

  function nodesOf(el) {
    var w = d.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), out = [], n;
    while ((n = w.nextNode())) if (n.nodeValue.length) out.push(n);
    return out;
  }

  function arm(el) {
    if (el.__scram) return null;
    var nodes = nodesOf(el);
    if (!nodes.length) return null;
    var full = nodes.map(function (n) { return n.nodeValue; }).join('');
    if (!full.trim() || full.length > 120) return null;
    var job = { el: el, nodes: nodes, full: full, L: full.length,
                last: 0, head: -1, lock: -1, t0: 0,
                // data-scram="fixed": every character is on screen from the
                // first frame -- noise until the sweep locks it -- and the box
                // is pinned to its final width.  For right-aligned text, where
                // the type-on head and the noise glyphs' differing widths
                // would otherwise drag the left edge back and forth.
                fixed: el.getAttribute('data-scram') === 'fixed' };
    // capture each node's length BEFORE blanking it -- doing this after
    // write(job, '') records zeroes and nothing can ever settle back
    nodes.forEach(function (n) { n.__len = n.nodeValue.length; });
    el.__scram = job;
    // an aria-label would rename a link or its contents, so only elements
    // with nothing interactive inside get one
    if (!el.querySelector('a,button,input,select,textarea')) {
      el.setAttribute('aria-label', full);
      job.labelled = true;
    }
    // Deliberately NOT blanked here.  Blanking on arm means that if rAF
    // never runs -- a throttled tab, a starved renderer, a frame that
    // threw -- the page sits there with no headings.  The text is removed
    // by the first animation frame instead, so the failure direction is
    // "never animates" rather than "never appears".
    return job;
  }

  function write(job, str) {
    // slice by the ORIGINAL node lengths: reading nodeValue.length here
    // measures the node this function already blanked, so every later
    // frame would write nothing
    var at = 0;
    for (var i = 0; i < job.nodes.length; i++) {
      var len = job.nodes[i].__len;
      job.nodes[i].nodeValue = str.substr(at, len);
      at += len;
    }
  }

  function settle(job) {
    write(job, job.full);
    if (job.labelled) job.el.removeAttribute('aria-label');
    job.el.style.minHeight = '';
    if (job.fixed) {
      job.el.style.width = '';
      job.el.style.flex = '';
      job.el.style.textOverflow = '';
    }
    job.el.__scram = null;
    if (job.onDone) job.onDone();
  }

  /* Text inside a .reveal block must not start before the block shows.
     The scramble fires on the first pixel in view; the fade-in waits for
     6% and runs 0.55s.  On the member card that gap swallowed the wave:
     the site link -- the longest line -- had settled everything but
     "portfolio" by the time the card could be seen.  So hold until the
     block is revealed, then give the fade a head start.

     Only for text that scrolls in.  Text already on screen when the page
     loads -- the hero name -- fires with now === true and starts on the
     very next frame: holding it made the fade show the full name first
     and the scramble kick in after, which reads as a glitch on reload. */
  var REVEAL_LEAD = 220;

  function fire(job, now) {
    if (!job || job.queued) return;
    var rv = now === true ? null : job.el.closest('.reveal');
    if (rv && !rv.classList.contains('is-in')) {
      if (job.waiting) return;
      job.waiting = true;
      var mo = new MutationObserver(function () {
        if (!rv.classList.contains('is-in')) return;
        mo.disconnect();
        setTimeout(function () { job.waiting = false; fire(job); }, REVEAL_LEAD);
      });
      mo.observe(rv, { attributes: true, attributeFilter: ['class'] });
      return;
    }
    job.queued = true;
    // long strings would otherwise run for many seconds at the clip's rate
    job.lockCps = Math.max(24, job.L / 0.95);
    job.headCps = job.lockCps * 1.54;
    jobs.push(job);
    pump();
  }

  function pump() {
    // a stored rAF handle can be left non-null by a frame that threw, and
    // then nothing ever restarts; this flag is cleared by the tick itself
    if (!pumping) { pumping = true; requestAnimationFrame(stick); }
  }

  function stick(now) {
    pumping = false;
    for (var i = jobs.length - 1; i >= 0; i--) {
      var j = jobs[i];
      if (!j.t0) {
        // first frame for this job: pin the height off the live text, then
        // take the text away.  Until this runs the heading is readable.
        var h = j.el.offsetHeight;
        if (h) j.el.style.minHeight = h + 'px';
        if (j.fixed) {
          var wd = j.el.getBoundingClientRect().width;
          if (wd) {
            j.el.style.width = wd + 'px';
            j.el.style.flex = 'none';
            j.el.style.textOverflow = 'clip';
          }
        }
        j.t0 = now;
      }
      var t = (now - j.t0) / 1000;
      var head = j.fixed ? j.L : Math.min(j.L, Math.floor(t * j.headCps));
      var lock = Math.min(j.L, Math.max(0, Math.floor((t - 0.17) * j.lockCps)));
      if (lock >= j.L) { settle(j); jobs.splice(i, 1); continue; }
      // head 0 would write an empty string.  Leave the real text in place
      // for that one frame instead: if the loop stalls here -- a throttled
      // tab, a frame that threw -- the heading is still readable rather
      // than blank.  head reaches 1 about 27ms in, so nothing is lost.
      if (head < 1) continue;
      if (now - j.last >= 66 || head !== j.head || (j.fixed && lock !== j.lock)) {
        j.last = now; j.head = head; j.lock = lock;
        var out = j.full.slice(0, lock);
        for (var k = lock; k < head; k++) {
          var c = j.full.charAt(k);
          out += (c === ' ' || c === ' ' || c === '\n')
                 ? c : GLYPH.charAt((Math.random() * GLYPH.length) | 0);
        }
        write(j, out);
      }
    }
    if (jobs.length) pump();
  }

  function scramble(root) {
    if (reduce) return;
    var els = [].slice.call((root || d).querySelectorAll(SCRAM));
    if (!els.length) return;
    var armed = [];
    els.forEach(function (el) {
      var job = arm(el);
      if (job) armed.push(job);
    });
    if (!armed.length) return;

    /* Anything already on screen starts now, measured rather than observed.
       An IntersectionObserver reports on threshold CROSSINGS: if its first
       report says "not intersecting" -- which happens here because arming
       empties the element, and a zero-area box can never satisfy a non-zero
       threshold -- the element is already in view, never crosses anything
       again, and no second callback is ever delivered.  Every heading above
       the fold was waiting for the timeout instead, so pages rendered with
       no headings for three seconds. */
    function inView(el) {
      var r = el.getBoundingClientRect();
      return r.top < (w.innerHeight || d.documentElement.clientHeight) && r.bottom > 0;
    }

    var rest = [];
    armed.forEach(function (job) {
      if (inView(job.el)) fire(job, true); else rest.push(job);
    });
    if (!rest.length) return;

    if (!('IntersectionObserver' in window)) {
      rest.forEach(function (job) { fire(job); });
      return;
    }
    // threshold 0, so a single pixel counts and a collapsed box still reports
    var sio = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting || en.boundingClientRect.top < 0) {
          fire(en.target.__scram);
          sio.unobserve(en.target);
        }
      });
    }, { threshold: 0 });
    rest.forEach(function (job) { sio.observe(job.el); });

    // backstop: scrolling re-checks by measurement, so a silent observer
    // cannot strand text below the fold either
    function sweep() {
      var left = [];
      rest.forEach(function (job) {
        if (job.queued) return;
        if (inView(job.el)) { sio.unobserve(job.el); fire(job); } else left.push(job);
      });
      rest = left;
      if (!rest.length) w.removeEventListener('scroll', onScroll);
    }
    var tick = false;
    function onScroll() {
      if (tick) return;
      tick = true;
      requestAnimationFrame(function () { tick = false; sweep(); });
    }
    w.addEventListener('scroll', onScroll, { passive: true });
    // and a short net, not three seconds
    setTimeout(function () {
      rest.forEach(function (job) { if (!job.queued) { sio.unobserve(job.el); fire(job); } });
      rest = [];
      w.removeEventListener('scroll', onScroll);
    }, 1200);
  }

  w.srmScramble = scramble;
  // The boot curtain covers the page for several seconds.  Arming at load
  // would run every scramble behind it and settle long before anyone sees
  // the page, so wait for the curtain to lift.
  if (root.hasAttribute('data-boot')) {
    var bootWatch = new MutationObserver(function () {
      if (!root.hasAttribute('data-boot')) { bootWatch.disconnect(); scramble(d); }
    });
    bootWatch.observe(root, { attributes: true, attributeFilter: ['data-boot'] });
    setTimeout(function () { bootWatch.disconnect(); scramble(d); }, 22000);
  } else {
    scramble(d);
  }

  /* Hover an SD card and its label text scrambles in again -- every time,
     not just the first.  Re-entering mid-pass restarts the pass from the
     beginning rather than being ignored. */
  function replay(el) {
    var j = el.__scram;
    if (j && j.queued) {                // mid-pass: rewind it
      j.t0 = 0; j.last = 0; j.head = -1; j.lock = -1;
      pump();
      return;
    }
    if (!j) j = arm(el);
    if (j) fire(j, true);               // under the pointer, so on screen
  }
  if (!reduce) {
    [].forEach.call(d.querySelectorAll('.folder'), function (card) {
      var lines = card.querySelectorAll('.sd__line');
      function go(e) {
        if (e.pointerType === 'touch') return;   // a tap navigates anyway
        [].forEach.call(lines, replay);
      }
      card.addEventListener('pointerenter', go);
      card.addEventListener('focus', go);
    });
  }


  /* ---- menu: Contact scrolls on the homepage ----
     Projects, Workshop and Trails are real pages now, so the menu and the
     folders just link to them. Only Contact is a same-page jump. */
  (function () {
    var onHome = !!d.getElementById('contact');
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.nav a[href], .colophon a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey ||
          e.shiftKey || e.altKey || a.target) return;
      if (a.getAttribute('href') === 'index.html#contact' && onHome) {
        e.preventDefault();
        var t = d.getElementById('contact');
        t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        try { history.replaceState(history.state, '', '#contact'); } catch (err) {}
      }
    });
  })();

  /* ---- the business card: tilt toward the pointer ----
     Off reference/card-effect.mov: the card leans toward wherever the
     pointer is -- the side under it comes forward -- with a glare riding
     on the surface and a halo behind that slides the other way.  The
     motion is a critically-damped follow rather than a direct mapping,
     which is what gives the clip its weight: the card catches up to the
     pointer instead of snapping to it, and settles flat when it leaves.

     The pointer is measured against the stage, not the card: the card's
     own box moves as it tilts, and measuring that would feed back. */
  (function () {
    var stage = d.querySelector('[data-tilt]');
    if (!stage || reduce) return;
    var card = stage.querySelector('.mcard');
    var MAX = 10;                       // degrees at the card's edge
    var cur = { rx: 0, ry: 0, gx: 50, gy: 30, lit: 0 };
    var tgt = { rx: 0, ry: 0, gx: 50, gy: 30, lit: 0 };
    var raf = 0, last = 0;

    function step(t) {
      var dt = last ? Math.min(64, t - last) : 16.7;
      last = t;
      var k = 1 - Math.pow(1 - 0.11, dt / 16.7);   // same feel at any refresh rate
      var moving = false;
      for (var key in cur) {
        cur[key] += (tgt[key] - cur[key]) * k;
        if (Math.abs(tgt[key] - cur[key]) > 0.01) moving = true;
        else cur[key] = tgt[key];
      }
      card.style.setProperty('--rx', cur.rx.toFixed(3));
      card.style.setProperty('--ry', cur.ry.toFixed(3));
      card.style.setProperty('--gx', cur.gx.toFixed(2) + '%');
      card.style.setProperty('--gy', cur.gy.toFixed(2) + '%');
      card.style.setProperty('--lit', cur.lit.toFixed(3));
      stage.style.setProperty('--rx', cur.rx.toFixed(3));
      stage.style.setProperty('--ry', cur.ry.toFixed(3));
      stage.style.setProperty('--lit', cur.lit.toFixed(3));
      raf = moving ? requestAnimationFrame(step) : 0;
      if (!raf) last = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }

    stage.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = stage.getBoundingClientRect();
      var nx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
      var ny = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
      // rotateX(+) brings the bottom edge forward, rotateY(-) the right
      tgt.rx = ny * MAX * 0.8;
      tgt.ry = -nx * MAX;
      tgt.gx = (nx + 1) * 50;
      tgt.gy = (ny + 1) * 50;
      tgt.lit = 1;
      kick();
    });
    stage.addEventListener('pointerleave', function () {
      tgt.rx = 0; tgt.ry = 0; tgt.lit = 0;
      kick();
    });
  })();

  /* ---- the business card: peel it over ----
     The sheet's bottom-right corner C is carried to a point P.  Paper folded
     that way creases along the line halfway between them, square to C-P, so
     everything here follows from P: the top side is cut along the crease, the
     flap is the cut piece mirrored across it, and the shading runs square to
     it.  At rest P sits just in from the corner; hovering lifts it on a
     spring; a click takes it along an arc off the far side. */
  (function () {
    var flip = d.querySelector('.mcard__flip');
    if (!flip) return;
    var card = flip.closest('.mcard');
    var front = card.querySelector('.mcard__front');
    var back = card.querySelector('.mcard__back');
    var cast = card.querySelector('.mcard__cast');
    var flap = card.querySelector('.mcard__flap');
    var sheet = flap.firstElementChild;
    var REST = { x: .09, y: .09 }, LIFT = { x: .105, y: .15 };   // of the card's width
    var TURN = 950;
    var pos = { x: REST.x, y: REST.y }, vel = { x: 0, y: 0 };
    var goal = REST, raf = 0, last = 0, turn = null;

    // the part of the card on one side of the crease, as a clip-path
    function cut(W, H, mx, my, ux, uy, sign) {
      var box = [[0, 0], [W, 0], [W, H], [0, H]], out = [];
      function side(p) { return sign * ((p[0] - mx) * ux + (p[1] - my) * uy); }
      box.forEach(function (a, i) {
        var b = box[(i + 1) % 4], sa = side(a), sb = side(b);
        if (sa >= 0) out.push(a);
        if ((sa >= 0) !== (sb >= 0)) {
          var t = sa / (sa - sb);
          out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      });
      if (out.length < 3) return 'polygon(0 0,0 0,0 0)';
      return 'polygon(' + out.map(function (p) {
        return p[0].toFixed(2) + 'px ' + p[1].toFixed(2) + 'px';
      }).join(',') + ')';
    }

    // px, py: how far the corner has been carried in, in card widths
    function draw(px, py, fade) {
      var W = card.offsetWidth, H = card.offsetHeight;
      var dx = Math.max(px, .0005) * W, dy = Math.max(py, .0005) * W;
      var len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;   // crease -> corner
      var mx = W - dx / 2, my = H - dy / 2, depth = len / 2;
      var top = card.dataset.side === 'back' ? back : front;
      top.style.clipPath = cut(W, H, mx, my, ux, uy, -1);
      (top === front ? back : front).style.clipPath = '';
      sheet.style.clipPath = cut(W, H, mx, my, ux, uy, 1);
      var k = 2 * (mx * ux + my * uy);
      sheet.style.transform = 'matrix(' + [1 - 2 * ux * ux, -2 * ux * uy, -2 * ux * uy,
        1 - 2 * uy * uy, k * ux, k * uy].map(function (n) { return n.toFixed(5); }).join(',') + ')';
      // a CSS gradient is measured from its own start: find the crease on it
      var deg = Math.atan2(ux, -uy) * 180 / Math.PI;
      var at = (mx - W / 2) * ux + (my - H / 2) * uy + (Math.abs(W * ux) + Math.abs(H * uy)) / 2;
      var curl = Math.min(depth, W * .17);
      function stop(c, n) { return c + ' ' + (at + n).toFixed(1) + 'px'; }
      sheet.style.background = 'linear-gradient(' + deg.toFixed(2) + 'deg,' + [
        stop('#8E8E89', 0), stop('#C9C9C4', curl * .2), stop('#FFFFFF', curl * .52),
        stop('#EDEDE9', curl), stop('#DCDCD7', curl * 1.8)].join(',') + ')';
      var reach = Math.min(depth * 1.3, W * .16);
      cast.style.background = 'linear-gradient(' + deg.toFixed(2) + 'deg,' + [
        stop('rgba(0,0,0,.85)', 0), stop('rgba(0,0,0,.35)', reach * .45),
        stop('rgba(0,0,0,0)', reach)].join(',') + ')';
      flap.style.opacity = fade === undefined ? '' : fade.toFixed(3);
    }

    function swap() {
      var on = card.dataset.side !== 'back';
      card.dataset.side = on ? 'back' : 'front';
      front.inert = on;
      back.inert = !on;
      flip.setAttribute('aria-pressed', String(on));
    }

    function step(t) {
      var dt = last ? Math.min(32, t - last) / 1000 : 1 / 60;
      last = t;
      if (turn) {
        turn.t = Math.min(1, turn.t + dt * 1000 / TURN);
        var n = turn.t;
        var e = n < .5 ? 2 * n * n : 1 - Math.pow(2 - 2 * n, 2) / 2;
        var a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e;
        // the corner leads sideways first, then the rest of the sheet follows
        draw(a * turn.x + b * 1.15 + c * 2.35, a * turn.y + b * .3 + c * 1.5,
             1 - Math.max(0, (n - .72) / .28));
        if (n === 1) {
          turn = null;
          swap();
          pos.x = pos.y = 0; vel.x = vel.y = 0;    // the new top side starts flat
          draw(0, 0);
        }
        raf = requestAnimationFrame(step);
        return;
      }
      var busy = false;
      ['x', 'y'].forEach(function (k) {
        vel[k] += ((goal[k] - pos[k]) * 190 - vel[k] * 15) * dt;
        pos[k] += vel[k] * dt;
        if (Math.abs(goal[k] - pos[k]) > .0003 || Math.abs(vel[k]) > .002) busy = true;
      });
      if (!busy) { pos.x = goal.x; pos.y = goal.y; vel.x = vel.y = 0; }
      draw(pos.x, pos.y);
      raf = busy ? requestAnimationFrame(step) : 0;
      if (!raf) last = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }
    function aim(to) { goal = to; if (!reduce) kick(); }

    card.dataset.fold = '';
    draw(pos.x, pos.y);
    if (w.ResizeObserver) new ResizeObserver(function () { if (!raf) draw(pos.x, pos.y); }).observe(card);

    card.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') aim(LIFT); });
    card.addEventListener('pointerleave', function () { aim(REST); });
    flip.addEventListener('focus', function () { if (flip.matches(':focus-visible')) aim(LIFT); });
    flip.addEventListener('blur', function () { aim(REST); });

    // on the card, so a click anywhere but a link turns it; the button's own
    // clicks (keyboard, screen reader) bubble up to here too
    card.addEventListener('click', function (e) {
      if (e.target.closest('a') || turn) return;
      if (reduce) { swap(); draw(pos.x, pos.y); return; }
      turn = { t: 0, x: pos.x, y: pos.y };
      kick();
    });
  })();

  /* ---- how much of the last screen the footer takes ---- */
  (function () {
    var foot = d.querySelector('.colophon');
    if (!foot || !w.ResizeObserver) return;
    new ResizeObserver(function () {
      root.style.setProperty('--foot-h', foot.offsetHeight + 'px');
    }).observe(foot);
  })();

  /* ---- share: copy the portfolio URL ---- */
  (function () {
    var url = d.querySelector('[data-share-url]');
    var btn = d.querySelector('[data-copy]');
    var ok = d.querySelector('[data-copy-ok]');
    if (!url) return;
    var href = location.protocol === 'file:' ? 'https://seanmadanu.com/' : new URL('index.html', location.href).href;
    url.textContent = href;
    if (!btn) return;
    btn.addEventListener('click', function () {
      function done() {
        if (!ok) return;
        ok.hidden = false;
        setTimeout(function () { ok.hidden = true; }, 2400);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(href).then(done, function () {});
        return;
      }
      // older Safari and any non-secure origin
      var ta = d.createElement('textarea');
      ta.value = href; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      d.body.appendChild(ta); ta.select();
      try { d.execCommand('copy'); done(); } catch (e) {}
      d.body.removeChild(ta);
    });
  })();

  /* ---- HUD readout ---- */
  var clock = d.querySelector('[data-clock]');
  if (clock) {
    var zone = 'America/Los_Angeles';
    var day = d.querySelector('[data-day]');
    var weekday = new Intl.DateTimeFormat('en-US', {weekday: 'long', timeZone: zone});
    var clockFormat = {hour: '2-digit', minute: '2-digit', timeZone: zone};
    if (!day) clockFormat.second = '2-digit';
    var time = new Intl.DateTimeFormat('en-GB', clockFormat);
    var tick = function () {
      var now = new Date();
      if (day) day.textContent = weekday.format(now);
      clock.textContent = time.format(now);
      clock.dateTime = now.toISOString();
    };
    tick(); setInterval(tick, day ? 10000 : 1000);
  }
  var scrollOut = d.querySelector('[data-scroll]');
  if (scrollOut) {
    var onScroll = function () {
      var max = d.documentElement.scrollHeight - innerHeight;
      var p = max > 0 ? Math.round((scrollY / max) * 100) : 0;
      scrollOut.textContent = String(Math.min(100, p)).padStart(3, '0');
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---- compose: scroll-driven editorial layout ---------------------- */
  (function () {
    var stages = [].slice.call(d.querySelectorAll('.compose'));
    if (!stages.length) return;

    // stacked fallback: no pinning, no state changes
    var stacked = function () {
      var reduced = false;
      try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
      return reduced || innerWidth <= 860;
    };

    function layout() {
      var off = stacked();
      stages.forEach(function (st) {
        var track = st.querySelector('.compose__track');
        var n = parseInt(st.getAttribute('data-states'), 10) || 4;
        if (off) { track.style.height = ''; st.setAttribute('data-state', '0'); }
        // one viewport of scroll per state, plus one to read the last one
        else track.style.height = (n + 0.6) * 100 + 'vh';
      });
    }

    var ticking = false;
    function update() {
      ticking = false;
      if (stacked()) return;
      stages.forEach(function (st) {
        var track = st.querySelector('.compose__track');
        var n = parseInt(st.getAttribute('data-states'), 10) || 4;
        var r = track.getBoundingClientRect();
        var span = r.height - innerHeight;
        if (span <= 0) return;
        var p = (-r.top) / span;                       // 0 -> 1 through the track
        var i = Math.floor(p * n);
        i = Math.max(0, Math.min(n - 1, i));
        if (st.getAttribute('data-state') !== String(i)) {
          st.setAttribute('data-state', String(i));
          var step = st.querySelector('.compose__step');
          if (step) step.textContent = pad(i + 1) + ' / ' + pad(n);
        }
      });
    }
    function pad(v) { return (v < 10 ? '0' : '') + v; }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    layout();
    update();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', function () { layout(); update(); });
  })();

  /* index.html#projects etc. (old menu links) -> the real page */
  (function () {
    var m = /^#(projects|workshop|trails)$/.exec(location.hash);
    if (m) location.replace(m[1] + '.html');
  })();

  /* ---- year ---- */
  /* ---- label band: the menu and the footer run one clock ----
     Both are the same clip cut in two (see assets/img/footer). The first
     video leads; the rest are pulled back to it whenever they drift. */
  var bands = [].slice.call(d.querySelectorAll('video.band__v'));
  if (bands.length) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const visible = new Set();
    function syncBand(v) {
      if (still || document.hidden || !visible.has(v)) { v.pause(); return; }
      if (v !== bands[0] && !bands[0].paused && v.readyState >= 1) v.currentTime = bands[0].currentTime;
      v.play().catch(function () {});
    }
    /* The clip is hard-edged dots in three greys, which no video of a sane size
       keeps. So the video only has to be close: each pixel is snapped back to the
       nearest grey here, then enlarged with its edges intact. If WebGL isn't
       there, the plain video shows. */
    function crisp(v) {
      const cv = d.createElement('canvas'), gl = cv.getContext('webgl2', {alpha:false, antialias:false, depth:false});
      if (!gl) return;
      const prog = gl.createProgram();
      [[gl.VERTEX_SHADER, `
        void main(){ gl_Position = vec4(vec2(gl_VertexID%2, gl_VertexID/2)*4.-1., 0., 1.); }`],
       [gl.FRAGMENT_SHADER, `
        precision highp float;
        uniform sampler2D clip;
        uniform vec2 view;
        out vec4 color;
        float dot_(ivec2 p, ivec2 n){
          float l = texelFetch(clip, clamp(p, ivec2(0), n-1), 0).g*255.;
          return l < 38. ? 0. : l < 92. ? 48. : 154.;
        }
        void main(){
          ivec2 n = textureSize(clip, 0);
          float scale = max(view.x/float(n.x), view.y/float(n.y));   // cover, from the top left
          vec2 p = vec2(gl_FragCoord.x, view.y-gl_FragCoord.y)/scale - .5;
          vec2 f = clamp((fract(p)-.5)*max(scale, 1.)+.5, 0., 1.);     // blend only across one screen pixel
          ivec2 i = ivec2(floor(p));
          float l = mix(mix(dot_(i, n), dot_(i+ivec2(1,0), n), f.x),
                        mix(dot_(i+ivec2(0,1), n), dot_(i+1, n), f.x), f.y);
          color = vec4(vec3(l/255.), 1.);
        }`]].forEach(([type, src]) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, '#version 300 es\n' + src); gl.compileShader(sh); gl.attachShader(prog, sh);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      const view = gl.getUniformLocation(prog, 'view');
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
      cv.className = 'band__c';
      function draw() {
        if (v.readyState < 2 || gl.isContextLost()) return;
        const k = Math.min(3, window.devicePixelRatio || 1);
        const w = Math.round(v.clientWidth*k), h = Math.round(v.clientHeight*k);
        if (!w || !h) return;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
        gl.uniform2f(view, w, h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!cv.parentNode) v.after(cv);
      }
      cv.addEventListener('webglcontextlost', () => cv.remove());
      if (v.requestVideoFrameCallback) {
        const next = () => { draw(); v.requestVideoFrameCallback(next); };
        v.requestVideoFrameCallback(next);
      } else {
        let on = false;
        const loop = () => { if (v.paused) { on = false; return; } draw(); requestAnimationFrame(loop); };
        v.addEventListener('play', () => { if (!on) { on = true; loop(); } });
      }
      v.addEventListener('loadeddata', draw);
      new ResizeObserver(draw).observe(v);
    }
    const observer = new IntersectionObserver(entries=>{
      entries.forEach(({target,isIntersecting})=>{
        if (isIntersecting) visible.add(target); else visible.delete(target);
        syncBand(target);
      });
    }, {rootMargin:'150px'});
    bands.forEach(v=>observer.observe(v));
    bands.forEach(crisp);
    d.addEventListener('visibilitychange',()=>bands.forEach(syncBand));
  }
})();
