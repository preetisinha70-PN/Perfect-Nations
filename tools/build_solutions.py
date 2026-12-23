#!/usr/bin/env python3
"""Build the Solutions page (pages/solutions.html, root pn-solutions): the way out, standard by standard.

Solutions (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "should we build a page called solutions where we
propose solutions to achieving the basic standards of living for all, including with finance, AI, and technology and
innovators?" and "Yes build solutions page"). The front door to every way out Perfect Nations shows, by the BASE
standards: for each standard, the nations where it is furthest from reach (each blueprint), the hotspots it fails
(data/hotspots.json), the instrument that closes it with the deal that proves it (the playbook), what super
intelligence (SI) makes possible (the playbook's "si" line; the Founder, 11 Dec 2026: "Use SI everywhere instead of
AI"), the Solutions Perfect Nations designed for it (State of Nations), and the finance solutions and innovations
already at work (each BASE standard page). Every figure comes from those files with its source; counts only.

    python3 tools/build_solutions.py          # writes pages/solutions.html
"""
import html
import json
import math
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build_standards  # noqa: E402  (label_of: the label a visitor reads for one item of a standard)

VERSION = '1.2'
OUT = os.path.join(ROOT, 'pages', 'solutions.html')
STANDARDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
SON = 'https://perfectnations.com/state-of-nations/'
CONTACT = 'contact@perfectnations.com'
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
          'November', 'December']


def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)


def esc(s):
    s = html.escape(str(s if s is not None else ''), quote=True).replace('&#x27;', '&#8217;')
    return ''.join(c if ord(c) < 128 else '&#%d;' % ord(c) for c in s)


def contact(about, standard=None):
    """The Contact page, opened on its topic (v1.1: never an email address)."""
    q = {'about': about}
    if standard:
        q['standard'] = standard.lower()
    return esc('https://perfectnations.com/contact/?' + urllib.parse.urlencode(q, quote_via=urllib.parse.quote))


def wheel(groups, hot):
    """The BASE wheel: one dot per nation blueprint, in the sector of the standard furthest from its reach."""
    W, cx, cy = 460, 230, 230
    r0, gap, dot = 58, 11.2, 3.7
    span = 2 * math.pi / 7
    use = span - math.radians(7)
    out = ['<svg class="so-wheel" viewBox="0 0 %d %d" role="group" aria-label="The BASE wheel: every nation blueprint, under '
           'the standard furthest from its reach">' % (W, W)]
    out.append('<defs><radialGradient id="so-core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#1A6670"/>'
               '<stop offset="1" stop-color="#0B3D45" stop-opacity="0"/></radialGradient>'
               '<filter id="so-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.4" result="b"/>'
               '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>')
    out.append('<circle cx="%d" cy="%d" r="210" fill="url(#so-core)"/>' % (cx, cy))
    k = 0
    for i, s in enumerate(STANDARDS):
        a0 = -math.pi / 2 + i * span + (span - use) / 2
        names = groups.get(s, [])
        dots, row, placed = [], 0, 0
        while placed < len(names):
            r = r0 + row * gap
            cap = max(1, int(r * use / gap))
            n = min(cap, len(names) - placed)
            for j in range(n):
                t = a0 + use * (j + 0.5) / cap + (use * (cap - n) / cap / 2 if n < cap else 0)
                dots.append((cx + r * math.cos(t), cy + r * math.sin(t), names[placed + j]))
            placed += n
            row += 1
        lab_r = max(r0 + row * gap + 16, 150)
        tm = a0 + use / 2
        lx, ly = cx + lab_r * math.cos(tm), cy + lab_r * math.sin(tm)
        anchor = 'middle' if abs(math.cos(tm)) < 0.35 else ('start' if math.cos(tm) > 0 else 'end')
        # the sector's hit area: a wedge out to the label
        x1, y1 = cx + 46 * math.cos(a0), cy + 46 * math.sin(a0)
        x2, y2 = cx + (lab_r + 8) * math.cos(a0), cy + (lab_r + 8) * math.sin(a0)
        x3, y3 = cx + (lab_r + 8) * math.cos(a0 + use), cy + (lab_r + 8) * math.sin(a0 + use)
        x4, y4 = cx + 46 * math.cos(a0 + use), cy + 46 * math.sin(a0 + use)
        wedge = 'M%.1f %.1fL%.1f %.1fA%.1f %.1f 0 0 1 %.1f %.1fL%.1f %.1fA46 46 0 0 0 %.1f %.1fZ' % (
            x1, y1, x2, y2, lab_r + 8, lab_r + 8, x3, y3, x4, y4, x1, y1)
        out.append('<g class="so-sec" data-s="%s" tabindex="0" role="button" aria-label="%s: furthest from reach in %d nations">'
                   '<path class="so-hit" d="%s"/>' % (s, s, len(names), wedge))
        for x, y, (nm, slug) in dots:
            h = slug in hot
            out.append('<circle class="so-d%s" cx="%.1f" cy="%.1f" r="%.1f" style="--k:%d"%s><title>%s</title></circle>'
                       % (' so-hot' if h else '', x, y, dot + (0.6 if h else 0), k, ' filter="url(#so-glow)"' if h else '', esc(nm)))
            k += 1
        out.append('<text class="so-lab" x="%.1f" y="%.1f" text-anchor="%s">%s</text>'
                   '<text class="so-num" x="%.1f" y="%.1f" text-anchor="%s">%d</text></g>'
                   % (lx, ly - 2, anchor, s.upper(), lx, ly + 15, anchor, len(names)))
    out.append('<text class="so-c1" x="%d" y="%d" text-anchor="middle">%d</text>'
               '<text class="so-c2" x="%d" y="%d" text-anchor="middle">NATIONS</text></svg>'
               % (cx, cy + 8, sum(len(v) for v in groups.values()), cx, cy + 26))
    return ''.join(out)


def lab(x):
    """The label of one item of a BASE standard page, in Perfect Nations' voice (SI since 11 Dec 2026)."""
    return build_standards.label_of(x).replace('AI innovation', 'SI innovation')


def panel(i, s, play, nations_n, hot_here, designs, std, std_url):
    sl = s.lower()
    fin = [x for x in std.get('solutions', []) if build_standards.label_of(x) == 'Finance solution']
    inn = [x for x in std.get('solutions', []) if build_standards.label_of(x) != 'Finance solution']
    pr = play['proof']
    proof = ('<p class="so-proof"><b>%s</b> %s <span>%s, %s</span> <a href="%s" target="_blank" rel="noopener">%s</a></p>'
             % (esc(pr['figure']), esc(pr['label']), esc(pr['where']), esc(pr['year']), esc(pr['url']), esc(pr['source'])))
    des = ''.join('<li><a href="%s"><span>No. %02d</span>%s</a><em>%s</em></li>'
                  % (esc(d['url']), d['no'], esc(d['title']), esc(d['nation'])) for d in designs[:5])
    more = ('<a class="so-more" href="%s">All %d on State of Nations</a>' % (SON, len(designs))) if len(designs) > 5 else ''
    if not designs:
        des_block = '<p class="so-empty">The first Solution for %s is open to design.</p>' % esc(sl)
    else:
        des_block = '<ol class="so-des">%s</ol>%s' % (des, more)
    tags = ''.join('<li><i>%s</i>%s</li>' % (esc(lab(x)), esc(x.get('name')))
                   for x in (fin + inn)[:7])
    hot = ''
    if hot_here:
        hot = ('<p class="so-hotl"><span>Hotspots where %s is furthest from reach</span>%s</p>'
               % (esc(sl), ''.join('<a href="https://perfectnations.com/hotspots/#hs-%s">%s</a>' % (esc(sg), esc(nm))
                                   for nm, sg in hot_here)))
    prop = contact('propose', s)
    return (
        '<article class="so-panel" id="so-%s" data-s="%s" aria-labelledby="so-%s-h">'
        '<header class="so-ph"><span class="so-no">%02d</span><div><h3 id="so-%s-h">%s</h3><p class="so-line">%s</p></div>'
        '<p class="so-stats"><span><b>%d</b> nations where it is furthest from reach</span><span><b>%d</b> hotspots</span>'
        '<span><b>%d</b> Solutions designed</span></p></header>'
        '<div class="so-grid">'
        '<section class="so-fin"><p class="so-k">01 &#183; The finance</p><h4>%s</h4><p class="so-head">%s</p><p>%s</p>%s'
        '<p class="so-k so-k2">02 &#183; With super intelligence (SI)</p><p class="so-si">%s</p></section>'
        '<section class="so-side"><p class="so-k">03 &#183; Designed by Perfect Nations</p>%s'
        '<p class="so-k so-k2">04 &#183; At work today</p><p class="so-at">%d finance solutions and %d innovations, each with its source.</p>'
        '<ul class="so-tags">%s</ul></section>'
        '</div>%s'
        '<p class="so-act"><a class="so-btn" href="%s">Open the %s standard</a><a class="so-btn ghost" href="%s">Propose a solution</a></p>'
        '</article>'
        % (sl, s, sl, i + 1, sl, esc(s), esc(std.get('line')), nations_n, len(hot_here), len(designs),
           esc(play['name']), esc(play['head']), esc(play['ffd']), proof, esc(play['si']),
           des_block, len(fin), len(inn), tags, hot, esc(std_url), esc(s), prop))


def main():
    son = load('data/solutions-by-nation.json')
    sn = load('data/state-of-nations.json')
    cap = load('data/capital-architecture.json')
    man = load('pages/manifest.json')['pages']
    hs = load('data/hotspots.json') if os.path.exists(os.path.join(ROOT, 'data', 'hotspots.json')) else {'crises': []}
    play = {p['standard']: p for p in son['standards']}
    groups = {s: [] for s in STANDARDS}
    by_slug = {}
    for n in sorted(son['nations'], key=lambda x: x['name']):
        if n.get('standard') in groups:
            groups[n['standard']].append((n['name'], n['slug']))
            by_slug[n['slug']] = n
    hot = {c['solutions_slug']: c['slug'] for c in hs['crises']}
    url_of = {n['name']: (n.get('design') or {}).get('url') for n in son['nations']}
    designs = {s: [] for s in STANDARDS}
    for d in sorted([x for x in sn['dispatches'] if x.get('kind') == 'design' and x.get('standards')],
                    key=lambda x: -x['no']):
        designs[d['standards'][0]].append({'no': d['no'], 'title': d['title'], 'nation': d['nation'],
                                           'url': url_of.get(d['nation']) or '%s#solution-%02d' % (SON, d['no'])})
    n_inst = sum(len(f['items']) for f in cap['index']['families'])
    n_des = sum(len(v) for v in designs.values())
    n_nat = sum(len(v) for v in groups.values())
    panels, tabs = [], []
    for i, s in enumerate(STANDARDS):
        std = load('data/standards/%s.json' % s.lower())
        url = man['pn-std-%s' % s.lower()]['url']
        hot_here = [(by_slug[k]['name'], hot[k]) for k in sorted(hot, key=lambda k: by_slug.get(k, {}).get('name', ''))
                    if k in by_slug and by_slug[k].get('standard') == s]
        panels.append(panel(i, s, play[s], len(groups[s]), hot_here, designs[s], std, url))
        tabs.append('<button type="button" role="tab" data-s="%s" aria-controls="so-%s" aria-selected="%s">%s<em>%d</em></button>'
                    % (s, s.lower(), 'true' if i == 0 else 'false', esc(s), len(groups[s])))
    gen_prop = contact('propose')
    subs = {'VERSION': VERSION, 'UPDATED': '11 December 2026', 'WHEEL': wheel(groups, set(hot)), 'TABS': ''.join(tabs),
            'PANELS': ''.join(panels), 'NNAT': str(n_nat), 'NDES': str(n_des), 'NINST': str(n_inst),
            'NHOT': str(len(hot)), 'PROP': gen_prop,
            'TOPSTD': max(STANDARDS, key=lambda x: len(groups[x])), 'TOPN': str(max(len(v) for v in groups.values()))}
    page = TEMPLATE
    for k, v in subs.items():
        page = page.replace('{{%s}}' % k, v)
    assert '{{' not in page, re.findall(r'\{\{\w+\}\}', page)
    bad = [c for c in page if ord(c) > 126]
    assert not bad, 'non-ASCII: %r' % bad[:5]
    assert page.index('id="pn-') == page.index('id="pn-solutions"'), 'the first pn- id must be pn-solutions'
    with open(OUT, 'w', encoding='ascii', newline='\n') as f:
        f.write(page)
    print('pages/solutions.html v%s: %d nations on the wheel, %d Solutions designed, %d instruments, %d hotspots, %d bytes'
          % (VERSION, n_nat, n_des, n_inst, len(hot), len(page)))


TEMPLATE = r'''<!-- ===========================================================================
PERFECT NATIONS - SOLUTIONS - v{{VERSION}} - {{UPDATED}}
Built by tools/build_solutions.py (do not edit this file by hand). Root pn-solutions.
The way out, standard by standard: the BASE wheel (every nation blueprint under the standard furthest from its
reach, hotspots in ember), then for each BASE standard the finance with the deal that proves it, what super
intelligence (SI) makes possible, the Solutions Perfect Nations designed and what is already at work.
v1.0 (11 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Yes build solutions page").
v1.1 (11 Dec 2026, the Founder: "the buttons seem to go to a webmail. These should all connect to the contact page"):
Propose a solution opens the Contact page with the standard named (?about=propose&standard=food), never an email; every
heading carries its own colour, so the theme can never write white on ivory. Under the wheel, How to read the wheel says
what the dots mean (the Founder: "add a line under the diagram as to what the dots represent").
=========================================================================== -->
<div id="pn-solutions">
<style>
#pn-solutions{
  --e0:#0B3D45; --e1:#093239; --ed:#082A30; --iv:#F6F0E2; --iv2:#EFE6D0; --ink:#1B2A2C; --ink2:#43524F; --ink3:#6B7774;
  --g:#E3C258; --g2:#FBE7A6; --dg:#7E5A0C; --tc:#8A3A22; --em:#F0874F; --tl:#8FD3C8;
  --hd:var(--pn-font-heading,"Barlow Condensed","Arial Narrow",Arial,sans-serif);
  --bd:var(--pn-font-body,"Barlow Semi Condensed",Arial,sans-serif);
  --sf:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Noto Serif","Times New Roman",serif;
  --px:clamp(16px,4vw,48px);
  position:relative; width:100vw; margin-left:calc(50% - 50vw); overflow-x:clip; box-sizing:border-box;
  color:var(--ink); font-family:var(--bd); font-size:16px; line-height:1.45; background:var(--iv);
}
#pn-solutions *, #pn-solutions *::before, #pn-solutions *::after{ box-sizing:border-box; }
#pn-solutions h1, #pn-solutions h2, #pn-solutions h3, #pn-solutions h4{ text-shadow:none !important; margin:0; font-family:var(--hd); }
/* v1.1: every heading carries its own colour, so the theme can never write white on ivory */
#pn-solutions .so-list h2, #pn-solutions .so-ph h3, #pn-solutions .so-fin h4, #pn-solutions .so-method h3{ color:var(--ink) !important; }
#pn-solutions .so-hero h1, #pn-solutions .so-join h2{ color:#fff !important; }
#pn-solutions p{ margin:0; }
#pn-solutions a{ color:inherit; }
#pn-solutions .so-in{ max-width:1240px; margin:0 auto; padding:0 var(--px); }
#pn-solutions .so-eye{ font-family:var(--hd); font-size:.8rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; }
#pn-solutions .so-rule{ display:block; width:100%; height:1px; position:relative; z-index:3;
  background:linear-gradient(90deg,rgba(227,194,88,0) 0%,rgba(227,194,88,.45) 16%,#E3C258 40%,#FBE7A6 50%,#E3C258 60%,rgba(227,194,88,.45) 84%,rgba(227,194,88,0) 100%); }
#pn-solutions .so-btn{ display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:10px 20px; border-radius:999px; background:var(--g); color:#1E1A0C; border:1px solid var(--g);
  font-family:var(--hd); font-size:.9rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; text-decoration:none; cursor:pointer; transition:transform .2s ease, box-shadow .2s ease; }
#pn-solutions .so-btn:hover{ transform:translateY(-1px); box-shadow:0 6px 22px rgba(227,194,88,.35); }
#pn-solutions .so-btn.ghost{ background:transparent; color:var(--g); }
#pn-solutions a:focus-visible, #pn-solutions button:focus-visible, #pn-solutions .so-sec:focus-visible{ outline:2px solid var(--g); outline-offset:2px; }

/* hero */
#pn-solutions .so-hero{ position:relative; overflow:hidden; color:#EAF3F1; padding:32px 0 26px;
  background:radial-gradient(70% 90% at 78% 40%, rgba(227,194,88,.12) 0%, rgba(227,194,88,0) 60%), radial-gradient(120% 90% at 50% 0%, #0F4A53 0%, var(--e0) 46%, var(--e1) 100%); }
#pn-solutions .so-hgrid{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px 40px; align-items:center; }
#pn-solutions .so-hero .so-eye{ color:var(--g2); }
#pn-solutions .so-hero h1{ margin-top:8px; font-size:clamp(2.3rem,5.2vw,4.3rem); line-height:.95; font-weight:700; color:#fff; }
#pn-solutions .so-hero h1 span{ background:linear-gradient(90deg,#FFFFFF,#D6F1EC 45%,var(--tl)); -webkit-background-clip:text; background-clip:text; color:transparent; }
#pn-solutions .so-lead{ margin-top:14px; font-family:var(--sf); font-size:clamp(1rem,1.5vw,1.15rem); line-height:1.5; color:#CFE1DD; max-width:560px; }
#pn-solutions .so-cta{ display:flex; flex-wrap:wrap; gap:10px; margin-top:16px; }
#pn-solutions .so-facts{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin-top:20px; max-width:600px; }
#pn-solutions .so-facts div{ padding:10px 12px; border-radius:12px; border:1px solid rgba(143,211,200,.22); background:rgba(4,28,32,.35); }
#pn-solutions .so-facts b{ display:block; font-family:var(--hd); font-size:1.9rem; line-height:1; color:#fff; }
#pn-solutions .so-facts span{ display:block; margin-top:4px; font-size:.82rem; line-height:1.25; color:#BFD6D1; }
#pn-solutions .so-wbox{ position:relative; }
#pn-solutions svg.so-wheel{ display:block; width:100%; max-width:520px; height:auto; margin:0 auto; overflow:visible; }
#pn-solutions .so-hit{ fill:transparent; }
#pn-solutions .so-sec{ cursor:pointer; outline:none; }
#pn-solutions .so-d{ fill:rgba(234,243,241,.62); opacity:0; animation:so-in .6s ease forwards; animation-delay:calc(var(--k) * 6ms); transition:fill .3s ease; }
#pn-solutions .so-d.so-hot{ fill:#FF9B62; animation:so-in .6s ease forwards, so-pulse 2.6s ease-in-out infinite; animation-delay:calc(var(--k) * 6ms), calc(var(--k) * 6ms + .6s); }
#pn-solutions .so-sec:hover .so-d:not(.so-hot), #pn-solutions .so-sec.on .so-d:not(.so-hot){ fill:var(--g); }
#pn-solutions .so-lab{ font-family:var(--hd); font-size:13px; font-weight:700; letter-spacing:.14em; fill:#BFD6D1; }
#pn-solutions .so-num{ font-family:var(--hd); font-size:15px; font-weight:700; fill:#fff; }
#pn-solutions .so-sec.on .so-lab, #pn-solutions .so-sec:hover .so-lab{ fill:var(--g2); }
#pn-solutions .so-c1{ font-family:var(--hd); font-size:44px; font-weight:700; fill:#fff; }
#pn-solutions .so-c2{ font-family:var(--hd); font-size:11px; font-weight:700; letter-spacing:.24em; fill:var(--tl); }
#pn-solutions .so-read{ max-width:470px; margin:6px auto 0; text-align:center; font-family:var(--sf); font-size:.95rem; line-height:1.5; color:#D6E7E3; }
#pn-solutions .so-read strong{ font-family:var(--hd); font-size:.8rem; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:var(--g2); margin-right:4px; }
#pn-solutions .so-cap{ margin-top:8px; text-align:center; font-size:.82rem; color:#9FC2BC; }
#pn-solutions .so-cap i{ display:inline-block; width:9px; height:9px; border-radius:50%; background:#FF9B62; box-shadow:0 0 8px #FF9B62; margin:0 4px 0 8px; vertical-align:0; }
#pn-solutions .so-cap b{ display:inline-block; width:9px; height:9px; border-radius:50%; background:rgba(234,243,241,.62); margin-right:4px; }
@keyframes so-in{ from{ opacity:0; transform:scale(.4); } to{ opacity:1; transform:none; } }
@keyframes so-pulse{ 0%,100%{ opacity:1; } 50%{ opacity:.55; } }
#pn-solutions .so-d{ transform-box:fill-box; transform-origin:center; }

/* the standards */
#pn-solutions .so-list{ padding:30px 0 34px; }
#pn-solutions .so-list .so-eye{ color:var(--tc); }
#pn-solutions .so-list h2, #pn-solutions .so-join h2{ margin-top:6px; font-size:clamp(1.9rem,3.6vw,2.8rem); line-height:1; font-weight:700; }
#pn-solutions .so-sub{ margin-top:8px; max-width:800px; font-family:var(--sf); font-size:1.02rem; color:var(--ink2); }
#pn-solutions .so-tabs{ display:flex; gap:6px; margin:18px 0 14px; overflow-x:auto; scrollbar-width:none; }
#pn-solutions .so-tabs::-webkit-scrollbar{ display:none; }
#pn-solutions .so-tabs button{ flex:0 0 auto; min-height:42px; padding:6px 14px; border-radius:999px; border:1px solid rgba(27,42,44,.22); background:#fff; color:var(--ink);
  font-family:var(--hd); font-size:.9rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; cursor:pointer; }
#pn-solutions .so-tabs button em{ font-style:normal; margin-left:6px; color:var(--ink3); }
#pn-solutions .so-tabs button[aria-selected="true"]{ background:var(--e0); border-color:var(--e0); color:#fff; }
#pn-solutions .so-tabs button[aria-selected="true"] em{ color:var(--g2); }
#pn-solutions .so-panel{ background:#fff; border:1px solid rgba(27,42,44,.12); border-radius:18px; padding:20px 22px 18px; box-shadow:0 10px 30px rgba(11,61,69,.06); }
#pn-solutions .so-panel + .so-panel{ margin-top:14px; }
#pn-solutions.so-js .so-panel{ display:none; }
#pn-solutions.so-js .so-panel.on{ display:block; animation:so-rise .35s ease; }
@keyframes so-rise{ from{ opacity:0; transform:translateY(8px); } to{ opacity:1; transform:none; } }
#pn-solutions .so-ph{ display:grid; grid-template-columns:auto minmax(0,1fr); gap:6px 14px; align-items:center; padding-bottom:12px; border-bottom:1px solid rgba(27,42,44,.1); }
#pn-solutions .so-no{ display:inline-flex; align-items:center; justify-content:center; width:52px; height:52px; border-radius:14px; background:var(--e0); color:var(--g2); font-family:var(--hd); font-size:1.5rem; font-weight:700; }
#pn-solutions .so-ph h3{ font-size:clamp(1.8rem,3vw,2.3rem); line-height:1; font-weight:700; }
#pn-solutions .so-line{ margin-top:2px; font-family:var(--sf); font-style:italic; color:var(--ink2); }
#pn-solutions .so-stats{ grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:6px 16px; font-size:.9rem; color:var(--ink3); }
#pn-solutions .so-stats b{ font-family:var(--hd); font-size:1.2rem; color:var(--tc); margin-right:3px; }
#pn-solutions .so-grid{ display:grid; grid-template-columns:minmax(0,1.1fr) minmax(0,1fr); gap:18px 30px; margin-top:14px; }
#pn-solutions .so-k{ font-family:var(--hd); font-size:.74rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--tc); }
#pn-solutions .so-k2{ margin-top:16px; }
#pn-solutions .so-fin h4{ margin-top:4px; font-size:1.5rem; line-height:1.05; font-weight:700; color:var(--ink); }
#pn-solutions .so-head{ margin-top:2px; font-family:var(--hd); font-size:1.05rem; color:var(--e0); letter-spacing:.02em; }
#pn-solutions .so-fin > p:not(.so-k):not(.so-head){ margin-top:6px; color:var(--ink2); font-size:.97rem; }
#pn-solutions .so-proof{ margin-top:10px !important; padding:10px 12px; border-radius:12px; background:#FBF7EC; border:1px solid rgba(126,90,12,.18); font-size:.9rem !important; }
#pn-solutions .so-proof b{ font-family:var(--hd); font-size:1.35rem; color:var(--dg); margin-right:4px; }
#pn-solutions .so-proof span{ color:var(--ink3); }
#pn-solutions .so-proof a, #pn-solutions .so-more{ color:var(--ink3); font-size:.82rem; text-decoration:underline; text-underline-offset:2px; }
#pn-solutions .so-si{ margin-top:6px; padding-left:12px; border-left:3px solid var(--tl); color:var(--ink2); font-size:.97rem; }
#pn-solutions ol.so-des{ list-style:none; margin:8px 0 0; padding:0; }
#pn-solutions ol.so-des li{ display:flex; justify-content:space-between; gap:10px; padding:7px 0; border-bottom:1px solid rgba(27,42,44,.08); }
#pn-solutions ol.so-des a{ text-decoration:none; font-family:var(--hd); font-size:1.08rem; font-weight:700; color:var(--ink); }
#pn-solutions ol.so-des a:hover{ color:var(--e0); text-decoration:underline; }
#pn-solutions ol.so-des a span{ display:inline-block; min-width:56px; color:var(--tc); font-size:.8rem; letter-spacing:.1em; }
#pn-solutions ol.so-des em{ flex:0 0 auto; font-style:normal; font-size:.85rem; color:var(--ink3); }
#pn-solutions .so-more{ display:inline-block; margin-top:6px; }
#pn-solutions .so-empty{ margin-top:8px; color:var(--ink3); font-style:italic; }
#pn-solutions .so-at{ margin-top:6px; color:var(--ink2); font-size:.95rem; }
#pn-solutions ul.so-tags{ list-style:none; margin:8px 0 0; padding:0; display:flex; flex-wrap:wrap; gap:6px; }
#pn-solutions ul.so-tags li{ padding:4px 10px; border-radius:10px; background:#F3EEE2; font-size:.85rem; color:var(--ink); }
#pn-solutions ul.so-tags i{ display:block; font-style:normal; font-family:var(--hd); font-size:.64rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--ink3); }
#pn-solutions .so-hotl{ display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-top:14px; padding-top:12px; border-top:1px dashed rgba(27,42,44,.16); }
#pn-solutions .so-hotl span{ font-family:var(--hd); font-size:.74rem; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:#8E1F2B; margin-right:4px; }
#pn-solutions .so-hotl a{ padding:3px 10px; border-radius:999px; background:rgba(110,23,34,.08); border:1px solid rgba(110,23,34,.3); color:#6E1722; font-size:.85rem; text-decoration:none; }
#pn-solutions .so-act{ display:flex; flex-wrap:wrap; gap:8px; margin-top:16px; }
#pn-solutions .so-act .so-btn.ghost{ color:var(--dg); border-color:var(--dg); }

/* join */
#pn-solutions .so-join{ background:radial-gradient(90% 120% at 85% 0%, rgba(227,194,88,.12) 0%, rgba(227,194,88,0) 55%), var(--ed); color:#E6F0EE; padding:36px 0 38px; }
#pn-solutions .so-join .so-eye{ color:var(--g2); }
#pn-solutions .so-join h2{ color:#fff; }
#pn-solutions .so-join .so-sub{ color:#C3D7D3; }
#pn-solutions .so-rules{ display:flex; flex-wrap:wrap; gap:8px; margin:16px 0 0; padding:0; list-style:none; }
#pn-solutions .so-rules li{ padding:6px 12px; border-radius:999px; border:1px solid rgba(251,231,166,.35); color:#F3E6BF; font-family:var(--hd); font-size:.8rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; }
#pn-solutions .so-join .so-cta{ margin-top:20px; }
#pn-solutions .so-method{ background:var(--iv2); padding:20px 0 24px; font-size:.9rem; color:var(--ink2); }
#pn-solutions .so-method h3{ font-size:1.1rem; color:var(--ink); }
#pn-solutions .so-method p{ margin-top:6px; max-width:980px; }
#pn-solutions .so-method a{ color:var(--e0); }

@media (max-width:900px){
  #pn-solutions .so-hgrid{ grid-template-columns:1fr; }
  #pn-solutions svg.so-wheel{ max-width:380px; }
  #pn-solutions .so-grid{ grid-template-columns:1fr; }
}
@media (max-width:600px){
  #pn-solutions .so-facts b{ font-size:1.5rem; }
  #pn-solutions .so-facts span{ font-size:.74rem; }
  #pn-solutions .so-panel{ padding:16px 14px 14px; }
  #pn-solutions .so-no{ width:44px; height:44px; font-size:1.25rem; }
  #pn-solutions ol.so-des li{ flex-direction:column; gap:0; }
}
@media (prefers-reduced-motion:reduce){
  #pn-solutions .so-d, #pn-solutions .so-d.so-hot{ animation:none; opacity:1; }
  #pn-solutions *{ transition:none !important; }
  #pn-solutions.so-js .so-panel.on{ animation:none; }
}
</style>

<section class="so-hero" aria-labelledby="so-title">
  <div class="so-in so-hgrid">
    <div>
      <p class="so-eye">Solutions &#183; {{UPDATED}}</p>
      <h1 id="so-title">The way to the <span>Living Line</span>, standard by standard</h1>
      <p class="so-lead">For each of the BASE standards: the finance that closes the gap, what super intelligence (SI) now makes possible, the Solutions Perfect Nations has designed and what is already at work, each with its source.</p>
      <p class="so-cta"><a class="so-btn" href="#so-standards">Explore the standards</a><a class="so-btn ghost" href="{{PROP}}">Propose a solution</a></p>
      <div class="so-facts">
        <div><b>{{NNAT}}</b><span>nations, each under the standard furthest from its reach</span></div>
        <div><b>{{NDES}}</b><span>Solutions designed by Perfect Nations</span></div>
        <div><b>{{NINST}}</b><span>finance instruments in Capital Architecture</span></div>
      </div>
    </div>
    <div class="so-wbox">
      {{WHEEL}}
      <p class="so-read"><strong>How to read the wheel.</strong> Each dot is one nation, placed under the BASE standard furthest from its reach, as its blueprint shows it. The larger the cluster, the more nations that standard holds back: {{TOPSTD}} holds back the most, {{TOPN}} nations. Ember dots are the hotspots, where life is hardest.</p>
      <p class="so-cap"><b></b>A nation <i></i>A hotspot &#183; Tap a standard to open it</p>
    </div>
  </div>
</section>
<div class="so-rule"></div>

<section class="so-list" id="so-standards" aria-labelledby="so-list-t">
  <div class="so-in">
    <p class="so-eye">The BASE standards</p>
    <h2 id="so-list-t">Every gap, one architecture</h2>
    <p class="so-sub">Finance first, then super intelligence (SI), then the people already doing it. Choose a standard.</p>
    <div class="so-tabs" role="tablist" aria-label="The BASE standards">{{TABS}}</div>
    {{PANELS}}
  </div>
</section>
<div class="so-rule"></div>

<section class="so-join" aria-labelledby="so-join-t">
  <div class="so-in">
    <p class="so-eye">Design with us</p>
    <h2 id="so-join-t">The next Solution may be yours</h2>
    <p class="so-sub">Co-Designers, the members of the Perfect Nations Design Studio, propose the way out for a standard, a nation or one of the {{NHOT}} hotspots. The strongest proposals are published here, beside the standard they close.</p>
    <ul class="so-rules" aria-label="The house rules"><li>Solutions, not blame</li><li>Finance first, then SI</li><li>A primary source for every figure</li><li>Institutions for reference, never as partners</li></ul>
    <p class="so-cta"><a class="so-btn" href="{{PROP}}">Propose a solution</a><a class="so-btn ghost" href="https://perfectnations.com/hotspots/">See the Hotspots</a><a class="so-btn ghost" href="https://app.perfectnations.com/sign-in" target="_blank" rel="noopener">Become a Co-Designer</a></p>
  </div>
</section>

<section class="so-method" aria-labelledby="so-method-t">
  <div class="so-in">
    <h3 id="so-method-t">Where these come from</h3>
    <p>Each nation sits under the BASE standard furthest from its reach, as its blueprint publishes it. The finance for each standard, the deal that proves it and the line on super intelligence (SI) come from the State of Nations playbook; the designed Solutions from <a href="https://perfectnations.com/state-of-nations/">State of Nations</a>; the finance solutions and innovations from each BASE standard page; the instruments from <a href="https://perfectnations.com/capital-architecture/">Capital Architecture</a>; the hotspots from <a href="https://perfectnations.com/hotspots/">Hotspots</a>. Every figure is shown as its source states it.</p>
  </div>
</section>

<script><!--
(function(){
  var root = document.getElementById('pn-solutions');
  if (!root) return;
  root.classList.add('so-js');
  var tabs = [].slice.call(root.querySelectorAll('.so-tabs button'));
  var secs = [].slice.call(root.querySelectorAll('.so-sec'));
  function pick(s, scroll){
    tabs.forEach(function(b){ b.setAttribute('aria-selected', b.getAttribute('data-s') === s ? 'true' : 'false'); });
    secs.forEach(function(g){ g.classList.toggle('on', g.getAttribute('data-s') === s); });
    [].forEach.call(root.querySelectorAll('.so-panel'), function(p){ p.classList.toggle('on', p.getAttribute('data-s') === s); });
    if (scroll){
      var el = document.getElementById('so-standards');
      if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }
  tabs.forEach(function(b){ b.addEventListener('click', function(){ pick(b.getAttribute('data-s'), false); }); });
  secs.forEach(function(g){
    g.addEventListener('click', function(){ pick(g.getAttribute('data-s'), true); });
    g.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); pick(g.getAttribute('data-s'), true); } });
  });
  var h = (location.hash || '').replace('#so-', '');
  var start = tabs.filter(function(b){ return b.getAttribute('data-s').toLowerCase() === h; })[0];
  pick(start ? start.getAttribute('data-s') : tabs[0].getAttribute('data-s'), !!start);
})();
//--></script>
</div>
'''

if __name__ == '__main__':
    main()
