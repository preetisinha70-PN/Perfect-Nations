#!/usr/bin/env python3
"""Perfect Nations Concepts: the ideas Perfect Nations proposes, not yet in place (from 30 November 2026).

Preeti Sinha, President and CEO, 30 Nov 2026: "solutions are deal ideas proposed by Perfect Nations. For them to have
any merit someone will have to implement them." "Can the solutions have a place on the site but as ideas", "say
concept by Perfect Nations". The label on each is "A Perfect Nations Concept"; the line under it reads "Open to any
nation or financier to take forward. Not investment advice."

A Concept is a designed Solution (data/state-of-nations.json, "dispatches", kind "design") that carries a "concept"
block. Only those are published, free to everyone: the Concepts column of State of Nations, "Concepts for <Nation>"
on the formal blueprints, and one line on each BASE page. The other designed Solutions stay drafts until the
President and CEO approves them, by merging a pull request that adds their "concept" block.

The "concept" block:
  no          the Concept number, its own series (1, 2, 3 ...)
  approved    YYYY-MM-DD, the day it was approved
  status      "Concept", "Taken up" or "In place". "Taken up" and "In place" need "step"
  step        {"date", "text", "source", "url"}: what a nation or financier did, with its primary source
  standfirst, challenge, proposes, who, first, figure, caption, proof, sources
              the Concept's own words; any left out are read from the Solution itself ("advises" for "proposes")
Once a Concept is "In place", with its source, it becomes a proven Solution on its BASE page.

    python3 tools/concepts.py          list the Concepts and check them
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SON = ROOT / 'data' / 'state-of-nations.json'
ORDER = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
STATUS = ['Concept', 'Taken up', 'In place']
LABEL = 'A Perfect Nations Concept'
OPEN_LINE = 'Open to any nation or financier to take forward. Not investment advice.'
SITE = 'https://perfectnations.com'
CONTRACTION = re.compile(r"\b\w+(?:'|’)(?:t|s|re|ve|ll|d|m)\b", re.I)
LIMITS = {'title': 60, 'standfirst': 160, 'challenge': 360, 'proposes': 560, 'who': 360, 'first': 240,
          'figure': 18, 'caption': 120}


def std_name(s):
    return 'Livelihood' if str(s).startswith('Livelihood') else str(s)


def slug_of(std):
    return std_name(std).lower()


def anchor(no):
    return 'concept-%02d' % int(no)


def https(u):
    return bool(re.match(r'^https://[^\s"<>]+$', str(u or '')))


def _merge(s):
    c = s['concept']
    out = {
        'no': int(c['no']), 'solution': int(s['no']), 'approved': c.get('approved', ''),
        'status': c.get('status') or 'Concept', 'step': c.get('step'),
        'nation': s.get('nation', ''), 'blueprint': s.get('blueprint', ''), 'title': c.get('title') or s.get('title', ''),
        'standards': [std_name(x) for x in (c.get('standards') or s.get('standards') or [])],
        'standfirst': c.get('standfirst') or s.get('standfirst', ''),
        'challenge': c.get('challenge') or s.get('challenge', ''),
        'proposes': c.get('proposes') or s.get('advises', ''),
        'who': c.get('who', ''), 'first': c.get('first') or s.get('first', ''),
        'figure': c.get('figure') or s.get('figure', ''), 'caption': c.get('caption') or s.get('caption', ''),
        'proof': c.get('proof') or s.get('proof') or {},
        'sources': c.get('sources') or s.get('sources') or [],
    }
    return out


def problems(c):
    """What is wrong with one Concept, as a list of sentences (empty when it may be published)."""
    bad = []
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', str(c['approved'])):
        bad.append('approved must be YYYY-MM-DD')
    if c['status'] not in STATUS:
        bad.append('status must be one of %s' % ', '.join(STATUS))
    if c['status'] != 'Concept':
        st = c.get('step') or {}
        if not (st.get('text') and https(st.get('url')) and re.match(r'^\d{4}-\d{2}-\d{2}$', str(st.get('date', '')))):
            bad.append('a Concept that is %s needs step {date, text, source, url}' % c['status'])
    for k in ('title', 'challenge', 'proposes', 'who', 'first'):
        if not str(c.get(k) or '').strip():
            bad.append('%s is empty' % k)
    for k, n in LIMITS.items():
        if len(str(c.get(k) or '')) > n:
            bad.append('%s is longer than %d characters' % (k, n))
    for k in ('title', 'standfirst', 'challenge', 'proposes', 'who', 'first', 'caption'):
        t = str(c.get(k) or '')
        if CONTRACTION.search(t):
            bad.append('%s has a contraction: %s' % (k, CONTRACTION.search(t).group(0)))
        if re.search(r'\bpay\b', t, re.I):
            bad.append('%s says "pay" (write "finance")' % k)
        if re.search(r'super ?intelligence|\bSI\b', t):
            bad.append('%s names super intelligence' % k)
    if not c['standards'] or c['standards'][0] not in ORDER:
        bad.append('the first standard must be one of the seven')
    if not any(https(x.get('url')) for x in c['sources']):
        bad.append('no https source')
    for x in c['sources']:
        if not https(x.get('url')):
            bad.append('a source without an https url: %r' % x)
    if c['proof'] and not https(c['proof'].get('url')):
        bad.append('the proof has no https url')
    return bad


def approved(son=None):
    """Every Concept that may be published, highest number first. Stops the build on a broken one."""
    if son is None:
        son = json.loads(SON.read_text(encoding='utf-8'))
    out, seen = [], set()
    for s in son.get('dispatches') or []:
        if not (isinstance(s, dict) and isinstance(s.get('concept'), dict) and s.get('kind') == 'design'):
            continue
        c = _merge(s)
        bad = problems(c)
        if bad:
            sys.exit('Concept No. %s (Solution No. %s): %s' % (c['no'], s.get('no'), '; '.join(bad)))
        if c['no'] in seen:
            sys.exit('Concept No. %d is used twice' % c['no'])
        seen.add(c['no'])
        out.append(c)
    return sorted(out, key=lambda c: c['no'], reverse=True)


def for_nation(name, son=None):
    return [c for c in approved(son) if c['nation'] == name]


def for_standard(std, son=None):
    return [c for c in approved(son) if c['standards'] and c['standards'][0] == std_name(std)]


def main():
    cs = approved()
    print('%d Concept%s approved' % (len(cs), '' if len(cs) == 1 else 's'))
    for c in cs:
        print('  No. %02d  %-11s %-9s %s, %s (Solution No. %d)' % (c['no'], c['standards'][0], c['status'], c['title'],
                                                                c['nation'], c['solution']))


if __name__ == '__main__':
    main()
