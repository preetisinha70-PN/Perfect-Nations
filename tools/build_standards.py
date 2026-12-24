#!/usr/bin/env python3
"""Build the seven standard pages (perfectnations.com/<standard>/) in the PitchBook look.

Reads src/standard.html, data/standards/<slug>.json, data/capital-architecture.json (the Solutions library),
data/blueprints.json and every data/<nation>.json (the capital instruments register and the seven guarantees).
Writes pages/standard-<slug>.html with root id pn-std-<slug>. Adds no fact: the deals, the investors and the
nation figures are read from the nation files as published; the Solutions not in the library carry their own
dated primary source in the standard file.

    python3 tools/build_standards.py            # every standard with a data file
    python3 tools/build_standards.py water      # one standard
"""
import glob
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index  # noqa: E402  (the shared funder names)
import concepts as CONCEPTS  # noqa: E402  (the Concepts Perfect Nations proposes, tools/concepts.py)
import site_data  # noqa: E402  (v1.10: the one deal database)
import live_deals  # noqa: E402
import trusted_sources as TS  # noqa: E402  (24 Dec 2026: no link to a blocked or watch-list source)
VERSION = '1.11'  # 1.10: one deal database: the page counts every deal of the standard in the Perfect Nations deal database (the blueprint registers, IFC, DFC and INDIGO), built from its snapshot and read again from it after the page loads, every 15 minutes, and opens them in the app for members; the deals listed on the page stay those of the blueprints (Preeti Sinha, President and CEO, 17 Dec 2026: "Go ahead with all your recommendations").  # 1.9: SI innovations in place of AI innovations (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "Use SI everywhere instead of AI only leave AI where needed for fundraising under AI grants").  # 1.8: the close reads Contact Perfect Nations, in place of Request a Nation Briefing (Preeti Sinha, Founder, 10 Dec 2026: "Yes please change those to contact perfect nations")  # 1.7: the eyebrow reads BASE, with no number (Preeti Sinha, Founder, 5 Dec 2026: "I want to call the standards BASE standards and reduce any emphasis on 7 or seven standards").  # 1.6: 1.6: only finance instruments are Solutions; the rest are AI innovations, robotics, innovations and innovative enterprises, in a band named What works (Preeti Sinha, Founder, 5 Dec 2026)  # 1.5: BASE in the strip opens Perfect Capita, one page with BASE (3 Dec 2026)  # 1.4: Read the Perfect Nations(R) Wire (3 Dec 2026)  # 1.3: one line under the proven Solutions links to the Perfect Nations Concepts for the standard; the close no longer offers the designed Solutions in the Investor Portal (Preeti Sinha, 30 Nov 2026). 1.2: BASE, with SDG tags and Enablers (29 Nov 2026). 1.1: 1.1: Energy counts by purpose and labels by fuel (Preeti Sinha, 29 Nov 2026)
LIMIT = 12
STANDARDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
          'November', 'December']
SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

# One name for each investor group, so the league table counts a group once.
GROUPS = {
    'World Bank': 'World Bank Group', 'World Bank (IDA)': 'World Bank Group', 'IDA': 'World Bank Group',
    'IBRD': 'World Bank Group', 'World Bank Group': 'World Bank Group', 'IFC': 'World Bank Group',
    'International Finance Corporation': 'World Bank Group', 'MIGA': 'World Bank Group',
    'Inter-American Development Bank': 'IDB Group', 'IDB': 'IDB Group', 'IDB Invest': 'IDB Group',
    'IDB Group': 'IDB Group',
    'African Development Bank': 'African Development Bank Group', 'African Development Fund':
    'African Development Bank Group', 'AfDB': 'African Development Bank Group',
    'African Development Bank Group': 'African Development Bank Group',
    'European Union': 'European Union', 'European Commission': 'European Union', 'EU': 'European Union',
    'Asian Development Bank': 'Asian Development Bank', 'ADB': 'Asian Development Bank',
    'European Investment Bank': 'European Investment Bank', 'EIB': 'European Investment Bank',
    'EIB Global': 'European Investment Bank',
    'AFD': 'AFD', 'French Development Agency': 'AFD', 'Agence Française de Développement': 'AFD',
    'Asian Infrastructure Investment Bank': 'Asian Infrastructure Investment Bank', 'AIIB':
    'Asian Infrastructure Investment Bank',
    'Islamic Development Bank': 'Islamic Development Bank', 'IsDB': 'Islamic Development Bank',
}

SVG = ('<svg viewBox="0 0 48 48" fill="none" stroke="#E3C258" stroke-width="2.4" stroke-linecap="round" '
       'stroke-linejoin="round">%s</svg>')
ICONS = {
    'food': SVG % ('<path d="M24 42V14"/><path d="M24 20c-5-1-8-5-8-10 5 1 8 5 8 10Z"/><path d="M24 20c5-1 8-5 8-10-5 1-8 5-8 10Z"/>'
                   '<path d="M24 30c-5-1-8-5-8-10 5 1 8 5 8 10Z"/><path d="M24 30c5-1 8-5 8-10-5 1-8 5-8 10Z"/>'),
    'shelter': SVG % '<path d="M7 23 24 9l17 14"/><path d="M12 19v20h24V19"/><path d="M20 39V28h8v11"/>',
    'energy': SVG % '<path d="M27 5 12 27h11l-3 16 16-23H25l2-15Z"/>',
    'education': SVG % ('<path d="M24 13c-5-4-11-5-17-4v27c6-1 12 0 17 4 5-4 11-5 17-4V9c-6-1-12 0-17 4Z"/><path d="M24 13v27"/>'),
    'health': SVG % '<path d="M24 40S8 30 8 18a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 12-16 22-16 22Z"/><path d="M24 20v10M19 25h10"/>',
    'livelihood': SVG % '<path d="M8 40h32"/><path d="M13 40V28M21 40V21M29 40V25M37 40V13"/><path d="M11 22l9-8 8 4 10-9"/>',
    'water': ('<svg viewBox="0 0 48 48" fill="none" stroke="#E3C258" stroke-width="2.4" stroke-linecap="round" '
              'stroke-linejoin="round"><path d="M24 5C24 5 11 19.5 11 29a13 13 0 0 0 26 0C37 19.5 24 5 24 5Z"/>'
              '<path d="M17.5 30.5a7 7 0 0 0 6.5 6"/></svg>'),
}
DEFAULT_ICON = ('<svg viewBox="0 0 48 48" fill="none" stroke="#E3C258" stroke-width="2.4"><circle cx="24" cy="24" '
                'r="15"/></svg>')



# v1.6 (Preeti Sinha, Founder, 5 Dec 2026): "I don't want to call these solutions, I want to call these AI innovations or
# innovative enterprises or social enterprises." Only finance instruments keep the word Solution. Shared with
# tools/build_innovators.py, so both pages name each item the same way.
AI_RX = re.compile(r'\bAI\b|artificial intelligence|machine learning|computer vision|chatbot', re.I)
ROBOT_RX = re.compile(r'\bdrones?\b|\brobot', re.I)
LABELS = ['Finance solution', 'SI innovation', 'Robotics', 'Innovation', 'Innovative enterprise', 'Social enterprise', 'Public programme']
PLURAL = {'Finance solution': 'Finance solutions', 'SI innovation': 'SI innovations', 'Robotics': 'Robotics',
          'Innovation': 'Innovations', 'Innovative enterprise': 'Innovative enterprises',
          'Social enterprise': 'Social enterprises', 'Public programme': 'Public programmes'}


def label_of(item):
    """The label a visitor reads for one item of a standard's list: Finance solution, AI innovation, Robotics, Innovation
    or Innovative enterprise (a `label_as` field in the data overrides it)."""
    if item.get('label_as') in LABELS:
        return item['label_as']
    k = item.get('kind')
    if k == 'Finance':
        return 'Finance solution'
    if k == 'Enterprise':
        return 'Innovative enterprise'
    words = ' '.join([item.get('name', ''), item.get('how', '')])
    if AI_RX.search(words):
        return 'SI innovation'
    if ROBOT_RX.search(words):
        return 'Robotics'
    return 'Innovation'


def lslug(label):
    return re.sub(r'[^a-z0-9]+', '-', label.lower()).strip('-')


def count_of(n, label):
    if label == 'Robotics':
        return '%d in robotics' % n
    return '%d %s' % (n, (PLURAL[label] if n != 1 else label).lower().replace('si ', 'SI '))

def esc(s):
    """HTML-escape, curl straight apostrophes, and write every non-ASCII character as an entity."""
    s = html.escape(str(s if s is not None else ''), quote=True).replace('&#x27;', '&#8217;')
    return ''.join(c if ord(c) < 128 else '&#%d;' % ord(c) for c in s)


def plain(s):
    return re.sub(r"['’\"]", '', str(s or '')).lower()


def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)


def nation_name(j):
    n = j.get('nation')
    return n if isinstance(n, str) else (n or {}).get('name', '')


def money(fig):
    return bool(re.search(r'[$€£¥]|\b(USD|EUR|GBP|INR|KWD|CHF|AED|BGN|CZK|FCFA|N\$|C\$|A\$)\b',
                          str(fig or '')))


def deal_date(text, upto):
    """The most recent dated event named in a deal's detail line, up to the build date (a programme's end
    date is not an event), as (year, month), else (year, 0), else (0, 0)."""
    best = None
    for d, mon, y in re.findall(r'(\d{1,2})?\s*(' + '|'.join(MONTHS) + r')\s+(\d{4})', text):
        k = (int(y), MONTHS.index(mon) + 1)
        if k <= upto and (best is None or k > best):
            best = k
    if best:
        return best
    ys = [int(y) for y in re.findall(r'\b(20[12]\d)\b', text) if int(y) <= upto[0]]
    return (max(ys), 0) if ys else (0, 0)


def build(slug):
    std = load('data/standards/%s.json' % slug)
    name, lower = std['name'], std['name'].lower()
    ca = load('data/capital-architecture.json')
    lib = {i['id']: i for f in ca['index']['families'] for i in f['items']}
    cats = {c['cat']: c['label'] for c in ca['record']['by']}
    bp = {o['slug']: o for o in load('data/blueprints.json')['open']}

    nations = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json'))):
        s = os.path.splitext(os.path.basename(f))[0]
        try:
            j = load('data/%s.json' % s)
        except ValueError:
            continue
        if isinstance(j, dict) and 'capital' in j and 'guarantees' in j:
            nations[s] = j

    def url_of(s):
        return (bp.get(s) or {}).get('url', 'https://perfectnations.com/blueprints/%s/' % s)

    by_name = {nation_name(j): s for s, j in nations.items()}

    # ---- the Solutions ----
    sols = []
    for it in std['solutions']:
        r = dict(it)
        if it.get('lib'):
            li = lib[it['lib']]
            for k in ('how', 'year', 'figure', 'label', 'source', 'url'):
                r.setdefault(k, li.get(k))
            r.setdefault('slug', li.get('nation'))
            if r.get('slug') in nations:
                r.setdefault('where', nation_name(nations[r['slug']]))
        sols.append(r)
    for r in sols:
        r['label'] = label_of(r)
    kinds = [k for k in LABELS if any(s['label'] == k for s in sols)]
    sol_rows = []
    for i, s in enumerate(sols, 1):
        where = esc(s.get('where', ''))
        if s.get('slug') in nations:
            where = '<a class="st-nat" href="%s">%s</a>' % (esc(url_of(s['slug'])), where)
        fig_cls = 'st-fig' if money(s.get('figure')) else 'st-fig is-plain'
        sol_rows.append(
            '<tr data-k="%s"><td><span class="st-nm">%s</span><span class="st-how">%s</span></td>'
            '<td><span class="st-pill k-%s">%s</span></td>'
            '<td class="r">%s<span class="st-sm">%s</span></td>'
            '<td class="n"><span class="%s">%s</span><span class="st-sm">%s</span></td>'
            '<td><a class="st-src" href="%s" target="_blank" rel="noopener">%s</a></td></tr>'
            % (lslug(s['label']), esc(s['name']), esc(s.get('how', '')), s['kind'].lower(), esc(s['label']), where,
               esc(s.get('year', '')), fig_cls, esc(s.get('figure', '')), esc(s.get('label', '')),
               esc(s.get('url', '')), esc(s.get('source', ''))))
    kind_btns = ['<button type="button" class="st-f" data-k="all" aria-pressed="true">All<em>%d</em></button>' % len(sols)]
    for k in kinds:
        kind_btns.append('<button type="button" class="st-f" data-k="%s" aria-pressed="false">%s<em>%d</em></button>'
                         % (lslug(k), PLURAL[k], sum(1 for s in sols if s['label'] == k)))

    # ---- the deals ----
    rx, rxn = re.compile(std['match'], re.I), re.compile(std['not'], re.I) if std.get('not') else None
    excl, expre = set(std.get('exclude', [])), tuple(std.get('exclude_prefix', []))
    upto = tuple(int(x) for x in std['updated'].split('-')[:2])
    fuel = deals_index.fuel_rule(std)
    deals, apart, fuels = [], [], {}
    for s, j in nations.items():
        for r in j['capital'].get('register', []):
            t = ' '.join(str(r.get(k, '')) for k in ('name', 'detail'))
            if not rx.search(t) or (rxn and rxn.search(t)):
                continue
            if r['name'] in excl or r['name'].startswith(expre) or r.get('cat') == 'humanitarian':
                continue
            fc = deals_index.fuel_class(t, fuel)
            fuels[id(r)] = fc
            (apart if fc == 'apart' else deals).append((s, j, r, deal_date(str(r.get('detail', '')), upto)))
    deals.sort(key=lambda d: (d[3], nation_name(d[1])), reverse=True)
    apart.sort(key=lambda d: (d[3], nation_name(d[1])), reverse=True)
    dnat = sorted({d[0] for d in deals})
    deal_rows, catn = [], {}

    def row(s, j, r, dt):
        nm = nation_name(j)
        by = [b for b in r.get('by', []) if b]
        byt = ' &#183; '.join(esc(b) for b in by[:3]) + (' +%d' % (len(by) - 3) if len(by) > 3 else '')
        when = ('%s %d' % (SHORT[dt[1] - 1], dt[0]) if dt[1] else str(dt[0])) if dt[0] else ''
        cat = r.get('cat', 'other')
        amt_cls = 'st-amt' if r.get('money') else 'st-amt is-plain'
        detail = str(r.get('detail', ''))
        detail = detail if len(detail) <= 96 else detail[:93].rsplit(' ', 1)[0] + '...'
        link = ('<a href="%s" target="_blank" rel="noopener">%s</a>'
                % (esc(r['url']), esc(r['name']))) if r.get('url') else esc(r['name'])
        if fuel and fuels.get(id(r)) == 'mixed':
            link += ' <span class="st-fuel">%s</span>' % esc(std['fuel']['mixed'])
        return (
            '<tr class="st-d" data-c="%s" data-s="%s"><td><a class="st-nat" href="%s">%s</a>'
            '<span class="st-sm">%s</span></td><td><span class="st-dn">%s</span>'
            '<span class="st-sm">%s</span></td><td class="n"><span class="%s">%s</span></td>'
            '<td><span class="st-stat">%s</span></td>'
            '<td><span class="st-by">%s</span></td></tr>'
            % (esc(cat), esc(plain(' '.join([nm, r['name']] + by))), esc(url_of(s)), esc(nm), esc(when), link,
               esc(detail), amt_cls, esc(r.get('amount', '')), esc(r.get('status', '')), byt))

    for s, j, r, dt in deals:
        cat = r.get('cat', 'other')
        catn[cat] = catn.get(cat, 0) + 1
        deal_rows.append(row(s, j, r, dt))
    apart_html = ''
    if apart:
        apart_html = (
            '<div class="st-apart"><p class="st-k">Shown apart</p><h3 class="st-h3">%s<em>%d</em></h3><p class="st-sub">%s</p>'
            '<div class="st-tw"><table class="st-t" id="st-at"><thead><tr><th>Nation</th><th>Deal</th><th class="n">Amount</th>'
            '<th>Status</th><th>Investors</th></tr></thead><tbody>%s</tbody></table></div></div>'
            % (esc(std['fuel']['apart']), len(apart), esc(std['fuel']['apart_note']), ''.join(row(*a) for a in apart)))
    deal_rows.append('<tr class="st-empty" hidden><td colspan="5">No deal matches that search.</td></tr>')
    deal_rows.append(
        '<tr class="st-lock"><td colspan="5"><div class="st-lockrow"><p><b>Co-Designers</b>All <span data-n>%d'
        '</span> %s deals on record, each with its source, and the spreadsheet to download.</p>'
        '<a class="st-btn is-ink is-gold" href="https://app.perfectnations.com/sign-in" target="_blank" rel="noopener">Become a Co-Designer</a>'
        '</div></td></tr>' % (len(deals), lower))
    order = [c['cat'] for c in ca['record']['by']]
    cat_btns = ['<button type="button" class="st-f" data-c="all" aria-pressed="true">All<em>%d</em></button>' % len(deals)]
    for c in sorted(catn, key=lambda c: (order.index(c) if c in order else 99, c)):
        cat_btns.append('<button type="button" class="st-f" data-c="%s" aria-pressed="false">%s<em>%d</em></button>'
                        % (esc(c), esc(cats.get(c, c.title())), catn[c]))

    # ---- the investors: groups active in two nations or more ----
    inv = {}
    for s, j, r, dt in deals:
        for g in deals_index.funders(r, nation_name(j)):
            e = inv.setdefault(g, {'deals': 0, 'nations': set()})
            e['deals'] += 1
            e['nations'].add(s)
    league = sorted([(g, e['deals'], len(e['nations'])) for g, e in inv.items() if len(e['nations']) >= 2],
                    key=lambda x: (-x[1], -x[2], x[0]))[:10]
    top = league[0][1] if league else 1
    inv_rows = []
    for i, (g, d, n) in enumerate(league, 1):
        inv_rows.append('<tr><td class="st-rk">%02d</td><td><a class="st-nat st-nm" href="https://perfectnations.com/funders/#%s">%s</a></td>'
                        '<td><span class="st-bar"><i style="width:%d%%"></i><b>%d<span class="st-u"> deals</span></b></span></td>'
                        '<td class="n"><b>%d</b><span class="st-u"> %s</span></td></tr>'
                        % (i, deals_index.slug(g), esc(g), max(4, round(100 * d / top)), d, n, 'nation' if n == 1 else 'nations'))

    # ---- the nations, from each blueprint ----
    rows = []
    furthest = 0
    ind, setby = std.get('indicator', name), set(std.get('set_by', [name]))
    measures = std['measures']
    for s, j in nations.items():
        g = next((x for x in j.get('guarantees', []) if x.get('name') == ind), None)
        if j.get('coverage', {}).get('set_by') in setby:
            furthest += 1
        if not g or g.get('value') is None:
            continue
        note = str(g.get('note', ''))
        m = next((x['key'] for x in measures if re.search(x['match'], note, re.I)), None)
        if m:
            rows.append((m, float(g['value']), s, j, g))
    labels = {x['key']: x['label'] for x in measures}
    nrow_html = []
    for m in [x['key'] for x in measures]:
        sub = sorted([r for r in rows if r[0] == m], key=lambda r: (r[1], nation_name(r[3])))
        for i, (m_, v, s, j, g) in enumerate(sub, 1):
            nd = sum(1 for d in deals if d[0] == s)
            flag = '<span class="st-flag">Furthest standard</span>' if j.get('coverage', {}).get('set_by') in setby else ''
            nrow_html.append(
                '<tr data-m="%s"><td class="st-rk">%02d</td><td><a class="st-nat" href="%s">%s</a>%s</td>'
                '<td><span class="st-cov"><span class="st-trk"><i style="width:%s%%"></i></span><b>%s</b></span>'
                '<a class="st-src" href="%s" target="_blank" rel="noopener">%s</a></td>'
                '<td class="n"><b>%d</b><span class="st-u"> %s</span></td>'
                '<td><a class="st-go" href="%s">Open &#8594;</a></td></tr>'
                % (m, i, esc(url_of(s)), esc(nation_name(j)), flag, ('%.1f' % max(1.5, min(100.0, v))).rstrip('0').rstrip('.'),
                   esc(g.get('display', '')), esc(g.get('url', '')), esc(g.get('source', '')), nd,
                   'deal' if nd == 1 else 'deals', esc(url_of(s))))
    meas = ''.join('<button type="button" class="st-f" data-m="%s" aria-pressed="%s">%s<em>%d</em></button>'
                   % (x['key'], 'true' if i == 0 else 'false', esc(x['label']), sum(1 for r in rows if r[0] == x['key']))
                   for i, x in enumerate(measures) if any(r[0] == x['key'] for r in rows))

    # ---- the profile ----
    built = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(ROOT, 'data', 'standards', '*.json'))}
    chips = []
    for i, n in enumerate(STANDARDS, 1):
        sl = n.lower()
        if sl == slug:
            chips.append('<span class="st-chip" aria-current="page"><i>%d</i>%s</span>' % (i, n))
        elif sl in built:
            chips.append('<a class="st-chip" href="https://perfectnations.com/%s/"><i>%d</i>%s</a>' % (sl, i, n))
        else:
            chips.append('<span class="st-chip" title="Opening soon"><i>%d</i>%s</span>' % (i, n))
    chips.append('<a class="st-chip" href="https://perfectnations.com/enablers/"><i>+</i>Enablers</a>')
    gap = std['gap']
    snap = site_data.load('counts')
    db_n, db_k = (int(snap['std'][name][0]), int(snap['std'][name][1])) if snap and name in snap.get('std', {}) else (len(deals), len(dnat))
    kpis = ''.join([
        '<div class="st-kpi"><b>%s</b><span>%s</span><a href="%s" target="_blank" rel="noopener">%s</a></div>'
        % (esc(gap['figure']), esc(gap['label']), esc(gap['url']), esc(gap['source'])),
        ('<div class="st-kpi"><b data-pn-n="std.%s.0">%s</b><span>%s deals in the Perfect Nations deal database, in '
         '<span data-pn-n="std.%s.1">%d</span> nations</span><a href="%s" target="_blank" rel="noopener">Co-Designers open every one in the app</a></div>'
         % (name, '{:,}'.format(db_n), lower, name, db_k, site_data.APP)),
        '<div class="st-kpi"><b>%d</b><span>proven: %s</span></div>'
        % (len(sols), ', '.join(count_of(sum(1 for s in sols if s['label'] == k), k) for k in kinds)),
        '<div class="st-kpi"><b>%d</b><span>nations where %s is the standard furthest from reach</span></div>'
        % (furthest, lower),
    ])
    tabs = ''.join('<a class="st-tab" href="#st-%s">%s<em>%d</em></a>' % (k, t, n) for k, t, n in [
        ('solutions', 'What works', len(sols)), ('deals', 'Deals', len(deals)), ('investors', 'Investors', len(league)),
        ('nations', 'Nations', len(rows))])

    d = std['updated'].split('-')
    asof = '%d %s %s' % (int(d[2]), MONTHS[int(d[1]) - 1], d[0])
    with open(os.path.join(ROOT, 'src', 'standard.html'), encoding='utf-8') as f:
        page = f.read()
    rep = {
        '__ROOTID__': 'pn-std-%s' % slug, '__SLUG__': slug, '__NAME__': esc(name), '__LOWER__': esc(lower),
        '__NO__': '%d' % std['no'], '__SDG__': esc(std.get('sdg', '')), '__LINE__': esc(std['line']), '__LEAD__': esc(std['lead']),
        '__VERSION__': VERSION, '__DATE__': std['updated'], '__ASOF__': asof, '__LIMIT__': str(LIMIT),
    }
    for k, v in rep.items():
        page = page.replace(k, v)
    if re.findall(r'__[A-Z]+__', page):
        sys.exit('unfilled tokens: %s' % re.findall(r'__[A-Z]+__', page))
    # v1.3: the Concepts for this standard (the first standard of each Concept), on State of Nations
    n_con = len(CONCEPTS.for_standard(name))
    con_url = 'https://perfectnations.com/state-of-nations/#concepts' + ('-%s' % CONCEPTS.slug_of(name) if n_con else '')
    if n_con:
        con_line = ('<b>Not yet in place:</b> %d Perfect Nations Concept%s for %s, open to any nation or financier to take forward.'
                    % (n_con, '' if n_con == 1 else 's', esc(lower)))
    else:
        con_line = ('<b>Not yet in place:</b> Perfect Nations Concepts are ideas for nations, open to any nation or financier to take forward.')
    con_line += '<a href="%s">Read the Concepts</a>' % con_url
    slots = {
        'concepts': con_line,
        'chips': ''.join(chips), 'icon': ICONS.get(slug, DEFAULT_ICON), 'kpis': kpis, 'tabs': tabs,
        'kinds': ''.join(kind_btns), 'solutions': ''.join(sol_rows), 'n-deals': str(len(deals)),
        'n-dnat': str(len(dnat)), 'cats': ''.join(cat_btns), 'deals': ''.join(deal_rows), 'investors': ''.join(inv_rows),
        'apart': apart_html,
        'dball': (' <a href="%s" target="_blank" rel="noopener">All <span data-pn-n="std.%s.0">%s</span> %s deals in the Perfect Nations '
                  'deal database, from IFC, DFC and INDIGO too, are open to members in the app.</a>' % (site_data.APP, name, '{:,}'.format(db_n), esc(lower))),
        'live': '<script><!--%s//--></script>' % live_deals.live_js(0),
        'measures': meas, 'nations': ''.join(nrow_html), 'ncol': esc(std['ncol']), 'nsub': esc(std['nsub']),
    }
    for k, v in slots.items():
        page = page.replace('<!--pn:%s-->' % k, v)
    left = re.findall(r'<!--pn:[\w-]+-->', page)
    if left:
        sys.exit('unfilled: %s' % left)
    bad = [c for c in page if ord(c) > 127]
    if bad:
        sys.exit('non-ASCII characters: %r' % sorted(set(bad))[:10])
    first = re.search(r'\bid="(pn-[^"]+)"', page)
    if not first or first.group(1) != 'pn-std-%s' % slug:
        sys.exit('the first pn- id must be pn-std-%s' % slug)
    out = os.path.join(ROOT, 'pages', 'standard-%s.html' % slug)
    page = TS.unlink(page)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/standard-%s.html v%s: %d Solutions, %d deals in %d nations, %d investors, %d nations ranked, '
          '%d characters' % (slug, VERSION, len(sols), len(deals), len(dnat), len(league), len(rows), len(page)))


if __name__ == '__main__':
    todo = sys.argv[1:] or sorted(os.path.splitext(os.path.basename(p))[0]
                                  for p in glob.glob(os.path.join(ROOT, 'data', 'standards', '*.json')))
    for s in todo:
        build(s)
