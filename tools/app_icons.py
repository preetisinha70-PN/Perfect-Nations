"""Perfect Nations app icons, drawn from the logo kit (pages/home-logo-kit.html) at full store size.

Writes, in apps/connect/assets:
  icon.png           1024 x 1024, no transparency (the App Store refuses an icon with an alpha channel)
  adaptive-icon.png  1024 x 1024, Android adaptive icon foreground, the logo inside the 66 per cent safe circle
and, in apps/connect/store:
  play-icon-512.png  512 x 512, the Google Play listing icon
  feature-graphic.png 1024 x 500, the Google Play feature graphic

Run:  python3 tools/app_icons.py   (needs Playwright and Chrome)
The colours follow the earlier 512 icon: a deep teal radial field (#0B3D45) and the logo's one gold, #E3C258.
"""
import pathlib
import re

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
KIT = (ROOT / 'pages' / 'home-logo-kit.html').read_text()
ASSETS = ROOT / 'apps' / 'connect' / 'assets'
STORE = ROOT / 'apps' / 'connect' / 'store'
STORE.mkdir(exist_ok=True)

# The <defs> of the kit: cup and laurels, the clip paths and the seven stars.
DEFS = re.search(r'<defs>.*</defs>', KIT, re.S).group(0)
# Logo bounds in kit units, measured from a render of the kit (stars at the top, foot of the cup at the bottom).
LX0, LY0, LX1, LY1 = 15.0, 20.0, 495.0, 493.0

FIELD = ('<radialGradient id="fld" cx="50%" cy="34%" r="75%">'
         '<stop offset="0" stop-color="#15606B"/><stop offset=".55" stop-color="#0B3D45"/>'
         '<stop offset="1" stop-color="#072A30"/></radialGradient>')


def logo(cx, cy, height):
    """The whole logo (laurels, cup, seven stars) centred at cx, cy and scaled to the given height."""
    s = height / (LY1 - LY0)
    tx = cx - s * (LX0 + LX1) / 2
    ty = cy - s * (LY0 + LY1) / 2
    stars = ''.join(f'<use href="#pnk-s{i}"/>' for i in range(7))
    return (f'<g transform="translate({tx:.2f} {ty:.2f}) scale({s:.5f})" fill="#E3C258">'
            f'<use href="#pnk-cl"/>{stars}</g>')


def page(w, h, body):
    return (f'<!doctype html><html><body style="margin:0;background:#0B3D45">'
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'{DEFS.replace("<defs>", "<defs>" + FIELD)}'
            f'<rect width="{w}" height="{h}" fill="url(#fld)"/>{body}</svg></body></html>')


def b64(rel):
    import base64
    f = ROOT / 'apps' / 'connect' / 'node_modules' / '@expo-google-fonts' / 'barlow-condensed' / rel
    return base64.b64encode(f.read_bytes()).decode()


def feature():
    w, h = 1024, 500
    words = ('<g font-family="Barlow Condensed, Arial Narrow, sans-serif" fill="#F4ECD8">'
             '<text x="392" y="200" font-size="82" font-weight="700" letter-spacing="2">PERFECT NATIONS</text>'
             '<text x="394" y="250" font-size="27" font-weight="500" fill="#E3C258" letter-spacing="2.5">'
             'EVERY DEVELOPMENT DEAL, EVERY NATION</text>'
             '<text x="394" y="305" font-size="27" font-weight="400" letter-spacing=".5">'
             'Loans, bonds, grants and guarantees of 195 nations,</text>'
             '<text x="394" y="341" font-size="27" font-weight="400" letter-spacing=".5">'
             'and the community that designs what comes next.</text></g>')
    font = '<style>' + ''.join(
        f'@font-face{{font-family:"Barlow Condensed";font-weight:{wt};src:url(data:font/ttf;base64,{b64(f)})}}'
        for wt, f in ((400, '400Regular/BarlowCondensed_400Regular.ttf'), (500, '500Medium/BarlowCondensed_500Medium.ttf'),
                      (700, '700Bold/BarlowCondensed_700Bold.ttf'))) + '</style>'
    return page(w, h, font + logo(200, 250, 330) + words), (w, h)


def main():
    jobs = {
        ASSETS / 'icon.png': (page(1024, 1024, logo(512, 520, 700)), (1024, 1024)),
        ASSETS / 'adaptive-icon.png': (page(1024, 1024, logo(512, 516, 540)), (1024, 1024)),
        STORE / 'play-icon-512.png': (page(512, 512, logo(256, 260, 350)), (512, 512)),
        STORE / 'feature-graphic.png': feature(),
    }
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome') if pathlib.Path('/usr/bin/google-chrome').exists() else p.chromium.launch()
        for out, (html, (w, h)) in jobs.items():
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
            pg.set_content(html, wait_until='networkidle')
            pg.wait_for_timeout(300)
            pg.screenshot(path=str(out), clip={'x': 0, 'y': 0, 'width': w, 'height': h}, omit_background=False)
            pg.close()
            print('wrote', out.relative_to(ROOT))
        b.close()
    # No alpha channel anywhere: the App Store refuses an icon with transparency.
    from PIL import Image
    for out in jobs:
        im = Image.open(out).convert('RGB')
        im.save(out)


if __name__ == '__main__':
    main()
