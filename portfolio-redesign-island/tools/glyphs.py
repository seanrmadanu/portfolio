"""Card glyphs, all on the same 31 x 31 grid.

STAR is traced: it is the reference render's own pixels, sampled off
reference/sd-card.png, folded over its eight symmetries and thresholded.

The other four are drawn here rather than traced, because the artwork Sean
supplied for them is in four unrelated styles (a clean vector mark, a
greyscale pixel gear, a solid vector pair of tools, a 32-colour pixel
rucksack).  Redrawing them on the star's grid, in one weight, is what makes
them siblings.  Each is a union of analytic shapes rasterised at 6x6
supersampling with a 50% coverage threshold, so the pixel edges fall the
same way the traced star's do.

Edit a shape, re-run `python3 tools/build.py .`, and the markup follows.
"""

import math

N = 31
SS = 6
C = (15.5, 15.5)


# ---------- primitives ----------

def seg(p, a, b, t):
    (px, py), (ax, ay), (bx, by) = p, a, b
    dx, dy = bx - ax, by - ay
    l2 = dx * dx + dy * dy
    u = 0 if l2 == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / l2))
    return math.hypot(px - (ax + u * dx), py - (ay + u * dy)) <= t / 2.0


def disc(p, c, r):
    return math.hypot(p[0] - c[0], p[1] - c[1]) <= r


def sector(p, c, a0, a1):
    a = math.degrees(math.atan2(p[1] - c[1], p[0] - c[0])) % 360
    a0 %= 360
    a1 %= 360
    return (a0 <= a <= a1) if a0 <= a1 else (a >= a0 or a <= a1)


def spline(p, pts, t, n=14):
    """Catmull-Rom through pts, sampled into short segments.  A hand-drawn
       route is all curve; straight chords read as a zigzag."""
    q = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(len(q) - 3):
        p0, p1, p2, p3 = q[i], q[i + 1], q[i + 2], q[i + 3]
        prev = p1
        for k in range(1, n + 1):
            u = k / float(n)
            u2, u3 = u * u, u * u * u
            x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u
                       + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2
                       + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3)
            y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u
                       + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2
                       + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
            if seg(p, prev, (x, y), t):
                return True
            prev = (x, y)
    return False


def pin(p, c, drop, r, hole):
    """A map pin: a disc, a tapering tail under it, a hole punched out."""
    if disc(p, c, hole):
        return False
    if disc(p, c, r):
        return True
    x, y = p
    if c[1] <= y <= c[1] + drop:
        k = (y - c[1]) / float(drop)
        return abs(x - c[0]) <= r * (1 - k) * 0.72
    return False


def rrect(p, x0, y0, x1, y1, r):
    x, y = p
    if not (x0 <= x <= x1 and y0 <= y <= y1):
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    return (math.hypot(x - cx, y - cy) <= r + 1e-9
            or (x0 + r <= x <= x1 - r) or (y0 + r <= y <= y1 - r))


# ---------- the four drawn marks ----------

def _code(p):
    """</>  — chevron, slash, chevron."""
    return (seg(p, (10.0, 9.8), (2.4, 15.5), 2.9)
            or seg(p, (2.4, 15.5), (10.0, 21.2), 2.9)
            or seg(p, (13.6, 24.4), (17.4, 6.6), 2.9)
            or seg(p, (21.0, 9.8), (28.6, 15.5), 2.9)
            or seg(p, (28.6, 15.5), (21.0, 21.2), 2.9))


def _gear(p):
    """Eight teeth and a hub.  Ten teeth close up at this size."""
    if disc(p, C, 3.9):
        return False
    if disc(p, C, 9.7):
        return True
    for k in range(8):
        a = math.radians(k * 45.0)
        if seg(p, (C[0] + math.cos(a) * 8.4, C[1] + math.sin(a) * 8.4),
               (C[0] + math.cos(a) * 13.0, C[1] + math.sin(a) * 13.0), 4.6):
            return True
    return False


def _head(p, j, ang, r):
    """An open-end wrench head: a disc with a V bitten out of it.  A proper
       two-pronged jaw loses its opening below about 20px."""
    return disc(p, j, r) and not sector(p, j, ang - 44, ang + 44)


def _ring_head(p, j, r0, r1):
    d = math.hypot(p[0] - j[0], p[1] - j[1])
    return r0 <= d <= r1


def _wrench(p):
    # A combination spanner: ring one end, open jaw the other.  Two open
    # jaws both turned into clubs at icon size -- the closed ring is the
    # shape that still says "wrench" at 16px.
    return (seg(p, (9.6, 9.6), (21.4, 21.4), 3.4)
            or _ring_head(p, (7.0, 7.0), 2.5, 5.0)
            or _head(p, (24.0, 24.0), 45, 4.8))


def _driver(p, g=0.0):
    return (seg(p, (6.8, 24.6), (10.6, 20.8), 4.2 + g)
            or seg(p, (11.0, 20.4), (12.4, 19.0), 2.6 + g)
            or seg(p, (12.4, 19.0), (23.0, 8.4), 1.9 + g)
            or seg(p, (23.4, 8.0), (25.8, 5.6), 3.4 + g))


def _tools(p):
    # The driver is drawn over the wrench with a fattened knock-out behind
    # it, so the crossing reads as one tool passing in front of the other
    # instead of a single blob.
    if _driver(p):
        return True
    if _driver(p, 2.2):
        return False
    return _wrench(p)


ROUTE = [(3.6, 27.8), (13.0, 28.2), (20.6, 25.4), (20.0, 20.4),
         (12.6, 17.6), (10.0, 13.0), (17.0, 10.0), (23.8, 7.6)]


def _trail(p):
    """A walked route between two pins.  The drawn reference has three
       switchbacks; at 31 units the top two close up into a blob.  Three
       routes were rendered at 20, 32, 48 and 150px and compared: this one,
       one calm S between two large pins, is the only one still legible as
       a path rather than a squiggle.  The pins carry it, so they are large
       and the line is thin."""
    return (spline(p, ROUTE, 2.0)
            or pin(p, (4.8, 23.2), 4.6, 3.3, 1.4)
            or pin(p, (25.0, 3.9), 3.8, 3.0, 1.25))


def ering(p, c, rx, ry, t):
    """On/near the ellipse outline -- the meridians of the globe mark."""
    dx = (p[0] - c[0]) / float(rx)
    dy = (p[1] - c[1]) / float(ry)
    d = math.hypot(dx, dy)
    if d == 0:
        return False
    # approximate distance in px from the ellipse edge
    k = abs(d - 1.0) * min(rx, ry)
    return k <= t / 2.0


def _tri(p, a, b, c):
    def s(q, r, t):
        return (q[0] - t[0]) * (r[1] - t[1]) - (r[0] - t[0]) * (q[1] - t[1])
    d1, d2, d3 = s(p, a, b), s(p, b, c), s(p, c, a)
    return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))


def _gh(p):
    """GitHub: a disc with the cat knocked out, in the mark's own
       proportions -- a wide head with pointed ears, the body running out
       through the bottom of the disc, the tail curling up on the left.
       The earlier, smaller cat dissolved once the glyph became scanlines."""
    if not disc(p, C, 14.2):
        return False
    x, y = p
    if ((x - 15.5) / 7.2) ** 2 + ((y - 13.9) / 5.9) ** 2 <= 1:      # head
        return False
    if _tri(p, (8.6, 5.6), (8.7, 12.0), (13.4, 9.0)):              # ears
        return False
    if _tri(p, (22.4, 5.6), (22.3, 12.0), (17.6, 9.0)):
        return False
    if rrect(p, 12.4, 17.0, 18.6, 31.0, 1.6):                      # body
        return False
    if seg(p, (12.6, 23.4), (9.4, 22.6), 2.2):                     # tail
        return False
    if seg(p, (9.4, 22.6), (7.6, 19.8), 2.2):
        return False
    return True


def _li(p):
    """LinkedIn: a rounded-square border with the lockup drawn positive
       inside it.  Knocking the letters out of a solid square read as two
       slots at this size."""
    if rrect(p, 2.5, 2.5, 28.5, 28.5, 4.4) and not rrect(p, 5.6, 5.6, 25.4, 25.4, 2.6):
        return True
    if rrect(p, 8.4, 9.0, 11.6, 12.2, 0.3):         # i, dot
        return True
    if rrect(p, 8.4, 14.2, 11.6, 23.4, 0.3):        # i, stem
        return True
    if rrect(p, 14.2, 14.2, 17.2, 23.4, 0.3):       # n, stem
        return True
    if rrect(p, 17.2, 14.2, 23.2, 17.2, 0.3):       # n, shoulder
        return True
    if rrect(p, 20.2, 17.2, 23.2, 23.4, 0.3):       # n, leg
        return True
    return False


def _www(p):
    """A globe: outline, equator, two meridians.  Thin, or it reads as a
       wheel."""
    if ering(p, C, 13.2, 13.2, 2.1):
        return True
    if not disc(p, C, 13.2):
        return False
    # One meridian only: a second at rx 10.4 collided with the outline and
    # the whole thing read as a wheel.
    return (seg(p, (2.5, 15.5), (28.5, 15.5), 1.8)
            or ering(p, C, 5.4, 13.2, 1.7))


# ---------- the computer's app icons ----------
# Same grid, same weight, same scanlines as the card glyphs, so the desktop
# reads as part of the site rather than a borrowed OS.

def _island(p):
    """The notch island, collapsed: a wide pill with the camera knocked out."""
    if disc(p, (23.4, 15.5), 2.1):
        return False
    return rrect(p, 1.5, 10.2, 29.5, 20.8, 5.3)


def _hand(p):
    """A pointing hand: index up, two knuckles, thumb across."""
    return (rrect(p, 11.6, 2.0, 16.4, 18.0, 2.4)
            or rrect(p, 16.9, 9.6, 21.0, 18.0, 2.0)
            or rrect(p, 21.5, 11.4, 25.4, 18.0, 1.9)
            or rrect(p, 9.2, 15.2, 25.4, 28.4, 4.0)
            or seg(p, (10.6, 20.6), (5.6, 15.2), 3.8))


def _wheel(p):
    """A steering wheel: rim, hub, three spokes."""
    return (ering(p, C, 12.6, 12.6, 3.0)
            or disc(p, (15.5, 16.4), 3.4)
            or seg(p, (3.6, 14.6), (13.0, 16.0), 3.0)
            or seg(p, (27.4, 14.6), (18.0, 16.0), 3.0)
            or seg(p, (15.5, 19.0), (15.5, 27.0), 3.0))


def _cards(p):
    """A 3 x 3 collection grid with the middle card being read."""
    for gx in range(3):
        for gy in range(3):
            x0, y0 = 2.4 + gx * 9.2, 2.4 + gy * 9.2
            if rrect(p, x0, y0, x0 + 7.6, y0 + 7.6, 1.4):
                if gx == 1 and gy == 1:
                    return not rrect(p, x0 + 2.2, y0 + 2.2, x0 + 5.4, y0 + 5.4, 0.6)
                return True
    return False


def _behind(p):
    """A person framed by viewfinder corners."""
    x, y = p
    k = 2.6
    for (cx, cy, sx, sy) in ((2.4, 2.4, 1, 1), (28.6, 2.4, -1, 1),
                             (2.4, 28.6, 1, -1), (28.6, 28.6, -1, -1)):
        if seg(p, (cx, cy), (cx + 6.4 * sx, cy), k) or seg(p, (cx, cy), (cx, cy + 6.4 * sy), k):
            return True
    if disc(p, (15.5, 11.6), 4.4):
        return True
    return ((x - 15.5) / 8.4) ** 2 + ((y - 25.6) / 7.6) ** 2 <= 1 and y <= 24.2


def _chat(p):
    """A speech bubble with a resume (play) mark knocked out."""
    if _tri(p, (12.6, 8.0), (12.6, 17.4), (20.6, 12.7)):
        return False
    return (rrect(p, 2.4, 3.6, 28.6, 21.8, 4.6)
            or _tri(p, (6.4, 20.0), (13.6, 20.0), (5.6, 27.8)))


def _wallet(p):
    """A payment card: stripe and number block knocked out."""
    x, y = p
    if 10.6 <= y <= 14.0:
        return False
    if rrect(p, 6.0, 18.0, 14.4, 21.0, 0.4):
        return False
    return rrect(p, 2.4, 6.4, 28.6, 24.6, 3.0)


WAVE = [7.0, 13.0, 21.0, 26.0, 17.0, 10.0, 15.0]


def _wave(p):
    """Audio bars, centred on the midline."""
    for i, h in enumerate(WAVE):
        x0 = 2.6 + i * 3.95
        if rrect(p, x0, 15.5 - h / 2, x0 + 2.4, 15.5 + h / 2, 1.1):
            return True
    return False


def _doc(p):
    """A page, folded corner, three lines knocked out (the résumé)."""
    if _tri(p, (18.6, 2.4), (25.4, 2.4), (25.4, 9.2)):
        return False
    for yl in (12.2, 16.6, 21.0):
        if seg(p, (10.0, yl), (21.0, yl), 1.7):
            return False
    return rrect(p, 5.6, 2.4, 25.4, 28.6, 1.6)


def _text(p):
    """A page in outline with lines drawn in (README)."""
    if rrect(p, 5.6, 2.4, 25.4, 28.6, 1.8) and not rrect(p, 8.2, 5.0, 22.8, 26.0, 0.8):
        return True
    return any(seg(p, (11.0, yl), (20.0, yl), 1.7) for yl in (10.0, 14.4, 18.8))


def _folder(p):
    """A folder: tab, body, a seam across the top."""
    x, y = p
    if rrect(p, 2.4, 11.6, 28.6, 13.0, 0.2):
        return False
    return rrect(p, 2.4, 9.0, 28.6, 26.4, 2.4) or rrect(p, 2.4, 5.6, 13.4, 10.2, 1.6)


def _user(p):
    """Head and shoulders (contact)."""
    x, y = p
    if disc(p, (15.5, 10.4), 5.4):
        return True
    return ((x - 15.5) / 11.0) ** 2 + ((y - 29.0) / 10.2) ** 2 <= 1 and y <= 28.6


def _bag(p):
    """A shopping bag (the campus marketplace)."""
    x, y = p
    if rrect(p, 4.6, 11.0, 26.4, 28.6, 2.4):
        return not disc(p, (11.0, 15.0), 1.3) and not disc(p, (20.0, 15.0), 1.3)
    return ering(p, (15.5, 11.0), 5.4, 6.4, 2.2) and y <= 11.0


def _bulb(p):
    """A light bulb (the productivity concept)."""
    x, y = p
    if disc(p, (15.5, 12.0), 9.0) and y <= 18.6:
        return True
    if _tri(p, (9.4, 17.0), (21.6, 17.0), (15.5, 23.6)) and y <= 20.6:
        return True
    return rrect(p, 11.0, 21.6, 20.0, 24.0, 0.8) or rrect(p, 12.0, 25.4, 19.0, 28.2, 1.2)


# ---------- Island's tools ----------

def _ear(p):
    """An ear: outer rim and the inner curl (Awareness)."""
    return (spline(p, [(9.0, 13.0), (10.0, 6.4), (16.0, 3.4), (22.2, 6.4), (23.2, 12.0),
                       (20.4, 17.0), (17.4, 20.2), (16.8, 24.2), (14.0, 27.6), (10.2, 26.8)], 3.0)
            or spline(p, [(13.2, 13.2), (14.0, 9.2), (17.6, 8.6), (19.2, 11.6), (16.6, 14.6),
                          (15.0, 16.4)], 2.5))


def _gauge(p):
    """A dial with the needle near the top (AI Limits)."""
    c = (15.5, 17.0)
    if ering(p, c, 12.4, 12.4, 3.0) and not sector(p, c, 40, 140):
        return True
    return disc(p, c, 3.0) or seg(p, c, (22.4, 9.4), 2.8)


def _bell(p):
    """A bell (AI Updates)."""
    x, y = p
    if disc(p, (15.5, 14.4), 8.8) and y <= 14.4:
        return True
    return (rrect(p, 6.7, 14.0, 24.3, 21.6, 0.2) or rrect(p, 3.4, 20.6, 27.6, 24.0, 1.4)
            or disc(p, (15.5, 26.8), 2.6) or disc(p, (15.5, 4.6), 2.0))


def _keys(p):
    """A keyboard (syncType)."""
    if rrect(p, 1.6, 7.0, 29.4, 24.4, 2.4) and not rrect(p, 4.0, 9.4, 27.0, 22.0, 1.0):
        return True
    for row, y0 in enumerate((11.4, 15.0)):
        for k in range(5):
            x0 = 6.0 + k * 4.1 + (row * 1.6)
            if rrect(p, x0, y0, x0 + 2.6, y0 + 2.4, 0.3):
                return True
    return rrect(p, 9.4, 18.6, 21.6, 20.6, 0.3)


def _timer(p):
    """A stopwatch (Timer)."""
    c = (15.5, 17.6)
    return (ering(p, c, 10.8, 10.8, 3.0) or rrect(p, 12.6, 2.0, 18.4, 5.0, 0.6)
            or seg(p, (15.5, 4.6), (15.5, 7.4), 2.4) or seg(p, c, (15.5, 10.8), 2.6)
            or disc(p, c, 2.2) or seg(p, (23.8, 8.0), (26.4, 5.4), 2.6))


def _prompt(p):
    """A screen on a stand with lines of script (Prompter)."""
    if rrect(p, 2.0, 3.6, 29.0, 22.6, 2.0) and not rrect(p, 4.6, 6.2, 26.4, 20.0, 0.8):
        return True
    if any(seg(p, (8.4, yl), (22.6, yl), 1.7) for yl in (9.6, 13.2)):
        return True
    return (seg(p, (11.0, 16.8), (20.0, 16.8), 1.7) or seg(p, (15.5, 22.6), (15.5, 26.6), 2.6)
            or seg(p, (9.6, 27.6), (21.4, 27.6), 2.4))


SHAPES = {"code": _code, "gear": _gear, "tools": _tools, "trail": _trail,
          "gh": _gh, "li": _li, "www": _www,
          "ear": _ear, "gauge": _gauge, "bell": _bell, "keys": _keys,
          "timer": _timer, "prompt": _prompt,
          "island": _island, "hand": _hand, "wheel": _wheel, "cards": _cards,
          "behind": _behind, "chat": _chat, "wallet": _wallet, "wave": _wave,
          "doc": _doc, "text": _text, "folder": _folder, "user": _user,
          "bag": _bag, "bulb": _bulb}

# The traced one.  Do not redraw this: it is measured, not designed.
STAR = [
    "####..........###..........####", "####..........###..........####",
    "####..........###..........####", "####..........###..........####",
    "....###.......###.......###....", "....###.......###.......###....",
    "....###.......###.......###....", ".......###....###....###.......",
    ".......####...###...####.......", ".......####...###...####.......",
    "........###############........", "..........###########..........",
    "..........###########..........", "..........###########..........",
    "###############################", "###############################",
    "###############################", "..........###########..........",
    "..........###########..........", "..........###########..........",
    "........###############........", ".......####...###...####.......",
    ".......####...###...####.......", ".......###....###....###.......",
    "....###.......###.......###....", "....###.......###.......###....",
    "....###.......###.......###....", "####..........###..........####",
    "####..........###..........####", "####..........###..........####",
    "####..........###..........####",
]


def bitmap(name):
    """31 strings of 31 characters, '#' where the glyph is on."""
    if name == "star":
        return STAR
    f = SHAPES[name]
    out = []
    for gy in range(N):
        row = ""
        for gx in range(N):
            hit = sum(1 for sy in range(SS) for sx in range(SS)
                      if f((gx + (sx + 0.5) / SS, gy + (sy + 0.5) / SS)))
            row += "#" if hit * 2 >= SS * SS else "."
        out.append(row)
    return out


def rects(name):
    """The bitmap as the fewest axis-aligned rects: identical rows merge
       into bands first, then each band is run-length encoded."""
    m = [[1 if ch == "#" else 0 for ch in row] for row in bitmap(name)]
    out = []
    y = 0
    while y < N:
        h = 1
        while y + h < N and m[y + h] == m[y]:
            h += 1
        x = 0
        while x < N:
            if m[y][x]:
                w = 1
                while x + w < N and m[y][x + w]:
                    w += 1
                out.append((x, y, w, h))
                x += w
            else:
                x += 1
        y += h
    return out


# ---------- CRT scanlines ----------
#
# The glyphs are not shown as pixels any more.  Each one is drawn as a stack
# of horizontal scanlines, the way a CRT draws: the vertical is quantised to
# LINES rows, but along each line the edge falls wherever the shape's edge
# falls, sampled every 1/16 of a grid unit -- so a curve is a curve, not a
# staircase.  DUTY is the lit share of each line's pitch; the reference
# (reference/crt-lines.png) is close to half and half.

LINES = 26
DUTY = 0.52
XSTEP = 1.0 / 16


def scan_runs(f, lines=LINES, w=N, h=N, xstep=XSTEP):
    """[(line index, x0, x1)] where predicate f is on along each scanline."""
    pitch = h / float(lines)
    n = int(round(w / xstep))
    out = []
    for i in range(lines):
        yc = (i + 0.5) * pitch
        x0 = None
        for k in range(n + 1):
            on = k < n and f(((k + 0.5) * xstep, yc))
            if on and x0 is None:
                x0 = k * xstep
            elif not on and x0 is not None:
                out.append((i, x0, k * xstep))
                x0 = None
    return out


def scan_path(runs, lines=LINES, h=N, duty=DUTY):
    pitch = h / float(lines)
    t = pitch * duty
    return "".join("M%g %gh%gv%gh%gz" % (round(x0, 3), round((i + .5) * pitch - t / 2, 3),
                                          round(x1 - x0, 3), round(t, 3), round(x0 - x1, 3))
                   for i, x0, x1 in runs)


def predicate(name):
    if name == "star":
        return lambda p: STAR[min(N - 1, int(p[1]))][min(N - 1, int(p[0]))] == "#"
    return SHAPES[name]


def svg_group(name, gid):
    return '<g id="%s"><path d="%s"/></g>' % (gid, scan_path(scan_runs(predicate(name))))


if __name__ == "__main__":
    import sys
    for n in (sys.argv[1:] or ["star", "code", "gear", "tools", "trail", "gh", "li", "www"]):
        print(n, "(%d rects)" % len(rects(n)))
        for row in bitmap(n):
            print("  " + row)
        print()
