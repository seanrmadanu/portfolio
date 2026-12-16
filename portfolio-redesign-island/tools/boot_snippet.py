import math

# ---- terminal readout ------------------------------------------------------
TERM_LINES = [
    "xxxxx xxxxx xxxxx............",
    "................",
    "................",
    "activated_",
    "",
    "//xxxxx xxxxx xxxxx xxxxx//",
    "//xxxxx xxxxx xxxxx xxxxx xxxxx//",
    "",
    "xxxxx xxxxx xxxxx xxxxx xxxxx xxxxx",
    "xxxxx xxxxx//..",
    "",
    "&gt;&gt;xxxxx xxxxx, xxxxx xxxxx xxxxx xxxxx",
    "&gt;&gt;xxxxx xxxxx, xxxxx xxxxx xxxxx",
    "",
    "-xxxxx xxxxx xxxxx",
    "-xxxxx xxxxx xxxxx",
    "-100% xxxxx xxxxx//",
    "",
    "xxxxx xxxxx xxxxx",
    "..............",
    "download complete_",
]

def _term():
    out = []
    for ln in TERM_LINES:
        dim = ' class="is-dim"' if ln[:1] in (".", "/") else ""
        out.append('        <span%s data-t="%s"></span>' % (dim, ln))
    return "\n".join(out)

# ---- ambient glitch bands + burst shards ------------------------------------
_BANDS = "\n".join(
    '    <i style="--y:%d%%;--h:%dpx;--o:%.2f;--dur:%.1fs;--dl:%.1fs"></i>' % b
    for b in [(8,3,.28,5.5,0),(17,1,.18,7.0,-1.2),(31,6,.14,6.2,-2.6),
              (44,2,.22,8.0,-0.6),(58,1,.30,5.0,-3.4),(66,9,.10,9.0,-1.9),
              (79,2,.20,6.6,-4.1),(91,4,.16,7.4,-2.2)])

_SHARDS = "\n".join(
    '    <i style="--x:%d%%;--y:%d%%;--w:%dpx;--h:%dpx;--dl:%dms"></i>' % s
    for s in [(5,4,54,5,0),(62,6,86,3,40),(23,9,30,2,80),(78,13,120,6,20),
              (11,22,44,2,60),(47,27,70,4,100),(88,31,38,3,30),(33,38,96,2,70),
              (69,47,52,5,10),(8,54,78,3,90),(54,61,34,2,50),(80,68,110,7,0),
              (19,74,62,3,110),(44,82,88,4,40),(72,89,46,2,80),(29,94,74,5,20)])

# ---- wireframe globe --------------------------------------------------------
def _globe():
    p = ['<svg class="boot__globe" viewBox="-110 -110 220 220" fill="none" '
         'stroke="currentColor" stroke-width="0.9" aria-hidden="true">']
    p.append('  <circle cx="0" cy="0" r="100"/>')
    for rx in (87, 64, 34):                      # meridians
        p.append('  <ellipse cx="0" cy="0" rx="%d" ry="100"/>' % rx)
    p.append('  <line x1="0" y1="-100" x2="0" y2="100"/>')
    for y in (-75, -50, -25, 0, 25, 50, 75):     # parallels
        rx = math.sqrt(10000 - y * y)
        p.append('  <ellipse cx="0" cy="%d" rx="%.1f" ry="%.1f"/>' % (y, rx, rx * 0.17))
    p.append('</svg>')
    return "\n      ".join(p)

_LOCK = ('<div class="boot__lock"><span>xxxxx</span><i></i>'
         '<b>+</b><span>xxxxx</span></div>')

_AXIS_N = "".join("<span>%d</span>" % n for n in
                  [160,140,120,100,80,60,40,20,0,20,40,60,160,160,160,160])
_AXIS_R = "".join("<span>%d</span>" % n for n in [60,40,20,0,20,40,60,80])

BOOT = """<div class="boot" id="boot" data-phase="0" aria-hidden="true">
  <div class="boot__grid"></div>

  <div class="boot__bands">
%s
  </div>

  <div class="boot__shards">
%s
  </div>

  <div class="boot__stage boot__stage--a">
    <div>
      <p class="boot__head">
        <span class="boot__l1" data-t="&gt;&gt;xxxxx.vs.xxxxx"></span>
        <span class="boot__l2" data-t="activating//."></span>
      </p>
      <div class="boot__bar"><span class="boot__bar-t" data-t="activating xxxxx..."></span></div>
    </div>
    %s
  </div>

  <div class="boot__stage boot__stage--b">
    <p class="boot__path" data-t="M: xxxxx \\ xxxxx \\ xxxxx \\ xxxxx \\ xxxxx.exe"></p>
    <div class="boot__term">
%s
    </div>
    %s
  </div>

  <div class="boot__stage boot__stage--c">
    <div class="boot__axis boot__axis--t">%s</div>
    <div class="boot__axis boot__axis--r">%s</div>

    <div class="boot__mark"><i></i><i></i><i></i><i></i><i></i></div>

    <div class="boot__lock boot__lock--v"><span>xxxxx</span><i></i><span>xxxxx</span></div>

    <div class="boot__scope">
      %s
      <span class="boot__br boot__br--tl"></span>
      <span class="boot__br boot__br--tr"></span>
      <span class="boot__br boot__br--bl"></span>
      <span class="boot__br boot__br--br"></span>
      <div class="boot__acc">
        <span class="boot__acc-1" data-t="accessing..."></span>
        <span class="boot__acc-2" data-t="xxxxx xxxxx xxxxx"></span>
      </div>
    </div>

    <div class="boot__read">
      <span>&gt;&gt; xxxxx xxxxx</span>
      <span>&gt;&gt; xxxxx xxxxx &lt;&lt;</span>
      <span>activating//</span>
    </div>

    <div class="boot__glyphs">
      <svg viewBox="0 0 60 26" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
        <ellipse cx="13" cy="13" rx="11" ry="12"/><ellipse cx="24" cy="13" rx="11" ry="12"/><ellipse cx="35" cy="13" rx="11" ry="12"/>
      </svg>
      <svg viewBox="0 0 22 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
        <path d="M11 2 20 18H2Z" stroke-linejoin="round"/><path d="M11 8v4" stroke-linecap="round"/><circle cx="11" cy="15" r=".6" fill="currentColor"/>
      </svg>
      <span>1&mdash;T&mdash;R&mdash;L</span>
    </div>
  </div>

  <div class="boot__shutter boot__shutter--t"></div>
  <div class="boot__shutter boot__shutter--b"></div>
  <div class="boot__flash"></div>

  <button class="boot__skip" type="button">skip</button>
</div>
""" % (_BANDS, _SHARDS, _LOCK, _term(), _LOCK, _AXIS_N, _AXIS_R, _globe())
