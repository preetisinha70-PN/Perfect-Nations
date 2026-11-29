#!/usr/bin/env python3
"""Build pages/prosperity-horizon.html: Civilization Re-Defined, The Prosperity Horizon.

The pathways are listed in data/prosperity-horizon.json. Each one points at its proof:
  "lib": an instrument id in data/capital-architecture.json (its example deal: where, year, figure, label, source, url)
  "playbook": a standard in the PLAYBOOK of tools/build_state_of_nations.py (its own primary-source proof)
so every figure on the page is the same as on the Capital Architecture and State of Nations pages. No forecasts:
the page shows only pathways already proven (Preeti Sinha, President and CEO, 29 Nov 2026).

    python3 tools/build_horizon.py
"""
import html
import importlib.util
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
SRC = ROOT / 'src' / 'prosperity-horizon.html'
OUT = ROOT / 'pages' / 'prosperity-horizon.html'
SITE = 'https://perfectnations.com'


def a(text):
    text = re.sub(r'\s+', ' ', str(text)).strip().replace("'", '’')
    return html.escape(text, quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def slug_of(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower().replace('’', '').replace("'", '')).strip('-')


def playbook():
    spec = importlib.util.spec_from_file_location('son', str(ROOT / 'tools' / 'build_state_of_nations.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.PLAYBOOK


def rays_svg(stds):
    cx, cy = 600, 300
    out = ['<svg class="hz-sun" viewBox="0 0 1200 330" role="img" aria-label="The Prosperity Horizon: seven rays, one for each standard, longer as more pathways are proven" focusable="false">',
           '<defs><linearGradient id="hzRay" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FBE7A6"/><stop offset="1" stop-color="#E3C258" stop-opacity=".35"/></linearGradient>'
           '<radialGradient id="hzDisc" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#FFF4CF"/><stop offset=".55" stop-color="#F0D68F"/><stop offset="1" stop-color="#E3C258"/></radialGradient>'
           '<radialGradient id="hzGlow" cx=".5" cy="1" r=".5"><stop offset="0" stop-color="#F0D68F" stop-opacity=".55"/><stop offset="1" stop-color="#E3C258" stop-opacity="0"/></radialGradient>'
           '<clipPath id="hzAbove"><rect x="0" y="0" width="1200" height="300"/></clipPath></defs>',
           '<ellipse class="glow" cx="600" cy="300" rx="420" ry="240" clip-path="url(#hzAbove)"/>']
    n = len(stds)
    for i, s in enumerate(stds):
        ang = math.radians(165 - i * (150 / (n - 1)))
        cnt = len(s['pathways'])
        r0, r1 = 96, 96 + 70 + 30 * cnt
        x0, y0 = cx + r0 * math.cos(ang), cy - r0 * math.sin(ang)
        x1, y1 = cx + r1 * math.cos(ang), cy - r1 * math.sin(ang)
        lx, ly = cx + (r1 + 26) * math.cos(ang), cy - (r1 + 26) * math.sin(ang)
        anchor = 'middle' if abs(math.cos(ang)) < .35 else ('end' if math.cos(ang) < 0 else 'start')
        key = slug_of(s['name'])
        out.append('<a href="#hz-%s" data-k="%s" aria-label="%s: %d pathway%s"><line class="ray" x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f"/>'
                   '<circle class="tip" cx="%.1f" cy="%.1f" r="5"/><text x="%.1f" y="%.1f" text-anchor="%s" dominant-baseline="middle">%s &#183; %d</text></a>'
                   % (key, key, a(s['name']), cnt, '' if cnt == 1 else 's', x0, y0, x1, y1, x1, y1, lx, ly, anchor, a(s['name']), cnt))
    out.append('<path class="disc" d="M520 300 A80 80 0 0 1 680 300 Z"/>')
    out.append('<line class="line" x1="0" y1="300" x2="1200" y2="300"/>')
    out.append('</svg>')
    return ''.join(out)


def main():
    hz = json.loads((DATA / 'prosperity-horizon.json').read_text(encoding='utf-8'))
    ca = json.loads((DATA / 'capital-architecture.json').read_text(encoding='utf-8'))
    lib = {i['id']: i for f in ca['index']['families'] for i in f['items']}
    pb = playbook()
    bps = {b['slug']: b for b in json.loads((DATA / 'blueprints.json').read_text(encoding='utf-8'))['open']}
    by_name = {b['name'].lower(): b for b in bps.values()}
    stds = hz['standards']
    tabs, panels, nations, n_path = [], [], set(), 0
    for si, s in enumerate(stds):
        key = slug_of(s['name'])
        cards = []
        for pi, p in enumerate(s['pathways']):
            if p.get('lib'):
                x = lib[p['lib']]
                how = p.get('how') or x.get('how') or x.get('headline')
                bp = bps.get(x.get('nation') or '') or by_name.get(x['where'].lower())
            else:
                x = pb[p['playbook']]['proof']
                how = p.get('how') or pb[p['playbook']]['ffd']
                bp = by_name.get(x['where'].lower())
            if not (x.get('where') and x.get('url', '').startswith('https://') and x.get('source')):
                sys.exit('pathway %r has no sourced proof' % p['name'])
            nations.add(x['where'])
            n_path += 1
            where = ('<a href="%s">%s</a>' % (a(bp['url']), a(x['where']))) if bp else a(x['where'])
            fig = ('<span class="f">%s</span>' % a(x['figure'])) if x.get('figure') else ''
            cards.append('<li class="hz-p"><span class="hz-pk">Pathway %02d</span><h4>%s</h4><p class="hz-how">%s</p>'
                         '<div class="hz-proof"><span class="w">Proven in %s &#183; %s</span>%s<span class="l">%s</span>'
                         '<span class="s">Source: <a href="%s" target="_blank" rel="noopener">%s</a></span></div></li>'
                         % (pi + 1, a(p['name']), a(how), where, a(x.get('year', '')), fig, a(x.get('label', '')), a(x['url']), a(x['source'])))
        if len(cards) < 3:
            cards.append('<li class="hz-open"><b>The next pathway</b>Opens when a new deal or innovation for %s is proven in a nation.</li>' % a(s['name'].lower()))
        sel = si == 0
        tabs.append('<button type="button" class="hz-tab" role="tab" id="hz-t-%s" data-k="%s" aria-controls="hz-%s" aria-selected="%s" tabindex="%d">%s<i>%d</i></button>'
                    % (key, key, key, 'true' if sel else 'false', 0 if sel else -1, a(s['name']), len(s['pathways'])))
        panels.append('<div class="hz-panel" role="tabpanel" id="hz-%s" data-k="%s" aria-labelledby="hz-t-%s"%s>'
                      '<div class="hz-ph"><h3 class="hz-std">%s</h3><p class="hz-hor">The horizon: %s</p></div><ol class="hz-paths">%s</ol></div>'
                      % (key, key, key, '' if sel else ' hidden', a(s['name']), a(s['horizon']), ''.join(cards)))
    page = SRC.read_text(encoding='utf-8')
    for slot, val in (('rays', rays_svg(stds)), ('tabs', ''.join(tabs)), ('panels', '\n'.join(panels)),
                      ('n-path', str(n_path)), ('n-nat', str(len(nations)))):
        mark = '<!--pn:%s-->' % slot
        if mark not in page:
            sys.exit('slot %s missing' % slot)
        page = page.replace(mark, val)
    if any(ord(c) > 126 for c in page):
        bad = sorted({c for c in page if ord(c) > 126})
        sys.exit('non-ASCII characters: %r' % bad[:10])
    first = re.search(r'id="(pn-[a-z0-9-]+)"', page)
    if not first or first.group(1) != 'pn-horizon':
        sys.exit('the first pn- id must be pn-horizon')
    OUT.write_text(page, encoding='utf-8')
    print('pages/prosperity-horizon.html: %d pathways, %d nations, %d characters' % (n_path, len(nations), len(page)))


if __name__ == '__main__':
    main()
