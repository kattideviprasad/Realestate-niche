// Hero image sequence from the two Flow clips.
//  1. ffmpeg: crop the top-left 1216×684 of every frame (removes the "Veo" mark, keeps 16:9),
//     join A + B (B's first 2 frames dropped: they repeat A's end) → raw-frames/all/r_###.png (382 frames)
//  2. sharp (median 3 strips the Veo grain first: -27% bytes, we add our own grain tile): sample evenly → 144 desktop frames 1280×720 WebP q72 → public/seq/d/f_###.webp
//            sample evenly →  72 phone frames 405×720 (centre 9:16 crop 385×684) WebP q70 → public/seq/m/
//  3. posters: frame 0 at q80 → public/seq/poster-d.webp, poster-m.webp
// Usage: node scripts/make-frames.mjs [--skip-extract]
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

sharp.cache(false);
sharp.concurrency(1);

const here = path.dirname(fileURLToPath(import.meta.url));
const NICHE = path.resolve(here, "../..");
const RAW = path.join(NICHE, "raw-frames/all");
const OUT = path.resolve(here, "../public/seq");
const CLIP_A = path.join(NICHE, "flow-inputs/Clip A gate to door.mp4");
const CLIP_B = path.join(NICHE, "flow-inputs/Clip B door to living room.mp4");

const SRC_W = 1216, SRC_H = 684; // cleaned source size
const D_COUNT = 144, M_COUNT = 72;
const M_CROP_W = 385;
// Phone crop x per clip (left edge in the 1216-wide source). Centre for both:
// clip A keeps the path + door centred; clip B keeps the door, table and glass wall
// (the two sofas sit near both edges, no 9:16 crop can hold both).
const CLIP_A_FRAMES = 192;
const M_CROP_X = { a: Math.round((SRC_W - M_CROP_W) / 2), b: Math.round((SRC_W - M_CROP_W) / 2) };

if (!process.argv.includes("--skip-extract") || !existsSync(RAW)) {
  mkdirSync(RAW, { recursive: true });
  execFileSync("ffmpeg", [
    "-v", "error", "-y", "-i", CLIP_A, "-i", CLIP_B,
    "-filter_complex",
    `[0:v]crop=${SRC_W}:${SRC_H}:0:0,setpts=PTS-STARTPTS[a];[1:v]trim=start_frame=2,setpts=PTS-STARTPTS,crop=${SRC_W}:${SRC_H}:0:0[b];[a][b]concat=n=2:v=1:a=0[v]`,
    "-map", "[v]", "-fps_mode", "passthrough", path.join(RAW, "r_%03d.png"),
  ], { stdio: "inherit" });
}

const raw = readdirSync(RAW).filter((f) => f.endsWith(".png")).sort();
const N = raw.length;
console.log("source frames:", N);
const pick = (count) => Array.from({ length: count }, (_, i) => Math.round((i * (N - 1)) / (count - 1)));

mkdirSync(path.join(OUT, "d"), { recursive: true });
mkdirSync(path.join(OUT, "m"), { recursive: true });
const pad = (n) => String(n).padStart(3, "0");

let dBytes = 0;
for (const [i, src] of pick(D_COUNT).entries()) {
  const file = path.join(OUT, "d", `f_${pad(i)}.webp`);
  await sharp(path.join(RAW, raw[src])).median(3).resize(1280, 720, { kernel: "lanczos3" }).webp({ quality: 72, effort: 6 }).toFile(file);
  dBytes += statSync(file).size;
}
let mBytes = 0;
for (const [i, src] of pick(M_COUNT).entries()) {
  const file = path.join(OUT, "m", `f_${pad(i)}.webp`);
  const left = src < CLIP_A_FRAMES ? M_CROP_X.a : M_CROP_X.b;
  await sharp(path.join(RAW, raw[src]))
    .extract({ left, top: 0, width: M_CROP_W, height: SRC_H }).median(3)
    .resize(405, 720, { kernel: "lanczos3" })
    .webp({ quality: 70, effort: 6 })
    .toFile(file);
  mBytes += statSync(file).size;
}
await sharp(path.join(RAW, raw[0])).resize(1280, 720).webp({ quality: 80 }).toFile(path.join(OUT, "poster-d.webp"));
await sharp(path.join(RAW, raw[0]))
  .extract({ left: M_CROP_X.a, top: 0, width: M_CROP_W, height: SRC_H })
  .resize(405, 720).webp({ quality: 80 }).toFile(path.join(OUT, "poster-m.webp"));

console.log(`desktop: ${D_COUNT} frames, ${(dBytes / 1048576).toFixed(2)} MB`);
console.log(`phone:   ${M_COUNT} frames, ${(mBytes / 1048576).toFixed(2)} MB`);
