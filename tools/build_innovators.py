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
from build_standards import esc, SVG  # noqa: E402
from build_league import base_parts, nav, fill, MIN_NATIONS  # noqa: E402

VERSION = '1.4'  # 1.4: AI by nation, the programmes each blueprint shows under How AI is helping <Nation> develop (Preeti Sinha, Founder, 4 Dec 2026). 1.3: the Pipeline in the data menu (30 Nov 2026). 1.2: BASE, the seven standards (29 Nov 2026). 1.1: Energy counts by purpose and labels by fuel (29 Nov 2026)
ASOF = '2026-11-29'
STD = di.STANDARDS
KINDS = ['AI', 'Robotics', 'Solar', 'Mobile money', 'Enterprise', 'Social enterprise', 'Public programme']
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

    profiles, cards = [], []
    for x in inv:
        slugs = {by_name[n][0] for n in x.get('nations', [])}
        fc = Counter()
        if slugs:
            for dl in deals:
                if dl['nation'] in slugs and set(dl['standards']) & set(x['standards']):
                    for g in dl['funders']:
                        fc[g] += 1
        fun = [[g, di.slug(g) if g in profiled else '', c] for g, c in sorted(fc.items(), key=lambda t: (-t[1], t[0]))[:6]]
        tags = [x['org']] + list(x.get('tech', []))
        profiles.append({
            's': x['slug'], 'n': x['name'], 'org': x['org'], 'st': x['status'], 'tech': x.get('tech', []) or ['No single technology'],
            'w': x.get('where', ''), 'h': x['line'], 'f': x['figure'], 'l': x['label'], 'src': x['source'], 'u': x['url'],
            'std': [s for s in STD if s in x['standards']], 'nat': [[n, by_name[n][1]] for n in x.get('nations', [])],
            'fun': fun, 'also': [[a['text'], a['source'], a['url']] for a in x.get('also', [])],
        })
        words = ' '.join([x['name'], x.get('where', ''), ' '.join(x.get('nations', [])), ' '.join(tags), ' '.join(x['standards'])]).lower()
        cards.append(
            '<a class="iv-card" href="#%s" data-k="%s" data-std="%s" data-s="%s"><div><b>%s</b><small>%s &#183; %s</small></div>'
            '<div class="iv-fig"><strong>%s</strong><span>%s</span></div><div class="iv-tags">%s</div></a>'
            % (esc(x['slug']), esc(' '.join(kslug(t) for t in tags)), esc(' '.join(s.lower() for s in x['standards'])), esc(words),
               esc(x['name']), esc(x.get('where', '')), esc(', '.join(s for s in STD if s in x['standards'])),
               esc(x['figure']), esc(x['label'] if len(x['label']) <= 70 else x['label'][:x['label'].rfind(' ', 0, 68)] + '…'),
               ''.join('<span class="iv-tag%s">%s</span>' % (' is-ai' if t == 'AI' else (' is-rb' if t == 'Robotics' else ''), esc(t))
                       for t in tags)))

    kc = Counter(t for x in inv for t in [x['org']] + list(x.get('tech', [])))
    kind_btns = ['<button type="button" class="st-f" data-k="all" aria-pressed="true">All<em>%d</em></button>' % len(inv)]
    for k in KINDS:
        if kc[k]:
            kind_btns.append('<button type="button" class="st-f" data-k="%s" aria-pressed="false">%s<em>%d</em></button>' % (kslug(k), esc(k), kc[k]))
    sc = Counter(s for x in inv for s in x['standards'])
    std_btns = ['<button type="button" class="st-f" data-std="all" aria-pressed="true">Every standard</button>']
    for s in STD:
        if sc[s]:
            std_btns.append('<button type="button" class="st-f" data-std="%s" aria-pressed="false">%s<em>%d</em></button>' % (s.lower(), s, sc[s]))

    # v1.4 (Preeti Sinha, Founder, 4 Dec 2026): "add the AI for development of each nation to the innovator profiles page"
    ai_rows = []
    for s, j in di.nations().items():
        a = j.get('ai') or {}
        items = [x for x in a.get('items') or [] if x.get('name') and x.get('text') and str(x.get('url', '')).startswith('https://')]
        if items:
            name = di.nation_name(j)
            url = (by_name.get(name) or (s, 'https://perfectnations.com/blueprints/%s/' % s))[1]
            ai_rows.append((name, s, url, items))
    ai_rows.sort(key=lambda r: (-len(r[3]), r[0]))
    n_ai = sum(len(r[3]) for r in ai_rows)
    ai_btns, ai_panes = [], []
    for i, (name, s, url, items) in enumerate(ai_rows):
        ai_btns.append('<button type="button" class="st-f" data-n="%s" aria-pressed="%s">%s<em>%d</em></button>'
                       % (esc(s), 'true' if i == 0 else 'false', esc(name), len(items)))
        cards_ = []
        for x in items:
            fig = ('<div class="iv-fig"><strong>%s</strong><span>%s</span></div>' % (esc(x['figure']), esc(x.get('label', '')))) if x.get('figure') else ''
            cards_.append('<article class="ia-card"><div class="ia-top"><span class="iv-tag is-ai">%s</span><span class="iv-tag">%s</span></div>'
                          '<b>%s</b><small>%s</small><p>%s</p>%s<span class="ia-src">Source: <a href="%s" target="_blank" rel="noopener noreferrer">%s</a></span></article>'
                          % (esc(x.get('standard', '')), esc(x.get('status', '')), esc(x['name']), esc(x.get('who', '')), esc(x['text']), fig,
                             esc(x['url']), esc(x.get('source', ''))))
        ai_panes.append('<div class="ia-pane" data-n="%s"%s><div class="ia-head"><h3>%s</h3><a href="%s#bp-ai">Open the %s blueprint</a></div>'
                        '<div class="ia-grid">%s</div></div>' % (esc(s), '' if i == 0 else ' hidden', esc(name), esc(url), esc(name), ''.join(cards_)))

    kpis = ''.join([
        '<div class="st-kpi"><b>%d</b><span>innovators, each deployed or piloted</span></div>' % len(inv),
        '<div class="st-kpi"><b>%d</b><span>using AI</span></div>' % kc['AI'],
        '<div class="st-kpi"><b>%d</b><span>using robotics</span></div>' % kc['Robotics'],
        '<div class="st-kpi"><b>%d of 7</b><span>BASE standards of living served</span></div>' % len([s for s in STD if sc[s]]),
    ])
    db = {'p': profiles}
    data = json.dumps(db, ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')
    with open(os.path.join(ROOT, 'src', 'innovators.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common).replace('/*pn:data*/null', data)
    page = fill(page, {'__ROOTID__': 'pn-innovators', '__VERSION__': VERSION, '__DATE__': ASOF, '__ASOF__': asof},
                {'nav': nav('innovators'), 'icon': ICON, 'kpis': kpis, 'n-innovators': str(len(inv)),
                 'kinds': ''.join(kind_btns), 'stds': ''.join(std_btns), 'cards': ''.join(cards),
                 'n-ai': str(len(ai_rows)), 'ai-nations': ''.join(ai_btns), 'ai-panes': ''.join(ai_panes)}, 'pn-innovators')
    with open(os.path.join(ROOT, 'pages', 'innovators.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/innovators.html v%s: %d profiles, %d with funders matched, AI by nation: %d nations, %d programmes, %d characters'
          % (VERSION, len(profiles), sum(1 for p in profiles if p['fun']), len(ai_rows), n_ai, len(page)))


if __name__ == '__main__':
    main()
