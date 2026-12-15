#!/usr/bin/env python3
"""Build Innovator Profiles (pages/innovators.html, root pn-innovators) from data/innovators.json.

The page shares the design of the seven standard pages and the Funder Profiles (src/standard.html is read at build
time). Each profile shows what the innovator does, one dated figure from a primary source, where it works, the
standards it serves and the development funders already on record for those standards in those nations (from the
deal index; counts, never sums, and never a claim that they fund the innovator).

    python3 tools/build_innovators.py
"""
import json
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402
from build_standards import esc, SVG, label_of, lslug, PLURAL  # noqa: E402
from build_league import base_parts, nav, fill, MIN_NATIONS  # noqa: E402

VERSION = '2.0'  # 2.0: the Innovator Directory, uncapped (data/innovator-directory.json, read live by the page, 24 cards at a time, with search, kind and standard; Preeti Sinha, Founder and Chief Designer, 15 Dec 2026: "I want thousands of innovators in the site", then "Yes please on the innovators go ahead").  # 1.6: SI innovations in place of AI innovations, and the SI tag; each innovation keeps its own word in its description (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "Use SI everywhere instead of AI only leave AI where needed for fundraising under AI grants").  # 1.5: one running list of every innovation (the profiles, the AI innovations, robotics, innovations and enterprises of the seven standard pages, and the AI programmes of every blueprint); no Solutions; funds move to the funders (Preeti Sinha, Founder, 5 Dec 2026). 1.4: AI by nation, the programmes each blueprint shows under How AI is helping <Nation> develop (Preeti Sinha, Founder, 4 Dec 2026). 1.3: the Pipeline in the data menu (30 Nov 2026). 1.2: BASE, the seven standards (29 Nov 2026). 1.1: Energy counts by purpose and labels by fuel (29 Nov 2026)
ASOF = '2026-12-15'
STD = di.STANDARDS
KINDS = ['AI', 'Robotics', 'Solar', 'Mobile money', 'Enterprise', 'Social enterprise', 'Public programme']
ORG_LABEL = {'Enterprise': 'Innovative enterprise', 'Social enterprise': 'Social enterprise', 'Public programme': 'Public programme'}
CHIPS = ['SI innovation', 'Robotics', 'Innovation', 'Innovative enterprise', 'Social enterprise', 'Public programme']
ICON = SVG % ('<path d="M24 8a11 11 0 0 0-6.5 19.9c1.3 1 2 2.4 2 4V34h9v-2.1c0-1.6.7-3 2-4A11 11 0 0 0 24 8z"/>'
              '<path d="M20 39h8M21.5 43h5"/><path d="M24 14v6l4 3"/>')


def kslug(k):
    return re.sub(r'[^a-z0-9]+', '-', k.lower()).strip('-')


def load():
    with open(os.path.join(ROOT, 'data', 'innovators.json'), encoding='utf-8') as f:
        return json.load(f)['innovators']


def check(inv):
    """Every profile carries a figure, a source, a link and a year; every standard and nation is known."""
    seen = set()
    for x in inv:
        for k in ('slug', 'name', 'org', 'standards', 'line', 'figure', 'label', 'source', 'url', 'year', 'status'):
            if not x.get(k):
                sys.exit('%s: missing %s' % (x.get('slug'), k))
        if x['slug'] in seen:
            sys.exit('duplicate slug %s' % x['slug'])
        seen.add(x['slug'])
        if x['org'] not in KINDS:
            sys.exit('%s: unknown kind %s' % (x['slug'], x['org']))
        for s in x['standards']:
            if s not in STD:
                sys.exit('%s: unknown standard %s' % (x['slug'], s))
        if not x['url'].startswith('https://'):
            sys.exit('%s: the source link must be https' % x['slug'])


def main():
    inv = load()
    check(inv)
    css, common = base_parts()
    d = ASOF.split('-')
    asof = '%d %s %s' % (int(d[2]), di.MONTHS[int(d[1]) - 1], d[0])

    # nations: name -> (slug, url)
    bp = {o['slug']: o for o in di.load_json('data/blueprints.json')['open']}
    by_name = {}
    for s, j in di.nations().items():
        by_name[di.nation_name(j)] = (s, (bp.get(s) or {}).get('url', 'https://perfectnations.com/blueprints/%s/' % s))
    for x in inv:
        for n in x.get('nations', []):
            if n not in by_name:
                sys.exit('%s: unknown nation %s' % (x['slug'], n))

    # the deal index: funders on record by nation and standard; profiled funders are active in two nations or more
    deals = di.build(ASOF)
    reach = {}
    for x in deals:
        for g in x['funders']:
            reach.setdefault(g, set()).add(x['nation'])
    profiled = {g for g, ns in reach.items() if len(ns) >= MIN_NATIONS}

    # v1.5 (Preeti Sinha, Founder, 5 Dec 2026): "combine the solutions of AI and robotics and enterprises and make it one
    # running section". Three sources, one list, each innovation once (by its source url):
    #   1. the profiles of data/innovators.json (funds are kept apart, under "funds", for the Funder Profiles);
    #   2. the AI innovations, robotics, innovations and enterprises of the seven standard pages (data/standards/);
    #   3. the AI programmes each blueprint shows under How AI is helping <Nation> develop (data/<slug>.json, ai).
    fund_urls = {x.get('url') for x in di.load_json('data/innovators.json').get('funds', [])}
    slug_name = {s: di.nation_name(j) for s, j in di.nations().items()}
    items, seen = [], set()

    def add(it):
        if not it['url'] or it['url'] in seen or it['url'] in fund_urls:
            return
        seen.add(it['url'])
        base = re.sub(r'[^a-z0-9]+', '-', it['slug'].lower()).strip('-')[:60] or 'innovation'
        sl, n = base, 2
        while any(x['slug'] == sl for x in items):
            sl, n = '%s-%d' % (base, n), n + 1
        it['slug'] = sl
        items.append(it)

    for x in inv:
        tech = list(x.get('tech', []))
        kind = ORG_LABEL[x['org']]
        keys = [kind] + (['SI innovation'] if 'AI' in tech else []) + (['Robotics'] if 'Robotics' in tech else [])
        add({'slug': x['slug'], 'name': x['name'], 'kind': kind, 'keys': keys, 'tags': [kind] + tech, 'where': x.get('where', ''),
             'nations': list(x.get('nations', [])), 'standards': [t for t in STD if t in x['standards']], 'line': x['line'],
             'figure': x['figure'], 'label': x['label'], 'source': x['source'], 'url': x['url'], 'status': x['status'],
             'also': [[a['text'], a['source'], a['url']] for a in x.get('also', [])], 'tech': tech or ['No single technology']})
    for f in sorted(os.listdir(os.path.join(ROOT, 'data', 'standards'))):
        sd = di.load_json('data/standards/' + f)
        for x in sd.get('solutions', []):
            if x.get('kind') == 'Finance' or not str(x.get('url', '')).startswith('https://'):
                continue
            kind = label_of(x)
            nat = [slug_name[x['slug']]] if x.get('slug') in slug_name else []
            add({'slug': x['name'] + ' ' + x.get('where', ''), 'name': x['name'], 'kind': kind, 'keys': [kind], 'tags': [kind],
                 'where': x.get('where', ''), 'nations': nat, 'standards': [sd['name']], 'line': x.get('how', ''),
                 'figure': x.get('figure', ''), 'label': x.get('label', ''), 'source': x.get('source', ''), 'url': x['url'],
                 'status': ('Proven in %s' % x['year']) if x.get('year') else '', 'also': [], 'tech': [kind]})
    for s_, j in sorted(di.nations().items()):
        for x in (j.get('ai') or {}).get('items') or []:
            if not (x.get('name') and x.get('text') and str(x.get('url', '')).startswith('https://')):
                continue
            name = di.nation_name(j)
            add({'slug': x['name'] + ' ' + name, 'name': x['name'], 'kind': 'SI innovation', 'keys': ['SI innovation'],
                 'tags': ['SI innovation'], 'where': '%s · %s' % (x.get('who', ''), name) if x.get('who') else name,
                 'nations': [name], 'standards': [x['standard']] if x.get('standard') in STD else [], 'enabler': x.get('standard') == 'Enablers',
                 'line': x['text'], 'figure': x.get('figure', ''), 'label': x.get('label', ''), 'source': x.get('source', ''),
                 'url': x['url'], 'status': x.get('status', ''), 'also': [], 'tech': ['AI']})
    for it in items:
        for n in it['nations']:
            if n not in by_name:
                sys.exit('%s: unknown nation %s' % (it['slug'], n))

    # one running list: one innovation from each standard in turn, so the first screen shows all seven
    queues = {k: [] for k in STD + ['Enablers']}
    for it in items:
        queues[(it['standards'] or ['Enablers'])[0]].append(it)
    for k in queues:  # inside a standard, the three sources take turns too
        q = queues[k]
        src = [[x for x in q if x['url'] in {i['url'] for i in inv}], [x for x in q if x['kind'] != 'SI innovation' and x['url'] not in {i['url'] for i in inv}],
               [x for x in q if x['kind'] == 'SI innovation' and x['url'] not in {i['url'] for i in inv}]]
        out = []
        while any(src):
            for lst in src:
                if lst:
                    out.append(lst.pop(0))
        queues[k] = out
    order = []
    while any(queues.values()):
        for k in STD + ['Enablers']:
            if queues[k]:
                order.append(queues[k].pop(0))

    profiles, cards = [], []
    for x in order:
        slugs = {by_name[n][0] for n in x['nations']}
        fc = Counter()
        if slugs:
            for dl in deals:
                if dl['nation'] in slugs and set(dl['standards']) & set(x['standards']):
                    for g in dl['funders']:
                        fc[g] += 1
        fun = [[g, di.slug(g) if g in profiled else '', c] for g, c in sorted(fc.items(), key=lambda t: (-t[1], t[0]))[:6]]
        stds_ = x['standards'] or (['Enablers'] if x.get('enabler') else [])
        profiles.append({
            's': x['slug'], 'n': x['name'], 'org': x['kind'], 'st': x['status'], 'tech': x['tech'],
            'w': x['where'], 'h': x['line'], 'f': x['figure'], 'l': x['label'], 'src': x['source'], 'u': x['url'],
            'std': x['standards'], 'nat': [[n, by_name[n][1]] for n in x['nations']], 'fun': fun, 'also': x['also'],
        })
        words = ' '.join([x['name'], x['where'], ' '.join(x['nations']), ' '.join(x['tags']), ' '.join(stds_)]).lower()
        lab = x['label'] if len(x['label']) <= 70 else x['label'][:x['label'].rfind(' ', 0, 68)] + '…'
        fig = ('<div class="iv-fig"><strong>%s</strong><span>%s</span></div>' % (esc(x['figure']), esc(lab))) if x['figure'] else \
              ('<div class="iv-fig"><span>%s</span></div>' % esc(x['status']))
        cards.append(
            '<a class="iv-card" href="#%s" data-k="%s" data-std="%s" data-s="%s"><div><b>%s</b><small>%s &#183; %s</small></div>'
            '%s<div class="iv-tags">%s</div></a>'
            % (esc(x['slug']), esc(' '.join(lslug(k) for k in x['keys'])), esc(' '.join(t.lower() for t in stds_)), esc(words),
               esc(x['name']), esc(x['where']), esc(', '.join(stds_)), fig,
               ''.join('<span class="iv-tag%s">%s</span>' % (' is-ai' if t in ('AI', 'SI innovation') else (' is-rb' if t == 'Robotics' else ''), esc('SI' if t == 'AI' else t))
                       for t in x['tags'])))

    kc = Counter(k for x in order for k in x['keys'])
    kind_btns = ['<button type="button" class="st-f" data-k="all" aria-pressed="true">All<em>%d</em></button>' % len(order)]
    for k in CHIPS:
        if kc[k]:
            kind_btns.append('<button type="button" class="st-f" data-k="%s" aria-pressed="false">%s<em>%d</em></button>' % (lslug(k), esc(PLURAL[k]), kc[k]))
    sc = Counter(t for x in order for t in (x['standards'] or (['Enablers'] if x.get('enabler') else [])))
    std_btns = ['<button type="button" class="st-f" data-std="all" aria-pressed="true">Every standard</button>']
    for t in STD + ['Enablers']:
        if sc[t]:
            std_btns.append('<button type="button" class="st-f" data-std="%s" aria-pressed="false">%s<em>%d</em></button>' % (t.lower(), t, sc[t]))
    n_nat = len({n for x in order for n in x['nations']})

    kpis = ''.join([
        '<div class="st-kpi"><b>%d</b><span>innovations, each deployed or piloted</span></div>' % len(order),
        '<div class="st-kpi"><b>%d</b><span>SI innovations</span></div>' % kc['SI innovation'],
        '<div class="st-kpi"><b>%d</b><span>in robotics</span></div>' % kc['Robotics'],
        '<div class="st-kpi"><b>%d</b><span>nations where they work</span></div>' % n_nat,
    ])
    db = {'p': profiles, 'nat': {n: v[1] for n, v in sorted(by_name.items())}}
    data = json.dumps(db, ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')
    with open(os.path.join(ROOT, 'src', 'innovators.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common).replace('/*pn:data*/null', data)
    page = fill(page, {'__ROOTID__': 'pn-innovators', '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof},
                {'nav': nav('innovators'), 'icon': ICON, 'kpis': kpis, 'n-innovators': str(len(order)),
                 'kinds': ''.join(kind_btns), 'stds': ''.join(std_btns), 'cards': ''.join(cards)}, 'pn-innovators')
    with open(os.path.join(ROOT, 'pages', 'innovators.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    # v2.0: the count the homepage and About show: the innovations of this page and those of the Innovator Directory
    dirn = len(di.load_json('data/innovator-directory.json').get('innovators', []))
    with open(os.path.join(ROOT, 'data', 'innovators-total.json'), 'w', encoding='utf-8') as f:
        f.write(json.dumps({'asof': ASOF, 'total': len(order) + dirn, 'profiles': len(order), 'directory': dirn}, indent=2) + '\n')
    print('pages/innovators.html v%s: %d innovations (%s), %d with funders matched, %d nations, %d characters'
          % (VERSION, len(order), ', '.join('%s %d' % (k, kc[k]) for k in CHIPS if kc[k]), sum(1 for p in profiles if p['fun']), n_nat, len(page)))


if __name__ == '__main__':
    main()
