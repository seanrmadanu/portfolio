/* Page transitions and scroll reveal, built on ascii-reveal (MIT, Quan Hoang):
   https://github.com/quanhoangindex/ascii-reveal
   Vendored as assets/js/vendor/ascii-reveal-core.js (dist/core.js, v0.3.0).

   Timing follows the library's own Reveal demo (demo/src/docs/demos.tsx):
   preset decode, duration fast, speed 1, and 900 ms from the click to the
   start of the decode.

     1. Dissolve      clicking a link to another page: the text scrambles
                      out and the boxes (cards, rows, folders, buttons)
                      dissolve with it, in a wave from the click.
     2. Page          the next page shows a glyph shimmer while it loads.
     3. Reveal        what is on screen decodes in: from the click, or from
                      the top-left corner on Back / a direct visit.
     4. Scroll        everything further down stays hidden and decodes block
                      by block (each heading, paragraph, card, photo) as it
                      scrolls into view.

   The browser's own Back button leaves the page before any script can run,
   so Back starts at step 2. */
import { createAsciiReveal } from './vendor/ascii-reveal-core.js';

(function () {
  var PRESET = 'decode';
  var DURATION = 'fast';
  var SPEED = 1;            // the demo's 1.0x
  var LOADING_MS = 900;
  var KEY = 'srm-reveal-origin';

  // Boxes that dissolve and come back with their text (dot field + corner
  // frame, then the box fades), and small controls that just fade.
  var SURFACES = '.panel, .folder, .index__row, .nextup, .mcard';
  var FADES = '.btn, .chip';
  // A scroll-reveal block is one of these, or any element that holds text
  // directly. Containers made only of other elements are split further.
  var UNITS = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, figure, blockquote, pre, table, img, svg, video, canvas, ' +
              SURFACES + ', ' + FADES + ', .btn-row, .spec__row, .tag';

  var main = document.getElementById('main');
  if (!main) return;
  var root = document.documentElement;

  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var backForward = !!(nav && nav.type === 'back_forward');

  [].forEach.call(main.querySelectorAll(SURFACES), function (el) {
    if (!el.hasAttribute('data-ascii')) el.setAttribute('data-ascii', 'surface');
  });
  [].forEach.call(main.querySelectorAll(FADES), function (el) {
    if (!el.hasAttribute('data-ascii')) el.setAttribute('data-ascii', 'fade');
  });

  // The site's own fade-and-slide scroll reveal is replaced by this one
  // (site.css: .ascii-on .reveal). Two reveals on the same block fought
  // each other and made the text jump.
  root.classList.add('ascii-on');

  // Dissolve and decode: the library's normal overlay inside <main>, so the
  // glyphs scroll with the text.
  var ar = createAsciiReveal(main, { preset: PRESET, duration: DURATION, speed: SPEED, lazy: false });

  // Shimmer: a separate, screen-sized layer below the header. The shimmer
  // fills its whole layer, and <main> can be thousands of pixels tall.
  var shimmerLayer = document.createElement('div');
  shimmerLayer.style.cssText = 'position:fixed;left:0;right:0;bottom:0;top:0;pointer-events:none;z-index:2';
  main.appendChild(shimmerLayer);
  var sh = createAsciiReveal(main, { overlay: shimmerLayer, preset: PRESET, duration: DURATION, speed: SPEED, lazy: false });
  function fitShimmer() {
    shimmerLayer.style.top = Math.max(0, Math.round(main.getBoundingClientRect().top)) + 'px';
  }

  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, Math.max(0, ms)); }); }
  function fontsIn() {
    if (!(document.fonts && document.fonts.ready)) return Promise.resolve();
    return Promise.race([document.fonts.ready, wait(1200)]);
  }

  /* ---- blocks ---- */
  function hasOwnText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    }
    return false;
  }
  function blocks() {
    var out = [];
    (function walk(el) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (c.dataset.ascii === 'skip' || c === shimmerLayer || c.classList.contains('ar-overlay') || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(c.tagName)) continue;
        if (c.matches(UNITS) || !c.firstElementChild || hasOwnText(c)) out.push(c);
        else walk(c);
      }
    })(main);
    return out;
  }
  function onScreen(r) { return r.bottom > 0 && r.top < innerHeight && (r.width || r.height); }

  /* ---- 3 + 4: decode what is on screen, watch the rest ---- */
  var io = null;
  var pending = [];
  function revealBlock(b) {
    var i = pending.indexOf(b);
    if (i < 0) return;
    pending.splice(i, 1);
    if (io) io.unobserve(b);
    var r = b.getBoundingClientRect();
    // each block decodes from its own top-left corner as it arrives
    ar.reveal({ within: b, origin: { x: r.left, y: Math.max(r.top, 0) } }).catch(function () {});
  }
  // A block waits until it is 8% clear of the bottom edge. At the very end of
  // the page there may be no room left to scroll it that far, so once the
  // page is scrolled to the bottom, whatever is on screen decodes.
  function atBottom() {
    if (!pending.length) return;
    if (innerHeight + scrollY < document.documentElement.scrollHeight - 4) return;
    pending.slice().forEach(function (b) { if (onScreen(b.getBoundingClientRect())) revealBlock(b); });
  }
  addEventListener('scroll', atBottom, { passive: true });

  function revealPage(origin) {
    if (io) io.disconnect();
    var initial = [];
    pending = [];
    blocks().forEach(function (b) { (onScreen(b.getBoundingClientRect()) ? initial : pending).push(b); });
    Promise.allSettled(initial.map(function (b) {
      return ar.reveal({ within: b, origin: origin });
    })).then(function () { document.dispatchEvent(new Event('ascii-complete')); });
    if (!('IntersectionObserver' in window)) {
      pending.slice().forEach(revealBlock);
      return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) revealBlock(e.target); });
    }, { rootMargin: '0px 0px -8% 0px' });
    pending.forEach(function (b) { io.observe(b); });
    atBottom();
  }

  /* ---- 2 -> 3: shimmer until the loading window is over ---- */
  function arrive(origin, since) {
    fitShimmer();
    sh.shimmer(true);
    Promise.all([wait(since + LOADING_MS - Date.now()), fontsIn()]).then(function () {
      fitShimmer();
      sh.shimmer(false);
      revealPage(origin);
    });
  }

  function readClick() {
    try {
      var o = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      sessionStorage.removeItem(KEY);
      if (o && Date.now() - o.t < 8000) return o;
    } catch (err) {}
    return null;
  }

  ar.hide({ instant: true }).then(function () {
    root.classList.remove('ascii-pending');
    var click = backForward ? null : readClick();
    var origin = click ? { x: click.x, y: click.y } : 'top-left';
    var since = click ? click.t : Math.round(performance.timeOrigin || Date.now());
    // index.html plays its boot intro over the page: that is the loading
    // screen already, so decode in as soon as it lifts.
    if (root.hasAttribute('data-boot')) {
      var bootWatch = new MutationObserver(function () {
        if (!root.hasAttribute('data-boot')) { bootWatch.disconnect(); revealPage('top-left'); }
      });
      bootWatch.observe(root, { attributes: true, attributeFilter: ['data-boot'] });
    } else {
      arrive(origin, since);
    }
  });

  /* ---- 1: a click on a link to another page dissolves this one ---- */
  var leaving = false;
  function isPageLink(a) {
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return false;
    var p = a.pathname;
    if (!(p.slice(-5) === '.html' || p.slice(-1) === '/')) return false;
    return p !== location.pathname || a.search !== location.search;
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!isPageLink(a) || leaving) return;
    e.preventDefault();
    leaving = true;
    if (io) io.disconnect();
    var href = a.href;
    try { sessionStorage.setItem(KEY, JSON.stringify({ x: e.clientX, y: e.clientY, t: Date.now() })); } catch (err) {}
    var go = function () { location.href = href; };
    Promise.race([ar.hide({ origin: { x: e.clientX, y: e.clientY } }), wait(1500)]).then(go, go);
  });

  // bfcache restore: the page comes back dissolved, as it was left, so run
  // steps 2-4 again from the corner.
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    leaving = false;
    try { sessionStorage.removeItem(KEY); } catch (err) {}
    ar.hide({ instant: true }).then(function () { arrive('top-left', Date.now()); });
  });
})();
