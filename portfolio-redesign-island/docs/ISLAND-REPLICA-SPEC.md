# Island 1:1 replica: spec and work plan

> **Island's source is now on GitHub (private):** `seanrmadanu/Island`, branch `snapshot-2026-12-15` (the working
> tree as of 2026-12-15, uncommitted work included). Read the real views there when you can: start with
> `Sources/Island/Hub/IslandViews.swift`, `Hub/IslandWindow.swift` (sizes, hover), `Hub/Todo.swift`, `Hub/Glance.swift`,
> `Hub/Sky.swift`, `Media/Lyrics.swift`, `Media/SongGifs.swift`, `Hub/Ask/BrowsePanel.swift`, `Tools/Timer/TimerPicker.swift`
> and each tool's settings view under `Sources/Island/Tools/`. Reference screenshots are in `screenshots/`. If you
> can't reach that repo, this file is the fallback.

This branch (`island-replica`) is the base for making the notch on `computer.html` a 1:1 replica of Island,
Sean's macOS notch app. Island's Swift source is **not on GitHub** (it lives only on Sean's Mac at
`~/Documents/Island`), so this file records what the real app shows and does as of **2026-12-15**, read from that
source. Work on `assets/js/island.js` and `assets/css/island.css`; `tools/build.py` only emits
`<div class="isl" data-island>`.

Run locally: `python3 tools/serve.py 4324` in this folder, then open `/computer.html` and hover the notch.

## 1. What the port is missing (port is roughly the 2026-12-09 Island)

1. **Home middle column is To-do, not Active.** See §4.2. The Active card stack is gone from Home (tools are reached
   through search). A bell pill with the count of notifications sits at the right of the "TO-DO" header.
2. **Clock column is two cards** (time card on the sky, weather/glance card under it), not text on a sky. §4.2.
3. **Top bar:** magnifying glass (not the 4-tile grid) at top right; on any page other than Home and Lyrics, a
   back chevron at top left that goes **straight to Home**; page title next to it. On Lyrics, an × replaces the
   magnifying glass. §4.1.
4. **Notifications page** (new): opened by clicking the three newest notifications or the bell pill. §4.3.
5. **Lyrics page** (new): opened by clicking the green equalizer bars right of the closed notch while music plays.
   Stays open until × is clicked (does not close on hover-out). §4.4.
6. **Timer page opens on a "Set timer" picker card** with three number wheels. §4.6.
7. **Island shape:** small outward flares (8 pt quad curves) where it meets the top edge; continuous (squircle)
   bottom corners, radius 26; cards inside use radius 12 (26 − 14 inset) so corners are concentric.
8. **Sizes:** island width 660 pt; band (top bar) height = notch height; content starts 6 pt below the band; 14 pt
   inset left/right/bottom. Home height = band + 6 + max(148, media) + 14. Tool pages = band + 360.

## 2. States and motion

- **Collapsed:** just the notch (black, notch size).
- **Compact** (closed, something running), width notch + 2 × ear (ear = notch height + 12):
  - music playing: artwork (size notch−12) with a white progress ring that starts at top centre and runs
    clockwise, on the left; four green bars bouncing (scaleY 0.33↔1, durations 0.32 + 0.07·i s, offsets 0.11·i s,
    2.5 pt wide, 4.5 pt apart, 12 pt tall) on the right. **Clicking the bars opens Lyrics.**
  - a timer running: a ring in the timer's tint that empties, with the timer symbol, on the left; time left
    (12 pt semibold, monospaced digits) on the right. Takes priority over music.
  - an AI working on Island: a white bar stepping | / — \ every 0.13 s (2×12 pt capsule rotated 45° per step),
    optionally "40%" left of it; the assistant's logo on the right. Hovering then shows the "Island is in use"
    alert ("Island is currently being used by Claude", lock icon, 2.5 s) instead of opening.
- **Alert:** drops out of the notch on its own. Width max(notch + 150, 400), or 480 when it has a breadcrumb;
  height band + 62. Pulsing tinted SF symbol (22 pt, opacity 1↔0.35 every 0.6 s), title 15 pt semibold, subtitle
  12 pt medium white 62%, or a breadcrumb (`Island › Prompter › Text size`, separators white 35%, parts 55%, last
  part 85%). Click to dismiss. An alert arriving while open waits until the island closes.
- **Open:** a page (§4). Shadow black 40%, radius 14, y 4 only when open.
- **Hover:** opens when the pointer is within **24 pt** of the notch (sides and below, rounded corners) for 0.08 s.
  Closes 0.35 s after the pointer leaves (Home) or 0.7 s (other pages). Lyrics never closes on hover-out. Typing
  in a field keeps it open. Opening always lands on Home.
- **Springs:** open = spring(response 0.42, damping 0.76) (a little bounce); close = spring(0.38, 0.95) (no
  bounce). Content grows out of the notch with the shape: scale 0.78→1 anchored top, blur 10→0, opacity
  `shown*1.4-0.15`, spring(0.44, 0.82); on close content shrinks back fast (easeIn 0.14 s) ahead of the shape.
  CSS: `cubic-bezier(.34,1.36,.5,1)` ≈ 0.42/0.76; use real spring keyframes or a JS spring for best match.

## 3. Colours and type

Black island; cards `white 7%` (`#121212`); chosen card `white 11%`; dividers 1 pt `white 8%`, full height.
SF Pro (use `-apple-system, BlinkMacSystemFont, "SF Pro Text"`), SF Pro Rounded for the clock, temps, lyrics,
timer digits (`ui-rounded`). Column headers: 10 pt bold, tracking 0.6, uppercase, white 40%.
Switch: 26×15 capsule, green when on, white 20% off, white knob with 1.5 pt padding, spring(0.25, 0.75).
Bar buttons: 26×22 capsule, white 10% fill, 12 pt semibold symbol white 70%.
Pill buttons: 24 tall, 10 pt side padding, 11 pt semibold, white 14% fill (prominent: white fill, black text).
Chip picker: 22 tall capsules, 9 pt padding, 11 pt; selected white with black semibold text, else white 10%.
Setting row: label 11 pt medium white 60%, 118 pt wide, then the control.

## 4. Pages

### 4.1 Top bar (height = notch height, 2 pt top padding)
Left (14 pt inset): back chevron (not on Home/Lyrics) + title 12 pt semibold white 75% ("", tool name,
"Notifications", "Lyrics"). Right: magnifying glass (opens Search) or × on Lyrics.

### 4.2 Home: three columns between full-height dividers
`[clock 150] 14 | 14 [to-do flex] 14 | 14 [media 230]`.
- **Time card** (height 62, radius 12): live sky behind (sun/moon/stars/clouds/rain/snow/storm/fog by time of day
  and weather code; opacity 0.9, darkened toward the bottom by a gradient to black 35%). `5:52` 36 pt semibold
  rounded white; beside it, stacked: `:49` 13 pt semibold rounded white 75% and `PM` 13 pt white 50%; under it
  `Tuesday, Dec 15` 10 pt semibold white 50%. 10 pt side padding.
- **Glance card** (8 pt below, fills the rest, `white 7%`, 10/6 padding). Pages stacked vertically, swiped
  vertically (follows the fingers with rubber band at ends, springs to the next page past 25% or on a flick;
  mouse wheel = one page per notch, 0.35 s lock), spring(0.34, 0.86). Pages:
  - Weather: SF symbol (multicolour) 15 pt, `67°` 25 pt semibold rounded; right-aligned `H:75° L:56°` 8 pt
    semibold white 60% and `➤ Los Angeles` 8 pt white 40%; under it four hours (time 7 pt white 40%, symbol 9 pt,
    temp 8 pt semibold white 60%) spread evenly. Click opens Weather.
  - Limits: Claude and ChatGPT logos each with two bars (5-hour, weekly).
  - Reminders: next one large (15 pt semibold title, 9 pt detail), then two dim one-liners; a circle to tick off.
  - Calendar: same layout with a coloured capsule instead of the circle.
  - Page dots: a column of capsules (3×10 current, 3×4 others) **on the divider** right of the clock column,
    vertically centred, over a black capsule that breaks the line.
- **To-do column:** header row (16 tall): `TO-DO` and, if there are notifications, a bell pill (bell 9 pt + count
  10 pt semibold, white 50%, 16 tall, white 8% capsule) that opens Notifications. Then a scrolling list of rows
  (24 tall, 2 pt apart): a 16 pt circle (stroke white 45% 1.5 pt; done = white 85% fill with a black heavy
  checkmark), the text 12 pt white 90% (done: white 40% with a strikethrough), × on hover (9 pt bold white 45%)
  deletes. Clicking the circle or the text toggles. Last row: `+` (10 pt bold white 40%) and an "Add a task"
  field (12 pt); Return adds and keeps focus. List changes animate with spring(0.3, 0.85). Saved between visits.
- **Media column:** a stack of source cards (Spotify, Music, a browser tab…). Front card: 7 pt padding, white 6%
  fill on white 7%: artwork 50 pt (corner 20%) with progress ring 2.5 pt (white over white 12%) and the app's
  18 pt badge at bottom right; title 12 pt semibold (marquee when too long: waits 1.5 s, scrolls 30 pt/s, 30 pt
  gap, edges fade), heart (green when liked on Spotify, pink on Music; bounces 1.35× when tapped); artist 11 pt
  white 55%; ⏮ ⏯ ⏭ (12/15/12 pt, 12 pt apart); volume knob 40 pt (270° arc, white, orange above 100%, needle,
  "100" 8 pt bold under the centre; scroll to change, sticks at 100, double-click resets).
  Cards behind peek out to the right (5 pt each, max 2, scaled 0.95/0.90, plain fills white 10%/7%, no text).
  Sideways swipe (or shift-wheel) moves the front card ±14 pt then flips once per swipe, spring(0.3, 0.8). Dots
  under the stack (4×3, current 10×3). Scroll vertically on the artwork to seek (shows `1:23 / 3:45` pill).
  Clicking artwork/title opens the app (here: just fold the island).
  Under the stack: the **Song GIF row**, three tiles with a heart in the corner; click to enlarge (preview over
  Home with "Open on GIPHY" and favourite).
  Nothing playing: one card the full column size, 40 pt circle with a music note, "Nothing playing" 12 pt medium
  white 45%.

### 4.3 Notifications page
Every notification newest first, each a 30 pt tall card (radius 9, white 7%): 24 pt circle (white 8%) with the
tinted symbol, text 12 pt white 88% (2 lines), `now` / `5 min ago` 10 pt white 40%. 4 pt apart. Rows tilt
(rotateX up to 40°) and fade as they scroll out. Height grows with the count (rows × 34, max 9). Esc → Home.

### 4.4 Lyrics page (height 118)
Left (230 wide): the Home media card but the artwork is a **spinning CD** (56 pt, one turn per 4 s, stops where
it is when paused; grooves, sheen, a grey hole with a black centre; progress ring round the edge). Divider. Right:
a drum of three lines: current line in the middle, 20 pt bold rounded, words turn green (`#1FD661`) as they're
sung; lines above/below tilted away (34° per line, radius 66, scale 0.7, fade). Line changes spring(0.55, 0.86).
Corner label "Word-synced" / "Line-synced" (small, white 35%). States: Finding lyrics…, No lyrics found, etc.

### 4.5 Tool pages (height band + 360, scrolls)
Each tool's settings with `SettingRow`, chips, pills and switches. Rows by tool:
- **Awareness** (ear.fill): Test alert; Last heard …; Listen for (+Save); Casual call-outs (+Save); Knocks &
  doorbells; Microphone; Alert sound; Show alert for; Ignore repeats for; Speech language; Direction (Calibrate
  front); Advanced (Settings file, Reload file, Log).
- **Behind Me** (person.fill.viewfinder): Test alert; Alert when a stranger is; Speak warnings; Play sound; Use
  feet; Test mode (I'm a stranger); My face; Someone you know (Add); Known people; Show them in blue; Face
  matching; Camera view; People folder; Ignore everyone in view.
- **Air Mouse** (hand.point.up.left.fill): Open AirMouse window, Folder.
- **Song GIFs** (sparkles.tv): Show GIFs; New GIFs every; GIPHY API key; KLIPY API key; AI.
- **AI Limits** (gauge): Limits page; Alert when a limit resets; Re-read every; Claude Code status line (Set up).
- **AI Updates** (bubble.left.and.bubble.right.fill).
- **Timer** (timer): the §4.6 picker card first, then Pomodoro (Start), Focus for, Short break, Long break, Long
  break after, Start next by itself, Break reminders (every …), Sound.
- **Prompter** (text.alignleft): script editor ("Paste or type your script here"), Top, Done, Text size.
- **syncType** (character.cursor.ibeam): Start now.
- **Audio Sync** (hifispeaker.2.fill): Stream; Volume sent (%).
- **Nova** (waveform.circle.fill): launcher.

### 4.6 Timer "Set timer" card
Card (radius 12, white 7%): "Set timer" 15 pt bold + "Swipe or click each number." 10 pt white 50%; a Study /
Break segmented capsule at top right. Three wheels HOURS : MIN : SEC (rows 26 pt, 4.6 rows tall; selected row
24 pt bold rounded on a white 8% band across all three; neighbours smaller and dimmer, curving away; labels 9 pt
bold tracking 0.6 white 40%; colons 22 pt bold rounded). Scroll/drag a wheel or click a number. A 4 pt progress
bar under the wheels. Buttons: Start (prominent, ≤140 wide, 32 tall) and Reset; while running: Pause, +1 min,
Stop, wheels count down, bar fills. Any length up to 23:59:59.

## 5. Search and Ask (panels under the notch, island stays closed)
Opened by the magnifying glass. Width 560. **Search field:** capsule 62 tall, black, 1 pt white 10% border,
shadow; placeholder "Search or Ask" 22 pt white 42%; mic 20 pt white 60% at the right (26/18 padding); a category
chip (13 pt semibold, 28 tall, white 14% capsule) appears at the left when inside a category.
**List** 10 pt below: rounded rect radius 30, `white 7.5%`, 1 pt white 9% border, 10 pt padding, rows 52 tall
(max 8 visible, then scrolls): icon 21 pt (30 wide), title 17 pt, optional breadcrumb 11 pt medium white 42%,
right side 15 pt white 32% (⌘1…⌘4, or the current value, or ↩ for a command). Selected row: white 9% fill radius 16.
Home list: Tools ⌘1, Active ⌘2, Settings ⌘3, Island ⌘4 (Island: Open at login, Make a tool, Quit Island).
Keys: arrows + Return pick, ⌘1–4 jump, Esc clears text → leaves category → closes, ⌫ on empty leaves category,
click elsewhere closes. **Ask:** typed commands ("turn Awareness off", "open Timer", "turn off knock alerts",
"alert sound ping", "make the prompter text bigger") are previewed as a row with ↩; Return applies and drops a
confirmation alert with the breadcrumb. Ambiguous commands ("turn off sound") list every fit and change nothing.
The port's `P` parser already mirrors `CommandParser.swift`.

## 6. Also requested: Tender (money app) mockup on the computer
Sean made an interactive Tender prototype in Claude Design (artifact slug
`4997ec21-ec3c-48f8-a886-694ed920197f`, file `project/Prototype.dc.html`, 390×844, plus screen images and a
showcase board). It should replace or fill the Tender app window on the computer page (Tender is the iOS app in
`os-data`, `id: "tender"`). The prototype is a Claude Design component (`<x-dc>` with `sc-if` / `sc-for` /
`{{ }}` bindings and a `DCLogic` class) and needs the design runtime (`support.js`) to render; either export it
from Claude Design as standalone HTML or render it with that runtime in an iframe.

A copy of the prototype is in this branch at `docs/tender/Prototype.dc.html` (with `canvas.json`). The runtime is not
committed, since it's Claude Design's own code and this repo is public. Preferred route: port the prototype to plain HTML,
CSS and JS. Its `DCLogic` class is ordinary JS, and the template uses `sc-if`, `sc-for` and `{{ }}` bindings, so it can be
rewritten as a small vanilla renderer. Then put it in the Tender app window, inside an iPhone frame.

## 7. Done means
Every feature above is on the web notch with believable sample data; hover-open, clicks, scrolling, swiping and
page open/close all work with springy motion; checked in a browser with no console errors; anything that can't be
copied exactly is listed with the reason.
