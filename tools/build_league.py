#!/usr/bin/env python3
"""Build the League Tables (pages/league-tables.html, root pn-league) and the Funder Profiles
(pages/funders.html, root pn-funders) from the deal index (tools/deals_index.py).

Both pages share the design of the seven standard pages: the style of src/standard.html is read at build time,
so a change to the standard pages' look carries here. Adds no fact; counts, never sums.

    python3 tools/build_league.py
"""
import json
import os
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402
import banks as bk  # noqa: E402
from build_standards import esc, ICONS, SVG  # noqa: E402

VERSION = '1.6'  # 1.6: Private sector banks, lenders and arrangers and partner banks, with the arrangers on the Wire (Preeti Sinha, Founder and Chief Designer, 9 Dec 2026: "Create a league tables for private sector banks"); the record date moves to 9 Dec 2026  # 1.5: Read the Perfect Nations(R) Wire (3 Dec 2026)  # 1.4: the Pipeline joins the data menu (30 Nov 2026). 1.3: BASE and Enablers (29 Nov 2026). 1.2: Energy counts by purpose and labels by fuel (29 Nov 2026). 1.1: 1.1: Innovator Profiles joins the data menu (29 Nov 2026)
ASOF = '2026-12-09'
STD = di.STANDARDS
MIN_NATIONS = 2


slug = di.slug


def base_parts():
    with open(os.path.join(ROOT, 'src', 'standard.html'), encoding='utf-8') as f:
        t = f.read()
    css = t[t.index('<style>') + len('<style>'):t.index('</style>')]
    js = t[t.index('  /* the tab bar follows the reader */'):t.index('\n})();\n//--></script>')]
    js = js.replace("all('.st-band')", "all('.st-band')")
    return css, js


def nav(current):
    items = [('League Tables', 'league-tables'), ('Pipeline', 'pipeline'), ('Funder Profiles', 'funders'),
             ('Innovator Profiles', 'innovators'),
             ('BASE standards', 'food'), ('Enablers', 'enablers'),
             ('State of Nations', 'state-of-nations'), ('Blueprints', 'blueprints')]
    out = []
    for label, s in items:
        if s == current:
            out.append('<span class="st-chip" aria-current="page">%s</span>' % label)
        else:
            out.append('<a class="st-chip" href="https://perfectnations.com/%s/">%s</a>' % (s, label))
    return ''.join(out)


def dots(stds):
    return '<span class="st-dots" title="%s">%s</span>' % (
        esc(', '.join(s for s in STD if s in stds) or 'none'),
        ''.join('<i class="on"></i>' if s in stds else '<i></i>' for s in STD))


def fill(page, rep, slots, rootid):
    for k, v in rep.items():
        page = page.replace(k, v)
    if re.findall(r'__[A-Z]+__', page):
        sys.exit('unfilled tokens: %s' % re.findall(r'__[A-Z]+__', page))
    for k, v in slots.items():
        page = page.replace('<!--pn:%s-->' % k, v)
    left = re.findall(r'<!--pn:[\w-]+-->', page)
    if left:
        sys.exit('unfilled: %s' % left)
    bad = [c for c in page if ord(c) > 127]
    if bad:
        sys.exit('non-ASCII characters: %r' % sorted(set(bad))[:10])
    first = re.search(r'\bid="(pn-[^"]+)"', page)
    if not first or first.group(1) != rootid:
        sys.exit('the first pn- id must be %s' % rootid)
    return page


def main():
    deals = di.build(ASOF)
    ca = di.load_json('data/capital-architecture.json')
    cats = {c['cat']: c['label'] for c in ca['record']['by']}
    cat_order = [c['cat'] for c in ca['record']['by']]
    css, common = base_parts()
    d = ASOF.split('-')
    asof = '%d %s %s' % (int(d[2]), di.MONTHS[int(d[1]) - 1], d[0])

    # ---- the funders ----
    F = defaultdict(lambda: {'deals': [], 'nations': Counter(), 'regions': Counter(), 'std': Counter(), 'types': Counter()})
    for i, x in enumerate(deals):
        for g in x['funders']:
            e = F[g]
            e['deals'].append(i)
            e['nations'][x['nation']] += 1
            if x['region']:
                e['regions'][x['region']] += 1
            for s in x['standards']:
                e['std'][s] += 1
            if x['enabler']:
                e['std'][di.ENABLERS] += 1
            e['types'][x['type']] += 1
    names = sorted([g for g in F if len(F[g]['nations']) >= MIN_NATIONS],
                   key=lambda g: (-len(F[g]['deals']), -len(F[g]['nations']), g))
    rank = {g: i + 1 for i, g in enumerate(names)}
    ftype = {g: di.funder_type(g, F[g]['types']) for g in names}
    latest = {g: max((deals[i]['date'] for i in F[g]['deals'] if deals[i]['date']), default='') for g in names}

    def when(ym):
        return di.when((int(ym[:4]), int(ym[5:7]))) if ym else ''

    nat_names = {x['nation']: (x['name_of_nation'], x['url_of_nation']) for x in deals}

    # ---- Private sector banks (v1.6, tools/banks.py) ----
    BT = bk.tables(deals)
    brows, bcount = [], {}
    for role in ('lead', 'partner'):
        order = bk.ranked(BT[role])
        bcount[role] = len(order)
        btop = len(BT[role][order[0]]['deals']) if order else 1
        for j, g in enumerate(order, 1):
            e = BT[role][g]
            name = ('<a class="st-nat" href="https://perfectnations.com/funders/#%s">%s</a>' % (slug(g), esc(g))) if g in rank \
                else '<span class="st-nat">%s</span>' % esc(g)
            brows.append(
                '<tr data-role="%s"%s><td class="st-rk">%02d</td><td>%s</td><td><span class="st-bar"><i style="width:%d%%"></i><b>%d<span class="st-u"> deals</span></b></span></td>'
                '<td class="n"><b>%d</b><span class="st-u"> nations</span></td><td>%s</td><td class="n"><span class="st-sm">%s</span></td></tr>'
                % (role, '' if role == 'lead' else ' hidden', j, name, max(3, round(100 * len(e['deals']) / btop)), len(e['deals']),
                   len(e['nations']), dots(e['std']), (di.when((int(e['latest'][:4]), int(e['latest'][5:7]))) if e['latest'] else '')))
    broles = ('<button type="button" class="st-f" data-role="lead" aria-pressed="true">Lenders and arrangers<em>%d</em></button>'
              '<button type="button" class="st-f" data-role="partner" aria-pressed="false">Partner banks<em>%d</em></button>'
              % (bcount['lead'], bcount['partner']))
    arr = bk.arrangers()
    arrangers = ('<p class="lt-arr"><b>Arrangers on the Perfect Nations&#174; Wire since 21 November 2026</b>%s. '
                 'Bonds and loans arranged, as named by the issuer or in the deal&#8217;s own reporting.</p>'
                 % ' &#183; '.join('<span>%s <em>%d</em></span>' % (esc(g), c) for g, c, _n in arr[:12])) if arr else ''
    regions = [r for r in di.REGIONS if any(x['region'] == r for x in deals)]

    # ---- League Tables ----
    frows = []
    for g in names:
        e = F[g]
        top = len(F[names[0]]['deals'])
        frows.append(
            '<tr data-t="%s"><td class="st-rk">%02d</td><td><a class="st-nat" href="https://perfectnations.com/funders/#%s">%s</a>'
            '<span class="st-sm">%s</span></td><td><span class="st-bar"><i style="width:%d%%"></i><b>%d<span class="st-u"> deals</span></b></span></td>'
            '<td class="n"><b>%d</b><span class="st-u"> nations</span></td><td>%s</td><td class="n"><span class="st-sm">%s</span></td></tr>'
            % (esc(ftype[g]), rank[g], slug(g), esc(g), esc(cats.get(ftype[g], ftype[g].title())),
               max(3, round(100 * len(e['deals']) / top)), len(e['deals']), len(e['nations']), dots(e['std']), when(latest[g])))
    tcount = Counter(ftype[g] for g in names)
    type_btns = ['<button type="button" class="st-f" data-t="all" aria-pressed="true">All<em>%d</em></button>' % len(names)]
    for c in sorted(tcount, key=lambda c: cat_order.index(c) if c in cat_order else 99):
        type_btns.append('<button type="button" class="st-f" data-t="%s" aria-pressed="false">%s<em>%d</em></button>'
                         % (esc(c), esc(cats.get(c, c.title())), tcount[c]))

    heat_names = names[:15]
    HEAT = STD + [di.ENABLERS]
    hmax = max([F[g]['std'][s] for g in heat_names for s in STD] + [1])
    emax = max([F[g]['std'][di.ENABLERS] for g in heat_names] + [1])  # the Enablers column is shaded on its own scale
    heathead = ''.join('<th class="h"><a href="https://perfectnations.com/%s/">%s</a></th>' % (s.lower(), s) for s in HEAT)
    heat = []
    for g in heat_names:
        cells = []
        for s in HEAT:
            v = F[g]['std'][s]
            m = emax if s == di.ENABLERS else hmax
            a = 0.06 + 0.86 * (v / m) ** 0.6 if v else 0
            fg = '#F5F1E8' if a > 0.45 else '#13262A'
            cells.append('<td class="h"><b style="background:rgba(11,61,69,%.2f);color:%s">%s</b></td>' % (a, fg, v if v else '&#183;'))
        heat.append('<tr><td class="nm"><a class="st-nat" href="https://perfectnations.com/funders/#%s">%s</a></td>%s</tr>'
                    % (slug(g), esc(g), ''.join(cells)))

    reg_btns, reg_rows = [], []
    for k, r in enumerate(regions):
        cnt = Counter()
        nat = defaultdict(set)
        for i, x in enumerate(deals):
            if x['region'] != r:
                continue
            for g in x['funders']:
                if g in rank:
                    cnt[g] += 1
                    nat[g].add(x['nation'])
        lead = sorted(cnt, key=lambda g: (-cnt[g], -len(nat[g]), g))[:10]
        top = cnt[lead[0]] if lead else 1
        reg_btns.append('<button type="button" class="st-f" data-r="%s" aria-pressed="%s">%s<em>%d</em></button>'
                        % (r, 'true' if k == 0 else 'false', di.REGIONS[r], sum(1 for x in deals if x['region'] == r)))
        for j, g in enumerate(lead, 1):
            reg_rows.append(
                '<tr data-r="%s"%s><td class="st-rk">%02d</td><td><a class="st-nat" href="https://perfectnations.com/funders/#%s">%s</a></td>'
                '<td><span class="st-bar"><i style="width:%d%%"></i><b>%d<span class="st-u"> deals</span></b></span></td>'
                '<td class="n"><b>%d</b><span class="st-u"> nations</span></td></tr>'
                % (r, '' if k == 0 else ' hidden', j, slug(g), esc(g), max(3, round(100 * cnt[g] / top)), cnt[g], len(nat[g])))

    N = defaultdict(lambda: {'deals': 0, 'funders': set(), 'std': set()})
    for x in deals:
        e = N[x['nation']]
        e['deals'] += 1
        e['funders'].update(g for g in x['funders'] if g in rank)
        e['std'].update(x['standards'])
    norder = sorted(N, key=lambda s: (-N[s]['deals'], -len(N[s]['funders']), nat_names[s][0]))
    ntop = N[norder[0]]['deals']
    nrows = []
    for i, s in enumerate(norder, 1):
        e = N[s]
        nrows.append('<tr><td class="st-rk">%02d</td><td><a class="st-nat" href="%s">%s</a></td>'
                     '<td><span class="st-bar"><i style="width:%d%%"></i><b>%d<span class="st-u"> deals</span></b></span></td>'
                     '<td class="n"><b>%d</b><span class="st-u"> funders</span></td><td>%s</td>'
                     '<td><a class="st-go" href="%s">Open &#8594;</a></td></tr>'
                     % (i, esc(nat_names[s][1]), esc(nat_names[s][0]), max(3, round(100 * e['deals'] / ntop)), e['deals'],
                        len(e['funders']), dots(e['std']), esc(nat_names[s][1])))

    dtype = Counter(x['type'] for x in deals)
    tmax = max(dtype.values())
    typecards = ''.join('<div class="lt-type"><b>%d</b><span>%s</span><em>%s</em><i style="width:%d%%"></i></div>'
                        % (dtype[c], esc(cats.get(c, c.title())), esc(next((b['sub'] for b in ca['record']['by'] if b['cat'] == c), '')),
                           max(4, round(100 * dtype[c] / tmax)))
                        for c in sorted(dtype, key=lambda c: -dtype[c]))

    kpis = ''.join([
        '<div class="st-kpi"><b>%s</b><span>deals on record, newest first</span></div>' % '{:,}'.format(len(deals)),
        '<div class="st-kpi"><b>%d</b><span>nations with deals on record</span></div>' % len(N),
        '<div class="st-kpi"><b>%d</b><span>funders active in two nations or more</span></div>' % len(names),
        '<div class="st-kpi"><b>%s</b><span>deals that serve a BASE standard directly</span></div>'
        % '{:,}'.format(sum(1 for x in deals if x['standards'])),
    ])
    tabs = ''.join('<a class="st-tab" href="#%s">%s<em>%s</em></a>' % (a, t, n) for a, t, n in [
        ('lt-funders', 'Funders', len(names)), ('lt-banks', 'Private banks', bcount['lead'] + bcount['partner']), ('lt-standards', 'By standard', 8), ('lt-regions', 'By region', len(regions)),
        ('lt-nations', 'Nations', len(N)), ('lt-types', 'Types', len(dtype))])
    icon_league = SVG % '<path d="M15 9h18v9a9 9 0 0 1-18 0V9Z"/><path d="M15 12H9v3a6 6 0 0 0 6 6M33 12h6v3a6 6 0 0 1-6 6"/><path d="M24 27v7M17 40h14M20 34h8"/>'
    icon_fund = SVG % '<path d="M8 19 24 9l16 10"/><path d="M11 19v16M19 19v16M29 19v16M37 19v16"/><path d="M8 39h32"/>'

    with open(os.path.join(ROOT, 'src', 'league.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common)
    page = fill(page, {'__ROOTID__': 'pn-league', '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof},
                {'nav': nav('league-tables'), 'icon': icon_league, 'kpis': kpis, 'tabs': tabs, 'types': ''.join(type_btns),
                 'funders': ''.join(frows), 'heathead': heathead, 'heat': ''.join(heat), 'regions': ''.join(reg_btns),
                 'regionrows': ''.join(reg_rows), 'nations': ''.join(nrows), 'typecards': typecards,
                 'bankroles': broles, 'banks': ''.join(brows), 'arrangers': arrangers}, 'pn-league')
    with open(os.path.join(ROOT, 'pages', 'league-tables.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/league-tables.html v%s: %d deals, %d funders, %d nations, %d characters'
          % (VERSION, len(deals), len(names), len(N), len(page)))

    # ---- Funder Profiles ----
    used_d, used_n = [], []
    di_idx, ni_idx = {}, {}

    def nidx(s):
        if s not in ni_idx:
            ni_idx[s] = len(used_n)
            used_n.append([s, nat_names[s][0], nat_names[s][1]])
        return ni_idx[s]

    def didx(i):
        if i not in di_idx:
            x = deals[i]
            nm = x['deal'] if len(x['deal']) <= 90 else x['deal'][:87].rsplit(' ', 1)[0] + '...'
            di_idx[i] = len(used_d)
            used_d.append([when(x['date']), nidx(x['nation']), nm, x['amount'], x['status'], x['url'], 1 if x['money'] else 0])
        return di_idx[i]

    pidx = {g: k for k, g in enumerate(names)}
    profiles = []
    for g in names:
        e = F[g]
        co = Counter()
        for i in e['deals']:
            for h in deals[i]['funders']:
                if h != g and h in pidx:
                    co[h] += 1
        last = sorted(e['deals'], key=lambda i: (deals[i]['date'], deals[i]['name_of_nation']), reverse=True)[:6]
        profiles.append({
            's': slug(g), 'n': g, 't': cats.get(ftype[g], ftype[g].title()), 'r': rank[g], 'd': len(e['deals']),
            'k': len(e['nations']), 'g': len(e['regions']), 'l': when(latest[g]), 'std': [e['std'][s] for s in STD + [di.ENABLERS]],
            'top': [[nidx(s), c] for s, c in sorted(e['nations'].items(), key=lambda t: (-t[1], nat_names[t[0]][0]))[:8]],
            'co': [[pidx[h], c] for h, c in co.most_common(8)], 'last': [didx(i) for i in last],
        })
    db = {'std': STD + [di.ENABLERS], 'n': used_n, 'd': used_d, 'p': profiles}
    data = json.dumps(db, ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')

    cards = []
    for g in names:
        e = F[g]
        cards.append('<a class="fn-card" href="#%s" data-t="%s" data-s="%s"><b>%s</b><span><em>%d</em> deals &#183; %d nations &#183; %s</span></a>'
                     % (slug(g), esc(ftype[g]), esc(g.lower()), esc(g), len(e['deals']), len(e['nations']),
                        esc(cats.get(ftype[g], ftype[g].title()))))
    fkpis = ''.join([
        '<div class="st-kpi"><b>%d</b><span>funders profiled, each active in two nations or more</span></div>' % len(names),
        '<div class="st-kpi"><b>%s</b><span>deals on record behind the profiles</span></div>'
        % '{:,}'.format(len({i for g in names for i in F[g]['deals']})),
        '<div class="st-kpi"><b>%d</b><span>nations reached</span></div>' % len({s for g in names for s in F[g]['nations']}),
        '<div class="st-kpi"><b>7</b><span>standards of living, each counted</span></div>',
    ])
    with open(os.path.join(ROOT, 'src', 'funders.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common).replace('/*pn:data*/null', data)
    page = fill(page, {'__ROOTID__': 'pn-funders', '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof},
                {'nav': nav('funders'), 'icon': icon_fund, 'kpis': fkpis, 'n-funders': str(len(names)),
                 'types': ''.join(type_btns), 'cards': ''.join(cards)}, 'pn-funders')
    with open(os.path.join(ROOT, 'pages', 'funders.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/funders.html v%s: %d profiles, %d deals embedded, %d characters' % (VERSION, len(profiles), len(used_d), len(page)))


if __name__ == '__main__':
    main()
