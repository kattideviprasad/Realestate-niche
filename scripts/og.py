"""Renders public/og.jpg (1200x630: hero frame + wordmark) and public/favicon.png (180x180 arch mark)
with the real self-hosted fonts, via Playwright. Usage: python scripts/og.py"""
import os, pathlib
from playwright.sync_api import sync_playwright
SITE = pathlib.Path(__file__).resolve().parent.parent
pub = SITE / "public"
fonts = (pub / "fonts").as_uri()
OG = f"""<html><head><style>
@font-face{{font-family:Boska;src:url({fonts}/boska-300i.woff2);font-style:italic;font-weight:300}}
@font-face{{font-family:Boska;src:url({fonts}/boska-400.woff2);font-weight:400}}
@font-face{{font-family:Switzer;src:url({fonts}/switzer-400.woff2)}}
body{{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;font-family:Switzer;color:#F3ECE0;background:#1F2012}}
img{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}}
.s{{position:absolute;inset:0;background:linear-gradient(90deg,rgba(12,11,9,.62),rgba(12,11,9,.15) 65%),linear-gradient(transparent 55%,rgba(31,32,18,.7))}}
.t{{position:absolute;left:72px;bottom:70px}}
h1{{margin:0;font:italic 300 120px/0.9 Boska}} h1 span{{display:block;font:400 54px/1.1 Boska;font-style:normal;letter-spacing:.14em;text-transform:uppercase;margin-top:10px}}
p{{margin:22px 0 0;font-size:22px;letter-spacing:.04em;color:#D2C2AB}}
.m{{position:absolute;left:72px;top:56px;font:400 26px Boska;letter-spacing:.03em;display:flex;gap:12px;align-items:center}}
.m svg{{width:20px;height:26px;fill:none;stroke:#F3ECE0;stroke-width:1.4}}
</style></head><body><img src="{(pub/'seq/d/f_010.webp').as_uri()}"><div class="s"></div>
<div class="m"><svg viewBox="0 0 20 26"><path d="M2 25V11a8 8 0 0 1 16 0v14M6 25V12a4 4 0 0 1 8 0v13"/></svg>Aranya Estates</div>
<div class="t"><h1>Arrive<span>at Aranya</span></h1><p>Forty villas on twelve acres at Gandipet, Hyderabad</p></div></body></html>"""
ICON = """<html><body style="margin:0;width:180px;height:180px;background:#1F2012;display:grid;place-items:center">
<svg viewBox="0 0 32 32" width="120" height="120"><path d="M8 27V14a8 8 0 0 1 16 0v13M12 27V15a4 4 0 0 1 8 0v12" fill="none" stroke="#F3ECE0" stroke-width="1.3"/></svg></body></html>"""
with sync_playwright() as p:
    b = p.chromium.launch()
    try:
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        tmp = SITE.parent / "lab" / "og.html"; tmp.parent.mkdir(exist_ok=True); tmp.write_text(OG, encoding="utf-8")
        pg.goto(tmp.as_uri()); pg.wait_for_timeout(800)
        pg.screenshot(path=str(pub / "og.jpg"), type="jpeg", quality=84)
        pg = b.new_page(viewport={"width": 180, "height": 180})
        pg.set_content(ICON); pg.screenshot(path=str(pub / "favicon.png"))
    finally:
        b.close()
print("og.jpg", (pub / "og.jpg").stat().st_size // 1024, "KB; favicon.png", (pub / "favicon.png").stat().st_size // 1024, "KB")
