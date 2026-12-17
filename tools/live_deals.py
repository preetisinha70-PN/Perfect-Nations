"""The live deal count (17 Dec 2026, Preeti Sinha: "This should update automatically" and "Yes update everywhere").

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
    """The script (no <script> tag), for a page built with `built` deals. ASCII only, no ampersand pairs, no '<'."""
    return r"""
(function () {
  if (window.pnDealsApply) { window.pnDealsApply(); return; }
  var BUILT = %d, N = 0;
  function apply() {
    if (!N) { return; }
    var els = document.querySelectorAll('[data-pn-deals]'), t = N.toLocaleString('en-US');
    for (var i = 0; i !== els.length; i++) { els[i].textContent = (els[i].getAttribute('data-pn-deals') || '{n}').replace('{n}', t); }
  }
  window.pnDealsApply = apply;
  if (!window.fetch) { return; }
  var ctl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctl) { ctl.abort(); } }, 6000);
  fetch('https://jaehxbsqmodbbanaulbl.supabase.co/rest/v1/rpc/register_count', {
    method: 'POST', cache: 'no-cache', signal: ctl ? ctl.signal : undefined,
    headers: { 'apikey': '%s', 'Content-Type': 'application/json' }, body: '{}'
  }).then(function (r) { return r.ok ? r.json() : null; }).then(function (n) {
    clearTimeout(timer);
    if (n !== null) { if (typeof n === 'object') { n = n.deals; } }  // the function answers {deals, nations, ...}
    n = parseInt(n, 10);
    if (n >= BUILT) { N = n; apply(); setTimeout(apply, 2500); }
  })['catch'](function () { clearTimeout(timer); });
})();
""" % (int(built), _key())
