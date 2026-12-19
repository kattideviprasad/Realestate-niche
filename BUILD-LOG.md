# Aranya Estates — BUILD LOG

## READ ME FIRST

### 1. What's done
All rounds 0–5 are built, tested on desktop 1440×900 and phone 390×844, committed locally, and **live**:

**https://aranya-estates-alpha.vercel.app**

Hero (scroll-scrubbed Flow film with arch intro, 4 beats, journey rail, handover) → Manifesto → Villas (carousel, modal, code-drawn floor plans + lens) → Inside (Stone House stage) → Golden Hour (Casa Sol port, 5:00 → 8:30 PM) → Amenities (sticky reveal) → Location (line map + 3D pin) → Gallery (contact sheet, focus on hover) → Site visit (validated demo form, stateful button) → Footer. Reduced-motion and no-JS fallbacks, OG image, favicons. All numbers are invented and marked *demo*.

Key numbers (live): LCP on slow 4G **1.06 s desktop / 1.03 s phone**; hero scrub p95 **8.4 ms desktop / 2.9 ms phone** (target < 10); every other section p95 ≤ 8 ms; hero JS **54 KB gz**; frames **8.7 MB** desktop / **1.1 MB** phone.

### 2. Contact sheets to look at (`site/screenshots/`)
- `round-5-live.jpg` — the live site, hero at 0–100 % + every section, desktop + phone (**start here**)
- `round-4.jpg`, `round-4-states.jpg` (gallery hover, form errors/success), `round-4-reduced.jpg` (reduced motion)
- `round-3b-states.jpg` (golden hour sunset after fixes), `round-2-states.jpg` (villa modal + lens, Inside stage)
- `round-1.jpg` (hero first pass)

### 3. Open issues / what you need to do
1. **Real night image.** Golden Hour uses a sharp-made stand-in (`public/img/aerial-night-standin.webp`). Generate `17-aerial-community-night.png` with the Nano Banana prompt in `04-image-map.md`, save it in the niche folder, then in `site/`: `node scripts/night-standin.mjs --from ../17-aerial-community-night.png` → rebuild/redeploy. One file changes; no code. Check its hill line sits on the same pixels as image 12.
2. **Push to GitHub.** The repo `kattideviprasad/Real-estate-niche` wasn't found (not created yet, or git not signed in; `gh` isn't logged in). Create it empty on GitHub, then in `site/`: `git push -u origin main`. (If asked to sign in: `gh auth login` first.) Optional: connect the repo in Vercel → project `aranya-estates` → Settings → Git, so pushes auto-deploy.
3. **PageSpeed** on the live link (mobile + desktop): https://pagespeed.web.dev/analysis?url=https%3A%2F%2Faranya-estates-alpha.vercel.app — targets mobile ≥ 85, desktop ≥ 95. Likely first fixes if short: lighter first-frame batch on mobile, fewer font files preloaded.
4. **Stone House full source** was never pasted, so the port is from `stone-house-NOTES.md` only. Not blocking. If you still have access, paste it into `references/21st/stone-house-scroll-hero.tsx` for a later polish pass (ambient sound, CTA ring).
5. Nice-to-have: a custom domain in Vercel; the ambient sound bonus for the YouTube demo (not in v1).

### 4. For the build chat (short)
**Stack:** Astro 7.5 (static, TS) · vanilla TS canvas image sequence for the hero · GSAP 3.15 ScrollTrigger + Lenis 1.3 on `gsap.ticker` · React 19 + Motion 15 islands (`client:visible`) only for Villas and Inside · Tailwind v4 + `tokens.css` · sharp + ffmpeg scripts · Playwright (Python) tests · Vercel.

**Process:** scripts make every asset (`palette.mjs`, `prep-images.mjs`, `make-frames.mjs`, `ridge.mjs`, `night-standin.mjs`, `og.py`); each round = build → `tests/run.py` (preview server up/down) → `shoot.py` contact sheet + `states.py` interactions + `perf.py` (slow-4G LCP, headless real-GPU frame times) → fix → log → commit.

**Problems → fixes**
- Veo grain made desktop frames 11.8 MB at q72 → `median(3)` before scaling → 8.7 MB, same look (our own grain tile on top).
- First scrub p95 18 ms (each frame's first decode + GPU upload), second pass 8 ms → **idle warm-up**: while the scroll is still, draw one unseen frame per 2 ticks onto an offscreen canvas at the real size → first-scrub p95 8.3 ms.
- Ink-on-ivory → ivory-on-film text without animating `color`: two stacked copies crossfaded by opacity.
- Big scroll-driven layers never reach opacity 0 (raster spikes on the HD 530).
- Casa Sol's soft-light blend layer → plain warm gradient (blend modes too slow here); plate aligned to the top because the sky is only 10 % of the aerial.
- Night stand-in: lake read as "lights", roof dots, no pools → region mask, window panes below roof edges, pool test on dark teal.
- Islands bundled all 19 blur placeholders → pass only the needed images as props.

**Lessons**
- For canvas image sequences on weak iGPUs, the cost is the first draw of each frame, not `drawImage`: pre-warm in idle time.
- Measure frame cost headless with the real GPU and vsync off, on a production preview — and measure the *first* pass, not just a warm one.
- Port 21st/Aceternity ideas to vanilla when they hold no state; keep React for real UI state (modal, spring stage).
- Use the film's own coordinates for type, and pick text positions from actual frames (dark gate/hedge for ivory, light facade for ink).

---

## Notes from the rounds

---

## Round 0 — setup (Dec 19, 2026)

**Toolchain:** node 26.13, npm 11.20, git 2.55, ffmpeg N-125875 (2026-07-31) on PATH, Python 3.12 + Playwright. Vercel CLI 55 is installed and logged in (`kattideviprasad`). `gh` is installed but **not** logged in.

**What changed**
- `site/` created by hand (Astro 7.5 + TS strict, `@astrojs/react`, Tailwind v4 via `@tailwindcss/vite`, gsap 3.15, lenis 1.3, motion 15, sharp 0.35).
- `site/.gitignore` copied from `site-gitignore.txt` **before** `git init` (branch `main`), remote `origin` = `https://github.com/kattideviprasad/Real-estate-niche.git`.
- Fonts self-hosted in `public/fonts/`: Boska 300/300i/400/400i/500, Switzer 300/400/500 (Fontshare woff2, ~210 KB total, only 4–5 load on first paint).
- `scripts/palette.mjs` → `src/styles/tokens.css` (k-means per source image, sparkle cropped). Measured vs plan:

| token | plan | measured / used |
|---|---|---|
| ivory | #F3ECE0 | #F3ECE0 (kept: it's "lifted toward white" by design) |
| plaster | #EDDABE | #DFCCB1 (Δ23) |
| stone | #D2C1AB | #D2C2AB |
| stone-deep | #9D8A71 | #93826A |
| brass | #A68568 | #A7876C |
| teak | #AA682D | #AA682D (no close cluster in the door image, kept plan) |
| olive | #4A4428 | #4D4629 |
| olive-deep | #272617 | #1F2012 |
| ink | #1F1A10 | #231A0B |

- `scripts/prep-images.mjs` → 19 images in `public/img/` (`*-d.webp` long edge ≤1920, `*-m.webp` long edge 960, 32 px blur placeholders inlined in `src/data/images.ts`). Sparkle crop (7% right/bottom) checked by eye on `villa-banyan-m.webp`: clean.
- `references/21st/` notes copied to `site/docs/` (`casa-sol.tsx` renamed `.txt` so TS ignores it).
- `CREDITS.md` with Stone House, Casa Sol, Aceternity, Fontshare.

**Decisions**
- The `00-seq-*` stills only exist as `*-clean.png` (1920×1080, already cropped). Used `flow-inputs/00-seq-*-clean.png` for the web copies (poster fallback / reduced-motion stills) with no extra crop.
- Budget: round 5 wants nothing but frames over 300 KB. prep-images steps quality down (q78 → min q60, then smaller long edge) until each desktop copy is ≤ 300 KB. Affected: seq-door q72, villas q60–66 (Neem at 1440 px), courtyard q66, trail 1200×1600 q60, aerials q60–72, sandstone q60.
- Added `--stone-text: #6E6150` for small captions on ivory, because `--stone-deep` is only ~3.3:1 there (rule 27 wants 4.5:1). `--stone-deep` stays for hairlines/decor.
- Push: `git ls-remote` says **repository not found** (repo not created yet and/or not signed in). Will not push (as instructed); steps logged at the end.

**Numbers:** placeholder page builds in 1.6 s.

---

## Round 1 — hero, desktop and phone (Dec 19, 2026)

**What changed**
- `scripts/make-frames.mjs`: ffmpeg crops the top-left **1216×684** of both Flow clips (removes the Veo mark), joins A + B (B's first 2 frames dropped) → 382 frames in `raw-frames/all/`; sharp samples **144 desktop frames 1280×720 WebP q72** and **72 phone frames 405×720 WebP q70** (centre 9:16 crop 385×684), plus `poster-d.webp` / `poster-m.webp`.
  - Seam A→B checked on a tile of frames 190/191/192: invisible.
  - Checked by eye: desktop frame 143 and phone frames 0/35/50/71 — no Veo mark, path + door centred.
- `src/components/Hero.astro` + `src/scripts/hero.ts` + `src/data/hero.ts` + `src/scripts/curve.ts` + `src/scripts/smooth.ts` (Lenis on `gsap.ticker`).
  - Canvas sequence player: `<img>` frames (no ImageBitmap), pass 1 = frames 0–10 + every 8th (every 4th on phone), pass 2 = the rest, 6 at a time with `img.decode()`; nearest loaded frame; redraw only on index change; DPR cap 1.5.
  - Arch: ivory SVG panel with an arch-shaped hole (even-odd path) + 1 px brass inner line, **scaled** about the arch centre to open (no clip-path). Hidden (`visibility`) once fully open.
  - Intro (first 5 s): poster painted at once → 0.3 s arch + header fade in (arch settles from 1.22× to 1×) → 0.8 s "*Arrive* / AT ARANYA" rise out of masks → 1.2 s auto push-in frames 0→10 (once pass 1 is in) → scroll cue breathes.
  - Monotone-cubic scroll→frame curve from the timing table; 4 beats in film coordinates (`--fw/--fh`), rise in from masks, fade out 1.5× slower; exposure ramps; hold + 2.5 % push-in + handover to `--olive-deep`; grain tile drawn once; journey rail (Gate · Garden · Door · Home) with a teak dot.
  - Ink ↔ ivory **duplicate copies** crossfaded with opacity (header + "Arrive" sit on the ivory panel first, then on the film) instead of animating `color`.
  - Phone (≤767 px or portrait ≤ 4:5): 72-frame set, 560svh, beat 1 in the ivory panel above the arch, the other lines set low over a darker frame, rail = thin track on the right edge.
  - Reduced motion: 4 stills (frames 10/52/75/138) crossfading by zone, no scrubbing, no arch; set in CSS so the first paint is already right.
  - Magnetic CTA (vanilla, `gsap.quickTo`, max 6 px), `Base.astro` layout with poster/font preloads, favicon (arch mark).
- Tests: `tests/run.py` (starts `astro preview` on :4329, runs a command, kills the process tree), `tests/shoot.py` (screens + contact sheet), `tests/perf.py` (LCP on throttled slow 4G + scrub frame cost, headless real GPU with vsync off).

**Problems + fixes**
- Desktop frames were 11.8 MB at q72 (plan said 6–8). Cause: Veo's film grain. Fix: `median(3)` on the 1216-px source before scaling (no visible change side by side; we add our own grain tile) → **8.67 MB**, still q72.
- Desktop scrub p95 was **18.3 ms** (47 frames > 16 ms) on the first pass, **7.9 ms** on a second pass. `drawImage` costs ~0.1 ms on the main thread; the cost is the first decode + GPU upload of each frame. Fix: **idle warm-up** — when the scroll hasn't moved for 220 ms, draw one not-yet-drawn frame per 2 ticks at the real size onto an offscreen canvas. First-pass p95 → **8.3 ms**, 0 frames > 16 ms. (Layer experiments: removing grain/overlays changed little; removing the film push-in changed nothing.)
- The rail sat on top of "Arrive" → moved to the right edge. Phone "Arrive" landed on the photo inside the arch → moved into the ivory panel above it. Beat 1 over the light trees needed more exposure (0.16 → 0.24) and a soft shadow on the ivory copy only.

**Decisions**
- Intro push-in vs the curve: frame = `max(curve(p), introFrame)`, so after the intro the first ~10 % of scroll opens the arch over frame 10 and the scrub continues from there (no jump back to frame 0).
- No 9:16 crop can hold both sofas of the living room (they sit near both edges); centre crop keeps door, table and glass wall. Same x for both clips.
- Large layers whose opacity is scroll-driven never reach exactly 0 (exposure ≥ 0.02, handover ≥ 0.01, top scrim ≥ 0.02) — the HD 530 raster-spike lesson from Mukta.

**Numbers** (production preview, this PC)
| | desktop 1440×900 | phone 390×844 |
|---|---|---|
| poster / LCP on slow 4G (1.6 Mbps, 150 ms RTT) | **1.44 s** | **0.66 s** |
| pass 1 loaded (local) | 1.46 s | 0.16 s |
| all frames loaded (local) | 3.5 s | 0.5 s |
| hero scrub p95 / p99 / frames > 16 ms | **8.3 ms** / – / 0 | **5.2 ms** / 6.4 ms / 0 |
| frames | 144 × 1280×720, **8.67 MB** | 72 × 405×720, **1.11 MB** |
| hero JS (gsap + ScrollTrigger + lenis + hero) | **54.1 KB gz** | same |

Contact sheets: `screenshots/round-1.jpg`, `screenshots/round-1-reduced.jpg`.

---

## Round 2 — Manifesto, Villas, Inside (Dec 19, 2026)

**What changed**
- **Manifesto** (`Manifesto.astro`): Text Generate Effect ported to **vanilla GSAP** (no React needed): words 0.16 → 1 opacity, 0.08 s apart, once at 72 % of the viewport. Full sentence also in an `sr-only` span. Brass-handle detail (14) in a hairline frame + 4 facts (40 villas, 12 acres, 1,100 trees *demo*, 900 m to the lake *demo*). Sits on `--olive-deep`, continuing the hero handover.
- **Villas** (`Villas.tsx` island, `client:visible`, + `VillasSection.astro`): Apple Cards Carousel restyled — 3 landscape collection cards (N°, name, one line, "See the plan"), snap row + prev/next buttons. Card → modal (scrim, no backdrop blur) with photo, story, spec grid (all marked demo), CTA to the site-visit form, and an **SVG floor plan drawn in code** (`src/data/villas.ts`: rooms, open/water/core kinds, trees, scale bar, north arrow) inside a **Lens** (transform-only: a circle holding a 2.2× copy, no clip-path). Esc closes, focus is trapped and returned to the card, Lenis stops while open.
- **Inside** (`Inside.tsx` island + `InsideSection.astro`): Stone House "Residence" stage — section `100svh + 3×85svh`, sticky 7fr/4fr stage, images 04–07 rise over one another (inner −68 % → 0, scale 1.1 → 1, the one below steps up 14 % and darkens to 0.55), scroll followed on a spring (170/32/0.4), index names at 22 % with the active one full ivory, one description cell that swaps without changing height, CTA whose words roll up on hover. Phone: frame on top, only the active name + description below. Reduced motion: 2-column list of stills.
- `tests/states.py`: scroll to a fraction of a section, open the villa modal + hover the lens.

**Problems + fixes**
- "Living · double height" overflowed its room on the plan → labels can wrap (`\n` → tspans, second line smaller).

**Decisions**
- Aceternity components that need no state (Text Generate Effect, Magnetic Button) are vanilla GSAP; React + Motion only for Villas and Inside (plan: islands below the hero, `client:visible`). Keeps the hero JS at 54 KB gz; React (68 KB gz) loads only when the villas come into view.
- Card images are landscape 4:3 (the villa renders are 4:3) instead of Apple's tall cards, so nothing important is cropped.
- No fade-up entrances on every section: motion only where the visitor acts (modal, lens, carousel) or where it carries meaning (manifesto fill, Inside stage).

**Numbers** (production preview, headless real GPU, vsync off)
| p95 / max ms | desktop | phone |
|---|---|---|
| hero scrub | 8.8 / 20 (1 frame > 16) | 2.6 / 4.6 |
| manifesto | 6.8 / 53 (3 > 16, as the villas island hydrates) | 2.6 / 18 |
| villas | 4.7 / 10.5 | 2.9 / 87 (1 frame: hydration) |
| inside | 5.5 / 9.3 | 2.4 / 6.8 |

JS gz: hero bundle 54 KB; React client 68 KB + Villas/Inside chunks (loaded on visible).
Contact sheets: `screenshots/round-2.jpg`, `screenshots/round-2-states.jpg`.

---

## Round 3 — Golden Hour, Amenities, Location (Dec 19, 2026)

**What changed**
- `scripts/ridge.mjs` → `src/data/ridge.json`: the sky/hill boundary of image 12, measured column by column (8 px steps, 4-row confirmation below 86 % of the column's sky brightness, median-of-5 smoothing). Checked as a red overlay: follows the hills; the faint far-right hills sit slightly above it.
- **Night stand-in** — `scripts/night-standin.mjs` → `public/img/aerial-night-standin.webp` (1920×1080, 78 KB): blue-hour grade (recomb + exposure down + gamma), deep-blue → dusk gradient sky above the measured ridge with a blurred amber band along it, faint sky tint on the lake (feathered), 95 warm 2700 K window glows (ellipse wash + two small lit panes, placed on the brightest roof cells below the lake, spaced ≥ 46 px, smaller further away) and 5 turquoise pool glows (cells where G and B beat R). **STAND-IN — see Open issues.** Swap: `node scripts/night-standin.mjs --from ../17-aerial-community-night.png` rewrites the same file; the path lives in `src/data/golden.ts` only.
- **Golden Hour** (`GoldenHour.astro`, vanilla — Casa Sol needs no React): page scroll instead of its inner scroller, sticky stage, plate aligned to the **top** (the sky band is only ~10 % of the image, so it must never be cropped), sun clipped by a static SVG clip path built from our ridge, sets behind the middle hill (`SUN_X 0.45`), clock 5:00 PM → 8:30 PM (Late afternoon / Golden hour / Sunset / Blue hour / Nightfall), slider, "Watch the sunset" / "Back to 5 PM" (Lenis scroll), horizontal drag, phone pans toward the sunset. Kept its reduced-motion (`scrub: true`) and keyboard handling (native range input). Removed Casa Sol's AM/morning reversal (confusing for a single evening).
- **Amenities** (`Amenities.astro`): Sticky Scroll Reveal as vanilla ScrollTrigger — 4 text blocks on olive, a sticky hairline-framed picture that crossfades (opacity) to the active one. Phone: picture inline above each block, no sticky.
- **Location** (`Location.astro`): schematic SVG map (ORR, Osman Sagar, Himayat Sagar, Musi, 5 destinations with routes from Aranya), 3D pin (perspective rings pulsing under a floating card), drive-time list marked *approx., demo*, top-down aerial (13) at 7 % behind.

**Problems + fixes**
- Night v1 was far too dark and had a row of false "lights" along the lake (bright water counted as roofs); lights looked like rooftop dots; no pools found. Fixes: brighter grade, lake band excluded by region, glows moved below the roof edge with window panes, pool test changed to "G − R > 10 and B − R > 8" (pools are dark teal, not bright).
- Hard horizontal edge where the lake tint started → feathered gradient.
- The sun was hidden under the title and the top shade → title moved to the bottom-left above the clock, top shade lightened, sun moved to x 0.45 so it's also inside the phone crop. On phone the place label collided with the sun → hidden on phone.
- Map labels were ~6 px on phone → phone shows only dots, lakes and the pin (the list below has the names and times).

**Decisions**
- Casa Sol's `mix-blend-mode: soft-light` gold layer → a plain warm gradient wash (blend modes over a full-screen fading layer are expensive on the HD 530). Night plate and gold use `will-change: opacity` (continuously faded big layers — FORGE lesson).
- Sticky Scroll Reveal, 3D Pin and Casa Sol ported to vanilla/CSS (no state needed) — keeps React to Villas + Inside.

**Numbers** (p95 / max ms, headless real GPU)
| | desktop | phone |
|---|---|---|
| hero scrub | 8.2 / 14.6 | 2.9 / 4.9 |
| golden hour | 7.4 / 10 | 4.6 / 14.7 |
| amenities | 4.6 / 7.2 | 2.0 / 3.2 |
| location | 2.8 / 3.8 | 1.4 / 1.9 |

Contact sheets: `screenshots/round-3.jpg`, `screenshots/round-3-states.jpg`, `screenshots/round-3b-states.jpg` (after fixes).

---

## Round 4 — Gallery, Site visit, Footer, polish (Dec 19, 2026)

**What changed**
- **Gallery** (`Gallery.astro`): Focus Cards as a contact sheet — 3 rows, 14 frames, widths by each image's real aspect ratio, hairline frames, frame numbers + titles; hovering one dims the others to 38 % (`:has()`, opacity only, `hover: hover` devices). Phone: each row swipes sideways with snap.
- **Site visit** (`Visit.astro`): terrace (16) full-bleed with an exposure gradient; copy on the photo, form on an ivory card (a form needs a surface). Real `<label>`s, `autocomplete`, inline errors with `aria-invalid` + `aria-live`, Indian mobile check, date ≥ today. Stateful Button in vanilla: idle → "Sending" (spinner) → "Request received" + status line. Demo only, nothing is sent or stored (said on the form).
- **Footer** (`Footer.astro`): olive-deep, "ARANYA ESTATES / *Gandipet*", section links, address, RERA line marked *demo*, fiction + AI-image + MIT credits, "QUIET BY DESIGN" hallmark in the corner.
- **OG image + icon** (`scripts/og.py`, Playwright with the real fonts): `public/og.jpg` 1200×630 (hero frame 10 + wordmark + "*Arrive* / AT ARANYA"), `public/favicon.png` 180 px (apple-touch-icon), plus the SVG favicon.
- **Polish:** sandstone (15) as a 5 % texture on the ivory Villas and Gallery panels (9.6 KB greyscale tile, not the 246 KB photo); every transition ≥ 0.8 s; in-page anchor clicks move keyboard focus to the target section; `<noscript>` shows the hero poster + "Arrive"; React islands now get only their 7 images as props (the blur placeholders for all 19 images were being bundled into the Motion chunk: 41 → 36 KB gz, no base64 in any JS).

**Problems + fixes**
- OG render came out without the photo or fonts (Playwright blocks `file://` from `set_content`) → render from a temp HTML file in `lab/`.
- The states script's form capture showed the idle button; a direct test showed the submit works ("done" + the status message) — the click in the capture landed during a scroll. Left as is.

**Decisions**
- No fixed nav or floating CTA after the hero (the research notes call hero clutter / floating bubbles cheap); CTAs live in the hero, the villa modals, Inside and the footer.

**Numbers** (production preview)
| | desktop | phone |
|---|---|---|
| poster / LCP, slow 4G | **1.06 s** | **0.92 s** |
| hero scrub p95 / max | **9.5 / 13.3 ms** | 3.5 / 33.9 ms (1 frame) |
| worst other section p95 | golden 7.9 ms | golden 4.0 ms |
| frames | 8.67 MB (144) | 1.11 MB (72) |
| JS gz | hero path 54 KB; React client 65 KB + Motion 36 KB + islands 6–7 KB each, loaded on visible | |

Contact sheets: `screenshots/round-4.jpg`, `screenshots/round-4-states.jpg`, `screenshots/round-4-reduced.jpg`.

---

## Round 5 — ship (Dec 19, 2026)

**What changed**
- Clean `npm run build`: **dist 18 MB** = frames 11 MB (desktop 8.67 + phone 1.11 + posters), images 6.3 MB (desktop + phone copies of 19 images + night plate + tile; each loads only when needed), JS 611 KB raw across all chunks, fonts 232 KB, `index.html` 68 KB (18 KB gz). **Nothing outside `seq/` is over 300 KB.**
- `vercel.json`: framework astro, long immutable cache on `/seq/*` and `/fonts/*`, 30 days on `/img/*`. `.vercelignore` keeps tests/screenshots/docs/PNGs out of the upload.
- **Deployed to Vercel (production):** https://aranya-estates-alpha.vercel.app — project `kattideviprasads-projects/aranya-estates`, root = `site`. `astro.config.mjs` `site` set to that domain so `og:image` is absolute and correct; redeployed.
- Tested the live site on desktop and phone (`screenshots/round-5-live.jpg`): same as local.

**Live numbers** (this PC, headless, real GPU; LCP with Lighthouse-style slow 4G 1.6 Mbps / 150 ms RTT)
| | desktop | phone |
|---|---|---|
| LCP (poster + headline) | **1.06 s** | **1.03 s** |
| pass 1 frames in | 0.71 s | 0.17 s |
| all frames in | 3.1 s | 0.48 s |
| hero scrub p95 / max | **8.4 / 34 ms** (1 frame > 16) | **2.9 / 6.7 ms** |

**Not done (needs Devi)**
- **GitHub push:** `git ls-remote` → "Repository not found" (checked at round 0 and again now). The repo doesn't exist yet and/or git isn't signed in for it, and `gh` is not logged in. Per instructions I did not create the repo or change any settings. 5 local commits are ready on `main`.
- **PageSpeed:** needs you — run it on the live link (below).
- `vercel link` wrote `site/.env.local` (a Vercel OIDC token) and appended `.vercel` / `.env*` to `.gitignore`; both are ignored and **not committed** (checked).
