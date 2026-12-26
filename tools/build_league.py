#!/usr/bin/env python3
"""Build the League Tables (pages/league-tables.html, root pn-league) and the Funder Profiles
(pages/funders.html, root pn-funders) from the deal index (tools/deals_index.py).

Both pages share the design of the seven standard pages: the style of src/standard.html is read at build time,
so a change to the standard pages' look carries here. Adds no fact; counts, never sums.

    python3 tools/build_league.py
"""
import json
import os
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import deals_index as di  # noqa: E402
import site_data  # noqa: E402  (v1.7: the one deal database)
import trusted_sources as TS  # noqa: E402  (24 Dec 2026: no link to a blocked or watch-list source)
from build_standards import esc, ICONS, SVG  # noqa: E402

VERSION = '1.8.2'  # 1.8.2: the Funders Steward records the Beyond the Grid Fund for Africa’s results-based financing in Burkina Faso, DR Congo, Liberia, Uganda and Zambia (Funders Steward, 25 Dec 2026)  # 1.8: one open Design Studio: everyone who joins is a Co-Designer, free; the Pipeline is kept by Perfect Nations and a nation briefing is asked for (Preeti Sinha, President and CEO, 23 Dec 2026)  # 1.7.2: the Funders Steward records Acumen’s Hardest-to-Reach deals in Zambia, Malawi and Uganda, Lok Capital (India) and the Climate Finance Blending Facility (Nigeria) (Funders Steward, 22 Dec 2026)  # 1.7.1: Funder Profiles +3 funders, Amethis (South Africa, Morocco, Côte d’Ivoire), the Grundfos Foundation (Ethiopia, Ukraine) and Google.org (India, Nigeria) (Funders Steward, 18 Dec 2026)  # 1.7: one deal database: the League Tables and the Funder Profiles rank every deal in the Perfect Nations deal database (the blueprint registers, IFC, DFC and INDIGO), built from its snapshot and read again from it after the page loads, refreshed every 15 minutes; each profile's latest deals stay those of the registers, and every deal is in the app for members (Preeti Sinha, President and CEO, 17 Dec 2026: "Go ahead with all your recommendations" and "For visitors keep full deal list in app for members").  # 1.6.4: Funder Profiles +1 funder, Habitat for Humanity’s MicroBuild Fund (Bosnia and Herzegovina, Guatemala, Indonesia), and the Gates Foundation in Pakistan (Funders Steward, 15 Dec 2026)  # 1.6.3: Funder Profiles +1 funder, the British Asian Trust (India and Pakistan; Preeti Sinha, 13 Dec 2026: "Add British Asian Trust to list of funders").  # 1.6.2: Funder Profiles +2 funders, the Rome Process/Mattei Plan Financing Facility and Uptime Global (Funders Steward, 11 Dec 2026)  # 1.6.1: Funder Profiles +3 funders, GiveWell, the Gates Foundation and Copenhagen Infrastructure Partners (Funders Steward, 10 Dec 2026)  # 1.6: the Funder Profiles close with Contact Perfect Nations, in place of Request a Nation Briefing (Preeti Sinha, Founder, 10 Dec 2026)  # 1.5: Read the Perfect Nations(R) Wire (3 Dec 2026)  # 1.4: the Pipeline joins the data menu (30 Nov 2026). 1.3: BASE and Enablers (29 Nov 2026). 1.2: Energy counts by purpose and labels by fuel (29 Nov 2026). 1.1: 1.1: Innovator Profiles joins the data menu (29 Nov 2026)
ASOF = '2026-11-29'  # the registers' record date until v1.6.4; since v1.7 the date of the snapshot (or of the build)
STD = di.STANDARDS
MIN_NATIONS = 2


slug = di.slug


def base_parts():
    with open(os.path.join(ROOT, 'src', 'standard.html'), encoding='utf-8') as f:
        t = f.read()
    css = t[t.index('<style>') + len('<style>'):t.index('</style>')]
    js = t[t.index('  /* the tab bar follows the reader */'):t.index('\n})();\n//--></script>')]
    js = js.replace("all('.st-band')", "all('.st-band')")
    return css, js


def nav(current):
    items = [('League Tables', 'league-tables'), ('Pipeline', 'pipeline'), ('Funder Profiles', 'funders'),
             ('Innovator Profiles', 'innovators'),
             ('BASE standards', 'food'), ('Enablers', 'enablers'),
             ('State of Nations', 'state-of-nations'), ('Blueprints', 'blueprints')]
    out = []
    for label, s in items:
        if s == current:
            out.append('<span class="st-chip" aria-current="page">%s</span>' % label)
        else:
            out.append('<a class="st-chip" href="https://perfectnations.com/%s/">%s</a>' % (s, label))
    return ''.join(out)


def dots(stds):
    return '<span class="st-dots" title="%s">%s</span>' % (
        esc(', '.join(s for s in STD if s in stds) or 'none'),
        ''.join('<i class="on"></i>' if s in stds else '<i></i>' for s in STD))


def fill(page, rep, slots, rootid):
    for k, v in rep.items():
        page = page.replace(k, v)
    if re.findall(r'__[A-Z]+__', page):
        sys.exit('unfilled tokens: %s' % re.findall(r'__[A-Z]+__', page))
    for k, v in slots.items():
        page = page.replace('<!--pn:%s-->' % k, v)
    left = re.findall(r'<!--pn:[\w-]+-->', page)
    if left:
        sys.exit('unfilled: %s' % left)
    bad = [c for c in page if ord(c) > 127]
    if bad:
        sys.exit('non-ASCII characters: %r' % sorted(set(bad))[:10])
    first = re.search(r'\bid="(pn-[^"]+)"', page)
    if not first or first.group(1) != rootid:
        sys.exit('the first pn- id must be %s' % rootid)
    return page


def model_from_registers(deals):
    """The tables from the capital instruments registers alone (the page's fallback when no snapshot can be read)."""
    F = defaultdict(lambda: {'deals': 0, 'nations': Counter(), 'regions': set(), 'std': Counter(), 'types': Counter(), 'latest': ''})
    for x in deals:
        for g in x['funders']:
            e = F[g]
            e['deals'] += 1
            e['nations'][x['nation']] += 1
            if x['region']:
                e['regions'].add(x['region'])
            for s in x['standards']:
                e['std'][s] += 1
            if x['enabler']:
                e['std'][di.ENABLERS] += 1
            e['types'][x['type']] += 1
            if x['date'] and x['date'] > e['latest']:
                e['latest'] = x['date']
    names = sorted([g for g in F if len(F[g]['nations']) >= MIN_NATIONS],
                   key=lambda g: (-F[g]['deals'], -len(F[g]['nations']), g))
    nat_names = {x['nation']: (x['name_of_nation'], x['url_of_nation']) for x in deals}
    funders = []
    for g in names:
        e = F[g]
        funders.append({'name': g, 'slug': slug(g), 'type': di.funder_type(g, e['types']), 'd': e['deals'],
                        'k': len(e['nations']), 'g': len(e['regions']), 'l': e['latest'],
                        'std': [e['std'][s] for s in STD + [di.ENABLERS]],
                        'top': [[s, c] for s, c in sorted(e['nations'].items(), key=lambda t: (-t[1], nat_names[t[0]][0]))[:8]]})
    rank = {g: i for i, g in enumerate(names)}
    regions = []
    for r in di.REGIONS:
        inr = [x for x in deals if x['region'] == r]
        if not inr:
            continue
        cnt, nat = Counter(), defaultdict(set)
        for x in inr:
            for g in x['funders']:
                if g in rank:
                    cnt[g] += 1
                    nat[g].add(x['nation'])
        lead = sorted(cnt, key=lambda g: (-cnt[g], -len(nat[g]), g))[:10]
        regions.append([r, len(inr), [[rank[g], cnt[g], len(nat[g])] for g in lead]])
    N = defaultdict(lambda: {'deals': 0, 'funders': set(), 'std': set()})
    for x in deals:
        e = N[x['nation']]
        e['deals'] += 1
        e['funders'].update(g for g in x['funders'] if g in rank)
        e['std'].update(x['standards'])
    norder = sorted(N, key=lambda s: (-N[s]['deals'], -len(N[s]['funders']), nat_names[s][0]))
    nations = [[s, nat_names[s][0], nat_names[s][1], N[s]['deals'], len(N[s]['funders']), [x for x in STD if x in N[s]['std']]]
               for s in norder]
    return {'funders': funders, 'regions': regions, 'nations': nations, 'types': dict(Counter(x['type'] for x in deals)),
            'total': len(deals), 'direct': sum(1 for x in deals if x['standards']), 'asof': di.ASOF_DEFAULT if hasattr(di, 'ASOF_DEFAULT') else ''}


def model_from_snapshot(sc, sl):
    """The tables from the one deal database (tools/site_data.py): every deal, the registers, IFC, DFC and INDIGO."""
    funders = [{'name': r[0], 'slug': r[1], 'type': r[2], 'd': r[3], 'k': r[4], 'g': r[5], 'l': r[6] or '', 'std': r[7],
                'top': r[8]} for r in sl['f']]
    regions = [[r, sl['reg'][r][0], sl['reg'][r][1]] for r in di.REGIONS if r in sl['reg']]
    return {'funders': funders, 'regions': regions, 'nations': sl['n'], 'types': sc.get('types', {}),
            'total': int(sc['deals']), 'direct': int(sc['direct']), 'asof': (sl.get('asof') or '')[:10]}


def when(ym):
    """'2026-11' as Nov 2026, '2026' as 2026."""
    if not ym:
        return ''
    if len(ym) >= 7:
        return di.when((int(ym[:4]), int(ym[5:7])))
    return ym[:4]


# The League Tables page draws its tables again from site/league.json and site/counts.json after it has loaded,
# with the same rows as main() writes (v1.7). Shares the loader of tools/site_data.py.
LEAGUE_JS = r"""
(function () {
  var root = document.getElementById('pn-league');
  if (!root || !window.pnSnap) { return; }
  var STD = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood'], HEAT = STD.concat(['Enablers']);
  var SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var REG = /*pn:regions*/null, CATS = /*pn:cats*/null, BUILT = /*pn:asof*/null;
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function n(v) { return Number(v).toLocaleString('en-US'); }
  function two(i) { return (i < 10 ? '0' : '') + i; }
  function when(ym) { if (!ym) { return ''; } return ym.length >= 7 ? SHORT[parseInt(ym.slice(5, 7), 10) - 1] + ' ' + ym.slice(0, 4) : ym.slice(0, 4); }
  function dots(on) {
    var names = STD.filter(function (s) { return on.indexOf(s) > -1; });
    return '<span class="st-dots" title="' + esc(names.join(', ') || 'none') + '">' + STD.map(function (s) { return on.indexOf(s) > -1 ? '<i class="on"></i>' : '<i></i>'; }).join('') + '</span>';
  }
  function cat(t) { return CATS[t] || (t.charAt(0).toUpperCase() + t.slice(1)); }
  function bar(v, top, unit) { return '<span class="st-bar"><i style="width:' + Math.max(3, Math.round(100 * v / top)) + '%"></i><b>' + n(v) + '<span class="st-u"> ' + unit + '</span></b></span>'; }
  function draw(L, C) {
    var F = L.f;
    if (!F || !F.length) { return; }
    var tb = root.querySelector('#lt-ft tbody'), top = F[0][3];
    if (tb) {
      tb.innerHTML = F.map(function (r, i) {
        var on = STD.filter(function (s, j) { return r[7][j] > 0; });
        return '<tr data-t="' + esc(r[2]) + '"><td class="st-rk">' + two(i + 1) + '</td><td><a class="st-nat" href="https://perfectnations.com/funders/#' + esc(r[1]) + '">' + esc(r[0]) + '</a>' +
          '<span class="st-sm">' + esc(cat(r[2])) + '</span></td><td>' + bar(r[3], top, 'deals') + '</td><td class="n"><b>' + n(r[4]) + '</b><span class="st-u"> nations</span></td><td>' + dots(on) +
          '</td><td class="n"><span class="st-sm">' + esc(when(r[6])) + '</span></td></tr>';
      }).join('');
    }
    var types = root.querySelector('[aria-label="Filter the funders by type"]');
    if (types) {
      var tc = {}, order = Object.keys(CATS);
      F.forEach(function (r) { tc[r[2]] = (tc[r[2]] || 0) + 1; });
      var keys = Object.keys(tc).sort(function (a, b) { var x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
      types.innerHTML = '<button type="button" class="st-f" data-t="all" aria-pressed="true">All<em>' + F.length + '</em></button>' +
        keys.map(function (k) { return '<button type="button" class="st-f" data-t="' + esc(k) + '" aria-pressed="false">' + esc(cat(k)) + '<em>' + tc[k] + '</em></button>'; }).join('');
    }
    var hb = root.querySelector('.st-heat tbody');
    if (hb) {
      var hs = F.slice(0, 15), hmax = 1, emax = 1;
      hs.forEach(function (r) { for (var j = 0; j < 7; j++) { hmax = Math.max(hmax, r[7][j]); } emax = Math.max(emax, r[7][7]); });
      hb.innerHTML = hs.map(function (r) {
        return '<tr><td class="nm"><a class="st-nat" href="https://perfectnations.com/funders/#' + esc(r[1]) + '">' + esc(r[0]) + '</a></td>' + HEAT.map(function (s, j) {
          var v = r[7][j], m = j === 7 ? emax : hmax, a = v ? 0.06 + 0.86 * Math.pow(v / m, 0.6) : 0;
          return '<td class="h"><b style="background:rgba(11,61,69,' + a.toFixed(2) + ');color:' + (a > 0.45 ? '#F5F1E8' : '#13262A') + '">' + (v ? n(v) : '&#183;') + '</b></td>';
        }).join('') + '</tr>';
      }).join('');
    }
    var regs = root.querySelector('[aria-label="Choose the region"]'), rb = root.querySelector('#lt-rt tbody');
    if (regs ? rb : 0) {
      var keys2 = Object.keys(REG).filter(function (k) { return L.reg[k]; });
      regs.innerHTML = keys2.map(function (k, i) { return '<button type="button" class="st-f" data-r="' + k + '" aria-pressed="' + (i ? 'false' : 'true') + '">' + esc(REG[k]) + '<em>' + n(L.reg[k][0]) + '</em></button>'; }).join('');
      rb.innerHTML = keys2.map(function (k, i) {
        var lead = L.reg[k][1], rt = lead.length ? lead[0][1] : 1;
        return lead.map(function (x, j) {
          var r = F[x[0]];
          return '<tr data-r="' + k + '"' + (i ? ' hidden' : '') + '><td class="st-rk">' + two(j + 1) + '</td><td><a class="st-nat" href="https://perfectnations.com/funders/#' + esc(r[1]) + '">' + esc(r[0]) + '</a></td>' +
            '<td>' + bar(x[1], rt, 'deals') + '</td><td class="n"><b>' + n(x[2]) + '</b><span class="st-u"> nations</span></td></tr>';
        }).join('');
      }).join('');
    }
    var nb = root.querySelector('#lt-nt tbody');
    if (nb ? L.n.length : 0) {
      var nt = L.n[0][3];
      nb.innerHTML = L.n.map(function (r, i) {
        return '<tr><td class="st-rk">' + two(i + 1) + '</td><td><a class="st-nat" href="' + esc(r[2]) + '">' + esc(r[1]) + '</a></td><td>' + bar(r[3], nt, 'deals') +
          '</td><td class="n"><b>' + n(r[4]) + '</b><span class="st-u"> funders</span></td><td>' + dots(r[5]) + '</td><td><a class="st-go" href="' + esc(r[2]) + '">Open &#8594;</a></td></tr>';
      }).join('');
    }
    var k = root.querySelectorAll('.st-kpi b');
    if (k.length > 3) { k[0].textContent = n(C.deals); k[1].textContent = n(L.n.length); k[2].textContent = n(F.length); k[3].textContent = n(C.direct); }
    if (window.pnLeagueRefresh) { window.pnLeagueRefresh(); }
  }
  window.pnSnap('counts', function (C) { window.pnSnap('league', function (L) { if (L.asof !== BUILT) { draw(L, C); } }); });
})();
"""


def main():
    site_data.fetch()
    deals = di.build(__import__('datetime').date.today().isoformat())
    ca = di.load_json('data/capital-architecture.json')
    cats = {c['cat']: c['label'] for c in ca['record']['by']}
    cat_order = [c['cat'] for c in ca['record']['by']]
    css, common = base_parts()
    sc, sl = site_data.load('counts'), site_data.load('league')
    M = model_from_snapshot(sc, sl) if (sc and sl) else model_from_registers(deals)
    asof_iso = M['asof'] or __import__('datetime').date.today().isoformat()
    d = asof_iso.split('-')
    asof = '%d %s %s' % (int(d[2]), di.MONTHS[int(d[1]) - 1], d[0])
    FL = M['funders']
    names = [f['name'] for f in FL]
    byname = {f['name']: f for f in FL}
    rank = {g: i + 1 for i, g in enumerate(names)}

    def dots_of(f):
        return dots({s for s, v in zip(STD, f['std'][:7]) if v})

    # ---- League Tables ----
    top = FL[0]['d']
    frows = []
    for f in FL:
        frows.append(
            '<tr data-t="%s"><td class="st-rk">%02d</td><td><a class="st-nat" href="https://perfectnations.com/funders/#%s">%s</a>'
            '<span class="st-sm">%s</span></td><td><span class="st-bar"><i style="width:%d%%"></i><b>%s<span class="st-u"> deals</span></b></span></td>'
            '<td class="n"><b>%d</b><span class="st-u"> nations</span></td><td>%s</td><td class="n"><span class="st-sm">%s</span></td></tr>'
            % (esc(f['type']), rank[f['name']], f['slug'], esc(f['name']), esc(cats.get(f['type'], f['type'].title())),
               max(3, round(100 * f['d'] / top)), '{:,}'.format(f['d']), f['k'], dots_of(f), when(f['l'])))
    tcount = Counter(f['type'] for f in FL)
    type_btns = ['<button type="button" class="st-f" data-t="all" aria-pressed="true">All<em>%d</em></button>' % len(FL)]
    for c in sorted(tcount, key=lambda c: cat_order.index(c) if c in cat_order else 99):
        type_btns.append('<button type="button" class="st-f" data-t="%s" aria-pressed="false">%s<em>%d</em></button>'
                         % (esc(c), esc(cats.get(c, c.title())), tcount[c]))

    heat_f = FL[:15]
    HEAT = STD + [di.ENABLERS]
    hmax = max([f['std'][j] for f in heat_f for j in range(7)] + [1])
    emax = max([f['std'][7] for f in heat_f] + [1])
    heathead = ''.join('<th class="h"><a href="https://perfectnations.com/%s/">%s</a></th>' % (s.lower(), s) for s in HEAT)
    heat = []
    for f in heat_f:
        cells = []
        for j, s in enumerate(HEAT):
            v = f['std'][j]
            m = emax if j == 7 else hmax
            a = 0.06 + 0.86 * (v / m) ** 0.6 if v else 0
            fg = '#F5F1E8' if a > 0.45 else '#13262A'
            cells.append('<td class="h"><b style="background:rgba(11,61,69,%.2f);color:%s">%s</b></td>' % (a, fg, '{:,}'.format(v) if v else '&#183;'))
        heat.append('<tr><td class="nm"><a class="st-nat" href="https://perfectnations.com/funders/#%s">%s</a></td>%s</tr>'
                    % (f['slug'], esc(f['name']), ''.join(cells)))

    reg_btns, reg_rows = [], []
    for k, (r, total, lead) in enumerate(M['regions']):
        rt = lead[0][1] if lead else 1
        reg_btns.append('<button type="button" class="st-f" data-r="%s" aria-pressed="%s">%s<em>%s</em></button>'
                        % (r, 'true' if k == 0 else 'false', di.REGIONS[r], '{:,}'.format(total)))
        for j, (fi, c, nn) in enumerate(lead, 1):
            f = FL[fi]
            reg_rows.append(
                '<tr data-r="%s"%s><td class="st-rk">%02d</td><td><a class="st-nat" href="https://perfectnations.com/funders/#%s">%s</a></td>'
                '<td><span class="st-bar"><i style="width:%d%%"></i><b>%s<span class="st-u"> deals</span></b></span></td>'
                '<td class="n"><b>%d</b><span class="st-u"> nations</span></td></tr>'
                % (r, '' if k == 0 else ' hidden', j, f['slug'], esc(f['name']), max(3, round(100 * c / rt)), '{:,}'.format(c), nn))

    NL = M['nations']
    ntop = NL[0][3]
    nrows = []
    for i, (s, nm, url, nd, nf, ns) in enumerate(NL, 1):
        nrows.append('<tr><td class="st-rk">%02d</td><td><a class="st-nat" href="%s">%s</a></td>'
                     '<td><span class="st-bar"><i style="width:%d%%"></i><b>%s<span class="st-u"> deals</span></b></span></td>'
                     '<td class="n"><b>%d</b><span class="st-u"> funders</span></td><td>%s</td>'
                     '<td><a class="st-go" href="%s">Open &#8594;</a></td></tr>'
                     % (i, esc(url), esc(nm), max(3, round(100 * nd / ntop)), '{:,}'.format(nd), nf, dots(set(ns)), esc(url)))

    dtype = Counter({k: int(v) for k, v in M['types'].items()})
    tmax = max(dtype.values())
    typecards = ''.join('<div class="lt-type"><b>%s</b><span>%s</span><em>%s</em><i style="width:%d%%"></i></div>'
                        % ('{:,}'.format(dtype[c]), esc(cats.get(c, c.title())), esc(next((b['sub'] for b in ca['record']['by'] if b['cat'] == c), '')),
                           max(4, round(100 * dtype[c] / tmax)))
                        for c in sorted(dtype, key=lambda c: -dtype[c]))

    kpis = ''.join([
        '<div class="st-kpi"><b>%s</b><span>deals in the Perfect Nations deal database</span></div>' % '{:,}'.format(M['total']),
        '<div class="st-kpi"><b>%d</b><span>nations with deals on record</span></div>' % len(NL),
        '<div class="st-kpi"><b>%d</b><span>funders active in two nations or more</span></div>' % len(FL),
        '<div class="st-kpi"><b>%s</b><span>deals that serve a BASE standard directly</span></div>' % '{:,}'.format(M['direct']),
    ])
    tabs = ''.join('<a class="st-tab" href="#%s">%s<em>%s</em></a>' % (a, t, n) for a, t, n in [
        ('lt-funders', 'Funders', len(FL)), ('lt-standards', 'By standard', 8), ('lt-regions', 'By region', len(M['regions'])),
        ('lt-nations', 'Nations', len(NL)), ('lt-types', 'Types', len(dtype))])
    icon_league = SVG % '<path d="M15 9h18v9a9 9 0 0 1-18 0V9Z"/><path d="M15 12H9v3a6 6 0 0 0 6 6M33 12h6v3a6 6 0 0 1-6 6"/><path d="M24 27v7M17 40h14M20 34h8"/>'
    icon_fund = SVG % '<path d="M8 19 24 9l16 10"/><path d="M11 19v16M19 19v16M29 19v16M37 19v16"/><path d="M8 39h32"/>'

    import live_deals
    snap_js = live_deals.live_js(M['total'])
    league_js = (LEAGUE_JS.replace('/*pn:regions*/null', json.dumps(di.REGIONS))
                 .replace('/*pn:cats*/null', json.dumps({c: cats[c] for c in cat_order}))
                 .replace('/*pn:asof*/null', json.dumps((sl or {}).get('asof', ''))))
    with open(os.path.join(ROOT, 'src', 'league.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common)
    page = fill(page, {'__ROOTID__': 'pn-league', '__VERSION__': VERSION, '__DATE__': asof_iso, '__ASOF__': asof},
                {'nav': nav('league-tables'), 'icon': icon_league, 'kpis': kpis, 'tabs': tabs, 'types': ''.join(type_btns),
                 'funders': ''.join(frows), 'heathead': heathead, 'heat': ''.join(heat), 'regions': ''.join(reg_btns),
                 'regionrows': ''.join(reg_rows), 'nations': ''.join(nrows), 'typecards': typecards,
                 'live': '<script><!--%s//--></script>\n<script><!--%s//--></script>' % (snap_js, league_js)}, 'pn-league')
    with open(os.path.join(ROOT, 'pages', 'league-tables.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/league-tables.html v%s: %s deals, %d funders, %d nations, %d characters (%s)'
          % (VERSION, '{:,}'.format(M['total']), len(FL), len(NL), len(page), 'snapshot' if sl else 'registers'))

    # ---- Funder Profiles ----
    # The numbers of each profile are the deal database's; the funders beside it and its latest deals, each with its
    # source, are those of the capital instruments registers (public on each blueprint). Every deal is in the app.
    R = defaultdict(lambda: {'deals': [], 'co': Counter()})
    for i, x in enumerate(deals):
        for g in x['funders']:
            R[g]['deals'].append(i)
            for h in x['funders']:
                if h != g:
                    R[g]['co'][h] += 1
    nat_reg = {x['nation']: (x['name_of_nation'], x['url_of_nation']) for x in deals}
    for r in NL:
        nat_reg.setdefault(r[0], (r[1], r[2]))
    used_d, used_n = [], []
    di_idx, ni_idx = {}, {}

    def nidx(s):
        if s not in ni_idx:
            ni_idx[s] = len(used_n)
            used_n.append([s, nat_reg[s][0], nat_reg[s][1]])
        return ni_idx[s]

    def didx(i):
        if i not in di_idx:
            x = deals[i]
            nm = x['deal'] if len(x['deal']) <= 90 else x['deal'][:87].rsplit(' ', 1)[0] + '...'
            di_idx[i] = len(used_d)
            used_d.append([when(x['date']), nidx(x['nation']), nm, x['amount'], x['status'], '' if TS.blocked(x['url']) else x['url'], 1 if x['money'] else 0])
        return di_idx[i]

    pidx = {g: k for k, g in enumerate(names)}
    profiles = []
    for f in FL:
        g = f['name']
        last = sorted(R[g]['deals'], key=lambda i: (deals[i]['date'], deals[i]['name_of_nation']), reverse=True)[:6]
        profiles.append({
            's': f['slug'], 'n': g, 't': cats.get(f['type'], f['type'].title()), 'r': rank[g], 'd': f['d'],
            'k': f['k'], 'g': f['g'], 'l': when(f['l']), 'std': f['std'],
            'top': [[nidx(s), c] for s, c in f['top'] if s in nat_reg],
            'co': [[pidx[h], c] for h, c in R[g]['co'].most_common() if h in pidx][:8], 'last': [didx(i) for i in last],
            'tk': f['type'],
        })
    db = {'std': STD + [di.ENABLERS], 'n': used_n, 'd': used_d, 'p': profiles, 'asof': (sl or {}).get('asof', ''),
          'app': site_data.APP, 'cats': {c: cats[c] for c in cat_order}}
    data = json.dumps(db, ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')

    cards = []
    for f in FL:
        cards.append('<a class="fn-card" href="#%s" data-t="%s" data-s="%s"><b>%s</b><span><em>%s</em> deals &#183; %d nations &#183; %s</span></a>'
                     % (f['slug'], esc(f['type']), esc(f['name'].lower()), esc(f['name']), '{:,}'.format(f['d']), f['k'],
                        esc(cats.get(f['type'], f['type'].title()))))
    fkpis = ''.join([
        '<div class="st-kpi"><b>%d</b><span>funders profiled, each active in two nations or more</span></div>' % len(FL),
        '<div class="st-kpi"><b>%s</b><span>deals in the Perfect Nations deal database</span></div>' % '{:,}'.format(M['total']),
        '<div class="st-kpi"><b>%d</b><span>nations reached</span></div>' % len({s for f in FL for s, c in f['top']} | {r[0] for r in NL if r[4]}),
        '<div class="st-kpi"><b>7</b><span>standards of living, each counted</span></div>',
    ])
    with open(os.path.join(ROOT, 'src', 'funders.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('/*pn:base*/', css).replace('/*pn:common*/', common).replace('/*pn:data*/null', data)
    page = fill(page, {'__ROOTID__': 'pn-funders', '__VERSION__': VERSION, '__DATE__': asof_iso, '__ASOF__': asof},
                {'nav': nav('funders'), 'icon': icon_fund, 'kpis': fkpis, 'n-funders': str(len(FL)),
                 'types': ''.join(type_btns), 'cards': ''.join(cards), 'live': '<script><!--%s//--></script>' % snap_js}, 'pn-funders')
    with open(os.path.join(ROOT, 'pages', 'funders.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('pages/funders.html v%s: %d profiles, %d deals embedded, %d characters' % (VERSION, len(profiles), len(used_d), len(page)))


if __name__ == '__main__':
    main()
