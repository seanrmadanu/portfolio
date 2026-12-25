/* =============================================================
   owl.js — impact-frame owl

   A procedural sketch renderer. The owl is authored once as a
   skeleton of polylines; every frame those lines are re-drawn with
   seeded per-frame jitter ("boil"), so the ink crawls the way
   hand-inked animation does instead of tweening smoothly.

   Plays on a fixed low frame rate (12fps by default, 10 during a
   burst) because the chunkiness is the style, not a shortcut.

   Public API
     var owl = Owl.mount(el, opts);
     owl.setState('idle' | 'think' | 'speak' | 'sleep' | 'alert');
     owl.burst();            // impact-frame hit, returns to base state
     owl.blink();
     owl.say(ms);            // talk for a stretch, then settle
     owl.look(x, y);         // -1..1, turns the head toward a point
     owl.setView('full' | 'bust');
     owl.colors(ink, bg);
     owl.destroy();

   opts: { ink, bg, fps, scale, plate, reduced, pupils, state,
           view: 'full' | 'bust' }   bust = head and shoulders, for
                                      avatar-sized mounts
   ============================================================= */
(function (w) {
  'use strict';

  var PI = Math.PI, TAU = PI * 2;

  /* ---------- seeded randomness -------------------------------------
     hash() is a cheap deterministic scrambler. boil() is the one that
     matters: integer frame in, a stable value out, with NO smoothing
     between frames. That hard step per frame is what reads as ink. */
  function hash(x) {
    x = Math.sin(x * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function boil(seed, frame) { return hash(seed * 1.37 + frame * 7.77) * 2 - 1; }

  /* smooth noise, for drifts that should NOT step: breathing, pupil
     wander, the slow lean of the body. */
  function wave(seed, t) {
    var i = Math.floor(t), f = t - i,
        a = hash(seed + i), b = hash(seed + i + 1),
        u = f * f * (3 - 2 * f);
    return (a + (b - a) * u) * 2 - 1;
  }

  /* ---------- geometry ---------------------------------------------- */
  function cr(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
             (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
             (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
             (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
             (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }

  /* catmull-rom resample: turns a sparse skeleton into a dense, smooth
     run of points so the taper has something to grade along. */
  function smooth(pts, step) {
    if (pts.length < 3) return pts.slice();
    var out = [], i, j, n, d, p0, p1, p2, p3;
    for (i = 0; i < pts.length - 1; i++) {
      p0 = pts[i ? i - 1 : 0]; p1 = pts[i]; p2 = pts[i + 1];
      p3 = pts[i + 2] || pts[i + 1];
      d = Math.sqrt((p2[0] - p1[0]) * (p2[0] - p1[0]) + (p2[1] - p1[1]) * (p2[1] - p1[1]));
      n = Math.max(2, Math.round(d / (step || 7)));
      for (j = 0; j < n; j++) out.push(cr(p0, p1, p2, p3, j / n));
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  }

  /* rotate about a pivot, then scale, then translate */
  function tf(pts, o) {
    var cx = o.cx || 0, cy = o.cy || 0, a = o.a || 0,
        sx = o.sx == null ? 1 : o.sx, sy = o.sy == null ? 1 : o.sy,
        dx = o.dx || 0, dy = o.dy || 0,
        c = Math.cos(a), s = Math.sin(a), out = [], i, x, y;
    for (i = 0; i < pts.length; i++) {
      x = (pts[i][0] - cx) * sx; y = (pts[i][1] - cy) * sy;
      out.push([cx + x * c - y * s + dx, cy + x * s + y * c + dy]);
    }
    return out;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  /* the content box of an element: what is left after border and padding.
     getBoundingClientRect() includes the border, so a bordered but empty
     container reads as 2px tall and never gets sized. */
  function inner(el) {
    var cs = w.getComputedStyle(el),
        pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0,
        pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    return { x: pl, y: pt,
             w: Math.max(0, el.clientWidth - pl - pr),
             h: Math.max(0, el.clientHeight - pt - pb) };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* interpolate between two guide polylines — how feather families and
     hatching get their density without hand-placing every stroke. */
  function band(a, b, n, t0, t1, cut) {
    var out = [], i, j, t, k, pa, pb, line, len;
    len = Math.min(a.length, b.length);
    for (i = 0; i < n; i++) {
      t = n === 1 ? 0.5 : i / (n - 1);
      t = lerp(t0 == null ? 0 : t0, t1 == null ? 1 : t1, t);
      line = [];
      for (j = 0; j < len; j++) {
        pa = a[j]; pb = b[j];
        line.push([lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t)]);
      }
      if (cut) {
        k = Math.max(2, Math.round(line.length * cut[0]));
        line = line.slice(Math.round(line.length * cut[1]),
                          Math.round(line.length * cut[1]) + k);
      }
      if (line.length > 1) out.push(line);
    }
    return out;
  }

  /* radial impact spikes — the ring of speed lines on a hit */
  function spikes(cx, cy, r0, r1, n, seed, frame) {
    var out = [], i, a, k0, k1;
    for (i = 0; i < n; i++) {
      a = (i / n) * TAU + boil(seed + i * 2.1, frame) * 0.07;
      k0 = r0 * (0.80 + hash(seed + i * 3.3) * 0.55);
      k1 = r1 * (0.45 + hash(seed + i * 7.7) * 1.05);
      out.push([[cx + Math.cos(a) * k0, cy + Math.sin(a) * k0],
                [cx + Math.cos(a) * k1, cy + Math.sin(a) * k1]]);
    }
    return out;
  }

  /* ---------- the sketch stroke --------------------------------------
     Every visible line goes through here. Two things sell it:
     multiple offset passes (a pen going over its own line) and a width
     profile that thins at both ends with a bulge off-centre. */
  function tapered(ctx, pts, width, alpha, taper, seed, frame) {
    var s = smooth(pts, 6), i, t, prof, n = s.length - 1;
    if (n < 1) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (i = 1; i <= n; i++) {
      t = i / n;
      if (taper) {
        prof = Math.sin(PI * Math.pow(t, 0.72)) * 0.72 + 0.36;
        /* a little grit along the length so the line is not uniform */
        prof *= 1 + boil(seed + i * 0.31, frame) * 0.16;
      } else {
        prof = 1;
      }
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(0.35, width * prof);
      ctx.beginPath();
      ctx.moveTo(s[i - 1][0], s[i - 1][1]);
      ctx.lineTo(s[i][0], s[i][1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function sketch(ctx, pts, o) {
    o = o || {};
    var passes = o.passes == null ? 2 : o.passes,
        width = o.w == null ? 3 : o.w,
        jit = o.jit == null ? 2.4 : o.jit,
        seed = o.seed || 0,
        frame = o.frame || 0,
        alpha = o.alpha == null ? 1 : o.alpha,
        taper = o.taper == null ? 1 : o.taper,
        spread = o.spread == null ? jit * 0.7 : o.spread,
        p, i, q, sp, drift;

    for (p = 0; p < passes; p++) {
      sp = seed + p * 97.3;
      q = [];
      /* whole-stroke offset, so a repeat pass sits beside the first one
         rather than on top of it. The bundle shape is stable; only the
         boil on top of it changes frame to frame. */
      drift = [(hash(sp + 11) * 2 - 1) * spread + boil(sp + 11, frame) * jit * 0.45,
               (hash(sp + 23) * 2 - 1) * spread + boil(sp + 23, frame) * jit * 0.45];
      for (i = 0; i < pts.length; i++) {
        q.push([pts[i][0] + drift[0] + boil(sp + i * 3.1, frame) * jit,
                pts[i][1] + drift[1] + boil(sp + i * 3.1 + 50, frame) * jit]);
      }
      tapered(ctx, q, width * (1 - p * 0.22), alpha * (p ? 0.5 : 1), taper, sp, frame);
    }
  }

  function fillShape(ctx, pts, o) {
    o = o || {};
    var jit = o.jit == null ? 1.6 : o.jit, seed = o.seed || 0,
        frame = o.frame || 0, q = [], i, s;
    for (i = 0; i < pts.length; i++) {
      q.push([pts[i][0] + boil(seed + i * 3.1, frame) * jit,
              pts[i][1] + boil(seed + i * 3.1 + 50, frame) * jit]);
    }
    s = smooth(q, 7);
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.beginPath();
    ctx.moveTo(s[0][0], s[0][1]);
    for (i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /* =================================================================
     THE OWL

     Authored in a 1000 x 1400 box, traced from the reference sketch:
     a 3/4 pose leaning left, head turned to camera, the wing running
     as one long diagonal into a point at lower left, ink dripping off
     every bottom edge.

     Everything here is a skeleton -- sparse points that smooth() fills
     in and sketch() roughens. The head group rotates about the neck so
     a tilt carries the tufts, brow, eyes and beak together.
     ================================================================= */
  var W = 1000, H = 1400, NECK = [516, 446], WK = 1.55, HEAD_K = 1.1;

  /* what part of the 1000 x 1400 box the canvas shows */
  var VIEWS = {
    full: [0, 0, 1000, 1400],
    bust: [240, 64, 620, 620]
  };

  var A = {
    crown: [
      [[372,404],[350,334],[366,266],[414,218],[484,194]],
      [[446,204],[528,186],[610,196],[672,230]],
      [[648,218],[700,262],[716,328],[704,394]]
    ],
    forehead: [
      [[436,240],[478,226],[528,222]],
      [[556,224],[598,230],[636,250]],
      [[414,262],[446,250],[470,246]],
      [[500,210],[540,206],[576,212]]
    ],

    tuftL: [
      [[412,236],[376,214],[340,196],[302,182]],
      [[420,226],[386,198],[352,172],[318,152]],
      [[402,250],[366,234],[330,224],[296,218]],
      [[430,220],[400,186],[372,160],[344,140]],
      [[396,262],[364,256],[332,254]]
    ],
    tuftR: [
      [[642,232],[682,196],[724,164],[778,134]],
      [[656,244],[700,206],[742,176],[796,150]],
      [[628,226],[662,186],[700,154],[744,124]],
      [[668,258],[712,226],[754,200],[800,182]],
      [[612,222],[640,180],[672,144],[704,112]]
    ],
    /* the long back-of-head line falling from the right tuft */
    sweepR: [
      [[778,146],[798,214],[804,300],[788,396],[760,492]],
      [[762,168],[782,240],[786,326],[770,414]],
      [[790,180],[808,256],[808,340],[790,430]],
      [[748,186],[766,246],[770,310]]
    ],

    discL: [[446,246],[404,280],[386,330],[398,382],[434,416]],
    discR: [[604,256],[644,290],[662,342],[650,396],[612,430]],
    discB: [[434,416],[472,438],[516,448],[562,444],[612,430]],

    browL:  [[382,280],[428,288],[474,306],[510,336]],
    browR:  [[510,336],[550,308],[598,294],[650,298]],
    browL2: [[390,298],[434,306],[476,322],[506,350]],
    browR2: [[506,350],[546,324],[594,312],[642,316]],

    bridge: [[512,316],[512,356]],
    beak:   [[498,356],[503,390],[511,420],[519,390],[525,356]],

    ruff:     [[392,430],[442,454],[502,464],[562,460],[622,442],[668,410]],
    shoulder: [[296,560],[340,492],[412,462],[502,454],[600,448],[682,472],[742,524],[768,604]],
    bodyR:    [[766,560],[778,650],[770,750],[748,850],[710,930],[668,982]],
    wingOut:  [[300,542],[262,642],[228,762],[196,892],[172,1010],[158,1130]],
    bottom:   [[158,1130],[222,1082],[302,1032],[392,992],[482,964],[582,954],[668,964]],

    /* guides for the long wing feathers -- band() fills between them */
    featherA: [[704,520],[604,562],[484,624],[372,724],[282,862],[212,1010],[170,1112]],
    featherB: [[724,860],[644,900],[544,932],[434,962],[334,1002],[244,1062],[172,1122]],

    /* the big looping scribbles across the back */
    loops: [
      [[556,560],[500,640],[470,744],[490,810],[536,776],[552,680],[600,600]],
      [[640,600],[590,700],[570,800],[600,850],[640,800],[650,700]],
      [[440,640],[386,740],[360,860],[392,900],[430,850],[444,740]],
      [[360,600],[316,700],[290,820],[312,880]]
    ],

    breastA: [[612,474],[650,560],[668,660],[668,760],[648,860]],
    breastB: [[724,494],[752,584],[758,684],[746,784],[716,884]],

    /* solid ink -- where the strokes were dense enough to merge. Each
       mass is two guides and a stroke count; thick strokes between
       them overlap into a streaky solid with ragged ends. */
    masses: [
      { a: [[384,516],[356,600],[326,700],[298,806]],
        b: [[322,546],[300,630],[280,720],[264,810]], n: 9, w: 9 },
      { a: [[408,872],[388,920],[368,964]],
        b: [[356,882],[338,926],[322,966]], n: 5, w: 7 },
      { a: [[652,466],[690,476],[728,504]],
        b: [[642,494],[680,508],[712,532]], n: 4, w: 6 }
    ],
    /* dark strokes that cut back into the solid ink */
    cuts: [
      [[388,546],[352,642],[314,762]],
      [[364,578],[330,680],[298,790]],
      [[376,884],[350,940]]
    ],

    /* x, y, length -- the ink running off the bottom edges */
    drips: [[164,1120,240],[184,1100,170],[206,1086,268],[232,1070,130],
            [300,1030,196],[352,1006,104],
            [476,962,300],[500,958,214],[560,952,116],
            [650,960,256],[676,950,186],[700,930,318],[724,900,146],
            [748,840,226],[764,760,176]],

    eyeL: { c: [444, 318], rx: 50, ry: 29, rot:  0.26 },
    eyeR: { c: [584, 332], rx: 54, ry: 30, rot: -0.30 }
  };

  /* an almond with sharpened corners -- the leaf shape of an owl's eye */
  function almond(cx, cy, rx, ry, rot, n) {
    var pts = [], i, t, x, y, c = Math.cos(rot), s = Math.sin(rot);
    n = n || 30;
    for (i = 0; i <= n; i++) {
      t = i / n * TAU;
      x = Math.cos(t) * rx;
      y = Math.sin(t) * ry * (0.52 + 0.48 * Math.abs(Math.sin(t)));
      pts.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    return pts;
  }

  function ellipse(cx, cy, rx, ry, n) {
    var pts = [], i, t;
    n = n || 20;
    for (i = 0; i <= n; i++) { t = i / n * TAU; pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
    return pts;
  }

  /* short radial feather ticks around the facial disc */
  function radials(cx, cy, r0, r1, a0, a1, n, seed) {
    var out = [], i, a, k;
    for (i = 0; i < n; i++) {
      a = lerp(a0, a1, n === 1 ? 0.5 : i / (n - 1));
      k = 0.75 + hash(seed + i * 5.1) * 0.5;
      out.push([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0],
                [cx + Math.cos(a) * r1 * k, cy + Math.sin(a) * r1 * k]]);
    }
    return out;
  }

  function dripLine(x, y, len, seed, frame, pull) {
    var n = 6, out = [], i, t;
    for (i = 0; i <= n; i++) {
      t = i / n;
      out.push([x + wave(seed, t * 2.2) * 6 * t + boil(seed + i, frame) * 1.1,
                y + len * t * (1 + pull * t)]);
    }
    return out;
  }

  /* -------------------------------------------------------------------
     build(pose) -> flat list of draw jobs.
     Each job is {k:'s'|'f', p:points, w, passes, jit, spread, alpha,
     taper, seed, dark}. 'f' fills, 's' strokes; dark draws in paper.
     ------------------------------------------------------------------- */
  function build(pose, frame) {
    var out = [], i, j, g, e, pts, headT, bodyT,
        puff = pose.puff || 0,
        jitB = 2.2 + puff * 3.4;

    function push(p, o) {
      o = o || {};
      out.push({ k: o.fill ? 'f' : 's', p: p, w: (o.w == null ? 3 : o.w) * WK,
                 passes: o.passes == null ? 2 : o.passes,
                 jit: o.jit == null ? jitB : o.jit,
                 spread: o.spread,
                 alpha: o.alpha == null ? 1 : o.alpha,
                 taper: o.taper == null ? 1 : o.taper,
                 seed: o.seed || 0, dark: !!o.dark });
    }

    headT = { cx: NECK[0], cy: NECK[1], a: pose.headA || 0,
              sx: HEAD_K * (1 + puff * 0.03), sy: HEAD_K * (1 + puff * 0.03),
              dx: pose.headX || 0, dy: pose.headY || 0 };
    bodyT = { cx: 460, cy: 1000, a: pose.lean || 0, dx: 0, dy: pose.breathe || 0,
              sx: 1 + puff * 0.015, sy: 1 + puff * 0.015 };

    function hp(p) { return tf(p, headT); }
    function bp(p) { return tf(p, bodyT); }

    /* ---- solid ink first, everything else draws over it ---- */
    for (i = 0; i < A.masses.length; i++) {
      e = A.masses[i];
      g = band(e.a, e.b, e.n, 0, 1);
      for (j = 0; j < g.length; j++)
        push(bp(g[j]), { w: e.w * (0.75 + hash(240 + i * 17 + j) * 0.5), passes: 1,
                         jit: 3.2, seed: 240 + i * 17 + j });
    }
    for (i = 0; i < A.cuts.length; i++)
      push(bp(A.cuts[i]), { w: 4, passes: 1, dark: 1, seed: 250 + i * 5 });

    /* ---- body contours: bundles, not single lines ---- */
    push(bp(A.shoulder), { w: 5.2, passes: 4, spread: 7, seed: 201 });
    push(bp(A.bodyR),    { w: 4.4, passes: 3, spread: 6, seed: 202 });
    push(bp(A.bottom),   { w: 4.2, passes: 3, spread: 6, seed: 203 });
    push(bp(A.wingOut),  { w: 5.6, passes: 4, spread: 8, seed: 205 });

    /* the long wing feathers, converging on the tip */
    g = band(A.featherA, A.featherB, 15, 0, 1);
    for (i = 0; i < g.length; i++) {
      /* trim each one differently so they don't all start on one line */
      pts = g[i].slice(Math.floor(hash(300 + i * 3) * 2.4));
      push(bp(pts), { w: 3.8 - (i % 3) * 0.5, passes: 2, spread: 3, seed: 300 + i * 13,
                      alpha: 0.82 + hash(310 + i) * 0.18 });
    }

    for (i = 0; i < A.loops.length; i++)
      push(bp(A.loops[i]), { w: 4.4, passes: 2, spread: 4, seed: 380 + i * 11 });

    /* breast hatching, broken into short ticks so it reads as feather */
    g = band(A.breastA, A.breastB, 7, 0, 1);
    for (i = 0; i < g.length; i++) {
      pts = smooth(bp(g[i]), 30);
      for (j = 1; j < pts.length - 1; j += 2) {
        if (hash(540 + i * 7 + j) < 0.3) continue;
        push([pts[j], pts[Math.min(j + 2, pts.length - 1)]],
             { w: 2.8, passes: 1, seed: 600 + i * 31 + j, alpha: 0.88 });
      }
    }

    /* ---- drips ---- */
    for (i = 0; i < A.drips.length; i++) {
      e = A.drips[i];
      push(bp(dripLine(e[0], e[1], e[2] * (0.9 + (pose.drip == null ? 1 : pose.drip) * 0.25),
                       700 + i * 9, frame, pose.dripPull || 0)),
           { w: 2.2 + hash(700 + i * 9) * 2.6, passes: 1, jit: 1.1, seed: 700 + i * 9, alpha: 0.95 });
    }

    /* ---- head ---- */
    for (i = 0; i < A.crown.length; i++)
      push(hp(A.crown[i]), { w: 5, passes: 3, spread: 6, seed: 101 + i * 3 });
    for (i = 0; i < A.forehead.length; i++)
      push(hp(A.forehead[i]), { w: 2.6, passes: 1, seed: 104 + i * 5, alpha: 0.75 });
    for (i = 0; i < A.sweepR.length; i++)
      push(hp(A.sweepR[i]), { w: 2.6, passes: 2, spread: 3, seed: 110 + i * 11, alpha: 0.7 });
    for (i = 0; i < A.tuftL.length; i++)
      push(hp(A.tuftL[i]), { w: 4.8 - i * 0.5, passes: 2, spread: 4, seed: 120 + i * 11 });
    for (i = 0; i < A.tuftR.length; i++)
      push(hp(A.tuftR[i]), { w: 4.8 - i * 0.5, passes: 2, spread: 4, seed: 140 + i * 11 });

    push(hp(A.discL), { w: 3.4, passes: 3, spread: 4, seed: 160 });
    push(hp(A.discR), { w: 3.4, passes: 3, spread: 4, seed: 161 });
    push(hp(A.discB), { w: 3.2, passes: 2, spread: 4, seed: 162 });
    push(hp(A.ruff),  { w: 4.0, passes: 3, spread: 6, seed: 163 });

    /* facial disc ticks, on the outer side of each eye */
    g = radials(A.eyeL.c[0], A.eyeL.c[1], 54, 96, PI * 0.70, PI * 1.42, 8, 170);
    for (i = 0; i < g.length; i++) push(hp(g[i]), { w: 2.4, passes: 1, seed: 170 + i * 3, alpha: 0.8 });
    g = radials(A.eyeR.c[0], A.eyeR.c[1], 56, 100, -PI * 0.46, PI * 0.34, 8, 180);
    for (i = 0; i < g.length; i++) push(hp(g[i]), { w: 2.4, passes: 1, seed: 180 + i * 3, alpha: 0.8 });

    /* ---- eyes ---- */
    [A.eyeL, A.eyeR].forEach(function (eye, idx) {
      var open = clamp(pose.eyeOpen == null ? 1 : pose.eyeOpen, 0, 1.3),
          cx = eye.c[0] + (pose.eyeDX || 0), cy = eye.c[1] + (pose.eyeDY || 0),
          ry = eye.ry * open, sd = 820 + idx * 40, px, py,
          pupil = pose.pupil == null ? 0 : pose.pupil;

      if (open < 0.1) {
        /* shut: a single heavy lid line, the way ink does a blink */
        push(hp([[cx - eye.rx, cy + 3], [cx, cy + 9], [cx + eye.rx, cy + 1]].map(function (q) {
          var c = Math.cos(eye.rot), s = Math.sin(eye.rot), x = q[0] - cx, y = q[1] - cy;
          return [cx + x * c - y * s, cy + x * s + y * c];
        })), { w: 4.2, passes: 2, spread: 2, seed: sd });
        return;
      }
      pts = almond(cx, cy, eye.rx, ry, eye.rot);
      push(hp(pts), { fill: 1, jit: 1.4, seed: sd });
      push(hp(pts), { w: 2.2, passes: 1, taper: 0, seed: sd + 5, alpha: 0.9 });

      /* pupil -- a slit that rides the look direction. Dropped entirely
         for the glowing-white glare of alert and the impact frames. */
      if (pupil > 0.05) {
        px = cx + (pose.pupilX || 0) * eye.rx * 0.36;
        py = cy + (pose.pupilY || 0) * ry * 0.40;
        push(hp(ellipse(px, py, eye.rx * 0.22 * pupil, Math.max(2, ry * 0.66))),
             { fill: 1, dark: 1, jit: 1.0, seed: sd + 11 });
      }
    });

    /* ---- brow: drawn after the eyes so it cuts over them ---- */
    var bd = pose.browDrop || 0;
    function drop(p) {
      return p.map(function (q, i2) {
        var inner = (i2 === p.length - 1 && p === A.browL) || (i2 === 0 && p === A.browR) ||
                    (i2 === p.length - 1 && p === A.browL2) || (i2 === 0 && p === A.browR2);
        return [q[0], q[1] + bd * (inner ? 12 : 4)];
      });
    }
    push(hp(drop(A.browL)),  { w: 7, passes: 3, spread: 4, seed: 190 });
    push(hp(drop(A.browR)),  { w: 7, passes: 3, spread: 4, seed: 191 });
    push(hp(drop(A.browL2)), { w: 4.4, passes: 2, spread: 3, seed: 192, alpha: 0.9 });
    push(hp(drop(A.browR2)), { w: 4.4, passes: 2, spread: 3, seed: 193, alpha: 0.9 });

    /* ---- beak ---- */
    var bo = pose.beakOpen || 0, beak = A.beak.map(function (q, i2) {
      return i2 >= 1 && i2 <= 3 ? [q[0] + (i2 - 2) * bo * 5, q[1] + bo * 34] : q.slice();
    });
    push(hp(beak), { fill: 1, jit: 1.0, seed: 195 });
    push(hp(beak), { w: 2.4, passes: 1, taper: 0, seed: 196 });
    push(hp(A.bridge), { w: 2.8, passes: 1, seed: 197, alpha: 0.8 });
    if (bo > 0.08)
      push(hp([[500, 362 + bo * 4], [511, 372 + bo * 30], [522, 362 + bo * 4]]),
           { fill: 1, dark: 1, jit: 0.8, seed: 198 });

    return out;
  }

  /* =================================================================
     STATES

     Held poses that read at a glance, plus two one-shots. Slow drifts
     use wave() so they glide; anything that should snap uses the
     frame counter directly.
     ================================================================= */
  function statePose(state, f, t, look, pupils) {
    var p = {
      headA: wave(2, t * 0.33) * 0.014,
      headX: wave(3, t * 0.40) * 3,
      headY: 0,
      breathe: wave(1, t * 0.50) * 6,
      lean: wave(5, t * 0.21) * 0.006,
      eyeOpen: 1, pupilX: look[0], pupilY: look[1],
      beakOpen: 0, browDrop: 0, puff: 0, drip: 1, dripPull: 0,
      pupil: pupils ? 1 : 0
    };

    /* owls turn their heads, not their eyes -- look() steers the head */
    p.headA += look[0] * 0.07;
    p.headX += look[0] * 16;
    p.headY += look[1] * 9;
    p.eyeDX = look[0] * 6;
    p.eyeDY = look[1] * 4;

    if (state === 'sleep') {
      p.eyeOpen = 0.04;
      p.headY = 24; p.headA = 0.08 + wave(2, t * 0.2) * 0.012;
      p.breathe = wave(1, t * 0.30) * 10;
      p.browDrop = 0.15;
    } else if (state === 'think') {
      p.headA = -0.17 + wave(2, t * 0.5) * 0.014;
      p.headX = -14; p.headY = -4;
      p.eyeOpen = 0.46;
      p.pupilX = Math.sin(t * 1.35) * 0.78 + look[0] * 0.3;
      /* without pupils the scan has to come from the head */
      p.headA += Math.sin(t * 1.35) * 0.035;
      p.headX += Math.sin(t * 1.35) * 7;
      p.pupilY = -0.28;
      p.browDrop = 0.45;
      p.puff = 0.12 + Math.max(0, Math.sin(t * 2.1)) * 0.10;
    } else if (state === 'speak') {
      /* syllables land on a stepped envelope so the beak moves with
         the frame rate rather than sliding through it */
      var syl = hash(Math.floor(t * 9.5) * 1.7);
      p.beakOpen = syl > 0.40 ? 0.26 + syl * 0.74 : 0.02;
      p.headY = Math.sin(t * 8.2) * 4.5;
      p.headA = Math.sin(t * 4.1) * 0.020;
      p.breathe = wave(1, t * 0.9) * 7;
      p.puff = 0.08;
      p.browDrop = 0.12;
    } else if (state === 'alert') {
      p.eyeOpen = 1.28;
      p.pupil = 0;
      p.headY = -14;
      p.browDrop = 1.2;
      p.puff = 0.55 + Math.max(0, Math.sin(t * 3.4)) * 0.22;
      p.pupilY = -0.1;
    }
    return p;
  }

  /* blink: five frames, shut hard in the middle */
  var BLINK = [0.45, 0.0, 0.0, 0.58, 1];

  /* -------------------------------------------------------------------
     The impact frames.

     inv flips ink and paper for that single frame — the genuine
     sakuga trick. scale, shake and the spike ring do the rest. Seven
     frames at 10fps is a 700ms hit.
     ------------------------------------------------------------------- */
  var BURST = [
    { inv: 1, scale: 1.22, spikes: 0,  shake: 0,  wk: 1.55, brow: 1,   eye: 1.10, pull: 0.20 },
    { inv: 0, scale: 1.13, spikes: 56, shake: 10, wk: 1.60, brow: 1,   eye: 1.26, pull: 0.34 },
    { inv: 1, scale: 0.97, spikes: 0,  shake: 7,  wk: 1.30, brow: 1,   eye: 1.12, pull: 0.10 },
    { inv: 0, scale: 1.08, spikes: 44, shake: 6,  wk: 1.42, brow: 1,   eye: 1.22, pull: 0.26 },
    { inv: 0, scale: 1.03, spikes: 28, shake: 4,  wk: 1.22, brow: 0.7, eye: 1.13, pull: 0.16 },
    { inv: 0, scale: 1.01, spikes: 14, shake: 2,  wk: 1.10, brow: 0.4, eye: 1.06, pull: 0.08 },
    { inv: 0, scale: 1.00, spikes: 0,  shake: 1,  wk: 1.02, brow: 0.2, eye: 1.02, pull: 0.03 }
  ];

  /* =================================================================
     PLAYER
     ================================================================= */
  function Owl(el, opts) {
    opts = opts || {};
    var self = this;

    this.el = el;
    this.ink = opts.ink || '#F4F4F0';
    this.bg = opts.bg || '#09090A';
    this.baseFps = opts.fps || 12;
    this.plate = opts.plate !== false;
    this.scale = opts.scale == null ? 1 : opts.scale;
    this.state = opts.state || 'idle';
    this.pupils = !!opts.pupils;
    this.vb = VIEWS[opts.view] || VIEWS.full;

    this.look_ = [0, 0];
    this.frame = 0;
    this.t = 0;
    this.acc = 0;
    this.last = 0;
    this.one = null;
    this.raf = null;
    this.visible = true;
    this.sayTimer = null;
    this.nextBlink = 2 + Math.random() * 4;

    try {
      this.reduced = opts.reduced != null ? opts.reduced
        : w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) { this.reduced = !!opts.reduced; }

    /* The canvas is taken out of flow so it can never size its own
       container -- an in-flow canvas feeds its height back into the box
       it is measured from, and every resize grows it a little more. */
    if (w.getComputedStyle(el).position === 'static') el.style.position = 'relative';
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.style.cssText = 'position:absolute;left:0;top:0;display:block;';
    this.ctx = this.canvas.getContext('2d');
    el.appendChild(this.canvas);

    /* a container with no height of its own gets the view's proportions */
    this.ownAspect = inner(el).h < 1;
    if (this.ownAspect) el.style.aspectRatio = this.vb[2] + ' / ' + this.vb[3];

    this.onResize = function () { self.resize(); };
    if ('ResizeObserver' in w) {
      this.ro = new ResizeObserver(this.onResize);
      this.ro.observe(el);
    } else {
      w.addEventListener('resize', this.onResize);
    }

    this.onVis = function () {
      self.visible = !document.hidden && self.inView !== false;
      self.visible ? self.start() : self.stop();
    };
    document.addEventListener('visibilitychange', this.onVis);

    /* don't burn frames on an owl nobody is looking at */
    this.inView = true;
    if ('IntersectionObserver' in w) {
      this.io = new IntersectionObserver(function (ents) {
        self.inView = ents[0].isIntersecting;
        self.onVis();
      }, { threshold: 0 });
      this.io.observe(el);
    }

    this.tick = function (now) {
      if (!self.raf) return;
      var dt = (now - self.last) / 1000;
      self.last = now;
      /* a hitch (GC, a slow layout) advances one frame rather than
         catching up -- catching up would skip straight past the impact
         frames, which are the whole point */
      if (dt > 0.25) dt = 1 / self.fps();
      self.t += dt;
      self.acc += dt;
      var step = 1 / self.fps(), drew = false, guard = 0;
      while (self.acc >= step && guard++ < 6) {
        self.acc -= step;
        self.frame++;
        self.advance(step);
        drew = true;
      }
      if (drew) self.render();
      self.raf = requestAnimationFrame(self.tick);
    };

    this.resize();
    if (this.reduced) this.render(); else this.start();
  }

  Owl.prototype.fps = function () {
    return this.one && this.one.name === 'burst' ? 10 : this.baseFps;
  };

  Owl.prototype.start = function () {
    if (this.raf || this.reduced || this.dead) return;
    this.last = performance.now();
    this.acc = 0;
    this.raf = requestAnimationFrame(this.tick);
  };

  Owl.prototype.stop = function () {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
  };

  Owl.prototype.advance = function (step) {
    if (this.one) {
      this.one.i++;
      var len = this.one.name === 'burst' ? BURST.length : BLINK.length;
      if (this.one.i >= len) this.one = null;
    } else if (this.state === 'idle' || this.state === 'speak') {
      this.nextBlink -= step;
      if (this.nextBlink <= 0) {
        this.one = { name: 'blink', i: 0 };
        this.nextBlink = 2.4 + Math.random() * 5;
      }
    }
  };

  Owl.prototype.resize = function () {
    var r = inner(this.el),
        dpr = Math.min(w.devicePixelRatio || 1, 2);
    this.cw = Math.max(1, Math.round(r.w));
    this.ch = Math.max(1, Math.round(r.h || r.w * (this.vb[3] / this.vb[2])));
    this.canvas.style.left = r.x + 'px';
    this.canvas.style.top = r.y + 'px';
    this.dpr = dpr;
    this.canvas.width = Math.round(this.cw * dpr);
    this.canvas.height = Math.round(this.ch * dpr);
    this.canvas.style.width = this.cw + 'px';
    this.canvas.style.height = this.ch + 'px';
    this.k = Math.min(this.cw / this.vb[2], this.ch / this.vb[3]) * this.scale;
    this.render();
  };

  Owl.prototype.render = function () {
    var ctx = this.ctx, f = this.frame, t = this.t,
        bf = this.one && this.one.name === 'burst' ? BURST[this.one.i] : null,
        inv = bf ? bf.inv : 0,
        ink = inv ? this.bg : this.ink,
        paper = inv ? this.ink : this.bg,
        sc = bf ? bf.scale : 1,
        /* small mounts get heavier ink, or the strokes go sub-pixel and
           the owl dissolves into grey at avatar size */
        wk = (bf ? bf.wk : 1) * Math.min(2.2, Math.pow(Math.max(1, 0.3 / this.k), 0.42)),
        shake = bf ? bf.shake : 0,
        pose, jobs, i, job, sx, sy, g;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cw, this.ch);
    if (this.plate) { ctx.fillStyle = paper; ctx.fillRect(0, 0, this.cw, this.ch); }

    pose = statePose(this.state, f, t, this.look_, this.pupils);

    if (this.one && this.one.name === 'blink') pose.eyeOpen *= BLINK[this.one.i];
    if (bf) {
      pose.eyeOpen = bf.eye;
      pose.browDrop = Math.max(pose.browDrop, bf.brow);
      pose.dripPull = bf.pull;
      pose.puff = Math.max(pose.puff, (bf.wk - 1) * 0.9);
      pose.beakOpen = Math.max(pose.beakOpen, bf.brow * 0.5);
      pose.pupil = 0;
    }
    if (this.reduced) {
      pose.headA = 0; pose.headX = 0; pose.breathe = 0; pose.lean = 0;
    }

    sx = shake ? boil(31, f) * shake : 0;
    sy = shake ? boil(47, f) * shake : 0;

    ctx.save();
    ctx.translate(this.cw / 2 + sx, this.ch / 2 + sy);
    ctx.scale(this.k * sc, this.k * sc);
    ctx.translate(-(this.vb[0] + this.vb[2] / 2), -(this.vb[1] + this.vb[3] / 2));

    /* impact spikes sit behind the bird */
    if (bf && bf.spikes) {
      ctx.strokeStyle = ink;
      g = spikes(520, 320, 250, 1000, bf.spikes, 900, f);
      for (i = 0; i < g.length; i++)
        tapered(ctx, g[i], 4 + hash(950 + i * 3.7) * 12, 0.95, 1, 900 + i, f);
    }

    jobs = build(pose, f);
    for (i = 0; i < jobs.length; i++) {
      job = jobs[i];
      if (job.k === 'f') {
        ctx.fillStyle = job.dark ? paper : ink;
        fillShape(ctx, job.p, job);
      } else {
        ctx.strokeStyle = job.dark ? paper : ink;
        sketch(ctx, job.p, {
          w: job.w * wk, passes: job.passes, jit: job.jit, spread: job.spread,
          alpha: job.alpha, taper: job.taper, seed: job.seed,
          frame: this.reduced ? 0 : f
        });
      }
    }
    ctx.restore();
  };

  /* ---------- public surface ---------- */
  Owl.prototype.setState = function (s) {
    if (this.state === s) return this;
    this.state = s;
    if (this.sayTimer) { clearTimeout(this.sayTimer); this.sayTimer = null; }
    if (this.reduced) this.render();
    return this;
  };

  Owl.prototype.burst = function () {
    this.one = { name: 'burst', i: 0 };
    this.acc = 0;
    if (this.reduced) { this.one = null; this.render(); }
    return this;
  };

  Owl.prototype.blink = function () {
    if (!this.one) this.one = { name: 'blink', i: 0 };
    return this;
  };

  Owl.prototype.say = function (ms) {
    var self = this, back = this.state === 'speak' ? 'idle' : this.state;
    this.setState('speak');
    if (this.sayTimer) clearTimeout(this.sayTimer);
    this.sayTimer = setTimeout(function () {
      self.sayTimer = null;
      self.setState(back);
    }, ms || 2000);
    return this;
  };

  Owl.prototype.look = function (x, y) {
    this.look_ = [clamp(x || 0, -1, 1), clamp(y || 0, -1, 1)];
    if (this.reduced) this.render();
    return this;
  };

  Owl.prototype.setView = function (v) {
    this.vb = VIEWS[v] || VIEWS.full;
    if (this.ownAspect) this.el.style.aspectRatio = this.vb[2] + ' / ' + this.vb[3];
    this.resize();
    return this;
  };

  Owl.prototype.colors = function (ink, bg) {
    if (ink) this.ink = ink;
    if (bg) this.bg = bg;
    this.render();
    return this;
  };

  Owl.prototype.destroy = function () {
    this.dead = true;
    this.stop();
    if (this.sayTimer) clearTimeout(this.sayTimer);
    if (this.ro) this.ro.disconnect(); else w.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVis);
    if (this.io) this.io.disconnect();
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  };

  w.Owl = {
    mount: function (el, opts) {
      if (typeof el === 'string') el = document.querySelector(el);
      return el ? new Owl(el, opts) : null;
    },
    states: ['idle', 'think', 'speak', 'sleep', 'alert']
  };

})(window);
