#!/usr/bin/env python3
"""Write pages/home-platform.html, the PitchBook section of the homepage (homepage v15.0).

Called by tools/build_home.py when 'home-platform.html' is in ORDER. Everything is counted from the data:
the deal index (tools/deals_index.py), the seven standard files (data/standards/<slug>.json) and the open
blueprints (data/blueprints.json). The search reads a small index built in: every nation (to its blueprint),
every funder active in two nations or more (to its profile), the seven standards and the platform pages.
"""
import json
import os
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402
import live_deals  # noqa: E402  (v1.8: the live deal count)
import site_data  # noqa: E402  (v2.1: the one deal database)
from build_standards import esc, ICONS  # noqa: E402

CSS = r"""
#pn-platform{
  --e:#0B3D45; --d:#082A30; --lg:#0F4C5C; --iv:#F4ECD8; --iv2:#FBF7EE; --ink:#13262A; --ink2:rgba(19,38,42,.74); --ink3:rgba(19,38,42,.56);
  --rule:rgba(11,61,69,.14); --rule2:rgba(11,61,69,.08); --fg:#F5F1E8; --mut:rgba(245,241,232,.80); --dim:rgba(245,241,232,.58);
  --hair:rgba(245,241,232,.14); --g:#E3C258; --gd:#7E5A0C; --tc:#8A3A22; --grgb:227,194,88;
  --hd:var(--pn-font-heading,"Barlow Condensed","Arial Narrow",Arial,sans-serif);
  --bd:var(--pn-font-body,"Barlow Semi Condensed",Arial,sans-serif);
  position:relative; width:100vw; margin-left:calc(50% - 50vw); overflow-x:clip; font-family:var(--bd); line-height:1.45; box-sizing:border-box; color:var(--ink);
}
#pn-platform *, #pn-platform *::before, #pn-platform *::after{ box-sizing:border-box; }
#pn-platform h2, #pn-platform h3{ text-shadow:none !important; margin:0; }
#pn-platform p{ margin:0; }
#pn-platform .pp-in{ max-width:1240px; margin:0 auto; padding:0 clamp(16px,3.4vw,40px); }
#pn-platform .pp-top{ position:relative; background:radial-gradient(60% 90% at 80% 0%, rgba(var(--grgb),.14), transparent 60%), linear-gradient(180deg, var(--lg), var(--e)); color:var(--fg); padding:clamp(26px,4.4vh,44px) 0 0; }
#pn-platform .pp-eb{ font-family:var(--hd); font-size:.72rem; font-weight:700; letter-spacing:.28em; text-transform:uppercase; color:var(--g); }
#pn-platform h2.pp-h2{ font-family:var(--hd); font-weight:600; font-size:clamp(2rem,4.4vw,3.6rem); line-height:.98; letter-spacing:-.015em; color:var(--fg) !important; margin-top:8px; max-width:20ch; }
#pn-platform h2.pp-h2 span{ color:var(--g); }
#pn-platform .pp-search{ position:relative; margin-top:18px; max-width:760px; }
#pn-platform .pp-q{ width:100%; min-height:58px; padding:0 22px 0 54px; border-radius:999px; border:1px solid rgba(var(--grgb),.55); background:rgba(8,42,48,.55); color:var(--fg); font-family:var(--bd); font-size:1.08rem; box-shadow:0 18px 40px -22px rgba(0,0,0,.7); }
#pn-platform .pp-q::placeholder{ color:var(--dim); }
#pn-platform .pp-q:focus{ outline:2px solid var(--g); outline-offset:2px; background:rgba(8,42,48,.8); }
#pn-platform .pp-search svg{ position:absolute; left:20px; top:19px; width:20px; height:20px; }
#pn-platform .pp-res{ position:absolute; z-index:30; left:0; right:0; top:64px; list-style:none; margin:0; padding:6px; background:#fff; border-radius:16px; box-shadow:0 28px 60px -20px rgba(0,0,0,.55); }
#pn-platform .pp-res[hidden]{ display:none; }
#pn-platform .pp-res a{ display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:46px; padding:8px 14px; border-radius:10px; color:var(--ink); text-decoration:none; }
#pn-platform .pp-res a b{ font-family:var(--hd); font-weight:600; font-size:1.06rem; color:var(--e); }
#pn-platform .pp-res a span{ font-size:.8rem; color:var(--ink3); white-space:nowrap; }
#pn-platform .pp-res a.is-on, #pn-platform .pp-res a:hover{ background:var(--iv); }
#pn-platform .pp-res a.pp-all{ margin-top:4px; border-top:1px solid var(--rule); border-radius:0 0 10px 10px; }
#pn-platform .pp-res a.pp-all span{ color:var(--gd); font-weight:600; }
#pn-platform .pp-res li.pp-none{ padding:12px 14px; color:var(--ink3); font-size:.92rem; }
#pn-platform .pp-quick{ display:flex; flex-wrap:wrap; gap:6px; margin-top:12px; }
#pn-platform .pp-chip{ display:inline-flex; align-items:center; min-height:36px; padding:0 14px; border-radius:999px; border:1px solid var(--hair); color:var(--mut); font-family:var(--hd); font-size:.82rem; font-weight:600; letter-spacing:.06em; text-decoration:none; }
#pn-platform .pp-chip:hover{ color:var(--fg); border-color:rgba(var(--grgb),.6); }
#pn-platform .pp-kpis{ display:grid; grid-template-columns:repeat(4,1fr); margin-top:clamp(20px,3vh,30px); border-top:1px solid var(--hair); }
#pn-platform .pp-kpi{ padding:14px clamp(10px,1.6vw,20px) 16px 0; }
#pn-platform .pp-kpi + .pp-kpi{ border-left:1px solid var(--hair); padding-left:clamp(10px,1.6vw,20px); }
#pn-platform .pp-kpi b{ display:block; font-family:var(--hd); font-weight:600; font-size:clamp(1.8rem,3.2vw,2.7rem); line-height:1; color:var(--fg); font-variant-numeric:tabular-nums; }
#pn-platform .pp-kpi span{ display:block; font-size:.86rem; color:var(--mut); margin-top:5px; }
#pn-platform a.pp-kpi--go{ display:block; text-decoration:none !important; color:inherit !important; }
#pn-platform a.pp-kpi--go:hover b, #pn-platform a.pp-kpi--go:focus-visible b{ color:var(--g); }
#pn-platform .pp-body{ background:var(--iv); padding:clamp(24px,4vh,40px) 0; }
#pn-platform .pp-k{ font-family:var(--hd); font-size:.72rem; font-weight:700; letter-spacing:.28em; text-transform:uppercase; color:var(--tc); }
#pn-platform h3.pp-h3{ font-family:var(--hd); font-weight:600; font-size:clamp(1.6rem,2.8vw,2.3rem); line-height:1; color:var(--e) !important; margin-top:4px; }
#pn-platform .pp-row{ display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:8px 20px; margin-bottom:14px; }
#pn-platform .pp-more{ font-family:var(--hd); font-weight:700; font-size:.76rem; letter-spacing:.16em; text-transform:uppercase; color:var(--e); text-decoration:none; }
#pn-platform .pp-more:hover{ color:var(--gd); }
#pn-platform .pp-std{ display:grid; grid-template-columns:repeat(7,1fr); gap:10px; }
#pn-platform .pp-tile{ display:flex; flex-direction:column; gap:6px; background:#fff; border:1px solid var(--rule); border-radius:14px; padding:14px; text-decoration:none; color:var(--ink); transition:transform .2s ease, box-shadow .2s ease, border-color .2s ease; }
#pn-platform .pp-tile:hover{ transform:translateY(-2px); border-color:var(--e); box-shadow:0 16px 34px -24px rgba(11,61,69,.7); }
#pn-platform .pp-tile i{ display:grid; place-items:center; width:38px; height:38px; border-radius:10px; background:var(--e); }
#pn-platform .pp-tile i svg{ width:24px; height:24px; }
#pn-platform .pp-tile em{ font-style:normal; font-family:var(--hd); font-size:.66rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--ink3); margin-top:4px; }
#pn-platform .pp-tile strong{ font-family:var(--hd); font-weight:600; font-size:1.3rem; line-height:1; color:var(--e); }
#pn-platform .pp-tile b{ font-family:var(--hd); font-weight:600; font-size:1.5rem; line-height:1; color:var(--tc); margin-top:4px; }
#pn-platform .pp-tile small{ font-size:.76rem; color:var(--ink2); line-height:1.3; }
#pn-platform .pp-tile span{ font-size:.78rem; color:var(--ink3); margin-top:auto; padding-top:6px; border-top:1px solid var(--rule2); }
#pn-platform .pp-enb{ display:flex; flex-wrap:wrap; align-items:baseline; gap:6px 12px; margin-top:10px; padding:11px 14px; background:#fff; border:1px dashed var(--rule); border-radius:12px; text-decoration:none; color:var(--ink2); font-size:.86rem; line-height:1.35; transition:border-color .2s ease; }
#pn-platform .pp-enb:hover{ border-color:var(--e); }
#pn-platform .pp-enb em{ font-style:normal; font-family:var(--hd); font-size:.66rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--ink3); }
#pn-platform .pp-enb b{ font-family:var(--hd); font-weight:600; font-size:1.2rem; line-height:1; color:var(--e); }
#pn-platform .pp-enb u{ text-decoration:none; margin-left:auto; color:var(--e); font-family:var(--hd); font-weight:600; white-space:nowrap; }
#pn-platform .pp-lead{ display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-top:clamp(22px,3.4vh,34px); }
#pn-platform .pp-card{ background:#fff; border:1px solid var(--rule); border-radius:14px; overflow:hidden; }
#pn-platform .pp-lis{ display:contents; }
#pn-platform .pp-card header{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; padding:12px 16px; background:var(--iv2); border-bottom:1px solid var(--rule); }
#pn-platform .pp-card header p{ font-family:var(--hd); font-size:.72rem; font-weight:700; letter-spacing:.22em; text-transform:uppercase; color:var(--tc); }
#pn-platform .pp-li{ display:grid; grid-template-columns:30px minmax(0,1fr) 120px 44px; gap:10px; align-items:center; padding:9px 16px; border-bottom:1px solid var(--rule2); color:var(--ink); text-decoration:none; }
#pn-platform .pp-li:last-child{ border-bottom:0; }
#pn-platform .pp-li:hover{ background:rgba(244,236,216,.45); }
#pn-platform .pp-li u{ text-decoration:none; font-family:var(--hd); font-weight:700; color:var(--ink3); font-size:.9rem; }
#pn-platform .pp-li strong{ font-family:var(--hd); font-weight:600; font-size:1.02rem; color:var(--e); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#pn-platform .pp-li s{ text-decoration:none; display:flex; align-items:center; gap:8px; }
#pn-platform .pp-li s i{ display:block; height:7px; border-radius:6px; background:linear-gradient(90deg, var(--e), var(--lg)); }
#pn-platform .pp-li s b{ font-family:var(--hd); font-weight:600; font-size:.96rem; font-variant-numeric:tabular-nums; }
#pn-platform .pp-li em{ font-style:normal; text-align:right; font-family:var(--hd); font-weight:600; color:var(--ink2); font-variant-numeric:tabular-nums; }
#pn-platform .pp-li.pp-hd{ min-height:0; padding-top:7px; padding-bottom:7px; font-family:var(--hd); font-size:.64rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--ink3); }
#pn-platform .pp-li.pp-hd:hover{ background:transparent; }
#pn-platform .pp-inv{ display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
#pn-platform .pp-iv{ display:flex; flex-direction:column; gap:6px; background:#fff; border:1px solid var(--rule); border-radius:14px; padding:14px; text-decoration:none; color:var(--ink); transition:transform .2s ease, box-shadow .2s ease, border-color .2s ease; }
#pn-platform .pp-iv:hover{ transform:translateY(-2px); border-color:var(--e); box-shadow:0 16px 34px -24px rgba(11,61,69,.7); }
#pn-platform .pp-iv em{ font-style:normal; font-family:var(--hd); font-size:.66rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--ink3); }
#pn-platform .pp-iv strong{ font-family:var(--hd); font-weight:600; font-size:1.2rem; line-height:1.05; color:var(--e); }
#pn-platform .pp-iv b{ font-family:var(--hd); font-weight:600; font-size:1.7rem; line-height:1; color:var(--gd, #7E5A0C); margin-top:2px; }
#pn-platform .pp-iv small{ font-size:.78rem; color:var(--ink2); line-height:1.3; }
#pn-platform .pp-iv span{ display:flex; flex-wrap:wrap; gap:5px; margin-top:auto; padding-top:8px; border-top:1px solid var(--rule2); }
#pn-platform .pp-iv span i{ font-style:normal; display:inline-block; padding:2px 8px; border-radius:999px; background:var(--iv2); border:1px solid var(--rule); font-family:var(--hd); font-size:.62rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--e); }
#pn-platform .pp-iv span i.ai{ background:#0B3D45; border-color:#0B3D45; color:#F5F1E8; }
#pn-platform .pp-iv span i.rb{ background:#8A3A22; border-color:#8A3A22; color:#F5F1E8; }
#pn-platform .pp-invrow{ margin-top:clamp(22px,3.4vh,34px); }
@media (max-width:900px){ #pn-platform .pp-inv{ grid-template-columns:repeat(2,1fr); } }
#pn-platform .pp-note{ font-size:.78rem; color:var(--ink3); margin-top:10px; }
@media (max-width:1100px){ #pn-platform .pp-std{ grid-template-columns:repeat(4,1fr); } }
@media (max-width:900px){
  #pn-platform .pp-kpis{ grid-template-columns:repeat(2,1fr); }
  #pn-platform .pp-kpi:nth-child(3){ border-left:0; padding-left:0; }
  #pn-platform .pp-kpi:nth-child(n+3){ border-top:1px solid var(--hair); }
  #pn-platform .pp-lead{ grid-template-columns:1fr; }
}
@media (max-width:720px){
  #pn-platform .pp-q{ min-height:52px; font-size:1rem; }
  #pn-platform .pp-search svg{ top:16px; }
  #pn-platform .pp-res{ top:58px; }
  #pn-platform .pp-std{ display:block; background:#fff; border:1px solid var(--rule); border-radius:14px; overflow:hidden; }
  #pn-platform .pp-tile{ display:grid; grid-template-columns:34px minmax(0,1fr) auto; grid-template-areas:"i s b" "i m m" "i n n"; column-gap:12px; row-gap:2px; align-items:center; border:0; border-top:1px solid var(--rule2); border-radius:0; padding:10px 12px; background:none; }
  #pn-platform .pp-tile:first-child{ border-top:0; }
  #pn-platform .pp-tile:hover{ transform:none; box-shadow:none; background:var(--iv2); }
  #pn-platform .pp-tile i{ grid-area:i; align-self:start; width:34px; height:34px; border-radius:9px; }
  #pn-platform .pp-tile i svg{ width:21px; height:21px; }
  #pn-platform .pp-tile em{ display:none; }
  #pn-platform .pp-tile strong{ grid-area:s; font-size:1.12rem; }
  #pn-platform .pp-tile b{ grid-area:b; font-size:1.15rem; margin:0; text-align:right; }
  #pn-platform .pp-tile small{ grid-area:m; font-size:.76rem; }
  #pn-platform .pp-tile span{ grid-area:n; font-size:.72rem; margin:0; padding:0; border:0; }
  #pn-platform .pp-li{ grid-template-columns:26px minmax(0,1fr) 90px 36px; padding:9px 12px; }
}
"""

JS = r"""
(function () {
  var root = document.getElementById('pn-platform');
  if (!root) { return; }
  var IX = /*pn:index*/null;
  var q = document.getElementById('pp-q'), res = document.getElementById('pp-res'), at = -1;
  function norm(s) {
    s = String(s || '');
    if (s.normalize) { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    return s.toLowerCase().replace(/[\u2019']/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, '');
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  for (var i = 0; i < IX.length; i++) { IX[i].push(norm(IX[i][0] + ' ' + (IX[i][4] || ''))); }
  function find(s) {
    var t = norm(s), out = [];
    if (!t) { return out; }
    for (var i = 0; i < IX.length; i++) {
      var h = IX[i][5], n = norm(IX[i][0]), r = -1;
      if (n.indexOf(t) === 0) { r = 0; } else if (n.indexOf(' ' + t) > -1) { r = 1; } else if (h.indexOf(t) > -1) { r = 2; }
      if (r > -1) { out.push([r, IX[i][3], i]); }
    }
    out.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    return out.slice(0, 8).map(function (x) { return IX[x[2]]; });
  }
  window.pnPlatformFind = find; /* the search on the homepage's first screen reads the same index (homepage v16.0) */
  /* v1.6: the last line opens every deal and mention of the words typed (/search/?q=); Return opens it */
  function word() { return q.value.replace(/^\s+|\s+$/g, ''); }
  function allUrl() { return 'https://perfectnations.com/search/?q=' + encodeURIComponent(word()); }
  function draw() {
    var hits = find(q.value);
    at = hits.length;
    if (!q.value.replace(/\s/g, '')) { res.hidden = true; res.innerHTML = ''; return; }
    res.innerHTML = hits.map(function (h) {
      return '<li><a href="' + esc(h[1]) + '"><b>' + esc(h[0]) + '</b><span>' + esc(h[2]) + '</span></a></li>';
    }).join('') + '<li><a class="pp-all is-on" href="' + esc(allUrl()) + '"><b>Every deal and mention of \\u201c' + esc(word()) + '\\u201d</b><span>All results \\u2192</span></a></li>';
    res.hidden = false;
  }
  function move(d) {
    var a = res.querySelectorAll('a'); if (!a.length) { return; }
    at = (at + d + a.length) % a.length;
    for (var i = 0; i < a.length; i++) { a[i].classList.toggle('is-on', i === at); }
  }
  if (q && res && IX) {
    q.addEventListener('input', draw);
    q.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { if (!word()) { return; } e.preventDefault(); var a = res.querySelectorAll('a'); window.location.href = (a.length ? a[Math.max(0, Math.min(at, a.length - 1))].href : allUrl()); }
      else if (e.key === 'Escape') { res.hidden = true; }
    });
    document.addEventListener('click', function (e) { if (!root.querySelector('.pp-search').contains(e.target)) { res.hidden = true; } });
    q.addEventListener('focus', function () { if (q.value) { draw(); } });
  }
})();
"""

LISTS_JS = r"""
(function () {
  /* v2.1: the two lists follow the one deal database (site/counts.json, tools/site_data.py) */
  if (!window.pnSnap) { return; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function n(v) { return Number(v).toLocaleString('en-US'); }
  function rows(list, href, top) {
    return list.map(function (r, i) {
      var w = Math.max(4, Math.round(70 * r.d / top));
      return '<a class="pp-li" href="' + esc(href(r)) + '"><u>' + (i < 9 ? '0' : '') + (i + 1) + '</u><strong>' + esc(r.name) + '</strong>' +
        '<s><i style="width:' + w + 'px"></i><b>' + n(r.d) + '</b></s><em>' + n(r.k) + '</em></a>';
    }).join('');
  }
  window.pnSnap('counts', function (c) {
    var f = document.getElementById('pp-topf'), g = document.getElementById('pp-topn');
    if (f ? c.top_f : 0) {
      var fl = c.top_f.map(function (r) { return { name: r[0], slug: r[1], d: r[2], k: r[3] }; });
      if (fl.length) { f.innerHTML = rows(fl, function (r) { return 'https://perfectnations.com/funders/#' + r.slug; }, fl[0].d); }
    }
    if (g ? c.top_n : 0) {
      var nl = c.top_n.map(function (r) { return { name: r[1], url: r[2], d: r[3], k: r[4] }; });
      if (nl.length) { g.innerHTML = rows(nl, function (r) { return r.url; }, nl[0].d); }
    }
  });
})();
"""

SEARCH_ICON = ('<svg viewBox="0 0 24 24" fill="none" stroke="#E3C258" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">'
               '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/></svg>')


def inv_total():
    """Every innovation on Innovator Profiles, the Innovator Directory included (data/innovators-total.json, written by
    tools/build_innovators.py); the profiles alone if that file is missing."""
    try:
        return int(di.load_json('data/innovators-total.json')['total'])
    except Exception:  # noqa: BLE001
        return len(di.load_json('data/innovators.json')['innovators'])


def build():
    deals = di.build()
    stds = {}
    for s in di.STANDARDS:
        p = os.path.join(ROOT, 'data', 'standards', '%s.json' % s.lower())
        if os.path.exists(p):
            stds[s] = di.load_json(os.path.relpath(p, ROOT))
    bp = di.load_json('data/blueprints.json')['open']
    F = defaultdict(lambda: {'d': 0, 'n': set()})
    N = defaultdict(lambda: {'d': 0, 'f': set()})
    for x in deals:
        N[x['nation']]['d'] += 1
        for g in x['funders']:
            F[g]['d'] += 1
            F[g]['n'].add(x['nation'])
    funders = sorted([g for g in F if len(F[g]['n']) >= 2], key=lambda g: (-F[g]['d'], -len(F[g]['n']), g))
    fset = set(funders)
    for x in deals:
        N[x['nation']]['f'].update(g for g in x['funders'] if g in fset)
    nat = {x['nation']: (x['name_of_nation'], x['url_of_nation']) for x in deals}
    std_deals = Counter(s for x in deals for s in x['standards'])
    n_enb = sum(1 for x in deals if x['enabler'])
    total = len(deals)
    # v2.1: the one deal database. With the website's snapshot (tools/site_data.py) every number here is the
    # database's: every deal, the deals of each standard, the funders and the nations. Without it, the registers.
    sc, sl = site_data.load('counts'), site_data.load('league')
    if sc and sl:
        total, n_enb = int(sc['deals']), int(sc['enablers'])
        std_deals = Counter({s: int(v[0]) for s, v in sc['std'].items()})
        F = defaultdict(lambda: {'d': 0, 'n': set()})
        Fn = {}
        for row in sl['f']:
            F[row[0]]['d'] = int(row[3])
            Fn[row[0]] = int(row[4])
        funders = [row[0] for row in sl['f']]
        N = defaultdict(lambda: {'d': 0, 'f': set()})
        Nf = {}
        for row in sl['n']:
            N[row[0]]['d'] = int(row[3])
            Nf[row[0]] = int(row[4])
            nat[row[0]] = (row[1], row[2])
    else:
        Fn = {g: len(F[g]['n']) for g in funders}
        Nf = {s: len(N[s]['f']) for s in N}
    n_sol = sum(len(v['solutions']) for v in stds.values())

    # the search index: [label, url, kind, order, extra words]
    ix = []
    for s, v in stds.items():
        ix.append([s, 'https://perfectnations.com/%s/' % s.lower(), 'BASE &#183; %d deals' % std_deals[s], 0,
                   v['line'] + ' base ' + v.get('sdg', '').lower()])
    enb = di.load_json('data/enablers.json')
    ix.append(['Enablers', 'https://perfectnations.com/enablers/', 'Beyond BASE &#183; {:,} deals'.format(n_enb), 0,
               enb['line'] + ' ' + ' '.join(k['label'] for k in enb['kinds']).lower()])
    for o in sorted(bp, key=lambda o: o['name']):
        ix.append([o['name'], o['url'], 'Nation &#183; %d deals' % N[o['slug']]['d'], 1, o['slug'].replace('-', ' ')])
    for g in funders:
        ix.append([g, 'https://perfectnations.com/funders/#%s' % di.slug(g), 'Funder &#183; %d deals' % F[g]['d'], 2, ''])
    inv = di.load_json('data/innovators.json')['innovators']
    for x in inv:
        ix.append([x['name'], 'https://perfectnations.com/innovators/#%s' % x['slug'],
                   'Innovator &#183; %s' % ', '.join(s for s in di.STANDARDS if s in x['standards']), 2,
                   ' '.join([x.get('where', '')] + list(x.get('tech', [])) + [x['org']]).lower()])
    for label, url, words in [('The BASE standards', 'food', 'base basic standards for everyone sdgs pillars'),
                              ('The Pipeline', 'pipeline', 'pipeline coming to market issuance eurobonds refinancing maturities swaps guarantees comparable deals'),
                              ('League Tables', 'league-tables', 'rankings ranked league funders investors'),
                              ('Funder Profiles', 'funders', 'funders investors directory profiles'),
                              ('Innovator Profiles', 'innovators', 'innovators technology ai robotics enterprises social enterprises solar mobile money'),
                              ('State of Nations', 'state-of-nations', 'newswire news deals wire'),
                              ('Capital Architecture', 'capital-architecture', 'instruments bonds swaps guarantees finance'),
                              ('Membership', 'membership', 'investor portal observer deal maker data room join'),
                              ('Blueprints of Nations', 'blueprints', 'blueprints map nations all')]:
        ix.append([label, 'https://perfectnations.com/%s/' % url, 'Page', 3, words])
    index = json.dumps([[a, b, c.replace('&#183;', '\u00b7'), d, e] for a, b, c, d, e in ix], ensure_ascii=True,
                       separators=(',', ':')).replace('</', '<\\/')

    tiles = []
    for s, v in stds.items():
        tiles.append('<a class="pp-tile" href="https://perfectnations.com/%s/"><i>%s</i><em>BASE</em><strong>%s</strong>'
                     '<b>%s</b><small>%s</small><span data-pn-n="std.%s.0" data-pn-tpl="{n} deals &#183; %d Solutions">'
                     '%s deals &#183; %d Solutions</span></a>'
                     % (s.lower(), ICONS.get(s.lower(), ''), s, esc(v['gap']['figure']), esc(v['gap']['label']),
                        s, len(v['solutions']), '{:,}'.format(std_deals[s]), len(v['solutions'])))

    feat = ['zipline', 'digital-green', 'sun-king', 'water-org']
    byslug = {x['slug']: x for x in inv}
    def ivtag(t):
        return '<i%s>%s</i>' % (' class="ai"' if t == 'AI' else (' class="rb"' if t == 'Robotics' else ''), esc('SI' if t == 'AI' else t))
    def short(t, n=64):
        return t if len(t) <= n else t[:t.rfind(' ', 0, n - 2)] + '\u2026'
    ivcards = ''.join('<a class="pp-iv" href="https://perfectnations.com/innovators/#%s"><em>%s</em><strong>%s</strong><b>%s</b>'
                      '<small>%s</small><span>%s</span></a>'
                      % (x['slug'], esc(' &#183; '.join(s for s in di.STANDARDS if s in x['standards'])).replace('&amp;#183;', '&#183;'),
                         esc(x['name']), esc(x['figure']), esc(short(x['label'])),
                         ''.join(ivtag(t) for t in list(x.get('tech', [])) + [x['org']]))
                      for x in (byslug[k] for k in feat if k in byslug))
    ftop = F[funders[0]]['d']
    flist = ''.join('<a class="pp-li" href="https://perfectnations.com/funders/#%s"><u>%02d</u><strong>%s</strong>'
                    '<s><i style="width:%dpx"></i><b>%s</b></s><em>%d</em></a>'
                    % (di.slug(g), i, esc(g), max(4, round(70 * F[g]['d'] / ftop)), '{:,}'.format(F[g]['d']), Fn[g])
                    for i, g in enumerate(funders[:8], 1))
    # 25 Dec 2026: a nation with no deal on record yet (San Marino) has no name here; without this the build stopped
    for s_ in N:
        if s_ not in nat:
            nat[s_] = (di.nation_name(di.nations().get(s_) or {}) or s_.replace('-', ' ').title(), 'https://perfectnations.com/blueprints/%s/' % s_)
    norder = sorted(N, key=lambda s: (-N[s]['d'], -Nf.get(s, 0), nat[s][0]))
    ntop = N[norder[0]]['d']
    nlist = ''.join('<a class="pp-li" href="%s"><u>%02d</u><strong>%s</strong><s><i style="width:%dpx"></i><b>%s</b></s><em>%d</em></a>'
                    % (esc(nat[s][1]), i, esc(nat[s][0]), max(4, round(70 * N[s]['d'] / ntop)), '{:,}'.format(N[s]['d']), Nf.get(s, 0))
                    for i, s in enumerate(norder[:8], 1))

    html = (
        '<!-- ===========================================================================\n'
        'PERFECT NATIONS - HOMEPAGE - SECTION 03 - THE PLATFORM - v2.1 - 2026-12-17\n'
        'v2.1 (homepage v16.41, Preeti Sinha, President and CEO, 17 Dec 2026: "Go ahead with all your recommendations"): one\n'
        '  deal database. Every number in this band is the deal database\'s: every deal (the blueprint registers, IFC, DFC\n'
        '  and INDIGO), the deals of each BASE standard, the funders active in two nations or more, the Enablers, and the\n'
        '  most active funders and most financed nations. The page is built with them (tools/site_data.py) and reads them\n'
        '  again after it has loaded from the website\'s snapshot, refreshed every 15 minutes; a line says how deals are\n'
        '  counted. The visitor never asks the database itself.\n'
        'v2.0 (homepage v16.37, Preeti Sinha, President and CEO, 17 Dec 2026: "if needed, can you reformat the base standard\n'
        '  so that they don\'t have a grid structure, so that it doesn\'t jump to it?"): on phones the BASE standards are a\n'
        '  compact list, one line per standard (its icon, name, figure, what the figure counts, and its deals), inside one\n'
        '  card. There is no row that scrolls sideways any more, so nothing in this section can pull the page down to it.\n'
        'v1.9 (homepage v16.35, Preeti Sinha, President and CEO, 17 Dec 2026: "near tab jumps to standards on homepage"): on\n'
        '  phones the row of BASE tiles no longer snaps (scroll-snap-type x mandatory). A snapping row can pull the whole page\n'
        '  down to itself while the page is still loading on Chrome for Android, which opened the homepage at the BASE\n'
        '  tiles even in a new tab. The tiles still slide sideways with a finger.\n'
        'v1.8 (homepage v16.30, Preeti Sinha, 17 Dec 2026: "This should update automatically"): the number of deals in the\n'
        '  heading and the first figure is read live from the deal database of the Perfect Nations app (tools/live_deals.py,\n'
        '  shared with the tape, the newswire and the About page), so it grows with it\n'
        '  (the built count stays if the database cannot be reached); the figure opens Every deal in the app.\n'
        'v1.7 (homepage v16.16, Preeti Sinha, Founder, 5 Dec 2026: "reduce any emphasis on 7 or seven standards"): the tiles\n'
        '  read BASE, with no number, and the heading reads "The BASE standards. A market in each."\n'
        'v1.6 (homepage v16.11, 2 Dec 2026): the search ends with "Every deal and mention of" the words typed, which opens\n'
        '  /search/?q=, and Return opens it (Preeti Sinha, Founder: "The search button is not doing anything when I hit return").\n'
        'v1.5 (homepage v16.1, 2 Dec 2026): the eyebrow reads "The development finance platform", the words of the hero.\n'
        'v1.4 (homepage v16.0, 2 Dec 2026), Preeti Sinha, Founder: the platform now follows State of Nations and\n'
        '  comes before the Blueprints; its search index is shared with the search on the first screen\n'
        '  (window.pnPlatformFind).\n'
        'v1.3 (homepage v15.5, 30 Nov 2026): The Pipeline (/pipeline/) joins the quick links and the search.\n'
        'v1.2 (homepage v15.3, 29 Nov 2026), Preeti Sinha, Founder: BASE, Basic Standards for Everyone: the seven\n'
        '  standards carry their BASE numbers, and the Enablers (every development deal that serves no BASE standard\n'
        '  directly) follow the tiles and join the search.\n'
        'v1.1 (homepage v15.1, 29 Nov 2026), Preeti Sinha, Founder: Innovator Profiles, presented by Perfect Nations\n'
        '  Intelligence: four innovators already at work (Zipline, Digital Green, Sun King, Water.org), a quick link, and every\n'
        '  innovator in the search.\n'
        'v1.0 (homepage v15.0, 29 Nov 2026), Preeti Sinha, Founder: "start to build the home page and the overall\n'
        '  website in the model of PitchBook". One search across every nation, funder and standard; the platform in four\n'
        '  numbers; the BASE standards as data tiles; and the League Tables in brief. WRITTEN by tools/home_platform.py\n'
        '  (called by tools/build_home.py) from the deal index and the standard files; do not edit by hand.\n'
        '=========================================================================== -->\n'
        '<style>%s</style>\n'
        '<section id="pn-platform" aria-labelledby="pp-h">\n'
        '  <div class="pp-top"><div class="pp-in">\n'
        '    <p class="pp-eb">The development finance platform</p>\n'
        '    <h2 class="pp-h2" id="pp-h">Search %d nations, <span data-pn-n="funders">%d</span> funders and <span data-pn-deals="{n} deals.">%s deals.</span></h2>\n'
        '    <div class="pp-search" role="search">%s<input class="pp-q" id="pp-q" type="search" autocomplete="off" '
        'placeholder="Search a nation, a funder or a standard" aria-label="Search nations, funders and standards" '
        'aria-controls="pp-res"><ul class="pp-res" id="pp-res" hidden></ul></div>\n'
        '    <div class="pp-quick"><a class="pp-chip" href="https://perfectnations.com/league-tables/">League Tables</a>'
        '<a class="pp-chip" href="https://perfectnations.com/pipeline/">The Pipeline</a>'
        '<a class="pp-chip" href="https://perfectnations.com/funders/">Funder Profiles</a>'
        '<a class="pp-chip" href="https://perfectnations.com/innovators/">Innovator Profiles</a>'
        '<a class="pp-chip" href="https://perfectnations.com/state-of-nations/">State of Nations</a>'
        '<a class="pp-chip" href="https://perfectnations.com/blueprints/">Blueprints</a></div>\n'
        '    <div class="pp-kpis"><a class="pp-kpi pp-kpi--go" href="https://app.perfectnations.com/register" target="_blank" rel="noopener"><b data-pn-deals="{n}">%s</b><span>deals on record, each with its source</span></a>'
        '<div class="pp-kpi"><b>%d</b><span>nations, each with a blueprint</span></div>'
        '<div class="pp-kpi"><b data-pn-n="funders">%d</b><span>funders profiled</span></div>'
        '<div class="pp-kpi"><b>%d</b><span>finance solutions and innovations proven across BASE</span></div></div>\n'
        '  </div></div>\n'
        '  <div class="pp-body"><div class="pp-in">\n'
        '    <div class="pp-row"><div><p class="pp-k">BASE &#183; Basic Standards for Everyone</p><h3 class="pp-h3">The BASE standards. A market in each.</h3></div>'
        '<a class="pp-more" href="https://perfectnations.com/food/">Open BASE &#8594;</a></div>\n'
        '    <div class="pp-std">%s</div>\n'
        '    <a class="pp-enb" href="https://perfectnations.com/enablers/"><em>+ Enablers</em><b data-pn-n="enablers">%s</b><span>development deals that build the '
        'ground BASE stands on: governance, trade, resilience, transport and digital</span><u>Open &#8594;</u></a>\n'
        '    <div class="pp-lead">\n'
        '      <div class="pp-card"><header><p>Most active funders</p><a class="pp-more" href="https://perfectnations.com/league-tables/">League Tables &#8594;</a></header><div class="pp-li pp-hd" aria-hidden="true"><u></u><strong></strong><s>Deals</s><em>Nations</em></div><div class="pp-lis" id="pp-topf">%s</div></div>\n'
        '      <div class="pp-card"><header><p>Most financed nations</p><a class="pp-more" href="https://perfectnations.com/league-tables/#lt-nations">All 195 &#8594;</a></header><div class="pp-li pp-hd" aria-hidden="true"><u></u><strong></strong><s>Deals</s><em>Funders</em></div><div class="pp-lis" id="pp-topn">%s</div></div>\n'
        '    </div>\n'
        '    <p class="pp-note">Deals on record, then funders or nations reached. Counts, never sums: the amounts are in many currencies.</p>\n'
        '    <div class="pp-row pp-invrow"><div><p class="pp-k">Innovator Profiles &#183; Perfect Nations Intelligence</p><h3 class="pp-h3">The technology already closing the gaps.</h3></div>'
        '<a class="pp-more" href="https://perfectnations.com/innovators/">All %s innovations &#8594;</a></div>\n'
        '    <div class="pp-inv">%s</div>\n'
        '  </div></div>\n'
        '<script><!--%s//--></script>\n'
        '<script><!--%s//--></script>\n'
        '<script><!--%s//--></script>\n'
        '</section>\n'
    ) % (CSS, len(bp), len(funders), '{:,}'.format(total), SEARCH_ICON, '{:,}'.format(total), len(bp), len(funders),
         n_sol, ''.join(tiles), '{:,}'.format(n_enb), flist, nlist, '{:,}'.format(inv_total()), ivcards, JS.replace('/*pn:index*/null', index),
         live_deals.live_js(total), LISTS_JS)
    bad = [c for c in html if ord(c) > 127]
    if bad:
        sys.exit('home-platform: non-ASCII characters %r' % sorted(set(bad))[:8])
    with open(os.path.join(ROOT, 'pages', 'home-platform.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    return total, len(bp), len(funders), n_sol


if __name__ == '__main__':
    print('pages/home-platform.html: %s deals, %d nations, %d funders, %d Solutions' % build())
