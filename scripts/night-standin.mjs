// Night plate for Golden Hour → public/img/aerial-night-standin.webp (1920×1080, same pixels as the day copy).
//
// STAND-IN: built from 12-aerial-community with sharp (blue-hour grade + gradient sky above the measured
// ridge + soft 2700K glows on the brightest roofs and the pools). Replace with a real Nano Banana edit:
//   node scripts/night-standin.mjs --from ../17-aerial-community-night.png
// which only crops the Gemini sparkle and writes the SAME file name (no code change needed).
import sharp from "sharp";
import { readFileSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

sharp.cache(false);
const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../public/img/aerial-night-standin.webp");
const W = 1920, H = 1080;
const crop = async (file) => {
  const m = await sharp(file).metadata();
  return sharp(file).extract({ left: 0, top: 0, width: Math.round(m.width * 0.93), height: Math.round(m.height * 0.93) }).resize(W, H);
};
const encode = async (pipeline) => {
  let q = 74, buf;
  do { buf = await pipeline.clone().webp({ quality: q, effort: 6 }).toBuffer(); q -= 4; } while (buf.length > 300 * 1024 && q >= 58);
  await sharp(buf).toFile(OUT);
  console.log("wrote", OUT, (statSync(OUT).size / 1024).toFixed(0) + " KB");
};

const fromIdx = process.argv.indexOf("--from");
if (fromIdx > 0) {
  const real = path.resolve(process.cwd(), process.argv[fromIdx + 1]);
  if (!existsSync(real)) throw new Error("not found: " + real);
  await encode(sharp(await (await crop(real)).toBuffer()));
  process.exit(0);
}

const SRC = path.resolve(here, "../../12-aerial-community.png");
const ridge = JSON.parse(readFileSync(path.resolve(here, "../src/data/ridge.json"), "utf8")).points;
const day = await (await crop(SRC)).removeAlpha().raw().toBuffer();

// 1. blue-hour grade: exposure down, cooler, a touch less saturated
const graded = await sharp(day, { raw: { width: W, height: H, channels: 3 } })
  .recomb([[0.62, 0.06, 0.0], [0.02, 0.66, 0.06], [0.0, 0.1, 0.9]])
  .linear([0.6, 0.62, 0.74], [4, 6, 16])
  .gamma(1.12)
  .toBuffer({ resolveWithObject: false });
const gradedImg = await sharp(graded, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();

// 2. sky above the ridge: deep blue → dusk blue → a thin amber band just over the hills
const ridgePath = "M0 0 L" + W + " 0 L" + ridge.map((p) => `${p[0]} ${p[1] + 1}`).reverse().join(" L") + " Z";
const minY = Math.min(...ridge.map((p) => p[1])), maxY = Math.max(...ridge.map((p) => p[1]));
const sky = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="${maxY + 4}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#0f1a30"/><stop offset=".45" stop-color="#1d2d4d"/><stop offset=".78" stop-color="#3b4763"/>
    <stop offset=".93" stop-color="#8a6b5c"/><stop offset="1" stop-color="#c28a5a"/></linearGradient>
  <filter id="b"><feGaussianBlur stdDeviation="1.2"/></filter>
  <filter id="g"><feGaussianBlur stdDeviation="16"/></filter><clipPath id="c"><path d="${ridgePath}"/></clipPath></defs>
  <path d="${ridgePath}" fill="url(#s)" filter="url(#b)"/>
  <path d="M${ridge.map((p) => `${p[0]} ${p[1] + 8}`).join(" L")}" fill="none" stroke="#d1915c" stroke-width="46" opacity=".75" filter="url(#g)" clip-path="url(#c)"/></svg>`);

// 3. lights: sample the day plate on a grid below the lake line; brightest cream cells = roofs/terraces,
//    turquoise cells = pools. Space them out, then draw soft warm glows (2700K ≈ #ffb46b).
const CELL = 16;
const cells = [];
for (let cy = Math.round(H * 0.3); cy < H - CELL; cy += CELL) {
  for (let cx = 0; cx < W - CELL; cx += CELL) {
    // skip the lake: left of centre it reaches ~0.45 H, right of centre ~0.32 H
    if (cy < H * (cx < W * 0.5 ? 0.46 : 0.33)) continue;
    let r = 0, g = 0, b = 0;
    for (let y = cy; y < cy + CELL; y += 2) for (let x = cx; x < cx + CELL; x += 2) {
      const i = (y * W + x) * 3; r += day[i]; g += day[i + 1]; b += day[i + 2];
    }
    const n = (CELL / 2) ** 2; r /= n; g /= n; b /= n;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const pool = g - r > 10 && b - r > 8 && l < 130;
    cells.push({ x: cx + CELL / 2, y: cy + CELL / 2, l, pool });
  }
}
const pick = (list, n, minD) => {
  const out = [];
  for (const c of list) {
    if (out.every((o) => (o.x - c.x) ** 2 + (o.y - c.y) ** 2 > minD * minD)) out.push(c);
    if (out.length >= n) break;
  }
  return out;
};
const roofs = pick(cells.filter((c) => !c.pool).sort((a, b) => b.l - a.l), 95, 46);
const pools = pick(cells.filter((c) => c.pool).sort((a, b) => b.l - a.l), 14, 60);
// depth: lights further up the frame (further away) are smaller
const size = (y) => 0.55 + 0.75 * ((y - H * 0.3) / (H * 0.7));
const glows = [
  ...roofs.map((c, i) => { const k = size(c.y), y = c.y + 20 * k; return `<ellipse cx="${c.x}" cy="${y}" rx="${(34 + (i % 3) * 8) * k}" ry="${22 * k}" fill="url(#w)" opacity="${(0.5 + (i % 4) * 0.1).toFixed(2)}"/>
    <rect x="${c.x - 7 * k}" y="${y - 4 * k}" width="${4.5 * k}" height="${8 * k}" fill="#ffd29a" opacity=".85"/>
    <rect x="${c.x + 2.5 * k}" y="${y - 4 * k}" width="${4.5 * k}" height="${8 * k}" fill="#ffc583" opacity="${i % 3 ? ".8" : ".35"}"/>`; }),
  ...pools.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="${34 * size(c.y)}" fill="url(#p)"/>`),
].join("");
const lights = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><radialGradient id="w"><stop offset="0" stop-color="#ffb46b" stop-opacity=".95"/><stop offset=".35" stop-color="#ff9a4a" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient>
  <radialGradient id="p"><stop offset="0" stop-color="#7fe0d6" stop-opacity=".75"/><stop offset=".5" stop-color="#3fb7b0" stop-opacity=".25"/><stop offset="1" stop-color="#2a9d9a" stop-opacity="0"/></radialGradient></defs>
  ${glows}</svg>`);

// lake picks up a faint sky tint
const lake = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="l" x1="0" y1="${H * 0.15}" x2="0" y2="${H * 0.46}" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="#4a5f8c" stop-opacity="0"/><stop offset=".22" stop-color="#4a5f8c" stop-opacity=".7"/><stop offset="1" stop-color="#1b2740" stop-opacity="0"/></linearGradient></defs>
  <rect x="0" y="${H * 0.15}" width="${W}" height="${H * 0.31}" fill="url(#l)"/></svg>`);

const out = sharp(gradedImg).composite([
  { input: lake, blend: "screen" },
  { input: sky },
  { input: lights, blend: "screen" },
]);
await encode(sharp(await out.png().toBuffer()));
console.log(`lights: ${roofs.length} roof/window glows, ${pools.length} pool glows`);
