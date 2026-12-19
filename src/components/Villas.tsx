// Villas — Apple Cards Carousel (Aceternity, MIT) restyled: three collection cards, each opens a modal
// with an SVG floor plan drawn in code, a Lens (hover zoom) and a spec list. Motion only on what the
// visitor opens; transforms + opacity only.
import { useEffect, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion } from "motion/react";
import { VILLAS, type Villa } from "../data/villas";
import type { Img } from "../data/images";

// Only the images this island needs come in as props (keeps the other blur placeholders out of the JS).
let IMGS: Record<string, Img> = {};
const img = (k: string) => IMGS[k];

const EASE = [0.22, 1, 0.36, 1] as const;

function Picture({ k, sizes, className, eager }: { k: string; sizes: string; className?: string; eager?: boolean }) {
  const i = img(k);
  return (
    <img
      className={className}
      src={i.d.src}
      srcSet={`${i.m.src} ${i.m.w}w, ${i.d.src} ${i.d.w}w`}
      sizes={sizes}
      width={i.d.w}
      height={i.d.h}
      alt={i.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      style={{ backgroundImage: `url(${i.blur})`, backgroundSize: "cover" }}
    />
  );
}

/* ---------- floor plan (SVG drawn in code) ---------- */
function Plan({ v }: { v: Villa }) {
  return (
    <svg viewBox="0 0 400 320" className="plan-svg" role="img" aria-label={`${v.name}, ${v.plan.title.toLowerCase()} plan (illustrative)`}>
      <defs>
        <pattern id={`hatch-${v.key}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--stone-deep)" strokeWidth="1" opacity=".5" />
        </pattern>
      </defs>
      {v.plan.rooms.map((r) => (
        <g key={r.label}>
          <rect
            x={r.x} y={r.y} width={r.w} height={r.h}
            fill={r.kind === "water" ? "#B9C2B4" : r.kind === "open" ? "var(--ivory)" : r.kind === "core" ? `url(#hatch-${v.key})` : "var(--plaster)"}
            stroke="var(--ink)" strokeWidth={r.kind === "open" || r.kind === "water" ? 0.8 : 2}
            strokeDasharray={r.kind === "open" ? "3 3" : undefined}
          />
          <text x={r.x + r.w / 2} y={r.y + r.h / 2} textAnchor="middle" dominantBaseline="middle" className="plan-label">
            {r.label.split("\n").map((t, i, a) => (
              <tspan key={i} x={r.x + r.w / 2} dy={i === 0 ? `${-(a.length - 1) * 0.6}em` : "1.2em"} className={i ? "plan-sub" : undefined}>{t}</tspan>
            ))}
          </text>
        </g>
      ))}
      {v.plan.trees?.map(([x, y, r], i) => (
        <g key={i} opacity=".55">
          <circle cx={x} cy={y} r={r} fill="none" stroke="var(--olive)" strokeWidth="1" />
          <circle cx={x} cy={y} r={r * 0.55} fill="none" stroke="var(--olive)" strokeWidth=".8" />
        </g>
      ))}
      <g transform="translate(20 300)" className="plan-meta">
        <line x1="0" y1="0" x2="50" y2="0" stroke="var(--ink)" strokeWidth="1" />
        <line x1="0" y1="-3" x2="0" y2="3" stroke="var(--ink)" /><line x1="50" y1="-3" x2="50" y2="3" stroke="var(--ink)" />
        <text x="58" y="1" dominantBaseline="middle">5 m</text>
      </g>
      <g transform="translate(372 300)" className="plan-meta">
        <path d="M0 -10 L5 4 L0 1 L-5 4Z" fill="var(--ink)" />
        <text x="-14" y="1" dominantBaseline="middle" textAnchor="end">N</text>
      </g>
    </svg>
  );
}

/* ---------- Lens (Aceternity idea, transform-only: a circle that holds a scaled copy) ---------- */
function Lens({ children, zoom = 2.2, size = 180 }: { children: React.ReactNode; zoom?: number; size?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = box.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top, h = size / 2;
    lens.current!.style.opacity = "1";
    lens.current!.style.transform = `translate3d(${x - h}px, ${y - h}px, 0)`;
    inner.current!.style.width = `${r.width}px`;
    inner.current!.style.transform = `translate3d(${h - x * zoom}px, ${h - y * zoom}px, 0) scale(${zoom})`;
  };
  return (
    <div ref={box} className="lens-box" onPointerMove={onMove} onPointerLeave={() => lens.current && (lens.current.style.opacity = "0")}>
      {children}
      <div ref={lens} className="lens" style={{ width: size, height: size }} aria-hidden="true">
        <div ref={inner} className="lens-inner">{children}</div>
      </div>
    </div>
  );
}

/* ---------- modal ---------- */
function Modal({ v, onClose }: { v: Villa; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: { stop(): void; start(): void } }).__lenis;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>("a,button,[tabindex]:not([tabindex='-1'])");
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      document.documentElement.style.overflow = "";
      lenis?.start();
    };
  }, [onClose]);

  return (
    <motion.div className="vm-root" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: EASE }}>
      <div className="vm-scrim" onClick={onClose} />
      <motion.div
        ref={panelRef}
        className="vm-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`vm-${v.key}`}
        data-lenis-prevent
        initial={{ y: 48 }}
        animate={{ y: 0 }}
        exit={{ y: 32 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <button ref={closeRef} className="vm-close" onClick={onClose} aria-label={`Close ${v.name}`}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>
        </button>
        <div className="vm-head">
          <p className="vm-n">{v.n}</p>
          <h3 id={`vm-${v.key}`} className="vm-title">{v.name}</h3>
          <p className="vm-line">{v.line}</p>
        </div>
        <div className="vm-pic"><Picture k={v.img} sizes="(max-width: 767px) 100vw, 900px" eager /></div>
        <div className="vm-grid">
          <div>
            <p className="vm-story">{v.story}</p>
            <dl className="vm-specs">
              {v.specs.map(([k, val]) => (
                <div key={k}><dt>{k}</dt><dd>{val}</dd></div>
              ))}
            </dl>
            <p className="vm-demo"><span className="demo">demo</span> Sizes and prices are invented for this demo.</p>
            <a className="vm-cta" href="#visit" onClick={onClose}>Book a site visit for {v.name}</a>
          </div>
          <figure className="vm-plan">
            <Lens><Plan v={v} /></Lens>
            <figcaption>{v.plan.title}, illustrative. Hover to look closer.</figcaption>
          </figure>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- carousel ---------- */
export default function Villas({ images }: { images: Record<string, Img> }) {
  IMGS = images;
  const [open, setOpen] = useState<Villa | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const row = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const sync = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => { sync(); }, [sync]);

  const nudge = (dir: number) => {
    const el = row.current!;
    const card = el.querySelector<HTMLElement>(".vc");
    el.scrollBy({ left: dir * (card ? card.offsetWidth + 24 : el.clientWidth * 0.8), behavior: "smooth" });
  };
  const close = useCallback(() => {
    setOpen(null);
    opener.current?.focus();
  }, []);

  return (
    <div className="villas-island">
      <div className="vc-row" ref={row} onScroll={sync}>
        {VILLAS.map((v) => (
          <button
            key={v.key}
            className="vc"
            onClick={(e) => { opener.current = e.currentTarget; setOpen(v); }}
            aria-haspopup="dialog"
          >
            <span className="vc-pic"><Picture k={v.img} sizes="(max-width: 767px) 86vw, 46vw" /></span>
            <span className="vc-meta">
              <span className="vc-n">{v.n}</span>
              <span className="vc-name">{v.name}</span>
              <span className="vc-line">{v.line}</span>
              <span className="vc-open">See the plan</span>
            </span>
          </button>
        ))}
      </div>
      <div className="vc-nav">
        <button onClick={() => nudge(-1)} disabled={edge.start} aria-label="Previous villa">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button onClick={() => nudge(1)} disabled={edge.end} aria-label="Next villa">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      <AnimatePresence>{open && <Modal key={open.key} v={open} onClose={close} />}</AnimatePresence>
    </div>
  );
}
