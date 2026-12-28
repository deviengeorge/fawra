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


HERO = f'<div class="stage" style="width:1400px;height:860px">{trio(1400, 860, 340, 56)}</div>'
SOCIAL = f"""<div class="stage" style="width:1280px;height:640px">{pitch(1280, 640)}
{phone('receipt', 232, 'left:54px;top:128px;transform:rotate(-7deg)')}
{phone('match', 270, 'left:284px;top:52px')}
<div dir="rtl" style="right:70px;top:118px;width:590px">
<h1 style="font-size:150px">فورة</h1>
<p style="font-size:44px;white-space:nowrap">كل واحد يدفع على قد ما لعب</p>
<p dir="ltr" style="margin-top:30px;font-size:27px;font-weight:500;color:#a9c2b2;text-align:right">
Split the PlayStation room check<br>by who actually played</p></div></div>"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    pages = [('hero', HERO), ('social', SOCIAL)]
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
