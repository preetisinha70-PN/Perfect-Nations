#!/usr/bin/env python3
"""Build the PN Pipeline (pages/pipeline.html, root pn-pipeline, and the sealed data/vault/pn-pipeline.sealed.json)
from the deal index.

v1.4 (2 Dec 2026), Preeti Sinha, President and CEO: "each page gives a hint of the pipeline ... but is then locked until
the subscription is opened", with a real lock. The full record is no longer written in plain form (data/pn-pipeline.json
is gone): tools/vault.py seals it for perfectnations.com alone, and the Live Pages plugin (1.6) opens it only for
Deal Makers (levels 2 and 3), verified governments (level 5) and administrators. The page itself carries only the
first lines of each list and the counts for every filter.

Preeti Sinha, President and CEO, 29 Nov 2026: "build the PN Pipeline of most interest to investment banks to earn fees
and those announced by sovereigns from all the 195 open blueprints". Three views of the 195 capital instruments
registers, for public-sector and ESG bankers:
  1. Coming to market: the deals an investment bank arranges (sovereign bonds and funding plans; green, social and
     sustainability bonds; liability management and debt swaps; guaranteed and commercial loans; project finance and
     PPPs) whose status says they have not closed, or that a board approved in the last twelve months.
  2. Falling due: the bonds on record that mature from 2027 to 2030, the refinancing wall, nation by nation.
  3. Comparable deals: the same products, closed, with the terms each source publishes.
The rules live in data/pipeline-rules.json (kept by the Pipeline Steward). Adds no fact. Counts, never sums.

    python3 tools/build_pn_pipeline.py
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
from build_standards import esc, plain, SVG, LIMIT  # noqa: E402
from build_league import base_parts, fill, nav  # noqa: E402
from vault import seal  # noqa: E402

VERSION = '1.4'
ASOF = '2026-12-02'
ICON = SVG % ('<path d="M6 34h8l6-12 7 16 6-22 5 10h4"/><path d="M6 40h36"/>')
MONTH = r'(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?'
DUE = [
    re.compile(r'\b(?:due|maturing|matures|maturity|redeemable|repayable)(?: on| in)?(?: \d{1,2})?(?: ' + MONTH + r')?(?: \d{1,2},?)? (20\d\d)\b', re.I),
    re.compile(r'\b(20\d\d) (?:Eurobonds?|notes|bonds?|sukuk|maturity|maturities)\b', re.I),
    re.compile(r'\b(?:Eurobonds?|bonds?|notes|sukuk|gilts?) (?:due |of )?(20\d\d)\b', re.I),
]


def fold(t):
    """The search text: lower case, no quotes, no accents."""
    return ''.join(c for c in unicodedata.normalize('NFD', plain(t)) if not unicodedata.combining(c))


def load_rules():
    r = di.load_json('data/pipeline-rules.json')
    r['_products'] = [(p['key'], p['label'], re.compile(p['match'], re.I)) for p in r['products']]
    r['_exclude'] = re.compile(r['exclude'], re.I)
    r['_coming'] = set(r['coming'])
    r['_short'] = re.compile(r['short_term'], re.I)
    r['_notdue'] = re.compile(r['not_due'], re.I)
    return r


RATE = {'$': 1.0, 'US$': 1.0, 'USD': 1.0, '\u20ac': 1.08, 'EUR': 1.08, '\u00a3': 1.27, 'GBP': 1.27}


def usd_m(amount):
    """A rough size in US$ millions, only to drop the small deals; None when the currency is not one of the three."""
    m = re.match(r'^(US\$|\$|USD ?|\u20ac|EUR ?|\u00a3|GBP ?)([0-9][0-9,.]*)\s*(bn|billion|B|M|million|m)\b', str(amount).strip())
    if not m:
        return None
    v = float(m.group(2).replace(',', '')) * RATE[m.group(1).strip()]
    return v * 1000 if m.group(3) in ('bn', 'billion', 'B') else v


def product_of(x, rules):
    """Name first, then the detail: a funding plan that mentions a green gilt is still a funding plan."""
    if rules['_exclude'].search(x['deal']):
        return None
    for text in (x['deal'], '%s %s' % (x['deal'], x['detail'])):
        for key, label, rx in rules['_products']:
            if rx.search(text):
                return key
    return None


def small(x, rules):
    v = usd_m(x['amount'])
    return v is not None and v < rules['min_usd_m']


def stage_of(x, rules):
    if x['status'] in rules['_coming'] and x['date'] >= rules['coming_since']:
        return 'coming'
    if x['status'] == 'Approved' and x['date'] >= rules['approved_since']:
        return 'approved'
    if x['status'] in rules['_coming']:
        return None  # announced long ago and never closed on record: left for the Pipeline Steward to check
    return 'closed'


def due_years(x, rules):
    t = '%s \u00b7 %s' % (x['deal'], x['detail'])
    if rules['_short'].search(t):
        return []  # bills and short sukuk roll over at auction: not a refinancing for a bank
    ys = set()
    for rx in DUE:
        for m in rx.finditer(t):
            y = int(m.group(1))
            if rules['wall_from'] <= y <= rules['wall_to'] and not rules['_notdue'].search(t[max(0, m.start() - 60):m.start()]):
                ys.add(y)
    return sorted(ys)


def build_data():
    rules = load_rules()
    labels = {p['key']: p['label'] for p in rules['products']}
    deals = di.build(ASOF)
    coming, closed, wall = [], [], []
    for x in deals:
        p = product_of(x, rules)
        if not p or small(x, rules):
            continue
        s = stage_of(x, rules)
        if s is None:
            continue
        x = dict(x, product=p, stage=s)
        (closed if s == 'closed' else coming).append(x)
        if p in ('bonds', 'labelled', 'lm') and s == 'closed' and x['status'] not in rules['wall_skip_status']:
            for y in due_years(x, rules):
                wall.append(dict(x, due=y))
    wall.sort(key=lambda w: (w['due'], w['name_of_nation'], w['deal']))
    return rules, labels, deals, coming, closed, wall


def compact(rows, labels, nat_ix, nat_list, extra=None):
    """One row per deal: [nation, product, when, deal (linked), detail, amount, money, status, who, search, extra]."""
    out = []
    for x in rows:
        if x['nation'] not in nat_ix:
            nat_ix[x['nation']] = len(nat_list)
            nat_list.append([esc(x['name_of_nation']), esc(x['url_of_nation'])])
        by = [b for b in x['by'] if b]
        who = ' &#183; '.join(esc(b) for b in by[:3]) + (' +%d' % (len(by) - 3) if len(by) > 3 else '')
        detail = str(x['detail'])
        detail = detail if len(detail) <= 150 else detail[:147].rsplit(' ', 1)[0] + '...'
        name = ('<a href="%s" target="_blank" rel="noopener">%s</a>' % (esc(x['url']), esc(x['deal']))) if x['url'] else esc(x['deal'])
        when = di.when((int(x['date'][:4]), int(x['date'][5:7]))) if x['date'] else ''
        out.append([nat_ix[x['nation']], x['product'], esc(when), name, esc(detail), esc(x['amount']), 1 if x['money'] else 0,
                    esc(x['status']), who, fold(' '.join([x['name_of_nation'], x['deal'], str(x['detail'])] + by)),
                    extra(x) if extra else ('s' if x['type'] == 'govt' else 'o')])
    return out


def main():
    rules, labels, deals, coming, closed, wall = build_data()
    css, common = base_parts()
    d = ASOF.split('-')
    asof = '%d %s %s' % (int(d[2]), di.MONTHS[int(d[1]) - 1], d[0])
    order = [p['key'] for p in rules['products']]
    klab = {k: esc(v) for k, v in labels.items()}

    coming.sort(key=lambda x: (0 if x['stage'] == 'coming' else 1, '' if not x['date'] else x['date']), reverse=False)
    coming.sort(key=lambda x: x['date'], reverse=True)
    closed.sort(key=lambda x: x['date'], reverse=True)
    nat_ix, nat_list = {}, []
    rc = compact(coming, labels, nat_ix, nat_list)
    rw = compact(wall, labels, nat_ix, nat_list, extra=lambda x: x['due'])
    rx = compact(closed, labels, nat_ix, nat_list)
    sov = sum(1 for x in coming if x['type'] == 'govt')
    full = {'about': 'The PN Pipeline, built by tools/build_pn_pipeline.py from the deal index and data/pipeline-rules.json; '
                     'do not edit by hand. c: coming to market; w: bonds falling due; x: comparable deals, closed. '
                     'Counts, never sums: the amounts are in many currencies.',
            'updated': ASOF, 'n': nat_list, 'k': klab, 'c': rc, 'w': rw, 'x': rx}
    # v1.4: the whole record is sealed for the site; only Deal Makers, verified governments and administrators open it
    if os.path.exists(os.path.join(ROOT, 'data', 'vault', 'site-public-key.pem')):
        print('data/vault/pn-pipeline.sealed.json: %s' % seal(
            'data/vault/pn-pipeline.sealed.json', json.dumps(full, ensure_ascii=True, separators=(',', ':')),
            'The PN Pipeline, sealed for perfectnations.com (members only). Built by tools/build_pn_pipeline.py; do not edit.'))
    else:
        print('data/vault/pn-pipeline.sealed.json: NOT sealed (no data/vault/site-public-key.pem yet); the page is built without it')
    if os.environ.get('PN_PIPELINE_PREVIEW'):
        # local member previews only: writes the open record outside the repository; never commit it
        with open(os.environ['PN_PIPELINE_PREVIEW'], 'w', encoding='utf-8') as fh:
            json.dump(full, fh, ensure_ascii=True, separators=(',', ':'))
    cnt_x = Counter(r[1] for r in rx)
    # the page carries only the first lines of each list, and the count behind every filter
    tc, tw, tx = rc[:LIMIT], rw[:LIMIT], rx[:LIMIT]
    used = sorted({r[0] for r in tc + tw + tx})
    remap = {old: new for new, old in enumerate(used)}

    def teaser(rows):
        return [[remap[r[0]]] + r[1:] for r in rows]
    cnt = {'c': Counter(), 'w': Counter(), 'x': Counter()}
    for r in rc:
        for p_ in ('all', r[1]):
            for o_ in ('all', r[10]):
                cnt['c']['%s|%s' % (p_, o_)] += 1
    for r in rw:
        cnt['w']['all'] += 1
        cnt['w'][str(r[10])] += 1
    for r in rx:
        cnt['x']['all'] += 1
        cnt['x'][r[1]] += 1
    page_data = json.dumps({'n': [nat_list[i] for i in used], 'k': klab, 'c': teaser(tc), 'w': teaser(tw), 'x': teaser(tx),
                            'cnt': {k: dict(v) for k, v in cnt.items()}},
                           ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')

    def btns(attr, counts, total, first='All'):
        out = ['<button type="button" class="st-f" data-%s="all" aria-pressed="true">%s<em>%d</em></button>' % (attr, first, total)]
        for k in order:
            if counts.get(k):
                out.append('<button type="button" class="st-f" data-%s="%s" aria-pressed="false">%s<em>%d</em></button>'
                           % (attr, k, esc(labels[k]), counts[k]))
        return ''.join(out)

    cc = Counter(x['product'] for x in coming)
    years = Counter(w['due'] for w in wall)
    wbtn = ['<button type="button" class="st-f" data-y="all" aria-pressed="true">2027 to 2030<em>%d</em></button>' % len(wall)]
    wbtn += ['<button type="button" class="st-f" data-y="%d" aria-pressed="false">%d<em>%d</em></button>' % (y, y, years[y])
             for y in sorted(years)]
    src_btn = ('<button type="button" class="st-f" data-o="all" aria-pressed="true">All sources<em>%d</em></button>'
               '<button type="button" class="st-f" data-o="s" aria-pressed="false">Announced by the sovereign<em>%d</em></button>'
               '<button type="button" class="st-f" data-o="o" aria-pressed="false">Development banks and others<em>%d</em></button>'
               % (len(coming), sov, len(coming) - sov))
    wn = {w['nation'] for w in wall}
    cn = {x['nation'] for x in coming}
    kpis = ''.join([
        '<div class="st-kpi"><b>%d</b><span>deals coming to market, in %d nations</span></div>' % (len(coming), len(cn)),
        '<div class="st-kpi"><b>%d</b><span>announced by the sovereign itself: funding plans, calendars and frameworks</span></div>' % sov,
        '<div class="st-kpi"><b>%d</b><span>bonds on record falling due from 2027 to 2030, in %d nations</span></div>' % (len(wall), len(wn)),
        '<div class="st-kpi"><b>%s</b><span>comparable deals, closed, with the terms each source publishes</span></div>' % '{:,}'.format(len(rx)),
    ])
    tabs = ''.join('<a class="st-tab" href="#%s">%s<em>%s</em></a>' % (a, t, n) for a, t, n in [
        ('pl-coming', 'Coming to market', len(coming)), ('pl-wall', 'Falling due', len(wall)),
        ('pl-comps', 'Comparable deals', '{:,}'.format(len(rx)))])

    with open(os.path.join(ROOT, 'src', 'pipeline.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common)
    page = fill(page, {'__ROOTID__': 'pn-pipeline', '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof, '__LIMIT__': str(LIMIT)},
                {'nav': nav('pipeline'), 'icon': ICON, 'kpis': kpis, 'tabs': tabs,
                 'n-coming': str(len(coming)), 'n-cnat': str(len(cn)), 'n-sov': str(sov),
                 'n-wall': str(len(wall)), 'n-wnat': str(len(wn)), 'n-comps': '{:,}'.format(len(rx)),
                 'cbtn': btns('p', cc, len(coming)), 'obtn': src_btn, 'wbtn': ''.join(wbtn),
                 'xbtn': btns('p', cnt_x, len(rx)), 'data': page_data}, 'pn-pipeline')
    with open(os.path.join(ROOT, 'pages', 'pipeline.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/pipeline.html v%s: %d coming to market (%d by sovereigns) in %d nations, %d bonds falling due in %d nations, '
          '%d comparable deals, %d characters' % (VERSION, len(coming), sov, len(cn), len(wall), len(wn), len(rx), len(page)))
    print('  by product, coming: %s' % dict(cc))
    print('  falling due by year: %s' % dict(sorted(years.items())))


if __name__ == '__main__':
    if '--check' in sys.argv:
        rules, labels, deals, coming, closed, wall = build_data()
        for x in coming:
            print('C', x['product'], x['stage'], '|', x['name_of_nation'], '|', x['deal'][:70], '|', x['status'], x['date'], '|', x['amount'])
        for w in wall:
            print('W', w['due'], '|', w['name_of_nation'], '|', w['deal'][:70], '|', str(w['detail'])[:90])
        print(len(coming), len(wall), len(closed), Counter(x['product'] for x in closed))
    else:
        main()
