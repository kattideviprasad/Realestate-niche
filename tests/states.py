"""Interactive states for review: scroll into a section by a fraction, open things, hover.
Usage: python tests/states.py <round> <state> [<state> ...]
  state = "<id>@<fraction>"            scroll to that fraction of the section's scroll length
        | "villa-modal"                open the first villa card, hover the plan
        | "full"                       full-page screenshot (desktop only)
Appends shots to screenshots/round-N/states-*.png and a sheet screenshots/round-N-states.jpg"""
import sys, os
from playwright.sync_api import sync_playwright
from PIL import Image

rnd, states = sys.argv[1], sys.argv[2:]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "screenshots", f"round-{rnd}")
os.makedirs(OUT, exist_ok=True)
GO = "y => { const l = window.__lenis; if (l) l.scrollTo(y, {immediate: true, force: true}); else window.scrollTo(0, y); }"
shots = []
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    try:
        for name, vp, mob in (("desktop", (1440, 900), False), ("phone", (390, 844), True)):
            ctx = b.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mob, has_touch=mob, device_scale_factor=2 if mob else 1)
            page = ctx.new_page()
            errs = []
            page.on("pageerror", lambda e: errs.append(str(e)))
            page.goto("http://127.0.0.1:4329/", wait_until="load")
            page.wait_for_timeout(2500)
            for st in states:
                tag = st.replace("@", "-").replace(".", "")
                f = os.path.join(OUT, f"states-{name}-{tag}.png")
                if "@" in st:
                    sid, frac = st.split("@")
                    r = page.evaluate("id => { const e = document.getElementById(id); return {top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight}; }", sid)
                    y = r["top"] + max(0, r["h"] - vp[1]) * float(frac)
                    # walk there in steps so scroll-linked islands hydrate and springs settle
                    cur = page.evaluate("scrollY")
                    for k in range(1, 9):
                        page.evaluate(GO, cur + (y - cur) * k / 8); page.wait_for_timeout(120)
                    page.wait_for_timeout(1800)
                    page.screenshot(path=f)
                elif st == "villa-modal":
                    r = page.evaluate("() => document.getElementById('villas').getBoundingClientRect().top + scrollY")
                    page.evaluate(GO, r + 200); page.wait_for_timeout(1500)
                    page.locator(".vc").first.click(); page.wait_for_timeout(1500)
                    if not mob:
                        page.locator(".vm-panel").evaluate("e => e.scrollTo(0, e.scrollHeight)"); page.wait_for_timeout(600)
                        box = page.locator(".lens-box").bounding_box()
                        page.mouse.move(box["x"] + box["width"] * 0.45, box["y"] + box["height"] * 0.4); page.wait_for_timeout(700)
                    else:
                        page.locator(".vm-panel").evaluate("e => e.scrollTo(0, 520)"); page.wait_for_timeout(600)
                    page.screenshot(path=f)
                    page.keyboard.press("Escape"); page.wait_for_timeout(1200)
                elif st == "visit-submit":
                    r = page.evaluate("() => document.getElementById('visit').getBoundingClientRect().top + scrollY")
                    page.evaluate(GO, r + (0 if not mob else 420)); page.wait_for_timeout(1200)
                    page.locator(".vf-submit").click(); page.wait_for_timeout(500)
                    page.screenshot(path=f.replace(".png", "-errors.png")); shots.append((f"{name} form errors", f.replace(".png", "-errors.png")))
                    page.fill("#vf-name", "Meera Rao"); page.fill("#vf-phone", "98480 12345")
                    page.fill("#vf-date", page.evaluate("() => document.getElementById('vf-date').min"))
                    page.locator(".vf-submit").click(); page.wait_for_timeout(2700)
                    page.locator(".vf-submit").scroll_into_view_if_needed(); page.wait_for_timeout(300)
                    page.screenshot(path=f)
                elif st == "gallery-hover":
                    if mob: continue
                    r = page.evaluate("() => document.getElementById('gallery').getBoundingClientRect().top + scrollY")
                    page.evaluate(GO, r + 300); page.wait_for_timeout(1500)
                    page.locator(".gal-card").nth(2).hover(); page.wait_for_timeout(1300)
                    page.screenshot(path=f)
                elif st == "full":
                    if mob: continue
                    page.screenshot(path=f, full_page=True)
                shots.append((f"{name} {st}", f))
            if errs: print(name, "ERRORS", errs[:5])
            ctx.close()
    finally:
        b.close()
thumbs = [Image.open(f).convert("RGB") for _, f in shots if "full" not in f]
thumbs = [t.resize((int(t.width * 420 / t.height), 420)) for t in thumbs]
W = sum(t.width + 10 for t in thumbs) + 10
sheet = Image.new("RGB", (W, 440), (40, 38, 30))
x = 10
for t in thumbs:
    sheet.paste(t, (x, 10)); x += t.width + 10
path = os.path.join(HERE, "..", "screenshots", f"round-{rnd}-states.jpg")
sheet.save(path, quality=82)
print("sheet:", os.path.abspath(path))
