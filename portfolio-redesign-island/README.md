# Sean Raj Madanu · Portfolio

The Terminal layout is the only active design. Pages under `terminal/` redirect
to their counterparts at the site root so old comparison links still work.
Light and dark mode carry over to the Computer demo.

## Local preview

Run `python3 tools/serve.py 4322 --open` from this directory and visit
http://localhost:4322/ to see the full transitions.

## Editing

- Edit `HERO_INTRO`, navigation and project content in `tools/build.py`.
  Run `python3 -B tools/build.py .` here to regenerate the pages and redirects.
- `assets/css/site.css` contains the Terminal layout and mobile styles.
- `assets/js/site.js` handles appearance, navigation, contact-card tilt and the clock.
  `assets/js/portfolio.js` handles theme labels and menu dismissal.
- The previous grid template and stylesheet remain in `tools/homepage.py` and
  `assets/css/portfolio.css`. The build does not load either file.
- The contact card lives on `contact.html`. Its embedded QR and site label
  use the address in `tools/membercard.py`.

## Island in the notch (computer.html)

The Computer demo draws Island with assets/js/island.js and assets/css/island.css,
copied from the Mac app as of 2026-12-15 (docs/ISLAND-REPLICA-SPEC.md). Run the
site over HTTP and open computer.html. Hover the notch for a moment or click it to
open Home. The magnifying glass opens Search or Ask, where Command+1–4 switches
categories. Arrow keys and Return pick a result, and Escape backs out. The back
chevron on any page goes to Home.

- Home has three columns. On the left is the time on a live sky and a glance card
  (weather, reminders, calendar and, when turned on, AI limits). Scroll or drag
  the card up and down to change pages, or click the dots on the divider. In the
  middle is the To-do list: type and press Return to add, click a circle to tick,
  and hover a row for its delete cross. The bell pill opens Notifications.
- Swipe sideways over the media card (or Shift-scroll) to change sources. Scroll
  up and down on the artwork to seek, and on the knob to set that source's volume.
  Double-click the knob to reset it to 100%. Click a visual to enlarge or
  favourite it.
- While music plays, the green bars beside the notch open Lyrics: a spinning CD
  and word-by-word lines. Lyrics stays open when the pointer leaves. Close it
  with the cross.
- Timer has a Set timer card with hours, minutes and seconds wheels (scroll, drag
  or use the arrow keys) and Study or Break colours. It also takes typed and
  spoken durations, Pomodoro phases, and resumes after a reload.
- Prompter can pause, resume listening, jump to a word, and return to the top.
  Browser speech recognition may send audio to a server. Awareness and the
  Prompter ask for the microphone through the browser when used.
- syncType sends text to the selected demo fields, including attachment names.
  It does not read or upload the files. Behind Me, AI Limits, AI Updates,
  Audio Sync, the notifications, the to-dos, the tracks and the lyrics are
  sample data. Search > Island > "Preview: an AI using Island" shows the notch
  while an AI drives it. System cursor control, watching other apps, login
  items, real phone streaming and opening native apps need the Mac app.
- The Tender app on the iPhone runs the Claude Design prototype in
  assets/tender/. support.js is that prototype's runtime, which bundles React.

## Earlier design notes

The following material documents earlier versions of this project.

# portfolio-redesign

Blueprint-style rebuild of the portfolio, with a 12-second boot intro modelled on
the Merrell x MTL "vs. the machine" site. All copy is `xxxxx` placeholder.

Saved here on 2026-11-17 because a second Claude session was editing
`Projects/portfolio` at the same time and overwrote this work in that repo.
Nothing here is in git yet.

## Run it

    python3 -m http.server 4322 --directory .

## Layout

    *.html                 11 generated pages
    assets/css/site.css    the whole design system
    assets/js/site.js      boot intro, theme, nav, reveals
    tools/build.py         generates the 11 pages
    tools/boot_snippet.py  the intro's markup, imported by build.py

The HTML is generated, not hand-edited. To change a page, edit `tools/build.py`
(or `tools/boot_snippet.py` for the intro markup) and run:

    python3 tools/build.py .

Bump `V` at the top of build.py to cache-bust css/js.

## Intro

Four beats: headline types in -> progress bar fills -> glitch burst wipes to a
terminal readout -> hard cut to a white "accessing" screen with a wireframe
globe -> collapses to a line -> aperture opens onto the page.

Pacing lives in one place, the `T` table in `assets/js/site.js`. `SPEED` scales
the whole sequence: 1 = reference pace (~12.3s), 0.8 = ~10s, 1.3 = ~16s.

Each beat after the terminal waits for the previous one to finish typing rather
than firing on a timer, so a slow device stretches the sequence instead of
cutting lines off.

It plays once per browser session, is skippable (click / key / scroll / the skip
button), honours `prefers-reduced-motion`, and waits for the tab to be visible
before starting -- the typing runs on requestAnimationFrame, which is frozen in a
background tab.

The replay button in the masthead re-runs it any time.

## Scroll-driven layout (compose)

Body sections use a pinned editorial stage modelled on the WeWork layout
animation: blocks sit on a visible 12-column grid and re-position at each
scroll step, with the copy reflowing as its column span changes.

Markup comes from `compose(score, states, no)` in `tools/build.py`.
Three scores are defined in `site.css` -- `compose--a` and `compose--b` for
text-led sections, `compose--c` image-forward for the gallery. Each holds four
states as plain CSS custom properties:

    .compose--a[data-state="2"] .blk--head{--c:0;--w:5;--r:0}

`--c` column start, `--w` column span (of 12), `--r` row start, `--h` row span
(of 8). Add a state by adding a `[data-state="4"]` rule set and bumping the
`data-states` attribute. `opacity:0` hides a block in a given state.

The track is `(states + 0.6) * 100vh` tall and the stage is sticky inside it;
`site.js` maps scroll progress to the state index.

Applied to every page: index (x2, scores a + b), work (b), lab (a),
workshop (a), trails (c), contact (b, 3 states -- the page is short), and all
five project pages (b).

`data-states` is per instance, so a stage can run any number of steps against
a four-state score; unused states simply never show.

Below 860px, and under `prefers-reduced-motion`, the whole thing degrades to a
plain stacked layout -- no pinning, no state changes, all blocks visible.

## Content

Real copy throughout, from Sean’s content guide. The page set changed with it:

    index.html       name, intro, résumé and contact links, the card shelf,
                     the member card
    projects.html    Work and Lab merged -- seven projects, automation and
                     tools, recognition
    workshop.html    cameras, phones, computers, embedded diagnostics, builds
    trails.html      four galleries, 18 real photographs
    contact.html     links, résumé, copy-link share panel
    project-*.html   seven case studies (MoneyApp, Nova and Sprite Vault new)

`work.html`, `lab.html` and `project-perception.html` are kept as redirect
stubs -- canonical link, meta refresh and a JS replace -- so bookmarks land
on Projects instead of 404ing.

Header nav is Projects / Workshop / Contact; Trails is reached from the
footer and from the shelf. The shelf is three cards now, not four, carrying
the original site’s accents: Projects blue, Workshop amber, Trails green.

The 18 photographs and the résumé PDF were copied from the live repo. One
filename contains a narrow no-break space (U+202F), which is why every src
goes through `quote()`.

## Containment

The HUD readouts and the marquee rail are `position: fixed`, so content
scrolls underneath them. On the hero that put the buttons directly behind
the clock. Three things hold the edges now:

- the page reserves a bottom strip (`--hud-safe`) so content ends above the
  readouts, and the readouts carry their own backing so they read as chrome
- on a viewport under 820px tall the hero gives back height -- smaller
  display type, tighter rhythm -- because no amount of padding fixes a hero
  that is simply taller than the screen. Under 560px the readouts hide.
- grid and flex children get `min-width: 0`, media is capped at `100%`, and
  prose, links and spec values wrap rather than widen the page

Swept at 375px: nothing on any of the eleven pages escapes the viewport, and
no page scrolls horizontally.

## Text scramble

Display text resolves out of noise instead of just appearing, measured off
`reference/scramble.mp4` frame by frame at 30fps:

    head   the visible length grows at ~37 characters a second
    lock   settled characters follow at ~24/s, starting 0.17s later
    noise  the unsettled tail re-randomises every ~66ms, not every frame --
           consecutive frames in the clip repeat
    set    ! @ # $ % ^ & * ( ) / \ | +

So a headline resolves in just under a second, left to right, with a tail of
symbols running ahead of the settled text. Spaces are never scrambled; the
clip keeps them, and that is what holds the word shapes together while the
rest is still noise. There is no exit animation -- the clip scrambles its
text back out at the end, and Sean asked to leave that off.

Driving the engine with a synthetic clock gives:

      0ms  ""
    240ms  "S|%@/& $"
    420ms  "SPRIN! &%^&$@!("
    540ms  "SPRING C*&)+&@%()$"
    780ms  "SPRING COLLECT+(@^"
    960ms  "SPRING COLLECTION*"

Three things it does not do:

- **It works on text nodes, not `textContent`.** `<br>`, `<em>` and
  anything else inline survives; the whole element resolves as one
  left-to-right string across its children.
- **It only touches display text** -- headings, labels, numbers, the SD
  cards' mono lines. Body copy scrambling is noise you have to read through.
- **It waits for the boot curtain.** Arming at load ran every scramble
  behind the loader, so it was all over before the page was visible.

Each element gets `aria-label` with its real text while it animates, unless
it contains something interactive (an `aria-label` would rename a link).
Heights are measured before blanking and pinned with `min-height`, so
nothing below jumps. `prefers-reduced-motion` skips the whole thing.

Hovering the name on the member card loops it: each pass runs to
completion, holds for 220ms so the name is actually readable, then goes
again until the pointer leaves. Leaving lets the pass in flight finish
rather than cutting it off mid-noise. `pointerenter` from a touch screen is
ignored -- `pointerleave` may never arrive there, and it would loop forever.

Three bugs worth remembering. Two were the same shape: `write()` and the
length capture each read `nodeValue.length` *after* the node had been
blanked, so they recorded zeroes and nothing could ever settle back. Node
lengths are captured once in `arm()` and everything slices by those.

The third was worse and shipped. Arming blanked the text immediately and
waited on an IntersectionObserver to start the animation. An observer
reports on threshold *crossings*: its first report said "not intersecting"
-- a blanked element can be a zero-area box, and a zero-area box can never
satisfy a non-zero threshold -- so the element, already in view, never
crossed anything again and no second callback arrived. Every heading above
the fold waited for the 3s timeout. **Pages rendered with no headings for
three seconds.** Three changes make that state unreachable:

- anything already on screen is started by measuring `getBoundingClientRect`,
  not by waiting to be told; the observer (now `threshold: 0`) only handles
  what is below the fold, with a scroll sweep and a 1.2s net behind it
- arming no longer blanks. The first animation frame removes the text, so
  the failure direction is "never animates" rather than "never appears"
- a frame whose head is 0 writes nothing at all, so even that first frame
  cannot leave an empty element

Measured after: headings readable 29-57ms after load, and zero blank
headings anywhere -- page or injected window.

## Lineage

Two entries that used to sit under "Earlier prototypes" were the same work
at an earlier stage, so they are told inside the projects they became
rather than listed as separate items:

- the gesture-controlled smart glove **is** Air Mouse -- same interaction
  model, sensing moved from finger-state sensors and a microcontroller to a
  standard webcam, which removed the hardware from the problem
- the personal AI assistant **is** Nova -- same persistent-context design,
  narrowed from general-purpose to one app's ledger, which is what made the
  actions safe to execute

Sprite Vault moved from a section of its own into the project list with its
own case study. That section is gone, and "Upcoming projects" folded into
"Automation and tools" (four cards now).

## Two class collisions worth remembering

`.replay` was the masthead's 28x28 icon button *and* the hook the hero's
text button used. The icon's `width:28px;height:28px` won, crushing
"Replay intro 00:12" into a 34px sliver that clipped against the chamfer
and read as a mystery white box. The hero button uses `[data-replay]` now,
the JS binds both, and the icon rule is scoped to `.masthead` so it cannot
leak again.

Cards in a row also sized to their own content. The grid stretches the
wrappers, but the panel inside has to be told to fill one -- `.grid > *` is
a flex column and `.panel` flexes to fill. Four cards, four identical
heights.

## The intro

Twelve seconds is a long time to hold a stranger, so it is gated three ways:

- **Homepage only.** The markup ships on `index.html` and nowhere else, and
  the inline gate checks `location.pathname`. A recruiter following a link
  straight to a case study never meets it, and the other 13 pages lost the
  boot markup entirely (projects.html went from ~24KB to 18.5KB).
- **Once per browser,** not once per tab. The seen-flag moved from
  `sessionStorage` to `localStorage`; opening three tabs used to mean
  watching it three times.
- **A skip control you can find.** It was a 9px label at 45% opacity in the
  corner. It is now a bordered button, 11px at 80%, reading "Skip intro
  ESC", 153x39px. Click, any key, or scroll still skips.

`prefers-reduced-motion` skips it outright, and the Replay button in the
hero re-runs it on demand.

## Headings

No level skips on any of the 11 real pages. The colophon used `h4` directly
after section `h2`s; its column headings are `h3` now. The three redirect
stubs have no `h1`, which is correct -- they are `noindex` meta-refresh
pages, not content.

## Reading text

The grid was competing with the copy. Body text sat at `--ink-2` in 14px
monospace over a blueprint grid whose major lines ran at 15% white, which
put reading text at **4.93** against a line it crossed -- technically
passing, visibly hard work. Mono also reads smaller than a proportional
face at the same size, so 14px was doing less than 14px suggests.

Three changes, and they compound:

    grid    --line    .075 -> .045      major line #2C2C2C -> #1D1D1D
            --line-2  .15  -> .085      (light: .07/.14 -> .045/.085)
    colour  new --ink-body, brighter than --ink-2
            dark #B4B4AE   light #3A3A36   plate #C8C8C2
    size    .prose     14   -> 15.5px, line-height 1.75 -> 1.8
            .card__d   12   -> 13px
            .index__d  12   -> 13px
            .note      13.5 -> 14.5px
            .bul li    14   -> 14.5px

Worst case over a major grid line: **4.93 -> 8.09** dark, **8.15** light.
On bare paper it is 9.55 and 9.73.

`--ink-2` keeps its old value and its old jobs -- labels, metadata, the
quieter half of the hierarchy. `--ink-body` exists so reading text can be
lifted without flattening everything else to one weight.

## Contrast

Every text/background pair passes WCAG AA in both themes -- 151 pairs across
seven pages, worst ratio 4.88 against the 4.5 requirement.

The greys were solved against the *darkest* surface each theme actually
paints on, not just the page:

    light  --ink-3  #91918A -> #61615B   (2.70 -> 5.31 on paper, 4.61 on panel-2)
    light  --ink-2  #63635E -> #4F4F4A   (keeps a gap below ink-3)
    dark   --ink-3  #6A6A64 -> #82827C   (3.66 -> 5.15, 4.67 on panel-2)

and the smallest meaningful type went up:

    .shead__meta .folder__n .nextup__k .colophon h4   9px -> 10.5px
    .spec__k  .colophon__note                         9px -> 10px

Only the HUD readout is still 9px. It is `aria-hidden` chrome and now reads
at 5.43.

A note for anyone re-running this: measuring contrast in a throttled browser
gives false failures. A CSS `color` transition that never finishes reports
its *mid-flight* value, so `--ink-2` resolves to the light token while
`getComputedStyle().color` still returns the dark one. Inject
`*{transition:none!important}` before sampling.

## Images

`tools/optimise.py` resizes anything in `assets/img/` to a 1200px long edge
and converts it to WebP. The 18 trail photographs went **11.96 MB to 2.07 MB,
an 83% cut**, and the Trails page from **10.06 MB to 1.83 MB**. One of them
was a 3.2 MB PNG screenshot at 2560x1440 being displayed at 600px.

Every `<img>` carries `width`/`height` read from the WebP header at build
time, so the browser reserves the box before the bytes arrive.

Drop screenshots into `assets/img/projects/<slug>/`, run `optimise.py`, and a
Screens section appears on that case study. See that folder's README. An
empty folder renders nothing, so they can land one at a time.

## Metadata

Every page carries Open Graph and Twitter card tags, a canonical link, and a
share image (`assets/img/og.jpg`, 1200x630, rendered from the site's own
design). The homepage also carries `Person` JSON-LD with `sameAs` links to
GitHub and LinkedIn.

`SITE_URL` at the top of `tools/build.py` is empty. Set it to the published
address and every canonical, `og:url` and `og:image` becomes absolute; left
empty they stay relative rather than shipping a guessed domain.

`VISITORS`, next to it, is the origin of Sean's private visitor log
(`Projects/portfolio-visitors`, deployed separately on Vercel). Set, every
page gets one `<script src="{VISITORS}/t.js" async>` after `site.js`;
empty (the default) there's no tag and nothing is collected. The logging
code itself lives in that other project, not here.

## The shelf and its windows

The index carries a shelf of four SD cards -- Work, Lab, Workshop, Trails --
under the hero on a full-bleed black field, then the member card in the
next scroll beat.

Each card carries its own glyph and its own accent, both on the glyph and on
the grip bar at the bottom. The accents are the original site's, unchanged:

    work      #7CBAE8   blue
    lab       #AC9BE0   violet
    workshop  #D8B36A   amber
    trails    #93C173   green

These are the original's *dark-theme* values in both themes, because the
shelf is always on black. CSS `fill` beats the SVG presentation attribute, so
`--sec` on the card colours the glyph and the bar with no per-card markup.

The glyphs run at 24% of the card width, not the reference's 12%, and sit at
y 143 rather than 159.5 to stay balanced against the type block.

### The card

Traced from `reference/sd-card.png`. The card measures 261 x 347 px there and
maps to a 240 x 320 viewBox (x * 0.9195, y * 0.9222). Everything -- the 45 deg
chamfer, the write-protect slot, the label rect, the serration on its top edge,
the four lines of mono, the bottom grip -- is a measurement off that file, and
the tones were read back out of the PNG *in the browser* with canvas medians
rather than point-sampled, so film grain could not skew them:

    body    L46 bottom-left -> L77 top-right
    frame   53 at the edge, 80 two units in, 45 at seven, 62 on the plateau
            (a raised rim with a groove behind it)
    label   L21 flat, lifting to L28 across 60-88%, falling to L12 at the right
    grip    L45 left -> L105 right

An early pass gave the label a vertical gradient. There isn't one -- that was
grain. Region medians now agree with the reference within one or two levels.

### Glyphs

`tools/glyphs.py` holds all five, on one 31 x 31 grid. Each is emitted into
`<defs>` once and `<use>`d by its card.

`star` is traced -- the reference render's own pixels, sampled on the grid,
folded over its eight symmetries, run-length encoded to 29 rects. Don't
redraw it; it is measured, not designed.

`code`, `gear`, `tools` and `trail` are drawn, because the artwork Sean
supplied for them came in unrelated styles (a clean vector mark, a greyscale
pixel gear, a solid vector tool pair, an ink-drawn route).
Redrawing them on the star's grid in one weight is what makes them siblings.
Each is a union of analytic shapes. Edit a shape in `glyphs.py`, re-run the
build, and the markup follows.

### CRT scanlines, not pixels

No art on the site is drawn in square pixels any more. Every glyph and the
SEAN lettering are drawn as horizontal scanlines, after
`reference/crt-lines.png`:

- The vertical is quantised to a fixed number of lines (26 per glyph). Along each line the edge falls wherever the shape's edge falls,
  sampled every 1/16 of a unit, so a curve is a curve, not a staircase.
- Each line is lit for about half its pitch (52%), close to the reference's even black and white.
- At 18 lines the GitHub cat and the gear dissolved; 26 is the count where
  every glyph still reads at 24px.
- The traced star is sampled off its bitmap, so its line ends keep the
  bitmap's steps -- it is measured, not redrawn.
- The QR is the one exception. Its modules stay square because a scanner
  needs them square; only the logo in its centre is scanlined.

Two of them were redrawn after testing at size, which is the only test that
matters here:

- `tools` began as two open-end jaws. Both turned into clubs below ~20px, so
  it is now a combination spanner -- closed ring one end, open jaw the other.
  The screwdriver is drawn over the wrench with a fattened knock-out behind
  it so the crossing reads as one tool in front of the other.
- `trail` replaced an earlier backpack. The drawn reference has three
  switchbacks; at 31 units the top two close into a blob. Three routes were
  rendered at 20, 32, 48 and 150px and compared -- the one that survives is a
  single calm S between two large pins, with a thin line. The pins carry the
  reading, so they are big and the path is not.

`gh`, `li` and `www` are the member card's link marks, on the same grid.
`gh` was redrawn in the mark's own proportions -- a wide head with pointed
ears, the body running out through the bottom of the disc, the tail curling
up on the left -- because the earlier small cat dissolved in scanlines. `li` draws the lockup positive inside a border: knocked out of a solid square
it read as two slots. `www` has one meridian, not two -- a second collided
with the outline and the globe read as a wheel.

Nothing is raster. There is no image on the page, no CSS `filter` on the card
(a filter rasterises the element into a buffer), and the mono lines carry
`text-rendering="geometricPrecision"`. The shadow under each card is a plain
radial gradient on the ground, not a blur of the artwork. So the cards resolve
at whatever the display gives them -- 4K, 5K, any DPR -- with no noise and no
softening. `tools/build.py` can render the sheet at any size; a 3840 x 2160
proof was taken with headless Chrome.

### The member card

Contact is not on the shelf. It is its own object in the next scroll beat:
a member card modelled on the GO DOT team cards in
`reference/member-card.webp`, with Sean's engraving of the winking owl (`reference/owl-engraving.webp`)
as its portrait.

Measured off the SUN card, which is 350 x 220 px. Every figure in the CSS is
a percentage of that card or a `cqw` of its width, so it is the reference's
geometry at any size:

    card      350 x 220, radius 10, white, hairline edge
    frame     inset 9 all round -> 332 x 202, 1.5px black rule, radius 4
    columns   two equal halves of the frame
    left      dot-art portrait 130.5 tall, black name bar 36
    right     role in braces 38.75 tall, ruled rows 13.5 each, then the QR
    strip     full width, 36 tall, grey

The content, top to bottom:

    portrait  Sean's owl engraving                 assets/img/card/owl.webp
    name bar  SEAN, pixel serif                    tools/membercard.py LETTERS
    role      { AI Engineer }
    NAME_     Sean Raj Madanu                      hover loops the scramble
    MAIL_     seanrmadanu@gmail.com                   mailto:
    QR        https://seanrmadanu.github.io/portfolio/
    strip     GitHub and LinkedIn marks at the left, the site at the right

The reference has four ruled rows; this card has two, and the room the other
two had goes to a bigger QR. The phone number is no longer on the card (the
brief listed role, name and email only).

**The owl** is Sean's own engraving of the winking owl
(`reference/owl-engraving.webp`, 1254 x 1254), replacing the owl that was
drawn here. It is cropped from the top to the portrait's 1.27:1 -- tufts,
wink, open eye and beak all stay in frame; the lower chest goes -- and served
as `assets/img/card/owl-720.webp` (133 KB) and `owl.webp` (326 KB, full
width) through `srcset`, so a phone never downloads the large one. It is the
one raster on the card, and it is left as supplied: no scanlines over it,
since it carries its own texture. `mix-blend-mode:multiply` lets its white
paper take the panel's tone.

**SEAN** is a 9-row bitmap serif, matched to the S of "SUN" and the E, A, N
of "ODAENG" on the reference, drawn as two scanlines to each bitmap row.

## Type

One face everywhere: Archivo, the member card's. The site used to set body
copy, labels and the SD cards in IBM Plex Mono; `--mono` now points at
Archivo too, so every rule that asked for it followed without being touched,
and Plex is no longer loaded. Numbers are tabular site-wide so the clock and
coordinates don't jitter as digits change. Weights loaded: 300-800, upright
only. The card is upright too -- it was italic, after the reference, until
Sean asked for it to match the rest of the site.

**The QR** is version 5 at level H, drawn the way the reference draws its
own: rounded finder eyes with a dot inside, data modules with a hairline gap,
a logo tile knocked out of the middle (the `www` glyph where the reference
has Instagram's). Level H recovers 30%; the 9 x 9 knockout is about 6%. It is
frozen in `tools/membercard.py` so the build has no dependency -- the
docstring there has the two lines that regenerate it. Decoded with CoreImage
both flat and tilted.

Below 520px the card is roughly the reference's own pixel size, and the
reference's ~9px field text is too small on a phone, so the fields go up to
~10px and the QR gives up the room.

#### The tilt

Off `reference/card-effect.mp4`. The card leans toward the pointer -- the
side under it comes forward, up to 10 degrees at the edge -- with a glare
riding on the surface, a falloff on the side turned away, and a halo behind
that slides against the tilt.

- The motion is a damped follow (11% of the remaining distance per 60Hz
  frame, corrected for refresh rate), not a direct mapping. That is what
  gives the clip its weight: the card catches up to the pointer and settles
  flat when it leaves.
- The pointer is measured against the stage, not the card. The card's own
  box moves as it tilts; measuring that would feed back into itself.
- Glare and shade sit over the content with `pointer-events:none`, so every
  link underneath still works mid-tilt.
- The rAF loop only runs while something is moving.
- Touch is ignored (there is no hover to follow), and
  `prefers-reduced-motion` turns the whole thing off.

### Navigation

Cards are ordinary `<a href="work.html">` links. That matters:

- without JS, they navigate
- on mobile (<=860px) they navigate -- no windows at all; the shelf goes
  two-up with the phone centred on its own row
- crawlers and direct visitors get a real page

On a wide screen `site.js` intercepts the click, fetches the page, injects its
`<main>` into a window and pushes the same URL. So:

    open Work          -> /work.html         (pushState)
    open a case study  -> /project-x.html    (pushState, back arrow appears)
    close / Escape     -> /index.html
    browser back       -> walks the same path

Opening a window URL directly just renders that page normally. The window is a
presentation layer over real URLs, never a replacement for them.

Window behaviour: drag by the title bar, Escape or the scrim closes it, focus is
trapped while open, and the body scrolls. Injected content gets `is-in` applied
immediately, since the reveal observer ran before that content existed.

A pinned compose stage cannot work inside a window scroller, so inside `.win__body`
compose falls back to the same stacked layout it uses on mobile.

## Known gaps

- Nav labels are `xxxxx` with index numbers; hrefs are real.
- The QR share feature from the old site was stripped and not ported.
- `assets/img/photography/` was not copied across; the gallery uses placeholder
  plates.

## Owl (chatbot mascot)

`assets/js/owl.js` -- the impact-frame owl for the planned portfolio chatbot.
Self-contained, no dependencies, ~11 KB gzipped. Not loaded by any page yet:
it waits for the chat UI.

It is a procedural sketch renderer, not a sprite sheet. The owl is authored
once as a skeleton of polylines (traced from Sean's ink drawing) and every
frame is re-drawn with seeded per-frame jitter, so the linework "boils" like
hand-inked animation. It plays at a fixed 12 fps on purpose -- the
chunkiness is the style.

Preview every state, the burst, both views and both colourways:

    http://localhost:4322/tools/owl-preview.html

### API

    var owl = Owl.mount(el, { view: 'bust' });

    owl.setState('idle' | 'think' | 'speak' | 'sleep' | 'alert');
    owl.burst();          // impact frames, ~700 ms, then back to the state
    owl.blink();          // also happens on its own in idle / speak
    owl.say(ms);          // speak for ms, then return to the previous state
    owl.look(x, y);       // -1..1 -- turns the head (owls don't move their eyes)
    owl.setView('full' | 'bust');
    owl.colors(ink, bg);
    owl.destroy();

Options: `view` (`full` body or `bust` head-and-shoulders -- use bust for
anything avatar-sized), `ink`, `bg`, `fps` (default 12), `state`, `plate`
(false = transparent background), `pupils` (default off -- the reference
has glowing white eyes), `reduced`.

### Suggested wiring for the chat

    panel opens          owl.burst()            the wake-up hit
    user is typing       owl.look(...)          follow the cursor / caret
    request in flight    owl.setState('think')
    tokens streaming     owl.setState('speak')  back to 'idle' on done
    error                owl.setState('alert'), then owl.burst()
    panel idle 60s+      owl.setState('sleep')

### Behaviour

- The burst is seven frames at 10 fps: an inverted flash, a speed-line ring,
  a second inversion, then the ring decays. `BURST` in owl.js is the
  exposure sheet -- one row per frame.
- Pauses itself when the tab is hidden or the owl is scrolled off-screen.
- A main-thread hitch advances one frame rather than catching up, so a hit
  never skips its impact frames.
- `prefers-reduced-motion`: draws a single still frame, no loop, no shake.
  State changes still redraw, so the owl still reads as thinking / asleep.
- Small mounts get heavier strokes automatically; a 48 px bust still reads.
- The canvas is absolutely positioned inside the mount element. Give the
  element a size, or just a width -- with no height it takes the view's
  proportions (1000:1400 full, 1:1 bust).

### Adding it to the site

When the chat UI exists, load it from `foot()` in `tools/build.py` next to
site.js:

    <script src="assets/js/owl.js?v={V}" defer></script>

