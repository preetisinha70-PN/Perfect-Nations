#!/usr/bin/env python3
"""The one deal database, read by the website (step 1 of "One deal database", Preeti Sinha, President and CEO,
17 Dec 2026: "Go ahead with all your recommendations").

Every deal lives in the deal database of the Perfect Nations app (Supabase). Every 15 minutes the GitHub workflow
.github/workflows/site-snapshot.yml asks it for the website's numbers (the function public.site_snapshot, counts
only, never a deal line) and public.site_wire (the Perfect Nations Wire, public by design), and writes four small
files to the branch site-data, never to main:

    site/counts.json    the totals, the deals of each BASE standard, the most active funders and nations, and the
                        Regional and Global deals (scope)
    site/league.json    every funder active in two nations or more, the regions and every nation, for the League
                        Tables and the Funder Profiles
    site/nations.json   for each nation, its deals in the database and the lines of its capital instruments register
    site/wire.json      the Perfect Nations Wire as the database holds it, read by State of Nations (step 2, 17 Dec
                        2026: "I want only one database from which even the state of nations pulls")

A deal belongs to one nation, to a region (Regional) or to no single region (Global). Every wire entry is a mark on a
deal: the Correspondent still writes the wire in data/state-of-nations.json, and the database matches each entry to
the deal it already holds or keeps it as a deal of its own (private.sync_wire).

The website never asks the database itself. A page reads these files after it has loaded (LOADER_JS, shared by
every page part that uses them), and a builder reads them through load() so the page is built with the same
numbers. If the files cannot be read, the numbers built into the page stay.

The full list of deals stays in the app, for members (her decision of 17 Dec 2026: "For visitors keep full deal
list in app for members").
"""
import json
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRANCH = 'site-data'
RAW = 'https://raw.githubusercontent.com/preetisinha70-PN/perfect-nations/site-data/site/'
CDN = 'https://cdn.jsdelivr.net/gh/preetisinha70-PN/perfect-nations@site-data/site/'
APP = 'https://app.perfectnations.com/register'
STANDARDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
_cache = {}


def load(name):
    """The snapshot file `name` (counts, league, nations or wire) from the site-data branch, or None if it cannot be read.
    Reads origin/site-data (fetched by the builder), then a local copy in data/site/ if one was placed there for a
    test. Never raises."""
    if name in _cache:
        return _cache[name]
    out = None
    for ref in ('origin/' + BRANCH, BRANCH):
        try:
            txt = subprocess.run(['git', 'show', '%s:site/%s.json' % (ref, name)], cwd=ROOT, capture_output=True,
                                 text=True, timeout=20)
            if txt.returncode == 0 and txt.stdout.strip():
                out = json.loads(txt.stdout)
                break
        except Exception:  # noqa: BLE001
            pass
    if out is None:
        p = os.path.join(ROOT, 'data', 'site', '%s.json' % name)
        if os.path.exists(p):
            try:
                with open(p, encoding='utf-8') as f:
                    out = json.load(f)
            except Exception:  # noqa: BLE001
                out = None
    _cache[name] = out
    return out


def fetch():
    """Fetch the site-data branch so load() reads the latest snapshot (quietly; the builder works without it)."""
    try:
        subprocess.run(['git', 'fetch', '-q', 'origin', '+refs/heads/%s:refs/remotes/origin/%s' % (BRANCH, BRANCH)],
                       cwd=ROOT, capture_output=True, timeout=60)
    except Exception:  # noqa: BLE001
        pass


# The loader every page part shares. window.pnSnap(name, fn) calls fn(data) once the page has loaded and the file
# has been read (from GitHub, then jsDelivr, six seconds each); a file is fetched once per page however many parts
# ask. It then fills every element marked data-pn-n="<path>" from counts.json, where <path> is a dotted path into
# the file (deals, funders, enablers, std.Food.0 ...) and data-pn-tpl, if present, is the text with {n} for the
# number. ASCII only, no ampersand pairs, no '<'.
LOADER_JS = r"""
(function () {
  if (window.pnSnap) { return; }
  var BASES = ['%s', '%s'], got = {};
  function fetchOne(name) {
    if (got[name]) { return got[name]; }
    got[name] = new Promise(function (done) {
      var i = 0;
      (function next() {
        if (i === BASES.length || !window.fetch) { done(null); return; }
        var url = BASES[i++] + name + '.json';
        var ctl = window.AbortController ? new AbortController() : null;
        var t = setTimeout(function () { if (ctl) { ctl.abort(); } }, 6000);
        fetch(url, { cache: 'no-cache', signal: ctl ? ctl.signal : undefined }).then(function (r) {
          if (!r.ok) { throw new Error('status'); }
          return r.json();
        }).then(function (j) { clearTimeout(t); if (j ? j.v : 0) { done(j); } else { next(); } })['catch'](function () { clearTimeout(t); next(); });
      })();
    });
    return got[name];
  }
  function later(fn) {
    var go = function () { (window.requestIdleCallback || function (f) { return setTimeout(f, 300); })(fn); };
    if (document.readyState === 'complete') { go(); } else { window.addEventListener('load', go); }
  }
  function pick(o, path) {
    var parts = String(path).split('.');
    for (var i = 0; i !== parts.length; i++) { if (o === null || o === undefined) { return null; } o = o[parts[i]]; }
    return o;
  }
  function fill(c) {
    var els = document.querySelectorAll('[data-pn-n]');
    for (var i = 0; i !== els.length; i++) {
      var v = pick(c, els[i].getAttribute('data-pn-n'));
      if (typeof v !== 'number') { continue; }
      els[i].textContent = (els[i].getAttribute('data-pn-tpl') || '{n}').replace('{n}', v.toLocaleString('en-US'));
    }
  }
  window.pnSnap = function (name, fn) { later(function () { fetchOne(name).then(function (j) { if (j) { try { fn(j); } catch (e) {} } }); }); };
  window.pnSnapFill = fill;
  window.pnSnap('counts', function (c) { fill(c); setTimeout(function () { fill(c); }, 2500); });
})();
""" % (RAW, CDN)


def slug(s):
    """A funder's profile address, as tools/deals_index.py and public.site_snapshot() make it."""
    import re
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('\u00e9', 'e').replace('\u00e8', 'e')).strip('-')
