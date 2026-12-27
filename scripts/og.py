"""Render public/og.png. Run from the repo root after `npm install`, with Python Playwright."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

font = base64.b64encode(Path('node_modules/@fontsource/lalezar/files/lalezar-arabic-400-normal.woff2').read_bytes()).decode()
html = f"""<html dir="rtl"><style>
@font-face{{font-family:L;src:url(data:font/woff2;base64,{font})}}
body{{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:80px 100px;font-family:L,sans-serif;color:#eef0ff;
background:radial-gradient(60% 70% at 90% 0%,#7c5cff66,transparent),radial-gradient(60% 70% at 0% 100%,#35e0c240,transparent),#0b0d17}}
p{{margin:0;font-size:48px;color:#35e0c2}} h1{{font-weight:400;font-size:124px;line-height:1.35;margin:20px 0}}
span{{color:#ffc857}} small{{font-size:36px;color:#9da2c8}}
</style><p>حساب الروم</p><h1>كل واحد يدفع<br><span>على قد ما لعب</span></h1><small>سنجل · مالتي · طلبات · إيصال على واتساب</small></html>"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    page.set_content(html)
    page.evaluate('document.fonts.ready')
    page.screenshot(path='public/og.png')
    browser.close()
