"""Frame the raw app screens (from the app-store-screenshots branch) for the store listings, 18 Dec 2026.

Each framed screenshot keeps the exact size the store asks for: a deep teal field, a headline in ivory with one word
in the logo's gold, and the screen below with rounded corners.
  python3 tools/app_store_frames.py <raw dir with android/ iphone/ ipad/> apps/connect/store/screenshots
"""
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / 'apps' / 'connect' / 'node_modules' / '@expo-google-fonts'
HEAD = FONTS / 'barlow-condensed' / '700Bold' / 'BarlowCondensed_700Bold.ttf'
BODY = FONTS / 'barlow-semi-condensed' / '500Medium' / 'BarlowSemiCondensed_500Medium.ttf'
IVORY, GOLD = (244, 236, 216), (227, 194, 88)

# Screen file stem -> (headline, the word to set in gold, a short line under it)
CAPTIONS = {
    'deals': ('Every development deal,\nas it happens', 'deal,', 'New issuances with their term sheets'),
    'deal': ('The term sheet\nand the analysis', 'analysis', 'Read any deal in English, French or Spanish'),
    'every-deal': ('Every deal of\n195 nations', '195', 'The capital instruments registers since 2006'),
    'nations': ('Follow the nations\nyou work on', 'nations', 'Their deals and news first'),
    'nation': ('Each nation in\nits own language', 'language', 'Deals, news and the nation\u2019s community'),
    'join': ('Join the\nCommunity, free', 'free', 'Officials, bankers, investors and students'),
}


def field(w, h):
    """A radial teal field like the icon: lighter near the top centre."""
    small = Image.new('RGB', (w // 8, h // 8))
    px = small.load()
    cx, cy = small.width / 2, small.height * 0.18
    rmax = ((small.width / 2) ** 2 + (small.height * 0.82) ** 2) ** 0.5
    stops = [(0, (21, 96, 107)), (0.55, (11, 61, 69)), (1, (7, 42, 48))]
    for y in range(small.height):
        for x in range(small.width):
            t = min(1, ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 / rmax)
            for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
                if t <= t1:
                    k = (t - t0) / (t1 - t0)
                    px[x, y] = tuple(int(c0[i] + (c1[i] - c0[i]) * k) for i in range(3))
                    break
    return small.resize((w, h), Image.BICUBIC)


def wrap(draw, text, font, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=font) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def frame(raw: pathlib.Path, out: pathlib.Path, caption):
    shot = Image.open(raw).convert('RGB')
    W, H = shot.size
    canvas = field(W, H)
    d = ImageDraw.Draw(canvas)
    head_size = int(W * (0.083 if W < H * 0.8 else 0.062))
    hf = ImageFont.truetype(str(HEAD), head_size)
    bf = ImageFont.truetype(str(BODY), int(head_size * 0.42))
    title, gold_word, line = caption
    margin = int(W * 0.07)
    lines = title.split('\n')
    while max(d.textlength(ln, font=hf) for ln in lines) > W - 2 * margin:
        head_size -= 4
        hf = ImageFont.truetype(str(HEAD), head_size)
    bf = ImageFont.truetype(str(BODY), int(head_size * 0.42))
    y = int(H * 0.045)
    for ln in lines:
        x = (W - d.textlength(ln, font=hf)) / 2
        for i, word in enumerate(ln.split(' ')):
            col = GOLD if word == gold_word else IVORY
            d.text((x, y), word, font=hf, fill=col)
            x += d.textlength(word + ' ', font=hf)
        y += int(head_size * 1.02)
    y += int(head_size * 0.12)
    d.text(((W - d.textlength(line, font=bf)) / 2, y), line, font=bf, fill=(244, 236, 216, 220))
    y += int(head_size * 0.75)
    # The screen, scaled to fit what is left, with rounded corners and a soft shadow.
    room_h = H - y - int(H * 0.0)
    scale = min((W - 2 * margin) / W, room_h / H)
    sw, sh = int(W * scale), int(H * scale)
    small = shot.resize((sw, sh), Image.LANCZOS)
    r = int(sw * 0.06)
    mask = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw - 1, sh - 1 + r], r, fill=255)
    sx = (W - sw) // 2
    shadow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle([sx, y + 10, sx + sw, H + r], r, fill=140)
    shadow = shadow.filter(ImageFilter.GaussianBlur(int(W * 0.02)))
    canvas = Image.composite(Image.new('RGB', (W, H), (3, 20, 24)), canvas, shadow)
    border = Image.new('RGB', (sw + 8, sh + 8), GOLD)
    bmask = Image.new('L', (sw + 8, sh + 8), 0)
    ImageDraw.Draw(bmask).rounded_rectangle([0, 0, sw + 7, sh + 7 + r], r + 4, fill=255)
    canvas.paste(border, (sx - 4, y - 4), bmask)
    canvas.paste(small, (sx, y), mask)
    out.parent.mkdir(parents=True, exist_ok=True)
    out = out.with_suffix('.jpg')
    canvas.save(out, quality=90, subsampling=0)
    print('framed', out, canvas.size)


def main(src, dst):
    src, dst = pathlib.Path(src), pathlib.Path(dst)
    for dev in ('android', 'iphone', 'ipad'):
        for f in sorted((src / dev).glob('*.png')):
            stem = f.stem.split('-', 1)[1]
            frame(f, dst / dev / f.name, CAPTIONS[stem])


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
