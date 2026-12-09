#!/usr/bin/env python3
"""Draw the map of State of Nations: where the day's capital went (newsletter v3.0).

Asked by Preeti Sinha, Founder, 7 Dec 2026: "Show name the best most interesting version of the newsletter to make it
the best newsletter in the world". Each issue opens At a Glance with a dot map of the world in Earthrise, the nations of
the day's deals marked in gold, the Deal of the Day ringed. It adds no fact: the nations come from the Deal Notes of the
issue, the places from data/newsletter/nation-points.json (the centre of each nation, for drawing only) and the land
from data/newsletter/world-dots.json (a grid of land and sea, 1.8 degrees apart).

    python3 tools/build_newsletter_map.py OUT.png "El Salvador" "Bangladesh" ... [--lead "El Salvador"]
    python3 tools/build_newsletter_map.py --seed      (once: write the two data files; needs countryinfo and global-land-mask)

The picture is 1160 x 540 pixels, shown at 580 x 270 in the email. Labels are Barlow Condensed (SIL Open Font License,
assets/newsletter/fonts). Only Pillow is needed to draw.
"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POINTS = ROOT / 'data/newsletter/nation-points.json'
DOTS = ROOT / 'data/newsletter/world-dots.json'
FONT = str(ROOT / 'assets/newsletter/fonts') + '/BarlowCondensed-%d.ttf'
W, H = 1160, 540
LAT_TOP, LAT_BOTTOM = 78.0, -56.0
STEP = 1.8
EARTH, DEEP, GOLD, IVORY = (11, 61, 69), (8, 42, 48), (227, 194, 88), (244, 236, 216)
# v4.5 (9 Dec 2026): the map can be drawn on the State of Nations newsprint, under the vintage masthead
PAPER, INK, MONEY, CARD = (246, 240, 226), (20, 17, 12), (126, 90, 12), (255, 252, 244)
EXTRA = {'Côte d’Ivoire': [8.0, -5.5], "Côte d'Ivoire": [8.0, -5.5]}


def seed():
    from countryinfo import CountryInfo
    from global_land_mask import globe
    names = []
    for f in sorted((ROOT / 'tools/nation').glob('*.json')):
        names.append(json.loads(f.read_text(encoding='utf-8')).get('name') or f.stem)
    for x in json.loads((ROOT / 'data/state-of-nations.json').read_text(encoding='utf-8'))['deals']:
        if x.get('nation') and x['nation'] not in names:
            names.append(x['nation'])
    pts = {}
    for n in names:
        try:
            ll = CountryInfo(n).latlng()
            pts[n] = [round(ll[0], 2), round(ll[1], 2)]
        except Exception:
            pass
    pts.update(EXTRA)
    POINTS.parent.mkdir(parents=True, exist_ok=True)
    POINTS.write_text(json.dumps(dict(sorted(pts.items())), ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    rows = []
    lat = LAT_TOP
    while lat >= LAT_BOTTOM:
        row, lon = [], -180.0 + STEP / 2
        while lon < 180:
            row.append('1' if globe.is_land(lat, lon) else '0')
            lon += STEP
        rows.append(''.join(row))
        lat -= STEP
    DOTS.write_text(json.dumps({'about': 'Land (1) and sea (0) for the State of Nations map, %.1f degrees apart, from %.0fN to %.0fS, '
                                         'west to east from 180W; drawn from the global-land-mask package.' % (STEP, LAT_TOP, -LAT_BOTTOM),
                                'step': STEP, 'top': LAT_TOP, 'rows': rows}, indent=0) + '\n', encoding='utf-8')
    print('%d nations, %d rows of %d' % (len(pts), len(rows), len(rows[0])))


def xy(lat, lon):
    return (lon + 180.0) / 360.0 * W, (LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM) * H


def draw(nations, out, lead=(), paper=False):
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    pts = json.loads(POINTS.read_text(encoding='utf-8'))
    grid = json.loads(DOTS.read_text(encoding='utf-8'))
    # paper=True: ink dots on the newsprint, gold marks with deep-gold edges, ink labels on card (v4.5)
    line, land, edge, plate = (INK, INK, MONEY, CARD) if paper else (IVORY, IVORY, IVORY, DEEP)
    name_ink, lead_ink = (INK, MONEY) if paper else (IVORY, GOLD)
    img = Image.new('RGB', (W, H), PAPER if paper else EARTH)
    if not paper:
        # a soft vertical fall from Earthrise to Earthrise Depth
        px = img.load()
        for y in range(H):
            t = y / (H - 1)
            c = tuple(int(EARTH[i] + (DEEP[i] - EARTH[i]) * t) for i in range(3))
            for x in range(W):
                px[x, y] = c
    d = ImageDraw.Draw(img, 'RGBA')
    # the graticule: the equator and the tropics, very faint
    for lat in (23.44, 0, -23.44):
        y = xy(lat, 0)[1]
        for x in range(0, W, 10):
            d.line([(x, y), (x + 4, y)], fill=line + ((28 if lat else 40) if not paper else (22 if lat else 34),), width=1)
    # the land, as dots
    step, top = grid['step'], grid['top']
    for r, row in enumerate(grid['rows']):
        lat = top - r * step
        for c, v in enumerate(row):
            if v == '1':
                x, y = xy(lat, -180 + step / 2 + c * step)
                d.ellipse([x - 2.3, y - 2.3, x + 2.3, y + 2.3], fill=land + ((64 if not paper else 46),))
    # the glow of the day's nations
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    marks = []
    for n in nations:
        if n not in pts:
            continue
        x, y = xy(*pts[n])
        r = 30 if n in lead else 20
        g.ellipse([x - r, y - r, x + r, y + r], fill=GOLD + (120 if n in lead else 90,))
        marks.append((n, x, y))
    glow = glow.filter(ImageFilter.GaussianBlur(12))
    img.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(img, 'RGBA')
    for n, x, y in marks:
        if n in lead:
            for rr, a in ((17, 255), (24, 150)):
                d.ellipse([x - rr, y - rr, x + rr, y + rr], outline=(MONEY if paper else GOLD) + (a,), width=3 if rr == 17 else 2)
        d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=GOLD, outline=edge, width=2)
    # the labels: each beside its dot, on the first side where it fits
    f_lead = ImageFont.truetype(FONT % 700, 30)
    f_name = ImageFont.truetype(FONT % 600, 25)
    taken = [(x - 10, y - 10, x + 10, y + 10) for _, x, y in marks]
    hit = lambda a, b: not (a[2] < b[0] or a[0] > b[2] or a[3] < b[1] or a[1] > b[3])
    order = sorted(marks, key=lambda m: (m[0] not in lead, m[2]))
    for n, x, y in order:
        f = f_lead if n in lead else f_name
        text = n.upper()
        sp = 1.5
        tw = sum(f.getlength(ch) for ch in text) + sp * (len(text) - 1)
        th = f.size
        for dx, dy in ((16, -th / 2 - 3), (-16 - tw, -th / 2 - 3), (-tw / 2, -th - 18), (-tw / 2, 14),
                       (16, -th - 8), (16, 6), (-16 - tw, -th - 8), (-16 - tw, 6)):
            box = (x + dx - 6, y + dy - 2, x + dx + tw + 6, y + dy + th + 6)
            if box[0] < 4 or box[2] > W - 4 or box[1] < 4 or box[3] > H - 4:
                continue
            if any(hit(box, t) for t in taken):
                continue
            taken.append(box)
            d.rounded_rectangle(box, radius=6, fill=plate + (215 if paper else 200,))
            cx = x + dx
            for ch in text:
                d.text((cx, y + dy), ch, font=f, fill=lead_ink if n in lead else name_ink)
                cx += f.getlength(ch) + sp
            break
    # a gold fillet inside the edge, as on the State of Nations page
    d.rectangle([6, 6, W - 7, H - 7], outline=GOLD + (150,), width=2)
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)
    return [m[0] for m in marks], [n for n in nations if n not in pts]


def main():
    a = sys.argv[1:]
    if a[:1] == ['--seed']:
        return seed()
    if not a:
        sys.exit(__doc__)
    lead = []
    if '--lead' in a:
        i = a.index('--lead')
        lead = [a[i + 1]]
        a = a[:i] + a[i + 2:]
    drawn, missing = draw(a[1:], a[0], lead)
    print('drew %d nations%s' % (len(drawn), ('; no place for ' + ', '.join(missing)) if missing else ''))


if __name__ == '__main__':
    main()
