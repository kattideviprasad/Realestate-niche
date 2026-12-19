// The Arrival — scroll-scrubbed image sequence on a canvas.
// <img> frames (never ImageBitmap), 2-pass loader, nearest-loaded frame, redraw only on index change,
// DPR cap 1.5, all work on gsap.ticker. Ideas ported from Stone House (MIT): non-linear curve,
// film-coordinate type, exposure ramps, lines rising out of masks, hold + handover, grain tile.
import { gsap, ScrollTrigger, getLenis } from "./smooth";
import { monotone, curve, ramp, gentle, clamp01 } from "./curve";
import { FRAME_COUNT, TRAVEL, BEATS, LINE_STAGGER, EXPOSURE_D, EXPOSURE_M, CHAPTERS, STILLS } from "../data/hero";

const hero = document.querySelector<HTMLElement>("#hero")!;
const stage = hero.querySelector<HTMLElement>(".hero-stage")!;
const film = hero.querySelector<HTMLElement>(".hero-film")!;
const canvas = hero.querySelector<HTMLCanvasElement>("canvas")!;
const poster = hero.querySelector<HTMLImageElement>(".hero-poster")!;
const exposure = hero.querySelector<HTMLElement>(".hero-exposure")!;
const topScrim = hero.querySelector<HTMLElement>(".hero-topscrim")!;
const handover = hero.querySelector<HTMLElement>(".hero-handover")!;
const arch = hero.querySelector<SVGSVGElement>(".hero-arch")!;
const archHole = arch.querySelector<SVGPathElement>(".arch-fill")!;
const archLine = arch.querySelector<SVGPathElement>(".arch-line")!;
const chrome = hero.querySelectorAll<HTMLElement>("[data-chrome]");
const duoInk = hero.querySelectorAll<HTMLElement>(".duo-ink");
const duoLight = hero.querySelectorAll<HTMLElement>(".duo-light");
const beats = [...hero.querySelectorAll<HTMLElement>("[data-beat]")];
const rail = hero.querySelector<HTMLElement>(".hero-rail")!;
const railFill = rail.querySelector<HTMLElement>(".rail-fill")!;
const railItems = [...rail.querySelectorAll<HTMLElement>("li")];
const cue = hero.querySelector<HTMLElement>(".hero-cue")!;
const ctx = canvas.getContext("2d", { alpha: false })!;

const PHONE_MQ = "(max-width: 767px), (max-aspect-ratio: 4/5)";
const phone = matchMedia(PHONE_MQ).matches;
const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const set: "d" | "m" = phone || saveData ? "m" : "d";
const COUNT = FRAME_COUNT[set];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const toFrame = monotone(TRAVEL);
const scaleIdx = (f: number) => (f * (COUNT - 1)) / (FRAME_COUNT.d - 1);
const src = (i: number) => `/seq/${set}/f_${String(i).padStart(3, "0")}.webp`;

hero.dataset.set = set;
document.documentElement.classList.toggle("is-phone", phone);

/* ---------- frames ---------- */
const frames: (HTMLImageElement | null)[] = new Array(COUNT).fill(null);
const loaded = new Uint8Array(COUNT);

function load(i: number) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.src = src(i);
    const done = () => { frames[i] = img; loaded[i] = 1; dirty = true; resolve(); };
    img.decode().then(done, () => (img.complete && img.naturalWidth ? done() : resolve()));
  });
}
async function pool(list: number[], max = 6) {
  let k = 0;
  const worker = async () => { while (k < list.length) await load(list[k++]); };
  await Promise.all(Array.from({ length: Math.min(max, list.length) }, worker));
}
function nearestLoaded(i: number) {
  if (loaded[i]) return i;
  for (let d = 1; d < COUNT; d++) {
    if (i - d >= 0 && loaded[i - d]) return i - d;
    if (i + d < COUNT && loaded[i + d]) return i + d;
  }
  return -1;
}

/* ---------- canvas ---------- */
let cw = 0, ch = 0, drawn = -1, want = 0;
let fit = { x: 0, y: 0, w: 0, h: 0 };
function sizeCanvas() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const w = stage.clientWidth, h = stage.clientHeight;
  cw = Math.round(w * dpr);
  ch = Math.round(h * dpr);
  canvas.width = cw;
  canvas.height = ch;
  const iw = set === "d" ? 1280 : 405, ih = 720;
  const s = Math.max(cw / iw, ch / ih);
  fit = { w: iw * s, h: ih * s, x: (cw - iw * s) / 2, y: (ch - ih * s) / 2 };
  ctx.imageSmoothingQuality = "high";
  drawn = -1;
}
// Warm-up: the first draw of each frame pays its decode + GPU upload (~17 ms p95 on the HD 530,
// 8 ms on a second pass). While the page is idle, draw one not-yet-warm frame per tick at the real
// size onto an offscreen canvas so the cache already holds it when the scrub arrives.
const warmCanvas = document.createElement("canvas");
const warmCtx = warmCanvas.getContext("2d", { alpha: false })!;
const warm = new Uint8Array(1000);
let lastMove = 0, warmCursor = 0, warmTick = 0;
function warmOne(now: number) {
  if (now - lastMove < 220 || ++warmTick % 2) return;
  if (warmCanvas.width !== cw) { warmCanvas.width = cw; warmCanvas.height = ch; }
  // nearest frames ahead of the playhead first
  for (let k = 0; k < COUNT; k++) {
    const i = (warmCursor + k) % COUNT;
    if (loaded[i] && !warm[i] && i !== drawn) {
      warmCtx.drawImage(frames[i]!, fit.x, fit.y, fit.w, fit.h);
      warm[i] = 1;
      warmCursor = i + 1;
      return;
    }
  }
}
function draw(i: number) {
  const n = nearestLoaded(i);
  if (n < 0 || n === drawn) return;
  ctx.drawImage(frames[n]!, fit.x, fit.y, fit.w, fit.h);
  warm[n] = 1;
  if (drawn === -1) canvas.style.opacity = "1";
  drawn = n;
}

/* ---------- arch mask (scaled SVG layer, never an animated clip-path) ---------- */
let archMax = 4;
function sizeArch() {
  const W = stage.clientWidth, H = stage.clientHeight;
  const w = phone ? W * 0.78 : Math.min(W * 0.34, H * 0.62);
  const x0 = (W - w) / 2;
  const y0 = H * (phone ? 0.24 : 0.15);
  const r = w / 2, b = H + 4;
  arch.setAttribute("viewBox", `0 0 ${W} ${H}`);
  archHole.setAttribute("d", `M0 0H${W}V${H}H0Z M${x0} ${b}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + w} ${y0 + r}V${b}Z`);
  const g = 13, ri = r - g;
  archLine.setAttribute("d", `M${x0 + g} ${b}V${y0 + r}A${ri} ${ri} 0 0 1 ${x0 + w - g} ${y0 + r}V${b}`);
  const ox = W / 2, oy = y0 + (H - y0) * 0.55;
  arch.style.transformOrigin = `${ox}px ${oy}px`;
  archMax = Math.max(W / w, oy / Math.max(1, oy - (y0 + r))) * 1.12;
}

/* ---------- grain tile (drawn once) ---------- */
function grain() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const side = Math.round(96 * dpr);
  const c = document.createElement("canvas");
  c.width = c.height = side;
  const g = c.getContext("2d");
  if (!g) return;
  const image = g.createImageData(side, side);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const bright = Math.random() < 0.5;
    d[i] = d[i + 1] = d[i + 2] = bright ? 255 : 0;
    d[i + 3] = Math.round(Math.random() * (bright ? 16 : 22));
  }
  g.putImageData(image, 0, 0);
  const el = hero.querySelector<HTMLElement>(".hero-grain")!;
  el.style.backgroundImage = `url(${c.toDataURL("image/png")})`;
  el.style.backgroundSize = `${side / dpr}px`;
}

/* ---------- state ---------- */
const intro = { arch: 0, archScale: 1.22, chrome: 0, b1: 0, frame: 0, cue: 0 };
let progress = 0;
let dirty = true;
// write a style only when its value changed (no redundant style recalcs)
const cache = new WeakMap<Element, Record<string, string>>();
const put = (el: HTMLElement | SVGElement, prop: "opacity" | "transform" | "visibility", v: string) => {
  let c = cache.get(el);
  if (!c) cache.set(el, (c = {}));
  if (c[prop] === v) return;
  c[prop] = v;
  el.style[prop] = v;
};

const lineEls = beats.map((b) => [...b.querySelectorAll<HTMLElement>(".ln > span")]);

function tick(_t: number) {
  const now = performance.now();
  if (dirty) { lastMove = now; render(); }
  else if (progress < 1) warmOne(now);
}
function render() {
  dirty = false;
  const p = progress;

  // frame
  const f = Math.max(toFrame(p), intro.frame);
  want = Math.round(scaleIdx(Math.min(143, f)));
  draw(want);

  // arch: intro settles it, the first scroll opens it to full-bleed
  const open = gentle(p / 0.05);
  const s = intro.archScale * (1 + (archMax - 1) * Math.pow(open, 1.7));
  put(arch, "transform", `scale(${s.toFixed(4)})`);
  put(arch, "opacity", (intro.arch * (1 - ramp(open, 0.7, 1))).toFixed(3));
  put(arch, "visibility", open >= 1 ? "hidden" : "visible");

  // ink ↔ ivory copies (desktop: the type sits on the ivory panel, then on the film)
  const lit = phone ? ramp(p, 0.17, 0.23) : open;
  duoInk.forEach((e) => put(e, "opacity", (1 - lit).toFixed(3)));
  duoLight.forEach((e) => put(e, "opacity", lit.toFixed(3)));
  chrome.forEach((e) => put(e, "opacity", intro.chrome.toFixed(3)));
  put(topScrim, "opacity", (0.02 + 0.98 * lit).toFixed(3));

  // beats
  BEATS.forEach((beat, bi) => {
    const lines = lineEls[bi];
    const out = beat.exit ? ramp(p, beat.exit[0], beat.exit[1]) : 0;
    put(beats[bi], "opacity", (1 - out).toFixed(3));
    put(beats[bi], "visibility", out >= 1 ? "hidden" : "visible");
    lines.forEach((ln, li) => {
      const inn = beat.enter
        ? ramp(p, beat.enter[0] + li * LINE_STAGGER, beat.enter[1] + li * LINE_STAGGER)
        : gentle(intro.b1 * 1.25 - li * 0.25);
      put(ln, "transform", `translate3d(0,${((1 - inn) * 108).toFixed(2)}%,0)`);
    });
    beats[bi].classList.toggle("is-live", out < 0.5 && (beat.enter ? p > beat.enter[0] + 0.02 : intro.b1 > 0.5));
  });

  // exposure, push-in, handover
  put(exposure, "opacity", curve(phone ? EXPOSURE_M : EXPOSURE_D, p).toFixed(3));
  const hold = ramp(p, 0.93, 1);
  put(film, "transform", `scale(${(1 + 0.025 * hold).toFixed(4)})`);
  put(handover, "opacity", (0.01 + 0.99 * (0.45 * ramp(p, 0.77, 0.83) + 0.55 * hold)).toFixed(3));

  // rail
  put(rail, "opacity", (intro.chrome * (phone ? 1 : open)).toFixed(3));
  put(railFill, "transform", `scaleY(${p.toFixed(4)})`);
  let active = 0;
  CHAPTERS.forEach((c, i) => { if (p >= c.at) active = i; });
  railItems.forEach((li, i) => li.classList.toggle("is-on", i === active));

  // cue
  put(cue, "opacity", (intro.cue * (1 - clamp01(p / 0.02))).toFixed(3));
}

/* ---------- reduced motion: 4 stills, crossfades, no scrubbing ---------- */
async function initReduced() {
  hero.classList.add("is-reduced");
  const holder = hero.querySelector<HTMLElement>(".hero-stills")!;
  const imgs = STILLS.map((f, i) => {
    const im = new Image();
    im.src = src(Math.round(scaleIdx(f)));
    im.alt = "";
    im.className = "hero-still" + (i === 0 ? " is-on" : "");
    holder.appendChild(im);
    return im;
  });
  arch.style.display = "none";
  chrome.forEach((e) => (e.style.opacity = "1"));
  duoInk.forEach((e) => (e.style.opacity = "0"));
  duoLight.forEach((e) => (e.style.opacity = "1"));
  rail.style.opacity = "1";
  canvas.style.display = "none";
  ScrollTrigger.create({
    trigger: hero,
    start: "top top",
    end: "bottom bottom",
    onUpdate(self) {
      const p = self.progress;
      const zone = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.72 ? 2 : 3;
      imgs.forEach((im, i) => im.classList.toggle("is-on", i === zone));
      beats.forEach((b, i) => b.classList.toggle("is-shown", i === zone));
      let active = 0;
      CHAPTERS.forEach((c, i) => { if (p >= c.at) active = i; });
      railItems.forEach((li, i) => li.classList.toggle("is-on", i === active));
      railFill.style.transform = `scaleY(${p})`;
    },
  });
  beats[0].classList.add("is-shown");
}

/* ---------- boot ---------- */
async function init() {
  grain();
  if (reduced) return initReduced();
  getLenis();
  sizeCanvas();
  sizeArch();

  ScrollTrigger.create({
    trigger: hero,
    start: "top top",
    end: "bottom bottom",
    onUpdate(self) { progress = self.progress; dirty = true; },
    onRefresh(self) { progress = self.progress; sizeCanvas(); sizeArch(); warm.fill(0); dirty = true; },
  });
  gsap.ticker.add(tick);

  // pass 1: the intro push-in frames + every 8th frame; pass 2: everything else, 6 at a time
  const introLast = Math.round(scaleIdx(10));
  const pass1 = new Set<number>();
  for (let i = 0; i <= introLast; i++) pass1.add(i);
  for (let i = 0; i < COUNT; i += set === "d" ? 8 : 4) pass1.add(i);
  pass1.add(COUNT - 1);
  const t0 = performance.now();
  await load(0);
  dirty = true;
  render();
  const pass1Done = pool([...pass1].filter((i) => i !== 0), 6).then(() => {
    (window as unknown as { __pass1?: number }).__pass1 = performance.now() - t0;
    dirty = true;
    return pool([...Array(COUNT).keys()].filter((i) => !loaded[i]), 6);
  });
  pass1Done.then(() => { (window as unknown as { __allFrames?: number }).__allFrames = performance.now() - t0; });

  // the first 5 seconds
  const mark = () => (dirty = true);
  const tl = gsap.timeline({ defaults: { ease: "power3.out" }, onUpdate: mark });
  tl.to(intro, { arch: 1, archScale: 1, duration: 1.5 }, 0.3)
    .to(intro, { chrome: 1, duration: 1.1 }, 0.3)
    .to(intro, { b1: 1, duration: 1.4, ease: "power2.out" }, 0.8)
    .add(() => {
      // auto push-in 0→10 once pass 1 is in (no waiting beyond that)
      const push = () => gsap.to(intro, { frame: 10, duration: 1.4, ease: "power2.inOut", onUpdate: mark,
        onComplete: () => { gsap.to(intro, { cue: 1, duration: 1, onUpdate: mark }); } });
      const ready = Array.from({ length: introLast + 1 }, (_, i) => loaded[i]).every(Boolean);
      if (ready) push(); else pass1Done.then(push);
    }, 1.2);

  window.addEventListener("resize", () => { dirty = true; });
  poster.addEventListener("load", () => {}, { once: true });
}

init();

// magnetic CTA (max 6 px drift)
hero.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
  if (reduced || matchMedia("(hover: none)").matches) return;
  const x = gsap.quickTo(el, "x", { duration: 0.8, ease: "power3.out" });
  const y = gsap.quickTo(el, "y", { duration: 0.8, ease: "power3.out" });
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    x(((e.clientX - r.left) / r.width - 0.5) * 12);
    y(((e.clientY - r.top) / r.height - 0.5) * 12);
  });
  el.addEventListener("pointerleave", () => { x(0); y(0); });
});
