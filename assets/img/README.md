# Photos

Drop files in with **exactly** these names — but **the extension does not
matter**. Each slot probes `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, `.heic`,
`.tif` and `.gif` (upper and lower case) and uses whichever it finds first, so
`portrait-campus.png` and `portrait-campus.webp` both work with no edit to the
HTML. Only once every format has failed does the slot fall back to a labelled
placeholder, so the site never shows a broken image.

Names are given below without extensions for that reason.

## Portraits (used across the site)

| File | Where it appears | Suggested photo |
|---|---|---|
| `portrait-campus`  | Home hero            | The suit / jacaranda campus shot |
| `portrait-ferry`   | About page           | The East River ferry portrait |
| `portrait-camera`  | Photography page     | You shooting with the iPhone on the ferry |
| `trail-rainbow`    | Home, "Away from the keyboard" | Red jacket, rainbow, San Gabriels |
| `workshop-bench`   | Home, "Away from the keyboard" | A repair in progress on the bench |

Portraits are cropped to **4:5** (`object-position: center 28%`, i.e. faces sit
high in the frame). The two home cards are cropped to **3:2**. Gallery frames
size themselves to the photograph: drop in a portrait-orientation shot and the
frame switches to a tall crop on its own, so nothing gets guillotined.

## Trails & Travel page — `photography/`

Grouped by place, **two photographs per place**. Present files are marked.

| File | Place | Status |
|---|---|---|
| `photography/switzer-falls-01`     | Switzer Falls, Angeles NF | present |
| `photography/switzer-falls-02`     | Switzer Falls, Angeles NF | needed |
| `photography/san-gabriels-rainbow` | San Gabriel Mountains     | present |
| `photography/san-gabriels-02`      | San Gabriel Mountains     | needed |
| `photography/east-river-skyline`   | New York                  | present |
| `photography/new-york-02`          | New York                  | needed |
| `photography/jacaranda-campus`     | Los Angeles               | present |
| `photography/los-angeles-02`       | Los Angeles               | needed |

To add a place, copy one `<section class="place">` block in `trails.html`,
change the heading, location and two filenames.

## Sizing and format

Export the long edge at roughly **1800px**, JPEG quality ~80. That is plenty for
a 2× display and keeps the page fast.

**Photographs should be JPEG or WebP, not PNG.** PNG is lossless and made for
graphics; the same photo runs five to ten times larger. To convert in place:

```bash
sips -s format jpeg -s formatOptions 82 photo.png --out photo.jpg
```

**HEIC straight off an iPhone is a trap.** Safari renders it, Chrome and Firefox
do not — so it will look fine on your Mac and broken to half your visitors.
Convert before publishing:

```bash
cd assets/img && for f in *.heic *.HEIC; do
  [ -e "$f" ] && sips -s format jpeg -s formatOptions 82 "$f" --out "${f%.*}.jpg"
done
```

## Résumé

The contact page links to `assets/Sean-Raj-Madanu-Resume.pdf`. Drop the PDF
there (one level up from this folder) for the download button to work.
