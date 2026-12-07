#!/usr/bin/env python3
"""Draw the ornate cartouche for the ears of State of Nations (v2.3).

Two pieces frame each ear like the boxed ears of a Victorian broadsheet:
  ear-top    a double Earthrise rule with rosettes at the corners, corner stems that hang down and roll into
             curls, and a crest of acanthus scrollwork rising to a palmette over an Earthrise diamond
  ear-bottom the same rule and rosettes with stems that rise and curl, and a pendant of scrollwork hanging
             from the centre to a gold-dotted finial
Ink scrollwork, Earthrise frame, a touch of gold in the rosettes and the centre. Rendered at 2x to PNG with
Playwright.  Usage: python3 tools/build_newsletter_ears.py <outdir>"""
import asyncio
import math
import sys
from pathlib import Path

INK, EARTH, GOLD = '#14110C', '#0B3D45', '#C9A13F'
W = 300  # css px wide; rendered at 2x
# the frame's two lines stand at the very sides of each piece so that the ear's 3px double border, drawn by
# the email at the edges of the same cell, carries them on at any width
OUT, INN, LW = 0.65, 3.35, 1.25
CORNER = 17  # the rosettes sit on the rule 17 of 300 in from each side


def spiral(x, y, s, flip=1, turns=1.5, rot=0.0, wmax=2.6, fill=INK):
    """A tapered curl that winds in to a point."""
    po, pi = [], []
    n = 56
    for k in range(n + 1):
        t = k / n * turns * 2 * math.pi
        r = s * math.exp(-0.34 * t)
        w = max(0.45, wmax * math.exp(-0.34 * t))
        a = t + rot
        px, py = x + flip * r * math.cos(a), y + r * math.sin(a)
        nx, ny = flip * math.cos(a), math.sin(a)
        po.append((px + nx * w / 2, py + ny * w / 2))
        pi.append((px - nx * w / 2, py - ny * w / 2))
    d = 'M' + ' L'.join('%.2f,%.2f' % p for p in po) + ' L' + ' L'.join('%.2f,%.2f' % p for p in reversed(pi)) + 'Z'
    return '<path d="%s" fill="%s"/>' % (d, fill)


def leaf(x, y, ang, L=11, w=4.2, fill=INK, vein=False):
    """A teardrop leaf from (x, y) pointing at angle ang (degrees)."""
    s = ('<path d="M0,0 C%.1f,%.1f %.1f,%.1f %.1f,0 C%.1f,%.1f %.1f,%.1f 0,0Z" fill="%s"/>'
         % (L * .3, -w, L * .8, -w, L, L * .8, w, L * .3, w, fill))
    if vein:
        s += '<line x1="%.1f" y1="0" x2="%.1f" y2="0" stroke="#F6F0E2" stroke-width=".7"/>' % (L * .18, L * .78)
    return '<g transform="translate(%.1f %.1f) rotate(%.1f)">%s</g>' % (x, y, ang, s)


def stroke(d, w=2.2, colour=INK):
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%.1f" stroke-linecap="round"/>' % (d, colour, w)


def rosette(x, y, r=5.2):
    o = []
    for k in range(8):
        o.append(leaf(x, y, k * 45 + 22.5, L=r, w=r * .42, fill=EARTH))
    o.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" stroke="%s" stroke-width=".8"/>' % (x, y, r * .38, GOLD, EARTH))
    return ''.join(o)


def diamond(x, y, s=6.5, dot=True):
    o = '<path d="M%.1f,%.1f l%.1f,%.1f l%.1f,%.1f l%.1f,%.1f z" fill="%s"/>' % (x - s, y, s, -s, s, s, -s, s, EARTH)
    if dot:
        o += '<circle cx="%.1f" cy="%.1f" r="1.7" fill="%s"/>' % (x, y, GOLD)
    return o


def palmette(x, y, up=1, n=7, L=17):
    """A fan of leaves rising from (x, y): the anthemion at the head of the crest."""
    o = []
    for k in range(n):
        a = -90 * up + (k - (n - 1) / 2) * (110 / (n - 1))
        ln = L * (1 - 0.13 * abs(k - (n - 1) / 2))
        o.append(leaf(x, y, a, L=ln, w=ln * .26, vein=(k == (n - 1) // 2)))
    return ''.join(o)


def acanthus_arm(cx, y, side, rise=1, k=1.0):
    """One arm of the crest: from the centre a sweeping C-scroll rolls out and up into a curl, a counter
    S-scroll curls back below it, and leaves sprout along the sweep. side -1 left, 1 right; rise 1 up, -1 down."""
    s, r = side, rise
    o = []
    x0, y0 = cx + s * 5 * k, y
    x3, y3 = cx + s * 48 * k, y - r * 15 * k
    o.append(stroke('M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f'
                    % (x0, y0, cx + s * 20 * k, y + r * 3 * k, cx + s * 35 * k, y - r * 22 * k, x3, y3), 2.5 * min(1, k + .2)))
    o.append(spiral(x3 - s * 1, y3 + r * 6.8 * k, 7.2 * k, flip=-s, rot=(math.pi / 2) * (-r), turns=1.45, wmax=2.6 * min(1, k + .2)))
    # the counter-curl, lower and outward
    x4, y4 = cx + s * 22 * k, y - r * 1 * k
    o.append(stroke('M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f'
                    % (x4, y4, x4 + s * 4 * k, y4 - r * 10 * k, x4 + s * 14 * k, y4 - r * 12 * k, x4 + s * 16 * k, y4 - r * 6 * k), 1.6))
    o.append(spiral(x4 + s * 13 * k, y4 - r * 3 * k, 4.3 * k, flip=s, rot=(math.pi / 2) * r, turns=1.35, wmax=1.8))
    # an outer tendril that runs on past the curl and ends in a small curl and a bud
    x5, y5 = x3 + s * 2 * k, y3 + r * 13 * k
    o.append(stroke('M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f'
                    % (x5, y5, x5 + s * 8 * k, y5 + r * 3 * k, x5 + s * 18 * k, y5 - r * 2 * k, x5 + s * 22 * k, y5 - r * 8 * k), 1.3))
    o.append(spiral(x5 + s * 21 * k, y5 - r * 11.5 * k, 3.4 * k, flip=-s, rot=(math.pi / 2) * (-r), turns=1.3, wmax=1.4))
    o.append(leaf(x5 + s * 10 * k, y5 + r * 1 * k, (90 + 30 * s) * r if r > 0 else (-90 - 30 * s), L=7 * k + 2, w=2.6))
    # leaves along the sweep
    o.append(leaf(cx + s * 30 * k, y - r * 10 * k, (-60 if r > 0 else 60) * (1 if s > 0 else -1) + (0 if s > 0 else 180), L=12 * k + 2, w=4, vein=True))
    o.append(leaf(cx + s * 14 * k, y - r * 1.5 * k, (-115 if r > 0 else 115) * (1 if s > 0 else -1) + (0 if s > 0 else 180), L=9 * k + 2, w=3.2))
    o.append(leaf(cx + s * 40 * k, y - r * 3 * k, (25 if r > 0 else -25) * (1 if s > 0 else -1) + (0 if s > 0 else 180), L=8 * k + 2, w=2.8))
    return ''.join(o)


def frame(base, h, down=1, r=7.0):
    """The double line of the cartouche: it runs along the rule and turns at rounded corners to the side edges
    of the piece, where the ear's own 3px double border takes it on. down=1 for the top piece (the sides run
    down from the rule to the bottom edge), -1 for the bottom piece (they rise to the top edge)."""
    o = []
    end = h if down > 0 else 0
    for x0, dy in ((OUT, -1.9 * down), (INN, 1.9 * down)):
        y0 = base + dy
        rr = r if x0 == OUT else r - (INN - OUT)
        sweep = 1 if down > 0 else 0
        d = ('M%.2f,%.2f V%.2f A%.2f,%.2f 0 0 %d %.2f,%.2f H%.2f A%.2f,%.2f 0 0 %d %.2f,%.2f V%.2f'
             % (x0, end, y0 + down * rr, rr, rr, sweep, x0 + rr, y0, W - x0 - rr, rr, rr, sweep, W - x0, y0 + down * rr, end))
        o.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f"/>' % (d, EARTH, LW))
    return ''.join(o)


def beads(y, x1, x2, step=7, r=.95):
    o, x = [], x1
    while x <= x2 + .1:
        o.append('<circle cx="%.1f" cy="%.1f" r="%.2f" fill="%s"/>' % (x, y, r, INK))
        x += step
    return ''.join(o)


def corner(x, y, side, down=1):
    """The corner ornament: a rosette on the rule near the turn, with a leafed curl springing out of it away
    from the text and a small leaf turned in toward it."""
    s, d = side, down
    o = []
    o.append(leaf(x + s * 4, y + d * 8, (0 if s > 0 else 180) + (35 * d if s > 0 else -35 * d), L=8, w=2.8))
    o.append(stroke('M%.1f,%.1f C%.1f,%.1f %.1f,%.1f %.1f,%.1f'
                    % (x + s * 3, y - d * 4, x + s * 6, y - d * 12, x + s * 15, y - d * 14, x + s * 19, y - d * 9), 1.5))
    o.append(spiral(x + s * 16.5, y - d * 7, 3.6, flip=s, rot=-(math.pi / 2) * d, turns=1.3, wmax=1.6))
    o.append(leaf(x + s * 8, y - d * 11, (-40 * d if s > 0 else 180 + 40 * d), L=9, w=3))
    o.append(rosette(x, y))
    return ''.join(o)


def top(h=58):
    cx = W / 2
    base = 38
    o = [frame(base, h, down=1), beads(base + 6.5, 40, 104), beads(base + 6.5, W - 104, W - 40)]
    # the crest: three pairs of acanthus arms, largest at the centre
    for side in (-1, 1):
        o.append(acanthus_arm(cx + side * 96, base - 3, side, 1, k=0.6))
        o.append(acanthus_arm(cx + side * 50, base - 3, side, 1, k=0.82))
        o.append(acanthus_arm(cx, base - 5, side, 1, k=1.12))
    o.append(palmette(cx, base - 12, up=1, n=7, L=19))
    o.append(diamond(cx, base - 5, 7))
    o.append(corner(CORNER, base, 1, down=1))
    o.append(corner(W - CORNER, base, -1, down=1))
    return h, ''.join(o)


def bottom(h=48):
    cx = W / 2
    base = 18
    o = [frame(base, h, down=-1), beads(base - 6.5, 40, 104), beads(base - 6.5, W - 104, W - 40)]
    for side in (-1, 1):
        o.append(acanthus_arm(cx + side * 54, base + 3, side, -1, k=0.62))
        o.append(acanthus_arm(cx, base + 5, side, -1, k=0.9))
    o.append(palmette(cx, base + 10, up=-1, n=5, L=13))
    o.append(diamond(cx, base + 5, 6.5))
    # the finial: a teardrop and a gold dot below the pendant
    o.append(leaf(cx, base + 24, 90, L=9, w=3.4, fill=EARTH))
    o.append('<circle cx="%.1f" cy="%.1f" r="1.8" fill="%s"/>' % (cx, base + 36, GOLD))
    o.append(corner(CORNER, base, 1, down=-1))
    o.append(corner(W - CORNER, base, -1, down=-1))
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
