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
import trusted_sources as TS  # noqa: E402
import build_pn_pipeline as BP  # noqa: E402
from build_standards import esc, SVG  # noqa: E402
from build_league import base_parts, fill  # noqa: E402
from vault import seal  # noqa: E402

VERSION = '1.11'  # 1.11: no deal still coming to market is named on the page, only the count (Preeti Sinha, 25 Dec 2026: "pipeline only for me").  # 1.10: Perfect <Nation> Design Studio; everyone who joins is a Co-Designer; a nation briefing in place of the Pipeline lock (Preeti Sinha, 23 Dec 2026).  # 1.9: the Data Rooms move into the app's Co-Designer tier: Become a Co-Designer, Join and Sign in open the nation's Data Room in the Perfect Nations app, where Co-Designers see every room (Preeti Sinha, 16 Dec 2026: "Move the Data Rooms into the app's Co-Designer tier").  # 1.8: the asset ledger is the sourced table alone; the summary by class (What no balance sheet counts) is no longer written or shown (Preeti Sinha, Founder and Chief Designer, 9 Dec 2026: "Yes drop the summary and keep only the sourced table of assets in each Data room"); the PN Pipeline room holds the nation's own deals only, coming to market and closed, with no peer deals from other nations (9 Dec 2026: "the nations Data room to have the pipeline of deals only fir that nation and the whole pipeline of deals in the pipeline page")  # 1.7: Perfect <Nation> under the Perfect Nations Design Studio, in place of the <Nation> Data Room; Co-Designers (free, by invitation) open every line (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026)  # 1.6: the two 1.5s of 6 Dec 2026 together, the Data Room engine for every nation (#431) and the uniform Earthrise behind the profile (#430)  # 1.5 (engine): every nation (Preeti Sinha, Founder, 6 Dec 2026: Data Rooms for all by 31 Dec): the Living Line may be priced by one method (tools/living_line.py) or not yet, --manifest writes the page key (served at its own address by Live Pages 1.8, "virtual") and the members set.  # 1.5 (look): one uniform Earthrise behind the profile: the water lines fade to clear at their left edge instead of being painted over in flat Earthrise, which showed as a lighter panel (src/standard.html; Preeti Sinha, Founder, 6 Dec 2026: "Why does data room first hero section have a differentiated color? Make it ... a uniform color")  # 1.4: the five findings become one recommendation to the Government, on one screen (Preeti Sinha, Founder, 3 Dec 2026)  # 1.3: Perfect Nations Analysis, five findings with charts, guidelines for the Blueprint and comparables for other nations (Preeti Sinha, Founder, 3 Dec 2026)  # 1.2: The Asset Ledger, capitalised as a title (Preeti Sinha, Founder, 3 Dec 2026: "Capitalize A and L")  # 1.1: the sovereign ratings at the top; the Living Line in sum, highlighted (Preeti Sinha, Founder, 3 Dec 2026)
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
SETS = OrderedDict([('c', 'Coming to market'), ('b', '%s, closed')])  # v1.8: the nation's own deals only
HEADS = {'cap': ['Instrument', 'Amount', 'Status', 'Funders'],
         'll': ['Standard', 'Where the nation stands', 'Cost a person a year', 'The Gap a year'],
         'al': ['Asset', 'Figure', 'Year', 'Source'],
         'pl': ['Deal', 'Amount', 'Status', 'Structure and funders']}
NAMES = {'cap': 'Capital already committed', 'll': 'The Living Line', 'al': 'The Asset Ledger', 'pl': 'The PN Pipeline'}


def key_of(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def src(url):
    """The address a line carries into the page data and its CSV download; empty for a blocked or watch-list source."""
    return '' if not url or TS.blocked(url) else url


def link(url, text, cls=''):
    if url and str(url).startswith('#'):
        return '<a%s href="%s">%s</a>' % (' class="%s"' % cls if cls else '', esc(url), esc(text))
    if url and str(url).startswith('https://') and not TS.blocked(url):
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
                     '<span class="st-by">%s</span>' % who(x.get('by')), src(x.get('url'))])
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
        free.append([s, c1, c2, None, None, src(x.get('url'))])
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
        full.append([s, c1, c2, c3, c4, src((r[4] if r else '') or x.get('url'))])
    ll = private.get('living_line') or {}
    sumd = None
    if ll.get('perfect_capita'):
        sumd = {'figs': [[esc(ll['perfect_capita']), 'a person a year: the cost of the BASE standards for one citizen'],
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
    # v1.8 (the Founder, 9 Dec 2026: "the nations Data room to have the pipeline of deals only for that nation and the
    # whole pipeline of deals in the pipeline page"): no peer deals from other nations; every nation's deals are on /pipeline/
    rows = []
    for f, xs in (('c', mine_c), ('b', mine_b)):
        for x in xs:
            when = di.when((int(x['date'][:4]), int(x['date'][5:7]))) if x['date'] and int(x['date'][5:7] or 0) else x['date'][:4]
            detail = str(x['detail'])
            detail = detail if len(detail) <= 140 else detail[:137].rsplit(' ', 1)[0] + '...'
            place = '' if f in ('c', 'b') else '%s &#183; ' % esc(x['name_of_nation'])
            c1 = '<span class="st-dn">%s</span><span class="st-sm">%s%s</span>' % (link(x['url'], x['deal']), place, esc(detail))
            c2 = '<span class="st-amt%s">%s</span>' % ('' if x['money'] else ' is-plain', esc(x['amount']))
            c3 = '<span class="st-stat">%s</span><span class="st-sm">%s</span>' % (esc(x['status']), esc(when))
            c4 = '<span class="st-kind">%s</span><span class="st-by">%s</span>' % (esc(labels[x['product']]), who(x['by'], 2))
            rows.append([f, c1, c2, c3, c4, src(x['url'])])

    def span(xs):
        ys = sorted({x['date'][:4] for x in xs if x['date']})
        return ys[0] if len(ys) == 1 else '%s to %s' % (ys[0], ys[-1]) if ys else ''
    sets = [
        ('c', len(mine_c), 'Coming to market', 'Announced or approved for %s and not yet closed.' % name),
        ('b', len(mine_b), '%s, closed' % name, 'What %s has closed, %s, with the terms each source publishes.' % (name, span(mine_b))),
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
                     '%s</li>'
                     % (esc(x['agency']), esc(x['rating']),
                        ('<em>%s %s<span class="dr-rt__o"> outlook</span></em>' % (OUTLOOK.get(o.lower(), ''), esc(o))) if o else '',
                        esc(' \u00b7 '.join(v for v in [x.get('action') or '', when] if v)), '<a class="dr-rt__s" href="%s" target="_blank" rel="noopener" title="%s">Source</a>' % (esc(x['url']), esc(x.get('source') or ''))
                        if src(x['url']) else '<p class="dr-rt__d">%s</p>' % esc(x.get('source') or '')))
    if not cards:
        return ''
    return ('<div class="dr-rt" aria-labelledby="dr-rt-h"><p class="dr-rt__h" id="dr-rt-h">Sovereign credit ratings</p>'
            '<ul>%s</ul>%s</div>' % (''.join(cards), ('<p class="dr-rt__n">%s</p>' % esc(r['note'])) if r.get('note') else ''))


def pct(a, b):
    return 100.0 * a / b if b else 0.0


def money(v):
    t = 'US$%.1f billion' % (v / 1e9) if v >= 1e9 else 'US$%.1f million' % (v / 1e6)
    return t.replace('.0 ', ' ')


def r0(v):
    return '%d' % int(float(v) + 0.5)


WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
         'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh',
       'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth']


def words(n):
    return WORDS[n] if 0 <= n < len(WORDS) else '{:,}'.format(n)


def ordn(k):
    return ORD[k - 1] if 1 <= k <= len(ORD) else '%dth' % k


def and_list(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


LOCKNUM = ('<b class="is-lk" aria-label="Open to Co-Designers"><i></i></b>')


def recommendation(d, private):
    """v1.4 (Preeti Sinha, Founder, 3 Dec 2026: "The barbados analysis in the data room is too long and complicated.
    best recommendation what that should look like to help the government of Barbados move in the right direction of
    achieving basic standard of living for all its citizens"): the five findings of v1.3 become one recommendation to the
    Government, on one screen: the recommendation in four words, three numbers that make the case, three moves, and one
    number to track. The evidence behind it folds into four lines for members. Every figure is computed from the rooms
    of this Data Room, the nation file and the blueprints of its peers; the readings (which capital is dedicated to which
    standard, what each conversion pays for) are Perfect Nations judgements kept in the private input (key analysis).
    Returns (the free markup, what members see in place of the locked parts)."""
    an = private.get('analysis') or {}
    ll = private.get('living_line') or {}
    if not (an and ll.get('rows')):
        return '', {}
    name = d['nation']
    pop = float(d.get('population') or 0)
    reg = {x['name']: x for x in (d.get('capital') or {}).get('register') or []}
    g = {x['name'].rstrip('s'): x for x in d.get('guarantees') or []}
    gap = {r[0]: float(r[2] or 0) for r in ll['rows']}
    gap_all = sum(gap.values())
    top = max(gap, key=gap.get)
    cap = Counter()
    for n_, std, amt, why in an.get('capital_reading') or []:
        cap[std] += float(amt)
    cap_all = sum(cap.values())
    std = g.get(top) or {}
    insecure = 100.0 - float(std.get('value') or 0)
    yr = re.search(r'(20\d\d)', std.get('source', ''))
    health_op = next((k for k in reg if k.startswith('Debt-for-Resilience')), '')
    guarantors = [b for b in (reg.get(health_op) or {}).get('by') or [] if b][:4]
    beryl_txt = (reg.get(next((k for k in reg if k.startswith('Hurricane Beryl')), ''), {}) or {}).get('text', '')
    beryl = re.search(r'damaged (\d+) fishing vessels', beryl_txt)
    led = {r[1]: r[2] for r in private.get('ledger') or []}
    word = {'Food': 'food', 'Livelihood': 'livelihoods'}.get(top, top.lower())

    # the free markup: the recommendation, the case, the moves
    moves = [
        ('Bind the next debt conversion to %s.' % word,
         'Ask the %s development banks behind the 2026 health operation to price a %s conversion, with the savings bound by contract to farms, fisheries and sea farming: the Blue Food Swap.'
         % (words(len(guarantors)) if guarantors else 'same', word)),
        ('Start with the sea.',
         'Rebuild and grow the fishing fleet and landing sites first%s, then finance farms on the arable sixth of the island.'
         % (' (Hurricane Beryl damaged %s vessels)' % beryl.group(1) if beryl else '')),
        ('Track one number.',
         'The share of %s who are food insecure, %s%% today: report it every year beside the debt ratio, until it reaches zero.' % (
             'Barbadians' if name == 'Barbados' else 'citizens', r0(insecure))),
    ]
    free = (
        '<div class="dr-rec__top"><p class="dr-an__k">Perfect Nations &#183; Our recommendation to the Government of %s</p>'
        '<h2 class="dr-rec__h" id="dr-an-h">Finance %s next.</h2>'
        '<p class="dr-rec__lead">%s has financed its ocean, its water and its health. %s is the one standard still out of reach, and the next to finance.</p></div>'
        '<ul class="dr-rec__n">'
        '<li><b>%s%%</b><span>of %s are food insecure %s</span></li>'
        '<li data-an="gap">%s<span>of the Gap is %s</span></li>'
        '<li data-an="cap">%s<span>of the capital dedicated to a standard goes to %s</span></li></ul>'
        '<ol class="dr-rec__m">%s</ol>'
        '<div class="dr-rec__why" data-an="why"><p class="dr-rec__lk">Why %s, and the evidence: open to Co-Designers</p></div>'
        % (esc(name), word, esc(name), word.capitalize(), r0(insecure), 'Barbadians' if name == 'Barbados' else 'citizens',
           ('(%s, %s)' % (link(std.get('url'), 'FAO'), yr.group(1))) if yr else '', LOCKNUM, word, LOCKNUM, word,
           ''.join('<li><b>%s</b><span>%s</span></li>' % (esc(h), esc(t)) for h, t in moves), word))

    # what members see: the two numbers and the evidence
    member = {
        'gap': '<b>%s%%</b><span>of the Gap is %s: %s of %s a year</span>' % (r0(pct(gap[top], gap_all)), word, money(gap[top]), money(gap_all)),
        'cap': '<b>%s%%</b><span>of the %s dedicated to a standard goes to %s</span>' % (r0(pct(cap.get(top, 0), cap_all)), money(cap_all), word),
    }
    why = []
    peers = []
    for slug in an.get('peers') or []:
        try:
            pd_ = di.load_json('data/%s.json' % slug)
        except Exception:
            continue
        pg = {x['name']: x for x in pd_.get('guarantees') or []}
        if pg.get('Food', {}).get('value') is not None and pg.get('Health', {}).get('value') is not None:
            peers.append((pd_['nation'], float(pg['Food']['value']), float(pg['Health']['value'])))
    if len(peers) > 2 and any(p[0] == name for p in peers):
        fr = [p[0] for p in sorted(peers, key=lambda p: -p[1])].index(name) + 1
        hr = [p[0] for p in sorted(peers, key=lambda p: -p[2])].index(name) + 1
        why.append(('The state can deliver.', '%s is %s of %s %s members on health (WHO) and %s on food (FAO).'
                    % (name, ordn(hr), words(len(peers)), an.get('peer_group', ''), ordn(fr))))
    conv = an.get('conversions') or []
    if conv:
        bound = Counter(r[4] for r in conv)
        why.append(('No one has done it yet.', 'Of %s debt conversions on record since %s, %s pay for the ocean or nature and none for food.'
                    % (words(len(conv)), min(r[1] for r in conv), words(bound['Ocean'] + bound['Nature']))))
    gdp = an.get('gdp') or {}
    if gdp.get('per_capita') and pop:
        gdp_all = float(gdp['per_capita']) * pop
        health = next((r[2] for r in an.get('capital_reading') or [] if r[0].startswith('Debt-for-Resilience')), 0)
        why.append(('It can be financed, not spent.', 'The %s Gap is %s%% of GDP a year; the 2026 health conversion funds %s, so one %s conversion starts the work and private capital carries the rest.'
                    % (word, '%.1f' % pct(gap[top], gdp_all), money(health), word)))
    m1, m2 = re.search(r'([\d,]+)', led.get('Exclusive economic zone', '')), re.search(r'([\d,]+)', led.get('Land area', ''))
    if m1 and m2:
        why.append(('The sea is the asset.', '%s governs %d times more sea than land, and flying fish are over two-thirds of the catch.'
                    % (name, round(float(m1.group(1).replace(',', '')) / float(m2.group(1).replace(',', ''))))))
    member['why'] = ('<p class="dr-rec__wh">Why %s</p><ul class="dr-rec__w">%s</ul><p class="dr-rec__s">From the four rooms below and the blueprints of the %s members. '
                     'Which capital is dedicated to which standard is a Perfect Nations reading of each line.</p>'
                     % (word, ''.join('<li><b>%s</b> %s</li>' % (esc(h), esc(t)) for h, t in why), an.get('peer_group', 'peer')))
    return free, member


def write_manifest(slug, name, page_url, n_cap, n_ll, priced, n_al, n_pl):
    """v1.5: the page key and the members set, written the way the rest of the manifest is (indent 2, UTF-8, final
    newline). A new nation's Data Room is "virtual": Live Pages 1.8 serves it at its own address with no WordPress
    page. Barbados keeps its WordPress page, so its key is never marked virtual."""
    path = os.path.join(ROOT, 'pages', 'manifest.json')
    with open(path, encoding='utf-8') as f:
        m = json.load(f, object_pairs_hook=OrderedDict)
    key, mset = 'pn-dr-%s' % slug, 'dr-%s' % slug
    old = m['pages'].get(key) or {}
    row = OrderedDict([('file', 'pages/data-room-%s.html' % slug), ('version', VERSION),
                       ('title', 'Perfect %s \u00b7 Perfect Nations Design Studio (root %s): the capital already committed (%d lines), the Living Line (%d standards, %s), '
                                 'the asset ledger (%d lines) and the PN Pipeline (%d lines). The first three lines of each room are free; the whole '
                                 'room is sealed (data/vault/%s.sealed.json, members set %s). Built by tools/build_data_room.py from data/%s.json '
                                 'and the locked private input (data/vault/private/%s.json.enc).'
                                 % (name, key, n_cap, n_ll, 'priced' if priced else 'not yet priced', n_al, n_pl, mset, mset, slug, slug)),
                       ('url', page_url)])
    if slug != 'barbados' and not (old and not old.get('virtual')):
        row['virtual'] = True
    elif old and 'title' in old and slug == 'barbados':
        row['title'] = old['title']
    m['pages'][key] = row
    members = m.setdefault('members', OrderedDict())
    # v1.7 (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026): the Co-Designer (level 6, manifest "community") opens
    # and downloads every set; 2, 3 and 5, closed to new sign-ups, stay for anyone still on them
    members[mset] = OrderedDict([('file', 'data/vault/%s.sealed.json' % mset), ('levels', [2, 3, 5, 6]), ('download', [2, 5, 6]),
                                 ('about', 'The whole of Perfect %s. Level 6 (Co-Designer) and administrators open it and may '
                                           'download it; levels 2, 3 and 5 (closed to new sign-ups) keep it for anyone still on them.' % name)])
    with open(path, 'w', encoding='utf-8') as f:
        f.write(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
    print('pages/manifest.json: %s v%s%s, members set %s' % (key, VERSION, ' (virtual)' if row.get('virtual') else '', mset))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slug')
    ap.add_argument('--input', help='the private Data Room input (default .local-dr/<slug>.json)')
    ap.add_argument('--manifest', action='store_true', help='also write the page key pn-dr-<slug> and the members set dr-<slug> into pages/manifest.json')
    a = ap.parse_args()
    slug = a.slug
    src = a.input or os.path.join(ROOT, '.local-dr', '%s.json' % slug)
    if not os.path.exists(src):
        sys.exit('No private Data Room input at %s: run python3 tools/living_line.py %s --repo (or copy data-rooms/%s.json from the '
                 'claude.ai Project for Barbados) first. Nothing was written.' % (src, slug, slug))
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
    rec_free, rec_member = recommendation(d, private)
    full = {'about': 'The %s Data Room, built by tools/build_data_room.py; do not edit by hand.' % name,
            'nation': esc(name), 'updated': ASOF, 'heads': heads, 'names': NAMES,
            'cap': cap, 'll': ll_full, 'al': al, 'pl': pl, 'sum': sumd, 'open': open_, 'an': rec_member}
    print('data/vault/%s.sealed.json: %s' % (mset, seal(
        'data/vault/%s.sealed.json' % mset, json.dumps(full, ensure_ascii=True, separators=(',', ':')),
        'The %s Data Room, sealed for perfectnations.com (members only). Built by tools/build_data_room.py; do not edit.' % name)))
    if os.environ.get('PN_DR_PREVIEW'):
        with open(os.environ['PN_DR_PREVIEW'], 'w', encoding='utf-8') as fh:
            json.dump(full, fh, ensure_ascii=True, separators=(',', ':'))

    free = {'cap': cap[:LIMIT], 'll': ll_free, 'al': al[:LIMIT], 'pl': [x for x in pl if x[0] == 'b'][:LIMIT],
            'cnt': {k: dict(v) for k, v in cnt.items()}}
    page_data = json.dumps(free, ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')

    n_b = sum(1 for r in pl if r[0] in ('c', 'b'))
    kpis = ''.join([
        '<div class="st-kpi"><b>%d</b><span>lines of capital already committed, each with its source</span></div>' % len(cap),
        '<div class="st-kpi"><b>%d</b><span>standards on the Living Line, with the cost and the Gap for each</span></div>' % len(ll_free),
        '<div class="st-kpi"><b>%d</b><span>assets in the asset ledger, in %d classes</span></div>' % (len(al), len({r[0] for r in al})),
        '<div class="st-kpi"><b>%d</b><span>deals for %s, coming to market and closed</span></div>' % (n_b, esc(name)),
    ])
    tabs = ''.join('<a class="st-tab" href="#%s">%s%s</a>' % (h, t, ('<em>%s</em>' % n) if n != '' else '') for h, t, n in ([
        ('dr-an', 'The recommendation', '')] if rec_free else []) + [
        ('dr-cap', 'Capital committed', len(cap)), ('dr-ll', 'The Living Line', len(ll_free)),
        ('dr-al', 'The Asset Ledger', len(al)), ('dr-pl', 'Coming to market', len(pl))])
    nav = ('<a class="st-chip" href="%s">The %s Blueprint</a><span class="st-chip" aria-current="page">Perfect %s Design Studio</span>'
           '<a class="st-chip" href="%s/pipeline/">Pipeline</a><a class="st-chip" href="%s/league-tables/">League Tables</a>'
           '<a class="st-chip" href="%s/state-of-nations/">State of Nations</a>' % (esc(blueprint), esc(name), esc(name), SITE, SITE, SITE))
    cap_lab = [(k, v) for k, v in CAT.items()]
    al_lab = [(key_of(c), c) for c in CLASSES]
    pl_lab = [(k, v % name if '%s' in v else v) for k, v in SETS.items() if k != 'c']  # v1.11
    setcards = ''.join('<li><b>%d</b><i>%s</i>%s</li>' % (n, esc(t), esc(s)) for k, n, t, s in sets if n)

    css, common = base_parts()
    with open(os.path.join(ROOT, 'src', 'data-room.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common)
    # v1.9: the way in is the app (the WordPress memberships are off): every Become a Co-Designer, Join and Sign in
    # opens the nation's Data Room in the Perfect Nations app
    signin = 'https://app.perfectnations.com/dataroom/%s' % slug
    gov = '%s/contact/?about=briefing&amp;country=%s' % (SITE, urllib.parse.quote(name))
    page = fill(page, {'__ROOTID__': rootid, '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof,
                       '__LIMIT__': str(LIMIT), '__NATION__': esc(name), '__SLUG__': slug, '__SET__': mset,
                       '__SIGNIN__': esc(signin), '__GOV__': gov, '__BLUEPRINT__': esc(blueprint)},
                {'nav': nav, 'icon': ICON, 'kpis': kpis, 'ratings': ratings(d), 'tabs': tabs, 'n-cap': str(len(cap)), 'n-al': str(len(al)),
                 'capbtn': btns(cnt['cap'], cap_lab, len(cap)), 'albtn': btns(cnt['al'], al_lab, len(al)),
                 'plbtn': btns(cnt['pl'], pl_lab, len(pl)), 'sets': setcards, 'data': page_data,
                 'an': rec_free}, rootid)
    out = os.path.join(ROOT, 'pages', 'data-room-%s.html' % slug)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    if a.manifest:
        write_manifest(slug, name, page_url, len(cap), len(ll_free), bool(sumd), len(al), len(pl))
    print('pages/data-room-%s.html v%s: %d capital lines, %d standards (%s priced), %d assets, %d Pipeline lines (%s), %d characters'
          % (slug, VERSION, len(cap), len(ll_free), 'all' if sumd else 'none', len(al), len(pl),
             ', '.join('%s %d' % (k, n) for k, n, t, s in sets), len(page)))


if __name__ == '__main__':
    main()
