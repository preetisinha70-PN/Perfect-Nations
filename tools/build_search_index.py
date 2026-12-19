#!/usr/bin/env python3
"""Build the Perfect Nations search index: data/search-index.json.

Preeti Sinha, Founder, 2 Dec 2026: "The search function now on Perfect Nations needs to be revised to give
not only the blueprint, but any mention of the search word in the deals, etc. Don't take words from old pages or old
posts on WordPress." And: "Yes, do the locked lines for the members only deals."

The index is built ONLY from the live files in this repository, the same files the pages read. Nothing is read from
WordPress, so no old page or post can turn up in a search. It holds, one line each:

  bp  the 195 National Blueprints                       data/blueprints.json, data/<nation>.json (hero line)
  dl  every deal in the capital instruments registers   data/<nation>.json capital.register (tools/deals_index.py).
                                                        LOCKED from 3 Dec 2026: the name, nation and date only;
                                                        it opens /membership/ (the Deal Maker Portal)
  pl  the PN Pipeline: coming to market, falling due,   the free lines of pages/pipeline.html (five of each list
      comparable deals                                  from v1.5, as on /pipeline/). The whole record is sealed
                                                        (data/vault/pn-pipeline.sealed.json, from v1.4), so no
                                                        other line is named in the index
  dn  the Deal Notes                                    data/state-of-nations.json deals
  wi  the Capital Wire of State of Nations              data/state-of-nations.json wire
  co  the Perfect Nations Concepts she has approved     data/state-of-nations.json dispatches with a concept
  nw  every Newswire item on the blueprints             data/<nation>.json newswire and archive/newswire/
  in  the instruments of Capital Architecture           data/capital-architecture.json
  fu  the Funder Profiles (funders in two nations+)     the deal index, as tools/build_league.py counts them
  iv  the Innovator Profiles                            data/innovators.json
  en  the enterprises on the blueprints                 data/<nation>.json enterprises
  as  the asset ledger of each nation                   data/<nation>.json assets
  pg  the main pages, the BASE pages and the Letters    the list below and pages/manifest.json (titles only)

Solutions that are not approved Concepts are left out (they belong to the Data Room), and so are the old
dispatch posts. A Newswire item already on the Capital Wire is listed once.

One line: [group, nation (index into n, or -1), title, line, url, date, amount, locked (0 or 1), more words]
"more words" are searched but never shown. The url is a full https address for another site, a path for a page of
perfectnations.com, or empty for a deal, an enterprise or an asset: then it is the nation's blueprint and its section
(#bp-register, #bp-enterprises, #bp-assets).

    python3 tools/build_search_index.py            write data/search-index.json (only when a line changed)
    python3 tools/build_search_index.py --check    build it and print the counts, write nothing

The workflow .github/workflows/search-index.yml runs it after every push to main that changes the data, so a deal a
Steward records is searchable within a few minutes, with no page to rebuild.
"""
import html
import json
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402

SITE = 'https://perfectnations.com'
LINE = 150               # the longest line shown under a title
MORE = 200               # the most hidden words kept for one line
# a line on a blueprint keeps no address of its own: the page adds the nation's address and this section
SECTION = {'dl': '#bp-register', 'en': '#bp-enterprises', 'as': '#bp-assets'}

GROUPS = [
    ['bp', 'Blueprints'], ['dl', 'Deals'], ['pl', 'Pipeline'], ['dn', 'Deal Notes and Analysis'], ['wi', 'Perfect Nations® Wire'],
    ['co', 'Concepts'], ['in', 'Instruments'], ['fu', 'Funders'], ['iv', 'Innovators'],
    ['en', 'Enterprises'], ['as', 'Assets'], ['pg', 'Pages'],
]
PIPE = {'c': ('Coming to market', '#pl-coming'), 'w': ('Falling due', '#pl-wall'), 'x': ('Comparable deal', '#pl-comps')}
MONTHS = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}

# the other names a nation goes by (the same list as the header search)
ALIAS = {'cote-divoire': 'ivory coast', 'turkiye': 'turkey', 'eswatini': 'swaziland', 'myanmar': 'burma',
         'holy-see': 'vatican city', 'czechia': 'czech republic', 'united-states': 'usa us america united states of america',
         'united-kingdom': 'uk britain great britain england scotland wales northern ireland',
         'united-arab-emirates': 'uae emirates dubai', 'timor-leste': 'east timor', 'cabo-verde': 'cape verde',
         'dr-congo': 'drc democratic republic of the congo kinshasa zaire', 'republic-of-congo': 'congo brazzaville',
         'north-macedonia': 'macedonia', 'south-korea': 'korea republic of korea', 'north-korea': 'korea dprk',
         'netherlands': 'holland', 'gambia': 'the gambia', 'bahamas': 'the bahamas', 'palestine': 'state of palestine',
         'russia': 'russian federation', 'laos': 'lao pdr', 'iran': 'persia', 'sri-lanka': 'ceylon',
         'saint-kitts-and-nevis': 'st kitts', 'saint-lucia': 'st lucia', 'saint-vincent-and-the-grenadines': 'st vincent',
         'brunei': 'brunei darussalam', 'micronesia': 'federated states of micronesia'}

# the main pages (title, address, words about it), as in the header search
PAGES = [
    ['Blueprints of Nations', '/blueprints/', 'all nations national blueprints map'],
    ['State of Nations', '/state-of-nations/', 'news newswire capital wire deal notes concepts'],
    ['The Pipeline', '/pipeline/', 'pipeline deals coming to market development finance esg gss+ green social sustainability sustainability-linked bonds loans debt-for-nature swaps guarantees project finance equity impact funds blended finance refinancing maturities falling due comparable deals term sheets deal maker'],
    ['League Tables', '/league-tables/', 'league tables rankings ranked funders investors lenders development banks deals by region'],
    ['Funder Profiles', '/funders/', 'funder profiles funders investors lenders development banks directory'],
    ['Innovator Profiles', '/innovators/', 'innovator profiles innovators technology ai artificial intelligence robotics drones enterprises social enterprises solar mobile money'],
    ['Capital Architecture', '/capital-architecture/', 'finance financing bonds debt swaps guarantees instruments capital investors'],
    ['Sovereign Assets', '/sovereign-assets/', 'assets land water forest minerals coast energy wealth asset ledger'],
    ['Perfect Capita', '/perfect-capita/', 'base basic standards for everyone the BASE standards pillars living line cost per person'],
    ['Enablers', '/enablers/', 'enablers governance budget support trade business finance transport ports roads digital resilience recovery climate'],
    ['Perfect Nations Intelligence', '/intelligence/', 'intelligence perfect nations intelligence civilization engine platform'],
    ['For Funders', '/for-funders/', 'funders investors impact deal pipeline development banks foundations climate funds blended finance match of the week'],
    ['Membership', '/membership/', 'membership member join observer portal deal maker portal data room subscription price'],
    ['Courses', '/courses/', 'courses course making capital do good learn learning lessons class training teach education impact investing development finance innovative instruments outcome bonds blended finance guarantees debt swaps executive university foundation bank preeti sinha'],
    ['Subscribe free', '/subscribe/', 'subscribe newsletter monday email free state of nations sign up'],
    ['About', '/about/', 'about mission vision president ceo preeti sinha logo'],
    ['Contact', '/contact/', 'contact conversation partner invest enquiry email'],
    ['Perfect States', 'https://perfectstates.com/', 'perfect states 50 states fifty united states usa american states'],
]


def fold(s):
    """Lower case, no accents, letters and digits only: how every word is compared."""
    s = unicodedata.normalize('NFD', str(s or ''))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    s = re.sub(r"[’']", '', s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def clean(s):
    """Plain text: no tags, no entities, one space."""
    s = html.unescape(re.sub(r'<[^>]+>', ' ', str(s or '')))
    return re.sub(r'\s+', ' ', s).strip()


def cut(s, n=LINE):
    s = clean(s)
    if len(s) <= n:
        return s
    return s[:n - 1].rsplit(' ', 1)[0].rstrip(' ,;:·') + '…'


def more(*parts):
    return fold(' '.join(clean(p) for p in parts if p))[:MORE]


def https(u):
    return bool(re.match(r'^https://[^\s"<>]+$', str(u or '')))


def month(label):
    m = re.match(r'^([A-Z][a-z]{2}) (\d{4})$', str(label or '').strip())
    return '%s-%02d' % (m.group(2), MONTHS[m.group(1)]) if m and m.group(1) in MONTHS else ''


def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)


def build():
    bp = load('data/blueprints.json')['open']
    regions = di.REGIONS
    n, nidx, byname = [], {}, {}
    for o in sorted(bp, key=lambda o: fold(o['name'])):
        nidx[o['slug']] = len(n)
        n.append([clean(o['name']), o['slug'], o['url'], o.get('region', '')])
        byname[fold(o['name'])] = nidx[o['slug']]
    for s, a in ALIAS.items():
        for name in [a]:
            if s in nidx:
                byname.setdefault(fold(name), nidx[s])
    byurl = {o['url'].rstrip('/'): nidx[o['slug']] for o in bp}

    def ni_name(name):
        return byname.get(fold(name), -1)

    nations = di.nations()          # slug: the nation file
    rows, seen_url = [], set()

    def add(g, ni, title, line, url, date='', amount='', lock=0, extra=''):
        title = cut(title, 200)
        if not title or not url:
            return
        if g in SECTION and ni >= 0 and url == n[ni][2] + SECTION[g]:
            url = ''                                   # the nation's address and the section, added by the page
        elif url.startswith(SITE + '/'):
            url = url[len(SITE):]                      # an address on perfectnations.com keeps its path only
        rows.append([g, ni, title, cut(line), url, date, clean(amount), lock, extra])

    # bp: the blueprints
    for o in bp:
        j = nations.get(o['slug']) or {}
        lead = ((j.get('hero') or {}).get('lead')) or ''
        add('bp', nidx[o['slug']], clean(o['name']), lead or 'The National Blueprint of %s.' % clean(o['name']), o['url'],
            extra=more(ALIAS.get(o['slug'], ''), 'national blueprint', regions.get(o.get('region', ''), '')))

    # dl: every deal in the 195 capital instruments registers (fresh from the nation files). Preeti Sinha, Founder,
    # 3 Dec 2026 ("In the search... all the deals appear accessible?", then "Yes"): every deal is a locked line, its name,
    # nation and date only; the amount, terms, status and parties open in the Deal Maker Portal. Its hidden words are its
    # nation's, its standards and the kind of funder, never the funders' names or the terms.
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    deals = di.build(today)
    ca = load('data/capital-architecture.json')
    cats = {c['cat']: c['label'] for c in ca['record']['by']}
    for x in deals:
        ni = nidx.get(x['nation'], -1)
        add('dl', ni, x['deal'], '', SITE + '/membership/', x['date'], '', 1,
            extra=more(cats.get(x['type'], x['type']), ' '.join(x['standards']), x['enabler']))

    # pl: the PN Pipeline; only the free lines the page itself carries (the whole record is sealed since v1.4)
    with open(os.path.join(ROOT, 'pages', 'pipeline.html'), encoding='utf-8') as f:
        p = json.loads(re.search(r'<script type="application/json" id="pl-data">(.*?)</script>', f.read(), re.S).group(1))
    pnat = [byurl.get(u.rstrip('/'), ni_name(clean(nm))) for nm, u in p['n']]
    locked = 0
    for key in ('c', 'w', 'x'):
        label, anchor = PIPE[key]
        for i, r in enumerate(p[key]):
            ni = pnat[r[0]] if r[0] < len(pnat) else -1
            product = p['k'].get(r[1], r[1])
            state = ('Falls due %s' % r[10]) if key == 'w' else clean(r[7])
            line = ' · '.join(s for s in [label, product, state, clean(r[4])] if s)
            add('pl', ni, r[3], line, SITE + '/pipeline/' + anchor, month(r[2]), r[5] if r[6] or r[5] else '',
                extra=more(r[8], r[9]))

    # dn, co, wi: State of Nations
    son = load('data/state-of-nations.json')
    for d in son.get('deals', []):
        an = int(d.get('an') or 0) if d.get('kind') == 'deal' else 0  # State of Nations v12.0: a Perfect Nations Analysis
        label = ('Analysis No. %d' % an) if an else ('Deal Note No. %02d' % int(d['no']))
        add('dn', ni_name(d.get('nation', '')), d['title'], ' · '.join(s for s in [label, d.get('kicker', ''), d.get('standfirst', '')] if s),
            '%s/state-of-nations/%s' % (SITE, ('#analysis-%d' % an) if an else ('#deal-%02d' % int(d['no']))), d.get('date', ''), d.get('figure', ''),
            extra=more('perfect nations analysis' if an else 'deal note', ' '.join(d.get('standards', [])), d.get('caption', ''),
                       ' '.join(' '.join(t) for t in d.get('terms', []) if isinstance(t, list))))
    for d in son.get('dispatches', []):
        c = d.get('concept')
        if not c:
            continue
        add('co', ni_name(d.get('nation', '')), d['title'], c.get('standfirst') or d.get('standfirst', ''),
            '%s/state-of-nations/#concept-%02d' % (SITE, int(c['no'])), c.get('approved', ''),
            extra=more('a perfect nations concept', ' '.join(d.get('standards', [])), c.get('challenge', ''), c.get('proposes', '')))
    for w in son.get('wire', []):
        if not https(w.get('url')):
            continue
        names = w.get('nations') or [w.get('where', '')]
        ni = ni_name(names[0]) if len(names) == 1 else -1
        seen_url.add(w['url'])
        add('wi', ni, w['title'], ' · '.join(s for s in [w.get('type', ''), w.get('source', ''),
                                                             w.get('where', '') if ni < 0 else ''] if s),
            w['url'], w.get('date', ''),
            extra=more(' '.join(w.get('by', [])), w.get('agency', ''), ' '.join(w.get('arrangers', [])), w.get('standard', ''),
                       ' '.join(names)))

    # nw: the Newswire of every blueprint, newest first, then its archive (each item once)
    def newswire(slug, items):
        ni = nidx.get(slug, -1)
        for it in items:
            u = it.get('url')
            if not https(u) or u in seen_url:
                continue
            seen_url.add(u)
            # 3 Dec 2026 (Preeti Sinha, Founder): a headline in another language is found by its English (title_en)
            # and by its own words
            add('wi', ni, it.get('title_en') or it.get('title', ''), it.get('source', ''), u, it.get('date', ''),  # the Perfect Nations(R) Wire, by nation (3 Dec 2026)
                extra=more(it.get('title', '') if it.get('title_en') else '', it.get('dn_title', ''), 'deal note %s' % it['dn'] if it.get('dn') else ''))
    for s in sorted(nations):
        newswire(s, nations[s].get('newswire', []))
    adir = os.path.join(ROOT, 'archive', 'newswire')
    for f in sorted(os.listdir(adir)) if os.path.isdir(adir) else []:
        if f.endswith('.json'):
            a = load(os.path.join('archive', 'newswire', f))
            newswire(f[:-5], a if isinstance(a, list) else a.get('items', a.get('newswire', [])))

    # in: the instruments of Capital Architecture
    for fam in ca['index']['families']:
        for it in fam.get('items', []):
            ex = ', '.join(s for s in [it.get('where', ''), it.get('year', '')] if s)
            add('in', -1, it['name'], it.get('headline', '') + (' Example: %s.' % ex if ex else ''),
                '%s/capital-architecture/#pca-i-%s' % (SITE, it['id']),
                extra=more(fam.get('name', ''), it.get('how', ''), it.get('label', ''), it.get('figure', '')))

    # fu: the Funder Profiles: every funder in two nations or more, as tools/build_league.py counts them
    F = defaultdict(lambda: {'deals': 0, 'nations': set(), 'types': Counter()})
    for x in deals:
        for g in x['funders']:
            F[g]['deals'] += 1
            F[g]['nations'].add(x['nation'])
            F[g]['types'][x['type']] += 1
    for g, e in sorted(F.items(), key=lambda t: (-t[1]['deals'], t[0])):
        if len(e['nations']) < 2:
            continue
        t = di.funder_type(g, e['types'])
        add('fu', -1, g, '%d deals in %d nations · %s' % (e['deals'], len(e['nations']), cats.get(t, str(t).title())),
            '%s/funders/#%s' % (SITE, di.slug(g)), extra=more('funder profile'))

    # iv: the Innovator Profiles
    for v in load('data/innovators.json').get('innovators', []):
        ni = nidx.get(v['nations'][0], -1) if len(v.get('nations') or []) == 1 else -1
        add('iv', ni, v['name'], v.get('line', ''), '%s/innovators/#%s' % (SITE, v['slug']), v.get('year', ''),
            v.get('figure', ''), extra=more(v.get('org', ''), ' '.join(v.get('tech', [])), v.get('where', ''),
                                            ' '.join(v.get('standards', [])), v.get('label', '')))

    # en, as: the enterprises and the asset ledger of each blueprint
    for s in sorted(nations):
        j, ni = nations[s], nidx.get(s, -1)
        if ni < 0:
            continue
        for it in (j.get('enterprises') or {}).get('items', []):
            add('en', ni, it.get('name', ''), it.get('text', ''), n[ni][2] + '#bp-enterprises',
                extra=more(it.get('standard', ''), 'enterprise'))
        for it in (j.get('assets') or {}).get('items', []):
            add('as', ni, it.get('name', ''), ' · '.join(x for x in [it.get('label', ''), it.get('text', '')] if x),
                n[ni][2] + '#bp-assets', amount=it.get('figure', ''), extra=more('sovereign asset', it.get('alt', '')))

    # pg: the main pages, the seven BASE pages and the Letters to the Nations (titles only)
    for t, u, words in PAGES:
        add('pg', -1, t, '', u if u.startswith('https://') else SITE + u, extra=more(words))
    for std in di.STANDARDS:
        sd = load('data/standards/%s.json' % std.lower())
        add('pg', -1, std, sd.get('line', '') or 'The BASE standard of %s.' % std, '%s/%s/' % (SITE, std.lower()),
            extra=more('base standard', ' '.join(s.get('name', '') for s in sd.get('solutions', []))))
    man = load('pages/manifest.json')['pages']
    for k in sorted(man):
        if k.startswith('pn-letter-') and https(man[k].get('url')):
            t = re.sub(r'^Letter:\s*', '', man[k].get('title', ''))
            add('pg', ni_name(re.sub(r'^Dear\s+', '', t)), t, 'A Letter to the Nations', man[k]['url'], extra=more('letter'))

    count = Counter(r[0] for r in rows)
    return {
        'page': 'search',
        'updated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
        'about': ('The Perfect Nations search index, built by tools/build_search_index.py from the live data files '
                  'in this repository only (never from WordPress); do not edit by hand. Line: [group, nation, title, '
                  'line, url, date, amount, locked, more words]. Locked lines are Pipeline lines of the Deal Maker '
                  'Portal: name, nation and product only.'),
        'site': SITE,
        'sections': SECTION,
        'count': dict({'lines': len(rows), 'locked': sum(1 for r in rows if r[7]), 'nations': len(n)}, **{g: count.get(g, 0) for g, _ in GROUPS}),
        'g': GROUPS,
        'regions': regions,
        'n': n,
        'r': rows,
    }


def main():
    out = build()
    text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    bad = [r for r in out['r'] if not (r[4].startswith(('https://', '/')) or (r[4] == '' and r[0] in SECTION and r[1] >= 0))]
    if bad:
        sys.exit('lines without an https address: %r' % bad[:3])
    if any(r[7] and (r[6] or r[4] != '/membership/') for r in out['r']):
        sys.exit('a locked line shows an amount or does not lead to the membership page')
    c = out['count']
    print('data/search-index.json: %d lines (%s), %d locked, %d KB'
          % (c['lines'], ', '.join('%s %d' % (g, c[g]) for g, _ in GROUPS), c['locked'], len(text.encode()) // 1024))
    if '--check' in sys.argv:
        return
    path = os.path.join(ROOT, 'data', 'search-index.json')
    try:
        with open(path, encoding='utf-8') as f:
            old = json.load(f)
    except (OSError, ValueError):
        old = None
    if old and old.get('r') == out['r'] and old.get('n') == out['n'] and old.get('g') == out['g']:
        print('data/search-index.json: no line changed; the file is left as it is')
        return
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text + '\n')


if __name__ == '__main__':
    main()
