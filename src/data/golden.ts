// Golden Hour plates.
// NIGHT_PLATE is a STAND-IN made by scripts/night-standin.mjs from 12-aerial-community.
// To use a real Nano Banana night image (prompt in ../04-image-map.md), save it as
// ../17-aerial-community-night.png and run:  node scripts/night-standin.mjs --from ../17-aerial-community-night.png
// That rewrites the same file — no code change. (Or point this constant at another file.)
export const NIGHT_PLATE = "/img/aerial-night-standin.webp";
// Where the sun sets, as a fraction of the plate width: behind the dark middle hill (clear of the title,
// and inside the phone crop).
export const SUN_X = 0.45;
