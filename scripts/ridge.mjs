// Measures the sky / hill boundary of 12-aerial-community (after the 7% sparkle crop),
// column by column, in a 1920×1080 frame → src/data/ridge.json ({ w, h, points: [[x,y],...] }).
// Used by the night stand-in (sky gradient above the line) and the Golden Hour ridge clip path.
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, "../../12-aerial-community.png");
const W = 1920, H = 1080, STEP = 8;

const m = await sharp(SRC).metadata();
const { data } = await sharp(SRC)
  .extract({ left: 0, top: 0, width: Math.round(m.width * 0.93), height: Math.round(m.height * 0.93) })
  .resize(W, H)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const px = (x, y) => { const i = (y * W + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const raw = [];
for (let x = 0; x < W; x += STEP) {
  // sky reference = mean of the top 12 rows in this column band
  let ref = 0;
  for (let y = 0; y < 12; y++) ref += lum(px(Math.min(W - 1, x), y));
  ref /= 12;
  let hit = H * 0.3;
  for (let y = 14; y < H * 0.3; y++) {
    // sky darkens slowly toward the horizon; hills drop well below the running sky value
    let below = 0;
    for (let k = 0; k < 4; k++) {
      let s = 0;
      for (let dx = 0; dx < STEP; dx += 2) s += lum(px(Math.min(W - 1, x + dx), y + k));
      if (s / (STEP / 2) < ref * 0.86) below++;
    }
    if (below === 4) { hit = y; break; }
  }
  raw.push([x, hit]);
}
raw.push([W, raw[raw.length - 1][1]]);
// median-of-5 smoothing to kill single-column noise (trees poking up stay, specks go)
const pts = raw.map(([x], i) => {
  const win = raw.slice(Math.max(0, i - 2), i + 3).map((p) => p[1]).sort((a, b) => a - b);
  return [x, win[Math.floor(win.length / 2)]];
});
writeFileSync(path.resolve(here, "../src/data/ridge.json"), JSON.stringify({ w: W, h: H, points: pts }));
const ys = pts.map((p) => p[1]);
console.log("ridge points", pts.length, "y min/max", Math.min(...ys), Math.max(...ys));
