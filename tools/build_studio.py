#!/usr/bin/env python3
"""Refresh the generated blocks of the Perfect Nations Design Studio page, pages/design-studio.html
(the ReDesign Studio until v9.0, 6 Dec 2026).

The page is edited by hand, except two blocks that this script writes in place:
  GENERATED:RULE     the style of the gold line, copied from pages/home-rule.html (the line itself,
                     <div class="pn-rule">, sits before the close; since v6.2, 9 Nov 2026, it
                     replaces the painted botanical seam, the Steward-General's decision)
  GENERATED:NATIONS  the finder of the nation Design Studios, one entry per published
                     blueprint in pages/manifest.json
  GENERATED:WALL     (v10.0, 6 Dec 2026) the wall of Nation Portraits in the hero: three drifting
                     rows of the colours and flag editions (tools/nation/<slug>.json "portrait" and
                     "flag_portrait", and FLAG_EDITION in tools/build_nations.py), 300 px copies
  GENERATED:GALLERY  (v10.0) twelve nation Design Studios, each with its Nation Portrait

Run from the repository root:  python3 tools/build_studio.py
Then run tools/check_page.py on the page, raise "pn-ds" in pages/manifest.json and open a pull
request "For approval: ReDesign Studio vX.Y, [what changed]". The ReDesign Studio Steward
(skill steward-redesign-studio) runs this.
"""
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / 'pages'
PAGE = PAGES / 'design-studio.html'

def fold(text):
    """One alphabetical order across the site: letters only, accents set aside (Côte d’Ivoire with C, Türkiye with T),
    on the request of Preeti Sinha, Founder, 21 November 2026."""
    return ''.join(c for c in unicodedata.normalize('NFD', text) if not unicodedata.combining(c)).lower()



def ascii_html(text):
    """Escape for HTML and turn every non-ASCII character into a numeric entity."""
    return html.escape(text, quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def nations():
    data = json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))
    seen, out = set(), []
    for key, entry in data.get('pages', {}).items():
        if not isinstance(entry, dict) or '@' in key:
            continue
        if not entry.get('file', '').startswith('pages/blueprint-'):
            continue
        url = entry.get('url', '')
        if not url or url in seen:
            continue
        seen.add(url)
        name = re.sub(r'\s*blueprint\b.*$', '', entry.get('title', ''), flags=re.I).strip()
        out.append((name, url))
    out.sort(key=lambda p: fold(p[0]))
    return out


def nations_block():
    rows = nations()
    opts = '\n'.join('            <option value="%s">%s</option>' % (ascii_html(u), ascii_html(n)) for n, u in rows)
    return ('          <label for="ds-nation">Find a nation&#8217;s Design Studio &middot; <b>%d open</b></label>\n'
            '          <select id="ds-nation" name="nation" required>\n'
            '            <option value="">Choose your nation</option>\n%s\n'
            '          </select>' % (len(rows), opts)), len(rows)


def rule_block():
    code = (PAGES / 'home-rule.html').read_text(encoding='utf-8').strip()
    code = re.sub(r'^\s*<!--.*?-->\s*', '', code, count=1, flags=re.S)  # drop the part banner
    return code


def put(page, name, body):
    pat = re.compile(r'(<!-- GENERATED:%s\b[^>]*-->)(.*?)(<!-- /GENERATED:%s -->)' % (name, name), re.S)
    if not pat.search(page):
        sys.exit('marker GENERATED:%s not found in %s' % (name, PAGE.name))
    return pat.sub(lambda m: m.group(1) + '\n' + body + '\n' + m.group(3), page, count=1)


NATION_DIR = ROOT / 'tools' / 'nation'
# v10.0: the twelve studios of the gallery, the first six as before (Afghanistan, Barbados, Brazil, India, Kenya, Rwanda)
GALLERY = ('barbados', 'kenya', 'rwanda', 'afghanistan', 'brazil', 'india', 'albania', 'ghana', 'jamaica', 'mexico', 'morocco', 'ukraine')


def small(url):
    """The 300 px copy of a Nation Portrait in the Media Library, where the series name promises one."""
    if '/pn-portrait-' in url and url.endswith('-768x768.png'):
        return url[:-len('-768x768.png')] + '-300x300.png'
    return url


def flag_edition():
    """FLAG_EDITION and FLAG_DIR from tools/build_nations.py, read without running it."""
    import ast
    src = (ROOT / 'tools' / 'build_nations.py').read_text(encoding='utf-8')
    out = {}
    for node in ast.parse(src).body:
        if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name) and node.targets[0].id in ('FLAG_EDITION', 'FLAG_DIR'):
            out[node.targets[0].id] = ast.literal_eval(node.value)
    return out.get('FLAG_EDITION', ()), out.get('FLAG_DIR', '')


def portraits():
    """slug -> {'name', 'p' (colours, 300 px), 'f' (flag edition, 300 px)} for every nation with a Nation Portrait."""
    names = {}
    for name, url in nations():
        m = re.search(r'/blueprints/([a-z0-9-]+)/', url)
        if m:
            names[m.group(1)] = name
    flags, flag_dir = flag_edition()
    out = {}
    for path in sorted(NATION_DIR.glob('*.json')):
        slug = path.stem
        if slug not in names:
            continue
        d = json.loads(path.read_text(encoding='utf-8'))
        p = ((d.get('portrait') or {}).get('image') or '').strip()
        f = ((d.get('flag_portrait') or {}).get('image') or '').strip()
        if not f and slug in flags and flag_dir:
            f = flag_dir + 'pn-portrait-flag-' + slug + '-768x768.png'
        if p.startswith('https://') or f.startswith('https://'):
            out[slug] = {'name': names[slug], 'p': small(p) if p.startswith('https://') else '', 'f': small(f) if f.startswith('https://') else ''}
    return out


def wall_block():
    """Three rows of seven, colours and flag editions mixed, one picture for each nation; each row twice, so it drifts without a seam."""
    import random
    pics = portraits()
    rnd = random.Random(20261206)
    pool = []
    for slug in sorted(pics):
        x = pics[slug]
        pool.append(x['f'] if x['f'] and rnd.random() < 0.45 else (x['p'] or x['f']))
    rnd.shuffle(pool)
    pool = pool[:21]
    if len(pool) < 9:
        return '    <!-- too few Nation Portraits for the wall -->', 0
    rows = [pool[i::3] for i in range(3)]
    out = ['    <div class="ds-wall" aria-hidden="true"><div class="ds-wall__tilt">']
    for i, row in enumerate(rows):
        imgs = ''.join('<img src="%s" alt="" width="300" height="300" decoding="async">' % ascii_html(u) for u in row)
        out.append('      <div class="ds-wall__row ds-wall__row--%d"><div class="ds-wall__run">%s%s</div></div>' % (i + 1, imgs, imgs))
    out.append('    </div></div>')
    return '\n'.join(out), len(pool)


def gallery_block():
    """Twelve nation Design Studios, each with its Nation Portrait; the links go to the studio for Co-Designers (the page's script)."""
    pics = portraits()
    out = []
    for slug in GALLERY:
        x = pics.get(slug)
        if not x or not (x['p'] or x['f']):
            continue
        out.append('          <a class="ds-card" href="https://perfectnations.com/blueprints/%s/#bp-dataroom" data-n="%s"><img src="%s" alt="" width="300" height="300" loading="lazy" decoding="async">'
                   '<span><b>Perfect %s</b> Design Studio</span></a>' % (slug, slug, ascii_html(x['p'] or x['f']), ascii_html(x['name'])))
    return '\n'.join(out), len(out)


def main():
    page = PAGE.read_text(encoding='utf-8')
    block, count = nations_block()
    page = put(page, 'NATIONS', block)
    wall, nwall = wall_block()
    page = put(page, 'WALL', wall)
    gal, ngal = gallery_block()
    page = put(page, 'GALLERY', gal)
    page = put(page, 'RULE', rule_block())
    first = re.search(r'\bid\s*=\s*["\'](pn-[a-z0-9-]+)["\']', page, re.I)
    if not first or first.group(1) != 'pn-ds':
        sys.exit('the first pn- id must be pn-ds, found %s' % (first.group(1) if first else None))
    bad = [(i, c) for i, c in enumerate(page) if ord(c) > 126]
    if bad:
        sys.exit('non-ASCII characters in the page: %r' % bad[:5])
    PAGE.write_text(page, encoding='utf-8')
    print('pages/design-studio.html', len(page), 'characters,', count, 'nation Studios,', nwall, 'portraits on the wall,', ngal, 'in the gallery')


if __name__ == '__main__':
    main()
