#!/usr/bin/env python3
"""Build the one-file Perfect Nations search page: pages/search.html (root pn-search, /search/).

The page holds no data of its own: it reads data/search-index.json live (built by tools/build_search_index.py from
the live data files only, never from WordPress). The figures written into the page are the fallback a visitor sees
for the moment before the record arrives; the page replaces them with the live counts.

The design is the one of the seven standard pages (src/standard.html), read at build time, like the League Tables,
the Pipeline and the Funder Profiles.

Run from the repository root:
  python3 tools/build_search_index.py
  python3 tools/build_search.py
Then raise "pn-search" in pages/manifest.json and open a pull request.
"""
import json
import os
import sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from build_league import base_parts, nav, fill  # noqa: E402
from build_standards import esc, SVG  # noqa: E402

VERSION = '1.2'   # v1.2 (3 Dec 2026): the Capital Wire and the Newswires are one group, the Perfect Nations(R) Wire  # v1.1 (3 Dec 2026): every deal is a locked line, its name, nation and date only; the terms open in the Deal Maker Portal  # v1.0 (2 Dec 2026): every deal, Pipeline line, Deal Note and Newswire; Deal Maker lines locked
DATE = '2026-12-03'
REPO = 'preetisinha70-PN/perfect-nations'
FEED = ' '.join(['https://raw.githubusercontent.com/%s/main/data/search-index.json' % REPO,
                 'https://cdn.jsdelivr.net/gh/%s@main/data/search-index.json' % REPO])
TRY = ['Sukuk', 'Blue bond', 'Debt swap', 'Guarantee', 'Geothermal', 'World Bank']
ICON = SVG % '<circle cx="21" cy="21" r="11"/><path d="m29.5 29.5 9 9"/>'


def main():
    with open(os.path.join(ROOT, 'data', 'search-index.json'), encoding='utf-8') as f:
        ix = json.load(f)
    c = ix['count']
    asof = datetime.strptime(ix['updated'], '%Y-%m-%dT%H:%MZ').replace(tzinfo=timezone.utc).astimezone(ZoneInfo('America/New_York'))
    asof = '%d %s %d' % (asof.day, asof.strftime('%b'), asof.year)

    kpis = ''.join('<div class="st-kpi"><b data-k="%s">%s</b><span>%s</span></div>' % (k, '{:,}'.format(v), esc(t)) for k, v, t in [
        ('lines', c['lines'], 'lines on record, all searchable'),
        ('dl', c['dl'], 'deals on record; their terms in the Deal Maker Portal'),
        ('pl', c['pl'], 'Pipeline lines free; every line in the Deal Maker Portal'),
        ('news', c.get('nw', 0) + c['wi'], 'Perfect Nations® Wire items'),
    ])
    tabs = ['<button class="sr-tab" type="button" data-g="all" data-l="all" aria-pressed="true">All <em>%s</em></button>'
            % '{:,}'.format(c['lines'])]
    for g, label in ix['g']:
        tabs.append('<button class="sr-tab" type="button" data-g="%s" data-l="%s" aria-pressed="false">%s <em>%s</em></button>'
                    % (g, esc(label), esc(label), '{:,}'.format(c.get(g, 0))))
    regions = ['<button class="st-f" type="button" data-r="all" aria-pressed="true">All regions</button>']
    for k, label in ix['regions'].items():
        regions.append('<button class="st-f" type="button" data-r="%s" aria-pressed="false">%s</button>' % (k, esc(label)))
    tries = ''.join('<button type="button" data-q="%s">%s</button>' % (esc(t), esc(t)) for t in TRY)

    css, common = base_parts()
    with open(os.path.join(ROOT, 'src', 'search.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common)
    page = fill(page, {'__ROOTID__': 'pn-search', '__VERSION__': VERSION, '__DATE__': DATE, '__ASOF__': asof, '__FEED__': FEED},
                {'nav': nav('search'), 'icon': ICON, 'kpis': kpis, 'tabs': ''.join(tabs), 'regions': ''.join(regions),
                 'try': tries}, 'pn-search')
    with open(os.path.join(ROOT, 'pages', 'search.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/search.html v%s: %d lines on record, %d characters' % (VERSION, c['lines'], len(page)))


if __name__ == '__main__':
    main()
