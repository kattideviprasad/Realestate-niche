// Lenis driven by GSAP's ticker (one rAF for everything), ScrollTrigger kept in sync.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function getLenis() {
  if (lenis || reduced) return lenis;
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.9, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  (window as unknown as { __lenis?: Lenis }).__lenis = lenis; // used by the test scripts
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // In-page anchors go through Lenis so the hero scrub stays in step.
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || !lenis) return;
    const id = a.getAttribute("href")!;
    const el = id.length > 1 ? document.querySelector<HTMLElement>(id) : null;
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { duration: 2.2, easing: (x) => 1 - Math.pow(1 - x, 3) });
    history.replaceState(null, "", id);
    // move keyboard focus with the scroll (without jumping)
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  });
  return lenis;
}

export { gsap, ScrollTrigger };
