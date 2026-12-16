/* First-visit intro on index.html, built on the same ascii-reveal decode as
   the page transitions (assets/js/reveal.js).

   The intro layer is see-through: the site's real UI is its backdrop, and
   builds in around the text.

     1. The grid sweeps open, the header drops in and its links decode, the
        rail slides in, the HUD rises and decodes, the rulers draw.
     2. "Hi" decodes in at the top left, then "I'm", then the name in big
        letters, with crosshairs on its corners.
     3. "Hi", "I'm" and the rulers go; each word of the name flies up and
        shrinks onto the same word in the header wordmark.
     4. The layer lifts (the docked name is now the real wordmark) and
        reveal.js decodes the home page in from the top-left corner.

   Plays once per browser (localStorage srm-booted). Click, any key but Tab,
   the wheel or the Skip button ends it; the header's Replay button and any
   [data-replay] control play it again. */
import { createAsciiReveal } from './vendor/ascii-reveal-core.js';

(function () {
  // tells the page's head script the intro is alive; if this file never
  // runs (opened from disk, blocked, failed), the head script un-parks the
  // header, grid and content after 2.5 s instead of leaving a blank page
  window.__srmIntro = true;
  var d = document, root = d.documentElement;
  var first = d.getElementById('boot');
  // no intro on this visit: never leave the header, grid and HUD parked
  if (!first || root.getAttribute('data-boot') !== '1') root.removeAttribute('data-intro');
  if (!first) return;

  var T = {
    ui: 60,          // grid, header, rail, HUD start building in
    axis: 250,       // rulers draw
    header: 650,     // header links + logo decode
    hud: 900,        // HUD text decodes
    tag: 650,        // "// 001 — hello"
    hi: 1000,        // "Hi"
    im: 1450,        // "I'm"
    name: 1900,      // the name
    meta: 2500,      // "Los Angeles // software engineer"
    out: 3500,       // Hi / I'm / tag / meta / rulers go
    dock: 3750,      // the name flies to the wordmark
    dockMs: 950,
    lift: 4850,      // layer lifts, home page decodes in
    fade: 350,
    hardStop: 16000
  };
  var EASE = 'cubic-bezier(.76,0,.24,1)';
  var OPTS = { preset: 'decode', duration: 'fast', speed: 1, lazy: false };

  var tpl = first.outerHTML;              // kept so the intro can be replayed
  var timers = [], done = true;
  var ar = null, chrome = [];             // intro text / header + HUD controllers

  function at(t, fn) { timers.push(setTimeout(fn, t)); }
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function fontsIn() {
    if (!(d.fonts && d.fonts.ready)) return Promise.resolve();
    return Promise.race([d.fonts.ready, wait(1200)]);
  }
  function quiet(p) { return p && p.catch ? p.catch(function () {}) : p; }

  /* ---- the site UI around the intro ---- */
  var mast = d.querySelector('.masthead');
  var markName = d.querySelector('.masthead .wordmark__name');
  // what decodes in the header: the links and buttons, the "portfolio" tag;
  // the name itself stays hidden until the big one lands on it
  var mastParts = mast ? [].slice.call(mast.querySelectorAll('.nav a, .nav button, .wordmark__sub, .nav-toggle')) : [];
  var huds = [].slice.call(d.querySelectorAll('.hud'));

  function chromeCtl(el) {
    var c = createAsciiReveal(el, OPTS);
    chrome.push(c);
    return c;
  }
  // Put the header and HUD back to normal, now (end of the intro, or skip).
  function chromeDone() {
    var list = chrome;
    chrome = [];
    return Promise.all(list.map(function (c) {
      return quiet(c.reveal({ instant: true })).then(function () { try { c.destroy(); } catch (e) {} });
    }));
  }

  // The glyph box of an element's text (not its line box), so a big word and
  // a small word can be lined up exactly.
  function textRect(node) {
    var r = d.createRange();
    r.selectNodeContents(node);
    return r.getBoundingClientRect();
  }
  function wordmarkWords() {
    if (!markName || !markName.firstChild) return null;
    var tn = markName.firstChild, txt = tn.nodeValue, out = [], re = /\S+/g, m;
    while ((m = re.exec(txt))) {
      var r = d.createRange();
      r.setStart(tn, m.index);
      r.setEnd(tn, m.index + m[0].length);
      out.push(r.getBoundingClientRect());
    }
    return out;
  }
  // Fly each word of the big name onto its word in the wordmark: scale by the
  // ratio of glyph heights, and move the glyph box's corner onto the target's.
  function dock() {
    var words = [].slice.call(d.querySelectorAll('#boot .intro__name span'));
    var targets = wordmarkWords();
    if (!targets || targets.length !== words.length || !targets[0].height) return false;
    words.forEach(function (w, i) {
      var box = w.getBoundingClientRect();
      var src = textRect(w);
      var dst = targets[i];
      var s = dst.height / src.height;
      var tx = dst.left - box.left - s * (src.left - box.left);
      var ty = dst.top - box.top - s * (src.top - box.top);
      w.style.transition = 'transform ' + T.dockMs + 'ms ' + EASE + ' ' + (i * 60) + 'ms';
      w.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
    });
    return true;
  }

  function run(fresh) {
    clear();
    if (ar) { try { ar.destroy(); } catch (e) {} ar = null; }
    done = false;

    var boot = d.getElementById('boot');
    if (fresh || !boot) {
      if (boot && boot.parentNode) boot.parentNode.removeChild(boot);
      d.body.insertAdjacentHTML('afterbegin', tpl);
      boot = d.getElementById('boot');
    }
    root.setAttribute('data-boot', '1');
    boot.style.animation = 'none';          // restart the CSS failsafe
    void boot.offsetWidth;
    boot.style.animation = '';

    var reduced = false;
    try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    var q = function (s) { return boot.querySelector(s); };

    function cleanup() {
      if (ar) { try { ar.destroy(); } catch (e) {} ar = null; }
      var b = d.getElementById('boot');
      if (b && b.parentNode) b.parentNode.removeChild(b);
      root.removeAttribute('data-intro');
      root.removeAttribute('data-boot');
      // localStorage, not session: a recruiter opening three tabs should
      // not sit through the intro three times
      try { localStorage.setItem('srm-booted', '1'); } catch (e) {}
    }
    function finish() {
      if (done) return;
      done = true;
      clear();
      removeEventListener('keydown', onSkip);
      removeEventListener('wheel', onSkip);
      root.setAttribute('data-intro', '1');  // UI fully in, if skipped early
      chromeDone();
      var b = d.getElementById('boot');
      if (b) b.classList.add('is-out');
      timers.push(setTimeout(cleanup, T.fade + 30));
    }
    function onSkip(e) {
      if (e && e.type === 'keydown' && e.key === 'Tab') return;
      finish();
    }

    /* arm skip late, so the click that started a replay cannot dismiss it */
    at(260, function () {
      var b = d.getElementById('boot');
      if (b) b.addEventListener('click', onSkip);
      addEventListener('keydown', onSkip);
      addEventListener('wheel', onSkip, { passive: true });
    });
    at(T.hardStop, finish);

    if (reduced) {
      // no motion: the greeting, then straight to the home page
      root.removeAttribute('data-intro');
      boot.classList.add('is-ready', 'is-axis', 'is-cross');
      at(1600, function () {
        q('.intro__in').style.visibility = 'hidden';
        q('.intro__axis').style.visibility = 'hidden';
        q('.intro__axis-v').style.visibility = 'hidden';
      });
      at(2800, finish);
      return;
    }

    // Everything starts out: UI parked off-screen, all text scrambled out.
    root.setAttribute('data-intro', '0');
    chromeDone();
    ar = createAsciiReveal(q('.intro'), OPTS);
    var hm = mast ? chromeCtl(mast) : null;
    var hudCtl = huds.map(chromeCtl);

    var show = function (sel, o) {
      if (done || !ar) return;
      quiet(ar.reveal(Object.assign({ within: q(sel), origin: 'top-left' }, o || {})));
    };
    var hide = function (sel) {
      if (done || !ar) return;
      quiet(ar.hide({ within: q(sel), origin: 'top-left' }));
    };

    var parked = [ar.hide({ instant: true }), fontsIn()];
    if (hm) parked.push(hm.hide({ instant: true }));
    hudCtl.forEach(function (c) { parked.push(c.hide({ instant: true })); });

    Promise.all(parked.map(quiet)).then(function () {
      if (done) return;
      boot.classList.add('is-ready');

      at(T.ui, function () { root.setAttribute('data-intro', '1'); });
      at(T.axis, function () { boot.classList.add('is-axis'); });
      at(T.axis + 350, function () { show('.intro__axis'); });
      at(T.header, function () {
        if (done || !hm) return;
        mastParts.forEach(function (el, i) {
          var r = el.getBoundingClientRect();
          if (!r.width) return;
          quiet(hm.reveal({ within: el, origin: { x: r.left, y: r.top } }));
        });
      });
      at(T.hud, function () {
        if (done) return;
        hudCtl.forEach(function (c) { quiet(c.reveal({ origin: 'top-left' })); });
      });
      at(T.tag, function () { show('.intro__tag'); });
      at(T.hi, function () { show('.intro__hi'); });
      at(T.im, function () { show('.intro__im'); });
      at(T.name, function () { show('.intro__name'); });
      at(T.name + 500, function () { boot.classList.add('is-cross'); });
      at(T.meta, function () { show('.intro__meta'); });

      at(T.out, function () {
        hide('.intro__tag'); hide('.intro__hi'); hide('.intro__im');
        hide('.intro__meta'); hide('.intro__axis');
        boot.classList.remove('is-cross');
      });
      at(T.out + 250, function () { boot.classList.remove('is-axis'); });
      at(T.dock, function () {
        if (done) return;
        if (!dock()) hide('.intro__name');      // no wordmark on screen: just scramble out
      });
      at(T.lift, finish);
    });
  }

  /* The decode runs on requestAnimationFrame, which is frozen while the page
     is hidden: wait until the tab is actually on screen. */
  function start(fresh) {
    if (!d.hidden) { run(fresh); return; }
    var once = function () {
      if (d.hidden) return;
      d.removeEventListener('visibilitychange', once);
      run(fresh);
    };
    d.addEventListener('visibilitychange', once);
  }

  if (root.getAttribute('data-boot') === '1') start(false);

  [].forEach.call(d.querySelectorAll('.replay,[data-replay]'), function (el) {
    el.addEventListener('click', function () { scrollTo(0, 0); start(true); });
  });
})();
