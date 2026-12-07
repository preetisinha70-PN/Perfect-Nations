#!/usr/bin/env python3
"""Draw the ornate frame pieces for the ears of State of Nations: a crest of scrollwork on a rule that ends in
curls (above the text) and a rule with a hanging ornament (below it). Ink on ivory with Earthrise diamonds.
Rendered at 2x to PNG with Playwright."""
import asyncio
import math
import sys
from pathlib import Path

INK, IVORY, EARTH = '#14110C', '#F6F0E2', '#0B3D45'
W = 300  # css px wide; rendered at 2x


def spiral(x, y, s, flip=1, turns=1.5, rot=0.0, wmax=2.6):
    """A tapered curl ending in a dot."""
    po, pi = [], []
    n = 50
    for k in range(n + 1):
        t = k / n * turns * 2 * math.pi
        r = s * math.exp(-0.34 * t)
        w = max(0.5, wmax * math.exp(-0.34 * t))
        a = t + rot
        px, py = x + flip * r * math.cos(a), y + r * math.sin(a)
        nx, ny = flip * math.cos(a), math.sin(a)
        po.append((px + nx * w / 2, py + ny * w / 2))
        pi.append((px - nx * w / 2, py - ny * w / 2))
    d = 'M' + ' L'.join('%.2f,%.2f' % p for p in po) + ' L' + ' L'.join('%.2f,%.2f' % p for p in reversed(pi)) + 'Z'
    end = po[-1]
    return '<path d="%s" fill="%s"/>' % (d, INK)


def leaf(x, y, ang, L=11, w=4.2, fill=INK):
    """A teardrop leaf from (x, y) pointing at angle ang (degrees)."""
    return ('<path d="M0,0 C%.1f,%.1f %.1f,%.1f %.1f,0 C%.1f,%.1f %.1f,%.1f 0,0Z" fill="%s" transform="translate(%.1f %.1f) rotate(%.1f)"/>'
            % (L * .3, -w, L * .8, -w, L, L * .8, w, L * .3, w, fill, x, y, ang))


def scroll_arm(cx, y, side, rise=1, k=1.0):
    """One arm of the crest: from the centre, a sweeping stroke out and up that rolls into a curl,
    with a smaller counter-curl and two leaves. side = -1 left, 1 right; rise = 1 up, -1 down."""
    s, r = side, rise
    o = []
    # the main sweep: a tapered C-shaped stroke drawn as two offset beziers
    x0, y0 = cx + s * 6 * k, y
    x3, y3 = cx + s * 46 * k, y - r * 14 * k
    c1 = (cx + s * 20 * k, y + r * 2 * k)
    c2 = (cx + s * 34 * k, y - r * 20 * k)
    o.append('<path d="M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f" fill="none" stroke="%s" stroke-width="2.4" stroke-linecap="round"/>'
             % (x0, y0, c1[0], c1[1], c2[0], c2[1], x3, y3, INK))
    o.append(spiral(x3 - s * 1, y3 + r * 6.5 * k, 7 * k, flip=-s, rot=(math.pi / 2) * (-r), turns=1.4))
    # the counter-curl, lower and inward
    x4, y4 = cx + s * 22 * k, y - r * 2 * k
    o.append('<path d="M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f" fill="none" stroke="%s" stroke-width="1.6" stroke-linecap="round"/>'
             % (x4, y4, x4 + s * 4 * k, y4 - r * 10 * k, x4 + s * 14 * k, y4 - r * 12 * k, x4 + s * 16 * k, y4 - r * 6 * k, INK))
    o.append(spiral(x4 + s * 13 * k, y4 - r * 3 * k, 4.2 * k, flip=s, rot=(math.pi / 2) * r, turns=1.3, wmax=1.8))
    # leaves along the sweep
    o.append(leaf(cx + s * 30 * k, y - r * 9 * k, (-60 if r > 0 else 60) * (1 if s > 0 else -1) + (0 if s > 0 else 180), L=12, w=4))
    o.append(leaf(cx + s * 14 * k, y - r * 1 * k, (-110 if r > 0 else 110) * (1 if s > 0 else -1) + (0 if s > 0 else 180), L=9, w=3.2))
    return ''.join(o)


def rule_with_curls(y, x1, x2, down=1):
    """A horizontal rule ending in curls at both ends."""
    o = ['<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="1.6"/>' % (x1 + 14, y, x2 - 14, y, INK)]
    for sx, xe in ((1, x1), (-1, x2)):
        o.append('<path d="M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f" fill="none" stroke="%s" stroke-width="2" stroke-linecap="round"/>'
                 % (xe + sx * 30, y, xe + sx * 14, y, xe + sx * 4, y + down * 4, xe + sx * 6, y + down * 11, INK))
        o.append(spiral(xe + sx * 14, y + down * 10, 9, flip=-sx, rot=math.pi, turns=1.45, wmax=2.4))
        o.append(leaf(xe + sx * 34, y, (-35 if sx > 0 else -145) if down < 0 else (35 if sx > 0 else 145), L=10, w=3.4))
    # small dots along the rule, a touch of the engraver
    for fx in (0.26, 0.74):
        o.append('<circle cx="%.1f" cy="%.1f" r="1.6" fill="%s"/>' % (x1 + (x2 - x1) * fx, y, INK))
    return ''.join(o)


def top(h=46):
    cx = W / 2
    base = h - 6
    o = [rule_with_curls(base, 8, W - 8, down=-1)]
    # the crest above the rule
    o.append(scroll_arm(cx, base - 6, -1, 1))
    o.append(scroll_arm(cx, base - 6, 1, 1))
    o.append(scroll_arm(cx - 52, base - 2, -1, 1, k=0.62))
    o.append(scroll_arm(cx + 52, base - 2, 1, 1, k=0.62))
    # the centre: a fleuron of three leaves over an Earthrise diamond
    o.append(leaf(cx, base - 12, -90, L=16, w=4.6))
    o.append(leaf(cx, base - 10, -140, L=11, w=3.6))
    o.append(leaf(cx, base - 10, -40, L=11, w=3.6))
    o.append('<path d="M%.1f,%.1f l6,-6 l6,6 l-6,6z" fill="%s"/>' % (cx - 6, base - 6, EARTH))
    return h, ''.join(o)


def bottom(h=30):
    cx = W / 2
    base = 6
    o = [rule_with_curls(base, 8, W - 8, down=1)]
    o.append(scroll_arm(cx, base + 6, -1, -1, k=0.8))
    o.append(scroll_arm(cx, base + 6, 1, -1, k=0.8))
    o.append('<path d="M%.1f,%.1f l6,-6 l6,6 l-6,6z" fill="%s"/>' % (cx - 6, base + 6, EARTH))
    return h, ''.join(o)


async def render(parts, outdir):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, (h, body) in parts.items():
            svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">%s</svg>' % (W, h, W, h, body)
            (outdir / ('%s.svg' % name)).write_text(svg)
            pg = await b.new_page(viewport={'width': W, 'height': h}, device_scale_factor=2)
            await pg.set_content('<html><body style="margin:0;background:transparent">%s</body></html>' % svg)
            await pg.screenshot(path=str(outdir / ('%s.png' % name)), clip={'x': 0, 'y': 0, 'width': W, 'height': h}, omit_background=True)
            await pg.close()
        await b.close()


if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
    out.mkdir(parents=True, exist_ok=True)
    asyncio.run(render({'ear-top': top(), 'ear-bottom': bottom()}, out))
    print('ok')
