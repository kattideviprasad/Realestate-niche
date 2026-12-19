# Aranya Estates — BUILD LOG

(The "READ ME FIRST" summary goes on top when the build is finished.)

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
