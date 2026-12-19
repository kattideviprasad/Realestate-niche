// Web copies of the Nano Banana originals.
// - Crops the Gemini sparkle: 7% off the right and 7% off the bottom (aspect kept).
// - Desktop: long edge 1920, WebP q78. Phone: long edge 960, WebP q72. 32px blur placeholder.
// - The 00-seq stills come from flow-inputs/*-clean.png (already cropped, 1920×1080).
// - Writes public/img/* and src/data/images.ts. One image at a time (8 GB machine).
import sharp from "sharp";
import { writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

sharp.cache(false);
sharp.concurrency(1);

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, "../..");
const OUT = path.resolve(here, "../public/img");
const DATA = path.resolve(here, "../src/data/images.ts");
mkdirSync(OUT, { recursive: true });
mkdirSync(path.dirname(DATA), { recursive: true });

// key, source file, crop?, alt
const LIST = [
  ["seq-gate", "flow-inputs/00-seq-start-gate-clean.png", false, "Open teak-and-bronze gates on a sandstone path leading to an ivory villa at golden hour"],
  ["seq-door", "flow-inputs/00-seq-mid-door-clean.png", false, "A tall teak pivot door swinging open at the top of two stone steps"],
  ["seq-living", "flow-inputs/00-seq-end-living-clean.png", false, "A double-height living room with olive linen sofas and glass to the garden"],
  ["villa-banyan", "01-villa-banyan.png", true, "The Banyan: a two-storey villa beside a reflecting pool under a banyan tree"],
  ["villa-neem", "02-villa-neem.png", true, "The Neem: a single-storey villa around a planted central courtyard"],
  ["villa-peepal", "03-villa-peepal.png", true, "The Peepal: a three-storey villa with a rooftop terrace"],
  ["interior-kitchen", "04-interior-kitchen.png", true, "A kitchen in honed stone and teak with a long island"],
  ["interior-bedroom", "05-interior-master-bedroom.png", true, "A master bedroom with linen bedding and garden light"],
  ["interior-courtyard", "06-interior-courtyard.png", true, "An open-to-sky courtyard with a frangipani tree"],
  ["interior-bath", "07-interior-bath.png", true, "A sandstone bathroom with a deep soaking tub"],
  ["amenity-pool", "08-amenity-pool.png", true, "A long lap pool edged in sandstone"],
  ["amenity-clubhouse", "09-amenity-clubhouse.png", true, "The clubhouse lounge with tall windows"],
  ["amenity-trail", "10-amenity-trail.png", true, "A shaded walking trail through the trees"],
  ["amenity-spa", "11-amenity-spa.png", true, "A quiet spa room in warm stone"],
  ["aerial-community", "12-aerial-community.png", true, "Aerial view of the villas, the lake and the hills at golden hour"],
  ["aerial-topdown", "13-aerial-topdown.png", true, "Top-down aerial of the estate's roofs, roads and trees"],
  ["detail-brass", "14-detail-brass-handle.png", true, "A brass door handle on teak"],
  ["detail-sandstone", "15-detail-sandstone.png", true, "Close-up of honed sandstone"],
  ["enquiry-terrace", "16-enquiry-terrace.png", true, "A shaded terrace looking over the garden"],
];

const only = process.argv.slice(2);
const entries = [];
for (const [key, file, crop, alt] of LIST) {
  const src = path.join(SRC, file);
  if (!existsSync(src)) { console.warn("missing", file); continue; }
  const m = await sharp(src).metadata();
  const w = crop ? Math.round(m.width * 0.93) : m.width;
  const h = crop ? Math.round(m.height * 0.93) : m.height;
  const base = () => sharp(src).extract({ left: 0, top: 0, width: w, height: h });
  const landscape = w >= h;
  const fit = (edge) => (landscape ? { width: Math.min(edge, w) } : { height: Math.min(edge, h) });

  const dPath = path.join(OUT, `${key}-d.webp`);
  const mPath = path.join(OUT, `${key}-m.webp`);
  if (!only.length || only.includes(key)) {
    // q78 by default; step down (min q60, then 1600px) so nothing ships over the 300 KB budget.
    let q = 78, edge = 1920, buf;
    for (;;) {
      buf = await base().resize(fit(edge)).webp({ quality: q, effort: 5 }).toBuffer();
      if (buf.length <= 300 * 1024) break;
      if (q > 60) q -= 6; else if (edge > 1440) { edge -= 160; q = 72; } else break;
    }
    writeFileSync(dPath, buf);
    if (q !== 78 || edge !== 1920) console.log(`  ${key}: budget → q${q} @${edge}`);
    await base().resize(fit(960)).webp({ quality: 72, effort: 5 }).toFile(mPath);
  }
  const dMeta = await sharp(dPath).metadata();
  const mMeta = await sharp(mPath).metadata();
  const blur = await base().resize(landscape ? { width: 32 } : { height: 32 }).webp({ quality: 40 }).toBuffer();
  entries.push({
    key,
    alt,
    d: { src: `/img/${key}-d.webp`, w: dMeta.width, h: dMeta.height },
    m: { src: `/img/${key}-m.webp`, w: mMeta.width, h: mMeta.height },
    blur: `data:image/webp;base64,${blur.toString("base64")}`,
  });
  console.log(key.padEnd(20), `${dMeta.width}×${dMeta.height}`, (statSync(dPath).size / 1024).toFixed(0) + "KB", "|", `${mMeta.width}×${mMeta.height}`, (statSync(mPath).size / 1024).toFixed(0) + "KB");
}

// a small tile of the sandstone for the ≤ 6 % panel texture (the full copy is 246 KB)
const sand = path.join(SRC, "15-detail-sandstone.png");
if (existsSync(sand)) {
  const m = await sharp(sand).metadata();
  await sharp(sand).extract({ left: Math.round(m.width * 0.2), top: Math.round(m.height * 0.2), width: Math.round(m.width * 0.5), height: Math.round(m.height * 0.5) })
    .resize(520).greyscale().webp({ quality: 50 }).toFile(path.join(OUT, "sandstone-tile.webp"));
}

const ts = `// Generated by scripts/prep-images.mjs — do not edit by hand.
export type Img = { key: string; alt: string; d: { src: string; w: number; h: number }; m: { src: string; w: number; h: number }; blur: string };
const list: Img[] = ${JSON.stringify(entries, null, 2)};
export const images: Record<string, Img> = Object.fromEntries(list.map((i) => [i.key, i]));
export const img = (key: string): Img => {
  const i = images[key];
  if (!i) throw new Error("unknown image " + key);
  return i;
};
`;
writeFileSync(DATA, ts);
console.log("wrote", DATA);
