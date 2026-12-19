"""Hero numbers on the production preview (run via tests/run.py).
 1. Poster / LCP time on throttled 4G (1.6 Mbps down, 150 ms RTT, Lighthouse "slow 4G"), desktop + phone.
 2. Frame cost while scrubbing: headless with the real GPU and vsync off, so rAF intervals ≈ frame cost.
    The hero is scrubbed with Lenis (immediate) by a fixed step per frame, after all frames are loaded.
Usage: python tests/perf.py [--from 0] [--to 1] [--step 9] [--section <id>]"""
import argparse, json, statistics
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--base", default="http://127.0.0.1:4329")
ap.add_argument("--step", type=float, default=9)
ap.add_argument("--pages", default="")  # extra section ids to sweep, comma list
ap.add_argument("--skip-lcp", action="store_true")
args = ap.parse_args()

GPU = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"]

LCP_JS = """() => new Promise(res => { let v = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) v = e.startTime; })
  .observe({type: 'largest-contentful-paint', buffered: true});
  const fp = performance.getEntriesByName('first-contentful-paint')[0];
  setTimeout(() => res({lcp: Math.round(v), fcp: fp ? Math.round(fp.startTime) : null,
    lcpEl: (performance.getEntriesByType('largest-contentful-paint').pop() || {}).url || null}), 300); })"""

SWEEP_JS = """async ({from, to, step}) => {
  const l = window.__lenis; const root = document.scrollingElement;
  const go = y => l ? l.scrollTo(y, {immediate: true, force: true}) : root.scrollTo(0, y);
  go(from); await new Promise(r => setTimeout(r, 600));
  const d = []; let last = performance.now(); let y = from;
  await new Promise(res => { const tick = t => { d.push(t - last); last = t; y += step; if (y > to) return res(); go(y); requestAnimationFrame(tick); };
    requestAnimationFrame(t => { last = t; requestAnimationFrame(tick); }); });
  return d.slice(2);
}"""

def stats(d):
    s = sorted(d)
    pct = lambda q: round(s[min(len(s) - 1, int(len(s) * q))], 2)
    return {"frames": len(s), "median": round(statistics.median(s), 2), "p95": pct(0.95), "p99": pct(0.99), "max": round(s[-1], 1),
            "over16": sum(1 for x in s if x > 16.7)}

out = {}
with sync_playwright() as p:
    if not args.skip_lcp:
        b = p.chromium.launch(headless=True)
        try:
            for name, vp, mob in (("desktop", (1440, 900), False), ("phone", (390, 844), True)):
                ctx = b.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mob, device_scale_factor=2 if mob else 1)
                page = ctx.new_page()
                cdp = ctx.new_cdp_session(page)
                cdp.send("Network.enable")
                cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150,
                         "downloadThroughput": 1.6 * 1024 * 1024 / 8, "uploadThroughput": 750 * 1024 / 8})
                page.goto(args.base + "/", wait_until="load")
                page.wait_for_timeout(1500)
                out[f"lcp_{name}_slow4g"] = page.evaluate(LCP_JS)
                ctx.close()
        finally:
            b.close()

    b = p.chromium.launch(headless=True, args=GPU)
    try:
        for name, vp, mob in (("desktop", (1440, 900), False), ("phone", (390, 844), True)):
            ctx = b.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mob, has_touch=mob, device_scale_factor=1)
            page = ctx.new_page()
            page.goto(args.base + "/", wait_until="load")
            page.wait_for_function("() => window.__allFrames !== undefined", timeout=60000)
            page.wait_for_timeout(3500)
            out[f"frames_loaded_ms_{name}"] = round(page.evaluate("window.__allFrames"))
            out[f"pass1_ms_{name}"] = round(page.evaluate("window.__pass1"))
            hero = page.evaluate("() => { const h = document.querySelector('#hero'); return {top: h.offsetTop, h: h.offsetHeight - innerHeight}; }")
            step = args.step * (vp[1] / 900)
            d = page.evaluate(SWEEP_JS, {"from": hero["top"], "to": hero["top"] + hero["h"], "step": step})
            out[f"hero_scrub_{name}"] = stats(d)
            for sid in [s for s in args.pages.split(",") if s]:
                r = page.evaluate("id => { const e = document.getElementById(id); return {top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight}; }", sid)
                d = page.evaluate(SWEEP_JS, {"from": max(0, r["top"] - vp[1]), "to": r["top"] + r["h"], "step": step})
                out[f"{sid}_{name}"] = stats(d)
            ctx.close()
    finally:
        b.close()
print(json.dumps(out, indent=1))
