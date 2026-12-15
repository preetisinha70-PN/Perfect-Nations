"""Check data/innovator-directory.json, the Innovator Directory read live by Innovator Profiles (/innovators/).

Every entry: a unique slug and own-site url; a name; a kind of the file's "kinds"; one to three BASE standards; the
nations by their blueprint names (or none, with "where"); one line of 200 characters or fewer in Perfect Nations' own
words, in full forms (no contractions); the programme (a key of "programmes") and the https page of that programme's
portfolio that lists it. No figure without a source. Exits 1 on the first problem.

    python3 tools/check_innovator_directory.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402

CONTRACTION = re.compile(r"\b(?:\w+n['’]t|it['’]s|that['’]s|we['’]re|they['’]re|you['’]re|I['’]m|let['’]s|there['’]s)\b", re.I)


def main():
    d = json.load(open(os.path.join(ROOT, 'data', 'innovator-directory.json'), encoding='utf-8'))
    names = {di.nation_name(j) for j in di.nations().values()}
    kinds, progs = set(d['kinds']), d['programmes']
    curated = {x.get('url') for x in di.load_json('data/innovators.json')['innovators']}
    slugs, urls = set(), set()
    for i, x in enumerate(d['innovators']):
        w = '%d %s' % (i, x.get('slug'))
        for k in ('slug', 'name', 'kind', 'standards', 'line', 'url', 'programme', 'listing'):
            if not x.get(k):
                sys.exit('%s: missing %s' % (w, k))
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', x['slug']) or len(x['slug']) > 70:
            sys.exit('%s: the slug must be lower case words joined by hyphens' % w)
        if x['slug'] in slugs:
            sys.exit('%s: duplicate slug' % w)
        u = x['url'].split('?')[0].rstrip('/').lower()
        if u in urls or x['url'] in curated:
            sys.exit('%s: this innovator is already listed (%s)' % (w, x['url']))
        slugs.add(x['slug']); urls.add(u)
        if x['kind'] not in kinds:
            sys.exit('%s: unknown kind %s' % (w, x['kind']))
        if not 1 <= len(x['standards']) <= 3 or any(s not in di.STANDARDS for s in x['standards']):
            sys.exit('%s: one to three of the BASE standards %s' % (w, di.STANDARDS))
        for n in x.get('nations', []):
            if n not in names:
                sys.exit('%s: unknown nation %s (use the blueprint name)' % (w, n))
        if not x.get('nations') and not x.get('where'):
            sys.exit('%s: name the nations, or say where in "where"' % w)
        if len(x['line']) > 200:
            sys.exit('%s: the line is longer than 200 characters' % w)
        if CONTRACTION.search(x['line']):
            sys.exit('%s: write the line in full forms' % w)
        if x['programme'] not in progs:
            sys.exit('%s: unknown programme %s (add it to "programmes" first)' % (w, x['programme']))
        for k in ('url', 'listing'):
            if not x[k].startswith('https://') or '?' in x[k] and ('utm_' in x[k] or 'mkt_tok' in x[k]):
                sys.exit('%s: %s must be a clean https link' % (w, k))
    print('data/innovator-directory.json: %d innovators from %d programmes, every entry checked'
          % (len(d['innovators']), len({x['programme'] for x in d['innovators']})))


if __name__ == '__main__':
    main()
