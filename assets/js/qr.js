/* Minimal QR encoder — byte mode, error correction level M, versions 1–10.
   Written out rather than pulled from a CDN so the page stays self-contained
   and the code can be generated at runtime from whatever URL the site is
   actually being served from. Returns a square array of 0/1 modules. */
window.QR = (function () {
  'use strict';

  /* ---- GF(256), primitive polynomial 0x11d ---- */
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function mul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  function rsGenerator(deg) {
    var g = [1];
    for (var i = 0; i < deg; i++) {
      var n = new Array(g.length + 1);
      for (var k = 0; k < n.length; k++) n[k] = 0;
      for (var j = 0; j < g.length; j++) { n[j] ^= g[j]; n[j + 1] ^= mul(g[j], EXP[i]); }
      g = n;
    }
    return g;
  }
  function rsRemainder(data, ecLen) {
    var g = rsGenerator(ecLen), res = data.slice();
    for (var p = 0; p < ecLen; p++) res.push(0);
    for (var i = 0; i < data.length; i++) {
      var f = res[i];
      if (f) for (var j = 0; j < g.length; j++) res[i + j] ^= mul(g[j], f);
    }
    return res.slice(data.length);
  }

  /* ---- per-version block layout at ECC level M ---- */
  //            ec/block, [blocks, dataPerBlock] groups
  var SPEC = {
    1:  [10, [[1, 16]]],
    2:  [16, [[1, 28]]],
    3:  [26, [[1, 44]]],
    4:  [18, [[2, 32]]],
    5:  [24, [[2, 43]]],
    6:  [16, [[4, 27]]],
    7:  [18, [[4, 31]]],
    8:  [22, [[2, 38], [2, 39]]],
    9:  [22, [[3, 36], [2, 37]]],
    10: [26, [[4, 43], [1, 44]]]
  };
  var ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };
  function dataCodewords(v) {
    var t = 0, g = SPEC[v][1];
    for (var i = 0; i < g.length; i++) t += g[i][0] * g[i][1];
    return t;
  }

  function bch(value, poly, deg, valueBits) {
    var v = value << deg;
    for (var i = valueBits + deg - 1; i >= deg; i--) {
      if (v & (1 << i)) v ^= poly << (i - deg);
    }
    return (value << deg) | v;
  }
  function formatBits(mask) {          // ECC M = 0b00
    var d = (0 << 3) | mask;
    return (bch(d, 0x537, 10, 5) ^ 0x5412) & 0x7fff;
  }
  function versionBits(v) { return bch(v, 0x1f25, 12, 6); }

  function encode(text) {
    var bytes = [], i;
    var utf8 = unescape(encodeURIComponent(text));
    for (i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i) & 0xff);

    var version = 0;
    for (var v = 1; v <= 10; v++) {
      var countBits = v <= 9 ? 8 : 16;
      if (bytes.length <= Math.floor((dataCodewords(v) * 8 - 4 - countBits) / 8)) { version = v; break; }
    }
    if (!version) throw new Error('QR: text too long');

    var ecLen = SPEC[version][0], groups = SPEC[version][1];
    var countLen = version <= 9 ? 8 : 16;

    /* bit stream */
    var bits = [];
    function push(val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1); }
    push(4, 4);                       // byte mode
    push(bytes.length, countLen);
    for (i = 0; i < bytes.length; i++) push(bytes[i], 8);
    var cap = dataCodewords(version) * 8;
    for (i = 0; i < 4 && bits.length < cap; i++) bits.push(0);      // terminator
    while (bits.length % 8) bits.push(0);
    var pad = [0xec, 0x11], p = 0;
    while (bits.length < cap) { push(pad[p++ % 2], 8); }

    var words = [];
    for (i = 0; i < bits.length; i += 8) {
      var byte = 0;
      for (var b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
      words.push(byte);
    }

    /* split into blocks, compute EC, interleave */
    var dBlocks = [], eBlocks = [], at = 0;
    for (var gi = 0; gi < groups.length; gi++) {
      for (var n = 0; n < groups[gi][0]; n++) {
        var blk = words.slice(at, at + groups[gi][1]);
        at += groups[gi][1];
        dBlocks.push(blk);
        eBlocks.push(rsRemainder(blk, ecLen));
      }
    }
    var out = [], maxD = 0;
    for (i = 0; i < dBlocks.length; i++) maxD = Math.max(maxD, dBlocks[i].length);
    for (i = 0; i < maxD; i++)
      for (var k = 0; k < dBlocks.length; k++) if (i < dBlocks[k].length) out.push(dBlocks[k][i]);
    for (i = 0; i < ecLen; i++)
      for (var m = 0; m < eBlocks.length; m++) out.push(eBlocks[m][i]);

    /* ---- matrix ---- */
    var size = version * 4 + 17;
    var mod = [], reserved = [];
    for (i = 0; i < size; i++) {
      mod.push(new Array(size).fill(0));
      reserved.push(new Array(size).fill(false));
    }
    function setF(r, c, val) { mod[r][c] = val; reserved[r][c] = true; }

    function finder(r, c) {
      for (var dr = -1; dr <= 7; dr++) for (var dc = -1; dc <= 7; dc++) {
        var rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        var inRing = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
           (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setF(rr, cc, inRing ? 1 : 0);
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

    for (i = 8; i < size - 8; i++) {          // timing
      var t = i % 2 === 0 ? 1 : 0;
      setF(6, i, t); setF(i, 6, t);
    }
    var ac = ALIGN[version];
    for (var a = 0; a < ac.length; a++) for (var b2 = 0; b2 < ac.length; b2++) {
      var ar = ac[a], acc = ac[b2];
      if ((ar === 6 && acc === 6) || (ar === 6 && acc === size - 7) || (ar === size - 7 && acc === 6)) continue;
      for (var dr2 = -2; dr2 <= 2; dr2++) for (var dc2 = -2; dc2 <= 2; dc2++) {
        var on = Math.max(Math.abs(dr2), Math.abs(dc2)) !== 1;
        setF(ar + dr2, acc + dc2, on ? 1 : 0);
      }
    }
    setF(size - 8, 8, 1);                      // dark module
    for (i = 0; i < 9; i++) {                  // reserve format areas
      if (!reserved[8][i]) setF(8, i, 0);
      if (!reserved[i][8]) setF(i, 8, 0);
    }
    for (i = 0; i < 8; i++) {
      if (!reserved[8][size - 1 - i]) setF(8, size - 1 - i, 0);
      if (!reserved[size - 1 - i][8]) setF(size - 1 - i, 8, 0);
    }
    if (version >= 7) {
      var vb = versionBits(version);
      for (i = 0; i < 18; i++) {
        var bit = (vb >> i) & 1;
        setF(Math.floor(i / 3), size - 11 + (i % 3), bit);
        setF(size - 11 + (i % 3), Math.floor(i / 3), bit);
      }
    }

    /* zigzag placement */
    var bitIdx = 0, total = out.length * 8;
    function dataBit(n) { return n < total ? (out[n >> 3] >> (7 - (n & 7))) & 1 : 0; }
    var upward = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var step = 0; step < size; step++) {
        var row = upward ? size - 1 - step : step;
        for (var q = 0; q < 2; q++) {
          var cc2 = col - q;
          if (reserved[row][cc2]) continue;
          mod[row][cc2] = dataBit(bitIdx++);
        }
      }
      upward = !upward;
    }

    /* mask, scored the standard way */
    function maskFn(m, r, c) {
      switch (m) {
        case 0: return (r + c) % 2 === 0;
        case 1: return r % 2 === 0;
        case 2: return c % 3 === 0;
        case 3: return (r + c) % 3 === 0;
        case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
        case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
        default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      }
    }
    function penalty(g) {
      var s = 0, r, c, run, i2;
      for (r = 0; r < size; r++) {
        run = 1;
        for (c = 1; c < size; c++) {
          if (g[r][c] === g[r][c - 1]) { run++; if (run === 5) s += 3; else if (run > 5) s++; }
          else run = 1;
        }
      }
      for (c = 0; c < size; c++) {
        run = 1;
        for (r = 1; r < size; r++) {
          if (g[r][c] === g[r - 1][c]) { run++; if (run === 5) s += 3; else if (run > 5) s++; }
          else run = 1;
        }
      }
      for (r = 0; r < size - 1; r++) for (c = 0; c < size - 1; c++)
        if (g[r][c] === g[r][c + 1] && g[r][c] === g[r + 1][c] && g[r][c] === g[r + 1][c + 1]) s += 3;
      var pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
      for (r = 0; r < size; r++) for (c = 0; c < size - 10; c++) {
        var okH = true, okV = true;
        for (i2 = 0; i2 < 11; i2++) {
          if (g[r][c + i2] !== pat[i2]) okH = false;
          if (g[c + i2][r] !== pat[i2]) okV = false;
        }
        if (okH) s += 40;
        if (okV) s += 40;
      }
      var dark = 0;
      for (r = 0; r < size; r++) for (c = 0; c < size; c++) dark += g[r][c];
      s += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
      return s;
    }

    var best = null, bestScore = Infinity;
    for (var mk = 0; mk < 8; mk++) {
      var g2 = mod.map(function (row2) { return row2.slice(); });
      for (var r3 = 0; r3 < size; r3++) for (var c3 = 0; c3 < size; c3++)
        if (!reserved[r3][c3] && maskFn(mk, r3, c3)) g2[r3][c3] ^= 1;
      var fb = formatBits(mk);
      // (8,0) carries the most significant bit, not the least — writing these
      // fifteen bits in the wrong order produces a QR that looks right and
      // decodes to the correct payload, but no real scanner will accept it
      function fbit(k) { return (fb >> k) & 1; }
      for (i = 0; i <= 5; i++) { g2[8][i] = fbit(14 - i); g2[i][8] = fbit(i); }
      g2[8][7] = fbit(8);
      g2[8][8] = fbit(7);
      g2[7][8] = fbit(6);
      for (i = 0; i <= 6; i++) g2[size - 1 - i][8] = fbit(14 - i);
      for (i = 0; i <= 7; i++) g2[8][size - 8 + i] = fbit(7 - i);
      g2[size - 8][8] = 1;
      var sc = penalty(g2);
      if (sc < bestScore) { bestScore = sc; best = g2; }
    }
    return best;
  }

  return { encode: encode, build: 3 };
})();
