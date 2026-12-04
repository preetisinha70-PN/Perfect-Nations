#!/usr/bin/env python3
"""Build a nation's Data Room (pages/data-room-<slug>.html, root pn-dr-<slug>, and the sealed
data/vault/dr-<slug>.sealed.json, members set dr-<slug>).

v1.0 (3 Dec 2026), Preeti Sinha, Founder: the Data Room promised on the blueprint, Barbados first, in four rooms:

  1. Capital already committed: the nation's capital instruments register (data/<slug>.json), line by line.
  2. The Living Line: where the nation stands on each of the seven standards (the coverage its blueprint publishes,
     free), and the cost of each standard a person a year and the Gap (a Perfect Nations estimate, members only).
  3. The asset ledger: what the nation owns, in eight classes, each line with its primary source.
  4. The PN Pipeline: the nation's development finance deals coming to market and closed, read by the rules of the PN
     Pipeline (tools/build_pn_pipeline.py), and the peer deals with the same structures in other nations.

The private input (the asset ledger, the cost of each standard, what is still to be confirmed) is kept in the claude.ai
Project as data-rooms/<slug>.json and copied to .local-dr/<slug>.json, which git never sees (.git/info/exclude). It is
never written to this public repository in plain form: tools/vault.py seals the whole room for perfectnations.com
alone, and the page carries only the first lines of each room and the count behind every filter.

    python3 tools/build_data_room.py barbados [--input .local-dr/barbados.json]

v1.1 (3 Dec 2026), Preeti Sinha, Founder: "Add the sovereign ratings from all 3 rating agencies on the top of the data
room" (free, from data/<slug>.json, key ratings) and "this living line should be highlighted. This is a major calculation
by perfect nations" (the Living Line in sum opens Room 2, as a Perfect Nations calculation; locked until a member signs in).

PN_DR_PREVIEW=/tmp/x.json writes the open room outside the repository for a local member preview; never commit it.
"""
import argparse
import json
import os
import re
import sys
import urllib.parse
from collections import Counter, OrderedDict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402
import build_pn_pipeline as BP  # noqa: E402
from build_standards import esc, SVG  # noqa: E402
from build_league import base_parts, fill  # noqa: E402
from vault import seal  # noqa: E402

VERSION = '1.3'  # 1.3: Perfect Nations Analysis, five findings with charts, guidelines for the Blueprint and comparables for other nations (Preeti Sinha, Founder, 3 Dec 2026)  # 1.2: The Asset Ledger, capitalised as a title (Preeti Sinha, Founder, 3 Dec 2026: "Capitalize A and L")  # 1.1: the sovereign ratings at the top; the Living Line in sum, highlighted (Preeti Sinha, Founder, 3 Dec 2026)
ASOF = BP.ASOF
LIMIT = 3  # the free lines in each room
SITE = 'https://perfectnations.com'
ICON = SVG % ('<rect x="7" y="9" width="34" height="28" rx="3"/><circle cx="24" cy="23" r="7"/>'
              '<path d="M24 16v-3M24 33v-3M17 23h-3M34 23h-3M12 37v4M36 37v4"/>')
CAT = OrderedDict([('multi', 'Development banks'), ('govt', 'The Government'), ('bilat', 'Partner governments'),
                   ('regional', 'Regional'), ('private', 'Private capital'), ('impact', 'Impact funds'),
                   ('humanitarian', 'Humanitarian')])
STD = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
CLASSES = ['Land', 'Minerals and hydrocarbons', 'Water', 'Coast and ocean', 'Energy', 'Forest and natural capital',
           'Institutions', 'People']
SETS = OrderedDict([('c', 'Coming to market'), ('b', '%s, closed'), ('s', 'Peer debt conversions'),
                    ('g', 'Peer guaranteed loans')])
HEADS = {'cap': ['Instrument', 'Amount', 'Status', 'Funders'],
         'll': ['Standard', 'Where the nation stands', 'Cost a person a year', 'The Gap a year'],
         'al': ['Asset', 'Figure', 'Year', 'Source'],
         'pl': ['Deal', 'Amount', 'Status', 'Structure and funders']}
NAMES = {'cap': 'Capital already committed', 'll': 'The Living Line', 'al': 'The Asset Ledger', 'pl': 'The PN Pipeline'}


def key_of(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def link(url, text, cls=''):
    if url and str(url).startswith('#'):
        return '<a%s href="%s">%s</a>' % (' class="%s"' % cls if cls else '', esc(url), esc(text))
    if url and str(url).startswith('https://'):
        return '<a%s href="%s" target="_blank" rel="noopener">%s</a>' % (' class="%s"' % cls if cls else '', esc(url), esc(text))
    return esc(text)


def who(by, n=3):
    by = [b for b in by or [] if b]
    return ' &#183; '.join(esc(b) for b in by[:n]) + (' +%d' % (len(by) - n) if len(by) > n else '')


def usd(v, digits=0):
    if v >= 1e6:
        return 'US$%.1fm' % (v / 1e6)
    return ('US${:,.%df}' % digits).format(v)


def capital(d):
    rows = []
    for x in (d.get('capital') or {}).get('register') or []:
        if not x.get('name'):
            continue
        name = '<span class="st-dn">%s</span><span class="st-sm">%s</span>' % (link(x.get('url'), x['name']), esc(x.get('detail', '')))
        amt = '<span class="st-amt%s">%s</span>' % ('' if x.get('money') else ' is-plain', esc(x.get('amount', '')))
        rows.append([x.get('cat') or 'govt', name, amt, '<span class="st-stat">%s</span>' % esc(x.get('status', '')),
                     '<span class="st-by">%s</span>' % who(x.get('by')), x.get('url') or ''])
    return rows


def living_line(d, private):
    g = {x['name'].rstrip('s'): x for x in d.get('guarantees') or []}
    cost = {r[0]: r for r in ((private.get('living_line') or {}).get('rows') or [])}
    free, full = [], []
    for s in STD:
        x = g.get(s)
        if not x:
            continue
        v = max(0.0, min(100.0, float(x.get('value') or 0)))
        c1 = '<span class="st-dn">%s</span><span class="st-sm">%s</span>' % (esc(s), esc(x.get('note', '')))
        c2 = ('<span class="st-cov"><span class="st-trk"><i style="width:%.1f%%"></i></span><b>%s</b></span>%s'
              % (v, esc(x.get('display', '')), link(x.get('url'), x.get('source', ''), 'st-src')))
        free.append([s, c1, c2, None, None, x.get('url') or ''])
        r = cost.get(s)
        if r and r[1] is not None:
            c3 = '<span class="dr-fig">%s</span><span class="st-sm">a person a year</span>%s' % (usd(r[1], 2), link(r[4], r[3], 'st-src'))
            c4 = ('<span class="dr-fig">%s</span><span class="st-sm">%s</span>'
                  % (usd(r[2]) if r[2] else 'None', 'upper bound' if r[2] else 'every citizen above the line'))
        elif r:
            c3 = '<span class="st-sm">%s</span>' % esc(r[3])
            c4 = '<span class="st-sm">With livelihood</span>'
        else:
            c3 = c4 = '<span class="st-sm">Not yet priced</span>'
        full.append([s, c1, c2, c3, c4, (r[4] if r else '') or x.get('url') or ''])
    ll = private.get('living_line') or {}
    sumd = None
    if ll:
        sumd = {'figs': [[esc(ll['perfect_capita']), 'a person a year: the cost of the seven standards for one citizen'],
                         [esc(ll['price']), 'a year: the price of the Living Line for every citizen'],
                         [esc(ll['gap']), 'a year at most: the Gap, %s' % esc(ll['gap_share'])]],
                'notes': [esc(n) for n in ll.get('notes') or []] + [esc('Population %s; %s.' % (ll['population'], ll['currency']))]}
    return free, full, sumd


def ledger(private):
    rows = []
    for c, item, fig, year, src, url in private.get('ledger') or []:
        rows.append([key_of(c), '<span class="st-dn">%s</span><span class="st-sm">%s</span>' % (esc(item), esc(c)),
                     '<span class="dr-fig">%s</span>' % esc(fig), '<span class="st-stat">%s</span>' % esc(year),
                     link(url, src, 'st-src'), url])
    unc = [[esc(c), esc(t)] for c, t in (private.get('uncounted') or {}).items()]
    return rows, unc, [esc(x) for x in private.get('open') or []]


def pipeline(name):
    rules, labels, deals, coming, closed, wall = BP.build_data()
    mine_c = sorted([x for x in coming if x['name_of_nation'] == name], key=lambda x: x['date'], reverse=True)
    mine_b = sorted([x for x in closed if x['name_of_nation'] == name], key=lambda x: x['date'], reverse=True)
    peers = [x for x in closed if x['name_of_nation'] != name]
    swaps = sorted([x for x in peers if x['product'] == 'swaps'], key=lambda x: x['date'], reverse=True)
    guar = sorted([x for x in peers if x['product'] == 'guarantees' and x['type'] == 'govt'
                   and rules['_dev'].search('%s · %s' % (x['deal'], ' · '.join(b for b in x['by'] if b)))],
                  key=lambda x: x['date'], reverse=True)
    rows = []
    for f, xs in (('c', mine_c), ('b', mine_b), ('s', swaps), ('g', guar)):
        for x in xs:
            when = di.when((int(x['date'][:4]), int(x['date'][5:7]))) if x['date'] and int(x['date'][5:7] or 0) else x['date'][:4]
            detail = str(x['detail'])
            detail = detail if len(detail) <= 140 else detail[:137].rsplit(' ', 1)[0] + '...'
            place = '' if f in ('c', 'b') else '%s &#183; ' % esc(x['name_of_nation'])
            c1 = '<span class="st-dn">%s</span><span class="st-sm">%s%s</span>' % (link(x['url'], x['deal']), place, esc(detail))
            c2 = '<span class="st-amt%s">%s</span>' % ('' if x['money'] else ' is-plain', esc(x['amount']))
            c3 = '<span class="st-stat">%s</span><span class="st-sm">%s</span>' % (esc(x['status']), esc(when))
            c4 = '<span class="st-kind">%s</span><span class="st-by">%s</span>' % (esc(labels[x['product']]), who(x['by'], 2))
            rows.append([f, c1, c2, c3, c4, x['url'] or ''])

    def span(xs):
        ys = sorted({x['date'][:4] for x in xs if x['date']})
        return ys[0] if len(ys) == 1 else '%s to %s' % (ys[0], ys[-1]) if ys else ''
    sets = [
        ('c', len(mine_c), 'Coming to market', 'Announced or approved for %s and not yet closed.' % name),
        ('b', len(mine_b), '%s, closed' % name, 'What %s has closed, %s, with the terms each source publishes.' % (name, span(mine_b))),
        ('s', len(swaps), 'Peer debt conversions', 'Debt bought back or converted, the savings put to nature, climate or development: in %d nations, %s.'
         % (len({x['name_of_nation'] for x in swaps}), span(swaps))),
        ('g', len(guar), 'Peer guaranteed loans', 'Loans to governments under a development bank or export credit guarantee: in %d nations, %s.'
         % (len({x['name_of_nation'] for x in guar}), span(guar))),
    ]
    return rows, sets


def btns(counts, labels, total):
    out = ['<button type="button" class="st-f" data-f="all" aria-pressed="true">All<em>%d</em></button>' % total]
    for k, lab in labels:
        if counts.get(k):
            out.append('<button type="button" class="st-f" data-f="%s" aria-pressed="false">%s<em>%d</em></button>' % (k, esc(lab), counts[k]))
    return ''.join(out)


OUTLOOK = {'positive': '&#8599;', 'stable': '&#8594;', 'negative': '&#8600;', 'developing': '&#8597;'}


def ratings(d):
    """v1.1: the nation's sovereign credit ratings, one card an agency, as data/<slug>.json (key ratings) records them,
    each with its date and its source. Empty if the nation has none on record."""
    r = d.get('ratings') or {}
    cards = []
    for x in r.get('items') or []:
        if not (x.get('agency') and x.get('rating') and str(x.get('url', '')).startswith('https://')):
            continue
        y, m, dd = (x.get('date') or '--').split('-') if x.get('date') else ('', '', '')
        when = '%d %s %s' % (int(dd), di.MONTHS[int(m) - 1], y) if dd else ''
        o = (x.get('outlook') or '').strip()
        cards.append('<li><p class="dr-rt__a">%s</p><p class="dr-rt__r"><b>%s</b>%s</p><p class="dr-rt__d">%s</p>'
                     '<a class="dr-rt__s" href="%s" target="_blank" rel="noopener" title="%s">Source</a></li>'
                     % (esc(x['agency']), esc(x['rating']),
                        ('<em>%s %s<span class="dr-rt__o"> outlook</span></em>' % (OUTLOOK.get(o.lower(), ''), esc(o))) if o else '',
                        esc(' \u00b7 '.join(v for v in [x.get('action') or '', when] if v)), esc(x['url']), esc(x.get('source') or '')))
    if not cards:
        return ''
    return ('<div class="dr-rt" aria-labelledby="dr-rt-h"><p class="dr-rt__h" id="dr-rt-h">Sovereign credit ratings</p>'
            '<ul>%s</ul>%s</div>' % (''.join(cards), ('<p class="dr-rt__n">%s</p>' % esc(r['note'])) if r.get('note') else ''))


STD_GAP = ['Food', 'Livelihood', 'Health', 'Education', 'Water', 'Energy']


def pct(a, b):
    return 100.0 * a / b if b else 0.0


def money(v):
    t = 'US$%.1f billion' % (v / 1e9) if v >= 1e9 else 'US$%.1f million' % (v / 1e6)
    return t.replace('.0 ', ' ')


def r0(v):
    return '%d' % int(float(v) + 0.5)


WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
         'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']


def words(n):
    return WORDS[n] if 0 <= n < len(WORDS) else '{:,}'.format(n)


def and_list(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


def bars(rows, scale=100.0):
    """A row of labelled bars: rows of (label, [(value, class, text)], highlight)."""
    out = []
    for lab, vals, hi in rows:
        out.append('<div class="dr-bar%s"><span class="dr-bar__l">%s</span><span class="dr-bar__v">%s</span></div>'
                   % (' is-hi' if hi else '', lab, ''.join(
                       '<span class="dr-bar__t %s"><i style="width:%.1f%%"></i><b>%s</b></span>' % (c, max(0.0, min(100.0, pct(v, scale))), t)
                       for v, c, t in vals)))
    return '<div class="dr-bars">%s</div>' % ''.join(out)


def tiles(items):
    return '<ul class="dr-tiles">%s</ul>' % ''.join('<li><b>%s</b><span>%s</span></li>' % (a, b) for a, b in items)


def body(chart, shows, blueprint, others, sources):
    src = ' &#183; '.join(link(u, t) for t, u in sources if u)
    return ('%s<p class="dr-an__t">%s</p><dl class="dr-an__g"><div><dt>For the Blueprint</dt><dd>%s</dd></div>'
            '<div><dt>For other nations</dt><dd>%s</dd></div></dl>%s'
            % (chart, shows, blueprint, others, ('<p class="dr-an__s">Sources: %s</p>' % src) if src else ''))


def analysis(d, private):
    """v1.3 (Preeti Sinha, Founder, 3 Dec 2026: "draw some analysis, perfect nations analysis based on all the
    information provided ... proprietary data or comparables or analysis, which could be guidelines for Barbados for its
    blueprints or information comparables for other nations"): five findings, each computed from the rooms of this Data
    Room and the blueprints of its peers, with what it means for the nation's Blueprint and what other nations can take
    from it. The headlines are free; the findings, charts and guidelines are sealed for members. The readings (which
    capital is dedicated to which standard, what each conversion binds its savings to) are Perfect Nations judgements,
    kept in the private input (key analysis) and labelled as such."""
    an = private.get('analysis') or {}
    ll = private.get('living_line') or {}
    if not (an and ll.get('rows')):
        return [], []
    name = d['nation']
    pop = float(d.get('population') or 0)
    reg = {x['name']: x for x in (d.get('capital') or {}).get('register') or []}
    gap = {r[0]: float(r[2] or 0) for r in ll['rows']}
    gap_all = sum(gap.values())
    cap = Counter()
    for n, std, amt, why in an.get('capital_reading') or []:
        cap[std] += float(amt)
    cap_all = sum(cap.values())
    heads, bodies = [], []

    # 1. where the money goes, and where the Gap is
    top = max(gap, key=gap.get)
    rows = []
    for s in STD_GAP:
        g, c = pct(gap.get(s, 0), gap_all), pct(cap.get(s, 0), cap_all)
        lab = 'Livelihood, with shelter' if s == 'Livelihood' else s
        rows.append((esc(lab), [(g, 'is-gap', r0(g) + '%'), (c, 'is-cap', r0(c) + '%')], s == top))
    chart = ('<p class="dr-key"><span class="is-gap">Share of the Gap</span><span class="is-cap">Share of capital dedicated to the standard</span></p>' + bars(rows))
    touch = [t for t in an.get('touch_food') or [] if t in reg]
    led = sorted(((s, pct(v, cap_all)) for s, v in cap.items()), key=lambda x: -x[1])
    shares = ['%s %.0f%%' % (s.lower(), v) for s, v in led]
    shares = '%s holds %s' % (shares[0].split(' ')[0], ', '.join([shares[0].split(' ', 1)[1]] + shares[1:-1]) + ' and ' + shares[-1]) if len(shares) > 1 else shares[0]
    heads.append('%s carries most of the Gap and none of the capital dedicated to a standard.' % top)
    bodies.append(body(chart,
        esc('Of %s of development finance on record that Perfect Nations reads as dedicated to one of the seven standards, %s. %s %s, yet it is %.0f%% of the Gap: %s of %s a year.%s'
            % (money(cap_all), shares, top, 'holds none' if not cap.get(top) else 'holds %.0f%%' % pct(cap[top], cap_all), pct(gap[top], gap_all), money(gap[top]), money(gap_all),
               (' %s touch it in part: %s.' % ({1: 'One instrument does', 2: 'Two instruments', 3: 'Three instruments'}.get(len(touch), '%d instruments' % len(touch)), '; '.join(touch))) if touch else '')).replace('One instrument does touch', 'One instrument touches'),
        esc('Make %s the next standard %s finances: the next conversion, programme or guarantee should name farms, fisheries and the cost of a basket in its use of proceeds.' % (top.lower(), name)),
        esc('Set the capital already committed against the Gap, standard by standard, before choosing the next instrument. Money tends to follow the last crisis, not the largest gap.'),
        [('Room 1, the capital instruments register', '#dr-cap'), ('Room 2, the Living Line', '#dr-ll')]))

    # 2. how the nation compares with its peers
    peers = []
    for slug in an.get('peers') or []:
        try:
            pd_ = di.load_json('data/%s.json' % slug)
        except Exception:
            continue
        g = {x['name']: x for x in pd_.get('guarantees') or []}
        if g.get('Food', {}).get('value') is None or g.get('Health', {}).get('value') is None:
            continue
        yr = re.search(r'(20\d\d)', g['Food'].get('source', ''))
        peers.append((pd_['nation'], float(g['Food']['value']), yr.group(1) if yr else '', float(g['Health']['value']), g['Food'].get('url', '')))
    if len(peers) > 2:
        n = len(peers)
        food = sorted(peers, key=lambda r: -r[1])
        health = sorted(peers, key=lambda r: -r[3])
        fr = [r[0] for r in food].index(name) + 1
        hr = [r[0] for r in health].index(name) + 1
        ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh',
               'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth']
        ordn = lambda k: ORD[k - 1] if k <= len(ORD) else '%dth' % k
        word = ordn(hr).capitalize()
        below = [r for r in food if r[1] < dict((r[0], r[1]) for r in peers)[name]]
        chart = bars([('%s <small>%s</small>' % (esc(r[0]), r[2]), [(r[1], 'is-food', r0(r[1]) + '%')], r[0] == name) for r in food])
        heads.append('%s of %s %s members on health; %s on food.' % (word, words(n), an.get('peer_group', 'peer'), ordn(fr)))
        bodies.append(body(chart,
            esc('On the WHO service coverage index %s scores %s, %s of %s %s members. On food it is %s%% food secure (FAO), %s of %s: %s stand above it.'
                % (name, r0(dict((r[0], r[3]) for r in peers)[name]), ordn(hr) if hr > 1 else 'the highest', words(n), an.get('peer_group', ''),
                   r0(dict((r[0], r[1]) for r in peers)[name]), ordn(fr), words(n), and_list(r[0] for r in food[:fr - 1]))),
            esc('The health record shows the state can deliver a standard at scale. The Blueprint should put that capacity, and the finance behind it, to work on food.'),
            esc('%s members share the food gap: %s. A regional food instrument could serve them together.'
                % (words(len(below)).capitalize(), and_list('%s (%s%%)' % (r[0], r0(r[1])) for r in below))),
            [('FAO, through the World Bank, food insecurity (each nation’s latest year)', 'https://data.worldbank.org/indicator/SN.ITK.MSFI.ZS'),
             ('WHO, UHC service coverage index, 2023', 'https://www.who.int/data/gho/data/indicators/indicator-details/GHO/uhc-index-of-service-coverage')]))

    # 3. the debt conversions on record, and what they bind their savings to
    conv = an.get('conversions') or []
    if conv:
        bound = Counter(r[4] for r in conv)
        mine = [r for r in conv if r[0] == name]
        groups = sorted([('Ocean', 'Nature'), ('Energy',), ('Education',), ('Water',), ('Health',), ('Development',)], key=lambda g: -sum(bound[x] for x in g))
        chips = ''.join('<span class="dr-chip">%s<em>%d</em></span>' % (esc(' or '.join(g).lower().capitalize() if len(g) > 1 else g[0]), sum(bound[x] for x in g))
                        for g in groups if sum(bound[x] for x in g))
        chips += '<span class="dr-chip is-none">Food<em>0</em></span>'
        table = ('<table class="dr-mini"><thead><tr><th>Year</th><th>Nation</th><th>Conversion</th><th>Savings bound to</th></tr></thead><tbody>%s</tbody></table>'
                 % ''.join('<tr%s><td>%s</td><td>%s</td><td>%s <small>%s</small></td><td>%s</td></tr>'
                           % (' class="is-hi"' if r[0] == name else '', esc(r[1]), esc(r[0]), link(r[6], r[2]), esc(r[3]), esc(r[4])) for r in conv))
        heads.append('%s debt conversions on record; none yet bound to food.' % words(len(conv)).capitalize())
        bodies.append(body('<p class="dr-chips">%s</p>%s' % (chips, table),
            esc('Since %s, Perfect Nations records %s debt conversions: %s by %s and %s in %s other nations. Their savings are bound to %s. None is bound to food.'
                % (min(r[1] for r in conv), words(len(conv)), words(len(mine)), name, words(len(conv) - len(mine)), words(len({r[0] for r in conv if r[0] != name})),
                   and_list('%s (%d)' % (('the ocean or nature' if g == ('Ocean', 'Nature') else g[0].lower()), sum(bound[x] for x in g)) for g in groups if sum(bound[x] for x in g)))),
            esc('A food conversion would be the first on record. %s already works with the guarantors it would need: the Inter-American Development Bank, the World Bank Group, CAF, the Caribbean Development Bank and The Nature Conservancy.' % name),
            esc('The template travels: a guarantee from a development bank or an insurer, a cheaper commercial refinancing, and the savings bound by contract to one standard.'),
            []))

    # 4. the asset that can carry the weakest standard
    led_ = {r[1]: r[2] for r in private.get('ledger') or []}
    eez, land = led_.get('Exclusive economic zone', ''), led_.get('Land area', '')
    m1, m2 = re.search(r'([\d,]+)', eez), re.search(r'([\d,]+)', land)
    if m1 and m2 and led_.get('Fisheries'):
        ratio = float(m1.group(1).replace(',', '')) / float(m2.group(1).replace(',', ''))
        beryl = re.search(r'damaged (\d+) fishing vessels', (reg.get(next((k for k in reg if k.startswith('Hurricane Beryl')), ''), {}) or {}).get('text', ''))
        items = [('%d times' % round(ratio), 'more sea than land: %s of exclusive economic zone' % esc(eez)),
                 ('Over two-thirds', 'of landings are flying fish'),
                 ('1,000+', 'registered fishing vessels, at about 30 landing sites')]
        if beryl:
            items.append((beryl.group(1), 'fishing vessels damaged by Hurricane Beryl in 2024'))
        heads.append('The sea is the asset that can carry food.')
        bodies.append(body(tiles(items),
            esc('%s governs about %d times more sea than land. Its fishery lands 1.4 to 3.2 thousand tonnes a year (2000 to 2016), most of it flying fish, from over 1,000 registered vessels; Hurricane Beryl damaged %s of them. On land, %s is arable.'
                % (name, round(ratio), beryl.group(1) if beryl else 'many', led_.get('Arable land', '').replace(' of land', ' of the island'))),
            esc('Bind food finance to the fleet, the landing sites and sea farming first, where the asset is largest and the damage most recent; then to farms on the arable sixth of the island.'),
            esc('Island nations can read their exclusive economic zone as a food asset, not only a conservation one: six of the conversions on record bound their savings to the ocean or nature, and none to food from the sea.'),
            [('UNCTAD, Barbados country profile', 'https://dgff2021.unctad.org/wp-content/uploads/pdf/Dgff2021_Cp_052.pdf'),
             ('UNCTAD, Oceans Economy and Trade Strategy, Barbados', 'https://unctad.org/node/22306'),
             ('Room 1: Hurricane Beryl Emergency Recovery Operation', '#dr-cap')]))

    # 5. financed, not spent
    gdp = an.get('gdp') or {}
    if gdp.get('per_capita') and pop:
        gdp_all = float(gdp['per_capita']) * pop
        debt = led_.get('Public debt', '')
        rts = (d.get('ratings') or {}).get('items') or []
        health = next((v for k, v in [(r[0], r[2]) for r in an.get('capital_reading') or []] if k.startswith('Debt-for-Resilience')), 0)
        items = [('%.1f%%' % pct(gap[top], gdp_all), 'of GDP a year: the %s Gap' % top.lower()),
                 ('%.1f%%' % pct(gap_all, gdp_all), 'of GDP a year: the whole Gap, an upper bound'),
                 (esc(debt.split(' of GDP')[0]) if debt else '', 'of GDP in public debt%s' % ((', from %s' % re.search(r'from ([\d.]+%)', debt).group(1)) if re.search(r'from ([\d.]+%)', debt) else '')),
                 (' &#183; '.join(esc(r['rating']) for r in rts), 'Fitch, Moody’s and S&amp;P')]
        heads.append('%s can be financed, not spent: its Gap is %.1f%% of GDP a year.' % (top, pct(gap[top], gdp_all)))
        bodies.append(body(tiles([i for i in items if i[0]]),
            esc('The %s Gap, %s a year, is %.1f%% of GDP (%s: GDP per person of US$%s times %s people). Public debt is %s, every agency rates %s in the B range, and the 2026 health conversion funds %s without adding to the debt.'
                % (top.lower(), money(gap[top]), pct(gap[top], gdp_all), money(gdp_all), '{:,.2f}'.format(float(gdp['per_capita'])), '{:,}'.format(int(pop)),
                   debt.split(' at ')[0] if debt else 'falling', name, money(health) if health else 'health investment')),
            esc('Finance %s through a conversion and results-based programmes rather than the budget, so debt keeps falling while the Gap closes. A conversion on the 2026 scale funds about %s in all, less than one year of the %s Gap: pair it with private capital in fisheries and farms.'
                % (top.lower(), money(health), top.lower()) if health else 'Finance it through a conversion and results-based programmes rather than the budget.'),
            esc('Price the Gap as a share of GDP before choosing between the budget and a financing structure, and set it against what one conversion can fund.'),
            [(gdp.get('source', 'World Bank'), gdp.get('url', '')), ('Room 2, the Living Line', '#dr-ll'), ('The Asset Ledger: Central Bank of Barbados', 'https://www.centralbank.org.bb/news/economic-reviews/economic-review-january-june-2026')]))
    return heads, bodies

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slug')
    ap.add_argument('--input', help='the private Data Room input (default .local-dr/<slug>.json)')
    a = ap.parse_args()
    slug = a.slug
    src = a.input or os.path.join(ROOT, '.local-dr', '%s.json' % slug)
    if not os.path.exists(src):
        sys.exit('No private Data Room input at %s: copy data-rooms/%s.json from the claude.ai Project first. Nothing was written.' % (src, slug))
    with open(src, encoding='utf-8') as f:
        private = json.load(f)
    d = di.load_json('data/%s.json' % slug)
    name = d['nation']
    rootid, mset = 'pn-dr-%s' % slug, 'dr-%s' % slug
    page_url = '%s/blueprints/%s/data-room/' % (SITE, slug)
    blueprint = '%s/blueprints/%s/' % (SITE, slug)

    cap = capital(d)
    ll_free, ll_full, sumd = living_line(d, private)
    al, unc, open_ = ledger(private)
    pl, sets = pipeline(name)

    cnt = {'cap': Counter(), 'al': Counter(), 'pl': Counter()}
    for k, rows in (('cap', cap), ('al', al), ('pl', pl)):
        for r in rows:
            cnt[k]['all'] += 1
            cnt[k][r[0]] += 1
    d_ = ASOF.split('-')
    asof = '%d %s %s' % (int(d_[2]), di.MONTHS[int(d_[1]) - 1], d_[0])
    heads = dict(HEADS, ll=['Standard', 'Where %s stands' % name, 'Cost a person a year', 'The Gap a year'])
    an_heads, an_bodies = analysis(d, private)
    full = {'about': 'The %s Data Room, built by tools/build_data_room.py; do not edit by hand.' % name,
            'nation': esc(name), 'updated': ASOF, 'heads': heads, 'names': NAMES,
            'cap': cap, 'll': ll_full, 'al': al, 'pl': pl, 'sum': sumd, 'unc': unc, 'open': open_, 'an': an_bodies}
    print('data/vault/%s.sealed.json: %s' % (mset, seal(
        'data/vault/%s.sealed.json' % mset, json.dumps(full, ensure_ascii=True, separators=(',', ':')),
        'The %s Data Room, sealed for perfectnations.com (members only). Built by tools/build_data_room.py; do not edit.' % name)))
    if os.environ.get('PN_DR_PREVIEW'):
        with open(os.environ['PN_DR_PREVIEW'], 'w', encoding='utf-8') as fh:
            json.dump(full, fh, ensure_ascii=True, separators=(',', ':'))

    free = {'cap': cap[:LIMIT], 'll': ll_free, 'al': al[:LIMIT], 'pl': pl[:LIMIT],
            'cnt': {k: dict(v) for k, v in cnt.items()}}
    page_data = json.dumps(free, ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')

    n_b = sum(1 for r in pl if r[0] in ('c', 'b'))
    n_p = sum(1 for r in pl if r[0] in ('s', 'g'))
    kpis = ''.join([
        '<div class="st-kpi"><b>%d</b><span>lines of capital already committed, each with its source</span></div>' % len(cap),
        '<div class="st-kpi"><b>%d</b><span>standards on the Living Line, with the cost and the Gap for each</span></div>' % len(ll_free),
        '<div class="st-kpi"><b>%d</b><span>assets in the asset ledger, in %d classes</span></div>' % (len(al), len({r[0] for r in al})),
        '<div class="st-kpi"><b>%d</b><span>deals for %s in the PN Pipeline, and %d peer deals to price the next one against</span></div>' % (n_b, esc(name), n_p),
    ])
    an_cards = ''.join(
        '<article class="dr-an__c"><p class="dr-an__n">%02d</p><h3 class="dr-an__h">%s</h3><div class="dr-an__b" data-an="%d">'
        '<p class="dr-an__lk"><span></span><span></span><span></span>%s</p></div></article>'
        % (i + 1, esc(h), i, '<em>The finding, the chart and the guideline in the Deal Maker Portal</em>') for i, h in enumerate(an_heads))
    tabs = ''.join('<a class="st-tab" href="#%s">%s<em>%s</em></a>' % (h, t, n) for h, t, n in ([
        ('dr-an', 'Analysis', len(an_heads))] if an_heads else []) + [
        ('dr-cap', 'Capital committed', len(cap)), ('dr-ll', 'The Living Line', len(ll_free)),
        ('dr-al', 'The Asset Ledger', len(al)), ('dr-pl', 'The PN Pipeline', len(pl))])
    nav = ('<a class="st-chip" href="%s">The %s Blueprint</a><span class="st-chip" aria-current="page">Data Room</span>'
           '<a class="st-chip" href="%s/pipeline/">Pipeline</a><a class="st-chip" href="%s/league-tables/">League Tables</a>'
           '<a class="st-chip" href="%s/state-of-nations/">State of Nations</a>' % (esc(blueprint), esc(name), SITE, SITE, SITE))
    cap_lab = [(k, v) for k, v in CAT.items()]
    al_lab = [(key_of(c), c) for c in CLASSES]
    pl_lab = [(k, v % name if '%s' in v else v) for k, v in SETS.items()]
    setcards = ''.join('<li><b>%d</b><i>%s</i>%s</li>' % (n, esc(t), esc(s)) for k, n, t, s in sets if n)

    css, common = base_parts()
    with open(os.path.join(ROOT, 'src', 'data-room.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common)
    signin = '%s/login/?redirect_to=%s' % (SITE, urllib.parse.quote(page_url, safe=''))
    gov = '%s/contact/?about=nations-access&amp;country=%s' % (SITE, urllib.parse.quote(name))
    page = fill(page, {'__ROOTID__': rootid, '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof,
                       '__LIMIT__': str(LIMIT), '__NATION__': esc(name), '__SLUG__': slug, '__SET__': mset,
                       '__SIGNIN__': esc(signin), '__GOV__': gov, '__BLUEPRINT__': esc(blueprint)},
                {'nav': nav, 'icon': ICON, 'kpis': kpis, 'ratings': ratings(d), 'tabs': tabs, 'n-cap': str(len(cap)), 'n-al': str(len(al)),
                 'capbtn': btns(cnt['cap'], cap_lab, len(cap)), 'albtn': btns(cnt['al'], al_lab, len(al)),
                 'plbtn': btns(cnt['pl'], pl_lab, len(pl)), 'sets': setcards, 'data': page_data,
                 'an': an_cards, 'n-an': words(len(an_heads)).capitalize()}, rootid)
    out = os.path.join(ROOT, 'pages', 'data-room-%s.html' % slug)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/data-room-%s.html v%s: %d capital lines, %d standards (%s priced), %d assets, %d Pipeline lines (%s), %d characters'
          % (slug, VERSION, len(cap), len(ll_free), 'all' if sumd else 'none', len(al), len(pl),
             ', '.join('%s %d' % (k, n) for k, n, t, s in sets), len(page)))


if __name__ == '__main__':
    main()
