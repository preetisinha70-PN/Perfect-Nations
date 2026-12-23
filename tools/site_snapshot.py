#!/usr/bin/env python3
"""Write the website's snapshot of the one deal database (tools/site_data.py says what it is and who reads it).

Run every 15 minutes by .github/workflows/site-snapshot.yml, in a checkout of main with the branch site-data checked
out in OUT (default ./site-data). It asks the deal database for public.site_snapshot() (counts only, never a deal
line) through the app's publishable key, which is public by design, checks the answer and writes, inside OUT/site/:

    counts.json   league.json   nations.json   wire.json

wire.json (from 17 December 2026) is the Perfect Nations Wire as the deal database holds it, from public.site_wire():
every wire entry is a mark on a deal in public.deals, so State of Nations reads the wire from the one database
(Preeti Sinha, President and CEO, 17 Dec 2026: "I want only one database from which even the state of nations
pulls"). It is public by design: every entry is on State of Nations. It is refused if it holds fewer than 100 entries.

A file is rewritten only when its numbers change, so the branch gains a commit only when the database does. The
answer is refused, and the files kept as they are, if it is not whole: fewer than 1,000 deals or 150 nations, no
funders, or a total more than 2 percent below the last snapshot (a large removal is a decision, not a refresh;
run with --allow-drop once it is confirmed).
From 23 December 2026 a fall in the total holds back the counts only: the wire is still written, so State of Nations
keeps its new deals. (558 grants moved to their own tab on 22 December, and the refusal had frozen the wire too.) The
run then ends marked as failed, after the wire is committed, so the held counts are seen: held=1 in GITHUB_OUTPUT.

    python3 tools/site_snapshot.py [--out site-data] [--from answer.json] [--allow-drop] [--wait MINUTES]

--wait (19 Dec 2026): when the Correspondent pushes a new edition of data/state-of-nations.json, the deal database
takes it in at its next hourly sync (private.sync_if_changed, at 23 minutes past the hour). With --wait the tool asks
public.site_wire() every 3 minutes, for at most MINUTES, until the wire differs from site/wire.json, then writes the
snapshot as usual. GitHub runs the 15-minute schedule only every few hours, so on 19 Dec the website showed six deals
fewer than the app (Preeti Sinha: "State of nations page did not update ? Different deals on wire in app versus
website?"); the push now starts the refresh itself.
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://jaehxbsqmodbbanaulbl.supabase.co/rest/v1/rpc/site_snapshot'
WIRE_URL = 'https://jaehxbsqmodbbanaulbl.supabase.co/rest/v1/rpc/site_wire'
STD8 = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood', 'Enablers']
ABOUT = {
    'counts': 'The website\u2019s numbers from the one deal database of Perfect Nations: every deal, the deals of each '
              'BASE standard, the most active funders and nations. Counts, never sums. Written every 15 minutes by '
              'tools/site_snapshot.py from public.site_snapshot(); do not edit by hand.',
    'league': 'Every funder active in two nations or more, ranked by deals in the one deal database: [name, profile '
              'slug, type, deals, nations, regions, latest year-month, deals by standard (std), top nations]; the '
              'regions (total deals, then [funder index, deals, nations]); every nation [slug, name, blueprint, '
              'deals, funders, standards]. Counts, never sums. Written by tools/site_snapshot.py; do not edit.',
    'nations': 'For each nation: [deals in the one deal database, lines of its capital instruments register in the '
               'database]. Written by tools/site_snapshot.py; do not edit by hand.',
    'wire': 'The Perfect Nations Wire from the one deal database (public.site_wire()): every entry as published, with '
            'the deal it marks (deal) and its scope (nation, regional or global), newest first. Read by State of '
            'Nations. Written by tools/site_snapshot.py; do not edit by hand.',
}


def key():
    src = open(os.path.join(ROOT, 'apps/connect/src/lib/supabase.ts'), encoding='utf-8').read()
    m = re.search(r"SUPABASE_KEY = '(sb_publishable_[A-Za-z0-9_-]+)'", src)
    if not m:
        sys.exit('site_snapshot: the app publishable key was not found in apps/connect/src/lib/supabase.ts')
    return m.group(1)


def ask(url=URL):
    req = urllib.request.Request(url, data=b'{}', method='POST',
                                 headers={'apikey': key(), 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))


def read(path):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:  # noqa: BLE001
        return None


def body(d):
    return {k: v for k, v in (d or {}).items() if k not in ('asof', 'about')}


def wait_for_wire(path, minutes):
    """Ask public.site_wire() every 3 minutes until its wire differs from the snapshot in path, for at most minutes."""
    old = (read(path) or {}).get('wire')
    end = time.time() + 60 * minutes
    while True:
        try:
            w = ask(WIRE_URL)
            if isinstance(w, list) and w and isinstance(w[0], dict) and 'site_wire' in w[0]:
                w = w[0]['site_wire']
            new = (w or {}).get('wire') if isinstance(w, dict) else None
            if isinstance(new, list) and new != old:
                print('site_snapshot: the deal database holds a new wire (%d entries)' % len(new))
                return
        except Exception as e:  # noqa: BLE001
            print('site_snapshot: the wire was not read while waiting (%s)' % e)
        if time.time() + 180 > end:
            print('site_snapshot: no new wire after %d minutes; writing the snapshot as it is' % minutes)
            return
        time.sleep(180)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='site-data')
    ap.add_argument('--from', dest='src', default='')
    ap.add_argument('--wire-from', dest='wsrc', default='')
    ap.add_argument('--allow-drop', action='store_true')
    ap.add_argument('--wait', type=int, default=0)
    a = ap.parse_args()
    if a.wait > 0 and not a.src:
        wait_for_wire(os.path.join(a.out, 'site', 'wire.json'), a.wait)
    snap = read(a.src) if a.src else ask()
    if isinstance(snap, list) and snap and isinstance(snap[0], dict) and 'site_snapshot' in snap[0]:
        snap = snap[0]['site_snapshot']
    c, lg, nat = snap.get('counts') or {}, snap.get('league') or {}, snap.get('nations') or {}
    deals, nations, funders = int(c.get('deals') or 0), int(c.get('nations') or 0), len(lg.get('f') or [])
    if deals < 1000 or nations < 150 or not funders or len(nat) < 150:
        sys.exit('site_snapshot: refused, the answer is not whole (%d deals, %d nations, %d funders, %d nation rows)'
                 % (deals, nations, funders, len(nat)))
    site = os.path.join(a.out, 'site')
    os.makedirs(site, exist_ok=True)
    prev = read(os.path.join(site, 'counts.json'))
    held = bool(prev and not a.allow_drop and deals < 0.98 * int(prev.get('deals') or 0))
    if held:
        print('::error::site_snapshot: counts held, the total fell from %d to %d deals (more than 2 percent); the '
              'wire is still written. Run with --allow-drop once the removal is confirmed.'
              % (int(prev['deals']), deals))
        if os.environ.get('GITHUB_OUTPUT'):
            with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as f:
                f.write('held=1\n')
    asof = snap.get('asof') or ''
    files = {
        'counts': dict(c, v=1),
        'league': dict(lg, v=1, std=STD8),
        'nations': {'v': 1, 'n': nat},
    }
    if held:
        files = {}
    try:
        wsnap = read(a.wsrc) if a.wsrc else (None if a.src else ask(WIRE_URL))
    except Exception as e:  # noqa: BLE001
        wsnap = None
        print('site_snapshot: the wire was not read (%s); wire.json kept as it is' % e)
    if isinstance(wsnap, list) and wsnap and isinstance(wsnap[0], dict) and 'site_wire' in wsnap[0]:
        wsnap = wsnap[0]['site_wire']
    wire = (wsnap or {}).get('wire') if isinstance(wsnap, dict) else None
    if isinstance(wire, list) and len(wire) >= 100:
        files['wire'] = {'v': 1, 'page': 'wire', 'count': len(wire), 'wire': wire}
    elif wsnap is not None:
        print('site_snapshot: the wire was refused (%s entries); wire.json kept as it is' % (len(wire) if isinstance(wire, list) else 'no'))
    changed = []
    for name, data in files.items():
        path = os.path.join(site, name + '.json')
        old = read(path)
        if old is not None and body(old) == body(data):
            continue
        out = {'about': ABOUT[name], 'asof': asof}
        out.update(data)
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
        changed.append(name)
    print('site_snapshot: %d deals, %d nations, %d funders; %s' % (deals, nations, funders,
          ('written: ' + ', '.join(changed)) if changed else 'unchanged'))


if __name__ == '__main__':
    main()
