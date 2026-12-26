/* =====================================================================
   The computer as Windows XP (data-skin="xp" on .os). Runs after
   computer.js and works through its DOM and window.SRMOS:
   - Clippy desktop build, guided tour and task buttons
   - the taskbar's notification area and clock, the Start menu, Turn Off
   - Groo Money: an iPhone in an XP window over the desktop
   - Clippy's tour: the Mac apps, Groo Money, Island, and the way out
   Island uses the Luna skin in island.css.
   ===================================================================== */
(function () {
  'use strict';
  var d = document;
  var root = d.getElementById('os');
  var OS = window.SRMOS;
  if (!root || !OS || root.getAttribute('data-skin') !== 'xp') return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IMG = 'assets/img/xp/';
  // the crossfade from the portal is a nicety: if the browser skips it, say nothing
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition;
    if (vt) [vt.ready, vt.finished, vt.updateCallbackDone].forEach(function (p) { if (p) p.catch(function () {}); });
  });
  function el(tag, cls, html) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function icon(name, cls) { return '<img class="' + (cls || 'xp-i') + '" src="' + (name === 'groo' ? 'assets/img/groo-icon.webp' : IMG + name + (name === 'island' ? '.svg' : '.png')) + '" alt="" draggable="false">'; }

  var mac = root.querySelector('.mac');
  var phone = root.querySelector('.phone');
  var dock = root.querySelector('[data-dock]');
  var logo = root.querySelector('.mb__logo');
  var drop = root.querySelector('.mb__drop');

  /* ---------- the notification area: volume, network, the time ---------- */
  var tray = el('div', 'xp-tray');
  tray.innerHTML = '<span class="xp-tray__i" title="Volume">' + icon('speaker') + '</span>' +
    '<span class="xp-tray__i" title="Local Area Connection: connected">' + icon('net') + '</span>' +
    '<span class="xp-tray__clock" data-xp-clock></span>';
  root.querySelector('.mb__r').appendChild(tray);
  const airButton = el('button','xp-air',icon('hand'));
  airButton.type = 'button';
  airButton.title = 'AirMouse';
  airButton.setAttribute('aria-label','AirMouse controls');
  airButton.onclick = () => OS.open('air-mouse');
  tray.prepend(airButton);
  var clock = tray.querySelector('[data-xp-clock]');
  function tick() {
    var now = new Date();
    clock.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    clock.title = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }
  tick();
  setInterval(tick, 10000);

  /* ---------- the Start menu ---------- */
  (function () {
    var about = drop.querySelector('[data-cmd="about"]');
    var help = drop.querySelector('[data-cmd="tour"]');
    var theme = drop.querySelector('[data-cmd="theme"]');
    var off = drop.querySelector('[data-cmd="shutdown"]');
    var links = [].slice.call(drop.querySelectorAll('.mb__go a'));
    about.textContent = 'About This Computer';
    help.textContent = 'Help and Tutorial';
    about.insertAdjacentHTML('afterbegin', icon('computer'));
    help.insertAdjacentHTML('afterbegin', icon('help'));
    // the theme item's label is rewritten by computer.js; its icon sits outside the label
    var themeRow = el('div', 'xp-start__row');
    theme.parentNode.insertBefore(themeRow, theme);
    themeRow.innerHTML = icon('display');
    themeRow.appendChild(theme);

    var head = el('div', 'xp-start__head', icon('phone', 'xp-start__pic') + '<b>Visitor</b>');
    var cols = el('div', 'xp-start__cols');
    var left = el('div', 'xp-start__l');
    var right = el('div', 'xp-start__r');
    links.forEach(function (a) {
      a.insertAdjacentHTML('afterbegin', icon('ie'));
      left.appendChild(a);
    });
    left.insertAdjacentHTML('afterbegin', '<span class="xp-start__cap">This site</span>');
    right.appendChild(about);
    right.appendChild(help);
    right.appendChild(themeRow);
    cols.appendChild(left);
    cols.appendChild(right);
    var foot = el('div', 'xp-start__foot');
    var logoff = el('a', 'xp-start__btn', icon('logoff') + '<span>Log Off</span>');
    logoff.setAttribute('role', 'menuitem');
    logoff.href = 'projects.html';
    off.className = 'xp-start__btn';
    off.innerHTML = icon('shutdown') + '<span>Turn Off Computer</span>';
    foot.appendChild(logoff);
    foot.appendChild(off);
    // what's left (separators, the device item) stays in the menu but hidden
    [].forEach.call(drop.children, function (n) { n.classList.add('xp-start__old'); });
    drop.insertBefore(foot, drop.firstChild);
    drop.insertBefore(cols, drop.firstChild);
    drop.insertBefore(head, drop.firstChild);
    drop.classList.add('xp-start');
  })();
  function closeStart() { drop.hidden = true; logo.setAttribute('aria-expanded', 'false'); }
  // Help and Turn Off are XP's own here: caught before computer.js sees them
  drop.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cmd]');
    if (!b) return;
    var cmd = b.getAttribute('data-cmd');
    if (cmd !== 'tour' && cmd !== 'shutdown') return;
    e.stopPropagation();
    closeStart();
    if (cmd === 'tour') clippy.tour(true);
    else turnOff();
  }, true);

  /* ---------- Turn off computer ---------- */
  function turnOff() {
    var logo = new Image();
    logo.alt = 'Microsoft Windows XP Professional';
    logo.src = IMG + 'xp-logo.png';
    var back = d.activeElement;
    root.classList.add('xp-dim');
    var dlg = el('div', 'xpoff');
    dlg.setAttribute('role', 'alertdialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-labelledby', 'xpoff-t');
    dlg.innerHTML = '<div class="xpoff__box">' +
      '<div class="xpoff__top"><span id="xpoff-t">Turn off computer</span>' + icon('start', 'xpoff__flag') + '</div>' +
      '<div class="xpoff__mid">' +
        '<button type="button" class="xpoff__b" data-act="logoff">' + icon('logoff') + '<span>Log Off</span></button>' +
        '<button type="button" class="xpoff__b" data-act="off">' + icon('shutdown') + '<span>Turn Off</span></button>' +
      '</div>' +
      '<div class="xpoff__bot"><span>Log Off and Turn Off both go back to Projects.</span><button type="button" class="xp-btn" data-act="cancel">Cancel</button></div>' +
      '</div>';
    root.appendChild(dlg);
    var btns = [].slice.call(dlg.querySelectorAll('button'));
    btns[1].focus();
    function close() { dlg.remove(); root.classList.remove('xp-dim'); if (back && back.focus) back.focus(); }
    function leave(href) {
      dlg.remove();
      var bye = el('div', 'xpbye', '<span>Windows is shutting down…</span>');
      bye.prepend(logo);
      d.body.appendChild(bye);
      // Count the visible time from image readiness, with a bounded fallback.
      Promise.race([logo.decode().catch(() => {}), new Promise(resolve => setTimeout(resolve, 1400))])
        .then(() => {
          if (!logo.naturalWidth) logo.replaceWith(el('strong', '', 'Microsoft Windows XP'));
          bye.classList.add('is-on');
          setTimeout(() => { location.href = href; }, reduce ? 900 : 1600);
        });
    }
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (e.target === dlg) { close(); return; }
      if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'cancel') close();
      if (a === 'logoff') leave('projects.html');
      if (a === 'off') { try { sessionStorage.removeItem('srm-reveal-origin'); } catch (err) {} leave('projects.html'); }
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        e.preventDefault();
        var i = btns.indexOf(d.activeElement);
        btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
      }
    });
  }

  /* ---------- windows carry their app's icon in the title bar, as XP's do ---------- */
  function winIcon(w) {
    var bar = w.querySelector('.osw__bar'), a = OS.apps[w.getAttribute('data-win')];
    if (!bar || bar.querySelector('.xpw__ic') || !a || !a.glyph) return;
    bar.insertAdjacentHTML('afterbegin', icon(a.glyph, 'xpw__ic'));
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 && n.matches('.osw')) winIcon(n); }); });
  }).observe(root.querySelector('[data-desk]'), { childList: true });

  /* ---------- Groo Money, in an iPhone ---------- */
  var simBar = el('div', 'xpsim__bar',
    icon('groo', 'xpsim__ic') + '<span class="xpsim__t">Groo Money</span>' +
    '<button type="button" class="xpsim__btn xpsim__btn--min" aria-label="Minimize"></button>' +
    '<button type="button" class="xpsim__btn xpsim__btn--close" aria-label="Close"></button>');
  phone.insertBefore(simBar, phone.firstChild);
  phone.setAttribute('role', 'dialog');
  phone.setAttribute('aria-label', 'Groo Money');
  var simTask = null;             // its taskbar button, while the app is running
  function sim(open) {
    root.classList.toggle('xp-sim', open);
    phone.hidden = !open;
    if (simTask) simTask.setAttribute('aria-pressed', open);
  }
  (function () {
    var s = null, at = [0, 0], frame = null;
    function drop() { s = null; if (frame) frame.remove(); frame = null; }
    simBar.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('button')) return;
      e.preventDefault();
      s = { x: e.clientX, y: e.clientY, r: phone.getBoundingClientRect(), p: phone.parentNode.getBoundingClientRect() };
      if (e.isTrusted) simBar.setPointerCapture(e.pointerId);
    });
    simBar.addEventListener('pointermove', function (e) {
      if (!s) return;
      if (!frame) {
        if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < 3) return;
        frame = el('div', 'osw__frame');
        phone.parentNode.appendChild(frame);
      }
      s.dx = Math.max(s.p.left - s.r.left, Math.min(s.p.right - s.r.right, e.clientX - s.x));
      s.dy = Math.max(s.p.top - s.r.top, Math.min(s.p.bottom - s.r.bottom, e.clientY - s.y));
      frame.style.cssText = 'left:' + (s.r.left - s.p.left + s.dx) + 'px;top:' + (s.r.top - s.p.top + s.dy) + 'px;width:' + s.r.width + 'px;height:' + s.r.height + 'px';
    });
    simBar.addEventListener('pointerup', function () {
      if (frame) { at = [at[0] + s.dx, at[1] + s.dy]; phone.style.translate = at[0] + 'px ' + at[1] + 'px'; }
      drop();
    });
    simBar.addEventListener('pointercancel', drop);
    window.addEventListener('resize', function () { at = [0, 0]; phone.style.translate = ''; });
  })();
  // Minimize keeps the app as it is; its icon brings it back. Close starts it over.
  simBar.querySelector('.xpsim__btn--min').addEventListener('click', function () { sim(false); });
  simBar.querySelector('.xpsim__btn--close').addEventListener('click', function () { OS.close('tender'); });
  root.addEventListener('os:open', function (e) {
    if (e.detail !== 'tender' || simTask) return;
    simTask = el('button', 'xp-task', icon('groo') + '<span>Groo Money</span>');
    simTask.dataset.task = 'tender';
    simTask.title = 'Groo Money';
    simTask.setAttribute('aria-pressed', 'true');
    simTask.onclick = function () { if (root.classList.contains('xp-sim')) sim(false); else OS.open('tender'); };
    tasks.append(simTask);
  });
  root.addEventListener('os:close', function (e) {
    if (e.detail !== 'tender') return;
    sim(false);
    if (simTask) simTask.remove();
    simTask = null;
  });
  var minimizeWindow = OS.minimize;
  OS.minimize = function (id) { if (id === 'tender') sim(false); else minimizeWindow(id); };
  // computer.js switches to the iPhone for iOS apps; here the iPhone is a window on
  // the XP desktop instead, so stay on the Mac (Island keeps running) and open it
  var inSwitch = false;
  root.addEventListener('os:device', function (e) {
    if (inSwitch || e.detail !== 'ios') return;
    inSwitch = true;
    OS.setDevice('mac');
    inSwitch = false;
    try { localStorage.setItem('srm-os-device', 'mac'); } catch (err) {}
    clippy.end();
    OS.island.close();
    sim(true);
  });

  /* ---------- Clippy: builds the desktop, then gives the tour ---------- */
  var clippy = (function () {
    var DIR = 'assets/img/clippy/';
    // play lengths in ms (looping ones aren't listed)
    var LEN = { show: 80, greeting: 4350, gestureleft: 3050, gestureup: 2800, gesturedown: 2250,
      getattention: 2650, goodbye: 4450, congratulate: 3760,
      idle1_1: 7300,
      'techy-in': 2100, 'build-in': 700, 'build-out': 1000 };
    var at = { x: 0, y: 0 }, blobs = {}, node = null, img = null, bal = null, arrow = null, hl = [], t = 0, step = 0, busy = false;
    function load(name) {
      if (blobs[name]) return Promise.resolve(blobs[name]);
      return fetch(DIR + name + '.gif').then(function (r) { if (!r.ok) throw new Error(name); return r.blob(); }).then(function (b) { blobs[name] = b; return b; });
    }

    // each play gets its own object URL, so the GIF starts from its first frame
    function play(name, then) {
      clearTimeout(t);
      if (!img) return;
      if (reduce) { img.src=DIR+'rest.png'; return; }
      var b = blobs[name];
      if (!b) {
        const actor=img;
        const pending=actor.dataset.pending=name;
        load(name).then(() => {
          if (actor===img && actor.dataset.pending===pending) {
            const url=URL.createObjectURL(blobs[name]);
            actor.src=url; actor.dataset.url=url;
          }
        }).catch(()=>{});
      } else delete img.dataset.pending;
      var old = img.getAttribute('data-url');
      if (b) { var u = URL.createObjectURL(b); img.src = u; img.setAttribute('data-url', u); }
      else if (!img.src) img.src=DIR+'rest.png';
      if (old) setTimeout(function () { URL.revokeObjectURL(old); }, 100);
      if (LEN[name]) t = setTimeout(function () { if (then) then(); else idle(); }, reduce ? 0 : LEN[name]);
    }
    function idle() {
      clearTimeout(t);
      if (!img) return;
      delete img.dataset.pending;
      img.src = DIR + 'rest.png';
      // now and then, the long idle (blinks, looks round)
      t = setTimeout(function () { play('idle1_1'); t = setTimeout(idle, 7300); }, 4000);
    }
    // The supplied sheet has 22 columns of 124 × 93 frames.
    const sheet = new Image();
    const clips = [[22,43],[66,103],[264,309],[330,357],[154,182],[504,514]];
    let nextClip = 0, frameTimer;
    function expression(){
      if (!node || reduce || !sheet.naturalWidth || node.querySelector('canvas')) return;
      const owner = node, actor = img;
      const [start,end] = clips[nextClip++ % clips.length];
      const canvas = el('canvas','clippy__img');
      canvas.width=124; canvas.height=93;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      let frame=start;
      owner.append(canvas);
      actor.hidden=true;
      function draw(){
        if (!owner.isConnected || frame>end || node!==owner) {
          actor.hidden=false; canvas.remove(); return;
        }
        ctx.drawImage(sheet,frame%22*124,Math.floor(frame/22)*93,124,93,0,0,124,93);
        const pixels=ctx.getImageData(0,0,124,93), data=pixels.data;
        for(let i=0;i<data.length;i+=4){
          if(data[i]>220 && data[i+1]<35 && data[i+2]>220) data[i+3]=0;
        }
        ctx.putImageData(pixels,0,0);
        frame++;
        frameTimer=setTimeout(draw,85);
      }
      draw();
    }
    function make() {
      if (!reduce && !sheet.src) sheet.src=DIR+'expressions.png';
      node = el('div', 'clippy');
      node.setAttribute('role', 'dialog');
      node.setAttribute('aria-label', 'Clippy');
      img = el('img', 'clippy__img');
      img.alt = '';
      img.draggable = false;
      node.appendChild(img);
      bal = el('div', 'clippy__bal');
      bal.hidden = true;
      d.body.appendChild(node);
      d.body.appendChild(bal);
      bal.addEventListener('click', function (e) {
        var b = e.target.closest('[data-c]');
        if (!b) return;
        var c = b.getAttribute('data-c');
        if (app) return c === 'close' ? leave(true) : appStep(app.i + (c === 'back' ? -1 : 1));
        if (c === 'skipbuild') build.skip();
        else if (c === 'next') go(step + 1);
        else if (c === 'done') go(step+1);
        else if(c==='try'||c==='later'){
          park();
          if(c==='try')OS.open('air-mouse');
        }
        else done(true);
      });
      bal.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (app) leave(false); else done(false); } });
      img.addEventListener('click', function () {
        if(parked){
          const help={'race-engineer':'Play the replay and enable the coach for spoken cues. Use the slider to revisit a turn.','air-mouse':'Start the camera, calibrate your reach, then take control. Press Esc to stop.','art-remote':'Open a 3D file. Drag to rotate, use the wheel to zoom, or hold Shift to pan.',nova:'Try a sample command. Nova simulates actions in this window.'};
          say(help[OS.front()]||'Double-click a project to open it. Use F6 to switch windows or F1 to replay my tour.',[['later','Got it']],'side');
          return;
        }
        if (reduce || build.on) return;
        expression();
      });
    }
    function moveTo(x, y) {
      x = Math.max(8, Math.min(innerWidth - 124 - 8, x));
      y = Math.max(40, Math.min(innerHeight - 93 - 40, y));
      node.style.left = x + 'px';
      node.style.top = y + 'px';
      at = { x: x, y: y };
      return at;
    }
    function home() {
      var tb = root.querySelector('.mb').getBoundingClientRect();
      return moveTo(innerWidth - 124 - 26, tb.top - 93 - 14);
    }
    // where: 'above' Clippy (or below if there's no room), or 'side': beside him,
    // to the right (or the left if there's no room), so it never covers what he points at
    function say(html, buttons, where) {
      bal.innerHTML = ('<button type="button" class="clippy__x" aria-label="Close the tour" data-c="close"></button>') +
        '<div class="clippy__txt">' + html + '</div>' +
        (buttons && buttons.length ? '<div class="clippy__btns">' + buttons.map(function (b, i) {
          return '<button type="button" class="' + (b[2] || 'xp-btn') + (i === 0 && !b[2] ? ' is-default' : '') + '" data-c="' + b[0] + '">' + b[1] + '</button>';
        }).join('') + '</div>' : '');
      bal.hidden = false;
      if (typeof where === 'function') where(); else place(where);
      var f = bal.querySelector('.is-default');
      if (f) f.focus({ preventScroll: true });
    }
    function place(where) {
      var bh = bal.offsetHeight, bw = bal.offsetWidth;
      bal.classList.remove('is-below', 'is-side', 'is-flip');
      if (where === 'intro') {
        node.classList.remove('clip-small'); bal.classList.remove('clip-guide');
        node.style.transition = bal.style.transition = "none";
        const gap = 12;
        const top = Math.max(8, (innerHeight - bh - gap - node.offsetHeight) / 2);
        moveTo((innerWidth - node.offsetWidth) / 2, top + bh + gap);
        bal.style.left = (innerWidth - bw) / 2 + 'px';
        bal.style.top = top + 'px';
        bal.style.setProperty('--tail', (bw / 2 - 4) + 'px');
        return;
      }
      if (where === 'side' && innerWidth<672) {
        node.classList.add('clip-small');
        bal.classList.add('clip-guide');
        bal.style.left=''; bal.style.top='';
        return;
      }
      node.classList.remove('clip-small'); bal.classList.remove('clip-guide');
      if (where === 'side') {
        var flip = at.x + 124 + 14 + bw > innerWidth - 8;
        var left = flip ? at.x - bw - 10 : at.x + 124 + 6;
        var top = Math.max(8, Math.min(innerHeight - bh - 40, at.y + 30 - 26));
        bal.classList.add('is-side');
        bal.classList.toggle('is-flip', flip);
        bal.style.left = left + 'px';
        bal.style.top = top + 'px';
        bal.style.setProperty('--tail', Math.max(10, Math.min(bh - 24, at.y + 30 - top)) + 'px');
        return;
      }
      var r = { left: at.x, top: at.y + 8, width: 124, bottom: at.y + 93 };
      var below = r.top - bh - 14 < 40;
      bal.classList.toggle('is-below', below);
      var l = Math.max(8, Math.min(innerWidth - bw - 8, r.left + r.width / 2 - bw / 2 - 30));
      bal.style.left = l + 'px';
      bal.style.top = (below ? r.bottom + 12 : r.top - bh - 12) + 'px';
      bal.style.setProperty('--tail', Math.max(16, Math.min(bw - 30, r.left + r.width / 2 - l)) + 'px');
    }
    function clear() {
      clearTimeout(introTimer);
      root.querySelectorAll('.tour-focus').forEach(n=>n.classList.remove('tour-focus'));
      hl.forEach(function (n) { n.classList.remove('xp-hl'); n.removeAttribute('data-xp-tag'); });
      hl = [];
      if (arrow) { arrow.remove(); arrow = null; }
    }
    function mark(nodes, tag) {
      nodes.forEach(function (n) {
        if (!n) return;
        n.classList.add('xp-hl');
        if (tag) n.setAttribute('data-xp-tag', tag);
        hl.push(n);
      });
    }
    // an arrow that bobs toward what it points at; dir is where it points: up, down, left
    function point(target, dir) {
      if (arrow) arrow.remove();
      var r = target.getBoundingClientRect();
      arrow = el('div', 'xp-arrow xp-arrow--' + dir,
        '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 58 32H42v28H22V32H6z"/></svg>');
      d.body.appendChild(arrow);
      var s = 56, x, y;
      if (dir === 'up') { x = r.left + r.width / 2 - s / 2; y = r.bottom + 6; }
      else if (dir === 'down') { x = r.left + r.width / 2 - s / 2; y = r.top - s - 6; }
      else { x = r.right + 8; y = r.top + r.height / 2 - s / 2; }
      arrow.style.left = Math.max(4, x) + 'px';
      arrow.style.top = Math.max(4, y) + 'px';
    }
    function icon(id) { return dock.querySelector('[data-dock-id="' + id + '"]'); }
    function startMenu(open) {
      if (drop.hidden === !open) return;
      if (open) logo.click(); else closeStart();
    }

    // Tour steps remain available in Start → Help and Tutorial.
    var introTimer, parked=false;
    function park(){
      dropApp(); clear(); startMenu(false); OS.island.guide(null); busy=false; parked=true;node.classList.add('is-parked');
      bal.hidden=true; node.classList.remove("clip-small"); home();
      if(reduce) { img.src=DIR+'rest.png'; return; }
      play('congratulate',goof);
    }
    function goof(){
      if(!parked) return;
      img.src=DIR+'rest.png';
      t=setTimeout(function(){
        if (!parked) return;
        if (!sheet.naturalWidth || Math.random()<.3) play(Math.random()<.6?'idle1_1':'getattention',goof);
        else { expression(); goof(); }
      },9000+Math.random()*11000);
    }
    function explain(section,selector,text,last){
      OS.island.guide(section);
      var target=root.querySelector('.isl '+selector);
      if(target){
        target.classList.add('tour-focus');
        target.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      var r=root.querySelector('.isl').getBoundingClientRect();
      var x=section==='clock'?innerWidth*.24:section==='media'?innerWidth*.72:innerWidth*.5;
      moveTo(x-62,Math.min(innerHeight-156,Math.max(235,r.bottom+28)));
      play('gestureup');
      say(text, last?[['done','Got it']]:[['next','Next'],['close','Skip']], 'side');
    }
    /* the build: Clippy works, and the desktop appears piece by piece, like an
       agent building it, with a running checklist in his balloon */
    var build = (function () {
      var on = false, timers = [], pieces = [];
      function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
      function makeIcon(n, fresh) {
        n.classList.remove('xp-making');
        n.classList.add('xp-built');
        if (fresh) { n.classList.add('xp-fresh'); setTimeout(function () { n.classList.remove('xp-fresh'); }, 700); }
      }
      function finishAll() {
        on = false;
        timers.forEach(clearTimeout); timers = [];
        [].forEach.call(dock.querySelectorAll('.osd'), function (n) { makeIcon(n, false); });
        root.classList.add('xp-up');
        root.classList.remove('xp-building');
      }
      function line(i, state) {
        var li = bal && bal.querySelectorAll('.clippy__log li')[i];
        if (li) { li.classList.remove('is-on'); if (state) li.classList.add(state); }
      }
      function run(then) {
        on = true;
        root.classList.add('xp-building');
        var icons = [].filter.call(dock.querySelectorAll('.osd'), function (n) { return n.offsetParent; });
        pieces = icons.map(function (n) { return { label: n.querySelector('.osd__l').textContent, el: n }; });
        pieces.push({ label: 'Taskbar and Start menu' }, { label: 'Island, in the notch' });
        make();
        img.src = DIR + 'rest.png';
        img.onerror = () => { if (img && !img.src.endsWith('/rest.png')) img.src=DIR+'rest.png'; };
        // Start the checklist immediately while the animation frames load.
        ['techy-loop','build-in','build-loop','build-out','congratulate','greeting'].forEach(name => load(name).catch(() => {}));
        play('techy-in', function () { play('techy-loop'); });
        say('<b>Setting up Sean’s computer…</b><ul class="clippy__log">' +
          pieces.map(function (p) { return '<li>' + p.label + '</li>'; }).join('') + '</ul>',
          [['skipbuild', 'Skip', 'clippy__skip']], 'intro');
        var ms = 900, per = 430;
        pieces.forEach(function (p, i) {
          later(function () {
            var li = bal.querySelectorAll('.clippy__log li')[i];
            if (li) li.classList.add('is-on');
            if (p.el) p.el.classList.add('xp-making');
            if (i === icons.length) play('build-in', function () { play('build-loop'); });
          }, ms);
          ms += i < icons.length ? per : 700;
          later(function () {
            line(i, 'is-done');
            if (p.el) makeIcon(p.el, true);
            if (i === icons.length) root.classList.add('xp-up');   // the taskbar wipes in
          }, ms);
        });
        later(function () {
          root.classList.remove('xp-building');
          play('build-out', function () { play('congratulate', function () { idle(); }); });
          bal.querySelector('.clippy__txt b').textContent = 'All set: Sean’s computer is ready.';
          var sk = bal.querySelector('.clippy__btns'); if (sk) sk.remove();
          later(function () { on = false; then(); }, 2200);
        }, ms + 200);
      }
      function skip() {
        finishAll();

        if (skipThen) skipThen();
      }
      var skipThen = null;
      return {
        get on() { return on; },
        run: function (then) { skipThen = then; run(then); },
        skip: skip,
        instant: function () { finishAll(); }
      };
    })();

    var STEPS = [
      function () {
        var MOOD = [
          '<b>Hey, I’m Clippy!</b> Let me show you around Sean’s computer.',
          '<b>Again?!</b> Fine, one more lap of Sean’s computer.',
          'A <b>third</b> time? I’m starting to think you’re not listening.',
          'Okay. <b>Four.</b> Tours. I have other paperwork, you know.',
          '<b>SERIOUSLY?!</b> I am a paperclip, not a tour bus.',
          '…I’m only doing this because it’s my job. <b>Last one.</b> (It won’t be.)'];
        play(asks > 1 ? 'getattention' : 'greeting');
        say(MOOD[Math.min(Math.max(asks, 1), MOOD.length) - 1], [], 'intro');
        introTimer = setTimeout(function () { if (busy && step === 0) go(1); }, LEN.greeting);
      },
      function () {
        var apps = ['island', 'race-engineer', 'air-mouse', 'sprite-vault','student-bazaar'].map(icon);
        mark(apps, 'PC');
        var a = apps[0].getBoundingClientRect(), z = apps[4].getBoundingClientRect();
        moveTo(a.right + 40, (a.top + z.bottom) / 2 - 46);
        play('gestureleft');
        say('Double-click a project to open it, or tap on mobile. Explore the apps, ask Nova a question or inspect the ART Remote hardware.',
          [['next', 'Next'], ['close', 'Skip']], 'side');
      },
      function () {
        var groo = icon('tender');
        mark([groo], 'iOS');
        var r = groo.getBoundingClientRect();
        moveTo(r.right + 40, r.top);
        play('gestureleft');
        say('<b>Groo Money</b> is Sean’s iPhone budgeting app. It opens in an iPhone right here, with Nova in its tab bar.',
          [['next', 'Next'], ['close', 'Skip']], 'side');
      },
      function () {
        const app = icon('island');
        mark([app]);
        point(app, 'left');
        const r = app.getBoundingClientRect();
        moveTo(r.right + 76, r.top + (r.height - 93) / 2);
        play('gestureleft');
        say('This is <b>Island</b>, Sean’s macOS project. Let me show you what it does in the notch.',
          [['next', 'Next'], ['close', 'Skip']], 'side');
        const here = step;
        function oops() {
          app.removeEventListener('pointerenter', oops);
          if (step !== here || !node || !busy) return;
          if (arrow) { arrow.remove(); arrow = null; }
          home();
          play('gesturedown');
          say('Oh, <b>my bad!</b> I’ll get out of your way.',
            [['next', 'Next'], ['close', 'Skip']], 'side');
        }
        app.addEventListener('pointerenter', oops);
        if (arrow) arrow.addEventListener('pointerenter', oops);
      },
      function () {
        explain('clock','.ih__clock','Under the clock, swipe through weather, AI limits, reminders and your calendar.');
      },
      function () {
        explain('tasks','.ih__todo','In the middle, <b>To-do</b> keeps your checklist. Type a task and press Enter, then tick it off when you’re done.');
      },
      function () {
        explain('active','.ih__todo','<b>Active</b> shows a tool and its switch. Click the tool’s name to browse the others. Your latest notifications are in the box below.');
      },
      function () {
        explain('tools','.ia-list','Choose a tool to keep it on top. Its <b>icon</b> takes you to the settings.');
      },
      function () {
        explain('media','.ih__media','Swipe the <b>player</b> sideways to switch sources. The artwork tracks playback. GIFs sit below, and the magnifying glass finds tools and settings.',true);
      },
      function () {
        clear(); OS.island.guide(null);OS.island.close();home();
        startMenu(true);
        mark([drop.querySelector('[data-cmd="tour"]')]);
          say('Want to try something different? You can control this computer using just your hand.<br><br>You can replay this tour any time from <b>Start → Help and Tutorial</b>.',[['try','Try AirMouse'],['later','Maybe later']],'side');
      }
    ];
    function go(i) {
      if (i > 0) node.style.transition = bal.style.transition = "";
      clear();
      startMenu(false);
      step = i;
      STEPS[i]();
    }
    function done(bye) {
      dropApp();
      if (build.on) build.instant();
      node?.classList.remove('is-parked');parked=false; OS.island.guide(null);
      clear();
      startMenu(false);
      if (!node) return;
      bal.hidden = true;
      busy = false;
      function remove() {
        clearTimeout(t);
        if (img && img.dataset.url) URL.revokeObjectURL(img.dataset.url);
        if (node) node.remove();
        if (bal) bal.remove();
        node = img = bal = null;
      }
      if (!bye || reduce) { remove(); return; }
      home();
      play('goodbye', remove);
    }
    function still() {
      clearTimeout(frameTimer);
      if (node) { node.querySelector('canvas')?.remove(); img.hidden = false; node.classList.remove('is-mirror'); }
    }

    /* ---- an app's tour. steps: {title, text, at() → the element or rect it describes,
       go() → get the app ready}. onstep(i) runs on each step, and with -1 at the end. ---- */
    var app = null;
    function guide(id, owner, steps, onstep) {
      setTimeout(function () {                     // let the window finish opening
        if (!owner.isConnected) return;
        if (build.on) build.instant();
        var back = app ? app.parked : parked;      // he was resting in the corner: he goes back there after
        dropApp(); clear();
        parked = busy = false;
        if (!node) { make(); img.src = DIR + 'rest.png'; }
        node.classList.remove('is-parked', 'clip-small');
        bal.classList.remove('clip-guide');
        node.style.transition = bal.style.transition = '';
        app = { id: id, owner: owner, steps: steps, onstep: onstep, parked: back, i: 0 };
        app.timer = setInterval(follow, 150);
        appStep(0);
      }, reduce ? 0 : 350);
    }
    function dropApp() {
      if (!app) return;
      var a = app;
      app = null;
      clearInterval(a.timer);
      if (node) { node.hidden = false; still(); }
      a.onstep(-1);
    }
    function leave(bye) {
      var back = app.parked;
      dropApp();
      if (back) park(); else done(bye);
    }
    function appStep(i) {
      if (i >= app.steps.length) return leave(true);
      app.i = i;
      var s = app.steps[i], n = app.steps.length;
      still();
      if (s.go) s.go();
      app.onstep(i);
      say('<small>' + (i + 1) + ' of ' + n + '</small><b>' + s.title + '</b><p>' + s.text + '</p>',
        (i ? [['back', 'Back', 'xp-btn']] : []).concat([['next', i === n - 1 ? 'Finish' : 'Next', 'xp-btn is-default']]), beside);
      gesture();
    }
    function aimRect() {
      var o = app.owner.getBoundingClientRect(), n = app.steps[app.i].at(), r = n && (n.nodeType ? n.getBoundingClientRect() : n);
      if (!r || !r.width) return o;
      var l = Math.max(r.left, o.left), t = Math.max(r.top, o.top);
      var w = Math.min(r.right, o.right) - l, h = Math.min(r.bottom, o.bottom) - t;
      return w > 0 && h > 0 ? new DOMRect(l, t, w, h) : o;
    }
    // Stand where he and his balloon cover the least: never what he's describing if
    // there's a choice, off the app if there's room, and close to what he points at.
    function beside() {
      var r = app.at = aimRect(), o = app.owner.getBoundingClientRect(), bw = bal.offsetWidth, bh = bal.offsetHeight, best;
      var over = function (a, x, y, w, h) {
        return Math.max(0, Math.min(a.right, x + w) - Math.max(a.left, x)) * Math.max(0, Math.min(a.bottom, y + h) - Math.max(a.top, y)) / 1000;
      };
      for (var y = 40; y <= innerHeight - 133; y += 16) for (var x = 8; x <= innerWidth - 132; x += 16) {
        ['right', 'left', 'above'].forEach(function (side) {
          var bx = side === 'right' ? x + 130 : side === 'left' ? x - bw - 10 : Math.max(8, Math.min(innerWidth - bw - 8, x + 32 - bw / 2));
          var by = side === 'above' ? y - bh - 4 : Math.max(8, Math.min(innerHeight - bh - 40, y + 4));
          if (bx < 8 || bx + bw > innerWidth - 8 || by < 8) return;
          var gap = Math.hypot(Math.max(r.left - x - 124, 0, x - r.right), Math.max(r.top - y - 93, 0, y - r.bottom));
          var cost = 10 * (over(r, x, y, 124, 93) + over(r, bx, by, bw, bh)) + over(o, x, y, 124, 93) + over(o, bx, by, bw, bh) + gap * .1;
          if (!best || cost < best.cost) best = { cost: cost, x: x, y: y, bx: bx, by: by, side: side };
        });
      }
      if (!best) return place('side');
      moveTo(best.x, best.y);
      bal.classList.remove('is-below');
      bal.classList.toggle('is-side', best.side !== 'above');
      bal.classList.toggle('is-flip', best.side === 'left');
      bal.style.left = best.bx + 'px';
      bal.style.top = best.by + 'px';
      bal.style.setProperty('--tail', (best.side === 'above' ? Math.max(16, Math.min(bw - 30, best.x + 62 - best.bx))
        : Math.max(10, Math.min(bh - 24, best.y + 30 - best.by))) + 'px');
    }
    function gesture() {
      var dx = app.at.left + app.at.width / 2 - at.x - 62, dy = app.at.top + app.at.height / 2 - at.y - 46;
      var side = Math.abs(dx) > Math.abs(dy);
      node.classList.toggle('is-mirror', side && dx > 0);      // there's no pointing-right clip
      play(side ? 'gestureleft' : dy < 0 ? 'gestureup' : 'gesturedown', function () { node.classList.remove('is-mirror'); idle(); });
    }
    // keep up with the app: hide while it's minimized or behind, move when it moves
    function follow() {
      if (!app.owner.isConnected) return leave(false);
      var on = app.owner.checkVisibility() && (!app.owner.dataset.win || OS.front() === app.id);
      if (node.hidden === on) { node.hidden = bal.hidden = !on; if (on) app.at = null; }
      if (!on) return;
      var r = aimRect(), a = app.at;
      if (!a || Math.max(Math.abs(r.left - a.left), Math.abs(r.top - a.top), Math.abs(r.right - a.right), Math.abs(r.bottom - a.bottom)) > 24) beside();
    }

    // How many times this visitor has asked for the tour, kept between visits.
    var asks = 0;
    try { asks = +localStorage.getItem('srm-xp-asks') || 0; } catch (e) {}
    function tour(asked) {
      if (asked === true) { asks++; try { localStorage.setItem('srm-xp-asks', String(asks)); } catch (e) {} }
      dropApp();
      still();
      if (build.on) build.instant();
      node?.classList.remove('is-parked');parked=false; OS.island.guide(null);
      busy = true;
      if (!node) { make(); img.src = DIR + 'rest.png'; }
      go(0);
    }
    addEventListener('resize', function () { if(app) return; if(build.on) place("intro"); else if(parked) home(); else if (node && busy && !bal.hidden) { if (step === 0) place('intro'); else go(step); } });
    return { boot: () => build.run(tour), instant: build.instant, tour: tour, guide: guide, get app() { return app?.id; },
      end: function () { if (app) leave(false); else if(!parked) done(false); } };
  })();

  root.addEventListener('os:open',e=>{if(d.querySelector('.clippy')&&clippy.app!==e.detail) clippy.end()});
  root.addEventListener('os:close',e=>{if(clippy.app===e.detail) clippy.end()});
  window.clippyGuide=clippy.guide;
  const tasks = el('div','xp-tasks');
  const projects=dock.querySelector('[data-dock-id="projects"]');
  projects.className='xp-projects';
  projects.removeAttribute('data-dock-id');
  projects.innerHTML=icon('folder')+'<span>Projects</span>';
  projects.setAttribute('aria-label','Projects');
  projects.setAttribute('aria-pressed','false');
  projects.addEventListener('click',event=>{
    event.stopImmediatePropagation();
    closeStart();sim(false);OS.island.close();
    if(root.querySelector('[data-win="projects"][data-focus]'))OS.minimize('projects');
    else OS.open('projects');
  },true);
  root.querySelector('.mb__l').after(projects,tasks);
  function syncTasks() {
    const windows = [...root.querySelectorAll('[data-win]')];
    const explorer=windows.find(w=>w.dataset.win==='projects');
    projects.setAttribute('aria-pressed',String(!!explorer?.hasAttribute('data-focus')));
    if(explorer)projects.dataset.task='projects';
    else delete projects.dataset.task;
    for (const b of [...tasks.children]) if (b !== simTask && !windows.some(w=>w.dataset.win===b.dataset.task)) b.remove();
    for (const w of windows) {
      const id = w.dataset.win;
      if(id==='projects')continue;
      let button = tasks.querySelector('[data-task="'+id+'"]');
      if (!button) {
        const app = OS.apps[id];
        button = el('button','xp-task',icon(app.glyph)+'<span>'+app.name+'</span>');
        button.dataset.task = id;
        button.title = app.name;
        button.onclick = () => w.hasAttribute('data-focus') ? OS.minimize(id) : OS.open(id);
        tasks.append(button);
      }
      button.setAttribute('aria-pressed', w.hasAttribute('data-focus'));
    }
  }
  new MutationObserver(syncTasks).observe(root.querySelector('[data-desk]'),{
    childList:true, subtree:true, attributes:true, attributeFilter:['data-focus','data-min']
  });
  addEventListener('hashchange', () => {
    const target = location.hash.slice(1);
    if (!Object.hasOwn(OS.apps,target)) return;
    OS.island.close(); sim(false); OS.open(target);
  });
  function installDesktop(){
    const desk=root.querySelector('[data-desk]');
    const icons=[...dock.querySelectorAll('.osd')];
    const windows=()=>[...desk.querySelectorAll('[data-win]')];
    const get=k=>{try{return JSON.parse(localStorage.getItem('portal-'+k))}catch{return null}};
    const save=(k,value)=>{try{localStorage.setItem('portal-'+k,JSON.stringify(value))}catch{}};
    const sound=tray.querySelector('.xp-tray__i');
    let audio,muted=get('muted'),started=false;
    function play(notes){
      if(muted||!window.AudioContext)return;
      audio ||= new AudioContext();
      notes.forEach((frequency,i)=>{
        const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.11;
        osc.frequency.value=frequency;osc.connect(gain);gain.connect(audio.destination);
        gain.gain.setValueAtTime(.04,t);
        gain.gain.exponentialRampToValueAtTime(.0001,t+(notes.length===1?.055:.48));
        osc.start(t);osc.stop(t+.55);
      });
    }
    sound.tabIndex=0;sound.role='button';
    const volume=()=>{sound.title=muted?'Enable sounds':'Mute sounds';sound.style.opacity=muted?.5:1};
    volume();sound.onclick=()=>{muted=!muted;save('muted',muted);volume()};
    sound.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')sound.click()};
    d.addEventListener('click',e=>{
      if(!started){started=true;play([392,523,659,784]);return}
      if(e.target.closest('[data-cmd=shutdown],.xp-start__btn'))play([659,523,392]);
      else if(e.target.closest('button'))play([760]);
    },true);
    root.addEventListener('os:open',()=>play([587,784]));
    root.addEventListener('portal-error',()=>play([330,220]));
    const programs=el('button','programs','All Programs　▶');
    programs.setAttribute('role','menuitem');programs.setAttribute('aria-expanded','false');
    const list=el('div','xp-programs');list.hidden=true;
    drop.querySelector('.xp-start__r').prepend(programs,list);
    const folder=el('button','',icon('folder')+'Projects');
    folder.setAttribute('role','menuitem');
    folder.onclick=()=>{closeStart();sim(false);OS.island.close();OS.open('projects')};
    list.append(folder);
    const groups=OS.categories.map(g=>[g.name,g.children.map(a=>a.app||a)]);
    for(const [title,ids] of groups){
      const group=el('section','xp-project-group');
      group.setAttribute('aria-label',title);group.append(el('div','xp-group-title',title));
      dock.append(group);
      const heading=el('div','xp-program-title',title);list.append(heading);
      for(const id of ids){
      const shortcut=icons.find(n=>n.dataset.dockId===id);
      if(!shortcut)continue;
      group.append(shortcut);
      const entry=el('button','',icon(OS.apps[shortcut.dataset.dockId]?.glyph||'phone')+shortcut.querySelector('.osd__l').textContent);
      entry.setAttribute('role','menuitem');
      entry.onclick=()=>{closeStart();shortcut.click()};
      list.append(entry);
      }
    }
    function expand(show){list.hidden=!show;programs.setAttribute('aria-expanded',show)}
    programs.onclick=()=>expand(list.hidden);
    programs.onkeydown=e=>{if(e.key==='ArrowRight'){expand(true);list.querySelector('button').focus()}};
    list.onkeydown=e=>{if(e.key==='ArrowLeft'){expand(false);programs.focus()}};
    logo.addEventListener('click',()=>expand(false));
    let menu;
    function dismiss(){menu?.remove();menu=null}
    const minimizeAll=()=>windows().filter(w=>!w.hasAttribute('data-min')).forEach(w=>OS.minimize(w.dataset.win));
    root.addEventListener('contextmenu',e=>{
      if(e.target.closest('input,textarea,video,.phone,.isl,.art-view'))return;
      e.preventDefault();dismiss();closeStart();
      const item=e.target.closest('.osd,.osf__row,.art-file'),id=e.target.closest('[data-win],[data-task]')?.dataset;
      const key=id?.win||id?.task;
      const rows=item?{'Open':()=>item.matches('.osd')?item.click():item.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))}
        :key?{'Activate':()=>OS.open(key),'Minimize':()=>OS.minimize(key),'Maximize / Restore':()=>OS.maximize(key),'Close':()=>OS.close(key)}
        :e.target.closest('.mb')?{'Show the Desktop':minimizeAll,'Restore All':()=>windows().forEach(w=>OS.open(w.dataset.win)),'AirMouse':()=>OS.open('air-mouse')}
        :{'My Projects':()=>OS.open('projects'),'Show the Desktop':minimizeAll,'Help and Tutorial':()=>clippy.tour(true)};
      menu=el('div','air-context');menu.role='menu';root.append(menu);
      for(const [label,action] of Object.entries(rows)){
        const b=el('button','',label);b.role='menuitem';b.onclick=()=>{dismiss();action()};menu.append(b);
      }
      menu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-menu.offsetWidth))+'px';
      menu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-menu.offsetHeight))+'px';
      menu.firstChild.focus();
    });
    d.addEventListener('keydown',e=>{
      if(menu){
        if(e.key==='Escape'){e.preventDefault();dismiss();return}
        if(['ArrowDown','ArrowUp'].includes(e.key)){
          e.preventDefault();(e.key==='ArrowDown'?d.activeElement.nextElementSibling||menu.firstChild:d.activeElement.previousElementSibling||menu.lastChild).focus();return;
        }
      }
      if(e.ctrlKey&&e.key==='Escape'){e.preventDefault();logo.click();return}
      if(e.target.closest('input,textarea,select,[contenteditable]'))return;
      if(e.key==='F1'){e.preventDefault();clippy.tour(true)}
      if(e.altKey&&e.key==='F4'&&OS.front()){e.preventDefault();OS.close(OS.front())}
      if(e.key==='F6'||(e.altKey&&e.key==='Tab')){
        e.preventDefault();const ids=windows().map(w=>w.dataset.win);
        if(ids.length)OS.open(ids[(ids.indexOf(OS.front())+(e.shiftKey?-1:1)+ids.length)%ids.length]);
      }
    });
    d.addEventListener('pointerdown',e=>{if(!menu?.contains(e.target))dismiss()},true);
    let drag;
    function cancel(){drag?.box?.remove();drag=null}
    root.addEventListener('pointerdown',e=>{
      const node=e.target.closest('.osd,.osf__row,.art-file');
      if(e.button||(!node&&e.target!==desk&&e.target!==dock))return;
      cancel();
      for(const n of icons)n.classList.toggle('air-selected',n===node);
      if(node?.matches('.osd'))return;   // desktop icons stay where they are
      drag={node,x:e.clientX,y:e.clientY};
      if(e.isTrusted&&!e.target.closest('.osf__tw'))(node||desk).setPointerCapture(e.pointerId);
    });
    d.addEventListener('pointermove',e=>{
      if(!drag)return;
      const {node,x,y}=drag,dx=e.clientX-x,dy=e.clientY-y;
      if(!drag.moved&&Math.hypot(dx,dy)<5)return;
      drag.moved=true;
      if(!drag.box){drag.box=el('div','air-box');d.body.append(drag.box)}
      const box=drag.box.style;
      if(node){
        drag.box.textContent=node.querySelector('.osf__n')?.textContent||node.textContent;
        box.left=e.clientX+8+'px';box.top=e.clientY+'px';return;
      }
      const l=Math.min(x,e.clientX),t=Math.min(y,e.clientY);
      Object.assign(box,{left:l+'px',top:t+'px',width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'});
      for(const n of icons){
        const r=n.getBoundingClientRect();
        n.classList.toggle('air-selected',r.right>l&&r.bottom>t&&r.left<l+Math.abs(dx)&&r.top<t+Math.abs(dy));
      }
    });
    d.addEventListener('pointercancel',cancel);
    d.addEventListener('pointerup',e=>{
      if(drag?.moved&&drag.node){
        const n=drag.node;
        const dest=d.elementFromPoint(e.clientX,e.clientY)?.closest('.art-file,.osf__row');
        if(dest&&dest!==n&&dest.parentNode===n.parentNode)dest.before(n);
        const block=event=>{event.stopImmediatePropagation();event.preventDefault()};
        n.addEventListener('click',block,true);setTimeout(()=>n.removeEventListener('click',block,true),0);
      }
      cancel();
    });
  }
  installDesktop();
  // links from before Groo Money had its own icon
  const id = {'nova-ios':'tender',iphone:'tender'}[location.hash.slice(1)] || location.hash.slice(1);
  // Remember the desktop for a reload: which windows, where, and in what order.
  const SESSION='srm-xp-session';
  addEventListener('pagehide',()=>{
    try{
      // Setup didn't finish: let it play again.
      if(root.classList.contains('xp-building'))return sessionStorage.removeItem(SESSION);
      const windows=[...root.querySelectorAll('.osw[data-win]')].sort((a,b)=>a.style.zIndex-b.style.zIndex).map(w=>({
        id:w.dataset.win,max:w.hasAttribute('data-max'),min:w.hasAttribute('data-min'),
        box:[w.style.left,w.style.top,w.style.width,w.style.height].map(parseFloat)
      }));
      sessionStorage.setItem(SESSION,JSON.stringify({windows,phone:!simTask?'closed':root.classList.contains('xp-sim')?'open':'min'}));
    }catch{}
  });
  let session=null;
  // Only a reload or the browser's back button resumes. A new visit starts fresh.
  if(/^(reload|back_forward)$/.test(performance.getEntriesByType('navigation')[0]?.type)){
    try{session=JSON.parse(sessionStorage.getItem(SESSION))}catch{}
  }
  if(session){
    clippy.instant();
    addEventListener('DOMContentLoaded',()=>{
      const desk=root.querySelector('[data-desk]');
      if(session.phone==='min'){OS.open('tender');OS.minimize('tender')}
      for(const {id,max,min,box} of session.windows){
        if(!Object.hasOwn(OS.apps,id))continue;
        OS.open(id);
        const w=root.querySelector('.osw[data-win="'+id+'"]');
        if(!w)continue;
        if(max)OS.maximize(id,true);
        else if(box.every(Number.isFinite)){
          const width=Math.min(box[2],desk.clientWidth),height=Math.min(box[3],desk.clientHeight-32);
          w.style.width=width+'px';w.style.height=height+'px';
          w.style.left=Math.max(0,Math.min(box[0],desk.clientWidth-width))+'px';
          w.style.top=Math.max(32,Math.min(box[1],desk.clientHeight-height))+'px';
        }
        if(min)OS.minimize(id);
      }
      if(session.phone==='open')OS.open('tender');
    },{once:true});
    return;
  }
  // Direct app links and reduced motion bypass the animated setup.
  if (!reduce && !id && !root.classList.contains('xp-sim')) {
    clippy.boot();
    return;
  }
  clippy.instant();
  if (Object.hasOwn(OS.apps,id)) addEventListener('DOMContentLoaded',()=>OS.open(id),{once:true});
  else if (!id) {
    // A dismissal applies only to this desktop visit. Never interrupt an app.
    const greeting = setTimeout(() => {
      if (!location.hash && !OS.front() && OS.islandMode === 'collapsed' &&
          !root.classList.contains('xp-sim') && !d.querySelector('.clippy')) {
        clippy.tour();
      }
    }, 550);
    root.addEventListener('os:open', () => clearTimeout(greeting), {once:true});
  }
})();
