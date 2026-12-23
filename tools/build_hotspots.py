#!/usr/bin/env python3
"""Build the Hotspots page (pages/hotspots.html, root pn-hotspots) from data/hotspots.json.

Hotspots (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "a page called Hotspots where we list and rank all
the extremely disastrous situations for humans across the world ... a hotspots map on a world map ... invite the
co-designers to propose solutions or op-eds"): every crisis scoring 8.0 or more in the latest INFORM Severity Index
release (JRC and ACAPS, 0 to 10), ranked, on a glowing Earthrise map. Each crisis carries, from its nation blueprint
(data/solutions-by-nation.json), the BASE standard furthest from reach with its source, the finance at work and the
Perfect Nations Solution (or the instrument to start with); from FAO and WFP, the hunger outlook; from UN OCHA, the
2027 appeal where published. Every figure as its source states it: nothing estimated, converted or summed.
Equal scores share a rank. Co-Designers are invited to propose a solution or write an op-ed for each hotspot.

    python3 tools/build_hotspots.py          # writes pages/hotspots.html
"""
import html
import json
import os
import re
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION = '1.3'
OUT = os.path.join(ROOT, 'pages', 'hotspots.html')
STANDARDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
          'November', 'December']
CONTACT = 'contact@perfectnations.com'
REGIONS = ['Africa', 'Middle East', 'Asia', 'Americas', 'Europe']
DRIVERS = ['Conflict', 'Displacement', 'Economic crisis', 'Drought', 'Floods', 'Cyclone', 'Earthquake']


def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)


def esc(s):
    """HTML-escape, curl straight apostrophes, and write every non-ASCII character as an entity."""
    s = html.escape(str(s if s is not None else ''), quote=True).replace('&#x27;', '&#8217;')
    return ''.join(c if ord(c) < 128 else '&#%d;' % ord(c) for c in s)


def day(iso):
    y, m, d = iso.split('-')
    return '%d %s %s' % (int(d), MONTHS[int(m) - 1], y)


def fold(t):
    import unicodedata
    t = re.sub(r"['\u2019\"]", '', str(t or '')).lower()
    return ''.join(c for c in unicodedata.normalize('NFD', t) if not unicodedata.combining(c))


def contact(about, country=None):
    """The Contact page, opened on its topic (v1.2: never an email address)."""
    q = {'about': about}
    if country:
        q['country'] = country
    return esc('https://perfectnations.com/contact/?' + urllib.parse.urlencode(q, quote_via=urllib.parse.quote))


def card(c, sol, play):
    slug = c['slug']
    rank = ('=%d' % c['rank']) if c.get('tie') else str(c['rank'])
    trend = {'Increasing': ('up', '&#9650; Rising'), 'Decreasing': ('down', '&#9660; Easing'),
             'Stable': ('flat', '&#9679; Stable')}[c['trend']]
    drv = ''.join('<span>%s</span>' % esc(x) for x in c['drivers'])
    tier = (c.get('hunger') or {}).get('tier')
    famine = {'highest': '<span class="hs-fam">Hunger: highest concern</span>',
              'very high': '<span class="hs-fam hs-fam2">Hunger: very high concern</span>',
              'hotspot': '<span class="hs-fam hs-fam3">Hunger hotspot</span>'}.get(tier, '')
    std = sol.get('standard')
    gap = ('<div class="hs-gap"><p class="hs-k">Furthest from the Living Line: <b>%s</b></p>'
           '<p class="hs-gv"><strong>%s</strong> %s <a href="%s" target="_blank" rel="noopener">%s</a></p></div>'
           % (esc(std), esc(sol.get('gap')), esc(sol.get('gap_text')), esc(sol['source']['url']),
              esc(sol['source']['label']))) if std else ''
    strip = ''.join('<i class="%s">%s</i>' % ('on' if s == std else '', esc(s)) for s in STANDARDS)
    rows = []
    aw = sol.get('at_work') or {}
    if aw.get('name'):
        amt = ('<b class="hs-money">%s</b> ' % esc(aw['amount'])) if aw.get('money') and aw.get('amount') else ''
        link = ('<a href="%s" target="_blank" rel="noopener">%s</a>' % (esc(aw['url']), esc(aw['name']))
                if aw.get('url') else esc(aw['name']))
        st = (' <em>%s</em>' % esc(aw['status'])) if aw.get('status') else ''
        rows.append(('Finance at work', amt + link + st))
    ap = c.get('appeal')
    if ap:
        need = (' &#183; %s people in need' % esc(ap['in_need'])) if ap.get('in_need') else ''
        rows.append(('2027 humanitarian appeal', '<b class="hs-money">%s</b> %s%s &#183; <a href="%s" target="_blank" '
                     'rel="noopener">%s</a>' % (esc(ap['figure']), esc(ap['plan']), need, esc(ap['url']),
                                                esc(ap['source']))))
    hu = c.get('hunger')
    if hu:
        rows.append(('Hunger outlook', '%s <a href="%s" target="_blank" rel="noopener">%s</a>'
                     % (esc(hu['text']), esc(hu['url']), esc(hu['source']))))
    de = sol.get('design') or {}
    if de.get('title'):
        rows.append(('The Perfect Nations Solution', '<a class="hs-sol" href="%s">%s</a> %s'
                     % (esc(de.get('url') or 'https://perfectnations.com/state-of-nations/'), esc(de['title']),
                        esc(de.get('idea')))))
    elif std in STANDARDS:
        p = play[STANDARDS.index(std)]
        rows.append(('Where the design starts', '<b>%s.</b> %s' % (esc(p['name']), esc(p['head']))))
    dl = ''.join('<div class="hs-row"><dt>%s</dt><dd>%s</dd></div>' % (k, v) for k, v in rows)
    prop = contact('propose', c['nation'])
    oped = contact('op-ed', c['nation'])
    q = fold(' '.join([c['nation'], c['crisis'], c['region']] + c['drivers']))
    return (
        '<li class="hs-card" id="hs-%s" data-region="%s" data-drivers="%s" data-hunger="%s" data-q="%s">'
        '<article>'
        '<header class="hs-top"><span class="hs-rank" aria-label="Rank %s">%s</span>'
        '<div class="hs-name"><h3>%s</h3><p>%s</p></div>'
        '<div class="hs-score"><b>%s</b><small>/10</small><span class="hs-tr %s">%s</span></div></header>'
        '<div class="hs-bar" aria-hidden="true"><i style="width:%d%%"></i></div>'
        '<p class="hs-drv">%s%s</p>'
        '%s'
        '<button type="button" class="hs-more" aria-expanded="false" aria-controls="hs-d-%s">The way out'
        '<span aria-hidden="true">+</span></button>'
        '<div class="hs-detail" id="hs-d-%s" hidden>'
        '<p class="hs-k">The BASE standards</p><p class="hs-strip">%s</p>'
        '<dl>%s</dl>'
        '<p class="hs-act"><a class="hs-btn" href="%s">Propose a solution</a>'
        '<a class="hs-btn ghost" href="%s">Write an op-ed</a>'
        '<a class="hs-link" href="%s">Open the %s blueprint</a></p>'
        '</div></article></li>'
        % (slug, esc(c['region']), esc('|'.join(c['drivers'])), '1' if c.get('hunger') else '0', esc(q),
           rank, rank, esc(c['nation']), esc(c['crisis']), '%.1f' % c['score'], trend[0], trend[1],
           round(c['score'] * 10), drv, famine, gap, slug, slug, strip, dl, prop, oped, esc(sol.get('url') or
           'https://perfectnations.com/blueprints/%s/' % slug), esc(c['nation'])))


def main():
    data = load('data/hotspots.json')
    son = load('data/solutions-by-nation.json')
    sols = {n['slug']: n for n in son['nations']}
    play = son['standards']
    pts = load('data/newsletter/nation-points.json')
    dots = load('data/newsletter/world-dots.json')
    crises = [c for c in data['crises'] if c['score'] >= data['threshold']]
    crises.sort(key=lambda c: -c['score'])
    for i, c in enumerate(crises):
        same = [x for x in crises if x['score'] == c['score']]
        c['tie'] = len(same) > 1
        c['rank'] = 1 + sum(1 for x in crises if x['score'] > c['score'])
    alias = {'DR Congo': 'DR Congo', 'Palestine': 'Palestine'}
    mp = []
    for c in crises:
        sol = sols.get(c['solutions_slug'])
        assert sol, 'no blueprint data for ' + c['nation']
        ll = pts.get(alias.get(c['nation'], c['nation']))
        assert ll, 'no map point for ' + c['nation']
        mp.append([c['slug'], c['nation'], ('=%d' % c['rank']) if c['tie'] else str(c['rank']), c['score'],
                   ll[0], ll[1], c['region'], ', '.join(c['drivers']),
                   {'highest': 'Hunger: highest concern', 'very high': 'Hunger: very high concern',
                    'hotspot': 'Hunger hotspot'}.get((c.get('hunger') or {}).get('tier'), '')])
    very = sum(1 for c in crises if c['category'] == 'Very High')
    cards = ''.join(card(c, sols[c['solutions_slug']], play) for c in crises)
    reg = '<button type="button" class="on" data-r="">All <em>%d</em></button>' % len(crises) + ''.join(
        '<button type="button" data-r="%s">%s <em>%d</em></button>' % (esc(r), esc(r), sum(1 for c in crises
                                                                                          if c['region'] == r))
        for r in REGIONS if any(c['region'] == r for c in crises))
    drv = '<option value="">Every cause</option>' + ''.join(
        '<option value="%s">%s (%d)</option>' % (esc(x), esc(x), sum(1 for c in crises if x in c['drivers']))
        for x in DRIVERS if any(x in c['drivers'] for c in crises))
    nh = sum(1 for c in crises if c.get('hunger'))
    facts = ''.join(
        '<a class="hs-fact" href="%s" target="_blank" rel="noopener"><b class="%s">%s</b><span>%s</span>'
        '<small>%s</small></a>' % (esc(f['url']), 'g' if f.get('money') else '', esc(f['figure']), esc(f['label']),
                                   esc(f['source'])) for f in data['facts'])
    rel = data['release']
    general_prop = contact('propose')
    general_oped = contact('op-ed')
    js_data = json.dumps({'p': mp, 'rows': dots['rows'], 'top': dots['top'], 'step': dots['step']},
                         ensure_ascii=True, separators=(',', ':')).replace('</', '<\\/')
    page = TEMPLATE
    subs = {
        'VERSION': VERSION, 'UPDATED': day(data['updated']), 'N': str(len(crises)), 'VERY': str(very),
        'RELEASE': esc(rel['name']), 'RELEASE_LABEL': esc(rel['label']), 'RELEASE_URL': esc(rel['url']),
        'FACTS': facts, 'REGIONS': reg, 'DRIVERS': drv, 'NH': str(nh), 'CARDS': cards, 'DATA': js_data,
        'PROP': general_prop, 'OPED': general_oped, 'THRESHOLD': '%.1f' % data['threshold'],
    }
    for k, v in subs.items():
        page = page.replace('{{%s}}' % k, v)
    assert '{{' not in page, re.findall(r'\{\{\w+\}\}', page)
    bad = [c for c in page if ord(c) > 126]
    assert not bad, 'non-ASCII: %r' % bad[:5]
    assert page.index('id="pn-') == page.index('id="pn-hotspots"'), 'the first pn- id must be pn-hotspots'
    with open(OUT, 'w', encoding='ascii', newline='\n') as f:
        f.write(page)
    print('pages/hotspots.html v%s: %d crises (%d Very High), %d with a hunger outlook, %d bytes'
          % (VERSION, len(crises), very, nh, len(page)))


TEMPLATE = r'''<!-- ===========================================================================
PERFECT NATIONS - HOTSPOTS - v{{VERSION}} - {{UPDATED}}
Built by tools/build_hotspots.py from data/hotspots.json (do not edit this file by hand).
The crises most severe for human beings, ranked by the INFORM Severity Index (JRC and ACAPS), on a glowing
Earthrise map; for each, the BASE standard furthest from reach, the finance at work and the way out, and an
invitation to the Co-Designers to propose a solution or write an op-ed. Root pn-hotspots.
v1.0 (11 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Yes Make it interesting as you can."): first edition.
v1.1 (11 Dec 2026: "Should the Hotspot page be a deep crimson instead of earthrise"): a deep oxblood crimson for the map and the
invitation, warm ivory land dots and amber-white glows; the ranking stays ivory, gold only for actions and sourced money.
v1.2 (11 Dec 2026, the Founder): every heading and the search box carry their own colour, so no white writing falls on
ivory; the hunger outlook shows each tier of the FAO and WFP report (highest concern, very high concern, or one of the
16 hotspots); Propose a solution and Write an op-ed open the Contact page (?about=propose / ?about=op-ed, with the
nation), never an email; and the invitation speaks of the human spirit coming together ("make the tone of this section
more emotional ... the human spirit coming together to solve some of our most difficult development challenges").
=========================================================================== -->
<div id="pn-hotspots">
<style>
#pn-hotspots{
  --e0:#4A0D15; --e1:#2A070C; --ed:#22060A; --iv:#F6F0E2; --iv2:#EFE6D0; --ink:#1B2A2C; --ink2:#43524F; --ink3:#6B7774;
  --g:#E3C258; --g2:#FBE7A6; --dg:#7E5A0C; --tc:#8A3A22; --em:#F0874F; --em2:#FFC48A; --cool:#8FD3C8;
  --hd:var(--pn-font-heading,"Barlow Condensed","Arial Narrow",Arial,sans-serif);
  --bd:var(--pn-font-body,"Barlow Semi Condensed",Arial,sans-serif);
  --sf:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Noto Serif","Times New Roman",serif;
  --px:clamp(16px,4vw,48px);
  position:relative; width:100vw; margin-left:calc(50% - 50vw); overflow-x:clip; box-sizing:border-box;
  color:var(--ink); font-family:var(--bd); font-size:16px; line-height:1.45; background:var(--iv);
}
#pn-hotspots *, #pn-hotspots *::before, #pn-hotspots *::after{ box-sizing:border-box; }
#pn-hotspots h1, #pn-hotspots h2, #pn-hotspots h3{ text-shadow:none !important; margin:0; font-family:var(--hd); letter-spacing:.005em; }
#pn-hotspots p{ margin:0; }
#pn-hotspots a{ color:inherit; }
#pn-hotspots .hs-in{ max-width:1240px; margin:0 auto; padding:0 var(--px); }
#pn-hotspots .hs-eye{ font-family:var(--hd); font-size:.8rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; }
#pn-hotspots .hs-rule{ display:block; width:100%; height:1px; margin:0 0 -1px; position:relative; z-index:3;
  background:linear-gradient(90deg,rgba(227,194,88,0) 0%,rgba(227,194,88,.45) 16%,#E3C258 40%,#FBE7A6 50%,#E3C258 60%,rgba(227,194,88,.45) 84%,rgba(227,194,88,0) 100%); }
#pn-hotspots .hs-btn{ display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:10px 20px; border-radius:999px;
  background:var(--g); color:#1E1A0C; border:1px solid var(--g); font-family:var(--hd); font-size:.92rem; font-weight:700; letter-spacing:.12em;
  text-transform:uppercase; text-decoration:none; cursor:pointer; transition:transform .2s ease, box-shadow .2s ease; }
#pn-hotspots .hs-btn:hover{ transform:translateY(-1px); box-shadow:0 6px 22px rgba(227,194,88,.35); }
#pn-hotspots .hs-btn.ghost{ background:transparent; color:var(--g); }
#pn-hotspots .hs-btn:focus-visible, #pn-hotspots button:focus-visible, #pn-hotspots a:focus-visible, #pn-hotspots input:focus-visible, #pn-hotspots select:focus-visible{ outline:2px solid var(--g); outline-offset:2px; }

/* the hero: Earthrise, the map */
#pn-hotspots .hs-hero{ position:relative; color:#F7E9E4; background:radial-gradient(120% 90% at 50% 0%, #6E1722 0%, var(--e0) 46%, var(--e1) 100%); padding:34px 0 26px; overflow:hidden; }
#pn-hotspots .hs-hero .hs-eye{ color:var(--em2); }
#pn-hotspots .hs-hero .hs-eye b{ color:var(--g); font-weight:700; }
#pn-hotspots .hs-head{ display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); gap:10px 40px; align-items:end; }
#pn-hotspots .hs-hero h1{ font-size:clamp(2.3rem,5.4vw,4.4rem); line-height:.95; font-weight:700; color:#fff; margin-top:8px; }
#pn-hotspots .hs-hero h1 span{ background:linear-gradient(90deg,#FFE3C4,#FFB27A 60%,#FF8A5B); -webkit-background-clip:text; background-clip:text; color:transparent; }
#pn-hotspots .hs-lead{ font-family:var(--sf); font-size:clamp(1rem,1.5vw,1.16rem); line-height:1.5; color:#EBCFC8; }
#pn-hotspots .hs-cta{ display:flex; flex-wrap:wrap; gap:10px; margin-top:14px; }
#pn-hotspots .hs-mapbox{ position:relative; margin:18px auto 0; max-width:1400px; }
#pn-hotspots canvas.hs-map{ display:block; width:100%; height:clamp(230px,42vw,520px); cursor:crosshair; }
#pn-hotspots .hs-tip{ position:absolute; z-index:4; pointer-events:none; min-width:170px; max-width:260px; padding:9px 12px; border-radius:10px;
  background:rgba(28,4,8,.95); border:1px solid rgba(255,178,122,.55); box-shadow:0 10px 30px rgba(0,0,0,.4); color:#F7E9E4; font-size:.86rem; line-height:1.35; transform:translate(-50%,calc(-100% - 14px)); }
#pn-hotspots .hs-tip b{ display:block; font-family:var(--hd); font-size:1.08rem; letter-spacing:.02em; color:#fff; }
#pn-hotspots .hs-tip em{ font-style:normal; color:var(--em2); font-family:var(--hd); font-weight:700; letter-spacing:.08em; }
#pn-hotspots .hs-legend{ position:absolute; left:var(--px); bottom:6px; display:flex; gap:14px; align-items:center; font-family:var(--hd); font-size:.72rem; letter-spacing:.14em; text-transform:uppercase; color:#E2B8AE; pointer-events:none; }
#pn-hotspots .hs-legend i{ display:inline-block; width:10px; height:10px; border-radius:50%; background:radial-gradient(circle,#FFE3C2 0,var(--em) 45%,rgba(240,135,79,0) 72%); vertical-align:-1px; margin-right:6px; }
#pn-hotspots .hs-legend i.b{ width:18px; height:18px; vertical-align:-5px; }
#pn-hotspots .hs-facts{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:16px; }
#pn-hotspots .hs-fact{ display:block; padding:12px 16px; border-radius:14px; border:1px solid rgba(255,206,190,.2); background:rgba(24,3,7,.38); text-decoration:none; transition:border-color .2s ease; }
#pn-hotspots .hs-fact:hover{ border-color:rgba(227,194,88,.6); }
#pn-hotspots .hs-fact b{ display:block; font-family:var(--hd); font-size:clamp(1.7rem,3vw,2.3rem); line-height:1; color:#fff; }
#pn-hotspots .hs-fact b.g{ color:var(--g); }
#pn-hotspots .hs-fact span{ display:block; margin-top:4px; color:#F1DCD6; font-size:.92rem; }
#pn-hotspots .hs-fact small{ display:block; margin-top:4px; color:#D2A79C; font-size:.74rem; letter-spacing:.02em; }

/* the ranking: ivory */
#pn-hotspots .hs-list{ background:var(--iv); padding:34px 0 36px; }
#pn-hotspots .hs-list .hs-eye{ color:var(--tc); }
#pn-hotspots .hs-list h2, #pn-hotspots .hs-design h2{ font-size:clamp(1.9rem,3.6vw,2.8rem); line-height:1; font-weight:700; margin-top:6px; }
/* v1.2: every heading carries its own colour, so the theme can never write white on ivory */
#pn-hotspots .hs-list h2, #pn-hotspots .hs-name h3, #pn-hotspots .hs-method h3{ color:var(--ink) !important; }
#pn-hotspots .hs-hero h1, #pn-hotspots .hs-design h2, #pn-hotspots .hs-steps h3{ color:#fff !important; }
#pn-hotspots input::placeholder{ color:var(--ink3) !important; opacity:1; }
#pn-hotspots input, #pn-hotspots select{ color:var(--ink) !important; }
#pn-hotspots .hs-sub{ margin-top:8px; max-width:780px; color:var(--ink2); font-family:var(--sf); font-size:1.02rem; }
#pn-hotspots .hs-tools{ display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:18px 0 14px; }
#pn-hotspots .hs-chips{ display:flex; gap:6px; overflow-x:auto; scrollbar-width:none; max-width:100%; }
#pn-hotspots .hs-chips::-webkit-scrollbar{ display:none; }
#pn-hotspots .hs-chips button, #pn-hotspots .hs-famine{ flex:0 0 auto; min-height:40px; padding:6px 14px; border-radius:999px; border:1px solid rgba(27,42,44,.22); background:#fff; color:var(--ink);
  font-family:var(--hd); font-size:.86rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; white-space:nowrap; }
#pn-hotspots .hs-chips button em{ font-style:normal; color:var(--ink3); margin-left:3px; }
#pn-hotspots .hs-chips button.on{ background:var(--e0); border-color:var(--e0); color:#fff; }
#pn-hotspots .hs-chips button.on em{ color:var(--g2); }
#pn-hotspots .hs-famine[aria-pressed="true"]{ background:var(--tc); border-color:var(--tc); color:#fff; }
#pn-hotspots .hs-tools select, #pn-hotspots .hs-tools input{ min-height:40px; padding:6px 12px; border-radius:999px; border:1px solid rgba(27,42,44,.22); background:#fff; color:var(--ink); font-family:var(--bd); font-size:.95rem; }
#pn-hotspots .hs-tools input{ flex:1 1 180px; max-width:280px; }
#pn-hotspots .hs-count{ margin-left:auto; font-family:var(--hd); font-size:.8rem; letter-spacing:.14em; text-transform:uppercase; color:var(--ink3); }
#pn-hotspots ol.hs-cards{ list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; align-items:start; }
#pn-hotspots .hs-card article{ position:relative; background:#fff; border:1px solid rgba(27,42,44,.12); border-radius:16px; padding:16px 16px 12px; box-shadow:0 1px 0 rgba(27,42,44,.04); transition:box-shadow .25s ease, transform .25s ease; overflow:hidden; }
#pn-hotspots .hs-card article::before{ content:""; position:absolute; inset:0 0 auto 0; height:3px; background:linear-gradient(90deg,#E25A3A,var(--em),var(--em2)); opacity:calc(var(--sev,.5)); }
#pn-hotspots .hs-card:hover article{ box-shadow:0 10px 30px rgba(11,61,69,.12); transform:translateY(-2px); }
#pn-hotspots .hs-card.hs-flash article{ box-shadow:0 0 0 2px var(--em),0 10px 30px rgba(240,135,79,.25); }
#pn-hotspots .hs-top{ display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:12px; align-items:center; }
#pn-hotspots .hs-rank{ display:inline-flex; align-items:center; justify-content:center; min-width:46px; height:46px; padding:0 6px; border-radius:12px; background:var(--e0); color:#fff; font-family:var(--hd); font-size:1.4rem; font-weight:700; }
#pn-hotspots .hs-name h3{ font-size:1.42rem; line-height:1.05; font-weight:700; color:var(--ink); }
#pn-hotspots .hs-name p{ margin-top:2px; color:var(--ink3); font-size:.86rem; line-height:1.25; }
#pn-hotspots .hs-score{ text-align:right; line-height:1; }
#pn-hotspots .hs-score b{ font-family:var(--hd); font-size:1.9rem; color:var(--tc); }
#pn-hotspots .hs-score small{ font-family:var(--hd); font-size:.9rem; color:var(--ink3); margin-left:1px; }
#pn-hotspots .hs-tr{ display:block; margin-top:4px; font-family:var(--hd); font-size:.68rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; white-space:nowrap; }
#pn-hotspots .hs-tr.up{ color:#B4412A; } #pn-hotspots .hs-tr.down{ color:#2F7468; } #pn-hotspots .hs-tr.flat{ color:var(--ink3); }
#pn-hotspots .hs-bar{ margin:12px 0 10px; height:6px; border-radius:6px; background:#EFE7D6; overflow:hidden; }
#pn-hotspots .hs-bar i{ display:block; height:100%; border-radius:6px; background:linear-gradient(90deg,var(--em2),var(--em) 55%,#D24A2E); }
#pn-hotspots .hs-drv{ display:flex; flex-wrap:wrap; gap:5px; }
#pn-hotspots .hs-drv span{ padding:2px 9px; border-radius:999px; background:#F1EBDD; color:var(--ink2); font-family:var(--hd); font-size:.72rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
#pn-hotspots .hs-drv .hs-fam{ background:rgba(138,58,34,.1); color:var(--tc); border:1px solid rgba(138,58,34,.35); }
#pn-hotspots .hs-drv .hs-fam2{ background:rgba(138,58,34,.06); border-color:rgba(138,58,34,.25); }
#pn-hotspots .hs-drv .hs-fam3{ background:transparent; color:#8A5A22; border:1px dashed rgba(138,90,34,.45); }
#pn-hotspots .hs-k{ font-family:var(--hd); font-size:.74rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--tc); }
#pn-hotspots .hs-k b{ color:var(--ink); }
#pn-hotspots .hs-gap{ margin-top:12px; padding-top:10px; border-top:1px dashed rgba(27,42,44,.16); }
#pn-hotspots .hs-gv{ margin-top:4px; font-size:.95rem; color:var(--ink2); line-height:1.4; }
#pn-hotspots .hs-gv strong{ font-family:var(--hd); font-size:1.3rem; color:var(--ink); margin-right:3px; }
#pn-hotspots .hs-gv a, #pn-hotspots dd a{ color:var(--ink3); font-size:.82rem; text-decoration:underline; text-underline-offset:2px; }
#pn-hotspots .hs-more{ display:flex; width:100%; align-items:center; justify-content:space-between; min-height:44px; margin-top:12px; padding:8px 14px; border-radius:12px;
  border:1px solid rgba(11,61,69,.25); background:transparent; color:var(--e0); font-family:var(--hd); font-size:.9rem; font-weight:700; letter-spacing:.14em; text-transform:uppercase; cursor:pointer; }
#pn-hotspots .hs-more span{ font-size:1.3rem; line-height:1; transition:transform .25s ease; }
#pn-hotspots .hs-more[aria-expanded="true"]{ background:var(--e0); color:#fff; }
#pn-hotspots .hs-more[aria-expanded="true"] span{ transform:rotate(45deg); }
#pn-hotspots .hs-detail{ margin-top:12px; }
#pn-hotspots .hs-strip{ display:flex; flex-wrap:wrap; gap:4px; margin:6px 0 10px; }
#pn-hotspots .hs-strip i{ flex:1 1 auto; padding:5px 7px; border-radius:6px; background:#F1EBDD; color:var(--ink3); text-align:center; font-style:normal; font-family:var(--hd); font-size:.64rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; white-space:nowrap; }
#pn-hotspots .hs-strip i.on{ background:var(--tc); color:#fff; }
#pn-hotspots dl{ margin:0; }
#pn-hotspots .hs-row{ padding:8px 0; border-top:1px solid rgba(27,42,44,.08); }
#pn-hotspots dt{ font-family:var(--hd); font-size:.72rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--ink3); }
#pn-hotspots dd{ margin:3px 0 0; font-size:.93rem; color:var(--ink2); line-height:1.4; }
#pn-hotspots dd em{ font-style:normal; font-family:var(--hd); font-size:.7rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--ink3); margin-left:4px; }
#pn-hotspots .hs-money{ font-family:var(--hd); font-size:1.08rem; color:var(--dg); }
#pn-hotspots dd a.hs-sol{ font-family:var(--hd); font-size:1rem; font-weight:700; color:var(--e0); text-decoration:none; border-bottom:1px solid var(--dg); }
#pn-hotspots .hs-act{ display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:10px; }
#pn-hotspots .hs-act .hs-btn{ min-height:42px; padding:8px 16px; font-size:.82rem; }
#pn-hotspots .hs-act .hs-btn.ghost{ color:var(--dg); border-color:var(--dg); }
#pn-hotspots .hs-link{ font-family:var(--hd); font-size:.8rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--e0); text-decoration:none; border-bottom:1px solid currentColor; }
#pn-hotspots .hs-card.hs-hide{ display:none; }
#pn-hotspots .hs-card.hs-fold{ display:none; }
#pn-hotspots .hs-all{ display:flex; justify-content:center; margin-top:18px; }
#pn-hotspots .hs-all button{ min-height:44px; padding:10px 22px; border-radius:999px; border:1px solid var(--e0); background:transparent; color:var(--e0); font-family:var(--hd); font-size:.9rem; font-weight:700; letter-spacing:.14em; text-transform:uppercase; cursor:pointer; }
#pn-hotspots .hs-none{ padding:20px; text-align:center; color:var(--ink3); }

/* the invitation: Earthrise Depth */
#pn-hotspots .hs-design{ position:relative; background:radial-gradient(90% 120% at 85% 0%, rgba(255,150,100,.16) 0%, rgba(255,150,100,0) 55%), radial-gradient(70% 90% at 0% 100%, rgba(110,23,34,.55) 0%, rgba(110,23,34,0) 60%), var(--ed); color:#F5E6E1; padding:40px 0 42px; overflow:hidden; }
#pn-hotspots .hs-design .hs-eye{ color:var(--em2); }
#pn-hotspots .hs-design h2{ color:#fff; }
#pn-hotspots .hs-design .hs-sub{ color:#E6C9C1; }
#pn-hotspots .hs-steps{ list-style:none; padding:0; margin:22px 0 0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
#pn-hotspots .hs-steps li{ padding:16px 18px; border-radius:16px; border:1px solid rgba(255,206,190,.18); background:rgba(255,255,255,.03); }
#pn-hotspots .hs-steps b{ display:block; font-family:var(--hd); font-size:1.6rem; color:var(--g); line-height:1; }
#pn-hotspots .hs-steps h3{ margin-top:6px; font-size:1.25rem; color:#fff; }
#pn-hotspots .hs-steps p{ margin-top:4px; color:#E0C3BB; font-size:.95rem; }
#pn-hotspots .hs-rules{ display:flex; flex-wrap:wrap; gap:8px; margin-top:16px; padding:0; list-style:none; }
#pn-hotspots .hs-rules li{ padding:6px 12px; border-radius:999px; border:1px solid rgba(255,196,138,.35); color:#F6DCC4; font-family:var(--hd); font-size:.8rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; }
#pn-hotspots .hs-rules li:first-child{ background:rgba(240,135,79,.18); border-color:var(--em); color:#fff; }
#pn-hotspots .hs-design .hs-cta{ margin-top:20px; }

/* the method */
#pn-hotspots .hs-method{ background:var(--iv2); padding:22px 0 26px; color:var(--ink2); font-size:.9rem; }
#pn-hotspots .hs-method h3{ font-size:1.1rem; color:var(--ink); }
#pn-hotspots .hs-method p{ margin-top:6px; max-width:960px; }
#pn-hotspots .hs-method ul{ margin:8px 0 0; padding-left:18px; }
#pn-hotspots .hs-method li{ margin:2px 0; }
#pn-hotspots .hs-method a{ color:var(--e0); }

@media (max-width:1020px){
  #pn-hotspots ol.hs-cards{ grid-template-columns:repeat(2,minmax(0,1fr)); }
}
@media (max-width:760px){
  #pn-hotspots .hs-head{ grid-template-columns:1fr; }
  #pn-hotspots .hs-hero{ padding-top:24px; }
  #pn-hotspots .hs-facts{ grid-template-columns:1fr 1fr 1fr; gap:6px; }
  #pn-hotspots .hs-fact{ padding:9px 9px; border-radius:12px; }
  #pn-hotspots .hs-fact span{ font-size:.78rem; line-height:1.25; }
  #pn-hotspots .hs-fact small{ display:none; }
  #pn-hotspots .hs-legend{ display:none; }
  #pn-hotspots ol.hs-cards{ grid-template-columns:1fr; gap:10px; }
  #pn-hotspots .hs-steps{ grid-template-columns:1fr; gap:8px; }
  #pn-hotspots .hs-count{ display:none; }
  #pn-hotspots .hs-tools input{ max-width:none; }
  #pn-hotspots .hs-name h3{ font-size:1.3rem; }
}
@media (prefers-reduced-motion:reduce){
  #pn-hotspots *{ transition:none !important; }
}
</style>

<section class="hs-hero" aria-labelledby="hs-title">
  <div class="hs-in hs-head">
    <div>
      <p class="hs-eye">Hotspots <b>&#183;</b> {{UPDATED}}</p>
      <h1 id="hs-title">Where the Living Line <span>breaks first</span></h1>
    </div>
    <div>
      <p class="hs-lead">The {{N}} crises rated most severe for human beings in the {{RELEASE}}, on one map and one scale. Each one is an open brief: design the way out.</p>
      <p class="hs-cta"><a class="hs-btn" href="#hs-rank">See the ranking</a><a class="hs-btn ghost" href="#hs-design">Propose a solution</a></p>
    </div>
  </div>
  <div class="hs-mapbox">
    <canvas class="hs-map" id="hs-map" role="img" aria-label="World map of the {{N}} hotspots, each glowing by its severity"></canvas>
    <div class="hs-tip" id="hs-tip" hidden></div>
    <p class="hs-legend"><span><i></i>Severity 8</span><span><i class="b"></i>Severity 9.5</span><span>Tap a hotspot</span></p>
  </div>
  <div class="hs-in"><div class="hs-facts">{{FACTS}}</div></div>
</section>
<div class="hs-rule"></div>

<section class="hs-list" id="hs-rank" aria-labelledby="hs-rank-t">
  <div class="hs-in">
    <p class="hs-eye">The ranking</p>
    <h2 id="hs-rank-t">{{N}} crises, one scale</h2>
    <p class="hs-sub">{{VERY}} rated Very High, ranked from 0 to 10 by the INFORM Severity Index. Open any crisis for the standard furthest from reach, the finance already at work and where the design starts.</p>
    <div class="hs-tools">
      <div class="hs-chips" role="group" aria-label="Region">{{REGIONS}}</div>
      <select id="hs-drv" aria-label="Cause">{{DRIVERS}}</select>
      <button type="button" class="hs-famine" id="hs-fam" aria-pressed="false">Hunger hotspots ({{NH}})</button>
      <input type="search" id="hs-q" placeholder="Find a nation" aria-label="Find a nation">
      <span class="hs-count" id="hs-count" aria-live="polite"></span>
    </div>
    <ol class="hs-cards" id="hs-cards">{{CARDS}}</ol>
    <p class="hs-none" id="hs-none" hidden>No crisis matches. Clear a filter to see them all.</p>
    <div class="hs-all"><button type="button" id="hs-all">Show all {{N}}</button></div>
  </div>
</section>
<div class="hs-rule"></div>

<section class="hs-design" id="hs-design" aria-labelledby="hs-design-t">
  <div class="hs-in">
    <p class="hs-eye">The human spirit, together</p>
    <h2 id="hs-design-t">No crisis is beyond the reach of people who refuse to look away</h2>
    <p class="hs-sub">Behind every score on this page is a family waiting for water, a child waiting for school, a mother waiting for a harvest that did not come. They need more than our sympathy. They need our finest thinking. Co-Designers, the members of the Perfect Nations Design Studio, bring their finance, their science and their conscience to the hardest development challenges of our time, and the boldest ideas are carried to every reader of State of Nations.</p>
    <ol class="hs-steps">
      <li><b>01</b><h3>Stand with one place</h3><p>Choose a hotspot and begin where life is hardest: the standard furthest from reach.</p></li>
      <li><b>02</b><h3>Offer your best idea</h3><p>A solution on a single page, or an op-ed of up to 800 words. Finance first, then technology, always in service of people.</p></li>
      <li><b>03</b><h3>Let it travel</h3><p>Every proposal is read in full. The strongest stand beside their hotspot, where leaders and funders will find them.</p></li>
    </ol>
    <ul class="hs-rules" aria-label="What we hold to">
      <li>Solutions, not blame</li><li>Truth: a primary source for every figure</li><li>Institutions for reference, never as partners</li><li>Dignity for every person living the crisis</li>
    </ul>
    <p class="hs-cta"><a class="hs-btn" href="{{PROP}}">Propose a solution</a><a class="hs-btn ghost" href="{{OPED}}">Write an op-ed</a><a class="hs-btn ghost" href="https://app.perfectnations.com/sign-in" target="_blank" rel="noopener">Become a Co-Designer</a></p>
  </div>
</section>

<section class="hs-method" aria-labelledby="hs-method-t">
  <div class="hs-in">
    <h3 id="hs-method-t">How the ranking works</h3>
    <p>The INFORM Severity Index, published every month by the Joint Research Centre of the European Commission and ACAPS, combines more than 30 indicators into one score from 0 to 10 for every humanitarian crisis. Hotspots lists every crisis scoring {{THRESHOLD}} or more in the <a href="{{RELEASE_URL}}" target="_blank" rel="noopener">{{RELEASE_LABEL}}</a>, with its trend over the last three months. Crises with equal scores share a rank. The standard furthest from reach, the finance at work and the Solution come from each nation blueprint, with their own sources. Every figure is shown as its source states it.</p>
  </div>
</section>

<script><!--
(function(){
  var root = document.getElementById('pn-hotspots');
  if (!root) return;
  var D = {{DATA}};
  var cv = document.getElementById('hs-map'), tip = document.getElementById('hs-tip');
  var ctx = cv.getContext && cv.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, DPR = 1, view = null, base = null, pts = [], live = true, raf = 0, t0 = 0, dim = {};

  function proj(lat, lon){
    return [ (lon - view.l0) / view.ls * W, (view.t - lat) / view.ts * H ];
  }
  function setup(){
    if (!ctx) return;
    var r = cv.getBoundingClientRect();
    W = Math.max(280, Math.round(r.width)); H = Math.max(200, Math.round(r.height));
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * DPR; cv.height = H * DPR;
    var ls = W < 600 ? 190 : 205, lc = W < 600 ? 12 : 10;
    var ts = ls * H / W, tc = W < 600 ? 16 : 19;
    view = { l0: lc - ls / 2, ls: ls, t: tc + ts / 2, ts: ts };
    base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height;
    var b = base.getContext('2d'); b.scale(DPR, DPR);
    var dr = W < 600 ? 0.95 : 1.3, rows = D.rows, step = D.step;
    for (var i = 0; i < rows.length; i++){
      var lat = D.top - i * step;
      if (lat > view.t + 2 || lat < view.t - view.ts - 2) continue;
      var row = rows[i];
      for (var j = 0; j < row.length; j++){
        if (row.charAt(j) !== '1') continue;
        var lon = -180 + j * step;
        if (lon < view.l0 - 2 || lon > view.l0 + view.ls + 2) continue;
        var p = proj(lat, lon);
        var tw = 0.2 + 0.18 * Math.abs(Math.sin(i * 12.9898 + j * 78.233));
        b.fillStyle = 'rgba(255,222,206,' + tw.toFixed(3) + ')';
        b.beginPath(); b.arc(p[0], p[1], dr, 0, 6.2832); b.fill();
      }
    }
    pts = D.p.map(function(a, k){
      var p = proj(a[4], a[5]);
      return { slug: a[0], name: a[1], rank: a[2], score: a[3], x: p[0], y: p[1], region: a[6], drv: a[7], hunger: a[8],
               r: (W < 600 ? 4 : 6) + (a[3] - 7.6) * (W < 600 ? 4.2 : 6.5), ph: k * 0.61 };
    });
    draw(performance.now());
  }
  function glow(c, x, y, r, a){
    var g = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
    g.addColorStop(0, 'rgba(255,246,228,' + (0.98 * a) + ')');
    g.addColorStop(0.18, 'rgba(255,214,150,' + (0.88 * a) + ')');
    g.addColorStop(0.42, 'rgba(255,150,80,' + (0.5 * a) + ')');
    g.addColorStop(1, 'rgba(255,110,60,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, 6.2832); c.fill();
  }
  function draw(now){
    if (!ctx || !view) return;
    var t = (now - t0) / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(base, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = pts.length - 1; i >= 0; i--){
      var p = pts[i], a = dim[p.slug] ? 0.18 : 1;
      var pulse = reduce ? 1 : 0.86 + 0.14 * Math.sin(t * 1.6 + p.ph);
      glow(ctx, p.x, p.y, p.r * pulse, a);
      if (!reduce && !dim[p.slug]){
        var k = ((t * 0.45 + p.ph) % 1);
        ctx.strokeStyle = 'rgba(255,214,160,' + (0.6 * (1 - k)).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + k * (W < 600 ? 2 : 3.2)), 0, 6.2832); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    if (W >= 600){
      ctx.font = '700 12px "Barlow Condensed","Arial Narrow",Arial,sans-serif';
      ctx.textAlign = 'left';
      for (var j = 0; j < pts.length; j++){
        var q = pts[j];
        if (q.score < 9.15 || dim[q.slug]) continue;
        ctx.fillStyle = 'rgba(255,236,214,.92)';
        ctx.fillText(q.name.toUpperCase(), q.x + q.r + 6, q.y + 4);
      }
    }
  }
  function loop(now){
    raf = 0;
    if (!live || document.hidden) return;
    draw(now);
    raf = window.requestAnimationFrame(loop);
  }
  function start(){ if (!reduce && !raf && live) raf = window.requestAnimationFrame(loop); }
  function near(ev){
    var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, best = null, bd = 1e9;
    for (var i = 0; i < pts.length; i++){
      var dx = pts[i].x - x, dy = pts[i].y - y, d = dx * dx + dy * dy;
      if (d < bd){ bd = d; best = pts[i]; }
    }
    return (best && bd < Math.pow(Math.max(18, best.r * 1.8), 2)) ? best : null;
  }
  function showTip(p){
    if (!p){ tip.hidden = true; cv.style.cursor = 'crosshair'; return; }
    tip.innerHTML = '';
    var b = document.createElement('b'); b.textContent = p.rank + '  ' + p.name; tip.appendChild(b);
    var e = document.createElement('em'); e.textContent = 'Severity ' + p.score.toFixed(1) + ' of 10'; tip.appendChild(e);
    var s = document.createElement('span'); s.style.display = 'block'; s.textContent = p.drv + (p.hunger ? ' \u00b7 ' + p.hunger : ''); tip.appendChild(s);
    tip.style.left = Math.min(Math.max(p.x, 100), W - 100) + 'px';
    tip.style.top = p.y + 'px';
    tip.hidden = false; cv.style.cursor = 'pointer';
  }
  function openCard(slug){
    var li = document.getElementById('hs-' + slug);
    if (!li) return;
    clearFilters();
    li.classList.remove('hs-fold');
    var btn = li.querySelector('.hs-more');
    if (btn && btn.getAttribute('aria-expanded') !== 'true') toggle(btn);
    li.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    li.classList.add('hs-flash');
    setTimeout(function(){ li.classList.remove('hs-flash'); }, 1800);
  }
  if (ctx){
    t0 = performance.now();
    setup();
    start();
    var to = 0;
    window.addEventListener('resize', function(){ clearTimeout(to); to = setTimeout(setup, 150); });
    cv.addEventListener('mousemove', function(ev){ showTip(near(ev)); });
    cv.addEventListener('mouseleave', function(){ showTip(null); });
    cv.addEventListener('click', function(ev){ var p = near(ev); if (p){ showTip(null); openCard(p.slug); } });
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(en){ live = en[0].isIntersecting; if (live) start(); }).observe(cv);
    }
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) start(); });
  }

  /* the ranking */
  var cards = [].slice.call(root.querySelectorAll('.hs-card'));
  var region = '', cause = '', hunger = false, q = '', showAll = false;
  var allBtn = document.getElementById('hs-all'), count = document.getElementById('hs-count'), none = document.getElementById('hs-none');
  var FOLD = window.matchMedia && window.matchMedia('(max-width: 760px)').matches ? 6 : 9;
  function fold(s){ return (s || '').toLowerCase().replace(/['\u2019"]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function apply(){
    var active = region || cause || hunger || q, shown = 0, n = 0;
    dim = {};
    cards.forEach(function(li){
      var ok = (!region || li.getAttribute('data-region') === region) &&
               (!cause || ('|' + li.getAttribute('data-drivers') + '|').indexOf('|' + cause + '|') > -1) &&
               (!hunger || li.getAttribute('data-hunger') === '1') &&
               (!q || li.getAttribute('data-q').indexOf(q) > -1);
      li.classList.toggle('hs-hide', !ok);
      if (!ok){ dim[li.id.slice(3)] = 1; li.classList.remove('hs-fold'); return; }
      n++;
      var hide = !active && !showAll && shown >= FOLD;
      li.classList.toggle('hs-fold', hide);
      if (!hide) shown++;
    });
    allBtn.parentNode.hidden = !!active || showAll || cards.length <= FOLD;
    none.hidden = n > 0;
    count.textContent = n + ' of ' + cards.length;
    if (ctx && view) draw(performance.now());
  }
  function clearFilters(){
    region = ''; cause = ''; hunger = false; q = ''; showAll = true;
    [].forEach.call(root.querySelectorAll('.hs-chips button'), function(b){ b.classList.toggle('on', !b.getAttribute('data-r')); });
    document.getElementById('hs-drv').value = '';
    document.getElementById('hs-fam').setAttribute('aria-pressed', 'false');
    document.getElementById('hs-q').value = '';
    apply();
  }
  function toggle(btn){
    var open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    var d = document.getElementById(btn.getAttribute('aria-controls'));
    if (d) d.hidden = open;
  }
  root.addEventListener('click', function(ev){
    var t = ev.target.closest ? ev.target.closest('button') : null;
    if (!t || !root.contains(t)) return;
    if (t.classList.contains('hs-more')){ toggle(t); return; }
    if (t.hasAttribute('data-r')){
      region = t.getAttribute('data-r');
      [].forEach.call(root.querySelectorAll('.hs-chips button'), function(b){ b.classList.toggle('on', b === t); });
      apply(); return;
    }
    if (t.id === 'hs-fam'){ hunger = !hunger; t.setAttribute('aria-pressed', hunger ? 'true' : 'false'); apply(); return; }
    if (t.id === 'hs-all'){ showAll = true; apply(); }
  });
  document.getElementById('hs-drv').addEventListener('change', function(){ cause = this.value; apply(); });
  document.getElementById('hs-q').addEventListener('input', function(){ q = fold(this.value.trim()); apply(); });
  cards.forEach(function(li){
    var s = li.querySelector('.hs-score b');
    if (s) li.querySelector('article').style.setProperty('--sev', Math.max(0.35, (parseFloat(s.textContent) - 7.5) / 2).toFixed(2));
  });
  apply();
  var h = (location.hash || '').slice(1);
  if (h.indexOf('hs-') === 0 && document.getElementById(h)) setTimeout(function(){ openCard(h.slice(3)); }, 300);
})();
//--></script>
</div>
'''

if __name__ == '__main__':
    main()
