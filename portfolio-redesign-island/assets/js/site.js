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
              '.mcard__rt,.mcard__v,.mcard__site,' +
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

  /* Hover the name and the scramble runs again, over and over, until the
     pointer leaves.  Each pass is allowed to finish and hold for a beat
     before the next one starts -- restarting the instant it settles means
     the name is never actually readable while you are pointing at it. */
  var LOOP_HOLD = 220;

  function loopOn(el) {
    if (reduce || !el) return;
    var over = false, busy = false, hold = null;

    function go() {
      if (busy) return;
      var job = arm(el);
      if (!job) return;                 // a pass is already running
      busy = true;
      job.onDone = function () {
        busy = false;
        if (over) hold = setTimeout(function () { hold = null; if (over) go(); }, LOOP_HOLD);
      };
      fire(job, true);                  // it is under the pointer, so on screen
    }

    el.addEventListener('pointerenter', function (e) {
      // on a touch screen pointerenter fires on tap and pointerleave may
      // never arrive, which would leave this looping forever
      if (e.pointerType === 'touch') return;
      over = true;
      // if the first-reveal pass is still running, ride it instead of
      // trying to arm an element that is already armed
      var live = el.__scram;
      if (live && !live.onDone) {
        busy = true;
        live.onDone = function () {
          busy = false;
          if (over) hold = setTimeout(function () { hold = null; if (over) go(); }, LOOP_HOLD);
        };
        return;
      }
      go();
    });
    el.addEventListener('pointerleave', function () {
      over = false;
      if (hold) { clearTimeout(hold); hold = null; }
    });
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
  loopOn(d.querySelector('.mcard__v--name'));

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

  /* ---- the member card: tilt toward the pointer ----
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

  /* ---- share: copy the portfolio URL ---- */
  (function () {
    var url = d.querySelector('[data-share-url]');
    var btn = d.querySelector('[data-copy]');
    var ok = d.querySelector('[data-copy-ok]');
    if (!url) return;
    var href = location.protocol === 'file:' ? 'https://seanrmadanu.github.io/portfolio/' : new URL('index.html', location.href).href;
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

  /* ---- ruler axis numbers ---- */
  d.querySelectorAll('.axis__nums').forEach(function (host) {
    var n = Number(host.getAttribute('data-steps') || 13), half = (n - 1) / 2, out = '';
    for (var i = 0; i < n; i++) out += '<span>' + Math.abs(Math.round((i - half) * 20)) + '</span>';
    host.innerHTML = out;
  });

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
  d.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
  /* ---- label band: the menu and the footer run one clock ----
     Both are the same clip cut in two (see assets/img/footer). The first
     video leads; the rest are pulled back to it whenever they drift. */
  var bands = [].slice.call(d.querySelectorAll('video.band__v'));
  if (bands.length) {
    var lead = bands[0], still = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bands.forEach(function (v) { v.muted = true; v.loop = true; });
    function go() {
      bands.forEach(function (v) { v.currentTime = 0; });
      if (still) { bands.forEach(function (v) { v.pause(); }); return; }
      bands.forEach(function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    }
    var ready = 0;
    bands.forEach(function (v) {
      if (v.readyState >= 2) { ready++; return; }
      v.addEventListener('loadeddata', function () { if (++ready === bands.length) go(); });
    });
    if (ready === bands.length) go();
    w.setInterval(function () {
      if (still || lead.paused) return;
      var t = lead.currentTime;
      bands.forEach(function (v) {
        if (v !== lead && Math.abs(v.currentTime - t) > 0.05) v.currentTime = t;
      });
    }, 400);
  }
})();
