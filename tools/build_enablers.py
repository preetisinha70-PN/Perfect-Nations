#!/usr/bin/env python3
"""Build the Enablers page (pages/enablers.html, root pn-enablers) from the deal index.

Enablers are every development deal on record that serves none of the seven BASE standards directly (Preeti Sinha,
Founder, 29 Nov 2026): governance and budget support, trade and business finance, resilience and recovery,
transport and digital. The kinds and the exclusions live in data/enablers.json; the tagging in tools/deals_index.py.
The page shares the design of the seven standard pages (src/standard.html). Counts, never sums.

    python3 tools/build_enablers.py
"""
import json
import os
import re
import sys
import unicodedata
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402
import site_data  # noqa: E402
import live_deals  # noqa: E402
import trusted_sources as TS  # noqa: E402  (24 Dec 2026: no link to a blocked or watch-list source)
from build_standards import esc, plain, SVG, LIMIT  # noqa: E402
from build_league import base_parts, fill  # noqa: E402

VERSION = '1.4'  # 1.3: one deal database: the page counts every Enabler deal in the Perfect Nations deal database (the blueprint registers, IFC, DFC and INDIGO; bank and fund lending that names no BASE purpose is trade and business finance), from its snapshot, read again after the page loads every 15 minutes, with a link to every deal in the app; the record date is the day of the build, not 29 November (Preeti Sinha, President and CEO, 17 Dec 2026: "Go ahead with all your recommendations").  # 1.2: the lead reads "the ground the BASE standards stand on" (Preeti Sinha, Founder, 5 Dec 2026: reduce any emphasis on seven).  # 1.1: BASE in the strip opens Perfect Capita (3 Dec 2026)
ASOF = __import__('datetime').date.today().isoformat()  # v1.3: the day of the build (was fixed at 2026-11-29)
ICON = SVG % ('<path d="M6 40h36"/><path d="M10 40V30h28v10"/><path d="M14 30V22h20v8"/><path d="M18 22v-8h12v8"/>')


def fold(t):
    """The search text: lower case, no quotes, no accents (so "cote d'ivoire" finds Cote d'Ivoire)."""
    return ''.join(c for c in unicodedata.normalize('NFD', plain(t)) if not unicodedata.combining(c))


def main():
    en = di.load_json('data/enablers.json')
    labels = {k['key']: k['label'] for k in en['kinds']}
    order = [k['key'] for k in en['kinds']]
    deals = [x for x in di.build(ASOF) if x['enabler']]
    css, common = base_parts()
    d = ASOF.split('-')
    asof = '%d %s %s' % (int(d[2]), di.MONTHS[int(d[1]) - 1], d[0])

    # the record: nations once, then one compact row per deal; the browser draws only the rows in view
    nat_ix, nat_list = {}, []
    rec = []
    for x in deals:
        if x['nation'] not in nat_ix:
            nat_ix[x['nation']] = len(nat_list)
            nat_list.append([esc(x['name_of_nation']), esc(x['url_of_nation'])])
        by = [b for b in x['by'] if b]
        byt = ' &#183; '.join(esc(b) for b in by[:3]) + (' +%d' % (len(by) - 3) if len(by) > 3 else '')
        detail = str(x['detail'])
        detail = detail if len(detail) <= 96 else detail[:93].rsplit(' ', 1)[0] + '...'
        name = ('<a href="%s" target="_blank" rel="noopener">%s</a>' % (esc(x['url']), esc(x['deal']))) if x['url'] and not TS.blocked(x['url']) else esc(x['deal'])
        when = di.when((int(x['date'][:4]), int(x['date'][5:7]))) if x['date'] else ''
        rec.append([nat_ix[x['nation']], x['enabler'], esc(when), name, esc(detail), esc(x['amount']), 1 if x['money'] else 0,
                    esc(x['status']), byt, fold(' '.join([x['name_of_nation'], x['deal']] + by))])
    klab = {k: esc(v) for k, v in labels.items()}
    kc0 = Counter(r[1] for r in rec)
    with open(os.path.join(ROOT, 'data', 'enablers-deals.json'), 'w', encoding='utf-8') as f:
        f.write(json.dumps({'about': 'The Enabler deals, newest first, for the Enablers page. Built by tools/build_enablers.py; '
                                     'do not edit by hand.', 'updated': ASOF, 't': len(rec), 'c': kc0,
                            'n': nat_list, 'k': klab, 'r': rec}, ensure_ascii=True, separators=(',', ':')) + '\n')
    # the page carries the newest of each kind, so every filter shows its preview before the full record arrives
    seen, part = Counter(), []
    for r in rec:
        if seen[r[1]] < LIMIT:
            seen[r[1]] += 1
            part.append(r)
    data = json.dumps({'t': len(rec), 'c': kc0, 'n': nat_list, 'k': klab, 'r': part},
                      ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')

    def row(r):
        n = nat_list[r[0]]
        return ('<tr class="st-d"><td><a class="st-nat" href="%s">%s</a><span class="st-sm">%s</span></td>'
                '<td><span class="st-dn">%s <span class="st-kind">%s</span></span><span class="st-sm">%s</span></td>'
                '<td class="n"><span class="%s">%s</span></td><td><span class="st-stat">%s</span></td><td><span class="st-by">%s</span></td></tr>'
                % (n[1], n[0], r[2], r[3], esc(labels[r[1]]), r[4], 'st-amt' if r[6] else 'st-amt is-plain', r[5], r[7], r[8]))
    rows = [row(r) for r in rec[:LIMIT]]  # shown before the script runs, and if it cannot
    rows.append('<tr class="st-empty" hidden><td colspan="5">No deal matches that search.</td></tr>')
    rows.append('<tr class="st-lock"><td colspan="5"><div class="st-lockrow"><p><b>Co-Designers</b>All <span data-n>%d</span> '
                'enabler deals on record, each with its source, and the spreadsheet to download.</p>'
                '<a class="st-btn is-ink is-gold" href="https://app.perfectnations.com/sign-in" target="_blank" rel="noopener">Become a Co-Designer</a>'
                '</div></td></tr>' % len(deals))

    kc = Counter(x['enabler'] for x in deals)
    kind_btns = ['<button type="button" class="st-f" data-c="all" aria-pressed="true">All<em>%d</em></button>' % len(deals)]
    for k in sorted(kc, key=lambda k: (-kc[k] if k != 'other' else 1, order.index(k))):
        kind_btns.append('<button type="button" class="st-f" data-c="%s" aria-pressed="false">%s<em>%d</em></button>'
                         % (k, esc(labels[k]), kc[k]))

    inv = {}
    for x in deals:
        for g in x['funders']:
            e = inv.setdefault(g, {'d': 0, 'n': set()})
            e['d'] += 1
            e['n'].add(x['nation'])
    league = sorted([(g, e['d'], len(e['n'])) for g, e in inv.items() if len(e['n']) >= 2], key=lambda t: (-t[1], -t[2], t[0]))
    top = league[0][1] if league else 1
    inv_rows = ''.join(
        '<tr><td class="st-rk">%02d</td><td><a class="st-nat st-nm" href="https://perfectnations.com/funders/#%s">%s</a></td>'
        '<td><span class="st-bar"><i style="width:%d%%"></i><b>%d<span class="st-u"> deals</span></b></span></td>'
        '<td class="n"><b>%d</b><span class="st-u"> %s</span></td></tr>'
        % (i, di.slug(g), esc(g), max(4, round(100 * dd / top)), dd, n, 'nation' if n == 1 else 'nations')
        for i, (g, dd, n) in enumerate(league[:10], 1))

    chips = ''.join('<a class="st-chip" href="https://perfectnations.com/%s/"><i>%d</i>%s</a>' % (s.lower(), i, s)
                    for i, s in enumerate(di.STANDARDS, 1))
    chips += '<span class="st-chip" aria-current="page"><i>+</i>Enablers</span>'
    nat = {x['nation'] for x in deals}
    big = max(kc, key=lambda k: (kc[k] if k != 'other' else -1))
    snap = site_data.load('counts')
    db_en = int(snap['enablers']) if snap else len(deals)
    kpis = ''.join([
        ('<div class="st-kpi"><b data-pn-n="enablers">%s</b><span>Enabler deals in the Perfect Nations deal database</span>'
         '<a href="%s" target="_blank" rel="noopener">Co-Designers open every one in the app</a></div>' % ('{:,}'.format(db_en), site_data.APP)),
        '<div class="st-kpi"><b>%d</b><span>investors active in two nations or more</span></div>' % len(league),
        '<div class="st-kpi"><b>%d</b><span>%s, the largest kind</span></div>' % (kc[big], esc(labels[big].lower())),
        '<div class="st-kpi"><b>%d</b><span>kinds of enabler, from governance to digital</span></div>' % len([k for k in kc if k != 'other']),
    ])
    tabs = ''.join('<a class="st-tab" href="#st-%s">%s<em>%d</em></a>' % (k, t, n)
                   for k, t, n in [('deals', 'Deals', len(deals)), ('investors', 'Investors', min(10, len(league)))])

    with open(os.path.join(ROOT, 'src', 'enablers.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common)
    page = fill(page, {'__ROOTID__': 'pn-enablers', '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof,
                       '__SDG__': esc(en['sdg']), '__LINE__': esc(en['line']), '__LEAD__': esc(en['lead']), '__LIMIT__': str(LIMIT)},
                {'chips': chips, 'icon': ICON, 'kpis': kpis, 'tabs': tabs, 'n-deals': '{:,}'.format(len(deals)),
                 'n-dnat': str(len(nat)), 'kinds': ''.join(kind_btns), 'deals': ''.join(rows), 'investors': inv_rows,
                 'data': data, 'live': '<script><!--%s//--></script>' % live_deals.live_js(0)}, 'pn-enablers')
    with open(os.path.join(ROOT, 'pages', 'enablers.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/enablers.html v%s: %d deals in %d nations, %d investors ranked, %d characters'
          % (VERSION, len(deals), len(nat), min(10, len(league)), len(page)))


if __name__ == '__main__':
    main()
