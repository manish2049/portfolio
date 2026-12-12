# DESIGN.md — ym. portfolio v2 ("live workspace")

Direction pinned by the owner: ethiack.com as the reference, "with a touch of my portfolio and like my aesthetic".
Nothing from ethiack is copied (code, copy, images, fonts); only the idiom: editor tabs, dithered scan-lit imagery, pixel display type, square-plus actions, a floating mint dock.

## Colour
| Token | Value | Use |
|---|---|---|
| `--void` | #0a1613 | dark ground (hero, skills, work, footer) |
| `--deep` | #050c0a | Notewise chapter |
| `--void-2` / `--void-3` | #0f201b / #14291f | panels, cards, hover |
| `--field` / `--field-2` | #dcf2e4 / #eef9f2 | light chapters (about, grades, contact) |
| `--mint` | #6bf0a8 | the one signal colour: display type, actions, dock |
| `--mint-2` | #2fd69a | owner's original mint; art and scrollbar |
| `--frost` / `--mute` | #e6f5ec / #8fb3a3 | text on dark |
| `--ink` / `--ink-soft` | #0a1613 / #2d4b3f | text on light |
| `--sun` | #ffce3a | owner's sun: focus ring, "Say hi", live dot |
| `--pink` | #ff6fae | owner's pink: art only |
No violet anywhere.

## Type (self-hosted in `assets/fonts`)
- **Chakra Petch** 500–600: display and headings (hero, section titles, Notewise, Let's talk!, emails, card titles); angular cut corners match the pixel/editor world.
- **Host Grotesk** 400–500: body copy.
- **Spline Sans Mono** 400–500: file tabs, labels, buttons, data — things that are code or data.
- **Tiny5**: pixel raster face for the MEET/MANISH letters and numerals; numerals are redrawn as LED cell matrices on `<canvas>` (real value in a visually hidden span).

## Components
- **Editor tabs** (top): one file name per section, ink underline tracks the active one, IST clock right.
- **Dock** (bottom): two columns. First, a dark Spotify-style **player** ("My song": art tile with equaliser, title, seekable progress bar with times, round play/pause); then the floating mint **nav** (wordmark, section links, GitHub, "+ Say hi"). Below 1000px the player stacks above the nav as a full-width mini player; below 820px the nav links move into Menu.
- **Plus button**: square mint `+` + outlined mono pill; `+` turns 90° on hover, pill fills; press scales 0.97.
- **Text link**: underline that wipes out on hover.
- **Panels**: sticky stacked skill groups, 16px radius, dithered generated art.
- **Raster**: `canvas[data-raster]` LED numerals; roll like an odometer on first view, cases re-roll on hover.
- **Player behaviour**: plays `assets/audio/my-song.mp3`, a 29 s clip the owner supplied (copied from their Downloads), labelled only "My song". Starts at 0:00 (`data-start="0"`; set seconds there to start later) and loops. The total time fills in whenever the browser learns the length; unknown length shows `-:--` and locks seeking; a missing file shows `-:--`, a dimmed button, and a toast only when play is pressed. Seeking needs a server that sends `Accept-Ranges` (Vercel does; local preview uses `serve.py`).

- **Glitch robot** (hero): original pixel robot on `<canvas id="robot">`, LED cells with a dark outline; floats, blinks, eyes follow the pointer, chest lights cycle, and every 2–5 s glitches (row tears, pink/sun channel split, noise blocks). Sits below the hero actions on desktop and in its own row on tablet/phone, never behind text.

## Motion (GSAP 3.13 + ScrollTrigger + SplitText + ScrambleText, Lenis)
- One authored load: boot log (once per session) → field fades in, headline lines rise through masks, lead and actions follow, chrome slides in.
- Scroll moments: MEET/MANISH letters converge (scrub); about text lights word by word; numerals roll; panels settle back as the next stacks; Notewise steps light in order.
- Ease: expo.out / `cubic-bezier(.23,1,.32,1)`; UI transitions ≤ 300 ms; tweens use `overwrite` so they can be interrupted.
- Reduced motion: no boot, no GSAP, static shader frame, all content visible.

## Imagery provenance
No photographs or downloaded images. Every raster on the page is generated at runtime by `assets/js/site.js`: the hero robot (2D canvas, hand-authored cell map), the hero field (WebGL fragment shader, Bayer-dithered), the dithered panel art (2D canvas, Bayer 4×4), and the LED numerals (Tiny5 sampled into a cell grid).

## Checks run (2026-12-13)
- impeccable detect: clean except Geist→replaced; scan stripes kept on purpose (reference idiom).
- taste-skill perf: 0 FAIL (143 KiB, CLS 0.003, 1 WebGL context); copy-lint: 0 FAIL (2 WARN kept: owner's "Let's talk!"; panel counts removed).
- taste-skill layout check: edges fixed; one-section-per-screen findings waived (scroll-story portfolio, not a company page).
- web-interface-guidelines: color-scheme, scroll-padding under fixed chrome, safe-area dock, translate="no", touch-action, overscroll containment applied.
