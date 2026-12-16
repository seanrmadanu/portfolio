import os, sys
from urllib.parse import quote

OUT = sys.argv[1]
os.makedirs(os.path.join(OUT, "terminal"), exist_ok=True)
V = "103"
ISLAND_V = "100"
X = "xxxxx"
def xs(n): return " ".join([X]*n)

NAME  = "Sean Raj Madanu"
EMAIL = "seanrmadanu@gmail.com"
GH    = "https://github.com/seanrmadanu"
LI    = "https://www.linkedin.com/in/seanrajmadanu/"
CV    = "assets/Sean-Raj-Madanu-Resume.pdf"
# Sean's private visitor log (Projects/portfolio-visitors, deployed on
# Vercel): the origin it is served from, e.g. "https://srm-visitors.vercel.app".
# Empty = no tracking tag on any page.
VISITORS = "https://srm-stats.vercel.app"
VISITORS_TAG = (f'\n<script src="{VISITORS}/t.js" async></script>' if VISITORS else "")

#  Set this to the published address and every canonical, og:url and
#  og:image below becomes absolute.  Left empty the tags still emit, just
#  relative -- which is valid for canonical and ignored for og:url, rather
#  than shipping a guessed domain.
SITE_URL = ""

# Shared navigation for articles and the Computer demo.
PAGES = [("projects.html", "01", "Projects"),
         ("computer.html", "02", "Computer"),
         ("workshop.html", "03", "Workshop"),
         ("trails.html", "04", "Trails"),
         ("contact.html", "05", "Contact")]

PERSON_LD = '''
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Sean Raj Madanu",
  "jobTitle": "Software Engineer",
  "email": "mailto:seanrmadanu@gmail.com",
  "telephone": "+1-818-984-8246",
  "address": {"@type": "PostalAddress", "addressLocality": "Los Angeles",
              "addressRegion": "CA", "addressCountry": "US"},
  "alumniOf": {"@type": "CollegeOrUniversity",
               "name": "California State University, Northridge"},
  "knowsAbout": ["Applied AI", "Computer vision", "iOS development",
                 "macOS development", "Backend engineering"],
  "sameAs": ["https://github.com/seanrmadanu",
             "https://www.linkedin.com/in/seanrajmadanu/"]
}
</script>'''


def terminal_header(links):
    return f"""<div class="paper" aria-hidden="true"></div>

<div class="rail" aria-hidden="true">
  <div class="rail__txt">{" / ".join(["SEAN RAJ MADANU", "LOS ANGELES", "APPLIED AI", "COMPUTER VISION", "iOS", "macOS", "PORTFOLIO"] * 2)}</div>
</div>

<div class="hud hud--bl" aria-hidden="true"><span class="hud__dot"></span><b>LOS ANGELES</b> — <time data-clock>00:00:00</time></div>
<div class="hud hud--br" aria-hidden="true">lat <b>34.03</b> / lon <b>118.44</b><br>scroll <b data-scroll>000</b>%</div>

<header class="masthead">
  <div class="band band--menu" aria-hidden="true"><video class="band__v" src="assets/img/footer/menu-band.mp4" muted loop playsinline preload="auto" disablepictureinpicture></video></div>
  <div class="wrap masthead__in">
    <a class="wordmark" href="index.html">
      <span class="wordmark__mark" aria-hidden="true"></span>
      <span class="wordmark__name">{NAME}</span>
      <span class="wordmark__sub">portfolio</span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu">
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>
    </button>
    <nav class="nav" id="nav" data-open="false" aria-label="Primary">
{links}
      <button class="theme" type="button" aria-label="Switch theme">
        <svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" stroke-linecap="round"/></svg>
        <svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2Z" stroke-linejoin="round"/></svg>
      </button>
    </nav>
  </div>
</header>"""


def head(title, page, desc):
    links = "\n".join(
        '        <a href="%s"%s><i>%s</i>%s</a>' % (f, ' aria-current="page"' if f == page else '', n, lbl)
        for f, n, lbl in PAGES)
    fonts = """<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@300;400;500;600;700;800&family=Jacquard+24&display=swap" rel="stylesheet">
"""
    nav = terminal_header(links)
    styles = f'<link rel="stylesheet" href="assets/css/site.css?v={V}">'
    if page != "computer.html":
        styles += '''
<script>if(location.protocol!=='file:' && !matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('ascii-pending');setTimeout(()=>document.documentElement.classList.remove('ascii-pending'),4000)}</script>'''
    return f'''<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{SITE_URL + page}">
<meta property="og:type" content="{'profile' if page == 'index.html' else 'article'}">
<meta property="og:site_name" content="{NAME}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">{(chr(10) + '<meta property="og:url" content="' + SITE_URL + page + '">') if SITE_URL else ''}
<meta property="og:image" content="{SITE_URL + 'assets/img/og.jpg' if SITE_URL else 'assets/img/og.jpg'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{NAME} — software engineer, Los Angeles">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{SITE_URL + 'assets/img/og.jpg' if SITE_URL else 'assets/img/og.jpg'}">
<meta name="color-scheme" content="light dark">
<link rel="icon" type="image/svg+xml" href="assets/img/favicons/favicon.svg?v={V}">
<link rel="icon" type="image/png" sizes="32x32" href="assets/img/favicons/favicon-32x32.png?v={V}">
<link rel="apple-touch-icon" href="assets/img/favicons/favicon-180x180.png?v={V}">
<link rel="manifest" href="site.webmanifest">{PERSON_LD if page == "index.html" else ""}
{fonts}{styles}
<script>document.documentElement.classList.replace('no-js','js');try{{document.documentElement.dataset.theme=localStorage.getItem('srm-theme')==='dark'?'dark':'light'}}catch(e){{document.documentElement.dataset.theme='light'}}</script>
</head>
<body id="top" data-page="{page.replace('.html','')}">
<a class="skip" href="#main">Skip to content</a>
{nav}
<main id="main">
'''

import math

ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M5 19L19 5M9 5h10v10" stroke-linecap="round" stroke-linejoin="round"/></svg>'

def axis(steps=13):
    return f'  <div class="axis" aria-hidden="true"><div class="axis__nums" data-steps="{steps}"></div></div>\n'

def shead(no, title, meta=""):
    return f'''    <div class="shead">
      <span class="shead__no">{no}</span>
      <h2 class="shead__t">{title}</h2>
      <span class="shead__meta">{meta}</span>
    </div>
'''

def pagehead(tag, title, intro, idx="", back=None):
    b = (f'  <p class="tag reveal"><a class="back" href="{back[0]}">&larr; {back[1]}</a></p>\n'
         if back else "")
    return f'''<section class="pagehead wrap">
{b}  <p class="tag reveal">{tag}</p>
  <h1 class="pagehead__t reveal">{title}</h1>
  <div class="pagehead__row reveal">
    <p class="prose">{intro}</p>
    <p class="tag">{idx}</p>
  </div>
</section>
<div class="wrap">{axis()}</div>
'''


def panel(inner, cls=""):
    return f'<div class="panel {cls}"><div class="panel__in">{inner}</div></div>'

def card(no, kicker, title, body):
    return panel(f'''
        <div class="card__no"><span>{no}</span><span>{kicker}</span></div>
        <h3 class="card__t">{title}</h3>
        <p class="card__d">{body}</p>''')


def plate(label, mod=""):
    return (f'<div class="plate {mod}" aria-hidden="true">'
            f'<div class="plate__in"><span class="plate__label">{label}</span></div></div>')

def fig(no, mod=""):
    return f'''<figure class="fig reveal">
          {plate(X, mod)}
          <figcaption><b>fig. {no}</b><span>{X} — {X}</span></figcaption>
        </figure>'''

def spec(rows):
    r = "\n".join(
        f'        <div class="spec__row"><span class="spec__k">{k}</span>'
        f'<span class="spec__v">{v}</span></div>' for k, v in rows)
    return f'      <div class="spec">\n{r}\n      </div>'

def index_rows(items):
    out = '<div class="index">\n'
    for href, no, title, desc in items:
        out += f'''    <a class="index__row reveal" href="{href}">
      <span class="index__no">{no}</span>
      <span>
        <span class="index__t">{title}</span>
        <span class="index__d">{desc}</span>
      </span>
      <span class="index__go" aria-hidden="true">{ARROW}</span>
    </a>
'''
    return out + '  </div>\n'


CASE_STUDIES = [
    ("project-island.html", "01", "Island",
     "A Dynamic Island for the MacBook notch that hosts my Mac tools: "
     "listening alerts, AI usage limits, per-app volume, and more"),
    ("project-moneyapp.html", "02", "MoneyApp",
     "iPhone finance app with transaction import, receipt capture, and budgets "
     "that account for fixed expenses"),
    ("project-nova.html", "03", "Nova",
     "Tender\u2019s voice and chat assistant for spending analysis and "
     "user-approved ledger updates"),
    ("project-racing-trainer.html", "04", "Racing Trainer",
     "macOS racing practice tool with video-based turn guidance and "
     "timestamped replay review"),
    ("project-air-mouse.html", "05", "Air Mouse",
     "Webcam-based pointer control with custom gestures, motion filtering, "
     "and input recovery"),
    ("project-student-bazaar.html", "06", "Student Bazaar",
     "Backend identity for a team-built campus marketplace. Two authentication "
     "paths share one account model"),
    ("project-productivity.html", "07", "Context-Aware Productivity Assistant",
     "Product architecture for deterministic reminder scheduling, context "
     "ranking, and LLM-generated wording"),
    ("project-sprite-vault.html", "08", "Sprite Vault",
     "macOS inventory scanner that reads a game collection screen into "
     "structured records against a 117-entry catalog"),
]


def webp_size(path):
    """Intrinsic size straight out of the WebP header, so every <img> can
       carry width/height and the browser reserves the box before the byte
       arrives.  Handles the three chunk layouts (lossy, lossless, extended)."""
    with open(path, "rb") as f:
        head = f.read(30)
    if head[:4] != b"RIFF" or head[8:12] != b"WEBP":
        return None
    tag = head[12:16]
    if tag == b"VP8 ":
        w = int.from_bytes(head[26:28], "little") & 0x3FFF
        h = int.from_bytes(head[28:30], "little") & 0x3FFF
        return w, h
    if tag == b"VP8L":
        b = int.from_bytes(head[21:25], "little")
        return (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1
    if tag == b"VP8X":
        w = int.from_bytes(head[24:27], "little") + 1
        h = int.from_bytes(head[27:30], "little") + 1
        return w, h
    return None


def photo(src, alt, no, cap):
    """A real photograph in the plate's clothes."""
    d = webp_size(os.path.join(OUT, src)) if src.endswith(".webp") else None
    dim = ' width="%d" height="%d"' % d if d else ""
    return f'''<figure class="fig reveal">
          <div class="shot"><img src="{quote(src)}" alt="{alt}"{dim} loading="lazy"
               decoding="async"></div>
          <figcaption><b>fig. {no}</b><span>{cap}</span></figcaption>
        </figure>'''


def solid(label=X):
    return ('<div class="plate plate--solid" aria-hidden="true">'
            '<div class="plate__in"><span class="plate__label">%s</span></div></div>' % label)

def compose(score="a", states=4, no="01"):
    """A pinned stage whose blocks recompose on a 12-column grid per scroll step."""
    return f'''<section class="compose compose--{score}" data-states="{states}" data-state="0">
  <div class="compose__track">
    <div class="compose__stage">
      <div class="compose__area">
        <div class="compose__cols" aria-hidden="true"></div>
        <div class="compose__frame" aria-hidden="true"></div>
        <span class="compose__step" aria-hidden="true">01 / {states:02d}</span>
        <span class="compose__rule" aria-hidden="true"></span>
        <span class="compose__mark" aria-hidden="true">{X}</span>

        <h2 class="blk blk--head">{X}<br>{X}</h2>
        <p class="blk blk--meta">{X} {no}<br>{X}<small>{X} / {X}</small></p>
        <div class="blk blk--body">
          <p>{xs(26)}.</p>
          <p>{xs(18)}.</p>
        </div>
        <figure class="blk blk--img blk--img1">{solid()}</figure>
        <figure class="blk blk--img blk--img2">{solid()}</figure>
        <p class="blk blk--num">00/{states:02d}</p>
      </div>
    </div>
  </div>
</section>

'''


import glyphs
import membercard

# =============================================================
#  SD card
#  Traced from the reference render at reference/sd-card.png.
#  The card there measures 261 x 347 px; every figure below is a
#  measurement off that file scaled into a 240 x 320 viewBox
#  (x * 0.9195, y * 0.9222), not an eyeball:
#    chamfer      45 deg, top-right, 40 units
#    corner r     8
#    wp switch    slot x 0..15  y 66..114, slider x 1..13 y 72..107
#    edge notch   x 0..8   y 108..144
#    label        x 20  y 40.5  w 197  h 240  r 13
#    teeth        inside the label's top edge, y 43.5
#    glyph        31-unit grid, centre (119.5, 159.5), scale 0.92
#    meta type    10.4px mono, baselines 234 / 244.4 / 254.8 / 265.2, x 35
#    grip         x 69  y 295  w 102  h 18  r 4
#  Body #474749 -> #2E2E30, label #1F1F1F -> #111, grip #2A2A2C -> #4E4E4E.
# =============================================================

# Glyphs live in tools/glyphs.py: the star is traced off the reference,
# the other four are drawn on the same 31 x 31 grid so they read as one
# set.  Each is emitted once into <defs> and <use>d by its card.
GLYPHS = ["star", "code", "gear", "tools", "trail", "gh", "li", "www"]

CARD_D = ('M8 0H200L240 40V312A8 8 0 0 1 232 320H8A8 8 0 0 1 0 312'
          'V144H8V108H0V8A8 8 0 0 1 8 0Z')

# One set of gradients and one copy of the glyph, shared by every card.
# Tones are the reference's own, read back out of the PNG in the browser
# (canvas medians, not point samples, so grain cannot skew them):
#   body   L46 bottom-left -> L77 top-right, a diagonal, near-flat sheen
#   label  L21 (#151515) flat, lifting to L28 across 60-88%, then a dark
#          fall to L12 just inside the right edge
#   grip   L45 left -> L105 right
# The label has no vertical gradient at all; an earlier guess at one was
# measuring film grain.
SD_DEFS = ('<svg class="sd-defs" aria-hidden="true" focusable="false">'
           '<defs>'
           '<linearGradient id="sdBody" x1="0" y1="1" x2="1" y2="0">'
           '<stop offset="0" stop-color="#363638"/><stop offset=".2" stop-color="#3A3A3C"/>'
           '<stop offset=".45" stop-color="#3E3E40"/><stop offset=".72" stop-color="#434345"/>'
           '<stop offset="1" stop-color="#4D4D4F"/></linearGradient>'
           '<linearGradient id="sdLabel" x1="0" y1="0" x2="1" y2="0">'
           '<stop offset="0" stop-color="#151515"/><stop offset=".45" stop-color="#151515"/>'
           '<stop offset=".6" stop-color="#1C1C1C"/><stop offset=".88" stop-color="#1C1C1C"/>'
           '<stop offset=".93" stop-color="#131313"/><stop offset=".955" stop-color="#0C0C0C"/>'
           '<stop offset="1" stop-color="#141414"/></linearGradient>'
           '<linearGradient id="sdFoot" x1="0" y1="0" x2="0" y2="1">'
           '<stop offset=".78" stop-color="#000" stop-opacity="0"/>'
           '<stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient>'
           '<linearGradient id="sdGrip" x1="0" y1="0" x2="1" y2="0">'
           '<stop offset="0" stop-color="#2D2D2D"/><stop offset=".5" stop-color="#505050"/>'
           '<stop offset="1" stop-color="#696969"/></linearGradient>'
           '<linearGradient id="sdWp" x1="0" y1="0" x2="1" y2="0">'
           '<stop offset="0" stop-color="#3A3A3D"/><stop offset="1" stop-color="#5A5A5F"/>'
           '</linearGradient>'
           '<clipPath id="sdClipCard"><path d="' + CARD_D + '"/></clipPath>'
           + "".join(glyphs.svg_group(g, "sd_" + g) for g in GLYPHS)
           + '</defs></svg>')


def sd(lines, glyph="star"):
    """One card in the reference's material: body, raised rim, recessed
       label, a glyph, four lines of mono, bottom grip."""
    d = CARD_D
    lx, ly, lw, lh, lr = 18.5, 40.5, 201, 239, 13
    tx = lx + 15.5
    cx = lx + lw / 2.0
    o = ['<svg class="sd" viewBox="0 0 240 320" aria-hidden="true" focusable="false">']
    o.append('<path class="sd__body" d="%s" fill="url(#sdBody)"/>' % d)
    # The frame is not flat.  Across the reference's left rail the
    # luminance runs 53 at the edge, 80 two units in, 45 at seven, then
    # 62 on the plateau: a raised rim with a groove behind it.  Stroking
    # the outline inside its own clip lays those bands down without
    # having to offset a path that has a chamfer and a notch in it.
    o.append('<g clip-path="url(#sdClipCard)">')
    o.append('<path d="%s" fill="none" stroke="#343436" stroke-width="22"/>' % d)
    o.append('<path class="sd__edge" d="%s" fill="none" stroke="#414143" '
             'stroke-width="12"/>' % d)
    o.append('<path d="%s" fill="none" stroke="#1F1F21" stroke-width="5"/>' % d)
    o.append('<rect x="0" y="0" width="240" height="320" fill="url(#sdFoot)"/>')
    o.append('</g>')
    o.append('<rect x="0" y="66" width="15" height="48" fill="#202022"/>')
    o.append('<rect class="sd__wp" x="1" y="72" width="12" height="35" rx="2.5" '
             'fill="url(#sdWp)"/>')
    g = (lx, ly, lw, lh, lr)
    o.append('<rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="#272729"/>'
             % (lx - 2.5, ly - 2.5, lw + 5, lh + 5, lr + 2))
    o.append('<rect class="sd__label" x="%g" y="%g" width="%g" height="%g" rx="%g" '
             'fill="url(#sdLabel)"/>' % g)
    o.append('<rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="none" '
             'stroke="rgba(255,255,255,.055)"/>' % g)
    o.append('<path class="sd__teeth" d="M%g 42H%g" stroke="#2D2D2D" stroke-width="3.2" '
             'stroke-dasharray="2 3"/>' % (lx + 8, lx + lw - 8))
    # The reference's mark sits at 12% of the card width; Sean asked for
    # bigger, so these run at 24% and move up to 143 to stay balanced
    # against the type block that starts at 227.
    gs = 1.85
    o.append('<use class="sd__star" href="#sd_%s" transform="translate(%g %g) '
             'scale(%g)"/>' % (glyph, cx - 31 * gs / 2.0, 143 - 31 * gs / 2.0, gs))
    o.append('<g class="sd__meta" font-size="10.4" '
             'text-rendering="geometricPrecision">')
    for i, (t, dim) in enumerate(lines):
        o.append('<text class="sd__line%s" x="%g" y="%g">%s</text>'
                 % (' is-dim' if dim else '', tx, 234 + i * 10.43, t))
    o.append('</g>')
    o.append('<rect x="70" y="294" width="94" height="20" rx="5" fill="#16161A"/>')
    o.append('<rect class="sd__grip" x="73" y="297.5" width="87" height="12" rx="4" '
             'fill="url(#sdGrip)"/>')
    o.append('</svg>')
    return "".join(o)


#  href, count, glyph, and the card's own printed lines
#  The key also picks the section's accent, which the original site already
#  assigned: projects blue (Work's colour), workshop amber, trails green.
#  It colours the glyph and the grip bar.
DESK_ITEMS = [
    ("work",     "projects.html", "08", "code",  "7F3A-09C1", "0X8A4F2E"),
    ("workshop", "workshop.html", "04", "tools", "C40E-18B5", "0XD72B91"),
    ("trails",   "trails.html",   "18", "trail", "9A57-3F0C", "0X1E6C44"),
]

DESK_NAMES = {"projects.html": "Projects", "workshop.html": "Workshop",
              "trails.html": "Trails"}

#  Contact is its own object in the next scroll: a member card modelled on
#  the GO DOT team cards Sean supplied (reference/member-card.webp) -- white
#  card, black-ruled frame, dot-art portrait over a black name bar, role in
#  braces, ruled fields, a QR, and a grey strip along the bottom.
#  The portrait is Sean's engraving of the winking owl,
#  assets/img/card/owl.webp (original in reference/owl-engraving.webp),
#  cropped from the top to the portrait's 1.27:1.
SITE_PUBLIC = membercard.SITE_QR_URL
SITE_LABEL = SITE_PUBLIC.split("://", 1)[1].rstrip("/")


def credential():
    """The member card.

    Measured off the SUN card in reference/member-card.webp, which is
    350 x 220 px:

      card      350 x 220, radius 10, white, hairline grey edge
      frame     inset 9 all round -> 332 x 202, 1.5px black rule, radius 4
      columns   two equal halves of the frame, 166 each
      left      art 130.5 tall, then the black name bar, 36
      right     role in braces 38.75 tall, then ruled rows 13.5 each,
                then the QR -- the reference has four rows; this card has
                two, and the space they leave goes to a bigger QR
      strip     the full width, 36 tall, grey

    The CSS carries those numbers as percentages and cqw, so it is the
    reference's geometry at any size.
    """
    ext = ' target="_blank" rel="noopener noreferrer"'
    return ('<section class="cred wrap" id="contact">\n'
            '  <div class="shead">\n'
            '    <span class="shead__no">01</span>\n'
            '    <h2 class="shead__t">Contact</h2>\n'
            '  </div>\n'
            '  <div class="mstage reveal" data-tilt>\n'
            '    <article class="mcard" aria-label="Contact card">\n'
            '      <div class="mcard__frame">\n'
            '        <div class="mcard__art"><img class="mcard__owl" '
            'src="assets/img/card/owl-720.webp" '
            'srcset="assets/img/card/owl-720.webp 720w, assets/img/card/owl.webp 1254w" '
            'sizes="(min-width: 760px) 342px, 47vw" width="1254" height="986" '
            'alt="" decoding="async"></div>\n'
            '        <h3 class="mcard__bar"><span class="mcard__name">Sean</span></h3>\n'
            '        <div class="mcard__info">\n'
            '          <p class="mcard__role"><span aria-hidden="true">{</span>'
            '<span class="mcard__rt">AI Engineer</span>'
            '<span aria-hidden="true">}</span></p>\n'
            '          <dl class="mcard__rows">\n'
            '            <div class="mcard__r"><dt>NAME_</dt>'
            '<dd class="mcard__v mcard__v--name">%(name)s</dd></div>\n'
            '            <div class="mcard__r"><dt>MAIL_</dt>'
            '<dd class="mcard__v"><a href="mailto:%(email)s">%(email)s</a></dd></div>\n'
            '          </dl>\n'
            '          <div class="mcard__qrbox">%(qr)s</div>\n'
            '        </div>\n'
            '        <div class="mcard__strip">\n'
            '          <nav class="mcard__social" aria-label="Profiles">'
            '<a href="%(gh)s"%(ext)s aria-label="GitHub">'
            '<svg viewBox="0 0 31 31" aria-hidden="true" focusable="false">'
            '<use href="#sd_gh"/></svg></a>'
            '<a href="%(li)s"%(ext)s aria-label="LinkedIn">'
            '<svg viewBox="0 0 31 31" aria-hidden="true" focusable="false">'
            '<use href="#sd_li"/></svg></a></nav>\n'
            '          <a class="mcard__site" href="%(site)s" data-scram="fixed">%(label)s</a>\n'
            '        </div>\n'
            '      </div>\n'
            '      <span class="mcard__shade" aria-hidden="true"></span>\n'
            '      <span class="mcard__glare" aria-hidden="true"></span>\n'
            '    </article>\n'
            '  </div>\n'
            '</section>\n\n'
            % {"word": "",
               "name": NAME, "email": EMAIL, "qr": membercard.qr_svg("sd_www"),
               "gh": GH, "li": LI, "ext": ext, "site": SITE_PUBLIC,
               "label": SITE_LABEL})


def desk():
    cards = []
    for key, href, n, glyph, node, sig in DESK_ITEMS:
        face = sd([("SRS-%s" % n, True), ("NODE: %s" % node, False),
                   ("SIG: %s" % sig, False), ("ORBITAL: LOCKED", False)], glyph)
        cards.append('      <a class="folder folder--%s" href="%s">%s'
                     '<span class="folder__name">%s</span>'
                     '<span class="folder__n">[ %s ]</span></a>'
                     % (key, href, face, DESK_NAMES[href], n))
    rows = "\n".join(cards)
    return ('<section class="desk wrap">\n'
            '  <div class="shead">\n'
            '    <span class="shead__no">00</span>\n'
            '    <h2 class="shead__t">Sections</h2>\n'
            '    <span class="shead__meta">three cards / pick one</span>\n'
            '  </div>\n'
            '  %s\n'
            '  <div class="desk__row">\n%s\n  </div>\n%s</section>\n\n%s'
            % (SD_DEFS, rows, axis(), credential()))

WINDOW = """<div class="win" id="win" role="dialog" aria-modal="true" aria-label="Section">
  <div class="win__scrim"></div>
  <div class="win__box">
    <div class="win__inner">
      <div class="win__bar">
        <button class="win__back" type="button" aria-label="Back" hidden>&#9666;</button>
        <span class="win__title"></span>
        <span class="win__meta"></span>
        <button class="win__close" type="button" aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="win__body"></div>
    </div>
  </div>
</div>
"""

def nextup(href, kicker, title):
    return f'''<section class="wrap">
  <div class="nextup">
    <a href="{href}">
      <span class="nextup__k">{kicker}</span>
      <span class="nextup__t">{title}</span>
    </a>
    {ARROW.replace('stroke-width="1.3"', 'stroke-width="1"')}
  </div>
</section>
'''


def terminal_footer():
    nav = "\n".join(f'          <li><a href="{f}">{n}</a></li>' for f, n in [("index.html", "Home")] + [(href, label) for href, _, label in PAGES])
    out = "\n".join(
        f'          <li><a href="{h}"{" target=_blank rel=noopener" if h.startswith("http") else ""}>{n}</a></li>'
        for h, n in [(GH, "GitHub"), (LI, "LinkedIn"), (CV, "Résumé")])
    return f'''<footer class="colophon">
  <div class="band band--foot" aria-hidden="true"><video class="band__v" src="assets/img/footer/footer-band.mp4" muted loop playsinline preload="auto" disablepictureinpicture></video></div>
  <div class="wrap">
    {axis(17)}
    <div class="colophon__grid">
      <div>
        <h3><a href="index.html">{NAME}</a></h3>
        <p class="prose" style="font-size:12px;max-width:34ch">Software engineer in
        Los Angeles. Applied AI, computer vision, and native Apple apps.</p>
      </div>
      <div>
        <h3>Pages</h3>
        <ul>
{nav}
        </ul>
      </div>
      <div>
        <h3>Elsewhere</h3>
        <ul>
{out}
        </ul>
      </div>
      <div>
        <h3>Contact</h3>
        <ul>
          <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
          <li>Los Angeles, California</li>
          <li><a href="#top">Back to top</a></li>
        </ul>
      </div>
    </div>
    <div class="colophon__note">
      <span>&copy; <span data-year>2026</span> {NAME}</span>
      <span>Los Angeles // open to relocation</span>
    </div>
  </div>
</footer>'''


def foot():
    return f"""</main>
{terminal_footer()}
<script src="assets/js/site.js?v={V}" defer></script>
<script src="assets/js/portfolio.js?v={V}" defer></script>
<script type="module">if (document.documentElement.classList.contains("ascii-pending")) import("./assets/js/reveal.js?v={V}")</script>{VISITORS_TAG}
</body>
</html>
"""


def save_page(name, markup):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as output:
        output.write(markup)
    # Keep comparison URLs working without maintaining a second portfolio.
    redirect("terminal/" + name, "../" + name, f"Moved — {NAME}")


def write(name, body, title, desc):
    save_page(name, head(title, name, desc) + body + foot())


def redirect(name, to, title):
    """Forward old bookmarks to their current pages."""
    open(os.path.join(OUT, name), "w", encoding="utf-8").write(
        f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{to}">
<meta http-equiv="refresh" content="0; url={to}">
<style>body{{background:#0C0C0D;color:#F1F1ED;font:14px/1.6 ui-monospace,monospace;
padding:3rem}}a{{color:inherit}}</style>
</head>
<body>
<p>This page moved to <a href="{to}">{to}</a>.</p>
<script>location.replace("{to}" + location.search + location.hash);</script>
</body>
</html>
''')


# ======================= projects =======================
RECOGNITION = [
    ("2nd place, SS12 Code for a Cause, CSUN (2025)",
     "Co-developed HabbitDoc, a weekend hackathon project that used "
     "milestone-triggered AR character rewards to support habit formation for "
     "people with ADHD."),
    ("Selected, CSUN AI Jam",
     "Designed a campus engagement concept for event recommendations, "
     "interest-based peer matching, and activity suggestions within existing "
     "student workflows."),
    ("Presenter, CSUN Senior Design",
     "Presented system architecture, implementation decisions, and engineering "
     "trade-offs."),
    ("Gaming and language",
     "Examined how online gaming communities use shorthand and adapt "
     "communication under gameplay constraints, drawing on observation and "
     "academic sources."),
    ("Voyager Golden Record",
     "Analyzed the assumptions behind communicating with an audience that shares "
     "neither the sender’s language nor cultural context."),
]

write("projects.html",
      pagehead("Index // Projects", "Projects",
               "Projects in macOS utilities, personal finance, applied AI, computer "
               "vision, and backend engineering.",
               "08 projects") + f'''
<div class="wrap"><div class="btn-row reveal"><a class="btn" href="computer.html">Try the interactive demos {ARROW}</a></div></div>
<section class="section wrap">
{shead("01", "Case studies")}
  {index_rows(CASE_STUDIES)}
</section>

<section class="section wrap">
{shead("02", "Automation and tools", "four")}
  <div class="grid grid--2">
    <div class="reveal">{card("01", "Implemented", "ChatResume",
      "A macOS watcher for one chat in the ChatGPT desktop app. When the usage limit "
      "resets, it checks what happened after my last prompt, then re-sends the prompt "
      "or asks the chat to continue. It reads the reset time from the app’s own "
      "usage menu and has a dry-run mode that does everything except press Return.")}</div>
    <div class="reveal">{card("02", "Implemented", "AutoCal",
      "Built a Python and Flask service that extracts an event title, date, and time "
      "from Telegram messages. I traced a deployment 404 to an endpoint mismatch "
      "between the serverless relay and the service.")}</div>
    <div class="reveal">{card("03", "Implemented", "Behind Me",
      "A menu bar app that uses the webcam and Apple Vision to warn when someone it "
      "doesn’t know is behind me, with a rough distance from shoulder width "
      "(about ±30%). People I add are shown calmly, with no sound. Nothing is "
      "saved or sent. It also runs as a tool inside Island.")}</div>
    <div class="reveal">{card("04", "Concept", "Lookout",
      "A laptop utility for short breaks in shared spaces. Arm it before stepping "
      "away, and it plays an audible warning if someone uses the keyboard or "
      "trackpad while you\u2019re gone.")}</div>
  </div>
</section>

<section class="section wrap">
{shead("03", "Recognition and research", "five")}
  <div class="notes">
    {"".join(f'<div class="note reveal"><h3>{t}</h3><p class="prose">{d}</p></div>'
             for t, d in RECOGNITION)}
  </div>
{axis(15)}
</section>

{nextup("workshop.html", "next", "Workshop")}''',
      f"Projects \u2014 {NAME}",
      "Case studies and tools in iOS development, applied AI, computer vision, "
      "automation, and backend engineering.")


# ======================= case studies =======================
def shots_for(slug):
    """Any WebP dropped into assets/img/projects/<slug>/ becomes a figure
       row on that case study, in filename order.  A captions.txt beside
       them (one line per file, `filename | caption`) names them; without
       it the filename stem is used.  Nothing there, no section -- so a
       study with no screenshots reads exactly as it does today."""
    rel = "assets/img/projects/%s" % slug
    folder = os.path.join(OUT, rel)
    if not os.path.isdir(folder):
        return ""
    files = sorted(f for f in os.listdir(folder)
                   if f.lower().endswith(".webp") and not f.startswith("."))
    if not files:
        return ""
    caps = {}
    cp = os.path.join(folder, "captions.txt")
    if os.path.exists(cp):
        for line in open(cp, encoding="utf-8"):
            if "|" in line:
                k, v = line.split("|", 1)
                caps[k.strip()] = v.strip()
    figs = ""
    for i, f in enumerate(files, 1):
        stem = os.path.splitext(f)[0]
        cap = caps.get(f, stem.replace("-", " ").replace("_", " "))
        figs += photo(rel + "/" + f, cap, "%02d" % i, cap)
    # interface captures run wide (the notch strip is ~3:1); cropping them to
    # the photo frame cuts the UI in half, so they get a full-width column
    wide = any((lambda d: d and d[0] > 1.8 * d[1])(webp_size(os.path.join(folder, f)))
               for f in files)
    return f'''<section class="section wrap">
{shead("00", "Screens", "%d" % len(files))}
  <div class="gallery{" gallery--ui" if wide else ""}">{figs}</div>
</section>

'''


def study(name, title, tag, intro, status, blocks, links=(), nxt=None):
    shots = shots_for(name)
    secs = ""
    for i, (h, paras) in enumerate(blocks, 1):
        body = "".join(f'<p class="prose">{p}</p>' for p in paras)
        secs += f'''<section class="section wrap">
{shead(f"{i:02d}", h)}
  <div class="reveal">{body}</div>
</section>

'''
    link_row = ""
    if links:
        link_row = '<section class="section wrap"><div class="btn-row reveal">' + "".join(
            f'<a class="btn btn--ghost" href="{h}"'
            f'{" target=_blank rel=noopener" if h.startswith("http") else ""}>{l} {ARROW}</a>'
            for l, h in links) + '</div></section>\n\n'
    nx = nextup(*nxt) if nxt else ""
    return (pagehead(tag, title, intro, status, back=("projects.html", "All projects"))
            + shots + secs + link_row + nx)


write("project-island.html", study(
    "island", "Island", "Case study // 01",
    "Built a Dynamic Island for the MacBook’s camera notch that hosts every Mac "
    "tool I’ve made. Hover the notch and it opens: the time and weather on the "
    "left, running tools in the middle, and now playing with per-app volume on the "
    "right. It has no menu bar icon and no Dock icon.",
    "Native macOS &middot; Swift, SwiftUI, AppKit, Core Audio, Speech, Metal",
    [("One home for every tool", [
        "Each tool conforms to one protocol: a name, an icon, start and stop, and a "
        "SwiftUI settings view. Instead of owning a menu bar icon, a tool posts a row "
        "to the Active column or drops an alert out of the notch. Every tool has its "
        "own switch, remembered across launches.",
        "Awareness listens on-device for my name while I wear headphones. AI Limits "
        "shows Claude and ChatGPT 5-hour and weekly usage from local logs and alerts "
        "when a limit resets. syncType types one message into several text fields at "
        "once. Prompter is a teleprompter under the camera that scrolls with my voice. "
        "Audio Sync streams the Mac’s sound to an iPhone app. Timer, Behind Me and "
        "Air Mouse run there too."]),
     ("Audio and media", [
        "Per-app volume uses Core Audio process taps, from 0 to 150% for each app. At "
        "100% nothing is tapped. Otherwise the app’s sound is routed through "
        "Island, which adds a few milliseconds of delay.",
        "macOS has no public now-playing API, and since macOS 15.4 the private one "
        "only answers Apple’s own apps. Island reads track details from Music and "
        "Spotify and falls back to media keys for other sources, such as a browser "
        "tab."]),
     ("Listening without direction", [
        "Awareness started with SRP-PHAT direction finding, which came within 3° "
        "on a simulated four-mic array. The MacBook’s built-in mic exposes a "
        "single channel, which carries no direction, so the direction overlay became "
        "the notch alert. Tuning the recognizer raised single-word detection from 2 "
        "in 10 to 10 in 10, about 0.4&nbsp;s after the word is spoken."]),
     ("Tools anyone can add", [
        "A custom tool is a folder with a tool.json and a program in any language. "
        "Island runs it while it’s on and turns the JSON lines it prints into a "
        "status, alerts, and Active rows. A new or changed tool stays off until it is "
        "approved by fingerprint, and a tool that floods Island or keeps crashing is "
        "stopped."]),
     ("Testing and performance", [
        "116 unit tests cover the island’s own logic, AI Limits, AI Updates "
        "detection, and syncType, alongside a 23-check DSP self-test for Awareness. "
        "Moving the music bars to Core Animation and polling less while closed cut "
        "CPU use from about 11% to 8% with music playing. A packaging script builds a "
        "DMG and signs and notarizes it when given a Developer ID."])],
    (),
    ("project-moneyapp.html", "next case study", "MoneyApp")),
    f"Island — {NAME}",
    "A Dynamic Island for the MacBook notch that hosts Mac tools for listening "
    "alerts, AI usage limits, per-app volume, and more.")


write("project-moneyapp.html", study(
    "moneyapp", "MoneyApp", "Case study // 02",
    "Built a native iPhone app for tracking spending, planning monthly budgets, and "
    "reviewing upcoming bills. Tender combines linked bank accounts, cash balances, "
    "and manually entered transactions in one ledger.",
    "In development &middot; SwiftUI, Swift Charts, Apple Vision, Plaid, Cloudflare",
    [("Budget funding", [
        "Tender reserves fixed expenses before calculating what’s available for "
        "monthly allocations. Users can assign the remaining balance to budget "
        "categories and review imported purchases against those allocations. "
        "Recurring payments support three schedules for weekly, monthly, and "
        "yearly bills."]),
     ("Transaction and receipt workflows", [
        "The app supports bank imports through Plaid, manual entry, and cash "
        "tracking. On-device text recognition extracts details from receipt images. "
        "Users can review and match imported purchases and keep the original "
        "attachments with their ledger records."])],
    [("MoneyApp repository", "https://github.com/seanrmadanu/MoneyApp"),
     ("Tender documentation",
      "https://github.com/seanrmadanu/MoneyApp/blob/main/Current/README.md")],
    ("project-nova.html", "next case study", "Nova")),
    f"MoneyApp — {NAME}",
    "An iPhone finance app for bank transactions, receipts, recurring bills, and "
    "monthly budgeting.")


write("project-nova.html", study(
    "nova", "Nova", "Case study // 03",
    "Developed a voice and chat assistant for Tender. Nova answers questions about "
    "spending, searches the ledger by merchant, category, or account, and presents "
    "the transactions behind its answers.",
    "In development &middot; iOS, voice interaction, on-device AI",
    [("User-approved actions", [
        "Nova grew out of a general-purpose assistant design built around "
        "persistent user context — structured preferences, conversation history, "
        "and vector retrieval. Narrowing it to one app’s ledger is what made the "
        "actions safe to execute.",
        "Nova interprets supported requests and hands the action to Tender’s app "
        "logic. A request such as “set my grocery budget to $300” produces a "
        "preview for the user to approve before it saves. Ledger calculations use "
        "the app’s own records and budget rules."]),
     ("Voice and validation", [
        "Users can type or speak a request and hear the response aloud. The Nova "
        "integration run passed 227 core tests and 13 focused simulator tests."])],
    (),
    ("project-racing-trainer.html", "next case study", "Racing Trainer")),
    f"Nova — {NAME}",
    "Tender’s voice and chat assistant for spending questions, ledger search, "
    "and user-approved changes.")


write("project-racing-trainer.html", study(
    "racing-trainer", "Racing Trainer", "Case study // 04",
    "Built a macOS racing practice tool for The Crew Motorfest. It analyzes live "
    "capture-card footage or recorded video to read the speedometer and minimap and "
    "display experimental turn cues.",
    "Prototype &middot; Swift, SwiftUI, AVFoundation, Apple Vision, Python",
    [("Visual processing", [
        "The app extracts speedometer text with OCR and reconstructs the route from "
        "minimap geometry. A learned segmenter handles ambiguous route crops. "
        "Guidance depends on the age and confidence of those observations, with "
        "unavailable states when the evidence drops below the configured thresholds."]),
     ("Replay and review", [
        "Timestamped review tools let me compare guidance against recorded footage "
        "and inspect when a cue changes or disappears. In two documented replays, "
        "instruction changes dropped from 14 to 6 and 17 to 8. Those results measure "
        "replay stability. Live timing remains under evaluation."])],
    [("Repository and replay results",
      "https://github.com/seanrmadanu/virtual-race-engineer")],
    ("project-air-mouse.html", "next case study", "Air Mouse")),
    f"Racing Trainer — {NAME}",
    "macOS racing practice tool that reads gameplay video to generate experimental "
    "turn guidance.")


write("project-air-mouse.html", study(
    "air-mouse", "Air Mouse", "Case study // 05",
    "Built a webcam-based macOS input utility for pointer movement, clicking, "
    "dragging, scrolling, and custom shortcuts. The application uses MediaPipe to "
    "track 21 hand landmarks and maps recognized poses to native input events.",
    "Sole engineer &middot; Python, MediaPipe, macOS accessibility APIs",
    [("Interaction design", [
        "Air Mouse began as a gesture-controlled smart glove: finger-state sensors, "
        "inertial sensing, a microcontroller, power, and wireless communication. I "
        "kept the interaction model and moved the sensing to a standard webcam, "
        "which removed the hardware from the problem entirely.",
        "Normalized landmarks support pose recognition across changes in "
        "hand position and scale. A state machine turns continuous camera "
        "observations into discrete clicks, drags, and releases."]),
     ("Cursor stability and recovery", [
        "The cursor pipeline applies speed-adaptive smoothing and a velocity-adaptive "
        "dead zone in screen coordinates. The repository reports 0&nbsp;px of cursor "
        "jitter at rest and approximately 13&nbsp;ms of lag while moving.",
        "Gesture debouncing suppresses transient detections. Tracking loss releases "
        "held inputs, including a drag interrupted by occlusion. Lighting, motion "
        "blur, and overlapping fingers remain the main sources of recognition error."]),
     ("Tuning from daily use", [
        "Using it every day changed the defaults. The pointer now follows the index "
        "fingertip instead of the palm, at twice the hand’s travel, so smaller "
        "movements cover the screen. The cursor holds still while a pinch is closed, "
        "so clicks land where I aimed. Pinch thresholds were raised and the time limit "
        "on taps was removed: a pinch without movement is always a click.",
        "The window shows the live state (pointing, pinch held, dragging, scrolling, "
        "cursor parked) and briefly confirms each click or release. Air Mouse also "
        "runs as a tool inside Island, which starts and stops it."]),
     ("Custom gestures", [
        "A recording collects 40 pose samples for a custom gesture. Users can bind a "
        "single pose or an ordered pose sequence to an action. The app validates "
        "sequence prefixes to prevent shorter shortcuts from firing before a longer "
        "sequence finishes."])],
    [("Repository and measurement notes",
      "https://github.com/seanrmadanu/AirMouse/blob/"
      "21e15cac369575f017ae75f4ccc09d70761cac5b/README.md")],
    ("project-student-bazaar.html", "next case study", "Student Bazaar")),
    f"Air Mouse — {NAME}",
    "A macOS input utility that maps webcam-tracked hand landmarks to mouse actions "
    "and custom shortcuts.")


write("project-student-bazaar.html", study(
    "student-bazaar", "Student Bazaar", "Case study // 06",
    "Owned account registration, authentication, and session workflows for a "
    "team-built CSUN marketplace. The platform supports two authentication paths "
    "through one account model.",
    "Backend identity &middot; Node.js, Express, Passport, MySQL, EJS, AWS",
    [("Identity and access", [
        "Password registration requires email verification. Google OAuth accepts two "
        "CSUN email domains, then creates or resolves a local account. Both paths use "
        "the same session-backed account state across protected routes. I contributed "
        "to the authentication views and integrated the identity flow with the "
        "Express and MySQL application."]),
     ("Configuration diagnosis", [
        "Database connections failed because the MySQL pool read different "
        "environment variable names from those supplied by the application "
        "configuration. I isolated the mismatch in the database configuration after "
        "the failure surfaced during authentication.",
        "The marketplace integrated Amazon S3, OpenSearch, and Socket.IO. My "
        "ownership covered identity, access, and account workflows within the "
        "team scope."])],
    [("Résumé", CV)],
    ("project-productivity.html", "next case study",
     "Context-Aware Productivity Assistant")),
    f"Student Bazaar — {NAME}",
    "Backend identity for a CSUN marketplace using email verification, Google OAuth, "
    "and a shared account model.")


write("project-productivity.html", study(
    "productivity", "Context-Aware Productivity Assistant", "Case study // 07",
    "Designed a task assistant that uses context to rank work and decide when a "
    "reminder is warranted. A deterministic policy controls reminder timing and "
    "urgency. An LLM handles wording and task decomposition.",
    "Product design and prototyping &middot; React, Node.js, OpenAI API",
    [("Context ranking", [
        "The policy evaluates three signal groups. Task data covers deadlines, "
        "priority, duration, and recurrence. User signals include communication "
        "preferences, completion history, and snoozes. Environmental signals include "
        "calendar availability, time of day, and weather.",
        "The notification design offers three communication styles. Direct prompts "
        "state the next action. Supportive prompts provide context. "
        "Consequence-oriented prompts describe a possible effect of deferring the "
        "task. All three use the same scheduling decision."]),
     ("Intervention design", [
        "When a task exceeds its estimated duration, the assistant can offer to break "
        "it into subtasks, suggest a smaller action, or defer the reminder. "
        "Longer-term designs cover voice navigation and a break recommendation based "
        "on interaction signals such as inactivity and repeated app switching."]),
     ("Open product decisions", [
        "The original concept used task-completion credits to unlock themes. Repeated "
        "low-effort tasks could inflate credit balances. Difficulty weighting, "
        "duplicate detection, and daily limits remain design options. The current "
        "evidence covers architecture and interaction flows. User impact requires "
        "evaluation."])],
    (),
    ("project-sprite-vault.html", "next case study", "Sprite Vault")),
    f"Context-Aware Productivity Assistant — {NAME}",
    "A task assistant design with deterministic scheduling, context ranking, and "
    "LLM-generated reminder wording.")


write("project-sprite-vault.html", study(
    "sprite-vault", "Sprite Vault", "Case study // 08",
    "Built a macOS application that converts a game collection screen into "
    "structured inventory records. It tracks identity, ownership, level, rarity, "
    "mastery, and locked or lost state against a 117-entry catalog.",
    "Implemented &middot; Swift, ScreenCaptureKit, Apple Vision",
    [("Reading the grid, not the card", [
        "The first scanner read one selected card at a time at approximately "
        "3&nbsp;FPS. I moved recognition to the collection grid, where a calibrated "
        "layout exposes 9&ndash;12 cards per screen. Crop positions come from grid "
        "geometry. The detail panel remains available for a second pass."]),
     ("Recognition and confidence", [
        "Small text degraded when frames were downscaled to 720p. I restored "
        "full-resolution crops, handled wrapped and name-only titles, mapped "
        "in-game aliases to catalog names, and evaluated the top three OCR "
        "candidates. Artwork similarity, OCR, and catalog position inform the "
        "confidence score. The app pauses recognition during scrolling and offers "
        "a multi-scale deep scan for unresolved cards."]),
     ("Checking it against a human", [
        "An independent review of a recording established 49 owned and five "
        "mastered. Comparing those labels with the app\u2019s output exposed a bug "
        "that overstated the mastery count."])],
    [("View source", "https://github.com/seanrmadanu/SpriteVault")],
    ("workshop.html", "next", "Workshop")),
    f"Sprite Vault \u2014 {NAME}",
    "A macOS inventory scanner that reads a game collection screen into "
    "structured records with OCR and artwork matching.")


# ======================= workshop =======================
def bullets(items):
    return '<ul class="bul">' + "".join(
        f'<li><b>{t}</b> {d}</li>' for t, d in items) + '</ul>'

write("workshop.html",
      pagehead("Index // Workshop", "Workshop",
               "Repair notes and hardware projects covering fault isolation, "
               "component replacement, data recovery, and home device control.",
               "electronics &amp; hardware") + f'''
<section class="section wrap">
{shead("01", "Cameras", "repair")}
  <div class="reveal">{bullets([
    ("Optics.", "Replaced a damaged lens element, reseated a seized focus barrel, "
                "and checked the assembly against a focus chart."),
    ("Displays.", "Check ribbon continuity and connector seating before ordering a "
                  "replacement panel."),
    ("Internal components.", "Diagnose faults in card readers, buttons, hinges, "
                             "and flex cables.")])}</div>
</section>

<section class="section wrap">
{shead("02", "Phones", "repair")}
  <div class="reveal">{bullets([
    ("Liquid damage.", "Isolate battery power, clean corrosion, and check for "
                       "shorted rails before re-powering the board."),
    ("Data recovery.", "Stabilize the device long enough to secure a backup before "
                       "assessing the rest of the repair."),
    ("Controls and charging.", "Isolate mechanical, electrical, and software causes "
                               "behind worn button flexes, boot loops, charging "
                               "faults, or loss of touch.")])}</div>
</section>

<section class="section wrap">
{shead("03", "Computers", "repair")}
  <div class="reveal">{bullets([
    ("Operating system recovery.", "Diagnose failed updates, damaged bootloaders, "
                                   "corrupted volumes, and driver conflicts on "
                                   "Windows, macOS, and Linux."),
    ("Storage and data recovery.", "Image failing drives first and work from the image."),
    ("Component replacement.", "Install SSDs, memory, batteries, and fans. Restore "
                               "user data after a clean installation when required.")])}</div>
</section>

<section class="section wrap" id="drivetrain">
{shead("04", "Embedded diagnostics", "investigated")}
  <div class="grid grid--2" style="align-items:start">
    <div class="reveal">
      <h3 class="card__t" style="margin-bottom:.6rem">BLDC drivetrain controller</h3>
      <p class="prose">Integrated a donor motor with a light-electric-vehicle
      controller and investigated telemetry, commutation, and packaging. The dashboard
      reported approximately 15.5&nbsp;mph while comparison testing indicated
      8&ndash;9&nbsp;mph. I traced candidate debug connections on the control board and
      designed a 3D-printed enclosure for the replacement controller.</p>
    </div>
    <div class="reveal">{panel(spec([
        ("Status", "Investigated"),
        ("Dashboard", "~15.5 mph"),
        ("Measured", "8&ndash;9 mph"),
        ("Work", "Telemetry &middot; commutation"),
        ("Output", "3D-printed enclosure")]))}</div>
  </div>
</section>

<section class="section wrap">
{shead("05", "Upcoming builds", "concepts")}
  <div class="grid grid--2">
    <div class="reveal">{card("01", "Concept", "Universal remote",
      "A single controller for TVs and media equipment. Start with devices that use "
      "infrared and support common actions such as power, volume, and input switching.")}</div>
    <div class="reveal">{card("02", "Concept", "Home automation",
      "Explore simple routines for lighting, smart plugs, and sensors. Start with "
      "room-based controls and scheduled scenes, with manual overrides for "
      "everyday use.")}</div>
  </div>
{axis(15)}
</section>

{nextup("trails.html", "next", "Trails &amp; travel")}''',
      f"Workshop — {NAME}",
      "Electronics repair, embedded diagnostics, and project ideas for a universal "
      "remote and home automation.")


# ======================= trails =======================
PHOTO_DIR = "assets/img/photography/"
GALLERIES = [
    ("Switzer Falls Trail",
     "Six photographs from the canyon descent, creek, and falls along "
     "Angeles Crest Highway.",
     "Switzer Falls Trail, 701 Angeles Crest Hwy, Tujunga, CA 91042",
     ["P1012549.webp", "iphone - 15.webp", "iphone - 46.webp", "iphone - 50.webp",
      "iphone - 7.webp", "switzer-falls-01.webp"]),
    ("Josephine Peak",
     "Two photographs from the exposed climb in the San Gabriels.",
     "josephine Peak, California 93550",
     ["9F39960E-A420-4AF5-8842-4BFFB633A5E3_1_102_o.webp", "img 1.webp"]),
    ("New York",
     "Seven photographs from the waterfront and surrounding streets.",
     "Ny",
     ["348A5007-AFC2-4CE9-B50D-66E9A64889D6_1_105_c.webp",
      "57DACAB2-C543-4FFF-834D-9847B60646F7_1_102_o.webp",
      "6A0C5955-3129-470A-96D8-9947E337B66F_1_102_a.webp",
      "B5582A21-4C5C-4D08-BCB1-C6E2AE5A5AA6_1_201_a.webp",
      "ED3C8A9F-28D9-47CC-AD2C-E4ABA72BAD69_1_201_a.webp",
      "Newyork.webp",
      "AD810911-1290-4823-B094-926259D0563D_1_105_c.webp"]),
    ("San Francisco",
     "Three photographs from a short visit.",
     "San Fransisco",
     ["B0DD3300-360A-496B-BC2F-3C83DBD96F28_1_102_a.webp",
      "D07E9287-981A-4EC0-A155-E6D7B7274214.webp",
      "Screenshot 2026-08-29 at 7.04.34 AM.webp"]),
]

HERO_INTRO = (
    "I’m a 2026 computer science graduate from California State University, "
    "Northridge, based in Los Angeles. My interests include computer vision, "
    "native Apple apps, electronics, and photography. I’m looking for software "
    "engineering roles in applied AI, computer vision, robotics software, or iOS "
    "and macOS development. I’m open to relocation. Most recently I built Island, "
    "a Dynamic Island for the MacBook notch that runs my Mac tools.")

TERMINAL_HOME = f'''<section class="hero wrap">
  <p class="tag hero__tag reveal">Los Angeles // software engineer // CSUN 2026</p>
  <h1 class="hero__t reveal">Sean Raj<br><em>Madanu</em></h1>
  <div class="hero__row reveal">
    <div>
      <p class="prose">{HERO_INTRO}</p>
      <div class="btn-row" style="margin-top:1.8rem">
        <a class="btn" href="{CV}">R&eacute;sum&eacute; {ARROW}</a>
        <a class="btn btn--ghost" href="mailto:{EMAIL}">Email Sean</a>
        <a class="btn btn--ghost" href="{LI}" target="_blank" rel="noopener">LinkedIn</a>
      </div>
    </div>
    <div class="reveal">
      {panel(spec([("Location", "Los Angeles, CA"),
                   ("Focus", "Applied AI &middot; computer vision"),
                   ("Platforms", "iOS &middot; macOS &middot; backend"),
                   ("Status", "Open to roles &middot; will relocate")]))}
    </div>
  </div>
</section>
<div class="wrap">{axis()}</div>

{desk()}'''

write("index.html", TERMINAL_HOME,
      f"{NAME} — AI + Software Engineer",
      "Los Angeles engineer working in applied AI, computer vision and native apps. Explore Sean’s projects, interactive demos and photography.")

gal = ""
shot_no = 0
for gi, (gname, gcap, folder, files) in enumerate(GALLERIES, 1):
    figs = ""
    for i, f in enumerate(files, 1):
        shot_no += 1
        alt = f"{gname}, photograph {i} of {len(files)}"
        figs += photo(PHOTO_DIR + folder + "/" + f, alt,
                      f"{shot_no:02d}", f"{gname} — {i} / {len(files)}")
    gal += f'''<section class="section wrap">
{shead(f"{gi:02d}", gname, f"{len(files)} photographs")}
  <p class="prose reveal" style="margin-bottom:1.6rem">{gcap}</p>
  <div class="gallery">{figs}</div>
</section>

'''

write("trails.html",
      pagehead("Index // Trails", "Trails &amp; travel photography",
               "A gallery of 18 photographs across four locations, shot with a "
               "Panasonic Lumix and an iPhone.",
               "18 photographs") + gal + f'''<section class="section wrap">
  <p class="prose reveal">Available light, with edits limited to exposure and contrast.</p>
{axis(15)}
</section>

{nextup("contact.html", "next", "Contact")}''',
      f"Trails — {NAME}",
      "Eighteen travel and trail photographs from the San Gabriels, New York, "
      "and San Francisco.")


# ======================= contact =======================
write("contact.html",
      pagehead("Contact", "Let’s work together",
               "I’m based in Los Angeles and open to relocation for software "
               "engineering roles in applied AI, computer vision, robotics software, "
               "and native app development.",
               "Los Angeles, CA") + SD_DEFS + credential() + f'''
<section class="section wrap">
{shead("02", "Get in touch")}
  <div class="grid grid--2" style="align-items:start">
    <div class="reveal">
      <div class="btn-row">
        <a class="btn" href="mailto:{EMAIL}">Email {ARROW}</a>
        <a class="btn btn--ghost" href="{LI}" target="_blank" rel="noopener">LinkedIn</a>
        <a class="btn btn--ghost" href="{GH}" target="_blank" rel="noopener">GitHub</a>
      </div>
      <div class="btn-row" style="margin-top:1rem">
        <a class="btn btn--ghost" href="{CV}" target="_blank" rel="noopener">View r&eacute;sum&eacute;</a>
        <a class="btn btn--ghost" href="{CV}" download>Download PDF</a>
      </div>
    </div>
    <div class="reveal">{panel(spec([
        ("Email", f'<a href="mailto:{EMAIL}">{EMAIL}</a>'),
        ("Location", "Los Angeles, California"),
        ("Open to", "Relocation"),
        ("Roles", "Applied AI &middot; CV &middot; iOS / macOS")]))}</div>
  </div>
</section>

<section class="section wrap">
{shead("03", "Share site")}
  <div class="reveal share">
    <button class="btn btn--ghost" type="button" data-copy>Copy link</button>
    <code class="share__url" data-share-url>&nbsp;</code>
    <span class="share__ok" data-copy-ok hidden>Link copied</span>
    <noscript><p class="prose" style="font-size:12px">Open the portfolio URL to copy
    the address.</p></noscript>
  </div>
{axis(15)}
</section>

{nextup("index.html", "back to", "Home")}''',
      f"Contact — {NAME}",
      "Contact Sean Raj Madanu about software engineering, applied AI, computer "
      "vision, and native app development roles.")


# ======================= computer =======================
#  The site as a computer: computer.html is a full-screen desktop with its
#  own menu bar in place of the site header, so visitors use the projects
#  instead of reading about them on GitHub.  This file writes the page and
#  the app data; assets/js/computer.js draws everything else.
#
#  The menu bar is the site's nav: the S logo opens a menu (About, theme,
#  Shut Down -> back to the home page), the bold slot names the app in
#  front, and Projects / Workshop / Trails / Contact sit where File and Edit
#  would.  Projects opens a Finder-style file tree, macOS first, with
#  Island's tools inside the Island folder.
import json

OS_GLYPHS = ["island", "hand", "wheel", "cards", "behind", "chat", "wallet", "wave", "text", "folder", "bag", "bulb", "ear", "gauge", "bell", "keys", "timer", "prompt"]
OS_DEFS = ('<svg class="os-defs" aria-hidden="true" focusable="false"><defs>'
           + "".join(glyphs.svg_group(g, "osg_" + g) for g in OS_GLYPHS)
           + '</defs></svg>')


def os_shots(slug):
    rel = "assets/img/projects/%s" % slug
    folder = os.path.join(OUT, rel)
    if not os.path.isdir(folder):
        return []
    caps = {}
    cp = os.path.join(folder, "captions.txt")
    if os.path.exists(cp):
        for line in open(cp, encoding="utf-8"):
            if "|" in line:
                k, v = line.split("|", 1)
                caps[k.strip()] = v.strip()
    out = []
    for f in sorted(os.listdir(folder)):
        if f.lower().endswith(".webp") and not f.startswith("."):
            w, h = webp_size(os.path.join(folder, f)) or (0, 0)
            out.append({"src": rel + "/" + f, "w": w, "h": h,
                        "cap": caps.get(f, os.path.splitext(f)[0].replace("-", " "))})
    return out


LIVE_TOOLS = {"awareness", "timer", "prompter", "synctype"}


def tool(id, name, glyph, summary, status=None):
    if status is None:
        status = ("Island tool · works in the notch here" if id in LIVE_TOOLS
                  else "Island tool · its alert is in the notch here")
    return {"id": id, "name": name, "glyph": glyph, "device": "mac", "kind": "app",
            "parent": "island", "status": status, "stack": "Swift · runs inside Island",
            "summary": summary, "href": "project-island.html"}


#  kind: app, folder (Finder), readme
OS_APPS = [
    {"id": "air-mouse", "name": "Air Mouse", "glyph": "hand", "device": "mac",
     "kind": "app", "status": "Live demo in progress",
     "stack": "Python · MediaPipe · macOS accessibility",
     "summary": ["Control a Mac with your hand in front of the webcam: move, click, "
                 "drag, scroll, and shortcuts made from poses you record yourself.",
                 "The live version will run right here: your webcam drives this "
                 "computer’s cursor, windows, and files."],
     "href": "project-air-mouse.html",
     "repo": "https://github.com/seanrmadanu/AirMouse", "shots": "air-mouse"},
    {"id": "race-engineer", "name": "Race Engineer", "glyph": "wheel",
     "device": "mac", "kind": "app", "status": "Demo planned: a recorded run",
     "stack": "Swift · AVFoundation · Apple Vision · Python",
     "summary": ["Reads the speedometer and minimap from racing gameplay and gives "
                 "turn guidance, like an engineer on the radio.",
                 "The demo will play a recorded run with the model’s own cues "
                 "laid over the video in sync."],
     "href": "project-racing-trainer.html",
     "repo": "https://github.com/seanrmadanu/virtual-race-engineer",
     "shots": "racing-trainer"},
    {"id": "island", "name": "Island", "glyph": "island", "device": "mac",
     "kind": "app", "status": "Live: the notch at the top of this screen",
     "stack": "Swift · SwiftUI · Core Audio · Speech · Metal",
     "summary": ["A Dynamic Island for the MacBook’s camera notch, and the home "
                 "for every tool I build for my Mac. Hover the notch and it opens: the "
                 "time and weather, the tools that are running, and now playing with "
                 "per-app volume.",
                 "Hover or click the notch, use the grid button to search, "
                 "or type a command such as "
                 "“turn off knock alerts”. Timer, Prompter, syncType and Awareness work "
                 "here. Swipe the media deck to switch sources, scroll the artwork "
                 "to seek, or scroll the knob to adjust volume. Native system "
                 "integrations use sample data.",
                 "Each tool is a small automation for my own workflow. They’re in "
                 "the Island folder, and below."],
     "href": "project-island.html", "shots": "island"},
    {"id": "sprite-vault", "name": "Sprite Vault", "glyph": "cards",
     "device": "mac", "kind": "app", "status": "Demo planned: a recorded scan",
     "stack": "Swift · ScreenCaptureKit · Apple Vision",
     "summary": ["Turns a game’s collection screen into structured inventory "
                 "records, checked against a 117-entry catalog."],
     "href": "project-sprite-vault.html",
     "repo": "https://github.com/seanrmadanu/SpriteVault", "shots": "sprite-vault"},
    # ---- Island's tools ----
    tool("awareness", "Awareness", "ear",
         ["Listens on-device for my name or “excuse me” while I wear "
          "headphones, and drops an alert out of the notch. Single words are caught "
          "10 times in 10, about 0.4 s after they’re spoken. It also hears "
          "knocks and doorbells."]),
    tool("ai-limits", "AI Limits", "gauge",
         ["Claude and ChatGPT 5-hour and weekly usage, read from local logs, with an "
          "alert from the notch when a limit I’d mostly used resets."]),
    tool("ai-updates", "AI Updates", "bell",
         ["Tells me when Claude or ChatGPT finishes answering, even with the app in "
          "the background, by watching the chat window, the Dock badge, and "
          "notification banners."]),
    tool("synctype", "syncType", "keys",
         ["Type once into several text fields at the same time. Pick the fields, type "
          "in the box under the notch, and Return sends in every app. Files can be "
          "pasted into all of them too."]),
    tool("prompter", "Prompter", "prompt",
         ["A teleprompter under the camera. It listens as I read and scrolls to keep "
          "up, and nothing leaves the Mac."]),
    tool("timer", "Timer", "timer",
         ["One-tap timers, Pomodoro, and break reminders, shown beside the notch."]),
    tool("behind-me", "Behind Me", "behind",
         ["Uses the webcam to warn when someone it doesn’t know is behind me, "
          "with a rough distance from shoulder width (about ±30%). People I add "
          "are shown calmly, with no sound. Nothing is saved or sent."]),
    tool("chatresume", "ChatResume", "chat",
         ["Watches one chat in the ChatGPT desktop app. When the usage limit resets, "
          "it checks what happened after my last prompt, then re-sends it or asks the "
          "chat to continue."]),
    tool("audio-sync", "Audio Sync", "wave",
         ["Streams the Mac’s sound to an iPhone app. The stream rebuilds itself "
          "when the Mac’s output changes, fades over Wi-Fi dropouts instead of "
          "clicking, and only goes to phones I’ve allowed."],
         "Island tool with an iPhone app"),
    tool("song-gifs", "Song GIFs", "cards",
         ["Shows rotating visuals for the current track. Open a visual and "
          "favourite it to bring it to the front next time."],
         "Island tool · local visual demo"),
    {"id": "nova", "name": "Nova", "glyph": "chat", "device": "mac", "kind": "app",
     "parent": "island", "status": "Island tool · launcher preview",
     "stack": "Swift · macOS", "summary": ["A voice assistant for the Mac. "
         "Island can open it from its tools list."], "href": "project-nova.html"},
    # ---- iPhone and web ----
    {"id": "tender", "name": "Tender", "glyph": "wallet", "device": "ios",
     "kind": "app", "proto": "assets/tender/index.html",
     "status": "Interactive prototype: sample data",
     "stack": "SwiftUI · Swift Charts · Apple Vision · Plaid",
     "summary": ["An iPhone finance app for spending, monthly budgets, and upcoming "
                 "bills. Fixed expenses are reserved before the rest is assigned to "
                 "budget categories, and receipts are read on-device."],
     "href": "project-moneyapp.html",
     "repo": "https://github.com/seanrmadanu/MoneyApp", "shots": "moneyapp"},
    {"id": "student-bazaar", "name": "Student Bazaar", "glyph": "bag",
     "device": "web", "kind": "app", "status": "Case study (the class deployment is offline)",
     "stack": "Node.js · Express · Passport · MySQL · AWS",
     "summary": ["Account registration, authentication, and sessions for a "
                 "team-built CSUN marketplace, with email sign-up and Google sign-in "
                 "sharing one account model."],
     "href": "project-student-bazaar.html", "shots": "student-bazaar"},
    {"id": "productivity", "name": "Productivity Assistant", "glyph": "bulb",
     "device": "web", "kind": "app", "status": "Design and prototype",
     "stack": "React · Node.js · OpenAI API",
     "summary": ["A task assistant where a fixed policy decides when a reminder is "
                 "due and an LLM only writes the wording."],
     "href": "project-productivity.html", "shots": "productivity"},
    # ---- the computer's own things ----
    {"id": "projects", "name": "Projects", "glyph": "folder", "device": "both", "kind": "folder"},
    {"id": "readme", "name": "README.txt", "glyph": "text", "device": "both", "kind": "readme"},
]

for a in OS_APPS:
    if "shots" in a:
        a["shots"] = os_shots(a["shots"])

#  The file tree.  A string is an app id; a dict is a folder.  A folder can
#  carry "app" when it is also an app (Island is both).
ISLAND_TOOLS = ["awareness", "ai-limits", "ai-updates", "synctype", "prompter",
                "timer", "behind-me", "song-gifs", "chatresume", "audio-sync", "nova"]
OS_TREE = {"name": "Projects", "children": [
    {"name": "macOS", "children": [
        "air-mouse", "race-engineer",
        {"name": "Island", "app": "island", "children": ["island"] + ISLAND_TOOLS},
        "sprite-vault"]},
    {"name": "iOS", "children": ["tender"]},
    {"name": "Web", "children": ["student-bazaar", "productivity"]},
]}

OS_DATA = {
    "apps": OS_APPS, "tree": OS_TREE, "islandTools": ISLAND_TOOLS,
    "mac": {"desktop": [],
            "dock": ["projects", "air-mouse", "race-engineer", "island", "sprite-vault"]},
    "ios": {"home": ["tender", "projects", "readme"]},
}

#  The menu bar's site links: the header nav, minus this page.
OS_NAV = [(h, l) for h, _n, l in PAGES if h != "computer.html"]
MENU_ITEMS = "".join('<a class="mb__nav" href="%s">%s</a>' % (h, l) for h, l in OS_NAV)
MENU_GO = "".join('<a role="menuitem" href="%s">%s</a>' % (h, l) for h, l in OS_NAV)

OS_ICONS = {
    "mac": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 19h20" stroke-linecap="round"/></svg>',
    "ios": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.5 5h3" stroke-linecap="round"/></svg>',
    "hand": '<svg viewBox="0 0 31 31" aria-hidden="true"><use href="#osg_hand"/></svg>',
    "wifi": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9.5a13 13 0 0 1 18 0M6 13a8.5 8.5 0 0 1 12 0M9 16.4a4 4 0 0 1 6 0"/><circle cx="12" cy="19.4" r="1.2" fill="currentColor" stroke="none"/></svg>',
    "batt": '<svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="7" width="21" height="10" rx="2.5"/><rect x="4" y="9" width="14" height="6" rx="1" fill="currentColor" stroke="none"/><path d="M25 10.5v3" stroke-linecap="round" stroke-width="2"/></svg>',
}


def os_page():
    title = f"Computer — {NAME}"
    desc = "Use Sean Raj Madanu’s Mac and iPhone projects in the browser."
    # the site's <head> (meta, fonts, theme), but none of its chrome
    top = head(title, "computer.html", desc).split("</head>", 1)[0]
    top += (f'<link rel="stylesheet" href="assets/css/computer.css?v={V}">\n'
            f'<link rel="stylesheet" href="assets/css/island.css?v={ISLAND_V}">\n</head>\n')
    body = f'''<body class="os-page" data-page="computer">
{OS_DEFS}
<div class="os" id="os" data-device="mac">
  <header class="mb" role="menubar" aria-label="Menu bar">
    <div class="mb__l">
      <div class="mb__menu">
        <button class="mb__logo" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="Computer menu"><svg class="mb__mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" class="mb__mark-bg"/><path transform="translate(15.086 50.224) scale(0.02569 -0.02569)" d="M664 -38Q534 -38 421.5 -6.0Q309 26 231 70L162 0H77L64 513H150Q179 440 224.0 359.0Q269 278 328 214Q389 147 464.5 105.0Q540 63 641 63Q777 63 849.5 129.5Q922 196 922 297Q922 380 860.5 436.5Q799 493 670 534Q586 561 515.5 584.0Q445 607 383 631Q240 688 170.5 794.0Q101 900 101 1031Q101 1114 137.0 1190.5Q173 1267 242 1328Q308 1385 411.0 1421.0Q514 1457 635 1457Q753 1457 856.0 1424.5Q959 1392 1018 1359L1079 1419H1166L1174 935H1088Q1058 1013 1017.5 1094.5Q977 1176 932 1230Q883 1288 819.0 1322.5Q755 1357 669 1357Q561 1357 492.5 1296.0Q424 1235 424 1145Q424 1060 483.5 1006.0Q543 952 669 911Q743 886 820.0 861.0Q897 836 957 813Q1102 757 1177.5 658.5Q1253 560 1253 414Q1253 322 1210.0 236.0Q1167 150 1094 93Q1014 30 909.0 -4.0Q804 -38 664 -38Z" class="mb__mark-s"/></svg></button>
        <div class="mb__drop" role="menu" hidden>
          <button role="menuitem" type="button" data-cmd="about">About This Computer</button>
          <button role="menuitem" type="button" data-cmd="tour">Show the Tutorial</button>
          <hr>
          <button role="menuitem" type="button" data-cmd="device">Switch to iPhone</button>
          <button role="menuitem" type="button" data-cmd="theme">Light Appearance</button>
          <hr>
          <div class="mb__go">{MENU_GO}<hr></div>
          <button role="menuitem" type="button" data-cmd="shutdown">Shut Down…</button>
        </div>
      </div>
      <b class="mb__app" data-app-name>Finder</b>
      <nav class="mb__navs" aria-label="Site">{MENU_ITEMS}</nav>
    </div>
    <div class="mb__r">
      <span class="mb__hand" title="Hand control: coming with the live Air Mouse">{OS_ICONS["hand"]}<span>Soon</span></span>
      <div class="mb__dev" role="radiogroup" aria-label="Device">
        <button type="button" role="radio" aria-checked="true" data-device="mac" aria-label="Mac">{OS_ICONS["mac"]}</button>
        <button type="button" role="radio" aria-checked="false" data-device="ios" aria-label="iPhone">{OS_ICONS["ios"]}</button>
      </div>
      <span class="mb__ic" aria-hidden="true">{OS_ICONS["wifi"]}</span>
      <span class="mb__ic mb__batt" aria-hidden="true">{OS_ICONS["batt"]}</span>
      <span class="mb__clock num" data-os-clock></span>
    </div>
  </header>
  <div class="isl" data-island data-mode="collapsed"></div>

  <main class="os__stage" id="main">
    <h1 class="sr-only">{NAME} — Computer</h1>
    <div class="mac" data-screen="mac">
      <div class="mac__desk" data-desk></div>
      <nav class="mac__dock" aria-label="Dock" data-dock></nav>
    </div>
    <div class="phone" data-screen="ios" hidden>
      <div class="phone__device">
      <span class="phone__hw phone__hw--action" aria-hidden="true"></span><span class="phone__hw phone__hw--volup" aria-hidden="true"></span><span class="phone__hw phone__hw--voldown" aria-hidden="true"></span><span class="phone__hw phone__hw--power" aria-hidden="true"></span><span class="phone__hw phone__hw--camera" aria-hidden="true"></span>
      <div class="phone__screen">
        <div class="phone__status"><span class="phone__time num" data-os-clock-short></span><span class="phone__island" aria-hidden="true"></span><span class="phone__sys" aria-hidden="true"><span class="phone__sig"><i></i><i></i><i></i><i></i></span><svg class="phone__wifi" viewBox="0 0 16 12"><path d="M1.4 4.6a9.4 9.4 0 0 1 13.2 0M3.9 7.1a5.8 5.8 0 0 1 8.2 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="8" cy="10.1" r="1.6" fill="currentColor"/></svg><span class="phone__bat"><i></i></span></span></div>
        <div class="phone__home" data-home></div>
        <div class="phone__app" data-phone-app hidden></div>
        <button class="phone__bar" type="button" aria-label="Home" data-phone-homebar></button>
      </div>
      </div>
    </div>
  </main>
</div>
<noscript><p class="os-noscript">The computer needs JavaScript. The same projects are on the
<a href="projects.html">Projects</a> page.</p></noscript>
<script type="application/json" id="os-data">{json.dumps(OS_DATA, ensure_ascii=False).replace("</", "<\\/")}</script>
<script src="assets/js/computer.js?v={ISLAND_V}" defer></script>
<script src="assets/js/island.js?v={ISLAND_V}" defer></script>{VISITORS_TAG}
</body>
</html>
'''
    save_page("computer.html", top + body)


os_page()


# ======================= legacy =======================
for old_name in ("work.html", "lab.html", "project-perception.html"):
    redirect(old_name, "projects.html", f"Moved — {NAME}")

print("Generated Terminal pages in", OUT)
