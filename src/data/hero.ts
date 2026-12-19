// Hero timing: scroll progress → frame index (of the 144-frame desktop set).
// Flat stretches = slow zones where a headline is read; steep = the camera travels with no text.
// Table from 05-flow-and-frames.md. The phone set (72) uses the same curve scaled by 72/144.
export const FRAME_COUNT = { d: 144, m: 72 } as const;

export const TRAVEL: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.05, 6], // arch opens to full-bleed
  [0.17, 14], // slow: Arrive / AT ARANYA
  [0.3, 46], // through the gates, no text
  [0.42, 56], // slow: FORTY VILLAS. / Twelve acres of quiet.
  [0.52, 72], // approach, door swings open
  [0.62, 78], // slow: EVERY DOOR / opens to light
  [0.8, 128], // through the door into the room
  [0.93, 140], // slow: Your home / AT GANDIPET + CTA
  [0.955, 143], // hold the last frame
  [1, 143],
];

// Line beats in scroll progress. enter = rise out of the mask; exit = fade, 1.5× slower than the enter.
export type Beat = { enter: [number, number] | null; exit: [number, number] | null };
export const BEATS: Beat[] = [
  { enter: null, exit: [0.155, 0.215] }, // beat 1 enters with the intro (0.8 s after load)
  { enter: [0.29, 0.33], exit: [0.415, 0.475] },
  { enter: [0.5, 0.535], exit: [0.615, 0.67] },
  { enter: [0.78, 0.82], exit: null }, // holds into the handover
];
export const LINE_STAGGER = 0.006;

// Exposure: a full-frame dark layer, ramped only where a line must be read. Never exactly 0
// (a big layer whose opacity crosses 0 costs a 40–50 ms raster frame on the HD 530).
export const EXPOSURE_D: readonly (readonly [number, number])[] = [
  [0, 0.24], [0.17, 0.24], [0.22, 0.02], [0.28, 0.02], [0.32, 0.2], [0.43, 0.2], [0.47, 0.03],
  [0.5, 0.03], [0.54, 0.2], [0.63, 0.2], [0.67, 0.03], [0.77, 0.03], [0.82, 0.24], [1, 0.3],
];
export const EXPOSURE_M: readonly (readonly [number, number])[] = [
  [0, 0.06], [0.17, 0.06], [0.22, 0.04], [0.28, 0.04], [0.32, 0.3], [0.43, 0.3], [0.47, 0.06],
  [0.5, 0.06], [0.54, 0.3], [0.63, 0.3], [0.67, 0.06], [0.77, 0.06], [0.82, 0.34], [1, 0.36],
];

// Journey rail chapters (scroll progress where each one starts).
export const CHAPTERS = [
  { name: "Gate", at: 0 },
  { name: "Garden", at: 0.3 },
  { name: "Door", at: 0.48 },
  { name: "Home", at: 0.66 },
] as const;

// Reduced motion: 4 stills (one per beat).
export const STILLS = [10, 52, 75, 138] as const;
