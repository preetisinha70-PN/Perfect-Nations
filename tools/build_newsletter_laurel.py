"""Draw the two laurel branches that frame the corner labels of the State of Nations masthead (newsletter v4.6).

The Founder, 10 Dec 2026: "So instead of the vintage mastheads on the left and right here, should we use the laurels?
And within the laurels, just say Perfect Nations Wire, and give on the other one in the other right side, say the date
of the edition. Keep the text small."

Each branch is a PNG drawn in code (mail apps do not show SVG): a stem curving like a bracket, with paired leaves, in
Earthrise on a transparent ground, drawn at four times its display size (30 x 72 px). The right branch is the left one
mirrored. The builder sets the label between the two branches as live text, so the words stay sharp and searchable.

    python3 tools/build_newsletter_laurel.py            writes assets/newsletter/state-of-nations-laurel-left.png and -right.png
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'newsletter'
EARTH = (11, 61, 69, 255)
S = 4                         # drawn at four times the display size
W, H = 30 * S, 72 * S         # display size 30 x 72 px


def leaf(d, base, axis, length, width):
    """A pointed leaf from base along axis (a unit vector)."""
    ax, ay = axis
    px, py = -ay, ax          # perpendicular
    pts_l, pts_r = [], []
    for i in range(0, 21):
        s = length * i / 20
        w = width / 2 * math.sin(math.pi * i / 20) ** 0.9
        cx, cy = base[0] + ax * s, base[1] + ay * s
        pts_l.append((cx + px * w, cy + py * w))
        pts_r.append((cx - px * w, cy - py * w))
    d.polygon(pts_l + pts_r[::-1], fill=EARTH)


def branch():
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    span = math.radians(60)
    R = 0.45 * H / math.sin(span)
    cx, cy = 7 * S + R, H / 2

    def at(t):
        return (cx - R * math.cos(t), cy - R * math.sin(t))

    def tangent(t):           # pointing up the stem
        x, y = R * math.sin(t), -R * math.cos(t)
        n = math.hypot(x, y)
        return (x / n, y / n)

    def outward(t):
        return (-math.cos(t), -math.sin(t))

    # the stem
    pts = [at(-span + 2 * span * i / 80) for i in range(81)]
    d.line(pts, fill=EARTH, width=int(1.1 * S), joint='curve')
    # paired leaves, larger towards the base
    pairs = 7
    for k in range(pairs):
        t = -span + 0.14 + (2 * span - 0.42) * k / (pairs - 1)
        p = at(t)
        tg, out = tangent(t), outward(t)
        size = 1.0 - 0.28 * k / (pairs - 1)
        for sgn, ang in ((1, 0.62), (-1, 0.50)):
            a = ang
            ax = tg[0] * math.cos(a) + sgn * out[0] * math.sin(a)
            ay = tg[1] * math.cos(a) + sgn * out[1] * math.sin(a)
            n = math.hypot(ax, ay)
            leaf(d, p, (ax / n, ay / n), (9.5 if sgn > 0 else 8.0) * S * size, 3.6 * S * size)
    # the tip leaf
    leaf(d, at(span), tangent(span), 7.5 * S, 3.0 * S)
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    left = branch()
    left.save(OUT / 'state-of-nations-laurel-left.png', optimize=True)
    ImageOps.mirror(left).save(OUT / 'state-of-nations-laurel-right.png', optimize=True)
    print('assets/newsletter/state-of-nations-laurel-left.png and -right.png: %d x %d px (shown at %d x %d)' % (W, H, W // S, H // S))


if __name__ == '__main__':
    main()
