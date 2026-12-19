#!/usr/bin/env python3
"""Draw the turning globe at the top of State of Nations (newsletter v5.0, weekend editions v2.0), as an animated GIF.

Preeti Sinha, President and CEO, 19 Dec 2026, asked to make the newsletter design "more innovative, new-age and exciting"
and approved the draft ("Yes I like it"): a dot globe on deep Earthrise that turns once every three seconds, the land
drawn as dots from the newsletter's own land grid (data/newsletter/world-dots.json, 1.8 degrees apart), and the nations
of the edition's deals lit in coral with a pulsing ring; the lead nation's dot is larger. It adds no fact: the nations
come from the Deal Notes of the edition, their places from data/newsletter/nation-points.json (the centre of each
nation, for drawing only). Mail apps that do not play GIFs (Outlook on a laptop) show the first frame.

    python3 tools/build_newsletter_globe.py OUT.gif "Argentina" "Ethiopia" ... [--lead "Argentina"]

320 x 320 pixels, 30 frames of 130 ms (one turn in about four seconds), one shared palette of 40 colours: about 300 KB. Only Pillow is needed.
"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POINTS = ROOT / 'data/newsletter/nation-points.json'
DOTS = ROOT / 'data/newsletter/world-dots.json'
EXTRA = {'Côte d’Ivoire': [8.0, -5.5], "Côte d'Ivoire": [8.0, -5.5], 'The Bahamas': [24.25, -76.0]}
NIGHT, EARTH, PIT = (8, 42, 48), (11, 61, 69), (7, 33, 38)
CORAL, LEADC = (244, 150, 110), (250, 196, 170)
S, SS, FRAMES, MS = 320, 2, 30, 130
TILT = math.radians(-18)


def draw(nations, out, lead=()):
    from PIL import Image, ImageDraw, ImageFilter
    pts = json.loads(POINTS.read_text(encoding='utf-8'))
    pts.update(EXTRA)
    grid = json.loads(DOTS.read_text(encoding='utf-8'))
    land = []
    for i, row in enumerate(grid['rows']):
        lat = grid['top'] - i * grid['step']
        for j, ch in enumerate(row):
            if ch == '1':
                land.append((lat, -180 + j * grid['step']))
    drawn, missing, hot = [], [], []
    for n in nations:
        if n in pts:
            drawn.append(n)
            hot.append((pts[n][0], pts[n][1], n in lead))
        else:
            missing.append(n)
    R, C = 0.40 * S * SS, S * SS / 2.0
    # turn so that the lit nations face the reader at the first frame (the frame Outlook shows)
    lon0 = -sum(h[1] for h in hot) / len(hot) if hot else -20.0

    def proj(lat, lon, rot):
        la, lo = math.radians(lat), math.radians(lon + rot)
        x, y, z = math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo)
        y, z = y * math.cos(TILT) - z * math.sin(TILT), y * math.sin(TILT) + z * math.cos(TILT)
        return C + R * x, C - R * y, z

    halo = Image.new('RGB', (S * SS, S * SS), NIGHT)
    hd = ImageDraw.Draw(halo)
    for k in range(40, 0, -1):
        r = R + k * (C - R) / 40.0
        t = (40 - k) / 40.0
        hd.ellipse([C - r, C - r, C + r, C + r], fill=tuple(int(NIGHT[c] + (EARTH[c] - NIGHT[c]) * t * 0.9) for c in range(3)))
    hd.ellipse([C - R, C - R, C + R, C + R], fill=PIT)
    halo = halo.filter(ImageFilter.GaussianBlur(6 * SS))
    frames = []
    for f in range(FRAMES):
        rot = lon0 - f * 360.0 / FRAMES
        im = halo.copy()
        d = ImageDraw.Draw(im)
        for lat, lon in land:
            x, y, z = proj(lat, lon, rot)
            if z <= 0.02:
                continue
            b = 0.35 + 0.65 * z
            rr = (0.75 + 0.65 * z) * SS
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(int(60 + 120 * b), int(120 + 100 * b), int(115 + 95 * b)))
        pulse = (f % 10) / 10.0
        for lat, lon, is_lead in hot:
            x, y, z = proj(lat, lon, rot)
            if z <= 0.05:
                continue
            col = LEADC if is_lead else CORAL
            ring = ((6 if is_lead else 4) + (12 if is_lead else 9) * pulse) * SS
            a = (1 - pulse) * z
            d.ellipse([x - ring, y - ring, x + ring, y + ring], outline=tuple(int(PIT[c] + (col[c] - PIT[c]) * a) for c in range(3)),
                      width=max(1, int(1.1 * SS)))
            rr = (4.4 if is_lead else 3.2) * SS
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col)
        frames.append(im.resize((S, S), Image.LANCZOS))
    pal = frames[0].quantize(colors=40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    frames = [fr.quantize(palette=pal, dither=Image.Dither.NONE) for fr in frames]
    frames[0].save(str(out), save_all=True, append_images=frames[1:], duration=MS, loop=0, disposal=1)
    return drawn, missing


def main():
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    lead = []
    if '--lead' in a:
        i = a.index('--lead')
        lead = [a[i + 1]]
        a = a[:i] + a[i + 2:]
    drawn, missing = draw(a[1:], a[0], lead)
    print('drew %d nations%s, %d bytes' % (len(drawn), ('; no place for ' + ', '.join(missing)) if missing else '', Path(a[0]).stat().st_size))


if __name__ == '__main__':
    main()
