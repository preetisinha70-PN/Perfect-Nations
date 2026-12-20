#!/usr/bin/env python3
"""The cautious register check (the Auditor, from 19 December 2026).

Preeti Sinha, President and CEO, 19 Dec 2026: "the language on these blueprints and deals should not be overly
complimentary. There should be a cautious tone to these blueprints and the deals." The 71 nations are listed in
data/caution.json; the rules are in the Stewards' rulebook (steward-standard, Cautious tone) and the Project doc
claude/cautious-tone-guide.md.

For every listed nation this reads data/<slug>.json, tools/nation/<slug>.json and pages/manifest.json and reports
what still breaks the rules:

  page      the built blueprint is older than v16.26 (no date-only National Day band, Letter not to the people)
  hero      a governance nation's hero line does not name its Freedom House status (or, for a crisis nation, any
            sanctions, war or emergency word is checked in the brief instead)
  blueprint the brief's Blueprint sentence is not conditional on monitored channels (independent, monitor, UN
            agencies, results, where sanctions allow)
  praise    a word of praise in the hero, the brief, the record heading or the Letter
  state     the brief says the nation itself "draws" grants or loans, or builds finance on the state's assets

Usage: python3 tools/check_caution.py [slug ...] [--strict]
--strict exits 1 when any listed nation (or any named nation) still has a finding.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PRAISE = re.compile(r'\b(visionary|bold|historic|remarkable|leadership|thriving|success story|world-class|celebrat\w*|proud)\b', re.I)
STATE = re.compile(r'\b\w+ draws (grants|loans|finance)|finance built on [A-Z][^.]*(\u2019s|\'s)', re.I)
COND = re.compile(r'independent|monitor|UN agencies|by results|where sanctions allow|only where sanctions', re.I)
CRISIS = re.compile(r'war|conflict|displac|emergency|crisis|violence|armed', re.I)


def version(man, slug):
    for v in man.get('pages', {}).values():
        if v.get('file') == 'pages/blueprint-%s.html' % slug:
            return tuple(int(x) for x in re.findall(r'\d+', v.get('version') or '0'))
    return (0,)


def check(slug, entry, man):
    out = []
    d = json.loads((ROOT / 'data' / ('%s.json' % slug)).read_text(encoding='utf-8'))
    t = json.loads((ROOT / 'tools' / 'nation' / ('%s.json' % slug)).read_text(encoding='utf-8'))
    hero = (d.get('hero') or {}).get('lead') or ''
    b = d.get('brief') or {}
    text = ' '.join([b.get('heading') or '', b.get('text') or ''])
    cap = d.get('capital') or {}
    letter = ' '.join((t.get('letter') or {}).get('paras') or [])
    if version(man, slug) < (16, 26):
        out.append('page: rebuild at v16.26 or later')
    if entry.get('register') == 'governance':
        if 'Freedom House' not in hero:
            out.append('hero: name the Freedom House status (Not Free, n of 100) or the EIU rating, with its source in the brief')
    elif not CRISIS.search(hero + ' ' + text):
        out.append('hero: name the conflict or the emergency')
    bp = re.search(r'The Blueprint:([^.]*\.)', b.get('text') or '')
    if b.get('text') and not (bp and COND.search(bp.group(1))):
        out.append('blueprint: make the Blueprint sentence conditional on monitored channels')
    for where, s in (('hero', hero), ('brief', text), ('record', ' '.join([cap.get('heading') or '', cap.get('lead') or ''])), ('letter', letter)):
        m = PRAISE.search(s)
        if m:
            out.append('praise: "%s" in the %s' % (m.group(0), where))
    m = STATE.search(text)
    if m:
        out.append('state: "%s" in the brief' % m.group(0))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    strict = '--strict' in sys.argv
    caution = json.loads((ROOT / 'data' / 'caution.json').read_text(encoding='utf-8'))['nations']
    man = json.loads((ROOT / 'pages' / 'manifest.json').read_text(encoding='utf-8'))
    slugs = args or sorted(caution)
    bad = 0
    for s in slugs:
        if s not in caution:
            print('%s: not in data/caution.json' % s)
            continue
        f = check(s, caution[s], man)
        if f:
            bad += 1
            print('%s (%s): %s' % (s, caution[s]['register'], '; '.join(f)))
    print('%d of %d listed nations still to rewrite' % (bad, len(slugs)))
    if strict and bad:
        sys.exit(1)


if __name__ == '__main__':
    main()
