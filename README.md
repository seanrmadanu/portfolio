# seanmadanu.com — portfolio

Static site. No build step, no dependencies, no framework. Open `index.html`
in a browser and it works; drop the folder on GitHub Pages, Netlify, Cloudflare
Pages or any static host and it works there too.

```
index.html                    Home + About in one page — intro, work,
                              bio, education, achievements, skills
work.html                     Case-study index + the common thread
project-perception.html       01 Robot Perception Verification System
project-productivity.html     02 Context-Aware AI Productivity Assistant
project-air-mouse.html        03 Webcam Air Mouse
project-student-bazaar.html   04 Student Bazaar
project-racing-trainer.html   05 Racing Trainer
lab.html                      Six experiments, competitions, research
workshop.html                 Electronics repair log
trails.html                   Trails, travel and photography
contact.html                  Links and résumé

SITE-CONTENT.md               Every word on the site, auto-extracted
assets/css/site.css           Every style. Design tokens at the top.
assets/js/site.js             Theme, nav, reveal, image slots
assets/js/hero.js             Home-page opening artwork (index.html only)
assets/img/                   Photographs — see assets/img/README.md
```

## Content and accuracy

Copy derives from `assets/Sean-Raj-Madanu-Resume.pdf` plus a master project
knowledge base covering architecture, bugs, pivots and truth boundaries.

**Every technical claim carries a status label**, rendered as a chip:

| Label | Means |
|---|---|
| `Implemented` | Code, screenshots or debugging history exist |
| `Designed` | Architected and specified, not yet fully built |
| `Known issue` | A real failure encountered and diagnosed |
| `Abandoned baseline` | Tried, failed for a documented reason, replaced |

Rules that must survive any future edit:

- Do not add technologies, hardware, datasets, customers or metrics that are
  not already in the source material.
- **Never fabricate numbers** — accuracy, latency, model size, user counts,
  percentage improvements, dataset size or business impact.
- Robot Perception evaluates perception and structured state. It is not an
  autonomous-driving stack. "HIL-ready interfaces" ≠ "HIL testing performed".
- Robot Perception shares engineering lineage with Racing Trainer. Say so.
- Racing Trainer has no game telemetry; it derives state from video.
- The colour-threshold minimap detector was an abandoned experimental
  baseline, not the final approach.
- Air Mouse is not a glove. The glove was its predecessor. Do not name a
  hand-tracking framework unless the repository confirms one.
- Student Bazaar was a team project; the contribution was backend identity.
- Do not invent the Senior Design topic, or HabbitDoc's technology stack.
- For uncertain implementation status prefer "designed", "prototyped",
  "investigated" or "architected" over implying deployment.

The old résumé-only note: If the résumé
changes, the pages to update are `index.html` (facts strip, project rows,
recognition, skills), `work.html` (all five case studies) and `about.html`
(education, achievements, skills).

Pages are structured for scanning rather than reading, per the Nielsen Norman
Group eyetracking research: information-bearing words first in every heading
and link, facts in tables, short lists with bold lead-ins, and key phrases
highlighted so the layer-cake scan pattern lands on something useful.

## The opening artwork

`assets/js/hero.js` generates the home page's opening picture in code — no
image file, no video. The composition (sky, cloud, hill) is painted to an
offscreen canvas, then redrawn as a diagonal weave whose lines are displaced
by the brightness underneath them. The weave builds a few lines per frame on
load, so it assembles itself instead of blocking; afterwards a slow band of
light travels along the threads. Measured at a locked 60fps.

Scrolling collapses `.stage` from full height down to the masthead height, so
the same artwork becomes the navigation bar's background. The greeting fades
out and the wordmark fades in, both driven by a `--curtain` custom property
set on `:root`.

**To use a real photograph instead**, save it as `assets/img/hero.jpg` and set
`BASE_IMAGE` at the top of `hero.js`. Everything downstream is unchanged — the
weave will run over the photo.

`prefers-reduced-motion` renders one static frame with no travelling light.
Without JavaScript the stage falls back to a CSS gradient and the greeting
still reads.

## Design notes

The palette is sampled from four of Sean's own photographs — clay from the
ferry railing at the East River, moss from the beanie and the campus lawn,
a muted jacaranda violet, and a steel blue off Brooklyn. Warm paper rather
than white; near-black rather than black.

Type is Newsreader (display), Inter (body) and IBM Plex Mono (labels and
metadata), loaded from Google Fonts with system fallbacks.

Light and dark themes both ship. The site follows the OS by default; the
toggle in the header overrides it and remembers the choice in `localStorage`.

## Editing

Header and footer markup is duplicated in each page on purpose — it keeps the
site dependency-free. If you change a nav link, change it in all six files
(`grep -l 'class="nav"' *.html`). The About nav entry is an anchor into
the home page (`index.html#about`), not a separate file.

Colours, spacing and type scale are all CSS custom properties in the `:root`
block at the top of `assets/css/site.css`. Change them there, not inline.

## Publishing to GitHub Pages

```bash
git init && git add . && git commit -m "portfolio"
git branch -M main
git remote add origin git@github.com:USERNAME/USERNAME.github.io.git
git push -u origin main
```

Then enable Pages on the `main` branch in the repository settings.
