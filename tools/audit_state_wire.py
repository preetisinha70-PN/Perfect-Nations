#!/usr/bin/env python3
"""The independent check of the Statehouse Wire (Preeti Sinha, President and CEO, 22 Dec 2026).

Every item of data/us/state-wire.json is read again against its own source page by a second reader, who was not the one
who wrote it. The result is kept in data/us/state-wire-audit.json, under a fingerprint of the item's words, figure, date
and link. The Statehouse Wire shows the verified mark (tools/perfect_states_verified.svg) only when the verdict is
"verified" and the fingerprint still matches, so an item edited after its check loses the mark until it is read again.

  python3 tools/audit_state_wire.py                       lists the items that still need a check
  python3 tools/audit_state_wire.py --strict              the same, and fails if there are any
  python3 tools/audit_state_wire.py --record FILE         records verdicts: a JSON list of
        {"url": ..., "figure": ..., "verdict": "verified" | "partly" | "mismatch" | "unreachable",
         "evidence": "what the source page says", "on": "YYYY-MM-DD"}
"""
import hashlib
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data' / 'us'
WIRE, AUDIT = DATA / 'state-wire.json', DATA / 'state-wire-audit.json'
FIELDS = ('state', 'slug', 'date', 'figure', 'line', 'type', 'signal', 'source', 'url', 'source2', 'url2')
VERDICTS = ('verified', 'partly', 'mismatch', 'unreachable')
ABOUT = ('The independent check of each item of state-wire.json against its own source, kept by '
         'tools/audit_state_wire.py. Never edit by hand.')


def fingerprint(item):
    return hashlib.sha256('\x1f'.join(item.get(f) or '' for f in FIELDS).encode('utf-8')).hexdigest()[:16]


def checks():
    return json.loads(AUDIT.read_text(encoding='utf-8'))['checks'] if AUDIT.exists() else {}


def items():
    return json.loads(WIRE.read_text(encoding='utf-8'))['items']


def verified_on(item, done):
    """The date of the check, if this exact item passed it; otherwise None."""
    c = done.get(fingerprint(item))
    return c['on'] if c and c['verdict'] == 'verified' else None


def record(path):
    done, wire = checks(), items()
    for r in json.loads(Path(path).read_text(encoding='utf-8')):
        match = [it for it in wire if it['url'] == r['url'] and it['figure'] == r['figure']]
        if len(match) != 1:
            sys.exit('%d items match %s %s' % (len(match), r['figure'], r['url']))
        if r['verdict'] not in VERDICTS or not r.get('evidence') or not re.fullmatch(r'\d{4}-\d\d-\d\d', r.get('on', '')):
            sys.exit('a verdict, the evidence and the date are all needed: %s' % r['url'])
        it = match[0]
        done[fingerprint(it)] = {'state': it['state'], 'date': it['date'], 'figure': it['figure'], 'url': it['url'],
                                 'verdict': r['verdict'], 'evidence': r['evidence'], 'on': r['on']}
    live = {fingerprint(it) for it in wire}
    done = {k: v for k, v in done.items() if k in live}
    order = sorted(done.items(), key=lambda kv: (kv[1]['date'], kv[1]['url'], kv[1]['figure']), reverse=True)
    AUDIT.write_text(json.dumps({'about': ABOUT, 'checks': dict(order)}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def main():
    if '--record' in sys.argv:
        record(sys.argv[sys.argv.index('--record') + 1])
    done, wire = checks(), items()
    waiting = [it for it in wire if not verified_on(it, done)]
    for it in waiting:
        c = done.get(fingerprint(it))
        print('%-12s %s | %s | %s | %s' % (c['verdict'] if c else 'not checked', it['date'], it['state'], it['figure'], it['url']))
    print('%d of %d items verified' % (len(wire) - len(waiting), len(wire)))
    if waiting and '--strict' in sys.argv:
        sys.exit(1)


if __name__ == '__main__':
    main()
