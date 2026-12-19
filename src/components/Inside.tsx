// Inside — the Stone House "Residence" stage (Systra Tools, MIT) ported: four interiors rise one over
// another in a sticky frame beside a lit index. Scroll is followed on a spring; transforms + opacity only.
import { useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform, useMotionValueEvent, useReducedMotion, type MotionValue } from "motion/react";
import type { Img } from "../data/images";

let IMGS: Record<string, Img> = {};
const img = (k: string) => IMGS[k];

const ROOMS = [
  { k: "interior-kitchen", name: "The kitchen", text: "Honed Kadappa stone and teak, with a long island that faces the garden, not the wall." },
  { k: "interior-bedroom", name: "The main bedroom", text: "Linen, lime plaster and one wide window that frames the oldest tree on the plot." },
  { k: "interior-courtyard", name: "The courtyard", text: "Open to the sky, a frangipani at its centre and rain chains at the four corners." },
  { k: "interior-bath", name: "The bath", text: "Sandstone walls, a deep soaking tub and daylight that falls from a slot in the roof." },
];
const N = ROOMS.length;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const gentle = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u); };
const risen = (s: number, i: number) => (i <= 0 ? 1 : i >= N ? 0 : gentle((s - (i - 1) - 0.22) / 0.6));

function Still({ s, i }: { s: MotionValue<number>; i: number }) {
  const last = i === N - 1;
  const y = useTransform(s, (v) => `${(1 - risen(v, i)) * 100 - (last ? 0 : risen(v, i + 1) * 14)}%`);
  const innerY = useTransform(s, (v) => `${-(1 - risen(v, i)) * 68}%`);
  const scale = useTransform(s, (v) => 1.1 - 0.1 * risen(v, i));
  const shade = useTransform(s, (v) => (last ? 0 : risen(v, i + 1) * 0.55));
  const im = img(ROOMS[i].k);
  return (
    <motion.div className="in-still" style={{ y, zIndex: i }}>
      <motion.div className="in-still-inner" style={{ y: innerY, scale }}>
        <img src={im.d.src} srcSet={`${im.m.src} ${im.m.w}w, ${im.d.src} ${im.d.w}w`} sizes="(max-width: 767px) 92vw, 58vw"
          width={im.d.w} height={im.d.h} alt={im.alt} loading="lazy" decoding="async"
          style={{ backgroundImage: `url(${im.blur})`, backgroundSize: "cover" }} />
      </motion.div>
      {!last && <motion.div className="in-shade" style={{ opacity: shade }} />}
    </motion.div>
  );
}

function Roll({ text }: { text: string }) {
  return (
    <span className="roll" aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="roll-w" aria-hidden="true" style={{ transitionDelay: `${i * 0.05}s` }}>
          <span>{w}</span><span>{w}</span>
        </span>
      ))}
    </span>
  );
}

export default function Inside({ images }: { images: Record<string, Img> }) {
  IMGS = images;
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const raw = useTransform(scrollYProgress, (p) => p * (N - 1));
  const s = useSpring(raw, { stiffness: 170, damping: 32, mass: 0.4 });
  const [active, setActive] = useState(0);
  useMotionValueEvent(s, "change", (v) => {
    const a = Math.min(N - 1, Math.max(0, Math.floor(v + 0.48)));
    if (a !== active) setActive(a);
  });

  if (reduced) {
    return (
      <div className="in-reduced wrap">
        {ROOMS.map((r) => {
          const im = img(r.k);
          return (
            <figure key={r.k}>
              <img src={im.m.src} width={im.m.w} height={im.m.h} alt={im.alt} loading="lazy" />
              <figcaption><strong>{r.name}</strong> {r.text}</figcaption>
            </figure>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={ref} className="in-track" style={{ height: `calc(100svh + ${N - 1} * 85svh)` }}>
      <div className="in-stage wrap">
        <div className="in-frame">
          {ROOMS.map((_, i) => <Still key={i} s={s} i={i} />)}
          <p className="in-count" aria-hidden="true"><span>{String(active + 1).padStart(2, "0")}</span> / {String(N).padStart(2, "0")}</p>
        </div>
        <div className="in-index">
          <h2 id="inside-h" className="hl in-h"><i>Rooms that</i><span className="cap">hold the light</span></h2>
          <ol className="in-list">
            {ROOMS.map((r, i) => (
              <li key={r.k} className={i === active ? "is-on" : ""} aria-current={i === active ? "true" : undefined}>{r.name}</li>
            ))}
          </ol>
          <div className="in-desc" aria-live="polite">
            {ROOMS.map((r, i) => (
              <p key={r.k} className={i === active ? "is-on" : ""}>{r.text}</p>
            ))}
          </div>
          <a className="in-cta" href="#villas"><Roll text="See the floor plans" /></a>
        </div>
      </div>
    </div>
  );
}
