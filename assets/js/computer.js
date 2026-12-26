/* Computer — computer.html, the site as a full-screen computer.

   Pieces, in order: helpers, content builders (app cards, the Finder tree,
   README), the Mac (Dock, windows),
   the iPhone, the menu bar (S menu, Shut Down, device switch, theme), and
   the tutorial.

   Everything runs on ordinary pointer events on real elements, so the live
   AirMouse can drive it later by sending the same events; it can also use
   the small API at the bottom (window.SRMOS).

   The app list and file tree come from tools/build.py as JSON in #os-data. */
(function () {
  'use strict';
  var d = document;
  var root = d.getElementById('os');
  var dataEl = d.getElementById('os-data');
  if (!root || !dataEl) return;

  var DATA = JSON.parse(dataEl.textContent);
  DATA.apps.push({id:'art-remote',name:'ART Remote',glyph:'folder',kind:'app',device:'mac',status:'Hardware concept'});
  DATA.mac.dock.push('nova','tender','art-remote');
  const island=DATA.tree.children[0].children.find(n=>n.app==='island');
  DATA.tree.children=[
    {name:'Computer Vision',children:['air-mouse','race-engineer','sprite-vault']},
    {name:'AI & Productivity',children:['nova',island]},
    {name:'Mobile Apps',children:['tender']},
    {name:'Web Apps',children:['student-bazaar']},
    {name:'Hardware',children:['art-remote']}
  ];
  var APPS = {};
  DATA.apps.forEach(function (a) { APPS[a.id] = a; });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = matchMedia('(max-width: 760px)');

  var mac = root.querySelector('.mac');
  var desk = root.querySelector('[data-desk]');
  var dock = root.querySelector('[data-dock]');
  var appName = root.querySelector('[data-app-name]');
  var phone = root.querySelector('.phone');
  var phoneApp = root.querySelector('[data-phone-app]');

  /* ---------- helpers ---------- */
  function el(tag, cls, html) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  // every string that reaches innerHTML goes through esc(); the data is the
  // build script's own, but this keeps it that way if it ever isn't
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // each icon carries its Windows XP picture too; xp.css shows that one on the XP
  // desktop and the line symbol everywhere else (the iPhone, Island)
  function xpImg(name, cls) { return '<img class="' + cls + '" src="assets/img/' + (name === 'groo' ? 'groo-icon.webp' : 'xp/' + name + (name === 'island' ? '.svg' : '.png')) + '" alt="" loading="lazy" decoding="async" draggable="false">'; }
  function glyph(name) {
    return '<svg class="g" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#osg_' + name + '"/></svg>' + xpImg(name, 'xp-g');
  }
  // a regular app icon: the symbol on its own colour (see .os-tile--<name> in computer.css)
  function tile(name) {
    return '<span class="os-tile os-tile--' + name + '"><span>' + glyph(name) + '</span>' + xpImg(name, 'xp-ic') + '</span>';
  }
  function bare(name) { return String(name).replace(/\.(pdf|txt)$/, ''); }
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M5 19L19 5M9 5h10v10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var KIND = { mac: 'Mac app', ios: 'iPhone app', web: 'Web app' };
  function kindOf(a) { return a.parent === 'island' ? 'Island tool' : (KIND[a.device] || ''); }
  function fire(type, detail) { root.dispatchEvent(new CustomEvent('os:' + type, { detail: detail })); }

  /* ---------- clocks ---------- */
  var clockL = root.querySelector('[data-os-clock]');
  var clockS = root.querySelector('[data-os-clock-short]');
  function tick() {
    var now = new Date();
    var t = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    clockL.textContent = narrow.matches ? t
      : now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }).replace(/,/g, '') + ' ' + t;
    if (clockS) clockS.textContent = t.replace(/\s?[AP]M$/i, '');
  }
  tick();
  setInterval(tick, 15000);

  /* =====================================================================
     Content builders.  `where` is 'mac' or 'ios'.
     ===================================================================== */
  function appCard(a, where) {
    var live = /in progress|planned|^live/i.test(a.status || '');
    var h = '<div class="osa">' +
      '<div class="osa__head">' + tile(a.glyph) + '<div><h3 class="osa__name">' + esc(a.name) + '</h3>' +
      '<p class="osa__stack">' + esc([kindOf(a), a.stack].filter(Boolean).join(' · ')) + '</p></div></div>' +
      '<p class="osa__status"' + (live ? ' data-live' : '') + '>' + esc(a.status) + '</p>' +
      (a.summary || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    if (a.id === 'island') {
      h += '<div class="osa__tools"><h4>Tools inside Island · ' + DATA.islandTools.length + '</h4><div class="osa__grid">' +
        DATA.islandTools.map(function (id) {
          return '<button type="button" data-open-app="' + id + '">' + tile(APPS[id].glyph) +
            '<span class="l">' + esc(APPS[id].name) + '</span></button>';
        }).join('') + '</div></div>';
    }
    if (a.shots && a.shots.length) {
      h += '<div class="osa__shots">' + a.shots.map(function (s) {
        return '<figure><img src="' + encodeURI(s.src) + '" alt="' + esc(s.cap) + '" loading="lazy" decoding="async"' +
          (s.w ? ' width="' + s.w + '" height="' + s.h + '"' : '') + '><figcaption>' + esc(s.cap) + '</figcaption></figure>';
      }).join('') + '</div>';
    }
    h += '<div class="btn-row">';
    if (a.id === 'island') h += '<a class="btn" href="#island" data-island-open>Open Island ' + ARROW + '</a>';
    else if (a.parent === 'island' && where === 'mac') h += '<a class="btn" href="#island" data-island-tool="' + esc(a.id) + '">Open in Island ' + ARROW + '</a>';
    if (a.href) h += '<a class="btn" href="' + esc(a.href) + '">Project details ' + ARROW + '</a>';
    if (a.repo) h += '<a class="btn btn--ghost" href="' + esc(a.repo) + '" target="_blank" rel="noopener">Source</a>';
    h += '</div>';
    if (where === 'ios' && a.device === 'mac') h += '<p class="os-note">A Mac app. Switch to the Mac to use it there.</p>';
    return h + '</div>';
  }

  /* ---------- the file tree ---------- */
  // a node is a folder {name, children, app?} or an app id string
  function isFolder(n) { return typeof n === 'object'; }
  function nodeName(n) { return isFolder(n) ? n.name : APPS[n].name; }
  function nodeGlyph(n) { return isFolder(n) ? 'folder' : APPS[n].glyph; }
  function findPath(name) {           // folder path from the root, by folder name
    var out = null;
    (function walk(n, path) {
      if (out || !isFolder(n)) return;
      var p = path.concat([n]);
      if (n.name === name) { out = p; return; }
      n.children.forEach(function (c) { walk(c, p); });
    })(DATA.tree, []);
    return out;
  }

  // The Mac's Finder: sidebar, a list view with disclosure triangles,
  // and a path bar.  Opens on Projects with macOS unfolded.
  function finder(body, startAt) {
    var path = findPath(startAt || 'Projects') || [DATA.tree];
    var open = { 'Computer Vision': true };
    var sel = null;
    body.classList.add('osw__body--flush');
    body.innerHTML = '<div class="osf"><nav class="osf__side" aria-label="Locations"></nav>' +
      '<div class="osf__main"><div class="osf__cols"><span>Name</span><span>Kind</span><span>Status</span></div>' +
      '<div class="osf__list" role="tree"></div><div class="osf__path"></div></div></div>';
    var side = body.querySelector('.osf__side');
    var list = body.querySelector('.osf__list');
    var bar = body.querySelector('.osf__path');
    var SIDE = [['Favorites', ['Projects']], ['Folders', DATA.tree.children.map(n=>n.name)]];
    side.innerHTML = SIDE.map(function (g) {
      return '<h5>' + g[0] + '</h5>' + g[1].map(function (n) {
        return '<button type="button" data-go="' + n + '">' + glyph(n === 'Island' ? 'island' : 'folder') + esc(n) + '</button>';
      }).join('');
    }).join('');
    side.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (b) go(findPath(b.getAttribute('data-go')));
    });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-crumb]');
      if (b) go(path.slice(0, +b.getAttribute('data-crumb') + 1));
    });

    function go(p) {
      if (!p) return;
      path = p;
      sel = null;
      render();
      var w = body.closest('.osw');
      if (w) w.querySelector('.osw__t').textContent = path[path.length - 1].name;
      var first = list.querySelector('.osf__row');
      if (first) first.focus({ preventScroll: true });
    }
    function render() {
      var cur = path[path.length - 1];
      var rows = [];
      (function add(children, depth) {
        children.forEach(function (n) {
          var f = isFolder(n);
          var key = f ? n.name : n;
          var a = f ? null : APPS[n];
          rows.push('<button type="button" class="osf__row" role="treeitem" data-key="' + esc(key) + '" data-kind="' +
            (f ? 'folder' : 'app') + '"' + (f ? ' aria-expanded="' + (!!open[n.name]) + '"' : '') +
            ' aria-selected="' + (sel === key) + '" style="padding-left:' + (6 + depth * 18) + 'px">' +
            '<span class="osf__n"><span class="osf__tw" aria-hidden="true">' + (f ? '▶' : '') + '</span>' +
            glyph(f && n.app ? APPS[n.app].glyph : nodeGlyph(n)) + esc(nodeName(n)) + '</span>' +
            '<span class="osf__k">' + esc(f ? 'Folder' : kindOf(a)) + '</span>' +
            '<span class="osf__s">' + esc(f ? n.children.length + ' items' : a.status) + '</span></button>');
          if (f && open[n.name]) add(n.children, depth + 1);
        });
      })(cur.children, 0);
      list.innerHTML = rows.join('');
      bar.innerHTML = path.map(function (n, i) {
        return (i ? '<i>›</i>' : '') + '<button type="button" data-crumb="' + i + '">' + esc(n.name) + '</button>';
      }).join('');
      [].forEach.call(side.querySelectorAll('[data-go]'), function (b) {
        b.setAttribute('aria-current', b.getAttribute('data-go') === cur.name ? 'true' : 'false');
      });
    }
    function folderByName(name) { var p = findPath(name); return p && p[p.length - 1]; }
    function activate(row) {
      var key = row.getAttribute('data-key');
      if (row.getAttribute('data-kind') === 'folder') { go(findPath(key)); return; }
      openApp(key);
    }
    function toggle(row, want) {
      var key = row.getAttribute('data-key');
      if (row.getAttribute('data-kind') !== 'folder') return;
      open[key] = want == null ? !open[key] : want;
      sel = key;
      render();
      var again = list.querySelector('[data-key="' + key + '"]');
      if (again) again.focus({ preventScroll: true });
    }
    list.addEventListener('click', function (e) {
      var row = e.target.closest('.osf__row');
      if (!row) return;
      if (e.target.closest('.osf__tw')) { toggle(row); return; }
      sel = row.getAttribute('data-key');
      [].forEach.call(list.querySelectorAll('.osf__row'), function (r) { r.setAttribute('aria-selected', r === row ? 'true' : 'false'); });
      if (e.pointerType === 'touch' || narrow.matches) activate(row);
    });
    list.addEventListener('dblclick', function (e) {
      var row = e.target.closest('.osf__row');
      if (row && !e.target.closest('.osf__tw')) activate(row);
    });
    list.addEventListener('keydown', function (e) {
      var row = e.target.closest('.osf__row');
      if (!row) return;
      if (e.key === 'Enter') { e.preventDefault(); activate(row); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); toggle(row, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); toggle(row, false); }
      else if (e.key === 'ArrowDown' && row.nextElementSibling) { e.preventDefault(); row.nextElementSibling.click(); row.nextElementSibling.focus(); }
      else if (e.key === 'ArrowUp' && row.previousElementSibling) { e.preventDefault(); row.previousElementSibling.click(); row.previousElementSibling.focus(); }
      else if (e.key === 'Backspace' && path.length > 1) { e.preventDefault(); go(path.slice(0, -1)); }
    });
    render();
    return { go: go, folderByName: folderByName };
  }

  function readme() {
    return '<div class="osm"><h4>About This Computer</h4><p>I built this portal to let you try my projects in your browser. The desktop, Start menu and window animations were inspired by the <a href="https://winxp.si/" target="_blank" rel="noopener noreferrer">Windows XP simulator at winxp.si</a>.</p><p>Click an icon or open Groo Money to use it in an iPhone. Try the notch for Island. Search or Ask accepts commands like “start a 5 minute timer”.</p><p>Drag a title bar, double-click to maximize, or resize from the corner. Restore minimized apps from the taskbar. Find Clippy’s tour in Start → Help and Tutorial.</p><p>These demos use sample data and recorded footage. Changes stay in your browser.</p></div>';
  }

  // Fill a window with an app's content.
  function fill(body, a, where) {
    var ctl = null;
    switch (a.kind) {
      case 'app':
        if (!window.mountDemo(body,a)) body.innerHTML = appCard(a, where); break;
      case 'folder': ctl = finder(body); break;
      case 'readme': body.innerHTML = readme(where); break;
    }
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-open-app]');
      if (b) openApp(b.getAttribute('data-open-app'));
    });
    return ctl;
  }

  function openApp(id) {
    var a = APPS[id];
    if (!a) return;
    winOpen(id);
  }

  /* =====================================================================
     Mac: desktop icons
     ===================================================================== */
  var icons = [];
  function layoutIcons() {
    var w = desk.clientWidth;
    var colW = narrow.matches ? 86 : 112, rowH = narrow.matches ? 96 : 104;
    icons.forEach(function (ic, i) {
      if (ic.moved) return;
      ic.el.style.left = (w - colW - 8) + 'px';
      ic.el.style.top = (16 + i * rowH) + 'px';
    });
  }
  function select(ic) {
    icons.forEach(function (o) { o.el.setAttribute('aria-selected', o === ic ? 'true' : 'false'); });
  }
  DATA.mac.desktop.forEach(function (id) {
    var a = APPS[id];
    var b = el('button', 'osi', tile(a.glyph) + '<span class="osi__l">' + esc(a.name) + '</span>');
    b.type = 'button';
    b.setAttribute('aria-selected', 'false');
    b.setAttribute('data-icon', id);
    b.setAttribute('aria-label', a.name + ', double-click to open');
    var ic = { el: b, id: id, moved: false };
    icons.push(ic);
    desk.appendChild(b);

    // click selects, double-click (or a touch tap) opens, a drag moves it
    var s = null;
    b.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      select(ic);
      s = { x: e.clientX, y: e.clientY, l: b.offsetLeft, t: b.offsetTop, drag: false };
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', function (e) {
      if (!s) return;
      var dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.drag && Math.abs(dx) + Math.abs(dy) < 5) return;
      s.drag = true;
      b.classList.add('is-drag');
      b.style.left = Math.max(0, Math.min(desk.clientWidth - b.offsetWidth, s.l + dx)) + 'px';
      b.style.top = Math.max(0, Math.min(desk.clientHeight - b.offsetHeight, s.t + dy)) + 'px';
    });
    b.addEventListener('pointerup', function (e) {
      if (!s) return;
      var dragged = s.drag;
      s = null;
      b.classList.remove('is-drag');
      if (dragged) { ic.moved = true; return; }
      if (e.pointerType === 'touch') winOpen(id);
    });
    b.addEventListener('pointercancel', function () { s = null; b.classList.remove('is-drag'); });
    b.addEventListener('dblclick', function () { winOpen(id); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); winOpen(id); } });
  });
  desk.addEventListener('pointerdown', function (e) {
    if (e.target === desk) { select(null); focusWin(null); }
  });

  /* ---------- Dock ---------- */
  var dockBtns = {};
  DATA.mac.dock.forEach(function (id) {
    var a = APPS[id];
    if (id === 'trails') dock.appendChild(el('hr'));
    var b = el('button', 'osd', tile(a.glyph) + '<span class="osd__l">' + esc(bare(a.name)) + '</span>');
    b.type = 'button';
    b.setAttribute('data-dock-id', id);
    b.title = a.name;
    b.addEventListener('click', function (event) {
      if(event.detail && event.pointerType!=='touch' && !narrow.matches) return;
      winOpen(id);
    });
    b.ondblclick = () => winOpen(id);
    dock.appendChild(b);
    dockBtns[id] = b;
  });

  // the notch is Island: assets/js/island.js runs it

  /* =====================================================================
     Mac: windows
     ===================================================================== */
  var wins = {};
  var z = 10, opened = 0;


  function setLabel(id) { appName.textContent = id ? bare(APPS[id].name) : 'Finder'; }
  function focusWin(id) {
    Object.keys(wins).forEach(function (k) { wins[k].el.removeAttribute('data-focus'); });
    var w = id && wins[id];
    if (!w) { setLabel(null); return; }
    w.el.setAttribute('data-focus', '');
    w.el.style.zIndex = ++z;
    setLabel(id);
  }
  function topWin() {
    var best = null, bz = -1;
    Object.keys(wins).forEach(function (k) {
      var w = wins[k];
      if (w.el.hasAttribute('data-min')) return;
      var zz = +w.el.style.zIndex || 0;
      if (zz > bz) { bz = zz; best = k; }
    });
    return best;
  }
  function desktopSize(id) {
    const width=desk.clientWidth, height=desk.clientHeight-32;
    const aspect=id==='nova'?.78:id==='race-engineer'?1.55:1.32;
    const h=Math.min(height-12,Math.max(460,height*.86));
    return [Math.round(Math.min(width-12,Math.max(350,h*aspect))),Math.round(h)];
  }
  function clampWin(w) {
    if(!w.manual) w.preferred=desktopSize(w.id);
    var W = desk.clientWidth, H = desk.clientHeight, r = w.el;
    if (r.hasAttribute('data-min')) return;
    if (r.hasAttribute('data-max')) { maximize(w.id,true); return; }
    const width = Math.min(w.preferred[0], W);
    const height = Math.min(w.preferred[1], Math.max(0,H - 32));
    r.style.width = width + 'px';
    r.style.height = height + 'px';
    if(!w.manual&&!w.moved){r.style.left=Math.round((W-width)/2)+'px';r.style.top=Math.round(32+(H-height-32)/2)+'px';return}
    r.style.left = Math.max(0, Math.min(W - width, r.offsetLeft)) + 'px';
    r.style.top = Math.max(32, Math.min(H - height, r.offsetTop)) + 'px';
  }

  function winOpen(id) {
    var a = APPS[id];
    if (!a) return null;
    if (a.device === 'ios') { phoneOpen(id); return null; }
    if (window.SRMOS && SRMOS.island && (id === 'island' || (a.parent === 'island' && id !== 'nova'))) {
      SRMOS.island.open(id); return;
    }
    select(null);
    var w = wins[id];
    if (w) {
      w.el.removeAttribute('data-min');
      (w.paused || []).forEach(v => v.play().catch(() => {})); w.paused = null;
      clampWin(w);
      focusWin(id);
      w.el.focus({ preventScroll: true });
      return w.el;
    }
    var W = desk.clientWidth, H = desk.clientHeight;
    var sz = desktopSize(id);
    var width=sz[0], height=sz[1];
    var n = opened++ % 8;
    var left = Math.min(W-width, Math.round((W-width)/2)+n*14);
    var top = Math.max(32, Math.min(H - height, 32 + (H-height-32)/2 + n*12));
    height = Math.min(height,H-top);

    var node = el('section', 'osw');
    node.setAttribute('role', 'dialog');
    node.setAttribute('aria-label', bare(a.name));
    node.setAttribute('data-win', id);
    node.tabIndex = -1;
    node.innerHTML = '<div class="osw__in"><div class="osw__bar">' +
      '<button class="osw__btn" type="button" data-act="close" aria-label="Close">×</button>' +
      '<button class="osw__btn" type="button" data-act="min" aria-label="Minimize">–</button>' +
      '<button class="osw__btn" type="button" data-act="max" aria-label="Zoom">+</button>' +
      '<span class="osw__t">' + esc(a.name) + '</span></div>' +
      '<div class="osw__body"></div></div><span class="osw__grip" aria-hidden="true"></span>';
    node.style.cssText = 'left:' + left + 'px;top:' + top + 'px;width:' + width + 'px;height:' + height + 'px';
    desk.appendChild(node);
    w = wins[id] = { el: node, id: id, preferred: sz.slice() };
    const body=node.querySelector('.osw__body');
    if(id==='air-mouse' && parkedAir){
      body.classList.add('demo-shell');body.append(parkedAir);parkedAir=null;
      const video=body.querySelector('video');if(video?.srcObject)video.play().catch(()=>{});
    }else w.ctl = fill(body, a, 'mac');
    if (narrow.matches) maximize(id, true);

    node.addEventListener('pointerdown', function () { if (!node.hasAttribute('data-focus')) focusWin(id); }, true);
    node.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'close') winClose(id);
      if (act === 'min') minimize(id);
      if (act === 'max') maximize(id);
    });
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); winClose(id); }
    });
    dragWith(node.querySelector('.osw__bar'), node, 'move', id);
    dragWith(node.querySelector('.osw__grip'), node, 'size', id);
    node.querySelector('.osw__bar').addEventListener('dblclick', function (e) {
      if (!e.target.closest('[data-act]')) maximize(id);
    });

    if (dockBtns[id]) dockBtns[id].setAttribute('data-running', '');
    focusWin(id);
    node.focus({ preventScroll: true });
    fire('open', id);
    return node;
  }

  var parkedAir;
  const airPark=el('div','air-park');airPark.hidden=true;root.append(airPark);
  function winClose(id) {
    var w = wins[id];
    if (!w) return;
    if(id==='air-mouse' && root.querySelector('.xp-air.armed')){
      parkedAir=w.el.querySelector('.demo');
      airPark.append(parkedAir);
      const feed=parkedAir.querySelector('video');if(feed.srcObject)feed.play().catch(()=>{});
    }
    w.el.querySelectorAll('video').forEach(v=>v.pause());
    if(!reduce){
      const ghost=w.el.querySelector('.osw__bar').cloneNode(true);
      ghost.inert=true;
      ghost.style.cssText='position:absolute;pointer-events:none;z-index:9000;left:'+w.el.offsetLeft+'px;top:'+w.el.offsetTop+'px;width:'+w.el.offsetWidth+'px';
      desk.append(ghost);
      ghost.animate([{opacity:1},{opacity:0}],130).onfinish=()=>ghost.remove();
    }
    w.el.remove();
    delete wins[id];
    if (dockBtns[id]) dockBtns[id].removeAttribute('data-running');
    var next = topWin();
    focusWin(next);
    if (next) wins[next].el.focus({ preventScroll: true });
    fire('close', id);
  }
  function minimize(id) {
    var w = wins[id];
    if (!w) return;
    const task = root.querySelector('[data-task="'+id+'"]');
    if (task && !reduce) {
      const bar = w.el.querySelector('.osw__bar'), from = bar.getBoundingClientRect();
      const to = task.getBoundingClientRect(), ghost = bar.cloneNode(true);
      ghost.setAttribute('aria-hidden','true');
      ghost.style.cssText = 'position:fixed;pointer-events:none;z-index:9400;margin:0;transform-origin:left top;top:'+from.top+'px;left:'+from.left+'px;width:'+from.width+'px';
      root.appendChild(ghost);
      const slide = ghost.animate([{transform:'none'},{transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) scaleX('+(to.width/from.width)+')'}],{duration:190,easing:'ease-out'});
      slide.onfinish = slide.oncancel = () => ghost.remove();
    }
    if(id!=='air-mouse' && !w.paused) {      // what was playing carries on when the window comes back
      w.paused = [...w.el.querySelectorAll('video')].filter(v => !v.paused);
      w.paused.forEach(v => v.pause());
    }
    w.el.setAttribute('data-min', '');
    w.el.removeAttribute('data-focus');
    focusWin(topWin()); fire('minimize', id);
    (wins[topWin()]?.el || dockBtns[id])?.focus({preventScroll:true});
  }
  function maximize(id, force) {
    var w = wins[id];
    if (!w) return;
    var n = w.el, from = n.getBoundingClientRect();
    if (n.hasAttribute('data-max') && !force) {
      var p = w.prev;
      n.removeAttribute('data-max');
      n.style.left = p[0] + 'px'; n.style.top = p[1] + 'px';
      n.style.width = p[2] + 'px'; n.style.height = p[3] + 'px';
      clampWin(w);
      zoomBar(w, from);
      return;
    }
    if (!n.hasAttribute('data-max')) w.prev = [n.offsetLeft, n.offsetTop, n.offsetWidth, n.offsetHeight];
    n.setAttribute('data-max', '');
    n.style.left = '0px'; n.style.top = '0px';   // the notch sits over it
    n.style.width = desk.clientWidth + 'px';
    n.style.height = desk.clientHeight + 'px';
    if (!force) zoomBar(w, from);
  }

  // XP's window animation: the title bar flies between the old and new places
  function zoomBar(w, from) {
    if (reduce) return;
    const to = w.el.getBoundingClientRect(), ghost = w.el.querySelector('.osw__bar').cloneNode(true);
    ghost.inert = true;
    ghost.classList.add('osw__ghost');
    root.appendChild(ghost);
    const at = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px' });
    const fly = ghost.animate([at(from), at(to)], { duration: 220, easing: 'cubic-bezier(.3,.1,.3,1)' });
    fly.onfinish = fly.oncancel = () => ghost.remove();
    w.el.animate([{ opacity: 0 }, { opacity: 0, offset: .85 }, { opacity: 1 }], 220);
  }

  // one pointer routine: move a window by its bar, size it by its grip. As in XP
  // with "Show window contents while dragging" off, a dotted frame follows the
  // pointer and the window lands on it when you let go. Esc puts it back.
  function dragWith(handle, node, mode, id) {
    var s = null, frame = null, r = null;
    function drop() { s = r = null; if (frame) frame.remove(); frame = null; d.removeEventListener('keydown', cancel, true); }
    function cancel(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); drop(); } }
    handle.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('[data-act]')) return;
      if (node.hasAttribute('data-max')) return;
      e.preventDefault();
      s = { x: e.clientX, y: e.clientY, l: node.offsetLeft, t: node.offsetTop, w: node.offsetWidth, h: node.offsetHeight };
      if (e.isTrusted) handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', function (e) {
      if (!s) return;
      var dx = e.clientX - s.x, dy = e.clientY - s.y;
      var W = desk.clientWidth, H = desk.clientHeight;
      if (!frame) {
        if (Math.hypot(dx, dy) < 3) return;
        frame = el('div', 'osw__frame');
        frame.setAttribute('aria-hidden', 'true');
        desk.appendChild(frame);
        d.addEventListener('keydown', cancel, true);
      }
      r = mode === 'move'
        ? [Math.max(0, Math.min(W - s.w, s.l + dx)), Math.max(32, Math.min(H - s.h, s.t + dy)), s.w, s.h]
        : [s.l, s.t, Math.max(280, Math.min(W - s.l, s.w + dx)), Math.max(200, Math.min(H - s.t, s.h + dy))];
      frame.style.cssText = 'left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + r[2] + 'px;height:' + r[3] + 'px';
    });
    function end() {
      if (!r) { drop(); return; }
      if (mode === 'move') { node.style.left = r[0] + 'px'; node.style.top = r[1] + 'px'; }
      else { node.style.width = r[2] + 'px'; node.style.height = r[3] + 'px'; }
      if (mode === 'move' && wins[id]) wins[id].moved=true;
      if (mode === 'size' && wins[id]) {wins[id].manual=true;wins[id].preferred = [node.offsetWidth,node.offsetHeight];}
      drop(); fire(mode === 'move' ? 'move' : 'resize', id);
    }
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', drop);
  }

  /* =====================================================================
     iPhone
     ===================================================================== */
  // An iPhone app opens straight into the iPhone frame: no home screen on the way.
  // Opening it again brings it back as it was; closing it starts it over.
  var phoneId = null;
  function phoneOpen(id) {
    var a = APPS[id];
    if (!a || !a.proto) return;
    setDevice('ios', true);
    if (phoneId !== id) {
      phoneId = id;
      phoneApp.innerHTML = '<iframe class="phone__proto" src="' + esc(a.proto) + '" title="' + esc(bare(a.name)) + ' demo"></iframe>';
      const fresh = phoneApp.querySelector('.phone__proto');
      window.tourPhone?.(phone, fresh);
      fresh.onload = () => fresh.contentDocument?.addEventListener('keydown', event => {
        if (event.key === 'Escape' && root.querySelector('.xp-air.armed')) {
          event.stopImmediatePropagation(); root.querySelector('.xp-air').click();
        }
      }, true);
    }
    phoneApp.hidden = false;
    if (dockBtns[id]) dockBtns[id].setAttribute('data-running', '');
    phoneApp.querySelector('.phone__proto').focus({ preventScroll: true });
    fire('open', id);
  }
  function phoneClose() {
    if (!phoneId) return;
    var id = phoneId;
    phoneId = null;
    phoneApp.hidden = true;
    phoneApp.innerHTML = '';
    if (dockBtns[id]) dockBtns[id].removeAttribute('data-running');
    fire('close', id);
  }
  root.querySelector('[data-phone-homebar]').addEventListener('click', phoneClose);
  // the battery shows this computer's level where the browser tells it, else 50
  (function () {
    var lvl = root.querySelector('[data-phone-batlevel]'), num = root.querySelector('[data-phone-batnum]');
    function show(p) { p = Math.max(1, Math.min(100, Math.round(p))); lvl.style.width = 'calc(' + p + '% - 2px)'; num.textContent = p; }
    show(50);
    if (navigator.getBattery) navigator.getBattery().then(function (b) { show(b.level * 100); b.addEventListener('levelchange', function () { show(b.level * 100); }); }, function () {});
  })();
  phone.addEventListener('keydown', function (e) { if (e.key === 'Escape') phoneClose(); });

  /* =====================================================================
     Device switch
     ===================================================================== */
  var KEY = 'srm-os-device';
  var devBtns = root.querySelectorAll('.mb__dev [data-device]');
  var devCmd = root.querySelector('[data-cmd="device"]');
  function setDevice(dev, save) {
    root.setAttribute('data-device', dev);
    mac.hidden = dev !== 'mac';
    phone.hidden = dev !== 'ios';
    [].forEach.call(devBtns, function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-device') === dev ? 'true' : 'false');
    });
    devCmd.textContent = dev === 'mac' ? 'Switch to iPhone' : 'Switch to Mac';
    if (dev === 'mac') {
      layoutIcons();
      Object.keys(wins).forEach(function (k) { clampWin(wins[k]); });
      var t = topWin();
      setLabel(t);
    } else {
      appName.textContent = 'iPhone';
    }
    if (save) { try { localStorage.setItem(KEY, dev); } catch (e) {} }
    fire('device', dev);
  }
  [].forEach.call(devBtns, function (b) {
    b.addEventListener('click', function () { setDevice(b.getAttribute('data-device'), true); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var other = [].filter.call(devBtns, function (o) { return o !== b; })[0];
        other.focus();
        setDevice(other.getAttribute('data-device'), true);
      }
    });
  });

  /* =====================================================================
     Menu bar: the S menu, theme, Shut Down
     ===================================================================== */
  var logo = root.querySelector('.mb__logo');
  var drop = root.querySelector('.mb__drop');
  var themeCmd = root.querySelector('[data-cmd="theme"]');
  function items() { return [].filter.call(drop.querySelectorAll('[role="menuitem"]'), function (n) { return n.offsetParent; }); }
  function menu(open) {
    drop.hidden = !open;
    logo.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { themeLabel(); var f = items()[0]; if (f) f.focus(); }
  }
  logo.addEventListener('click', function () { menu(drop.hidden); });
  d.addEventListener('pointerdown', function (e) {
    if (!drop.hidden && !e.target.closest('.mb__menu')) menu(false);
  });
  drop.addEventListener('keydown', function (e) {
    var list = items(), i = list.indexOf(d.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); menu(false); logo.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
  });
  logo.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); menu(true); }
  });
  drop.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cmd]');
    if (!b) return;
    menu(false);
    var cmd = b.getAttribute('data-cmd');
    if (cmd === 'about') openApp('readme');
    if (cmd === 'tour') tour.start(true);
    if (cmd === 'device') setDevice(root.getAttribute('data-device') === 'mac' ? 'ios' : 'mac', true);
    if (cmd === 'theme') toggleTheme();
    if (cmd === 'shutdown') shutdown();
  });

  function isDark() {
    var t = d.documentElement.getAttribute('data-theme');
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function themeLabel() { themeCmd.textContent = isDark() ? 'Light Appearance' : 'Dark Appearance'; }
  function toggleTheme() {
    var next = isDark() ? 'light' : 'dark';
    d.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('srm-theme', next); } catch (e) {}
  }

  function shutdown() {
    var back = d.activeElement;
    var dlg = el('div', 'osdlg');
    dlg.setAttribute('role', 'alertdialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-labelledby', 'osdlg-t');
    dlg.innerHTML = '<div class="osdlg__box"><div class="osdlg__in">' +
      '<span class="osdlg__mark">' + logo.innerHTML + '</span>' +
      '<h2 id="osdlg-t">Shut down this computer?</h2>' +
      '<p>You’ll go back to the Projects page.</p>' +
      '<div class="osdlg__btns"><button type="button" data-no>Cancel</button>' +
      '<button type="button" class="is-primary" data-yes>Shut Down</button></div></div></div>';
    root.appendChild(dlg);
    var yes = dlg.querySelector('[data-yes]'), no = dlg.querySelector('[data-no]');
    yes.focus();
    function close() { dlg.remove(); if (back && back.focus) back.focus(); }
    no.addEventListener('click', close);
    dlg.addEventListener('pointerdown', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { e.preventDefault(); (d.activeElement === yes ? no : yes).focus(); }
    });
    yes.addEventListener('click', function () {
      dlg.remove();
      try { sessionStorage.removeItem('srm-reveal-origin'); } catch (e) {}
      var off = el('div', 'osoff', '<span>Shutting down</span>');
      d.body.appendChild(off);
      requestAnimationFrame(function () { off.classList.add('is-on'); });
      setTimeout(function () { location.href = 'projects.html'; }, reduce ? 0 : 900);
    });
  }

  /* =====================================================================
     Tutorial: one tip at a time, placed beside what it describes, with a
     ring around it.  No scrim -- the computer stays usable underneath.
     ===================================================================== */
  var tour = (function () {
    var TKEY = 'srm-os-tour';
    var STEPS = {
      mac: [
        ['.mb__navs', '.mb__logo', 'This is the site’s menu', 'Projects, Workshop, Trails and Contact are up here, like any Mac menu.'],
        ['.mb__logo', null, 'The S menu', 'Open it for About, the theme, and Shut Down, which takes you back to Projects.'],
        ['[data-dock-id="projects"]', null, 'Your projects', 'Projects opens everything as files, grouped by project type. Island’s tools are inside the Island folder.'],
        ['.mac__dock', null, 'The Dock', 'AirMouse, Racing Trainer, Island and Sprite Vault are here. Click once to open one, and drag windows by their title bar.'],
        ['.isl', null, 'The notch is Island', 'Hover or click the notch to open it. Use Search or Ask for tools and typed commands.'],
        ['.mb__dev', null, 'Mac or iPhone', 'Switch devices here. Each app lives on the device it was built for.']
      ]
    };
    var card = null, ring = null, steps = [], i = 0;
    function visible(sel) {
      var n = sel && d.querySelector(sel);
      if (!n) return null;
      var r = n.getBoundingClientRect();
      return r.width && r.height ? n : null;
    }
    function place() {
      if (!card) return;
      var s = steps[i];
      var n = visible(s[0]) || visible(s[1]);
      if (!n) { next(); return; }
      var r = n.getBoundingClientRect(), pad = 4;
      ring.style.left = (r.left - pad) + 'px'; ring.style.top = (r.top - pad) + 'px';
      ring.style.width = (r.width + pad * 2) + 'px'; ring.style.height = (r.height + pad * 2) + 'px';
      var cw = card.offsetWidth, ch = card.offsetHeight, gap = 14;
      var top = r.bottom + gap;
      if (top + ch > innerHeight - 8) top = r.top - ch - gap;
      var left = Math.max(10, Math.min(innerWidth - cw - 10, r.left + r.width / 2 - cw / 2));
      // beside it instead: asked for (the desktop icons), or no room above
      if (s[4] === 'left' || top < 8) { top = Math.max(40, r.top); left = Math.max(10, r.left - cw - gap); }
      card.style.left = left + 'px';
      card.style.top = top + 'px';
    }
    function show() {
      var s = steps[i];
      card.innerHTML = '<div class="tour__in"><span class="tour__step">Tutorial · ' + (i + 1) + ' of ' + steps.length + '</span>' +
        '<h3>' + esc(s[2]) + '</h3><p>' + esc(s[3]) + '</p>' +
        '<div class="tour__btns"><button type="button" class="tour__skip">Skip tutorial</button>' +
        '<button type="button" class="tour__next">' + (i === steps.length - 1 ? 'Done' : 'Next') + '</button></div></div>';
      place();
      if (card) card.querySelector(".tour__next").focus({ preventScroll: true });
    }
    function next() {
      i++;
      if (i >= steps.length) { end(); return; }
      show();
    }
    function end() {
      if (card) { card.remove(); ring.remove(); }
      card = ring = null;
      try { localStorage.setItem(TKEY, '1'); } catch (e) {}
      removeEventListener('resize', place);
    }
    function start(force) {
      if (!force) { try { if (localStorage.getItem(TKEY)) return; } catch (e) {} }
      if (card) end();
      steps = STEPS[root.getAttribute('data-device')] || STEPS.mac;
      i = 0;
      ring = el('div', 'tour__ring');
      card = el('div', 'tour');
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', 'Tutorial');
      d.body.appendChild(ring);
      d.body.appendChild(card);
      card.addEventListener('click', function (e) {
        if (e.target.closest(".tour__skip")) end();
        else if (e.target.closest(".tour__next")) next();
      });
      card.addEventListener('keydown', function (e) { if (e.key === 'Escape') end(); });
      addEventListener('resize', place);
      show();
    }
    root.addEventListener('os:device', function () { if (card) { end(); start(true); } });
    return { start: start, end: end };
  })();

  /* =====================================================================
     Start
     ===================================================================== */
  var start = (location.hash === '#iphone' && 'ios') || (location.hash === '#mac' && 'mac');
  if (!start) { try { start = localStorage.getItem(KEY); } catch (e) {} }
  if (root.dataset.skin === 'xp' && location.hash !== '#iphone') start = 'mac';
  if (start !== 'mac' && start !== 'ios') start = narrow.matches ? 'ios' : 'mac';
  setDevice(start);
  // on the XP desktop, Clippy gives the tour instead (assets/js/xp.js)
  if (root.getAttribute('data-skin') !== 'xp') setTimeout(function () { tour.start(false); }, reduce ? 0 : 700);

  var rz;
  addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      tick();
      if (mac.hidden) return;
      layoutIcons();
      Object.keys(wins).forEach(function (k) {
        if (wins[k].el.hasAttribute('data-max')) maximize(k, true); else clampWin(wins[k]);
      });
    }, 80);
  });

  /* ---------- API for the live AirMouse (and anything else) ---------- */
  window.SRMOS = {
    root: root,
    apps: APPS, categories: DATA.tree.children,
    device: function () { return root.getAttribute('data-device'); },
    setDevice: function (dev) { setDevice(dev, true); },
    open: openApp,
    close: function (id) { if (id === phoneId) phoneClose(); else winClose(id); },
    minimize: minimize,
    maximize: maximize,
    focus: focusWin, front: topWin,
    tour: tour
  };
})();
