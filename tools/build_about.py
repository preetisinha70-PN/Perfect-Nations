#!/usr/bin/env python3
"""Refresh the generated blocks of the About page, pages/about.html.

The page is edited by hand, except the homepage parts that this script writes in place (below).
v13.0 (16 Nov 2026): the page profiles Preeti Sinha, Founder, alone ("just profile me"); the Stewards stay
internal. The Council of Stewards and its blocks (NCOUNT, NCOUNT2, TCOUNT, NREGIONS, NSTEWARDS) are gone, and this
script refuses a page that names a Steward or super intelligence in its copy.
v11.6 (10 Nov 2026): light reading sections, Earthrise accents (the Steward-General). The parts carry their own
LIGHT blocks; this script is unchanged but for its version.
v11.5 (10 Nov 2026): the homepage close opens The Blueprint Lab on ?about=lab (Lab and Solution links).
v12.1 (12 Nov 2026): the 195 Nation Stewards with their portraits, region chips, nations sorted without accents.
v12.0 (11 Nov 2026): Governance first (pages/home-governance.html) after the hero; What we do without its
closing seal row, as on the homepage.
v11.4 (10 Nov 2026): the homepage close (pages/home-pledge.html) is the close of this page too.
v11.3 (9 Nov 2026): every element of the logo in one gold, #E3C258, with no dimmed parts (the Steward-General).
v11.2 (9 Nov 2026): fewer words, one headline and one line per section, the detail behind Read more
(the Steward-General). The parts carry the cuts; this script is unchanged but for its version.
v11.1 (9 Nov 2026): the gold line (pages/home-rule.html, styled in GENERATED:LOGO-KIT) in place of
the painted botanical seams, the Steward-General's decision; the page places <div class="pn-rule">
between sections by hand, and this script no longer writes any seam.
v11.0 (8 Nov 2026): the structure of the firm moves from the homepage to this page, so the page
reuses the homepage parts rather than copies of their code. Each block below is the part file as
it stands (its banner dropped), with a one-line note naming the file and its version:
  GENERATED:LOGO-KIT  the logo in its parts (pages/home-logo-kit.html), once, for every part
                      that draws the logo; and the gold line (pages/home-rule.html)
  GENERATED:GOVERNANCE Governance first and the Perfect Nations Cup, the whole logo on its seal
                      (pages/home-governance.html, #pn-governance); added in v12.0, straight after the hero
  GENERATED:STEPS     What we do: Assets. Capital. Solutions. (pages/home-steps.html, #pn-steps)
  (ASSETS, CAPITAL and CAPITA, the detailed sections, were removed in v13.1, 21 Nov 2026: What we do now
  opens the Sovereign Assets, Capital Architecture and Perfect Capita pages themselves.)
  GENERATED:VISION    The Founder's Vision (pages/home-vision.html, #pn-vision)
  GENERATED:PLEDGE    the close: What could your nation become? The ReDesign Studio and its three ways
                      to begin (pages/home-pledge.html, #pn-pledge); added in v11.4
To change one of these sections, edit its part and run this script (and tools/build_home.py if the
homepage shows it too). Each part scopes its style to its own root id, so the page's own style
(scoped to #pn-about .ab-*) and the parts' styles do not meet. The script refuses a page whose ids
are not unique, or whose first pn- id is not pn-about.

Run from the repository root:  python3 tools/build_about.py
Run it whenever a homepage part changes. Then run tools/check_page.py on the page, raise "pn-about"
in pages/manifest.json and open a pull request "For approval: About vX.Y, [what changed]".
The About Steward (skill steward-about) runs this.
"""
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / 'pages'
DATA = ROOT / 'data'
PAGE = PAGES / 'about.html'
VERSION = '14.21'  # 14.19: the number of deals and of funders comes from the one deal database, built in from its snapshot and read again from it after the page loads, refreshed every 15 minutes (tools/site_data.py; Preeti Sinha, President and CEO, 17 Dec 2026: "Go ahead with all your recommendations").  # 14.18: the number of deals on record, in the four numbers and The platform, is read live from the deal database of the Perfect Nations app (tools/live_deals.py; Preeti Sinha, 17 Dec 2026: "Yes update everywhere").  # 14.17: Meet the President and CEO, The President's Vision; her title reads President and CEO everywhere (Preeti Sinha, 16 Dec 2026: "Yes change everywhere to President and CEO on website and app").  # 14.16: Innovator Profiles counts every innovation, the uncapped Innovator Directory included (Preeti Sinha, Founder and Chief Designer, 15 Dec 2026: "I want thousands of innovators in the site").  # 14.15: the Vision and the Mission include building the community of Co-Designers (Preeti Sinha, Founder and Chief Designer, 12 Dec 2026: "Update the mission and vision of pn to include building the pn community").  # 14.14: Innovator Profiles reads super intelligence (SI), robotics and the enterprises; the page may name SI (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "Use SI everywhere instead of AI only leave AI where needed for fundraising under AI grants").  # 14.13: State of Nations every morning, a daily newswire (Preeti Sinha, Founder and Chief Designer, 8 Dec 2026)  # 14.12: Founder and Chief Designer; tile 09 The Co-Designer, free, by invitation (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026)  # 14.11: the Vision, the Mission and What we mean by development finance, rewritten around capital (Preeti Sinha, Founder, 5 Dec 2026: "Mission - to be the leading development finance platform to enable capital to do good. Vision - transforming capital to enable basic standards of living for everyone. Development finance - making capital serve humanity and planet and not the other way round"); BASE standards, never a count of seven.  # 14.10: 14.10: a new Vision and Mission, and What we mean by development finance (Preeti Sinha, Founder, 5 Dec 2026)  # 14.9: the Perfect Nations(R) Wire (3 Dec 2026)  # 14.8: her title reads Founder, not President and CEO (Preeti Sinha, 2 Dec 2026).  # 14.7: the platform shows the two portals, the Observer Portal (free) and the Deal Maker Portal (US$995 a year), in place of the Investor and Deal Maker Portals (Preeti Sinha, Founder, 2 Dec 2026). 14.5: How we research, Perfect Nations Intelligence (30 Nov 2026).  # 14.4: the Deal Maker Portal is the ninth product; nine tiles in three rows of three (30 Nov 2026). 14.3: BASE, the seven standards (29 Nov 2026). 14.2: the Mission for the platform (29 Nov 2026).  # 14.1: Innovator Profiles is the eighth product (29 Nov 2026). 14.0: the platform: hero numbers, The platform in place of What we do, the page's own close in place of the ReDesign Studio (29 Nov 2026)
RESEARCH_STEWARDS = 6
# The homepage parts this page shows, by block name (see the docstring).
PARTS = [
    ('GOVERNANCE', 'home-governance.html'),
    ('VISION', 'home-vision.html'),
]
# v14.0 (29 Nov 2026): What we do (home-steps) and the ReDesign Studio close (home-pledge) leave this page; the
# platform in four numbers (NUMBERS) and The platform (PLATFORM) are written from the deal index and the data files.


def platform_counts():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import deals_index
    from collections import defaultdict
    deals = deals_index.build()
    F = defaultdict(set)
    for x in deals:
        for g in x['funders']:
            F[g].add(x['nation'])
    funders = sum(1 for g in F if len(F[g]) >= 2)
    stds = [json.loads(p.read_text(encoding='utf-8')) for p in sorted((DATA / 'standards').glob('*.json'))]
    son = json.loads((DATA / 'state-of-nations.json').read_text(encoding='utf-8'))
    ca = json.loads((DATA / 'capital-architecture.json').read_text(encoding='utf-8'))
    bp = json.loads((DATA / 'blueprints.json').read_text(encoding='utf-8'))
    import site_data  # v14.19: the one deal database, when its snapshot can be read
    snap = site_data.load('counts')
    n_deals = len(deals)
    if snap:
        n_deals, funders = int(snap['deals']), int(snap['funders'])
    return {
        'deals': n_deals, 'nations': len(bp.get('open', [])), 'funders': funders,
        'innovators': json.loads((DATA / 'innovators-total.json').read_text(encoding='utf-8'))['total'] if (DATA / 'innovators-total.json').exists() else len(json.loads((DATA / 'innovators.json').read_text(encoding='utf-8'))['innovators']),
        'proven': sum(len(s.get('solutions', [])) for s in stds),
        'wire': len(son.get('wire', [])),
        'designed': sum(1 for d in son.get('dispatches', []) if d.get('kind') == 'design'),
        'instruments': sum(len(f.get('items', [])) for f in ca['index']['families']),
    }


def live_js(n):
    """v14.18: the live deal count of the app's database (tools/live_deals.py; Preeti Sinha, 17 Dec 2026: "Yes update everywhere")."""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import live_deals
    return live_deals.live_js(n)


def numbers_block(c):
    return ('        <dl class="ab-nums ab-rise ab-rise--4">'
            '<div><dt data-pn-deals="{n}">%s</dt><dd>deals on record, each with its source</dd></div>'
            '<div><dt>%d</dt><dd>nations, each with a blueprint</dd></div>'
            '<div><dt data-pn-n="funders">%d</dt><dd>funders profiled</dd></div>'
            '<div><dt>%d</dt><dd>finance solutions and innovations proven across BASE</dd></div></dl>'
            % ('{:,}'.format(c['deals']), c['nations'], c['funders'], c['proven']))


def platform_block(c):
    tiles = [
        ('01', 'State of Nations', 'The Perfect Nations\u00ae Wire for development finance, every morning.', '%d deals on the Perfect Nations\u00ae Wire' % c['wire'], 'state-of-nations', ''),
        ('02', 'League Tables', 'Development finance, ranked by funder, standard, region and nation.', '%d funders ranked' % c['funders'], 'league-tables', ''),
        ('03', 'Funder Profiles', 'Every funder: its deals, the nations it reaches and the standards it finances.', '%d profiles' % c['funders'], 'funders', ''),
        ('04', 'Innovator Profiles', 'Super intelligence (SI), robotics and the enterprises already closing the gaps, each with its source.', '{:,} innovations'.format(c['innovators']), 'innovators', ''),
        ('05', 'The BASE standards', 'Basic Standards for Everyone, food to livelihood: what works, the deals and the gaps.', '%d proven' % c['proven'], 'food', ''),
        ('06', 'Blueprints of Nations', 'What each nation owns, who finances it, and the gap still open.', '%d nations' % c['nations'], 'blueprints', ''),
        ('07', 'Capital Architecture', 'The instruments of innovative financing for development, each with a deal that proves it.', '%d instruments' % c['instruments'], 'capital-architecture', ''),
        ('08', 'The Pipeline', 'What is coming to market, by region and by structure, with a briefing on any one nation.', 'Request a nation briefing', 'pipeline', ' is-portal'),
        ('09', 'The Design Studio', 'Everyone who joins is a Co-Designer: every nation in full, and the people designing with you.', 'Free to join', 'design-studio', ' is-portal'),
    ]
    cards = '\n'.join('        <a class="ab-pt%s" href="https://perfectnations.com/%s/"><i>%s</i><b>%s</b><span>%s</span><strong>%s</strong></a>'
                      % (cls, url, no, ascii_html(t), ascii_html(d), ascii_html(n)) for no, t, d, n, url, cls in tiles)
    return ('  <section class="ab-band ab-plat" id="ab-platform" aria-labelledby="ab-plat-h">\n'
            '    <div class="ab-in">\n'
            '      <div class="ab-plat__head"><div><p class="ab-eb">The platform</p>'
            '<h2 class="ab-h2" id="ab-plat-h">Development finance, in one place.</h2></div>'
            '<p class="ab-lead">Nine products, one record: <span data-pn-deals="{n}">%s</span> deals in %d nations, each with its source.</p></div>\n'
            '      <div class="ab-plat__grid">\n%s\n      </div>\n'
            '    </div>\n'
            '  </section>\n'
            '  <script><!--%s//--></script>' % ('{:,}'.format(c['deals']), c['nations'], cards, live_js(c['deals'])))


def ascii_html(text):
    """Escape for HTML and turn every non-ASCII character into a numeric entity."""
    return html.escape(text, quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def initials(name):
    parts = [p for p in re.split(r'[\s-]+', name) if p]
    return (parts[0][0] + (parts[-1][0] if len(parts) > 1 else '')).upper()


def portrait(slug, steward):
    """The portrait the nation's blueprint shows: the img whose alt begins with the Steward's name."""
    f = PAGES / ('blueprint-%s.html' % slug)
    if not f.exists():
        return ''
    text = f.read_text(encoding='utf-8')
    for tag in re.findall(r'<img\b[^>]*>', text):
        alt = re.search(r'\balt="([^"]*)"', tag)
        src = re.search(r'\bsrc="(https://[^"]+)"', tag)
        if alt and src and html.unescape(alt.group(1)).startswith(steward + ','):
            return src.group(1)
    return ''


REGIONS = [('africa', 'Africa'), ('americas', 'Americas'), ('asia', 'Asia'), ('middle-east', 'Middle East'),
           ('europe', 'Europe'), ('oceania', 'Oceania')]


def fold(text):
    """Lower case without accents, for sorting nations (Cote d'Ivoire with C, Turkiye with T)."""
    return ''.join(c for c in unicodedata.normalize('NFD', text) if not unicodedata.combining(c)).lower()


def regions_block(rows):
    """The region chips over the Nation Stewards: All, then each region with its count (v12.1)."""
    out = ['          <button type="button" class="ab-rg is-on" data-r="" aria-pressed="true">All <i>%d</i></button>' % len(rows)]
    for key, label in REGIONS:
        n = sum(1 for r in rows if r[4] == key)
        if n:
            out.append('          <button type="button" class="ab-rg" data-r="%s" aria-pressed="false">%s <i>%d</i></button>'
                       % (key, label, n))
    return '\n'.join(out)


def stewards():
    data = json.loads((DATA / 'blueprints.json').read_text(encoding='utf-8'))
    rows = []
    for n in data.get('open', []):
        slug, nation, url = n['slug'], n['name'], n['url']
        name = n.get('steward', '')
        f = DATA / ('%s.json' % slug)
        if f.exists():
            d = json.loads(f.read_text(encoding='utf-8'))
            name = (d.get('steward') or {}).get('name') or name
        if not name:
            continue
        rows.append((nation, name, url, portrait(slug, name), n.get('region', '')))
    rows.sort(key=lambda r: fold(r[0]))
    return rows


def stewards_block(rows):
    out = []
    for nation, name, url, src, region in rows:
        img = ''
        if src:
            img = ('<img src="%s" alt="" width="150" height="150" loading="lazy" decoding="async">'
                   % ascii_html(src))
        out.append(
            '        <li data-r="%s"><a class="ab-ns" href="%s" target="_blank" rel="noopener" '
            'title="%s, Nation Steward of %s"><span class="ab-ns__av" data-i="%s">%s</span>'
            '<span class="ab-ns__t"><b>%s</b><span>%s</span></span></a></li>'
            % (ascii_html(region), ascii_html(url), ascii_html(name), ascii_html(nation), initials(name), img,
               ascii_html(name), ascii_html(nation)))
    return '\n'.join(out)


def guard_scripts(code):
    """Wrap a part's script in <!-- ... //--> when the WordPress formatter could change it (an & after a <),
    so the pasted fallback keeps working (v12.0). The browser runs the wrapped script unchanged."""
    def wrap(m):
        body = m.group(2)
        if '<' not in body or '&' not in body or body.lstrip().startswith('<!--'):
            return m.group(0)
        return '%s<!--%s//-->%s' % (m.group(1), body, m.group(3))
    return re.sub(r'(<script(?![^>]*type="application/(?:ld\+)?json")[^>]*>)(.*?)(</script>)', wrap, code, flags=re.S | re.I)


def part_block(name):
    return guard_scripts(_part_block(name))


def _part_block(name):
    if name == 'home-steps.html':
        return steps_block()
    """A homepage part as this page shows it: the banner dropped, a note naming the file and version."""
    code = (PAGES / name).read_text(encoding='utf-8').strip()
    banner = re.match(r'\s*<!--(.*?)-->', code, re.S)
    ver = re.search(r'\bv(\d+(?:\.\d+)+)\b', banner.group(1)) if banner else None
    body = re.sub(r'^\s*<!--.*?-->\s*', '', code, count=1, flags=re.S)
    return '<!-- part: pages/%s%s -->\n%s' % (name, ' v' + ver.group(1) if ver else '', body)


def steps_block():
    """What we do, without its closing row of the whole logo on a seal: Governance first, just above,
    shows the whole logo on its seal (v12.0, as the homepage does since v12.1)."""
    code = (PAGES / 'home-steps.html').read_text(encoding='utf-8').strip()
    banner = re.match(r'\s*<!--(.*?)-->', code, re.S)
    ver = re.search(r'\bv(\d+(?:\.\d+)+)\b', banner.group(1)) if banner else None
    body = re.sub(r'^\s*<!--.*?-->\s*', '', code, count=1, flags=re.S)
    lines = body.split('\n')
    kept = [ln for ln in lines if '<div class="pnsp-all">' not in ln]
    if len(lines) - len(kept) != 1:
        sys.exit('home-steps.html: expected one closing seal row (<div class="pnsp-all">)')
    return '<!-- part: pages/home-steps.html%s, without its closing seal row -->\n%s' % (
        ' v' + ver.group(1) if ver else '', '\n'.join(kept))


def logo_kit_block():
    return '\n'.join([_part_block('home-logo-kit.html'), _part_block('home-rule.html')])


def put(page, name, body, inline=False):
    pat = re.compile(r'(<!-- GENERATED:%s(?![\w-])[^>]*-->)(.*?)(<!-- /GENERATED:%s -->)'
                     % (re.escape(name), re.escape(name)), re.S)
    if not pat.search(page):
        sys.exit('marker GENERATED:%s not found in %s' % (name, PAGE.name))
    sep = '' if inline else '\n'
    return pat.sub(lambda m: m.group(1) + sep + body + sep + m.group(3), page, count=1)


def main():
    page = PAGE.read_text(encoding='utf-8')
    page = put(page, 'LOGO-KIT', logo_kit_block())
    for block, name in PARTS:
        page = put(page, block, part_block(name))
    counts = platform_counts()
    page = put(page, 'NUMBERS', numbers_block(counts))
    page = put(page, 'PLATFORM', platform_block(counts))
    first = re.search(r'\bid\s*=\s*["\'](pn-[a-z0-9-]+)["\']', page, re.I)
    if not first or first.group(1) != 'pn-about':
        sys.exit('the first pn- id must be pn-about, found %s' % (first.group(1) if first else None))
    bad = [(i, c) for i, c in enumerate(page) if ord(c) > 126]
    if bad:
        sys.exit('non-ASCII characters in the page: %r' % bad[:5])
    live = re.sub(r'<(script|style)\b.*?</\1>', '', page, flags=re.S | re.I)   # ids in scripts and styles do not count
    ids = re.findall(r'\sid\s*=\s*["\']([^"\']+)["\']', live)
    twice = sorted({i for i in ids if ids.count(i) > 1})
    if twice:
        sys.exit('ids used more than once: %s' % ', '.join(twice))
    if re.search(r'pn-seam|#pns-', page):
        sys.exit('a painted seam is left on the page (the gold line, <div class="pn-rule">, replaced them)')
    if re.search(r'(?:class|id)="[^"]*laurel', page, re.I):
        sys.exit('a class or id contains "laurel" (the header replaces such drawings with the cup mark)')
    copy = re.sub(r'<!--.*?-->|<(script|style)\b.*?</\1>', '', page, flags=re.S | re.I)
    if re.search(r'\bStewards?\b', copy):   # SI may be named since 11 Dec 2026 (the Founder: "Use SI everywhere instead of AI")
        sys.exit('the page names a Steward; the About page profiles the Founder alone (16 Nov 2026)')
    PAGE.write_text(page, encoding='utf-8')
    print('pages/about.html v%s,' % VERSION, len(page), 'characters,', len(PARTS), 'homepage parts')


if __name__ == '__main__':
    main()
