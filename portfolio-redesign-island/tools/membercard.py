"""The contact card's vector art: the SEAN lettering and the site QR.

The SEAN lettering and the QR are vector, so they stay sharp at any size.
The portrait is not here: it is Sean's own engraving of the winking owl,
assets/img/card/owl.webp (see build.py).

  SEAN   9 rows.  Blocky serif bitmap letters matched to the S in "SUN"
         and the E, A, N in "ODAENG" on reference/member-card.webp, two
         scanlines to each row.
  QR     version 5-H (37 x 37) for SITE_QR_URL, frozen; its modules stay
         square because a scanner needs them square.  Level H recovers 30 per
         cent, which is what pays for the logo knocked out of the middle,
         the way the reference puts Instagram's there.  Frozen so the build
         has no dependency.  To regenerate after a URL change:
             pip install segno
             python3 -c "import segno; q = segno.make(URL, error='h');
               print('\\n'.join(''.join('#' if v else '.' for v in r)
                                for r in q.matrix))"
"""


SITE_QR_URL = "https://seanrmadanu.github.io/portfolio/"

LETTERS = {
    "S": ["..#######.#.",
          ".###....####",
          "###......###",
          ".#####......",
          "...######...",
          "......#####.",
          "###......###",
          "####....###.",
          "#.#######..."],
    "E": ["###########.",
          ".###.....##.",
          ".###......#.",
          ".###..#.....",
          ".########...",
          ".###..#.....",
          ".###......#.",
          ".###.....##.",
          "###########."],
    "A": ["....####....",
          "...######...",
          "...##..###..",
          "..###...##..",
          "..##....###.",
          ".##########.",
          ".###....###.",
          ".##......##.",
          "####....####"],
    "N": ["####....####",
          ".###.....##.",
          ".####....##.",
          ".##.##...##.",
          ".##..##..##.",
          ".##...##.##.",
          ".##....####.",
          ".##.....###.",
          "####.....##."],
}
GAP = 2
WORD_LINE = 0.27      # lit height of each of a bitmap row's two scanlines

QR = [
    "#######.#.##....#.##.#...##.#.#######",
    "#.....#.#..#...###.#.#...###..#.....#",
    "#.###.#.###.#.###.#...##..#.#.#.###.#",
    "#.###.#..#..#..#..#.#....#....#.###.#",
    "#.###.#...#....##..#..#.......#.###.#",
    "#.....#.####....##.#..#.#..##.#.....#",
    "#######.#.#.#.#.#.#.#.#.#.#.#.#######",
    "........#..##.#.#.#..####...#........",
    "..###.#.###.#..#.....###.....###..###",
    "#####..###.#..#..#.##..###.#...#...#.",
    "#####.##..##...##.#..########.#..#.##",
    ".##..#...####..###....#...#.#.###..##",
    ".#..###..####.#.#.####.####..##.###..",
    ".#.###..#.##...##.####..#.#.##.#.##..",
    "##..###..##..#....#.##.##.###.##.#.##",
    "#.##.#.#.#...#.....####.#.##.###...##",
    "#....####.#.###.#..##....#...##.#.#.#",
    "###....######.#...##..##.#..#..#..#..",
    "#...###...#.#....#..#....####.##.####",
    ".#####...#.#...#####..###.##...##...#",
    "..#.#####.....#.....#....###..###.#..",
    "..#.#....#.##.#..##..######....#...#.",
    "..#..###.###..#.#.###.#..###.....#.##",
    "##...#.##..#..#.####....##...###.....",
    ".#..####.#..#..#....#.###.#..##.###.#",
    "#..#...##.....#...#.#..........#.....",
    "#.....##.###...#..#.##.###.##.#######",
    "#.##.#....##.#.#.##..###..#.##.##..#.",
    "#.##..####.##.#.#.##.#.#.##.#########",
    "........####..#....#...#.#.##...#....",
    "#######.....#.#.....#....##.#.#.##.##",
    "#.....#....##..##....###....#...#..##",
    "#.###.#.##...##.#.##...#.########.###",
    "#.###.#.###..###.#.##...#..##.####...",
    "#.###.#.#.##.##..#.####.....##.#.##.#",
    "#.....#..##...###...###.#..####.....#",
    "#######...###.###.##....###...#.#####",
]


def _runs(rows, want):
    """A grid as horizontal runs of the cells matching want(ch)."""
    out = []
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            if want(row[x]):
                w = 1
                while x + w < len(row) and want(row[x + w]):
                    w += 1
                out.append((x, y, w))
                x += w
            else:
                x += 1
    return out


def word_svg(word):
    x0, parts = 0, []
    for c in word:
        g = LETTERS[c]
        # two scanlines to each bitmap row
        for x, y, w in _runs(g, lambda ch: ch == "#"):
            for j in (0, 1):
                parts.append("M%g %gh%dv%gh%dz" % (x0 + x, y + j * .5 + (.5 - WORD_LINE) / 2,
                                                  w, WORD_LINE, -w))
        x0 += len(g[0]) + GAP
    return ('<svg class="mcard__word" viewBox="0 0 %d 9" '
            'aria-hidden="true" focusable="false"><path d="%s"/></svg>'
            % (x0 - GAP, "".join(parts)))


def qr_svg(logo_use):
    """The QR the way the reference draws it: rounded finder eyes with a
       dot in the middle, data modules as squares with a hairline gap, and
       a logo tile knocked out of the centre."""
    n = len(QR)
    finder = [(0, 0), (n - 7, 0), (0, n - 7)]

    def in_finder(x, y):
        return any(fx <= x < fx + 7 and fy <= y < fy + 7 for fx, fy in finder)

    c0, c1 = n // 2 - 4, n // 2 + 5           # the 9 x 9 knockout
    mods = []
    for y, row in enumerate(QR):
        for x, ch in enumerate(row):
            if ch != "#" or in_finder(x, y) or (c0 <= x < c1 and c0 <= y < c1):
                continue
            mods.append("M%g %gh.84v.84h-.84z" % (x + .08, y + .08))
    eyes = []
    for fx, fy in finder:
        eyes.append('<rect x="%.1f" y="%.1f" width="6" height="6" rx="1.7" '
                    'fill="none" stroke="currentColor" stroke-width="1"/>'
                    '<circle cx="%.1f" cy="%.1f" r="1.55"/>'
                    % (fx + .5, fy + .5, fx + 3.5, fy + 3.5))
    tile = ('<rect x="%.1f" y="%.1f" width="7" height="7" rx="1.9" '
            'fill="none" stroke="currentColor" stroke-width=".9"/>'
            '<svg x="%.1f" y="%.1f" width="5" height="5" viewBox="0 0 31 31">'
            '<use href="#%s"/></svg>'
            % (c0 + 1, c0 + 1, c0 + 2, c0 + 2, logo_use))
    return ('<svg class="mcard__qr" viewBox="-1 -1 %d %d" fill="currentColor" '
            'role="img" aria-label="QR code for %s">%s%s%s</svg>'
            % (n + 2, n + 2, SITE_QR_URL,
               '<path d="%s"/>' % "".join(mods), "".join(eyes), tile))


if __name__ == "__main__":
    print(len(word_svg("SEAN")), len(qr_svg("sd_www")))
