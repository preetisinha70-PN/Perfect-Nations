"""The live deal count (17 Dec 2026, Preeti Sinha: "This should update automatically" and "Yes update everywhere").

Since step 1 of One deal database (17 Dec 2026, "Go ahead with all your recommendations"), the count comes from the
website's snapshot of the deal database, site/counts.json on the branch site-data, written every 15 minutes by
.github/workflows/site-snapshot.yml (tools/site_data.py), so visitors never ask the database themselves. What
follows describes the marks, which are unchanged.

Every page part that shows the total number of deals marks the number with data-pn-deals="<template>", where {n} stands
for the number ("{n}", or "{n} deals &#183; 195 nations"), and carries LIVE_JS once in a script. The first copy on a page
asks the deal database of the Perfect Nations app for the count (the public function register_count, which
answers {"deals": N, "nations": 195, ...}, through the app's
publishable key, which is public by design) and writes it into every marked element; later copies only re-apply it,
after their own scripts have drawn. The count built into the page stays when the database cannot be reached within six
seconds, or answers with fewer deals than the page was built with.
"""
import re
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _key():
    src = open(os.path.join(ROOT, 'apps/connect/src/lib/supabase.ts'), encoding='utf-8').read()
    m = re.search(r"SUPABASE_KEY = '(sb_publishable_[A-Za-z0-9_-]+)'", src)
    if not m:
        raise SystemExit('live_deals: the app publishable key was not found in apps/connect/src/lib/supabase.ts')
    return m.group(1)


def live_js(built):
    """The script (no <script> tag), for a page built with `built` deals. ASCII only, no ampersand pairs, no '<'.
    It carries the shared loader of tools/site_data.py and writes counts.json's `deals` into every data-pn-deals mark."""
    import site_data
    return site_data.LOADER_JS + r"""
(function () {
  if (window.pnDealsApply) { window.pnDealsApply(); return; }
  var BUILT = %d, N = 0;
  function apply() {
    if (!N) { return; }
    var els = document.querySelectorAll('[data-pn-deals]'), t = N.toLocaleString('en-US');
    for (var i = 0; i !== els.length; i++) { els[i].textContent = (els[i].getAttribute('data-pn-deals') || '{n}').replace('{n}', t); }
  }
  window.pnDealsApply = apply;
  window.pnSnap('counts', function (c) {
    var n = parseInt(c.deals, 10);
    if (n >= BUILT) { N = n; apply(); setTimeout(apply, 2500); }
  });
})();
""" % int(built)
