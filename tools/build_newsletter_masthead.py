#!/usr/bin/env python3
"""Draw the vintage masthead (Preeti Sinha, Founder, 7 Dec 2026: "I meant vintage masthead for newspaper") of State of Nations as SVG, then render it to PNG with Playwright.

An original 19th-century style nameplate: STATE OF and NATIONS in an ornamented Victorian face with an engraved
shadow, either side of a roundel that holds an engraved Earthrise (the Earth rising over the Moon's horizon) inside
a laurel wreath, a ribbon reading PERFECT NATIONS across its foot, scrollwork swashes above and below each word,
and the motto line. Ink on ivory, the Earth in Earthrise green (#0B3D45).
"""
import base64
import math
import sys
import asyncio
from pathlib import Path

HERE = Path(__file__).resolve().parent
import os
# fonts: npm i @fontsource/rye @fontsource/im-fell-english-sc @fontsource/im-fell-english in a folder, then FONTS=<that folder>
F = Path(os.environ.get('FONTS', HERE)) / 'node_modules/@fontsource'
INK, IVORY, EARTH = '#14110C', '#F6F0E2', '#0B3D45'
W, H = 1200, 330
CX, CY = 600, 148


def font(path):
    return base64.b64encode(Path(path).read_bytes()).decode()


def spiral(x, y, s, flip=1, turns=1.6, rot=0):
    """A tapered scroll curl: a logarithmic spiral drawn as a filled ribbon, s = size, flip mirrors it."""
    pts_o, pts_i = [], []
    n = 60
    for k in range(n + 1):
        t = k / n * turns * 2 * math.pi
        r = s * math.exp(-0.32 * t)
        w = max(0.6, 3.2 * math.exp(-0.32 * t) * s / 22)
        a = t + rot
        px, py = x + flip * r * math.cos(a), y + r * math.sin(a)
        nx, ny = flip * math.cos(a), math.sin(a)
        pts_o.append((px + nx * w / 2, py + ny * w / 2))
        pts_i.append((px - nx * w / 2, py - ny * w / 2))
    d = 'M' + ' L'.join('%.1f,%.1f' % p for p in pts_o) + ' L' + ' L'.join('%.1f,%.1f' % p for p in reversed(pts_i)) + 'Z'
    return '<path d="%s" fill="%s"/>' % (d, INK)


def swash(x1, x2, y, up=1):
    """A thin rule with a gentle wave, a curl at each end and a diamond with leaves at the middle."""
    mid = (x1 + x2) / 2
    amp = 5 * up
    d = 'M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f S%.1f,%.1f %.1f,%.1f' % (
        x1 + 18, y, x1 + (mid - x1) * 0.35, y - amp, x1 + (mid - x1) * 0.7, y + amp, mid - 16, y,
        x2 - (x2 - mid) * 0.3, y - amp, x2 - 18, y)
    out = ['<path d="%s" fill="none" stroke="%s" stroke-width="2.8" stroke-linecap="round"/>' % (d, INK)]
    out.append(spiral(x1 + 14, y - 6 * up, 14, flip=1, rot=math.pi * (0.5 if up > 0 else 1.5)))
    out.append(spiral(x2 - 14, y - 6 * up, 14, flip=-1, rot=math.pi * (0.5 if up > 0 else 1.5)))
    # the centre: a diamond flanked by two leaves
    out.append('<path d="M%.1f,%.1f l9,-7 l9,7 l-9,7z" fill="%s"/>' % (mid - 9, y, INK))
    for sx in (-1, 1):
        out.append('<ellipse cx="%.1f" cy="%.1f" rx="13" ry="3.6" transform="rotate(%d %.1f %.1f)" fill="%s"/>'
                   % (mid + sx * 22, y - 3 * up, -18 * sx * up, mid + sx * 22, y - 3 * up, INK))
    return ''.join(out)


def wreath():
    """Two laurel branches round the roundel, meeting under the ribbon."""
    out = []
    R = 112
    for side in (-1, 1):
        a0, a1 = (100, 262) if side < 0 else (80, -82)
        steps = 15
        stem = []
        for k in range(steps + 1):
            a = math.radians(a0 + (a1 - a0) * k / steps)
            stem.append((CX + R * math.cos(a), CY + R * math.sin(a)))
        out.append('<polyline points="%s" fill="none" stroke="%s" stroke-width="2.4" stroke-linecap="round"/>'
                   % (' '.join('%.1f,%.1f' % p for p in stem), INK))
        for k in range(1, steps + 1):
            a = math.radians(a0 + (a1 - a0) * k / steps)
            px, py = CX + R * math.cos(a), CY + R * math.sin(a)
            tang = math.degrees(a) + (90 if side > 0 else -90)
            sz = 1 - 0.35 * (k / steps)
            for inner in (-1, 1):
                ox = px + inner * 9 * math.cos(a)
                oy = py + inner * 9 * math.sin(a)
                rot = tang + inner * 28 * (-side)
                out.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" transform="rotate(%.1f %.1f %.1f)" fill="%s"/>'
                           % (ox, oy, 11 * sz, 4.2 * sz, rot, ox, oy, INK))
        # a berry pair near the foot of each branch
        a = math.radians(a0 + (a1 - a0) * 0.18)
        bx, by = CX + (R + 16) * math.cos(a), CY + (R + 16) * math.sin(a)
        out.append('<circle cx="%.1f" cy="%.1f" r="3.4" fill="%s"/>' % (bx, by, EARTH))
    return ''.join(out)


def roundel():
    """The engraved Earthrise: a dark hatched sky with stars, the Earth in Earthrise green, the Moon's horizon."""
    r = 86
    o = ['<defs>',
         '<clipPath id="rc"><circle cx="%d" cy="%d" r="%d"/></clipPath>' % (CX, CY, r),
         '<pattern id="sky" width="4" height="3.2" patternUnits="userSpaceOnUse"><rect width="4" height="3.2" fill="%s"/><rect y="2.2" width="4" height="1" fill="#2A251C"/></pattern>' % INK,
         '<pattern id="earthl" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="3" fill="#DCE7E2"/><rect y="0" width="4" height="1.3" fill="%s"/></pattern>' % EARTH,
         '<pattern id="moon" width="5" height="4" patternUnits="userSpaceOnUse"><rect width="5" height="4" fill="%s"/><rect y="3" width="5" height=".8" fill="#9C9180"/></pattern>' % IVORY,
         '</defs>',
         '<g clip-path="url(#rc)">',
         '<rect x="%d" y="%d" width="%d" height="%d" fill="url(#sky)"/>' % (CX - r, CY - r, 2 * r, 2 * r)]
    for sx, sy, sr in ((-58, -40, 1.6), (-30, -66, 1.2), (44, -58, 1.5), (62, -18, 1.1), (-66, 4, 1.2), (24, -74, 1), (-12, -48, .9), (70, 14, 1.3)):
        o.append('<circle cx="%d" cy="%d" r="%.1f" fill="%s"/>' % (CX + sx, CY + sy, sr, IVORY))
    ex, ey, er = CX + 4, CY - 16, 38
    o.append('<clipPath id="ec"><circle cx="%d" cy="%d" r="%d"/></clipPath>' % (ex, ey, er))
    o.append('<circle cx="%d" cy="%d" r="%d" fill="url(#earthl)"/>' % (ex, ey, er))
    o.append('<g clip-path="url(#ec)">')
    # land, loosely drawn (no real coastline), and two cloud bands in ivory
    o.append('<path d="M%d,%d c10,-4 20,2 18,12 c-2,8 -10,6 -8,16 c2,10 -6,18 -14,12 c-6,-5 -2,-12 -10,-16 c-7,-4 -6,-20 14,-24z" fill="%s"/>' % (ex - 16, ey - 24, EARTH))
    o.append('<path d="M%d,%d c7,-3 13,2 11,8 c-2,5 -9,5 -12,1 c-2,-3 -2,-7 1,-9z" fill="%s"/>' % (ex + 8, ey + 8, EARTH))
    o.append('<path d="M%d,%d q20,-8 40,0 q18,7 34,-2" fill="none" stroke="%s" stroke-width="3.4" stroke-linecap="round"/>' % (ex - 40, ey - 2, '#F6F0E2'))
    # the night side: a hatched shadow beyond an elliptical terminator
    o.append('<path d="M%d,%d a%d,%d 0 0 1 0,%d a%d,%d 0 0 0 0,-%d z" fill="%s" opacity=".88"/>'
             % (ex, ey - er, er, er, 2 * er, int(er * 0.35), er, 2 * er, INK))
    o.append('</g>')
    o.append('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="1.8"/>' % (ex, ey, er, EARTH))
    o.append('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width=".8" opacity=".7"/>' % (ex, ey, er + 4, '#DCE7E2'))
    # the Moon's horizon
    o.append('<circle cx="%d" cy="%d" r="300" fill="url(#moon)" stroke="%s" stroke-width="2"/>' % (CX - 40, CY + 340, INK))
    for cx_, cy_, rx, ry in ((-40, 64, 14, 4), (18, 70, 9, 3), (-70, 74, 8, 2.6), (52, 60, 11, 3.2), (0, 54, 6, 2)):
        o.append('<ellipse cx="%d" cy="%d" rx="%d" ry="%.1f" fill="none" stroke="%s" stroke-width="1.3"/>' % (CX + cx_, CY + cy_, rx, ry, INK))
    o.append('</g>')
    o.append('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="3"/>' % (CX, CY, r, INK))
    o.append('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="1"/>' % (CX, CY, r + 6, INK))
    return ''.join(o)


def ribbon():
    """A banner across the foot of the roundel: PERFECT NATIONS."""
    y = CY + 96
    w = 236
    x1, x2 = CX - w / 2, CX + w / 2
    o = []
    for s in (-1, 1):
        ex = x1 if s < 0 else x2
        o.append('<path d="M%.1f,%.1f l%d,8 l%d,10 l%d,12 l%d,0 z" fill="%s" stroke="%s" stroke-width="2" stroke-linejoin="round"/>'
                 % (ex, y - 4, 26 * s, -10 * s, 10 * s, -26 * s, '#E9DFC8', INK))
    o.append('<path d="M%.1f,%.1f Q%d,%.1f %.1f,%.1f L%.1f,%.1f Q%d,%.1f %.1f,%.1f Z" fill="%s" stroke="%s" stroke-width="2.2"/>'
             % (x1, y - 14, CX, y - 24, x2, y - 14, x2, y + 12, CX, y + 2, x1, y + 12, IVORY, INK))
    o.append('<path id="rib" d="M%.1f,%.1f Q%d,%.1f %.1f,%.1f" fill="none"/>' % (x1 + 14, y + 4, CX, y - 6, x2 - 14, y + 4))
    o.append('<text font-family="FellSC" font-size="20" letter-spacing="3" fill="%s"><textPath href="#rib" startOffset="50%%" text-anchor="middle">Perfect Nations</textPath></text>' % EARTH)
    return ''.join(o)


def word(text, x, anchor, length):
    """An ornamented Victorian word with an engraved shadow: the shadow, the outline, then the letters."""
    y = CY + 34
    common = 'font-family="Rye" font-size="92" text-anchor="%s" textLength="%d" lengthAdjust="spacingAndGlyphs"' % (anchor, length)
    return ('<text x="%d" y="%d" %s fill="url(#hatch)">%s</text>' % (x + 5, y + 5, common, text) +
            '<text x="%d" y="%d" %s fill="%s" stroke="%s" stroke-width="7" stroke-linejoin="round">%s</text>' % (x, y, common, IVORY, IVORY, text) +
            '<text x="%d" y="%d" %s fill="%s">%s</text>' % (x, y, common, INK, text))


def svg():
    rye = font(F / 'rye/files/rye-latin-400-normal.woff2')
    fsc = font(F / 'im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2')
    fit = font(F / 'im-fell-english/files/im-fell-english-latin-400-italic.woff2')
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">' % (W, H, W, H),
         '<style>@font-face{font-family:Rye;src:url(data:font/woff2;base64,%s)}'
         '@font-face{font-family:FellSC;src:url(data:font/woff2;base64,%s)}'
         '@font-face{font-family:FellIt;src:url(data:font/woff2;base64,%s)}</style>' % (rye, fsc, fit),
         '<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         '<rect width="5" height="5" fill="%s"/><rect width="2.2" height="5" fill="%s"/></pattern></defs>' % (IVORY, INK),
         '<rect width="%d" height="%d" fill="%s"/>' % (W, H, IVORY)]
    # the words
    s.append(word('STATE OF', 468, 'end', 430))
    s.append(word('NATIONS', 732, 'start', 430))
    # swashes above and below each word
    s.append(swash(40, 468, 74, up=1))
    s.append(swash(732, 1160, 74, up=1))
    s.append(swash(40, 468, 210, up=-1))
    s.append(swash(732, 1160, 210, up=-1))
    # end curls framing the title
    s.append(spiral(24, CY + 4, 16, flip=1, rot=math.pi))
    s.append(spiral(1176, CY + 4, 16, flip=-1, rot=math.pi))
    # the roundel, the wreath and the ribbon
    s.append(wreath())
    s.append(roundel())
    s.append(ribbon())
    # the motto between rules
    my = 296
    s.append('<line x1="40" y1="%d" x2="1160" y2="%d" stroke="%s" stroke-width="1.4"/>' % (my - 30, my - 30, INK))
    s.append('<text x="600" y="%d" text-anchor="middle" font-family="FellSC" font-size="25" letter-spacing="2.4" fill="%s">'
             'The Daily Briefing on how Nations finance their Future</text>' % (my, INK))
    for sx in (-1, 1):
        dx = 600 + sx * 392
        s.append('<path d="M%d,%d l8,-6 l8,6 l-8,6z" fill="%s"/>' % (dx - 8, my - 8, EARTH))
    s.append('<line x1="40" y1="%d" x2="1160" y2="%d" stroke="%s" stroke-width="1.4"/>' % (my + 14, my + 14, INK))
    s.append('<line x1="40" y1="%d" x2="1160" y2="%d" stroke="%s" stroke-width="3.2"/>' % (my + 20, my + 20, INK))
    s.append('</svg>')
    return ''.join(s)


async def render(svg_text, out):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
        await pg.set_content('<html><body style="margin:0;background:%s">%s</body></html>' % (IVORY, svg_text))
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=str(out), clip={'x': 0, 'y': 0, 'width': W, 'height': H})
        await b.close()


if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else HERE / 'masthead.png')
    t = svg()
    (out.with_suffix('.svg')).write_text(t)
    asyncio.run(render(t, out))
    print(out)
