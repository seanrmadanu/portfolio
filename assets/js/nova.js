/* Nova teaser. A grid of characters forms a sphere (Nova) and rearranges into
   the thing asked for. Three scenes loop; the buttons jump to one.
   Each scene is something the Mac app does: open an app, set a timed reminder,
   answer from the Local brain. Shapes are drawn small on a hidden canvas and
   read back as brightness, so adding a scene means adding a drawing.          */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RAMP = ' .:-=+*#%@';
  const NOISE = '<>/\\|+=*#%$&?01';
  const CELL_W = 9, CELL_H = 12, SUB = 3;          // SUB = hidden-canvas pixels per 3 css px
  const TAU = Math.PI * 2;
  const START = 14 * 60 + 14, SIX = 18 * 60;

  const SCENES = {
    open: { say: 'Hey Nova, open Spotify.', reply: 'Spotify is open.', meta: 'Mac apps', hold: 4200 },
    remind: { say: 'Hey Nova, remind me to call Mom at 6.', reply: 'Okay, I’ll remind you at 6.', meta: 'Reminders · Today, 6:00 PM', hold: 2200, ring: 5600 },
    offline: { say: 'Hey Nova, how long do I boil an egg?', reply: 'About seven minutes for a jammy yolk, or eleven for a firm one.', meta: 'Wi-Fi off · Runs on this Mac', hold: 7000 }
  };
  const ORDER = Object.keys(SCENES);
  const LABEL = { idle: 'Say “Hey Nova”', hear: 'Listening…', think: 'Thinking…', act: 'Speaking…', ring: '6:00 PM · Call Mom' };
  const IDLE = 1100, WORD = 230, AFTER = 500, THINK = 1000;

  /* ---- drawings: unit space, -1..1, y down. W is ink, HOT is the accent. ---- */
  const W = a => 'rgba(255,255,255,' + a + ')', HOT = '#00f';
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function orb(c, t, loud) {
    const R = .7, lx = Math.cos(t * .9) * .34, ly = -.26 + Math.sin(t * .7) * .14;
    const g = c.createRadialGradient(lx, ly, .02, lx * .3, ly * .3, R * 1.25);
    g.addColorStop(0, W(1)); g.addColorStop(.35, W(.62)); g.addColorStop(.8, W(.2)); g.addColorStop(1, W(.1));
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = i / 90 * TAU;
      const r = R + loud * .075 * (Math.sin(a * 5 + t * 9) + Math.sin(a * 8 - t * 13) * .7);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fill();
    if (loud) for (let i = 0; i < 2; i++) {
      const k = (t * .55 + i / 2) % 1;
      c.strokeStyle = W(.4 * (1 - k)); c.lineWidth = .035;
      circle(c, 0, 0, .82 + k * .5); c.stroke();
    }
  }
  function thinking(c, t) {
    c.save(); c.scale(.8, .8); orb(c, t * 2.4, 0); c.restore();
    c.fillStyle = HOT;
    for (let i = 0; i < 3; i++) { const a = t * 4 + i * .42; circle(c, Math.cos(a) * .84, Math.sin(a) * .84, .07); c.fill(); }
  }
  function appWindow(c) {
    c.fillStyle = W(.1); c.fillRect(-1.02, -.74, 2.04, 1.48);
    c.fillStyle = W(.42); c.fillRect(-1.02, -.74, 2.04, .22);
    c.strokeStyle = W(.8); c.lineWidth = .045; c.strokeRect(-1.02, -.74, 2.04, 1.48);
    c.fillStyle = W(1); [-.88, -.74, -.6].forEach(x => { circle(c, x, -.63, .05); c.fill(); });
    c.fillStyle = c.strokeStyle = HOT; c.lineWidth = .085;
    c.beginPath(); c.moveTo(-.2, .4); c.lineTo(-.2, -.26); c.lineTo(.36, -.38); c.lineTo(.36, .28); c.stroke();
    c.lineWidth = .15; c.beginPath(); c.moveTo(-.2, -.2); c.lineTo(.36, -.32); c.stroke();
    [[-.32, .42], [.24, .3]].forEach(p => { c.beginPath(); c.ellipse(p[0], p[1], .16, .12, -.3, 0, TAU); c.fill(); });
  }
  function clockFace(c, m) {
    c.fillStyle = W(.09); circle(c, 0, 0, .86); c.fill();
    c.strokeStyle = W(.85); c.lineWidth = .07; circle(c, 0, 0, .88); c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, r = i % 3 ? .7 : .62;
      c.lineWidth = i % 3 ? .04 : .07; c.beginPath();
      c.moveTo(Math.sin(a) * r, -Math.cos(a) * r); c.lineTo(Math.sin(a) * .77, -Math.cos(a) * .77); c.stroke();
    }
    c.lineCap = 'round';
    const hand = (a, r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); c.stroke(); };
    hand(m / 60 * TAU, .6, .06, W(1));
    hand(m / 720 * TAU, .42, .1, HOT);
    c.lineCap = 'butt';
  }
  function bell(c, t) {
    const swing = Math.sin(t * 15) * .2 * (Math.sin(t * 2.2) > -.35 ? 1 : 0);
    c.save(); c.translate(0, -.72); c.rotate(swing); c.translate(0, .72);
    c.fillStyle = W(.8);
    c.beginPath(); c.moveTo(-.68, .44); c.quadraticCurveTo(-.46, .28, -.46, -.1);
    c.bezierCurveTo(-.46, -.82, .46, -.82, .46, -.1); c.quadraticCurveTo(.46, .28, .68, .44); c.closePath(); c.fill();
    circle(c, 0, -.7, .09); c.fill();
    c.fillStyle = HOT; circle(c, -swing * .8, .6, .14); c.fill();
    c.restore();
    c.strokeStyle = W(.45); c.lineWidth = .05;
    if (swing) [0, Math.PI].forEach(a => [.86, 1.02].forEach(r => { c.beginPath(); c.arc(0, -.15, r, a - .42, a + .42); c.stroke(); }));
  }
  function wifi(c, t) {
    c.strokeStyle = W(.55); c.lineWidth = .14;
    [.38, .74, 1.1].forEach(r => { c.beginPath(); c.arc(0, .55, r, -Math.PI * .75, -Math.PI * .25); c.stroke(); });
    c.fillStyle = W(.55); circle(c, 0, .52, .11); c.fill();
    const k = Math.min(1, Math.max(0, (t - .5) / .35));
    if (k) {
      const line = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-.72, -.72); c.lineTo(-.72 + 1.44 * k, -.72 + 1.44 * k); c.stroke(); };
      line(.3, '#000'); line(.12, HOT);
    }
  }
  function egg(c, t) {
    const path = s => { c.beginPath(); c.moveTo(0, -.86 * s); c.bezierCurveTo(.44 * s, -.86 * s, .68 * s, -.1 * s, .68 * s, .2 * s);
      c.bezierCurveTo(.68 * s, .98 * s, -.68 * s, .98 * s, -.68 * s, .2 * s); c.bezierCurveTo(-.68 * s, -.1 * s, -.44 * s, -.86 * s, 0, -.86 * s); };
    c.fillStyle = W(.95); path(1); c.fill();
    c.fillStyle = '#000'; circle(c, 0, .2, .39); c.fill();
    c.fillStyle = HOT; circle(c, 0, .2, .34); c.fill();
    c.fillStyle = W(1); circle(c, -.12 + Math.sin(t) * .02, .08, .06); c.fill();
  }

  document.querySelectorAll('.nova').forEach(root => {
    const $ = s => root.querySelector(s);
    const canvas = $('canvas'), g = canvas.getContext('2d');
    const small = document.createElement('canvas'), sc = small.getContext('2d', { willReadFrequently: true });
    const said = $('.nova__said'), reply = $('.nova__reply'), meta = $('.nova__meta'), status = $('.nova__status');
    const cues = [...root.querySelectorAll('[data-cue]')], pause = $('.nova__pause'), live = $('[aria-live]');
    let cols = 0, rows = 0, now = new Float32Array(0), hot = new Uint8Array(0), ink = '#fff', accent = '#66f';
    let scene = 'open', step = 'idle', t = 0, stepAt = 0, at = 0, total = 1, plan = [], paused = false, seen = false, last = 0;

    function colours() {
      const s = getComputedStyle(root);
      ink = s.getPropertyValue('--ink').trim() || '#fff'; accent = s.getPropertyValue('--accent').trim() || '#66f';
    }
    function size() {
      const box = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (!box.width) return;
      canvas.width = Math.round(box.width * d); canvas.height = Math.round(box.height * d);
      g.setTransform(d, 0, 0, d, 0, 0);
      cols = Math.floor(box.width / CELL_W); rows = Math.floor(box.height / CELL_H);
      small.width = cols * SUB; small.height = rows * SUB * CELL_H / CELL_W;
      now = new Float32Array(cols * rows); hot = new Uint8Array(cols * rows);
      paint(true);
    }

    function shape() {
      const s = t - stepAt;
      if (step === 'idle') return orb(sc, t, 0);
      if (step === 'hear') return orb(sc, t, 1);
      if (step === 'think') return thinking(sc, t);
      if (scene === 'open') return appWindow(sc);
      if (scene === 'offline') return s < 2.2 && !still ? wifi(sc, s) : egg(sc, t);
      if (step === 'act') return clockFace(sc, START);
      const k = Math.min(1, s / 1.7);
      return k < 1 && !still ? clockFace(sc, START + (SIX - START) * k * k * (3 - 2 * k)) : bell(sc, t);
    }

    function paint(instant) {
      if (!cols) return;
      const w = small.width, h = small.height, u = Math.min(w / 2.5, h / 2.2);
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.fillStyle = '#000'; sc.fillRect(0, 0, w, h);
      sc.setTransform(u, 0, 0, u, w / 2, h / 2);
      shape();
      const px = sc.getImageData(0, 0, w, h).data, subH = h / rows, n = SUB * subH;
      const box = canvas.getBoundingClientRect();
      const ox = (box.width - cols * CELL_W) / 2, oy = (box.height - rows * CELL_H) / 2;
      g.clearRect(0, 0, box.width, box.height);
      g.font = '600 12px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
      g.textBaseline = 'top';
      const marks = [];
      g.fillStyle = ink;
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        let white = 0, blue = 0;
        for (let b = 0; b < subH; b++) for (let a = 0; a < SUB; a++) {
          const p = ((y * subH + b) * w + x * SUB + a) * 4;
          white += px[p]; blue += px[p + 2];
        }
        const target = blue / n / 255, gap = target - now[i];
        if (target > .12) hot[i] = blue > white * 1.8 ? 1 : 0;
        now[i] = instant ? target : now[i] + gap * (.12 + Math.random() * .3);
        const v = now[i];
        if (v < .07) continue;
        const ch = !instant && Math.abs(gap) > .22 ? NOISE[Math.random() * NOISE.length | 0] : RAMP[Math.min(9, Math.ceil(v * 9))];
        if (hot[i]) { marks.push(ch, x, y); continue; }
        g.globalAlpha = .35 + v * .65;
        g.fillText(ch, ox + x * CELL_W, oy + y * CELL_H);
      }
      g.globalAlpha = 1; g.fillStyle = accent;
      for (let i = 0; i < marks.length; i += 3) g.fillText(marks[i], ox + marks[i + 1] * CELL_W, oy + marks[i + 2] * CELL_H);
    }

    const go = s => { step = s; stepAt = t; root.dataset.step = s; if (status) status.textContent = LABEL[s]; };
    /* A scene is a list of [time, action], so pausing is just not counting. */
    function load(name) {
      const s = SCENES[name], words = s.say.split(' ');
      scene = name; go('idle'); said.textContent = '\u00a0';
      if (reply) { reply.textContent = s.reply; meta.textContent = s.meta; }
      plan = [[IDLE, () => go('hear')]];
      words.forEach((_, i) => plan.push([IDLE + 300 + i * WORD, () => { said.textContent = words.slice(0, i + 1).join(' '); }]));
      let end = IDLE + 300 + words.length * WORD + AFTER;
      plan.push([end, () => go('think')], [end += THINK, () => go('act')]);
      end += s.hold;
      if (s.ring) { plan.push([end, () => go('ring')]); end += s.ring; }
      total = end; at = 0;
      cues.forEach(c => { c.setAttribute('aria-pressed', c.dataset.cue === name); c.style.setProperty('--p', 0); });
      if (still) { plan.forEach(p => p[1]()); plan = []; progress(1); paint(true); }
    }
    function progress(p) { cues.forEach(c => { if (c.dataset.cue === scene) c.style.setProperty('--p', p); }); }
    function hold(on) {
      paused = on;
      if (pause) { pause.textContent = on ? 'Play' : 'Pause'; pause.setAttribute('aria-label', (on ? 'Play' : 'Pause') + ' the Nova demo'); }
    }
    cues.forEach(c => c.addEventListener('click', () => {
      hold(false); load(c.dataset.cue);
      live.textContent = 'You: ' + SCENES[scene].say + ' Nova: ' + SCENES[scene].reply;
    }));
    if (pause) { pause.hidden = still; pause.addEventListener('click', () => hold(!paused)); }

    colours();
    new MutationObserver(() => { colours(); paint(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(canvas);
    load('open');
    if (still) return;
    requestAnimationFrame(function frame(ms) {
      requestAnimationFrame(frame);
      const dt = ms - last;
      if (dt < 40) return;                         // about 24 frames a second
      last = ms;
      if (paused || !seen) return;
      const d = Math.min(dt, 700);       // slow machine: skip frames, keep time
      t += d / 1000; at += d;
      while (plan.length && plan[0][0] <= at) plan.shift()[1]();
      progress(Math.min(1, at / total));
      paint(false);
      if (at >= total) load(ORDER[(ORDER.indexOf(scene) + 1) % ORDER.length]);
    });
  });
})();
