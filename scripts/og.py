"""Render public/og.png and the PWA icons from public/icon.svg. Run from the repo root after `npm install`, with Python Playwright."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright


def b64(path):
    return base64.b64encode(Path(path).read_bytes()).decode()


files = 'node_modules/@fontsource-variable/changa/files/changa-{}-wght-normal.woff2'
pad = """<g transform="translate(256 262) scale(.92) translate(-256 -272)">
<path fill="#e6ece4" d="M152 150h208c62 0 90 57 102 148 10 76-10 112-44 112-32 0-48-34-78-68H172c-30 34-46 68-78 68-34 0-54-36-44-112 12-91 40-148 102-148z"/>
<path fill="#0d1f16" d="M146 190h28v28h28v28h-28v28h-28v-28h-28v-28h28z"/>
<g fill="#f2c71b" stroke="#0d1f16" stroke-width="8"><circle cx="358" cy="196" r="20"/><circle cx="318" cy="236" r="20"/><circle cx="358" cy="276" r="20"/></g>
<circle cx="398" cy="236" r="20" fill="#d4281c" stroke="#0d1f16" stroke-width="8"/>
<g fill="#0d1f16"><circle cx="213" cy="302" r="28"/><circle cx="299" cy="302" r="28"/></g>
<rect x="228" y="182" width="56" height="20" rx="10" fill="#d4281c"/></g>"""
html = f"""<html dir="rtl"><style>
@font-face{{font-family:C;font-weight:200 800;src:url(data:font/woff2;base64,{b64(files.format('arabic'))});unicode-range:U+0600-06FF}}
@font-face{{font-family:C;font-weight:200 800;src:url(data:font/woff2;base64,{b64(files.format('latin'))});unicode-range:U+0000-00FF}}
body{{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:#10261c;color:#e6ece4;font-family:C;font-weight:800;font-variant-numeric:tabular-nums}}
svg{{position:absolute}}
.text{{position:absolute;top:46px;right:56px;width:592px}}
h1{{margin:0;font-size:128px;line-height:1.2;color:#f2c71b}}
h2{{margin:0;font-size:46px;line-height:1.35;white-space:nowrap}}
.row{{display:flex;align-items:center;height:76px;margin-top:5px;font-size:40px;background:#e6ece4;color:#0d1f16;clip-path:polygon(0 0,100% 0,100% 100%,16px 100%)}}
.row b{{flex:1;padding:0 26px}} .row i{{font-style:normal;width:170px;background:#f2c71b;text-align:center;line-height:56px}}
.row em{{font-style:normal;width:150px;margin-right:20px;background:#0a1a13;color:#e6ece4;text-align:center;align-self:stretch;line-height:76px}}
.rows{{margin-top:28px}}
small{{display:block;margin-top:16px;font-size:26px;color:#a9c2b2}}
</style>
<svg width="1200" height="630" fill="none" stroke="#3d6650" stroke-width="5"><path d="M520 0v630"/><circle cx="260" cy="315" r="232"/></svg>
<svg style="left:10px;top:70px;transform:rotate(-12deg)" width="500" height="500" viewBox="0 0 512 512">{pad}</svg>
<div class="text"><h1>فورة</h1><h2>كل واحد يدفع على قد ما لعب</h2>
<div class="rows">
<div class="row"><b>علي</b><i><bdi>30:00</bdi></i><em>20 ج</em></div>
<div class="row"><b>عمر</b><i><bdi>15:00</bdi></i><em>10 ج</em></div>
</div>
<small>مثال · سنجل · مالتي · طلبات · إيصال على واتساب</small></div></html>"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    page.set_content(html)
    page.evaluate('document.fonts.ready')
    page.screenshot(path='public/og.png')
    for size in (192, 512):
        page.set_viewport_size({'width': size, 'height': size})
        page.set_content(f'<body style="margin:0"><img width="{size}" src="data:image/svg+xml;base64,{b64("public/icon.svg")}">')
        page.screenshot(path=f'public/pwa-{size}.png')
    browser.close()
