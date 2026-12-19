"""Round screenshots: desktop 1440x900 + phone 390x844.
Hero at scroll 0/25/50/75/100% (+ first paint at 0.4 s), one per section, then a contact sheet.
Usage: python tests/shoot.py <round> [--base http://localhost:4329] [--reduced]
Assumes a preview server is already running (see tests/run.py)."""
import sys, os, time, argparse
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument("round")
ap.add_argument("--base", default="http://localhost:4329")
ap.add_argument("--reduced", action="store_true")
ap.add_argument("--only", default="")  # comma list of section ids
args = ap.parse_args()

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "screenshots", f"round-{args.round}")
os.makedirs(OUT, exist_ok=True)

VIEWS = {"desktop": dict(width=1440, height=900, dpr=1, mobile=False), "phone": dict(width=390, height=844, dpr=2, mobile=True)}
shots = []  # (label, path)

def scroll_to(page, y):
    page.evaluate("""y => { const l = window.__lenis; if (l) l.scrollTo(y, {immediate: true, force: true}); else window.scrollTo(0, y); }""", y)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    try:
        for name, v in VIEWS.items():
            ctx = browser.new_context(viewport={"width": v["width"], "height": v["height"]}, device_scale_factor=v["dpr"],
                                      is_mobile=v["mobile"], has_touch=v["mobile"],
                                      reduced_motion="reduce" if args.reduced else "no-preference")
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(args.base + "/", wait_until="commit")
            page.wait_for_timeout(450)
            f = os.path.join(OUT, f"{name}-00-firstpaint.png"); page.screenshot(path=f); shots.append((f"{name} first paint 0.45s", f))
            page.wait_for_load_state("load")
            page.wait_for_timeout(4200)
            hero = page.evaluate("""() => { const h = document.querySelector('#hero'); const r = h.getBoundingClientRect(); return {top: r.top + scrollY, h: h.offsetHeight - innerHeight}; }""")
            for pct in ([0, 10, 25, 36, 50, 57, 75, 86, 100] if not args.only else []):
                scroll_to(page, hero["top"] + hero["h"] * pct / 100)
                page.wait_for_timeout(900)
                f = os.path.join(OUT, f"{name}-hero-{pct:03d}.png"); page.screenshot(path=f); shots.append((f"{name} hero {pct}%", f))
            ids = page.evaluate("() => [...document.querySelectorAll('main > section[id], main > footer[id], body > footer[id]')].map(s => s.id)")
            if args.only: ids = [i for i in ids if i in args.only.split(",")]
            for sid in ids:
                y = page.evaluate("id => { const el = document.getElementById(id); return el.getBoundingClientRect().top + scrollY; }", sid)
                scroll_to(page, y + 2)
                page.wait_for_timeout(1600)
                f = os.path.join(OUT, f"{name}-s-{sid}.png"); page.screenshot(path=f); shots.append((f"{name} #{sid}", f))
            if errors: print(name, "ERRORS:", *errors[:8], sep="\n  ")
            ctx.close()
    finally:
        browser.close()

# contact sheet
thumbs = []
for label, f in shots:
    im = Image.open(f).convert("RGB")
    h = 300
    im = im.resize((int(im.width * h / im.height), h))
    thumbs.append((label, im))
cols_w = 1900
rows, row, x = [], [], 0
for t in thumbs:
    if x + t[1].width > cols_w and row:
        rows.append(row); row, x = [], 0
    row.append(t); x += t[1].width + 10
if row: rows.append(row)
sheet = Image.new("RGB", (cols_w, len(rows) * 330 + 10), (40, 38, 30))
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("arial.ttf", 15)
except Exception: font = ImageFont.load_default()
for ri, r in enumerate(rows):
    x = 10
    for label, im in r:
        sheet.paste(im, (x, ri * 330 + 26))
        d.text((x, ri * 330 + 6), label, fill=(240, 232, 220), font=font)
        x += im.width + 10
sheet_path = os.path.join(HERE, "..", "screenshots", f"round-{args.round}{'-reduced' if args.reduced else ''}.jpg")
sheet.save(sheet_path, quality=82)
print("sheet:", os.path.abspath(sheet_path), len(shots), "shots")
