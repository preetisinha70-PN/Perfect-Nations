#!/usr/bin/env python3
"""Build perfectstates.com: the development finance platform for America's fifty states.

Perfect States v1.0 (Preeti Sinha, President and CEO, 2 Dec 2026): the US-state work moves from
perfectnations.com/perfect-states/ to its own site, perfectstates.com (perfectstates.org leads to it).

Run from the repository root:
  python3 tools/perfect_states/build_site.py            writes sites/perfect-states/
  python3 tools/perfect_states/build_site.py --check    builds, then checks links, ASCII and scripts

The site is static: one folder that any web host serves as it is (Hostinger: public_html).
  index.html               the fifty states (from pages/us-states.html, built by tools/build_us_states.py)
  <slug>/index.html        each open state blueprint (from pages/us-<slug>.html, built by tools/build_us_state.py)
  about/index.html         what Perfect States is and how it works
  404.html, robots.txt, sitemap.xml, .htaccess

Nothing here is written by hand into the state pages: the Perfect Nations builds stay the one source of every
figure and word, and this script only frames them for perfectstates.com:
  - a Perfect States header and footer around each page, with the logo drawn from the logo kit;
  - every perfectnations.com/perfect-states/... address becomes a perfectstates.com address;
  - the hero of the fifty states carries the tagline and speaks of state balance sheets, public assets and
    infrastructure (US states are not sovereign: no sovereign language);
  - an open state is any pn-us-<slug> key in pages/manifest.json, as on Perfect Nations.
Contact still goes to perfectnations.com/contact/ until perfectstates.com has its own form.
"""
import argparse
import datetime
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
PAGES = ROOT / 'pages'
HERE = Path(__file__).resolve().parent
OUT = ROOT / 'sites' / 'perfect-states'
SITE = 'https://perfectstates.com'
VERSION = '1.0'
TAGLINE = 'The development finance platform for America&rsquo;s fifty states'
TAGLINE_TEXT = "The development finance platform for America's fifty states"


def manifest():
    return json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))['pages']


def open_states(man):
    return sorted(k[6:] for k in man if k.startswith('pn-us-') and (PAGES / ('us-%s.html' % k[6:])).exists())


def logo_defs():
    """The cup, laurels and seven stars of the logo kit, renamed psk- so they never meet a page's own ids."""
    src = (PAGES / 'home-logo-kit.html').read_text(encoding='utf-8')
    parts = []
    for pat in [r'<path id="pnk-cl"[^>]*/>'] + [r'<path id="pnk-s%d"[^>]*/>' % i for i in range(7)]:
        m = re.search(pat, src, re.S)
        if not m:
            sys.exit('not found in pages/home-logo-kit.html: %s' % pat)
        parts.append(m.group(0).replace('id="pnk-', 'id="psk-', 1))
    return ('<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;'
            'overflow:hidden"><defs>%s</defs></svg>' % ''.join(parts))


MARK = ('<svg class="ps-mark" viewBox="12 12 488 488" aria-hidden="true" focusable="false"><g fill="#E3C258">'
        '<use href="#psk-cl"/>' + ''.join('<use href="#psk-s%d"/>' % i for i in range(7)) + '</g></svg>')


def frame_links(s):
    """perfectnations.com/perfect-states/... becomes perfectstates.com/... (relative, so previews work too).
    The build banner of the Perfect Nations page (its internal notes) is left out of the public site."""
    s = re.sub(r'\A\s*<!-- =+.*?=+ -->\s*', '', s, count=1, flags=re.S)
    s = s.replace('https://perfectnations.com/perfect-states/', '/')
    s = s.replace('https://perfectnations.org/perfect-states/', '/')
    return s


def hub(man):
    s = (PAGES / 'us-states.html').read_text(encoding='utf-8')
    s = frame_links(s)
    swaps = [
        ('<p class="pnus-eb">Perfect Nations&reg; &middot; The 50 States</p>',
         '<p class="pnus-eb">The fifty states &middot; Every figure sourced</p>'),
        ('<h1 class="pnus-h1" id="pnus-h1">Perfect States</h1>',
         '<h1 class="pnus-h1" id="pnus-h1">Perfect States</h1>\n      <p class="ps-tag">%s.</p>' % TAGLINE),
        ('<p class="pnus-lead">Perfect Nations also works across the United States. For every one of the 50 states: what it owns, '
         'what it costs to secure seven basic standards of living for every resident, and the capital that makes it happen.</p>',
         '<p class="pnus-lead">Helping the states finance a decent life for every resident. For each of the fifty states: '
         'its balance sheet and public assets, what it costs to secure seven basic standards of living, and the capital, '
         'from municipal bonds to infrastructure finance, that closes the gap.</p>'),
        ('<a class="pnus-btn pnus-btn--line" href="https://perfectnations.com/blueprints/">Blueprints of Nations</a>',
         '<a class="pnus-btn pnus-btn--line" href="https://perfectnations.com/">Perfect Nations</a>'),
        # an open state is a pn-us-<slug> key in the manifest; on perfectstates.com it opens at /<slug>/
        ("/^https:\\/\\/perfectnations\\.(?:org|com)\\//.test(p[k].url || '')) { live[hit[1]] = p[k].url; }",
         "/^https:\\/\\/perfectnations\\.(?:org|com)\\//.test(p[k].url || '')) { live[hit[1]] = '/' + hit[1] + '/'; }"),
    ]
    for a, b in swaps:
        if a not in s:
            sys.exit('pages/us-states.html has changed; update the swap for:\n  %s' % a[:120])
        s = s.replace(a, b, 1)
    return s


def state(slug):
    s = (PAGES / ('us-%s.html' % slug)).read_text(encoding='utf-8')
    s = frame_links(s)
    # US states are not sovereign: the Permanent Fund is the State of Alaska's own wealth fund.
    s = s.replace('The largest sovereign wealth fund in the United States', 'The largest state-owned wealth fund in the United States')
    # on perfectstates.com the work is signed Perfect States, a platform of Perfect Nations
    for a, b in BRAND:
        s = s.replace(a, b)
    return s


BRAND = [
    ('What Perfect Nations advises', 'What Perfect States advises'),
    ('Perfect Nations counts what', 'Perfect States counts what'),
    ('Perfect Nations is vendor-neutral', 'Perfect States is vendor-neutral'),
    ('Perfect Nations Intelligence', 'Perfect States Intelligence'),
    ('Perfect Nations&reg; is an independent', 'Perfect States, a platform of Perfect Nations&reg;, is an independent'),
]


def state_meta(slug):
    d = json.loads((ROOT / 'data' / 'us' / 'states' / ('%s.json' % slug)).read_text(encoding='utf-8'))
    names = {x['slug']: x['name'] for x in json.loads((ROOT / 'data' / 'us-states.json').read_text(encoding='utf-8'))['states']}
    return names.get(slug, slug.replace('-', ' ').title()), d


def header(active, man):
    opens = open_states(man)
    names = {x['slug']: x['name'] for x in json.loads((ROOT / 'data' / 'us-states.json').read_text(encoding='utf-8'))['states']}
    items = ''.join('<li><a href="/%s/"%s>%s</a></li>' % (s, ' aria-current="page"' if active == s else '', html.escape(names.get(s, s)))
                    for s in opens)
    cur = lambda k: ' aria-current="page"' if active == k else ''
    return '''<header class="ps-hd">
  <div class="ps-hd__in">
    <a class="ps-brand" href="/" aria-label="Perfect States, home">%s<span class="ps-word"><b>Perfect States</b><small>A Perfect Nations platform</small></span></a>
    <button class="ps-burger" type="button" aria-expanded="false" aria-controls="ps-nav"><span></span><span></span><span></span><i class="ps-vh">Menu</i></button>
    <nav class="ps-nav" id="ps-nav" aria-label="Main">
      <ul>
        <li><a href="/"%s>The fifty states</a></li>
        <li class="ps-has"><button type="button" class="ps-dd" aria-expanded="false">State blueprints</button><ul class="ps-sub">%s</ul></li>
        <li><a href="/about/"%s>About</a></li>
        <li><a class="ps-cta" href="https://perfectnations.com/contact/?about=blueprint&amp;country=United%%20States">Contact</a></li>
      </ul>
    </nav>
  </div>
</header>''' % (MARK, cur('home'), items, cur('about'))


def footer():
    year = datetime.date.today().year
    return '''<footer class="ps-ft">
  <div class="ps-ft__in">
    <div class="ps-ft__brand"><a class="ps-brand" href="/">%s<span class="ps-word"><b>Perfect States</b><small>%s</small></span></a></div>
    <ul class="ps-ft__links">
      <li><a href="/">The fifty states</a></li>
      <li><a href="/about/">About</a></li>
      <li><a href="https://perfectnations.com/contact/?about=blueprint&amp;country=United%%20States">Contact</a></li>
      <li><a href="https://perfectnations.com/">Perfect Nations</a></li>
    </ul>
    <p class="ps-ft__small">Perfect States is a platform of Perfect Nations&reg;. Every figure is sourced to a primary publisher and dated. &copy; %d Perfect Nations.</p>
  </div>
</footer>''' % (MARK, TAGLINE, year)


def page(title, desc, path, body, active, man):
    css = (HERE / 'site.css').read_text(encoding='utf-8')
    js = (HERE / 'site.js').read_text(encoding='utf-8')
    url = SITE + path
    return '''<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%(title)s</title>
<meta name="description" content="%(desc)s">
<link rel="canonical" href="%(url)s">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Perfect States">
<meta property="og:title" content="%(title)s">
<meta property="og:description" content="%(desc)s">
<meta property="og:url" content="%(url)s">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#0B3D45">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&amp;family=Barlow+Semi+Condensed:wght@400;500;600&amp;display=swap">
<style>
%(css)s
</style>
</head>
<body>
%(defs)s
<a class="ps-skip" href="#ps-main">Skip to the content</a>
%(header)s
<main id="ps-main">
%(body)s
</main>
%(footer)s
<script>
%(js)s
</script>
</body>
</html>
''' % dict(title=title, desc=desc, url=url, css=css, js=js, defs=logo_defs(), header=header(active, man), body=body, footer=footer())


def about():
    return (HERE / 'about.html').read_text(encoding='utf-8').replace('<!--ps:tagline-->', TAGLINE)


def not_found():
    return '''<section class="ps-plain"><div class="ps-plain__in">
<p class="ps-eb">Page not found</p>
<h1>This page is not here.</h1>
<p>The address may have changed when the state blueprints moved to Perfect States.</p>
<p><a class="ps-btn" href="/">See the fifty states</a></p>
</div></section>'''


def favicon():
    src = (PAGES / 'home-logo-kit.html').read_text(encoding='utf-8')
    cl = re.search(r'<path id="pnk-cl"[^>]*/>', src).group(0).replace(' id="pnk-cl"', '')
    stars = ''.join(re.search(r'<path id="pnk-s%d"[^>]*/>' % i, src).group(0).replace(' id="pnk-s%d"' % i, '') for i in range(7))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#0B3D45"/>'
            '<g fill="#E3C258" transform="translate(40 40) scale(.84)">%s%s</g></svg>\n' % (cl, stars))


def build():
    man = manifest()
    opens = open_states(man)
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / 'assets').mkdir(parents=True)
    w = lambda rel, text: ((OUT / rel).parent.mkdir(parents=True, exist_ok=True), (OUT / rel).write_text(text, encoding='utf-8'))

    w('index.html', page('Perfect States: %s' % TAGLINE_TEXT,
                         'Perfect States helps America\'s fifty states finance seven basic standards of living for every resident: '
                         'state balance sheets, public assets, infrastructure and the capital that closes the gap.',
                         '/', hub(man), 'home', man))
    for slug in opens:
        name, d = state_meta(slug)
        w('%s/index.html' % slug, page('Perfect %s: the state blueprint | Perfect States' % name,
                                       'Perfect %s: what the State owns, what seven basic standards of living cost for every resident, '
                                       'and the capital that closes the gap. Every figure sourced.' % name,
                                       '/%s/' % slug, state(slug), slug, man))
    w('about/index.html', page('About Perfect States', 'Perfect States is %s: a Perfect Nations platform for state balance sheets, '
                               'public assets and infrastructure finance.' % TAGLINE_TEXT.lower().replace('the ', 'the ', 1),
                               '/about/', about(), 'about', man))
    w('404.html', page('Page not found | Perfect States', 'This page is not on Perfect States.', '/404.html', not_found(), '', man))
    w('assets/favicon.svg', favicon())
    w('robots.txt', 'User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n' % SITE)
    today = datetime.date.today().isoformat()
    locs = ['/', '/about/'] + ['/%s/' % s for s in opens]
    w('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n'
      % ''.join('  <url><loc>%s%s</loc><lastmod>%s</lastmod></url>\n' % (SITE, l, today) for l in locs))
    shutil.copy(HERE / 'htaccess', OUT / '.htaccess')
    print('wrote %s: home, about, 404 and %d state blueprints (%s)' % (OUT.relative_to(ROOT), len(opens), ', '.join(opens)))
    return opens


def check(opens):
    bad = 0
    for f in sorted(OUT.rglob('*.html')):
        t = f.read_text(encoding='utf-8')
        rel = f.relative_to(OUT)
        if 'perfectnations.com/perfect-states' in t or 'perfectnations.org/perfect-states' in t:
            print('%s: still links to perfectnations.com/perfect-states' % rel); bad += 1
        if re.search(r'\bsovereign', t, re.I):
            print('%s: says sovereign' % rel); bad += 1
        for m in re.finditer(r'href="(/[^"#?]*)', t):
            p = m.group(1)
            target = OUT / p.lstrip('/')
            if p.endswith('/'):
                target = target / 'index.html'
            if not target.exists():
                print('%s: broken link %s' % (rel, p)); bad += 1
        for i, js in enumerate(re.findall(r'<script>(.*?)</script>', t, re.S)):
            tmp = Path('/tmp/ps-check.js')
            tmp.write_text(js, encoding='utf-8')
            r = subprocess.run(['node', '--check', str(tmp)], capture_output=True, text=True)
            if r.returncode:
                print('%s: script %d: %s' % (rel, i, r.stderr.strip()[:200])); bad += 1
    print('check: %s' % ('ok' if not bad else '%d problem(s)' % bad))
    return bad


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    o = build()
    if a.check:
        sys.exit(1 if check(o) else 0)
