# Stone House Scroll Hero — Villa Film (Systra Tools) — port notes

Source: https://21st.dev/@systra-tools/components/stone-house-scroll-hero · **MIT** · React + framer-motion + lucide-react · 84 KB single file.
Unlocked with a free view on Dec 19, 2026.

> **Devi, do this today:** open the page above in your browser (logged in to 21st), click **Component.tsx → Copy**, paste into a new file `references/21st/stone-house-scroll-hero.tsx` in this folder, and save. The free view may not last past today, and Claude Code can't open your 21st account. The notes below are enough to build without it, but the full file is better.

## How it works (in plain words)
- A 20 s **video** (1920×1080, 24 fps, a keyframe every 0.25 s) is **seeked** by scroll; it never plays. We replace the video with our **144-frame WebP sequence on a canvas**. Everything else carries over.
- Seeks are asked for in **whole frames**, and only when the previous one has landed. For us: redraw only when the frame index changes.
- The hero section is `780svh` tall (620svh on phones) with a sticky 100svh frame inside.

## Ideas to port (with their code)

### 1. Non-linear scroll → time (slow zones for reading)
`TRAVEL` pairs = [scroll progress, film seconds]. Flat stretches = slow zones where a line is read; steep ones = the camera travels with no text. A monotone cubic joins them so the speed never jolts or runs backwards.
```ts
const TRAVEL: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.04, 0.35],
  [0.16, 2.5], // above the ridge, under the opening line
  [0.25, 5.7], // through the palms, film only
  [0.3, 6.25], // up the steps, under the material
  [0.35, 6.9],
  [0.48, 10.9], // under the roof: architecture and one small label
  [0.555, 11.2],
  [0.625, 11.45], // at the glass wall, all but still, while the three words gather
  [0.66, 11.85],
  [0.71, 14.2], // the doors open and the camera goes through them
  [0.77, 16.1],
  [0.82, 16.9], // along the water, under the light
  [0.86, 17.6],
  [0.93, 18.75], // slowly over the edge, while the last line rises behind it
  [0.96, HALT],
  [1, HALT],
];

const TANGENTS = (() => {
  const n = TRAVEL.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    d.push((TRAVEL[i + 1][1] - TRAVEL[i][1]) / (TRAVEL[i + 1][0] - TRAVEL[i][0]));
  }
  const m = new Array<number>(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i += 1) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i += 1) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return m;
})();

const filmTime = (p: number) => {
  let i = 0;
  while (i < TRAVEL.length - 2 && p > TRAVEL[i + 1][0]) i += 1;
  const [x0, y0] = TRAVEL[i];
  const [x1, y1] = TRAVEL[i + 1];
  const h = x1 - x0;
  const t = Math.min(1, Math.max(0, (p - x0) / h));
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * TANGENTS[i] +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * TANGENTS[i + 1]
  );
};
```
**For Aranya:** same code, but the second number is a **frame index (0–143)** instead of seconds. Use the table in `05-flow-and-frames.md`.

### 2. Beats: when each line is on screen
Each line has `enter: [from, to]` and `exit: [from, to]` in scroll progress. Lines rise out of a mask on the way in, and only fade on the way out, half as fast again. Two stretches have no text at all (fast travel). Stagger between lines of one block: `0.006` of progress.
```ts
const gentle = (t: number) => t * t * (3 - 2 * t);
/** A piecewise line through [progress, value] pairs, eased per piece. */
const curve = (points: readonly (readonly [number, number])[], p: number) => {
  if (p <= points[0][0]) return points[0][1];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (p <= x1) return y0 + (y1 - y0) * gentle((p - x0) / (x1 - x0));
  }
  return points[points.length - 1][1];
};
```

### 3. Type placed in the film's coordinates
```css
--sh-w: max(100vw, 177.78svh);   /* the film's box when it covers the frame */
--sh-h: max(100svh, 56.25vw);
.sh-left  { left:  clamp(var(--sh-edge), calc((100vw - var(--sh-w)) / 2 + var(--x) * var(--sh-w)), 70vw); }
.sh-top   { top:   max(28px, calc((100svh - var(--sh-h)) / 2 + var(--y) * var(--sh-h))); }
.sh-bottom{ bottom:max(32px, calc((100svh - var(--sh-h)) / 2 + var(--yb) * var(--sh-h))); }
```
Set `--x/--y` as fractions of the image (e.g. the sky above the gates ≈ x 0.30, y 0.08). Ink-coloured text over light areas (sky, stone), ivory over dark areas (hedge, ceiling).

### 4. Exposure, not boxes
A full-frame dark layer (`#0c0b09`) whose opacity follows long ramps (0 → 0.10–0.22) only where a line must hold. Phones get stronger values (0.22–0.34) because everything is set low over the picture.

### 5. Hold + handover
Stop a few frames before the end and hold. From there, scale ≤ 1.025 and fade the bottom 42% to the next section's colour with an S-curve gradient (no visible line). Cover the join with a 4 px strip of the page colour (fixes a 1 px bright line from sub-pixel rounding).

### 6. Grain drawn once
```ts
const grainTile = () => {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const side = Math.round(96 * dpr);
  const c = document.createElement("canvas");
  c.width = side;
  c.height = side;
  const g = c.getContext("2d");
  if (!g) return null;
  const image = g.createImageData(side, side);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const bright = Math.random() < 0.5;
    const v = bright ? 255 : 0;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = Math.round(Math.random() * (bright ? 16 : 22));
  }
  g.putImageData(image, 0, 0);
  return { url: c.toDataURL("image/png"), size: side / dpr };
};
```
Used as a repeating background at opacity 0.55 on a layer **outside** the film (so the push-in doesn't enlarge it) and carried on into the next section.

### 7. The "Residence" stage → our "Inside" section
Section height `100svh + 3 × 85svh`; a sticky stage with the picture frame (7fr) and an index (4fr). Each still rises from below with its picture held back inside it (inner y −68% → 0), the one before steps up 14% and darkens to 0.55. Scroll is followed on a spring (`stiffness 170, damping 32, mass 0.4`).
```ts
const risen = (s: number, i: number) => (i <= 0 ? 1 : gentle(clamp((s - (i - 1) - 0.22) / 0.6)));
// y      = (1 - risen(s,i))*100 - (last ? 0 : risen(s,i+1)*14)  [%]
// inner  = -(1 - risen(s,i))*68  [%]
// scale  = 1.1 - 0.1*risen(s,i)
// shadow = last ? 0 : risen(s,i+1)*0.55
// active index = floor(s + 0.48)
```
Index list: names at 22% opacity, the active one full ivory; one description cell that swaps without changing height; one CTA whose words roll up on hover.

### 8. Small UI details worth copying
- CTA ring: a thin circle whose text turns once a minute (`animation: 60s linear infinite`).
- Hover: underline grows from 18% to 100% + small weight increase (variable font).
- Wake the decoder at once on phones (not needed for images, but for us: start loading pass 1 on first paint).
- Reduced motion: hero becomes the held last frame with the opening line; the stage becomes a 2-column list of stills.

### Not ported in v1
Ambient sound engine (Web Audio, 5 loops + door sound). Possible later bonus for the YouTube demo.
