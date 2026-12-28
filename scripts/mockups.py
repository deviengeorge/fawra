"""Frame the captured screens as phone mockups in docs/media/. Run from the repo root:

SHOTS=/some/dir npm run test:e2e shots
SHOTS=/some/dir python scripts/mockups.py
"""
import base64
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

SHOTS = Path(os.environ['SHOTS'])
OUT = Path('docs/media')
SCREENS = ['landing', 'home', 'room-form', 'live-idle', 'alert', 'match', 'draw', 'orders', 'live-subs',
           'result', 'check', 'receipt', 'history', 'backup']


def data(path, mime):
    return f'data:{mime};base64,{base64.b64encode(Path(path).read_bytes()).decode()}'


def shot(name):
    return data(next(SHOTS.glob(f'pixel-[0-9][0-9]-{name}.png')), 'image/png')


def phone(name, width, style=''):
    return f'<div class="phone" style="width:{width}px;{style}"><i></i><img src="{shot(name)}"></div>'


def font(subset):
    path = f'node_modules/@fontsource-variable/changa/files/changa-{subset}-wght-normal.woff2'
    return f'@font-face{{font-family:C;font-weight:200 800;src:url({data(path, "font/woff2")});' + (
        'unicode-range:U+0600-06FF}' if subset == 'arabic' else 'unicode-range:U+0000-00FF}')


CSS = font('arabic') + font('latin') + """
body{margin:0;color:#e6ece4;font-family:C,sans-serif;font-weight:800}
.phone{box-sizing:content-box;background:#10261c;border:9px solid #050b08;border-radius:46px;overflow:hidden;
  outline:2px solid #3d6650;box-shadow:0 26px 50px rgb(0 0 0/.45)}
.phone i{display:block;height:26px;position:relative}
.phone i::after{content:'';position:absolute;top:8px;left:calc(50% - 34px);width:68px;height:18px;border-radius:9px;background:#050b08}
.phone img{display:block;width:100%}
.stage{position:relative;overflow:hidden;background:#0a1a13}
.stage>svg{position:absolute;inset:0}
.stage>*:not(svg){position:absolute}
h1{margin:0;color:#f2c71b;line-height:1.2}
p{margin:0;line-height:1.45}
.row{display:flex;align-items:center;height:84px;margin-bottom:8px;font-size:42px;background:#e6ece4;color:#0d1f16;
  clip-path:polygon(0 0,100% 0,100% 100%,18px 100%)}
.row b{flex:1;padding:0 26px}
.row i{font-style:normal;width:160px;background:#f2c71b;text-align:center;line-height:60px}
.row em{font-style:normal;width:130px;margin-right:18px;background:#10261c;color:#e6ece4;text-align:center;line-height:84px}
"""


def pitch(w, h):
    return (f'<svg width="{w}" height="{h}" fill="none" stroke="#1d3d2d" stroke-width="4">'
            f'<path d="M{w / 2} 0v{h}"/><circle cx="{w / 2}" cy="{h / 2}" r="{h * .34}"/>'
            f'<rect x="24" y="24" width="{w - 48}" height="{h - 48}"/></svg>')


def trio(w, h, width, top):
    side = width - 24
    gap = width + 46
    middle = (w - width - 18) / 2
    return (pitch(w, h)
            + phone('check', side, f'left:{middle - gap + 24}px;top:{top + 56}px;transform:rotate(-5deg)')
            + phone('receipt', side, f'left:{middle + gap}px;top:{top + 56}px;transform:rotate(5deg)')
            + phone('match', width, f'left:{middle}px;top:{top}px'))


def icon(size):
    return (f'<img src="{data("public/icon.svg", "image/svg+xml")}" width="{size}" height="{size}" '
            f'style="border-radius:{size // 4}px;border:3px solid #3d6650">')


def row(name, time, price):
    return f'<div class="row"><b>{name}</b><i><bdi>{time}</bdi></i><em>{price} ج</em></div>'


BANNER = f"""<div class="stage" style="width:1280px;height:400px">{pitch(1280, 400)}
<div dir="rtl" style="right:80px;top:70px">
<h1 style="font-size:130px;display:flex;align-items:center;gap:32px">{icon(132)}فورة</h1>
<p style="font-size:42px;margin-top:6px">كل واحد يدفع على قد ما لعب</p>
<p dir="ltr" style="font-size:24px;font-weight:500;color:#a9c2b2;text-align:right">Everyone pays for the time they played</p></div>
<div dir="rtl" style="left:80px;top:88px;width:440px">
{row('علي', '30:00', 20)}{row('عمر', '15:00', 10)}
<p style="margin-top:14px;font-size:22px;font-weight:500;color:#a9c2b2">مثال: سنجل بـ 60 ج في الساعة</p></div></div>"""

HERO = f'<div class="stage" style="width:1400px;height:860px">{trio(1400, 860, 340, 56)}</div>'
SOCIAL = f"""<div class="stage" style="width:1280px;height:640px">{pitch(1280, 640)}
{phone('receipt', 232, 'left:54px;top:128px;transform:rotate(-7deg)')}
{phone('match', 270, 'left:284px;top:52px')}
<div dir="rtl" style="right:70px;top:118px;width:590px">
<h1 style="font-size:150px;display:flex;align-items:center;gap:34px">{icon(150)}فورة</h1>
<p style="font-size:44px;white-space:nowrap">كل واحد يدفع على قد ما لعب</p>
<p dir="ltr" style="margin-top:30px;font-size:27px;font-weight:500;color:#a9c2b2;text-align:right">
Split the PlayStation room check<br>by who actually played</p></div></div>"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    pages = [('banner', BANNER), ('hero', HERO), ('social', SOCIAL)]
    pages += [(name, f'<div style="display:inline-block;padding:16px 16px 40px">{phone(name, 360)}</div>')
              for name in SCREENS]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={'width': 400, 'height': 400})
        for name, body in pages:
            page.set_content(f'<style>{CSS}</style><body>{body}</body>')
            page.evaluate('document.fonts.ready')
            page.locator('body > div').screenshot(path=OUT / f'{name}.png', omit_background=True)
        browser.close()


if __name__ == '__main__':
    main()
