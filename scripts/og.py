"""Render public/og.png. Run from the repo root after `npm install`, with Python Playwright."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

font = base64.b64encode(Path('node_modules/@fontsource-variable/changa/files/changa-arabic-wght-normal.woff2').read_bytes()).decode()
latin = base64.b64encode(Path('node_modules/@fontsource-variable/changa/files/changa-latin-wght-normal.woff2').read_bytes()).decode()
html = f"""<html dir="rtl"><style>
@font-face{{font-family:C;font-weight:200 800;src:url(data:font/woff2;base64,{font});unicode-range:U+0600-06FF}}
@font-face{{font-family:C;font-weight:200 800;src:url(data:font/woff2;base64,{latin});unicode-range:U+0000-00FF}}
body{{margin:0;width:1200px;height:630px;background:#10261c;color:#e6ece4;font-family:C;font-weight:800;box-sizing:border-box;padding:56px 70px;font-variant-numeric:tabular-nums}}
h1{{margin:0 0 30px;font-size:80px;line-height:1.3}} h1 span{{color:#f2c71b}}
div{{display:flex;align-items:center;height:92px;margin-top:4px;font-size:52px}}
b{{flex:1;padding:0 32px;white-space:nowrap}} i{{font-style:normal;width:250px;text-align:center}} em{{font-style:normal;width:210px;background:#0a1a13;color:#e6ece4;text-align:center;align-self:stretch;line-height:92px}}
.bug,.p{{background:#e6ece4;color:#0d1f16;clip-path:polygon(0 0,100% 0,100% 100%,18px 100%)}} .p i{{background:#f2c71b;margin-left:24px;height:64px;line-height:64px}} .bug i{{background:#f2c71b;align-self:stretch;line-height:92px;width:340px;font-size:64px}}
small{{display:block;margin-top:34px;font-size:32px;color:#a9c2b2}}
</style><h1>كل واحد يدفع <span>على قد ما لعب</span></h1>
<div class="bug"><b>حساب الروم · شغال سنجل</b><i><bdi>30:00</bdi></i></div>
<div class="p"><b>علي</b><i><bdi>30:00</bdi></i><em>20 ج</em></div>
<div class="p"><b>عمر</b><i><bdi>15:00</bdi></i><em>10 ج</em></div>
<small>مثال · سنجل · مالتي · طلبات · إيصال على واتساب</small></html>"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    page.set_content(html)
    page.evaluate('document.fonts.ready')
    page.screenshot(path='public/og.png')
    browser.close()
