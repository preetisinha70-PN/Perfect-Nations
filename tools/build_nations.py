#!/usr/bin/env python3
"""Build every national blueprint page (pages/blueprint-<slug>.html) from one template.

Blueprint v12.0 (10 November 2026). One design for every nation, so a change is made once and reaches all.
v12.0: light reading sections, Earthrise accents (the Steward-General, 10 Nov 2026: "the site is a little dark and
heavy to read; make as many sections as possible the lighter colour, with the Earthrise for the accents"). Colour
only, in the LIGHT block at the end of tools/nation/style.css: the hero (the globe and the nation at a glance) stays
Earthrise; What we do, 01 Assets, 02 Capital, Already working in <Nation>, 03 Solutions, the Letter, Work with us and
the close read on ivory and paper, alternating. Earthrise stays for the accents: the What we do tiles and the seal,
the lead Assets card, the laurels of Capital on an Earthrise disc, the seven stars on an Earthrise panel, the price
of Perfect <Nation>, the Sovereign Mandate, the co-design cards and the playbook Solution. Gold only for button
fills, the logo (always on Earthrise) and money (a deep gold, #8C6A12, on light).
v11.5: three changes for clarity (the Steward-General, 9 Nov 2026). 1. "The register" is "Capital already committed"
wherever a visitor reads it (the label, the hero tile link, the empty state and the Sources); the anchor bp-register
and the data key capital.register are unchanged. 2. "Already working in <Nation>" is its own band directly after
02 Capital (the record, Capital already committed and the Newswire) and before 03 Solutions, no longer inside Work
with us, with one line under its heading: "Independent firms and social enterprises already at work in <Nation>,
highlighted by Perfect Nations. None is a partner of Perfect Nations." Its cards, sources and links are kept.
3. Perfect Nations is "a new-age sovereign advisory firm" (the full line since v14.5),
never a bank; the names of
real banks and their instruments are kept as they are.
v11.4: the Solution Perfect Nations designs for the nation leads its Solutions (the Steward-General, 9 Nov 2026:
"compose solutions that Perfect Nations designs"): its idea, The challenge and What Perfect Nations advises, linked to
State of Nations (#solution-NN). The market deals about the nation follow as Deal Notes (#deal-NN, or their own page),
from "deals" in data/state-of-nations.json and the nation's own file. The playbook brief shows only for a nation
without a designed Solution.
v11.3: the logo in one gold, #E3C258, with nothing dimmed: each What we do tile draws its own part alone, and
the faint cup under the seven stars of Solutions is gone (the Steward-General, 9 Nov 2026).
Also v11.3: fewer words (the Steward-General, 9 Nov 2026: "Fewer words everywhere: one headline and one line per
section across the site, with the detail one click away"). Each section shows an eyebrow, one headline, one line
and then its tiles, cards, figures or stars; further paragraphs and method notes sit behind a native
<details class="bpx-more"><summary>Read more</summary> in the section. The hero and What we do keep one line each;
the register shows four lines (its dates and terms open with the line); the Newswire shows three headlines, then
All news; a Solution shows The challenge and What Perfect Nations advises, and The deal opens on a click (its
label and text unchanged); the terms of the mandates sit behind Read more. Figures and sources are all kept.
v11.2 (the Steward-General, 9 Nov 2026): in What we do, the cup is the symbol for Assets; under the three tiles the
whole logo is a seal as large as the tile symbols, with "The whole logo: a Perfect Nation, where every citizen has
all seven basic standards of living, led by good governance."; in Work with us, Co-design it with us sits on an
ivory panel so the section does not look all alike.
v11.1: What Perfect Nations advises (9 Nov 2026). Each
Solution card reads 01 The challenge, 02 What Perfect Nations advises (the field "advises" of the Solution in
data/state-of-nations.json); the Solution for <Nation> reads 01 The challenge, 02 The deal (the instrument at work
in the nation, or the deal that proved it, with its source), 03 What Perfect Nations advises (the "advises" of the
standard in data/solutions-by-nation.json). The Solutions lead and the empty card say the same.
v11.0: the blueprint follows the new homepage (the Steward-General, 7-8 Nov 2026): Perfect Nations as a
new-age sovereign advisory firm, doing three things in the
order of the logo: 01 Assets (the gold), 02 Capital (the laurels), 03 Solutions (the seven stars, Perfect
Capita, last); the cup (good governance) is referenced in one line, and the whole logo, lit, is a Perfect
Nation. The page reads like the country page of a new-age sovereign advisory firm, in one scroll (as of v11.5):
  the hero (the globe, the nation, what Perfect Nations does for it, and the nation at a glance in sourced
  figures) -> What we do for <Nation> (three tiles drawn from the logo kit, and the seal) -> 01 Assets (five
  typographic cards, no photographs) -> 02 Capital (the record, Capital already committed and the Newswire)
  -> Already working in <Nation> (independent firms and social enterprises, none a partner) -> 03 Solutions
  (the seven stars of the logo in place of the wheel, each with the nation's own figure and source; the
  price of Perfect <Nation> where the data has it; the Solutions) -> the Letter -> Work with us (the
  ReDesign Studio and its three mandates, with Writings, Voices and the Co-designers) ->
  the close (the flag edition) and the Sources. Gold hairlines in place of the painted seams. No composite
  coverage score is shown: each standard keeps its own sourced figure.
v10.2: the second Nation Portrait, the flag edition, closes the page beside "Design Perfect <Nation> with us"
(40 nations; see FLAG_EDITION). It shows once pn-portrait-flag-<slug>.png is in the Media Library.
v10.1: the abbreviation of innovative financing for development is written FfD (8 Nov 2026).

Each page is built from:
  tools/nation/style.css    the design (scoped to the page root #pn-bp-<slug>; written with #R)
  tools/nation/script.js    the live page: reads data/<slug>.json, and near the Solutions
                            data/solutions-by-nation.json and data/state-of-nations.json
  tools/nation/globe.js     the nation globe: a small WebGL Earth with the nation in gold (no globe.gl)
  tools/nation/<slug>.json  the words that belong to the page and not to the data: the Letter, the portrait,
                            the people of the nation, the mandates (audience, and where audited, the Floor), how Perfect Capita is measured,
                            the sources, the Nation Steward photo and the nation's outline
  data/<slug>.json          the Nation Steward's file: the page is built with today's figures, so the page
                            code (the fallback) matches what the live file shows
  data/solutions-by-nation.json, data/state-of-nations.json  (when present) the Solutions
  pages/home-logo-kit.html  the logo in its parts (pnk-*), drawn once in the page
  pages/header.html         the cup of the logo, beside the eyebrow of the hero

Run from the repository root:
  python3 tools/build_nations.py                 build every open blueprint
  python3 tools/build_nations.py kenya ghana     build these only
  python3 tools/build_nations.py --solutions PATH --son PATH   read the Solutions files from elsewhere
Then: python3 tools/check_page.py pages/blueprint-*.html, previews with tools/preview_nations.py, raise each
pn-bp-<slug> version in pages/manifest.json (this script does it with --manifest) and open a pull request
"For approval: 44 blueprints vX.Y, ...". Never edit a built page by hand.
Never put the word "laurel" in a class name or an id: the site header replaces any svg[class*="laurel"] with
the cup mark. The drawing of the laurels is "wreath".

A new nation: write tools/nation/<slug>.json (copy one and change every line), make sure data/<slug>.json exists,
run the build, add pn-bp-<slug> to the manifest.
"""
import argparse
import html
import json
import math
import re
import unicodedata
import sys
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import trusted_sources as TS  # noqa: E402  (24 Dec 2026: no link to a blocked source)
PAGES, DATA, HERE = ROOT / 'pages', ROOT / 'data', ROOT / 'tools' / 'nation'
VERSION = '15.9'  # 15.9: the BASE standards, never seven: "Every BASE standard, with its source" in place of "All seven, with their sources", and the mandate caption "Every BASE standard, every gap closed" (Preeti Sinha, Founder, 5 Dec 2026: "I want to call the standards BASE standards and reduce any emphasis on 7 or seven standards").  # 15.8: 15.8: a Newswire headline in another language shows in English, with the original under it (Preeti Sinha, Founder, 3 Dec 2026)  # 15.7: 03 Perfect Capita, the seven stars, in place of 03 Solutions (Assets. Capital. Perfect Capita.), with BASE, the Basic Standards for Everyone (Preeti Sinha, Founder, 3 Dec 2026: "Anything called solutions as the page should now be called perfect capita")  # 15.6: The Perfect Nations(R) Wire . <Nation> in place of The <Nation> Newswire (Preeti Sinha, Founder, 3 Dec 2026: 'Everywhere call tge wire or newswire or capital wire or solutions wire as the Perfect Nations (R) Wire')  # 15.5: What we do: "Perfect Nations is a development finance platform." (Preeti Sinha, Founder, 2 Dec 2026: "development finance platform across, like PitchBook")
# 15.4: Perfect Nations Intelligence: the seal of the logo in place of the Nation Steward card; the Newswire carries each deal's Deal Note and marks every outside link External article (Preeti Sinha, Founder, 30 Nov 2026)  # The close in two rows: the Studio and Write to us; then the previous and next nations and All 195 nations (Preeti Sinha, Founder, 24 Nov 2026)
# 15.2: the three mandates: See the gap. Build one solution. Close every gap. (Preeti Sinha, Founder, 24 Nov 2026)
# 15.1: Now possible with Perfect Nations Intelligence; our AI is called Perfect Nations Intelligence; other people's programmes keep their own word (Preeti Sinha, Founder, 24 Nov 2026)
# 15.0: the stars fill with gold to each standard's coverage; the furthest still pulses (Preeti Sinha, Founder, 24 Nov 2026)
# 14.8: the October pictures switched on for the first 44 blueprints (Preeti Sinha, 21 Nov 2026)
# 14.7.1: the pictures carry no AI illustration mark (Preeti Sinha, 21 Nov 2026)
# 14.7: picture cards for the assets, switched on per nation by assets.pictures (Austria first; Preeti Sinha, 21 Nov 2026)
# 14.6: Previous and next blueprint, A to Z, above All 195 nations (Preeti Sinha, 21 Nov 2026)
# 14.5: What we do: the firm line ends at "a new-age sovereign advisory firm." (Preeti Sinha, 21 Nov 2026)
# 14.4: Already working in: the line "None is a partner of Perfect Nations." is removed (Preeti Sinha, 21 Nov 2026)
# 14.3: page-level corrections from the Nation Stewards' weekly reviews (17 Nov 2026)
# 14.2: the cup: every sovereign asset, valued; What we do compressed on laptops and phones (the Steward-General, 16 Nov 2026)
# 14.1: the Nation Steward card is back above the Newswire's news, as before v14.0 (Preeti Sinha, 16 Nov 2026, evening)
# 14.0: no Steward named and no super intelligence on any blueprint (Preeti Sinha, 16 Nov 2026)
# 13.17: Estonia, Portugal and the Dominican Republic portraits; Finland's upright portrait (16 Nov 2026)
# 13.16: seven more portraits; Kenya, Ghana and South Africa from pn-hog uploads (16 Nov 2026)
# 13.3: the head of state's portrait is larger (88 px laptops, 72 px phones), and the National Day mirrors it: an 88 px gold date tile at the far right, its name the same size as the head of state's (the Steward-General, 15 Nov 2026)
# 13.2: a slim band under the hero: the head of state and the National Day, from data/nation-protocol.json (the Steward-General, 15 Nov 2026)
# 13.1: the Solution card reads "18.6% of people" and "the United Kingdom" (the Steward-General, 15 Nov 2026)
# 13.0: three more Solutions for every nation from data/more-solutions.json, one each from development banks, private investors and corporate partners, named on each card (the Steward-General, 15 Nov 2026)
# 12.9: three more Solutions for the nation, stacked beside its lead Solution: title, challenge, advice and Discuss this Solution (the Steward-General, 14 Nov 2026)
# v12.8: every email from a blueprint goes to contact@perfectnations.com, in place of the .org address (the Steward-General, 12 Nov 2026)
# v12.7: a nation may name its own statistics office as the population source (pop_source in its page words); first, Cuba, re-measured on the delivery test (the Steward-General, 12 Nov 2026)
# v12.6: portraits for the 151 Nation Stewards who showed initials, generated in the Media Library in the house style (the Steward-General, 12 Nov 2026)
# v12.5: the globe turns like the real Earth, west to east (continents drift left to right), one turn every 90 seconds, as on the homepage (the Steward-General, 12 Nov 2026)
# v12.4: Voices of Perfect Nations: great local leaders, honest, dedicated and committed to basic standards of living for every citizen (the Steward-General, 11 Nov 2026)
# v12.3: the first edition of a new blueprint: the Letter stands alone until its portrait is painted, the Steward's initials until the photo; new nations join the manifest (10 Nov 2026)
# v12.2: the page scripts are written so the WordPress formatter leaves them alone: the moving globe starts on every blueprint, Mexico included (10 Nov 2026)
# v12.1: the Earth picture of the globe comes from the repository (jsDelivr, then GitHub), then the Media Library (10 Nov 2026)
# v12.0: light reading sections, Earthrise accents (the Steward-General, 10 Nov 2026)
# v11.9: Discuss this Solution on every designed Solution; Plan a Blueprint Lab opens The Blueprint Lab, ?about=lab (the Steward-General, 10 Nov 2026)
# v11.8: the globe with the nation in gold is drawn into the page, so the map shows on every phone even when the Earth picture or WebGL cannot (10 Nov 2026)
# v11.7: the letterhead carries the registered mark, Perfect Nations&#174; (10 Nov 2026)
# v11.6: the close button of every pop-up is one design: a gold X drawn as two strokes, centred in a circle (the Steward-General, 9 Nov 2026)
# The Earth picture of the globe (NASA Blue Marble), in this order: jsDelivr and GitHub, which both answer with
# Access-Control-Allow-Origin *, so a browser may paint the picture on the moving globe; then the Media Library copy.
# Checked live on 10 Nov 2026 in a real Chrome window: all three answer with Access-Control-Allow-Origin * and can be
# painted on the globe. (The v12.1 belief that the Media Library copy could not was wrong: the gold map alone came
# from the WordPress formatter breaking the page scripts, fixed in v12.2 by wp_script().)
# The files are assets/globe/earth-1536.jpg and earth-1024.jpg in this repository.
_GH = 'preetisinha70-PN/perfect-nations'
EARTH = {'lg': ['https://cdn.jsdelivr.net/gh/%s@main/assets/globe/earth-1536.jpg' % _GH,
                'https://raw.githubusercontent.com/%s/main/assets/globe/earth-1536.jpg' % _GH,
                'https://perfectnations.com/wp-content/uploads/2026/10/pn-globe-earth-day-1536x768.jpg'],
         'sm': ['https://cdn.jsdelivr.net/gh/%s@main/assets/globe/earth-1024.jpg' % _GH,
                'https://raw.githubusercontent.com/%s/main/assets/globe/earth-1024.jpg' % _GH,
                'https://perfectnations.com/wp-content/uploads/2026/10/pn-globe-earth-day-1024x512.jpg']}
ORDER = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihoods']
COLOURS = ['#8A5A12', '#0E5A80', '#9A3E22', '#C08A12', '#1F4C96', '#167A5F', '#2F5A2A']
CAT = {'govt': 'Government', 'humanitarian': 'Humanitarian', 'multi': 'Multilateral', 'regional': 'Regional',
       'bilat': 'Bilateral', 'private': 'Private', 'impact': 'Impact'}
MONEY = re.compile(r'^(?:[A-Z]{0,3}\$|€|£|₹|₦|~?\$|(?:USD|EUR|KSh|Sh|GHS|ZAR|FCFA|CFA|MAD|EGP|ETB|NGN|PKR|BDT|INR|IDR|PHP|VND|LKR|MXN|COP|JOD|FJD|UAH|BBD|BWP|AOA|MZN|TZS|UGX|RWF|ZMW|MWK|NAD|SZL|LSL|SOS|SSP|CDF|BIF|MGA|XAF|XOF|JMD|BRL|R)\s?\d)')
# v15.2: the three mandates (Preeti Sinha, Founder, 24 Nov 2026; Project doc claude/three-mandates.md).
# Each mandate has its own outcome, and each prepares the next: See the gap. Build one solution. Close every gap.
# Replaces "One mission, three depths" (the same four moves at three depths, shown as depth dots).
# (step, kicker, duration, name, you leave with, button, contact intent)
MANDATES = [
    ('01 See', 'See the gap', '3 hours', 'The Nation Briefing', 'The gap sized and the blueprint sketched',
     'Request a Nation Briefing', 'briefing'),
    ('02 Build', 'Build one solution', '3 days %s &#183; term sheet in 6 weeks', 'The Blueprint Lab',
     'One instrument at term sheet, with partners named', 'Plan a Blueprint Lab', 'lab'),
    ('03 Close', 'Close every gap', 'End to end &#183; led by the President and CEO', 'The Sovereign Mandate',
     'The sovereign blueprint: every gap with its instrument, price and date', 'Discuss a Sovereign Mandate', 'commission'),
]
NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
# The stars of the logo, left to right, as the homepage draws them (home-perfect-capita.html v6.1):
# (index in ORDER, star of the logo kit, centre x, centre y, the crown). Food is the larger centre star.
STARS = [(1, 's0', 69.5, 171.2, False), (2, 's1', 138.3, 114.2, False), (3, 's2', 219.7, 77.2, False),
         (0, 's3', 319.6, 75.9, True), (4, 's4', 420.2, 77.2, False), (5, 's5', 501.6, 114.2, False),
         (6, 's6', 570.6, 171.2, False)]
STAR_T = 'translate(43.0 30.0) scale(1.85) translate(-105.9 -19.8)'


def plain(s):
    return '' if s is None else str(s)


def ent(s):
    """Plain text to HTML: escaped, every non-ASCII character as an entity, so the page stays ASCII."""
    return html.escape(plain(s), quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def curl(s):
    """A headline as its source wrote it, with curly quotation marks, as the site copy requires (v12.5)."""
    s = plain(s)
    s = re.sub(r"(?<=[\w.,!?;:)\]])'", '\u2019', s)
    s = s.replace("'", '\u2018')
    s = re.sub(r'(^|[\s(\[])"', '\\1\u201c', s)
    return s.replace('"', '\u201d')


def raw(s):
    """HTML kept from a page (already escaped): non-ASCII characters as entities."""
    return plain(s).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def https(u, allow_mail=False):
    u = plain(u)
    if allow_mail and re.match(r'^mailto:[^\s"\'<>]+$', u):
        return u
    if not re.match(r'^https://[^\s"\'<>()\\]+$', u):
        raise ValueError('not an https link without quotes, brackets or spaces: %r' % u)
    return u


def ok_https(u):
    return bool(re.match(r'^https://[^\s"\'<>()\\]+$', plain(u)))


def money(v, m):
    return '<span class="bpx-money">%s</span>' % ent(v) if m else ent(v)


def js_str(o):
    """JSON for a script block, ASCII only and safe inside <script>."""
    s = json.dumps(o, ensure_ascii=True, separators=(',', ':'))
    return s.replace('</', '<\\/')


def wp_script(js):
    """v12.2: an inline script the WordPress formatter leaves alone.
    A blueprint placed in a WordPress (block editor) page goes through wptexturize, which reads anything from a
    < to the next > as a tag and rewrites each & in it as &#038;. Inside a script that turns `m.x<1.&&m.y>0.`
    into `m.x<1.&#038;&#038;m.y>0.`: a syntax error, so on Mexico (10 Nov 2026) neither script ran and the globe
    stayed on the drawn gold map. Elementor pages (Kenya) skip the formatter, which is why only some nations broke.
    wptexturize skips HTML comments, so the script is written as one: <!-- opens a one-line comment in a
    classic script, and //--> closes it. The script must not hold -->, <!-- or <script, which would end the
    comment early or change how the browser reads the closing tag."""
    low = js.lower()
    for bad in ('-->', '<!--', '<script', '</script'):
        if bad in low:
            sys.exit('a blueprint script holds %r, which the WordPress-safe wrapper cannot carry' % bad)
    return '<script>\n<!--\n%s\n//-->\n</script>' % js


def mailto(subject, body=None):
    q = 'subject=' + urllib.parse.quote(subject, safe='')
    if body:
        q += '&body=' + urllib.parse.quote(body, safe='')
    return 'mailto:contact@perfectnations.com?' + q


def short_date(iso):
    try:
        d = datetime.strptime(iso, '%Y-%m-%d')
        return '%d %s %d' % (d.day, d.strftime('%b'), d.year)
    except (TypeError, ValueError):
        return plain(iso)


def long_date(iso):
    try:
        d = datetime.strptime(iso, '%Y-%m-%d')
        return '%d %s %d' % (d.day, d.strftime('%B'), d.year)
    except (TypeError, ValueError):
        return plain(iso)


MEDIA = {}


def srcset(url, widths):
    """The srcset of smaller copies that exist in the Media Library (tools/nation/media.json) and keep the
    picture's shape (a square crop never stands in for a portrait), or '' when none is known."""
    m = re.search(r'-(\d+)x(\d+)\.\w+$', url)
    cands = MEDIA.get(url) or []
    if not cands:
        return ''
    if m:
        ratio = int(m.group(2)) / int(m.group(1))
    else:
        big = [c for c in cands if re.search(r'-(\d+)x(\d+)\.\w+$', c[1])]
        if not big:
            return ''
        bm = re.search(r'-(\d+)x(\d+)\.\w+$', big[-1][1])
        ratio = int(bm.group(2)) / int(bm.group(1))
    out = []
    for w, u in cands:
        cm = re.search(r'-(\d+)x(\d+)\.\w+$', u)
        if w in widths and cm and abs(int(cm.group(2)) / int(cm.group(1)) - ratio) < 0.02:
            out.append('%s %dw' % (u, w))
    return ', '.join(out) if len(out) > 1 else ''


def img_attrs(url, widths, sizes):
    ss = srcset(url, widths)
    return ' srcset="%s" sizes="%s"' % (ent(ss), sizes) if ss else ''


def cup():
    src = (PAGES / 'header.html').read_text(encoding='utf-8')
    m = re.search(r'<svg[^>]*data-pn-cup="1"[^>]*>.*?</svg>', src, re.S)
    if not m:
        sys.exit('the cup icon was not found in pages/header.html')
    svg = re.sub(r'\sclass="[^"]*"', '', m.group(0), count=1)
    return re.sub(r'\sid="[^"]*"', '', svg)


def kit():
    """The logo kit of the homepage (pnk-cl, pnk-cc, pnk-lc, pnk-s0..pnk-s6, pnk-gold), drawn once in the page."""
    src = (PAGES / 'home-logo-kit.html').read_text(encoding='utf-8')
    m = re.search(r'<svg class="pnk-kit".*?</svg>', src, re.S)
    if not m or 'laurel' in m.group(0).lower():
        sys.exit('the logo kit was not found in pages/home-logo-kit.html')
    return m.group(0)


# ---------------------------------------------------------------- the logo, part by part

def _stars(cls=''):
    return ''.join('<use%s href="#pnk-s%d"/>' % (cls, i) for i in range(7))


# v11.3: the logo in one gold (#E3C258, pnk-gold in the logo kit) and nothing dimmed: each tile draws its own part
# alone, framed to fit (the cup, the laurels, the stars), as What we do does on the homepage and About.
ART = {
    'cup': '<svg class="bpx-art bpx-art--cup" viewBox="82.5 153 346 346" aria-hidden="true" focusable="false">'
           '<g class="lit"><use href="#pnk-cl" clip-path="url(#pnk-cc)"/></g></svg>',
    'wreath': '<svg class="bpx-art bpx-art--wreath" viewBox="10 63.75 491 491" aria-hidden="true" focusable="false">'
              '<g class="lit"><use href="#pnk-cl" clip-path="url(#pnk-lc)"/></g></svg>',
    'stars': '<svg class="bpx-art bpx-art--stars" viewBox="96 -45 320 220" aria-hidden="true" focusable="false">'
             '<g class="lit">%s</g></svg>' % _stars(),
}
SEAL = ('<svg class="bpx-seal" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><circle class="disc" cx="256" cy="256" r="252"/>'
        '<circle class="rim" cx="256" cy="256" r="236"/><g transform="translate(256 262) scale(.7) translate(-256 -256)">'
        '<use href="#pnk-cl"/>%s</g></svg>' % _stars())


def more(inner, about, cls=''):
    """One click away (v11.3): a native disclosure. The summary reads Read more; its accessible name says what opens."""
    return ('<details class="bpx-more%s"><summary aria-label="Read more: %s">Read more</summary><div class="bpx-more__b">%s</div></details>'
            % ((' ' + cls) if cls else '', ent(about), inner))


def first_sentence(s):
    """The first sentence of a text, and the rest (or ''), split only where a full stop is followed by a capital."""
    t = plain(s).strip()
    m = re.search('(?<=[.!?])\\s+(?=[A-Z\u201c\u2026"])', t)
    return (t[:m.start()], t[m.end():]) if m else (t, '')


def chip(n, label):
    return ('<a class="bpx-ch" href="#bp-do" aria-label="Step %s of 03, %s. Back to What we do">%s</a>' % (n, label, n))


def step_eb(n, verb, part, name):
    return '<p class="bpx-eb bpx-eb--step">%s<span><b>%s</b> &#183; %s &#183; %s</span></p>' % (chip(n, verb), verb, part, name)


# v15.7 and v16.9 (Preeti Sinha, Founder, 3 Dec 2026): "Anything called solutions as the page should now be called
# perfect capita. So here number 3 should be perfect capita, the 7 stars. And add the terminology on BASE, B-A-S-E, as
# the basic standards for everyone." The Solutions themselves (the ideas for each nation) keep their name.
BASE_LINE = ('<p class="bpf-base"><b>BASE</b><span>Basic Standards for Everyone: food, water, shelter, energy, education, '
             'health and livelihood.</span></p>')


def step_pc():
    return '<p class="bpx-eb bpx-eb--step">%s<span><b>Perfect Capita</b> &#183; The BASE standards</span></p>' % chip('03', 'Perfect Capita')


# ---------------------------------------------------------------- the BASE standards

def num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v <= 100


def fmt(v):
    r = round(v * 10) / 10
    return str(int(r)) if r == int(r) else str(r)


def lab(n):
    return 'Livelihood' if n == 'Livelihoods' else n


def pop_fmt(n):
    if not isinstance(n, (int, float)) or isinstance(n, bool) or n <= 0:
        return ''
    if n < 1e6:
        return '{:,}'.format(int(round(n)))
    if n < 1e9:
        return '%.1fm' % (n / 1e6)
    return '%.2fbn' % (n / 1e9)


def standards(d):
    """The BASE standards and the one furthest from reach: the Nation Steward's set_by when it names one
    of the seven, otherwise the lowest figure. No composite score is computed or shown."""
    g = {x['name']: x for x in d.get('guarantees') or [] if x.get('name') in ORDER}
    if len(g) != 7:
        sys.exit('%s: the file does not hold the BASE standards' % d.get('nation'))
    scored = [n for n in ORDER if num(g[n].get('value'))]
    cov = d.get('coverage') or {}
    set_by = cov.get('set_by')
    set_by = 'Livelihoods' if set_by == 'Livelihood' else set_by
    if set_by in g:
        bind = set_by
    else:
        bind = min(scored, key=lambda n: g[n]['value']) if scored else None
    return g, bind


def shown(x):
    """The figure of one standard as HTML: the Nation Steward's display, else the value, else a dash."""
    if plain(x.get('display')):
        return ent(x['display'])
    return fmt(x['value']) if num(x.get('value')) else '&#8211;'


def star_value(x):
    """The figure on a star: a word longer than seven letters (for example 'Not measured') becomes a dash on
    the star, and stays in full in the card beneath and in the list of the seven figures."""
    t = shown_text(x)
    return shown(x) if len(t) <= 7 else '&#8211;'


def shown_text(x):
    return plain(x.get('display')) or (fmt(x['value']) if num(x.get('value')) else '\u2013')


def gap_label(text, gap):
    t = plain(text).strip()
    t = t.split(':')[0] if ':' in t else re.split(r'(?<=\.)\s', t)[0]
    t = t.rstrip('.').strip()
    if t.startswith('Of ') and re.search(r'(%|in \d+)$', plain(gap)):
        t = 'of ' + t[3:]
    return t


def pop_source(p):
    # a nation whose own statistics office is the population of record names it in its page words (Cuba, 12 Nov 2026)
    if plain(p.get('pop_source')):
        return plain(p['pop_source'])
    m = re.search(r'population,? (\d{4})', plain((p.get('sources') or [''])[0]))
    return 'World Bank, %s' % m.group(1) if m else 'World Bank'


def price_ok(cov):
    return bool(re.match(r'^\$[0-9][0-9.,]*(bn|m|B|M)?$', plain(cov.get('price')))) and bool(re.match(r'^\$[0-9][0-9,]*$', plain(cov.get('perfect_capita'))))


# ---------------------------------------------------------------- the sections


# ---------------------------------------------------------------- the globe drawn into the page (v11.8)
GLOBE_DIST, GLOBE_RAD = 2.25, 0.47   # the camera of tools/nation/globe.js: 2.25 radii out, the sphere 0.47 of the box


def globe_svg(slug, gl):
    """The nation in gold on the globe, drawn at build time as SVG with the camera of globe.js at its first frame
    (centred on the nation, tilted to 0.82 of its latitude). It is in the page before any script or picture, so
    the map is always there: on a slow phone, when the Earth picture cannot load, or without WebGL. The moving
    Earth fades in over it when it is ready. A small nation (or one with no outline) also gets the gold marker."""
    D2R = math.pi / 180
    lat0, lng0 = float(gl['lat']), float(gl['lng'])
    lon, lat = lng0 * D2R, lat0 * D2R * 0.82
    cp, sp, cl, sl = math.cos(lon), math.sin(lon), math.cos(lat), math.sin(lat)
    m = [cp, -sp * sl, sp * cl, 0, cl, sl, -sp, -cp * sl, cp * cl]
    R = 1000 * GLOBE_RAD
    F = R * math.sqrt(GLOBE_DIST * GLOBE_DIST - 1)

    def proj(lo, la):
        a, b = la * D2R, lo * D2R
        w = (math.cos(a) * math.sin(b), math.sin(a), math.cos(a) * math.cos(b))
        nx = m[0] * w[0] + m[3] * w[1] + m[6] * w[2]
        ny = m[1] * w[0] + m[4] * w[1] + m[7] * w[2]
        nz = m[2] * w[0] + m[5] * w[1] + m[8] * w[2]
        if nz > 1 / GLOBE_DIST:
            x, y = F * nx / (GLOBE_DIST - nz), F * ny / (GLOBE_DIST - nz)
            return 500 + x, 500 - y, True
        h = math.hypot(nx, ny) or 1.0
        return 500 + R * nx / h, 500 - R * ny / h, False

    def fmt(v):
        return ('%.1f' % v).rstrip('0').rstrip('.')

    # the nation, and the box the WebGL mask uses (the same test decides the marker)
    land, n, x0, x1, y0, y1 = [], 0, 1e9, -1e9, 1e9, -1e9
    for g in gl.get('outline') or []:
        polys = g['coordinates'] if g.get('type') == 'MultiPolygon' else [g['coordinates']]
        for rings in polys:
            for ring in rings:
                pts = [proj(pt[0], pt[1]) for pt in ring]
                for pt in ring:
                    x = (pt[0] - lng0 + 540) % 360 - 180
                    n += 1
                    x0, x1, y0, y1 = min(x0, x), max(x1, x), min(y0, pt[1]), max(y1, pt[1])
                if len(pts) < 3 or not any(v for _, _, v in pts):
                    continue
                land.append('M' + 'L'.join('%s %s' % (fmt(a), fmt(b)) for a, b, _ in pts) + 'Z')
    small = True
    if n:
        mx, my = max(0.8, (x1 - x0) * 0.08), max(0.8, (y1 - y0) * 0.08)
        small = (x1 - x0 + 2 * mx) * (y1 - y0 + 2 * my) < 40

    # a faint graticule, every 30 degrees, drawn only on the near side
    grat = []
    lines = [[(lo, la) for la in range(-80, 81, 4)] for lo in range(-180, 180, 30)]
    lines += [[(lo, la) for lo in range(-180, 181, 4)] for la in (-60, -30, 0, 30, 60)]
    for line in lines:
        seg = []
        for lo, la in line:
            x, y, vis = proj(lo, la)
            if vis:
                seg.append('%s %s' % (fmt(x), fmt(y)))
            elif seg:
                if len(seg) > 1:
                    grat.append('M' + 'L'.join(seg))
                seg = []
        if len(seg) > 1:
            grat.append('M' + 'L'.join(seg))

    mark = ''
    if small:
        x, y, _ = proj(lng0, lat0)
        mark = ('<circle cx="%s" cy="%s" r="30" fill="#E3C258" fill-opacity=".25"/>'
                '<circle cx="%s" cy="%s" r="15" fill="#E3C258" stroke="#FFF2B2" stroke-width="3"/>') % (fmt(x), fmt(y), fmt(x), fmt(y))
    k = 'bpg-' + slug
    return (
        '<svg class="bpx-globe__sky" viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">'
        '<defs><radialGradient id="%(k)s-sea" cx="36%%" cy="30%%" r="70%%"><stop offset="0" stop-color="#3E8FB0"/>'
        '<stop offset=".42" stop-color="#145E7A"/><stop offset=".78" stop-color="#0B3D45"/><stop offset="1" stop-color="#072A30"/></radialGradient>'
        '<radialGradient id="%(k)s-halo"><stop offset=".86" stop-color="#5DB5E8" stop-opacity=".24"/><stop offset="1" stop-color="#5DB5E8" stop-opacity="0"/></radialGradient></defs>'
        '<circle cx="500" cy="500" r="545" fill="url(#%(k)s-halo)"/>'
        '<circle cx="500" cy="500" r="%(r)s" fill="url(#%(k)s-sea)" stroke="#BFE3FF" stroke-opacity=".22" stroke-width="2"/>'
        '<path d="%(grat)s" fill="none" stroke="#E3C258" stroke-opacity=".16" stroke-width="1.5"/>'
        '%(land)s%(mark)s</svg>'
    ) % {'k': k, 'r': fmt(R), 'grat': ''.join(grat),
         'land': ('<path d="%s" fill="#EBBE4E" fill-rule="evenodd" stroke="#FFF2B2" stroke-width="2.5" stroke-linejoin="round"/>' % ''.join(land)) if land else '',
         'mark': mark}

def hero(d, p):
    h = d.get('hero') or {}
    name = d['nation']
    cov = d.get('coverage') or {}
    g, bind = standards(d)
    cells = []
    pop = pop_fmt(d.get('population'))
    if pop:
        cells.append('<li data-k="pop"><b>%s</b><span>People</span><small>%s</small></li>' % (pop, ent(pop_source(p))))
    if bind and cov.get('gap'):
        x = g[bind]
        src = ('<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(x['url'])), ent(x.get('source') or 'Source'))
               if ok_https(x.get('url')) else '<small>%s</small>' % ent(x.get('source') or ''))
        cells.append('<li data-k="gap" class="is-gap"><em>Furthest from reach &#183; <i>%s</i></em><b>%s</b><span>%s</span>%s</li>'
                     % (lab(bind), ent(cov['gap']), ent(gap_label(cov.get('gap_text'), cov['gap'])), src))
    if price_ok(cov):
        cells.append('<li data-k="price"><b class="bpx-money">%s</b><span>The price of Perfect %s, a year</span>'
                     '<a href="#bp-pc">Perfect Nations estimate</a></li>' % (ent(cov['price']), ent(name)))
    nreg = len([x for x in (d.get('capital') or {}).get('register') or [] if x.get('name') and x.get('cat') and x.get('url')])
    if nreg:
        cells.append('<li data-k="reg"><b>%d</b><span>%s on record</span><a href="#bp-register">Capital already committed</a></li>'
                     % (nreg, 'Instrument or investment' if nreg == 1 else 'Instruments and investments'))
    long_name = ' is-long' if len(name) > 11 else ''
    return (
        '<section class="bpx-band bpx-er bpx-hero" aria-labelledby="bp-h1"><div class="bpx-in bpx-hero__grid">'
        '<div class="bpx-hero__head"><div class="bpx-kick"><span class="bpx-cup">%s</span><p class="bpx-eb">%s</p></div>'
        '<h1 class="bpx-h1%s" id="bp-h1">%s</h1><p class="bpx-hero__nation">%s</p>'
        '<p class="bpx-lead">Perfect Nations values what %s owns and raises capital against it, through <b>innovative financing for development (FfD)</b>.</p></div>'
        '<div class="bpx-globe-cell"><div class="bpx-globe" id="%s-globe" role="img" aria-label="%s, in gold on the globe">'
        '%s<canvas class="bpx-globe__still"></canvas><canvas class="bpx-globe__gl"></canvas></div></div>'
        '<div class="bpx-glance"><p class="bpx-k">%s at a glance</p><ul class="bpx-stats" data-n="%d">%s</ul></div>'
        '<div class="bpx-btns bpx-hero__ctas"><a class="bpx-btn" href="#bp-studio">Work with us</a>'
        '<a class="bpx-btn bpx-btn--line" href="#bp-letter">Read the Letter to %s</a>%s</div>'
        '</div></section>'
        % (cup(), ent(p['eyebrow']), long_name, ent(name), ent(h.get('lead', '')), ent(name), p['slug'], ent(name),
           globe_svg(p['slug'], p['globe']), ent(name), len(cells), ''.join(cells), ent(name),
           # v15.5.1: the United States opens Perfect States, a blueprint for each American state (Preeti Sinha, 2 Dec 2026)
           # v15.5.2: Perfect States has its own website, perfectstates.com (2 Dec 2026)
           '<a class="bpx-btn bpx-btn--line" href="https://perfectstates.com/">Perfect States: the 50 states</a>'
           if p['slug'] == 'united-states' else ''))


def perfect_states(slug, rid):
    """v15.5.2 (2 Dec 2026), the United States only: the Perfect States panel under the hero, the website of the 50 states
    (tools/us_extras.py, blueprint_panel). Preeti Sinha, Founder: "on the blueprint for the USA, add a bold dialog
    box about the Perfect States website". Returns (html, css), both empty for every other nation."""
    if slug != 'united-states':
        return '', ''
    sys.path.insert(0, str(ROOT / 'tools'))
    import us_extras
    man = json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))
    return us_extras.blueprint_panel(rid, man.get('pages', {}))


PROTOCOL_FILE = ROOT / 'data' / 'nation-protocol.json'
_PROTOCOL = []
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']


def protocol(slug):
    """data/nation-protocol.json, read once per build."""
    if not _PROTOCOL:
        _PROTOCOL.append(json.loads(PROTOCOL_FILE.read_text(encoding='utf-8')).get('nations', {}) if PROTOCOL_FILE.exists() else {})
    return _PROTOCOL[0].get(slug) or {}


# v16.26: the cautious register (Preeti Sinha, President and CEO, 19 Dec 2026: "the language on these blueprints and
# deals should not be overly complimentary. There should be a cautious tone"; tone guide approved the same evening).
# data/caution.json lists the 71 nations: register governance (not freely elected or not accountable) or crisis (an
# elected government in war or emergency). For governance nations the page names no ruler, greets no National Day,
# offers the mandates to partners and investors, never the government (none at all under comprehensive US sanctions),
# offers a pen name and says no government has confirmed the estimate.
CAUTION_FILE = ROOT / 'data' / 'caution.json'
_CAUTION = []


def caution(key):
    """The nation's entry in data/caution.json, by slug or by name; {} when it is not listed."""
    if not _CAUTION:
        _CAUTION.append(json.loads(CAUTION_FILE.read_text(encoding='utf-8')).get('nations', {}) if CAUTION_FILE.exists() else {})
    c = _CAUTION[0]
    return c.get(key) or next((v for v in c.values() if v.get('nation') == key), {})


def governed(key):
    """True for a nation in the governance register of the cautious tone."""
    return caution(key).get('register') == 'governance'


def sanctioned(key):
    """True where the government is under comprehensive US sanctions: no advisory mandates at all."""
    return caution(key).get('us_sanctions') == 'comprehensive'


# v13.5: words that are not part of a person's own name are left out of the initials
NOT_NAME = {'The', 'King', 'Queen', 'Pope', 'Sultan', 'Sheikh', 'Prince', 'Princess', 'Emperor', 'General', 'Captain',
            'Colonel', 'Marshal', 'Ratu', 'Lord', 'Al', 'Jr', 'Sr'}


def initials(name):
    """The first letters of the first and last words of a name: no Roman numerals (Charles III is C), no particles
    (bin, da, de, van) and no honorifics."""
    w = [x.strip('.,') for x in re.split(r'[\s-]+', plain(name))]
    w = [x for x in w if x and x[0].isalpha() and x[0].isupper() and x not in NOT_NAME and not re.fullmatch(r'[IVXLC]+', x)]
    return (w[0][0] + (w[-1][0] if len(w) > 1 else '')).upper() if w else ''


def protocol_band(d, slug, mid=''):
    """v13.2 (the Steward-General, 15 Nov 2026): a slim band under the hero. One person only, the head of state (with
    the official portrait once the Steward-General supplies one, else the initials), and the National Day with a live
    count of the days to it. The name and the date link to their primary source. The Blueprints Steward checks the
    head of state once a month, and again 15 days before the National Day, and updates data/nation-protocol.json, and
    this band, when the head of state changes."""
    pr = protocol(slug)
    nd = pr.get('national_day') or {}
    # v13.7 (the Steward-General, 15 Nov 2026): the band shows the nation's elected leader. Where the head of state is a
    # monarch or a ceremonial president and a prime minister runs the government, `leader` names the prime minister;
    # elsewhere the head of state is the leader. Rulers who are not elected stay as they are.
    # v13.9: every nation keeps two records, head_of_state and head_of_government; `band` names the office shown here
    shown = pr.get('band') if pr.get('band') in ('head_of_state', 'head_of_government') else 'head_of_state'
    hs = pr.get(shown) or {}
    if hs.get('same_as_head_of_state'):
        hs = pr.get('head_of_state') or {}
    if not (nd.get('month') and nd.get('day')):
        return ''
    # v13.5: where no single head of state can be named from a primary source, the band shows the National Day only
    solo = not (hs.get('name') and hs.get('title'))
    # v16.26: the cautious register shows the date only, as a plain line: no ruler, no photograph, no greeting
    quiet = governed(slug)
    if quiet:
        solo = True
    def who(x):
        src = x.get('source') or {}
        nm = ent(x['name'])
        if ok_https(src.get('url')):
            nm = '<a href="%s" target="_blank" rel="noopener noreferrer" title="Source: %s">%s</a>' % (ent(https(src['url'])), ent(src.get('label') or 'Source'), nm)
        pic = x.get('portrait') or ''
        two = [n for n in (x.get('names') or []) if n][:2]
        credit = ''
        if ok_https(pic):
            # v13.6: an official portrait supplied by the Steward-General, with its credit (and licence) under the name
            focus = x.get('portrait_focus') or ''
            style = (' style="object-position:%s"' % ent(focus)) if re.fullmatch(r'\d{1,3}% \d{1,3}%', focus) else ''
            # v13.14: the initials sit under the photo; if the file cannot be loaded (renamed or removed in the Media
            # Library), the photo and its credit step aside and the initials show, never a broken image
            face = ('<span class="bpx-nd__ph"><i class="bpx-nd__in" aria-hidden="true">%s</i><img src="%s" alt="%s" width="88" height="88" loading="lazy" decoding="async"%s'
                    ' onerror="var p=this.closest(\'.bpx-nd__p\');if(p)p.classList.add(\'is-nophoto\');this.remove()"></span>') % (
                ent(initials(x['name'])), ent(https(pic)), ent(x['name']), style)
            if x.get('portrait_credit'):
                lic = x.get('portrait_licence') or {}
                credit = '<em class="bpx-nd__cr">Photo: %s%s</em>' % (ent(x['portrait_credit']), (
                    ' (<a href="%s" target="_blank" rel="noopener noreferrer license">%s</a>)' % (ent(https(lic['url'])), ent(lic.get('label') or 'licence'))
                    if ok_https(lic.get('url')) else (' (%s)' % ent(lic['label']) if lic.get('label') else '')))
        elif len(two) == 2:
            # v13.5: joint heads of state (Andorra, Nicaragua) share one medallion, one pair of initials each
            face = '<span class="bpx-nd__ph bpx-nd__ph--two" aria-hidden="true"><i>%s</i><i>%s</i></span>' % (ent(initials(two[0])), ent(initials(two[1])))
        else:
            face = '<span class="bpx-nd__ph" aria-hidden="true">%s</span>' % ent(initials(x['name']))
        return '<div class="bpx-nd__p">%s<span><small>%s</small><b>%s</b>%s</span></div>' % (face, ent(x['title']), nm, credit)
    cells = [] if solo else [who(hs)]
    src = nd.get('source') or {}
    day = '%d %s' % (nd['day'], MONTH[nd['month'] - 1])
    when = ('<a href="%s" target="_blank" rel="noopener noreferrer" title="Source: %s">%s</a>' % (ent(https(src['url'])), ent(src.get('label') or 'Source'), ent(day))
            if ok_https(src.get('url')) else ent(day))
    label = ent(nd.get('name_en') or 'National Day')
    local = (' &#183; <span%s>%s</span>' % ((' lang="%s"' % ent(nd['lang'])) if nd.get('lang') else '', ent(nd['name']))) if nd.get('name') and nd.get('name') != nd.get('name_en') else ''
    return ('<section class="bpx-nd%s" id="bp-nd" aria-label="%s: %s" data-m="%d" data-d="%d" data-greet="%s">'
            '<div class="bpx-in">%s%s<div class="bpx-nd__d"><span class="bpx-nd__cal" aria-hidden="true"><b>%d</b><small>%s</small></span>'
            '<span class="bpx-nd__t"><small>%s</small><b>%s%s</b><span class="bpx-nd__c" id="bp-nd-c" hidden></span></span></div></div></section>'
            % (' bpx-nd--day' if solo else '', ent(d['nation']), 'its National Day' if solo else 'its leader and its National Day',
               nd['month'], nd['day'], '' if quiet else ent(nd.get('greeting') or ''), ''.join(cells), mid,
               nd['day'], MON[nd['month'] - 1], label, when, local))


WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']


def what_we_do(d):
    name = d['nation']
    g, bind = standards(d)
    items = [x for x in (d.get('assets') or {}).get('items') or [] if x.get('name')]
    names = [x['name'] for x in items]
    if len(names) > 1:
        # v11.3: the names are on the cards below, so the tile names the first and the last
        # v14.1: every sovereign asset, not only the five on the cards (the Steward-General, 16 Nov 2026)
        q1 = 'Every sovereign asset, valued. %s lead the way below.' % (WORDS[len(names)] if len(names) < len(WORDS) else str(len(names)))
    else:
        q1 = 'Every sovereign asset, valued, from the people to the land.'
    lines = [x for x in (d.get('capital') or {}).get('register') or [] if x.get('name') and x.get('cat') and x.get('url')]
    # v11.3: one short line a tile; the kinds of source are the filters of the register, so they are not repeated here
    q2 = (('One instrument on record, sourced.' if len(lines) == 1 else '%d instruments and investments on record, every one sourced.' % len(lines)) if lines
          else 'The instruments that raise capital against those assets, from every source.')
    q3 = 'The BASE standards, star by star.%s' % ((' %s is furthest from reach today.' % lab(bind)) if bind else '')
    tiles = [('01', 'Assets', 'The cup', '#bp-assets', ART['cup'], q1),
             ('02', 'Capital', 'The laurels', '#bp-capital', ART['wreath'], q2),
             ('03', 'Perfect Capita', 'The stars', '#bp-pc', ART['stars'], q3)]  # v15.7: Perfect Capita, not Solutions
    lis = ''.join(
        '<li style="--i:%d"><a class="bpx-t" href="%s" aria-label="Step %s, %s: %s. %s">%s<span class="bpx-t__top"><span class="bpx-n">%s</span>'
        '<span class="bpx-t__v">%s</span></span><span class="bpx-t__p">%s</span><span class="bpx-t__q">%s</span></a></li>'
        % (i, href, n, v, part, ent(q), art, n, v, part, ent(q)) for i, (n, v, part, href, art, q) in enumerate(tiles))
    return (
        '<section class="bpx-band bpx-iv bpx-do" id="bp-do" aria-labelledby="bp-do-h"><div class="bpx-in">'
        '<div class="bpx-do__head"><div><p class="bpx-eb">What we do for %s</p>'
        '<h2 class="bpx-h2 bpx-do__h" id="bp-do-h"><span>Assets.</span> <span>Capital.</span> <span>Perfect Capita.</span></h2></div>'
        '<p class="bpx-lead">Perfect Nations is a development finance platform.</p></div>'
        '<ol class="bpx-map" aria-label="The three steps for %s, one for each part of the logo">%s</ol>'
        '<div class="bpx-all">%s<p><b>The whole logo:</b> a Perfect Nation, where every citizen has all the BASE standards '
        'of living, led by good governance.</p></div>'
        '</div></section>' % (ent(name), ent(name), lis, SEAL))


def assets(d, ledger=True):
    a = d.get('assets') or {}
    name = d['nation']
    pics = bool(a.get('pictures'))  # v15.0 test: picture cards, switched on per nation (Austria first, 21 Nov 2026)
    cards = []
    for i, x in enumerate(a.get('items') or []):
        if not x.get('name'):
            continue
        pic = bar = ''
        img = (x.get('images') or [None])[0]
        if pics and ok_https(img):
            thumb = x.get('thumb') if ok_https(x.get('thumb')) else ''
            ss = img_attrs(img, (300, 600, 768), '(max-width:640px) 80vw, 33vw') or (
                ' srcset="%s 300w, %s 768w" sizes="(max-width:640px) 80vw, 33vw"' % (ent(https(thumb)), ent(https(img))) if thumb else '')
            pic = ('<figure class="bpx-acard__pic"><img src="%s"%s alt="%s" width="768" height="573" loading="lazy" decoding="async" '
                   'onerror="var f=this.parentNode;if(f)f.remove()">%s</figure>'
                   % (ent(https(img)), ss, ent(x.get('alt') or x['name']), ''))  # no mark on the picture (Preeti Sinha, 21 Nov 2026); 'ai' stays in the data as a record
            m = re.match(r'^\s*([0-9]+(?:\.[0-9]+)?)\s*%\s*$', plain(x.get('figure') or ''))
            if m and 0 < float(m.group(1)) <= 100:
                bar = '<span class="bpx-acard__bar" aria-hidden="true"><b style="width:%s%%"></b></span>' % m.group(1)
        cards.append(
            '<li class="bpx-acard%s" style="--i:%d">%s<span class="bpx-acard__n" aria-hidden="true">%02d</span>'
            '<p class="bpx-acard__fig"><b>%s</b>%s</p>%s<h3>%s</h3>%s</li>'
            % (' bpx-acard--pic' if pic else '', i, pic, i + 1, ent(x.get('figure') or ''), '<span>%s</span>' % ent(x['label']) if x.get('label') else '',
               bar, ent(x['name']), '<p>%s</p>' % ent(x['text']) if x.get('text') else ''))
    # v14.1: Perfect Nations values every sovereign asset a nation owns; the cards show the ones that lead
    n = len(cards)
    lead = ('Perfect Nations values every sovereign asset %s owns. These %s lead: each is owned today, earns today and can carry '
            'the nation toward the BASE standards for every citizen.' % (ent(the_name(name)), WORDS[n].lower() if n < len(WORDS) else n)) if n > 1 else (
            'Perfect Nations values every sovereign asset %s owns, from its people to its land.' % ent(the_name(name)))
    if governed(name) and n > 1:
        # v16.26: the cautious register records the assets as they stand, and claims nothing for the state
        lead = 'Perfect Nations records every sovereign asset of %s as it stands today. These %s lead, each with its source.' % (
            ent(the_name(name)), WORDS[n].lower() if n < len(WORDS) else n)
    if not cards:
        cards = ['<li class="bpx-acard"><span class="bpx-acard__n" aria-hidden="true">01</span><h3>The ledger of %s is in preparation.</h3>'
                 '<p>The Surveyor values what the nation owns, from its people to its land, with a source for every figure.</p></li>' % ent(name)]
    return (
        '<section class="bpx-band bpx-er bpx-assets" id="bp-assets" aria-labelledby="bp-assets-h"><div class="bpx-in">'
        '<div class="bpx-head"><div>%s<h2 class="bpx-h2" id="bp-assets-h">%s</h2></div>'
        '<p class="bpx-lead">%s</p></div>'
        '<ul class="bpx-acards%s" data-n="%d">%s</ul>%s'
        '<div class="bpx-foot"><a class="bpx-link" href="#bp-sources">Every figure, with its source</a>%s</div>'
        '</div></section>' % (step_eb('01', 'Assets', 'The cup', 'Sovereign Assets'),
                              ent(a.get('heading') or 'Five assets no balance sheet counts.'), lead,
                              ' bpx-acards--pics' if pics else '', len(cards), ''.join(cards),
                              '<p class="bpx-swipe" aria-hidden="true">Swipe for all %s</p>' % (WORDS[len(cards)].lower() if len(cards) < len(WORDS) else len(cards)) if pics else '',
                              # v16.6 (Preeti Sinha, Founder, 3 Dec 2026): "Remove sovereign asset ledger" on the formal blueprints
                              '<a class="bpx-link" href="https://perfectnations.com/sovereign-assets/" target="_blank" rel="noopener noreferrer">The sovereign asset ledger</a>' if ledger else ''))


def stew_face(photo, steward):
    """The Nation Steward's photo; v12.3: a new blueprint without one shows the Steward's initials in a gold ring."""
    if ok_https(photo):
        return ('<img src="%s"%s alt="%s, %s" width="44" height="44" loading="lazy" decoding="async" onerror="this.style.display=\'none\'">'
                % (ent(https(photo)), img_attrs(photo, (100, 150), '44px'), ent(steward.get('name', '')), ent(steward.get('role', ''))))
    ini = ''.join(w[0] for w in plain(steward.get('name')).split()[:2] if w)
    return '<i class="bpx-stew__ini" aria-hidden="true">%s</i>' % ent(ini or 'PN')


SON_URL = 'https://perfectnations.com/state-of-nations/'
HOW_URL = 'https://perfectnations.com/about/#ab-intelligence'


def pni_seal(cls=''):
    """v15.4 (Preeti Sinha, Founder, 30 Nov 2026: "replace all the nation stewards with the seal or logo seal of
    Perfect Nations and say produced by Perfect Nations Intelligence"): the logo in a gold ring."""
    return '<i class="bpx-seal%s" aria-hidden="true">%s</i>' % ((' ' + cls) if cls else '', cup())


def ext_link(w):
    """v15.4: every link to another publisher says External article."""
    src = curl(w.get('source') or 'the publisher')
    return ('<a class="bpx-ext" href="%s" target="_blank" rel="noopener noreferrer" aria-label="External article at %s, opens in a new tab">'
            '<i>External article</i> %s</a>') % (ent(https(w['url'])), ent(src), ent(src))


MONEY_IN = re.compile(r'(?:US\$|\$|\u20ac|\u00a3|EUR ?|BBD ?)\d[\d.,]*(?: ?(?:billion|million|bn|m)\b)?')


# v16.15 (Preeti Sinha, Founder, 3 Dec 2026: "Should we have English translation, at least of the headlines"):
# a Newswire headline written in another language shows in English (title_en, translated by Perfect Nations, with
# highlight_en for its gold figure), and the source's own words in small type under it, named by their language
# (lang, an ISO 639-1 code). The link still opens the article as its publisher wrote it.
LANGS = {'ar': 'Arabic', 'ca': 'Catalan', 'cs': 'Czech', 'da': 'Danish', 'de': 'German', 'el': 'Greek', 'es': 'Spanish',
         'fr': 'French', 'hr': 'Croatian', 'hu': 'Hungarian', 'id': 'Indonesian', 'it': 'Italian', 'ja': 'Japanese',
         'ko': 'Korean', 'nl': 'Dutch', 'pl': 'Polish', 'pt': 'Portuguese', 'ro': 'Romanian', 'ru': 'Russian',
         'sk': 'Slovak', 'sl': 'Slovenian', 'sr': 'Serbian', 'sv': 'Swedish', 'tr': 'Turkish', 'uk': 'Ukrainian',
         'vi': 'Vietnamese', 'zh': 'Chinese'}


def wire_head(w, cls):
    """v16.15: the headline to show (English first) and, for a headline in another language, its original line."""
    en = plain(w.get('title_en'))
    if not en:
        return wire_title(w['title'], w.get('highlight')), ''
    lang = plain(w.get('lang')).lower()
    code = lang if re.match(r'^[a-z]{2,3}$', lang) else ''
    orig = '<span class="%s"><b>%s</b> <i%s>%s</i></span>' % (
        cls, ent(LANGS.get(code, 'Original')), (' lang="%s"' % code) if code else '', ent(curl(w['title'])))
    return wire_title(en, w.get('highlight_en') or None), orig


def wire_title(t, hl):
    t, hl = curl(t), curl(hl) if hl else None
    # v16.6: a Deal Note headline writes its sum in words ("US$600 million") where its figure is short ("US$600m"):
    # the first sum of money in the headline is then the one shown in gold
    if hl and hl not in t:
        m = MONEY_IN.search(t)
        hl = m.group(0) if m else hl
    if hl and hl in t:
        i = t.index(hl)
        return ent(t[:i]) + '<span class="bpx-money">%s</span>' % ent(hl) + ent(t[i + len(hl):])
    return ent(t)


def dn_an(w):
    """State of Nations v12.0: a Newswire item that opens a Perfect Nations Analysis carries its number ("dn_an")."""
    try:
        return int(w.get('dn_an') or 0)
    except (TypeError, ValueError):
        return 0


def dn_label(w):
    return ('Analysis No. %d' % dn_an(w)) if dn_an(w) else ('Deal Note No. %02d' % int(w['dn']))


def dn_href(w):
    return ('#analysis-%d' % dn_an(w)) if dn_an(w) else ('#deal-%02d' % int(w['dn']))


def has_dn(w):
    """v15.4: a Newswire item with its Deal Note (dn: the number; dn_title: the Perfect Nations headline; dn_figure)."""
    try:
        return int(w.get('dn') or 0) > 0 and bool(plain(w.get('dn_title')))
    except (TypeError, ValueError):
        return False


def capital(d, p):
    name = d['nation']
    c = d.get('capital') or {}
    recs = ''.join('<li><b>%s</b><span>%s</span><a href="%s" target="_blank" rel="noopener noreferrer">%s</a></li>'
                   % (money(x['value'], x.get('money')), ent(x['text']), ent(https(x['url'])), ent(x.get('source') or 'Source'))
                   for x in c.get('record') or [] if x.get('value') and x.get('text') and x.get('url'))
    lines = [x for x in c.get('register') or [] if x.get('name') and x.get('cat') and x.get('url')]
    count = {}
    irs = []
    for i, x in enumerate(lines):
        cat = re.sub(r'[^a-z]', '', x['cat'])
        tone = re.sub(r'[^a-z]', '', plain(x.get('tone'))) or 'active'
        count[cat] = count.get(cat, 0) + 1
        by = ''.join('<span>%s</span>' % ent(s) for s in x.get('by') or [] if s)
        # v11.3: a line shows its kind, its status, its name and its amount; the dates and terms open with it
        irs.append(
            '<li class="bpx-ir%s" data-cat="%s"><details><summary><span class="bpx-tags"><span class="bpx-cat">%s</span><span class="bpx-stat bpx-stat--%s">%s</span></span>'
            '<span class="bpx-ir__n">%s</span><span class="bpx-ir__a">%s</span></summary><div class="bpx-ir__b">%s%s%s%s'
            '<a class="bpx-ir__src" href="%s" target="_blank" rel="noopener noreferrer">Source</a></div></details></li>'
            % (' bpx-ir--more' if i >= 4 else '', cat, CAT.get(cat, cat), tone, ent(x.get('status') or 'Active'), ent(x['name']),
               money(x['amount'], x.get('money')) if x.get('amount') else '',
               '<p class="bpx-ir__d">%s</p>' % ent(x['detail']) if x.get('detail') else '',
               '<p class="bpx-ir__note">%s</p>' % ent(x['note']) if x.get('note') else '', '<p>%s</p>' % ent(x['text']) if x.get('text') else '',
               '<p class="bpx-ir__by">%s</p>' % by if by else '', ent(https(x['url']))))
    if not irs:
        irs = ['<li class="bpx-ir bpx-ir--none"><p>The capital already committed to %s is being gathered: every instrument and investment on record, with its source.</p></li>' % ent(name)]
    keys = ['all'] + [k for k in CAT if count.get(k)]
    filters = ''.join('<button type="button" class="bpx-fb%s" data-filter="%s" aria-pressed="%s">%s <span>%d</span></button>'
                      % (' is-on' if k == 'all' else '', k, 'true' if k == 'all' else 'false', 'All' if k == 'all' else CAT[k],
                         len(lines) if k == 'all' else count[k]) for k in keys) if lines else ''
    steward = d.get('steward') or {}
    wire = []
    for w in (d.get('newswire') or [])[:5]:
        if not (w.get('title') and plain(w.get('url')).startswith('https://')):
            continue
        tm = '<time datetime="%s">%s</time>' % (ent(w.get('date', '')), ent(w.get('label') or short_date(w.get('date'))))
        if has_dn(w):
            n = int(w['dn'])
            wire.append('<li class="has-dn">%s<a href="%s%s"><b>%s</b></a><span class="bpx-src"></span>'
                        '<p class="bpx-wx"><b class="bpx-dn">%s</b>%s</p></li>'
                        % (tm, SON_URL, dn_href(w), wire_title(w['dn_title'], w.get('dn_figure')), dn_label(w), ext_link(w)))
        else:
            head, orig = wire_head(w, 'bpx-orig')
            wire.append('<li>%s<a href="%s" target="_blank" rel="noopener noreferrer"><b>%s</b></a>%s<span class="bpx-src">%s</span>'
                        '<p class="bpx-wx"><i class="bpx-xl">External article</i></p></li>'
                        % (tm, ent(https(w['url'])), head, orig, ent(w.get('source', ''))))
    if not wire:
        wire = ['<li class="bpx-wire__none"><b>The first sourced news for %s is in review.</b></li>' % ent(name)]
    return (
        '<section class="bpx-band bpx-lg bpx-cap" id="bp-capital" aria-labelledby="bp-cap-h"><div class="bpx-in">'
        '<div class="bpx-head bpx-cap__head">%s<div>%s<h2 class="bpx-h2" id="bp-cap-h">%s</h2></div>'
        '<div><p class="bpx-lead">Bonds, guarantees, swaps and loans that raise capital against what %s owns, every line sourced.</p>'
        '<a class="bpx-link" href="https://perfectnations.com/capital-architecture/" target="_blank" rel="noopener noreferrer">Capital Architecture</a></div></div>'
        '%s'
        '<div class="bpx-cap__grid"><div id="bp-register"><p class="bpx-k">Capital already committed</p>'
        '<div class="bpx-filters" role="group" aria-label="Show lines by who provides them">%s</div>'
        '<ul class="bpx-irs" id="bp-irs">%s</ul><button type="button" class="bpx-showall" id="bp-showall"%s>Show all %d lines</button></div>'
        '<div class="bpx-nw" id="bp-newswire"><div class="bpx-nw__h"><h3>The Perfect Nations&#174; Wire &#183; %s</h3>'
        '<a class="bpx-link" href="https://perfectnations.com/state-of-nations/#sn-wire" target="_blank" rel="noopener noreferrer">The Solutions Wire</a></div>'
        # v15.4 (Preeti Sinha, Founder, 30 Nov 2026): Perfect Nations Intelligence, the seal of the logo, in
        # place of the Nation Steward card; How we research opens the About page
        '<div class="bpx-stew bpx-pni">%s'
        '<p><b>Perfect Nations Intelligence</b><span>Every figure sourced and audited &#183; <a href="%s">How we research</a></span>'
        '<time datetime="%s">Last updated %s</time></p></div>'
        '<ul class="bpx-wire">%s</ul><button type="button" class="bpx-showall bpx-allnews" hidden>All news</button></div></div>'
        '</div></section>'
        % (ART['wreath'].replace('bpx-art bpx-art--wreath', 'bpx-art bpx-art--wreath bpx-mark'),
           step_eb('02', 'Capital', 'The laurels', 'Capital Architecture'), ent(c.get('heading') or 'Capital tied to human outcomes.'), ent(name),
           ('<p class="bpx-k">The record in figures</p><ul class="bpx-recs bpx-rail">%s</ul>' % recs) if recs else '',
           filters, ''.join(irs), '' if len(lines) > 4 else ' hidden', len(lines),
           ent(name), pni_seal(), HOW_URL, ent(d.get('updated', '')), ent(long_date(d.get('updated'))),
           ''.join(wire)))


def stars_svg(name, g, bind):
    parts = ['<svg class="bpx-stars has-on" viewBox="0 0 640 452" role="group" aria-labelledby="bp-stars-t" focusable="false">'
             '<title id="bp-stars-t">%s: the stars of the logo, one for each BASE standard, rising from the cup; '
             'Food is the larger centre star. Each star carries the figure for %s.</title>'
             '<g class="bpx-stars__cup" transform="translate(161.3 128.2) scale(0.62)"><use href="#pnk-cl"/></g><g class="bpx-stars__rays">' % (ent(name), ent(the_name(name)))]
    for k, s, cx, cy, crown in STARS:
        parts.append('<line x1="320.0" y1="232.4" x2="%.1f" y2="%.1f"/>' % (cx, cy + (43.4 if crown else 23.7)))
    parts.append('</g>')
    # v15.0: each star fills with gold to the nation's coverage on its standard (Preeti Sinha, Founder,
    # 24 Nov 2026, choosing the stars over rings: "What will happen to the stars?"). A clip rises from the
    # foot of each star to the published figure; a standard not measured stays an outline.
    kit_src = (PAGES / 'home-logo-kit.html').read_text(encoding='utf-8')
    clips = []
    for pos, (k, s, cx, cy, crown) in enumerate(STARS):
        d = re.search(r'id="pnk-%s" d="([^"]+)"' % s, kit_src).group(1)
        v = [float(c) for c in re.findall(r'-?\d+\.?\d*', d)]
        x0, x1, y0, y1 = min(v[0::2]), max(v[0::2]), min(v[1::2]), max(v[1::2])
        val = g[ORDER[k]].get('value')
        f = max(0.0, min(1.0, float(val) / 100)) if num(val) else 0.0
        clips.append('<clipPath id="bpx-c%d" clipPathUnits="userSpaceOnUse"><rect class="bpx-star__fill" x="%.1f" y="%.2f" width="%.1f" height="%.2f" style="--d:%.2fs"/></clipPath>'
                     % (pos, x0 - 1, y1 - f * (y1 - y0), x1 - x0 + 2, f * (y1 - y0) + .5, abs(pos - 3) * 0.12))
    parts.append('<defs>%s</defs>' % ''.join(clips))
    for pos, (k, s, cx, cy, crown) in enumerate(STARS):
        n = ORDER[k]
        x = g[n]
        r = 63.7 if crown else 34.8
        ly, vy = (cy + 68.3, cy + 102.3) if crown else (cy + 43.3, cy + 70.3)
        label = '%s: %s%s' % (lab(n), shown_text(x), ', the standard furthest from reach' if n == bind else '')
        parts.append(
            '<g class="bpx-star%s%s%s" data-i="%d" data-pos="%d" role="button" tabindex="0" aria-pressed="%s" aria-label="%s" style="--c:%s;--d:%.2fs">'
            '<circle class="bpx-star__halo" cx="%.1f" cy="%.1f" r="%.1f"/><circle class="bpx-star__ring" cx="%.1f" cy="%.1f" r="%.1f"/>'
            '<g transform="%s"><use class="bpx-star__b" href="#pnk-%s"/><use class="bpx-star__s" href="#pnk-%s" clip-path="url(#bpx-c%d)"/></g>'
            '<text x="%.1f" y="%.1f" text-anchor="middle" class="bpx-star__l">%s</text>'
            '<text x="%.1f" y="%.1f" text-anchor="middle" class="bpx-star__v">%s</text></g>'
            % (' bpx-star--crown' if crown else '', ' is-bind' if n == bind else '', ' is-on' if n == bind else '', k, pos,
               'true' if n == bind else 'false', ent(label), COLOURS[k], abs(pos - 3) * 0.12,
               cx, cy, r, cx, cy, 44 if crown else 27, STAR_T, s, s, pos, cx, ly, lab(n).upper(), cx, vy, star_value(x)))
    parts.append('</svg>')
    return ''.join(parts)


def how(rows):
    """The rows of a Solution (v11.3): The challenge and What Perfect Nations advises show (the Steward-General's two
    lines); The deal opens on a click, with its label as the summary. The texts stay as the data has them. Each text
    is HTML already."""
    out = []
    for i, (n, t, w) in enumerate(rows):
        if t != 'The deal':
            out.append('<li><b>%s</b><strong>%s</strong><span>%s</span></li>' % (n, t, w))
        else:
            out.append('<li class="bpx-sol__x"><details><summary><b>%s</b><strong>%s</strong></summary><span>%s</span></details></li>' % (n, t, w))
    return '<ul class="bpx-sol__how">%s</ul>' % ''.join(out)


def solution_card(x, sig_name, sig_role):
    """v11.4: a Solution Perfect Nations designs (kind "design"), or a Deal Note (kind "deal": a market deal read by
    Perfect Nations, from State of Nations or the nation's own file)."""
    no = int(x.get('no') or 0)
    deal = x.get('kind') == 'deal'
    href = x['url'] if re.match(r'^https://', plain(x.get('url'))) else 'https://perfectnations.com/state-of-nations/#%s-%02d' % ('deal' if deal else 'solution', no)
    body = ''
    if x.get('kind') == 'design' and x.get('standfirst'):
        body = '<p>%s</p>' % ent(x['standfirst'])
    if x.get('challenge') and x.get('advises'):
        rows = [('01', 'The challenge', ent(x['challenge'])), ('02', 'What Perfect Nations advises', ent(x['advises']))]
        # v14.9: Now possible with AI, after the finance (24 Nov 2026)
        if x.get('kind') == 'design' and x.get('ai'):
            rows.append(('03', 'Now possible with Perfect Nations Intelligence', ent(x['ai'])))
        body += how(rows)
    elif x.get('standfirst') or x.get('summary'):
        one, rest = first_sentence(x.get('standfirst') or x.get('summary'))
        body = '<p>%s</p>%s' % (ent(one), more('<p>%s</p>' % ent(rest), x['title']) if rest else '')
    fig = ''
    if x.get('figure'):
        fig = '<p class="bpx-sol__fig"><b>%s</b>%s</p>' % (ent(x['figure']), '<span>%s</span>' % ent(x['caption']) if x.get('caption') else '')
    # v11.9: a Solution Perfect Nations designs also offers "Discuss this Solution", which opens the Contact page
    # on Discuss a Solution with this Solution and its nation chosen (?about=solution-NN&country=Nation)
    talk = ''
    if x.get('kind') == 'design' and no:
        talk = ('<a class="bpx-btn bpx-btn--line" href="%s" target="_blank" rel="noopener noreferrer">Discuss this Solution</a>'
                % ent(https('https://perfectnations.com/contact/?about=solution-%d&country=%s' % (no, urllib.parse.quote(plain(x.get('nation')), safe='')))))
    return (
        '<li class="bpx-sol"><p class="bpx-sol__k"><b>%s No. %02d</b><time datetime="%s">%s</time></p>'
        '<h3><a href="%s" target="_blank" rel="noopener noreferrer">%s</a></h3>%s%s'
        '<div class="bpx-sol__foot"><span class="bpx-sig">From<b>%s</b>%s</span>'
        '<span class="bpx-sol__acts"><a class="bpx-btn" href="%s" target="_blank" rel="noopener noreferrer">Read the %s</a>%s</span></div></li>'
        % ('Deal Note' if deal else 'Solution', no, ent(x.get('date', '')), ent(x.get('label') or short_date(x.get('date'))), ent(https(href)), ent(x['title']), body, fig,
           ent(sig_name), ('<small>%s</small>' % ent(sig_role)) if sig_role else '', ent(https(href)), 'Deal Note' if deal else 'Solution', talk))


THE_NAMES = {'Bahamas', 'Central African Republic', 'Comoros', 'Czech Republic', 'Dominican Republic', 'Gambia', 'Holy See',
             'Maldives', 'Marshall Islands', 'Netherlands', 'Philippines', 'Solomon Islands', 'United Arab Emirates',
             'United Kingdom', 'United States', 'Republic of the Congo'}


def the_name(name):
    """v13.1: a name inside a sentence: "the United Kingdom", "the Philippines"; every other name as it is."""
    return 'the ' + name if name in THE_NAMES else name


def the_title(name):
    """10 Dec 2026: "The <name>" in a label, without doubling a name that already begins with The ("The Gambia Blueprint",
    never "The The Gambia Blueprint")."""
    return name if name.startswith('The ') else 'The ' + name


def gap_sentence(gap, text):
    """v13.1: the figure and its caption as one sentence: "18.6%" + "Of people in..." reads "18.6% of people in..."."""
    t = plain(text).strip()
    if gap and t.startswith('Of '):
        t = 'of ' + t[3:]
    return ((gap + ' ') if gap else '') + t


def solution_brief(name, sbn, slug):
    me = next((n for n in sbn.get('nations', []) if n.get('slug') == slug), None)
    if not me:
        return ''
    play = next((s for s in sbn.get('standards', []) if s.get('standard') == me.get('standard')), None)
    if not play or not play.get('advises'):
        return ''
    src = me.get('source') or {}
    ch = ent(gap_sentence(me.get('gap'), me.get('gap_text')))
    if src.get('url'):
        ch += ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(src['url'])), ent(src.get('label') or 'Source'))
    # 02 The deal: the instrument already at work in the nation, or else the deal that proved the playbook
    deal = ''
    aw = me.get('at_work')
    if aw and aw.get('name') and aw.get('url'):
        deal = ent('At work in %s: %s%s.' % (the_name(name), aw['name'], (', ' + aw['amount']) if aw.get('amount') else ''))
        deal += ' <a href="%s" target="_blank" rel="noopener noreferrer">Source</a>' % ent(https(aw['url']))
    elif play.get('proof') and play['proof'].get('url'):
        pr = play['proof']
        deal = ent('%s, proved in %s, %s: %s %s.' % (play['name'], pr['where'], pr['year'], pr['figure'], pr['label']))
        deal += ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(pr['url'])), ent(pr.get('source') or 'Source'))
    steps = [('01', 'The challenge', ch)] + ([('02', 'The deal', deal)] if deal else [])
    steps.append(('%02d' % (len(steps) + 1), 'What Perfect Nations advises', ent(play['advises'])))
    if play.get('ai'):  # v14.9: Now possible with AI, after the finance (24 Nov 2026)
        steps.append(('%02d' % (len(steps) + 1), 'Now possible with Perfect Nations Intelligence', ent(play['ai'])))
    return (
        '<li class="bpx-sol bpx-sol--brief"><p class="bpx-sol__k"><b>The Solution for %s</b><span>%s</span></p>'
        '<h3>%s</h3>%s'
        '<div class="bpx-sol__foot"><span class="bpx-sig">Co-design it in<b>The Perfect Nations Design Studio</b></span>'
        '%s</div></li>'
        % (ent(the_name(name)), ent(me['standard']), ent(play.get('head') or ''), how(steps),
           # v16.26: no mandates under comprehensive US sanctions, so the button opens the Co-design band instead
           '<a class="bpx-btn" href="#bp-studio">Co-design it</a>' if sanctioned(slug) else '<a class="bpx-btn" href="#bp-mandates">The three mandates</a>'))


COUNT_WORDS = {1: 'One more Solution', 2: 'Two more Solutions', 3: 'Three more Solutions'}


MORE_FILE = ROOT / 'data' / 'more-solutions.json'
_MORE = []


def more_solutions():
    """data/more-solutions.json (tools/build_more_solutions.py), read once per build."""
    if not _MORE:
        _MORE.append(json.loads(MORE_FILE.read_text(encoding='utf-8')).get('nations', {}) if MORE_FILE.exists() else {})
    return _MORE[0]


def stack_of(name, son, slug=None):
    """v13.0: up to three more Solutions for the nation from data/more-solutions.json, one from each source of
    finance (development banks, private investors, corporate partners). v12.9 fallback: "more" on its designed
    Solution in State of Nations."""
    mine = more_solutions().get(slug or '') or {}
    cards = [m for m in mine.get('cards') or [] if m.get('title') and m.get('challenge') and m.get('advises')]
    if cards:
        return cards[:3]
    for x in (son or {}).get('dispatches', []):
        if x.get('kind') == 'design' and x.get('nation') == name and x.get('more'):
            return [m for m in x['more'] if m.get('title') and m.get('challenge') and m.get('advises')][:3]
    return []


def solution_stack(name, more):
    """v12.9 (the Steward-General, 14 Nov 2026): three more Solutions for the nation, stacked beside its lead Solution.
    Each card: the standard, the name, The challenge (with its source) and What Perfect Nations advises, then
    Discuss this Solution (the Contact page, with the Solution named in the message). The cards form a deck beside the
    lead (below it on phones): a tab, the edge of a card or a swipe brings one forward."""
    if not more:
        return ''
    tabs, cards = [], []
    for i, m in enumerate(more):
        st = m.get('standard') or ''
        c = COLOURS[ORDER.index(st)] if st in ORDER else '#8A3A22'
        src = m.get('source') or {}
        ch = ent(m['challenge'])
        if ok_https(src.get('url')):
            ch += ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(src['url'])), ent(src.get('label') or 'Source'))
        talk = 'https://perfectnations.com/contact/?about=solution&country=%s&idea=%s' % (
            urllib.parse.quote(plain(name), safe=''), urllib.parse.quote(plain(m['title']), safe=''))
        tabs.append('<button type="button" class="bpx-stack__t" data-i="%d" aria-pressed="%s" style="--c:%s"><i aria-hidden="true"></i>%s</button>'
                    % (i, 'true' if i == 0 else 'false', c, ent(lab(st) if st in ORDER else st)))
        fin = ('<span class="bpx-st__f"> &#183; %s</span>' % ent(m['finance'])) if m.get('finance') else ''  # v13.0: who finances it
        cards.append('<li class="bpx-st" data-i="%d" data-pos="%d" style="--c:%s"><p class="bpx-st__k"><i aria-hidden="true"></i>%s%s</p>'
                     '<h4>%s</h4><p class="bpx-st__l">The challenge</p><p class="bpx-st__t">%s</p>'
                     '<p class="bpx-st__l">What Perfect Nations advises</p><p class="bpx-st__t">%s</p>'
                     '<a class="bpx-btn bpx-btn--line" href="%s" target="_blank" rel="noopener noreferrer">Discuss this Solution</a></li>'
                     % (i, i, c, ent(lab(st) if st in ORDER else st), fin, ent(m['title']), ch, ent(m['advises']), ent(https(talk))))
    return ('<div class="bpx-stack" id="bp-stack"><p class="bpx-stack__h">%s for %s</p>'
            '<div class="bpx-stack__tabs" aria-label="Bring a Solution to the front">%s</div>'
            '<ul class="bpx-stack__deck">%s</ul></div>'
            % (COUNT_WORDS[len(more)], ent(the_name(name)), ''.join(tabs), ''.join(cards)))


def solution_cards(d, p, sbn, son):
    """The Solution for this nation (State of Nations), then every Solution about it, newest first."""
    name, slug = d['nation'], p['slug']
    steward = d.get('steward') or {}
    cards, seen, nos = [], set(), []
    if sbn:
        me = next((n for n in sbn.get('nations', []) if n.get('slug') == slug), None)
        nos = (me or {}).get('solutions') or []
    pool = []
    as_deal = lambda x: x if x.get('kind') else dict(x, kind='deal')
    for x in (son or {}).get('dispatches', []):
        if x.get('no') and x.get('title') and ((x['no'] in nos and x.get('kind') != 'design') or x.get('nation') == name):
            pool.append((x, 'preeti'))
    for x in (son or {}).get('deals', []):
        # v15.4: the short Deal Notes (kind "note") show on the Newswire, not among the Solutions; a Deal Note is signed
        # Perfect Nations Intelligence (Preeti Sinha, 30 Nov 2026)
        if x.get('no') and x.get('title') and x.get('nation') == name and x.get('kind') != 'note':
            pool.append((as_deal(x), 'steward'))
    for x in d.get('dispatches') or []:
        if x.get('no') and x.get('title'):
            pool.append((as_deal(x), 'steward' if x.get('author') in ('steward', 'nia') else 'preeti'))
    designed = any(x.get('kind') == 'design' for x, _ in pool)
    pool.sort(key=lambda t: (t[0].get('kind') == 'design', plain(t[0].get('date')), t[0]['no']), reverse=True)
    for x, who in pool:
        key = ('s' if x.get('kind') == 'design' else 'd', x['no'])
        if key in seen:
            continue
        seen.add(key)
        if who == 'steward':
            # v14.0: from the research desk, signed by the firm; no Steward is named on the site (16 Nov 2026)
            # v15.4: signed Perfect Nations Intelligence (Preeti Sinha, 30 Nov 2026)
            cards.append(solution_card(x, 'Perfect Nations Intelligence', ''))
        else:
            cards.append(solution_card(x, 'Preeti Sinha', 'President and CEO, Perfect Nations'))
    lead = solution_brief(name, sbn, slug) if sbn and not designed else ''
    cards = ([lead] if lead else []) + cards[:5 if lead else 6]
    cards = [c if i < 3 else c.replace('<li class="bpx-sol"', '<li class="bpx-sol bpx-sol--more"', 1) for i, c in enumerate(cards)]
    more = ('<button type="button" class="bpx-showall bpx-solmore" aria-expanded="false">Show all %d Solutions</button>' % len(cards)) if len(cards) > 3 else ''
    if not cards:
        cards = ['<li class="bpx-sol"><p class="bpx-sol__k"><b>Solutions</b></p><h3>The first Solution for %s is in preparation.</h3>'
                 '<p>Every Solution names the challenge to the BASE standards, the deal that meets it and what Perfect Nations advises.</p></li>' % ent(name)]
    return ''.join(cards), more


def solutions(d, p, sbn, son):
    name = d['nation']
    g, bind = standards(d)
    cov = d.get('coverage') or {}
    x = g[bind] if bind else None
    # the card under the stars: the standard furthest from reach, until a star is chosen
    if x:
        call_src = ('<a id="bp-call-s" href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(x['url'])), ent(x.get('source') or 'Source'))
                    if ok_https(x.get('url')) else '<a id="bp-call-s" hidden></a>')
        call = ('<div class="bpx-call" id="bp-call" style="--c:%s" aria-live="polite"><b id="bp-call-v">%s</b><div class="bpx-call__t">'
                '<small><span id="bp-call-n">%s</span><span id="bp-call-f"> &#183; furthest from reach</span></small><span id="bp-call-l">%s</span>%s</div></div>'
                % (COLOURS[ORDER.index(bind)], shown(x), lab(bind), ent(x.get('note') or ''), call_src))
    else:
        call = ''
    tiles = []
    for k, n in enumerate(ORDER):
        y = g[n]
        src = '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(y['url'])), ent(y.get('source') or 'Source')) if ok_https(y.get('url')) else ''
        tiles.append('<li data-i="%d" data-c="%s"%s><span>%s</span><b>%s</b>%s%s</li>' % (
            k, COLOURS[k], ' class="is-bind"' if n == bind else '', lab(n), shown(y),
            '<small>%s</small>' % ent(y['note']) if y.get('note') else '', src))
    if price_ok(cov):
        pnote = plain(cov.get('price_note')).split(':')[0].rstrip('.') or 'A Perfect Nations estimate, to be confirmed with %s' % name
        price = (
            '<div class="bpx-sum"><p class="bpx-sum__k">The price of Perfect %s</p>'
            '<div class="bpx-sum__row" role="group" aria-label="%s a person, times %s people, is %s a year: the price of Perfect %s">'
            '<div class="bpx-sum__t" data-k="pc"><b class="bpx-money">%s</b><span>Perfect Capita, per person</span></div><i aria-hidden="true">&#215;</i>'
            '<div class="bpx-sum__t" data-k="pop"><b>%s</b><span>people</span></div><i aria-hidden="true">=</i>'
            '<div class="bpx-sum__t bpx-sum__t--total" data-k="price"><b class="bpx-money">%s</b><span>The price of Perfect %s, a year</span></div></div>'
            '<p class="bpx-sum__note">%s.</p></div>'
            % (ent(name), ent(cov['perfect_capita']), '{:,}'.format(int(d.get('population') or 0)), ent(cov['price']), ent(name),
               ent(cov['perfect_capita']), '{:,}'.format(int(d.get('population') or 0)), ent(cov['price']), ent(name), ent(pnote)))
    else:
        price = ('<div class="bpx-sum bpx-sum--open"><p class="bpx-sum__k">The price of Perfect %s</p>'
                 '<p class="bpx-sum__open">To be set with %s, from its own figures and in its own prices: Perfect Capita times the people of %s, each year.</p></div>'
                 % (ent(name), ent(name), ent(name)))
    cards, more = solution_cards(d, p, sbn, son)
    stack = solution_stack(name, stack_of(name, son, p.get('slug')))
    return (
        '<section class="bpx-band bpx-dp bpx-pc" id="bp-pc" aria-labelledby="bp-pcx-h"><div class="bpx-in">'
        '<div class="bpx-pc__grid"><div class="bpx-pc__head">%s<h2 class="bpx-h2" id="bp-pcx-h">Perfect %s, <em>star by star.</em></h2>'
        # v15.7: BASE, the Basic Standards for Everyone (as BASE_LINE)
        '<p class="bpf-base"><b>BASE</b><span>Basic Standards for Everyone: food, water, shelter, energy, education, health and livelihood.</span></p>'
        '<p class="bpx-pc__def"><b>Perfect Capita</b> %s</p>'
        '<a class="bpx-link" href="https://perfectnations.com/perfect-capita/" target="_blank" rel="noopener noreferrer">How Perfect Capita works</a></div>'
        '<div class="bpx-pc__sky">%s%s<p class="bpx-pc__cap">Tap a star for its figure and source.</p></div>'
        '<div class="bpx-pc__rest">%s'
        '<details class="bpx-more bpx-how"><summary aria-label="Read more: the seven figures, their sources and how they are measured">Read more</summary>'
        '<div class="bpx-more__b"><ul class="bpx-std" aria-label="%s: each standard, with its source">%s</ul><p>%s <a href="https://perfectnations.com/perfect-capita/#pq-measures" target="_blank" rel="noopener noreferrer">The strict measures</a></p><p>%s</p></div></details>'
        '</div></div>'
        '<div class="bpx-solx" id="bp-solutions"><span id="bp-dispatches"></span>'
        '<div class="bpx-sols-top"><div><h3 class="bpx-h3" id="bp-sol-h">Solutions for Perfect %s</h3></div>'
        '<div class="bpx-sols-go">%s<a class="bpx-link" href="https://perfectnations.com/state-of-nations/#sn-solutions" target="_blank" rel="noopener noreferrer">All Solutions</a></div></div>'
        '<p class="bpx-swipe" aria-hidden="true">Swipe for every Solution</p><div class="bpx-solset%s"><ul class="bpx-sols bpx-rail" id="bp-sols">%s</ul>%s</div></div>'
        '</div></section>'
        % (step_pc(), ent(name), ent(plain(p['capita'].get('pc_text')).replace('The yearly', 'is the yearly', 1)),
           stars_svg(name, g, bind), call, price, ent(name), ''.join(tiles), ent(capita_est(name, p['capita']['est'])), ent(p['capita']['measures']),
           ent(name), more, ' has-stack' if stack else '', cards, stack))


def capita_est(name, est):
    """v16.26: in the cautious register no government is said to confirm the estimate."""
    if governed(name):
        return re.sub(r'Perfect Nations estimate, to be confirmed with [^.]+\.', 'Perfect Nations estimate from international data. No government has confirmed it.', plain(est))
    return est


def room_text(text, name):
    """v16.20 (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026): the Data Room is Perfect <Nation>. A link written
    "The Data Room for <Nation>" in a nation file reads "Perfect <Nation>"; "in the Data Room" reads "in Perfect <Nation>"."""
    text = (text or '').strip()
    if not text or re.match(r'^The Data Room(?: for .+)?$', text):
        return 'Perfect %s' % name
    return text.replace('in the Data Room', 'in Perfect %s' % name)


def letter_brief(d):
    """v16.13 (Preeti Sinha, Founder, 3 Dec 2026: "add the blueprint in brief to the letter and remove the blueprint in
    brief section. Take out the solution from the letter and leave it where it was"): the Letter carries the <Nation>
    Blueprint in brief (data/<slug>.json, key brief) as a blueprint panel: the eyebrow, the heading, the paragraph, the
    link to the Data Room and the sources. The band of its own is gone; the Concept stays in Concepts for <Nation>.
    Empty if the nation has no brief."""
    b = d.get('brief') or {}
    if not (b.get('heading') and b.get('text')):
        return ''
    eb = [x.strip() for x in (b.get('eyebrow') or '%s Blueprint \u00b7 In brief' % the_title(d['nation'])).split('\u00b7')]
    link = b.get('link') or {}
    go = ('<a class="bpf-lbp__go" href="%s">%s</a>' % (ent(https(link['url'])), ent(room_text(link.get('text'), d['nation'])))) if ok_https(link.get('url')) else ''
    srcs = ' &#183; '.join('<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(x['url'])), ent(x.get('text') or 'Source'))
                           for x in b.get('sources') or [] if ok_https(x.get('url')))
    return ('<aside class="bpf-lbp" id="bp-brief" aria-labelledby="bp-brief-h"><p class="bpf-lbp__k">%s</p>'
            '<h3 class="bpf-lbp__h" id="bp-brief-h">%s</h3><p class="bpf-lbp__p">%s</p>%s%s</aside>'
            % (''.join('<span>%s</span>' % ent(x) for x in eb), ent(b['heading']), ent(b['text']), go,
               ('<p class="bpf-lbp__s">Sources: %s</p>' % srcs) if srcs else ''))


def letter(d, p):
    name = d['nation']
    pt_ = p.get('portrait') or {}
    img = pt_.get('image') or ''
    m = re.search(r'-(\d+)x(\d+)\.(?:png|jpe?g|webp)$', img)
    w, h = (int(m.group(1)), int(m.group(2))) if m else (768, 768)
    note = ('%s &#183; ' % ent(pt_['note'])) if pt_.get('note') else ''
    # v16.17 (Preeti Sinha, Founder, 4 Dec 2026): "after the nation portrait, can you add one short line describing what
    # the portrait portrays in terms of the national symbols or national assets of the nation"; "description should be
    # poetic"; "The nation portrait can be slightly larger on each blueprint" (240 to 300 px on a laptop, 150 to 190 on a phone)
    line = ('<span class="bpx-frame__line">%s</span>' % raw(pt_['line'])) if pt_.get('line') else ''
    # v12.3 (10 Nov 2026), the first edition of a new blueprint: until its Nation Portrait is painted, the Letter
    # stands alone (no empty frame), and without a Letter page of its own the button is left out
    fig = ('<figure class="bpx-port"><span class="bpx-frame">'
           '<img src="%s"%s alt="%s" width="%d" height="%d" loading="lazy" decoding="async"></span>'
           '<figcaption class="bpx-frame__cap">%s%s<small>Nation Portrait &#183; %s<a href="https://perfectnations.com/art-of-nations/" target="_blank" rel="noopener noreferrer">Art of Nations</a></small></figcaption></figure>'
           % (ent(https(img)), img_attrs(img, (300, 600, 768), '(min-width:960px) 300px, 190px'), ent(pt_.get('alt') or ''), w, h, ent(pt_.get('title') or ''), line, note)
           if ok_https(img) else '')
    full = ('<a class="bpx-btn" href="%s" target="_blank" rel="noopener noreferrer">Read the full letter</a>' % ent(https(p['letter']['url']))
            if ok_https(p['letter'].get('url')) else '')
    paras = ''.join('<p class="bpx-sheet__p">%s</p>' % raw(x) for x in p['letter']['paras'])
    # v11.3: a longer Letter shows its opening line; the rest, word for word, is one click away (the quotation stays)
    words = sum(len(plain(x).split()) for x in p['letter']['paras'])
    # v16.29 (Preeti Sinha, 25 Dec 2026: every Letter "in full as posts which open when we click the letters in the
    # blueprints"): the greeting of the Letter opens the full Letter, as the button does
    hail = 'Dear %s,' % ent(('people of ' + the_name(name)) if governed(name) else name)
    if full:
        hail = '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(p['letter']['url'])), hail)
    one, rest = first_sentence(p['letter']['paras'][0])
    if words > 40 and rest and '<' not in ''.join(p['letter']['paras']):
        tail = ''.join('<p class="bpx-sheet__p">%s</p>' % raw(x) for x in [rest] + p['letter']['paras'][1:])
        paras = '<p class="bpx-sheet__p">%s</p>%s' % (raw(one), more(tail, 'the Letter to %s' % name))
    return (
        '<section class="bpx-band bpx-iv bpx-letter" id="bp-letter" aria-labelledby="bp-letter-h"><div class="bpx-in">'
        '<div class="bpx-letter__grid%s">%s'
        '<article class="bpx-sheet"><div class="bpx-sheet__lh"><span>Perfect Nations&#174; &#183; Letters to the Nations</span><span>%s</span></div>'
        '<h2 class="bpx-sheet__dear" id="bp-letter-h">%s</h2>%s%s<p class="bpx-sheet__q">%s</p>'
        '<div class="bpx-sheet__foot"><span class="bpx-sig">Yours in design,<b>Preeti Sinha</b><small>President and CEO, Perfect Nations</small></span>'
        '%s</div></article></div>'
        '</div></section>'
        % ('' if fig else ' bpx-letter__grid--solo', fig,
           ent(name), hail, paras, letter_brief(d), raw(p['letter']['quote']), full))


def codesigner(s):
    """The Co-designers card in one line (v11.3): who becomes a Co-designer, and any note of the nation's own (a pen
    name, for example); the clause on the community is left out."""
    return re.sub(r'</b>: one of a community of selfless people, at home and abroad, building a nation where every citizen has a decent life\.',
                  '</b>.', plain(s))


def one_line(s):
    """Two short sentences of a lead joined as one: "A. Every message ..." becomes "A: every message ..."."""
    return re.sub(r'\. Every message', ': every message', plain(s), count=1)


# ---------------------------------------------------------------- the three mandates (v15.2)
# Preeti Sinha, Founder, 24 Nov 2026 (Project doc claude/three-mandates.md): each mandate has its own
# outcome, and each prepares the next. The Nation Briefing sees the gap; the Blueprint Lab builds one solution (one
# standard, by default the weakest, and one instrument); the Sovereign Mandate closes every gap below 100%. The seven
# stars of the logo replace the depth dots: the Briefing outlines all seven, the Lab lights its one standard (food is
# the centre star, the crown), the Sovereign Mandate lights all seven. Figures only from an audited Floor
# (mandates.floor in tools/nation/<slug>.json, copied from floors/<slug>.md): the number of standards below 100%, the
# national Gap and the Gap by standard. Without a Floor nothing is estimated: the Briefing carries no figure and the
# Sovereign Mandate shows the nation's own published figure for each standard, furthest first.

def usd_words(v):
    """A Gap in words, as the Floor is quoted: $346&#160;million, $1.2&#160;billion."""
    if v >= 1e9:
        return '$%s&#160;billion' % fmt(v / 1e9)
    return '$%d&#160;million' % round(v / 1e6)


def usd_short(v):
    """A Gap on a bar: $192M, $64K."""
    if v >= 1e9:
        return '$%sB' % fmt(v / 1e9)
    if v >= 1e6:
        return '$%dM' % round(v / 1e6)
    if v >= 1e3:
        return '$%dK' % round(v / 1e3)
    return '$%d' % round(v)


def md_stars(kind, lit, label):
    """The stars of the logo for one mandate: 'outline' (all seven measured), 'one' (the Lab's standard lit) or
    'all' (every gap closed). Each star is the logo kit's own (pnk-s0..pnk-s6), left to right as in the logo."""
    uses = []
    for pos, (k, s, cx, cy, crown) in enumerate(STARS):
        on = kind == 'all' or (kind == 'one' and ORDER[k] == lit)
        uses.append('<use class="bpx-md__st%s" href="#pnk-%s" data-n="%s" style="--i:%d"/>'
                    % (' is-lit' if on else '', s, ORDER[k], pos))
    return ('<svg class="bpx-md__stars bpx-md__stars--%s" viewBox="98 12 316 104" role="img" aria-label="%s" focusable="false">%s</svg>'
            % (kind, ent(label), ''.join(uses)))


def md_row(label, width, value, cls='', money=False):
    bar = '<i style="width:%.1f%%"></i>' % width if width is not None else ''
    return ('<li role="listitem"%s><span class="bpx-md__n">%s</span><span class="bpx-md__b">%s</span><b%s>%s</b></li>'
            % (' class="%s"' % cls if cls else '', label, bar, ' class="bpx-money"' if money else '', value))


def md_floor(name, fl):
    """The Gap by standard from the audited Floor, largest first; a standard met shows Met."""
    xs = sorted(fl['standards'], key=lambda x: -(x.get('usd') or 0))
    top = max(x.get('usd') or 0 for x in xs) or 1
    rows = []
    for x in xs:
        label = ent(x.get('label') or lab(x['name']))
        if x.get('met') or not x.get('usd'):
            rows.append(md_row(label, None, 'Met', 'is-met'))
        else:
            rows.append(md_row(label, max(1.2, x['usd'] / top * 100), usd_short(x['usd']), money=True))
    return ('<p class="bpx-md__gh">Every standard below 100%%, priced and sequenced</p>'
            '<ul class="bpx-md__g" role="list" aria-label="The Gap in %s, by standard, US dollars a year">%s</ul>'
            % (ent(name), ''.join(rows)))


def md_cover(name, g, bind):
    """No Floor yet: every standard below 100, furthest first, with the nation's own published figure (the bar fills
    to it out of 100); a standard at 100 shows Met; one not measured says so. Nothing is estimated. The standard the
    page marks furthest from reach (the Nation Steward's set_by) leads, as in the Lab, then the rest from the lowest."""
    def fig(x):
        return shown(x) if len(shown_text(x)) <= 7 else fmt(x['value'])
    rows = []
    if bind and not (num(g[bind].get('value')) and g[bind]['value'] >= 100):
        x = g[bind]
        rows.append(md_row(lab(bind), x['value'] if num(x.get('value')) else None, fig(x) if num(x.get('value')) else ent((plain(x.get('display')) or 'Not measured')[:12])))
    below = sorted((n for n in ORDER if n != bind and num(g[n].get('value')) and g[n]['value'] < 100), key=lambda n: g[n]['value'])
    rows += [md_row(lab(n), g[n]['value'], fig(g[n])) for n in below]
    rows += [md_row(lab(n), None, 'Met', 'is-met') for n in ORDER if num(g[n].get('value')) and g[n]['value'] >= 100]
    rows += [md_row(lab(n), None, 'Not measured', 'is-met') for n in ORDER if n != bind and not num(g[n].get('value'))]
    return ('<p class="bpx-md__gh">Every standard below 100%%, furthest first</p>'
            '<ul class="bpx-md__g bpx-md__g--cov" role="list" aria-label="%s: the BASE standards, out of 100">%s</ul>'
            % (ent(name), ''.join(rows)))


def three_mandates(d, p, contact):
    """The head of Work with us and the three mandates: See the gap. Build one solution. Close every gap."""
    name = d['nation']
    md = p['mandates']
    fl = md.get('floor')
    wth = ent(md.get('counterpart') or 'government')
    aud = md['audience']
    if governed(name):
        # v16.26: offered to the partners and investors at work in the nation, never to its government
        wth = 'partners'
        aud = 'the development partners and investors working in %s' % the_name(name)
    g, bind = standards(d)
    # The Lab's standard: the one the page marks furthest from reach, unless its figure is already 100 (then the
    # lowest figure below 100), so the Lab never takes a standard that is met.
    if bind and num(g[bind].get('value')) and g[bind]['value'] >= 100:
        rest = [n for n in ORDER if num(g[n].get('value')) and g[n]['value'] < 100]
        bind = min(rest, key=lambda n: g[n]['value']) if rest else None
    nin = ent(the_name(name))
    cap = nin[0].upper() + nin[1:]
    weak = lab(bind).lower() if bind else ''
    # Mandate 01: the Briefing. Figures only from an audited Floor.
    if fl:
        k = fl['below']
        brief = ['%s measured against the BASE standards of the Living Line: <b>%s fall%s short</b>.'
                 % (cap, NUMBER[k], 's' if k == 1 else ''),
                 'The Gap: up to <span class="bpx-money">%s</span> a year, %s of GDP.' % (usd_words(fl['gap_usd']), ent(fl['gap_gdp']))]
    else:
        brief = ['%s measured against the BASE standards of the Living Line.' % cap,
                 'The Gap sized in US dollars a year, standard by standard.']
    brief += ['The instruments that could close each gap, shortlisted.',
              'The sovereign blueprint in outline: what comes first, and why.']
    # Mandate 02: the Lab. One standard, by default the weakest, and its share of the Gap where the Floor prices it.
    if bind:
        share = [x for x in (fl or {}).get('standards', []) if x.get('name') == bind and x.get('usd')]
        lab1 = ('One standard, chosen with %s. For %s, <b class="bpx-md__std">%s</b>: the weakest standard%s.'
                % (wth, nin, weak, (', and <span class="bpx-money">%s</span> of the Gap' % usd_words(share[0]['usd'])) if share else ''))
    else:
        lab1 = 'One standard, chosen with %s: by default, the weakest.' % wth
    lab_pts = [lab1,
               '<b>FfD</b>, innovative financing for development, designs one instrument to close it.',
               '<b>Perfect Nations Intelligence</b> finds who is below the line and where, prices the cost of reaching them, and tracks delivery.']
    # Mandate 03: the Sovereign Mandate. Every standard below 100%.
    sov_pts = ['The full set of instruments, backed by the asset ledger of %s, taken to investors and development partners through to close.' % nin,
               'Perfect Capita agreed with %s, and monitored.' % wth]
    caps = ['All the BASE standards measured', ('One standard solved: %s' % weak) if bind else 'One standard solved', 'Every BASE standard, every gap closed']
    kinds = ['outline', 'one', 'all']
    where = ('in ' + ent(md['where'])) if md.get('where') else 'in-country'
    cards = []
    for t, (step, kick, dur, title, leave, cta, about) in enumerate(MANDATES):
        pts = (brief, lab_pts, sov_pts)[t]
        extra = (md_floor(name, fl) if fl else md_cover(name, g, bind)) if t == 2 else ''
        cards.append(
            '<li class="bpx-tier%s">%s<span class="bpx-md__cap%s">%s</span>'
            '<p class="bpx-tier__k">Mandate %s &#183; %s</p><h3>%s</h3><span class="bpx-md__t">%s</span>%s'
            '<ul class="bpx-md__pts">%s</ul>'
            '<p class="bpx-tier__leave"><span>You leave with</span>%s</p>'
            '<a class="bpx-btn%s" href="%s" target="_blank" rel="noopener noreferrer">%s</a></li>'
            % (' bpx-tier--top' if t == 2 else '', md_stars(kinds[t], bind, caps[t]), ' bpx-md__cap--lab' if t == 1 else '', caps[t],
               step[:2], kick, title, dur % where if '%s' in dur else dur, extra,
               ''.join('<li>%s</li>' % x for x in pts), leave, '' if t == 2 else ' bpx-btn--line', ent(contact(about)), cta))
    steps = ''.join('<button type="button"%s aria-pressed="%s">%s</button>'
                    % (' class="is-on"' if t == 0 else '', 'true' if t == 0 else 'false', m[0]) for t, m in enumerate(MANDATES))
    note = ((ent(fl['note']) + ' ') if fl else 'Figures: the BASE standards on this page, each with its source. ') + \
        'Scope and fees are agreed in writing before any work begins.'
    return (
        '<div class="bpx-head"><div><p class="bpx-eb">The Perfect %s ReDesign Studio</p>'
        '<h2 class="bpx-h2 bpx-md__h" id="bp-entry-h"><span>See the gap.</span> <em>Build one solution.</em> <span>Close every gap.</span></h2></div>'
        '<div><p class="bpx-mhead">Three mandates for %s. Each has its own outcome, and each prepares the next.</p></div></div>'
        '<div id="bp-mandates" class="bpx-md"%s>'
        '<div class="bpx-md__steps" role="group" aria-label="The three mandates">%s</div>'
        '<ol class="bpx-tiers bpx-rail">%s</ol><p class="bpx-md__note">%s</p></div>'
        % (ent(name), ent(aud), ' data-floor="1"' if fl else '', steps, ''.join(cards), note))


def work(d, p):
    name, slug = d['nation'], p['slug']
    # v13.7 (the Steward-General, 15 Nov 2026): every button of Co-design it with us opens the Contact page with its
    # intent and the nation filled in, as the other buttons on the blueprint do, never the visitor's email app
    def contact(about):
        return https('https://perfectnations.com/contact/?about=%s&country=%s' % (about, urllib.parse.quote(name, safe='')))
    co = contact('codesigner')
    if sanctioned(slug):
        # v16.26: under comprehensive US sanctions Perfect Nations offers no advisory mandates
        mandates = ('<div class="bpx-head"><div><p class="bpx-eb">The Perfect %s ReDesign Studio</p>'
                    '<h2 class="bpx-h2" id="bp-entry-h">Co-design Perfect %s.</h2></div></div>' % (ent(name), ent(name)))
    else:
        mandates = three_mandates(d, p, contact)
    wx_mail = contact('writing')
    quiet = governed(slug)
    vh = ('The voices imagining Perfect %s.' % name) if quiet else ('The local leaders already building Perfect %s.' % name)
    vp = (caution(slug).get('voices') or ('Every guest may speak under a pen name, at home or abroad. Every guest answers one question: '
                                          '\u201cWhat does %s already own, and how could it pay for a decent life for every citizen?\u201d' % the_name(name))) if quiet else \
        ('Great local leaders: honest, dedicated and committed to basic standards of living for all. Every guest answers one question: '
         '\u201cWhat does %s already own, and how could it pay for a decent life for every citizen?\u201d' % name)
    cd = codesigner(p['codesigner'])
    if quiet and 'pen name' not in cd:
        cd += ' You may take part under a pen name.'
    return (
        '<section class="bpx-band bpx-er bpx-work" id="bp-studio" aria-labelledby="bp-entry-h"><div class="bpx-in">'
        '%s'
        '<div class="bpx-co3"><div class="bpx-co3__top"><h3 class="bpx-co3__h">Co-design it with us</h3><p>%s</p></div><p class="bpx-swipe" aria-hidden="true">Swipe for three ways in</p><ul class="bpx-co3__l bpx-rail">'
        '<li id="bp-writings"><p class="bpx-co3__k">Writings</p><h4>Write Perfect %s into being.</h4>'
        '<p>Up to 1,500 words on your vision of Perfect %s, published with your name.</p>'
        '<a class="bpx-btn bpx-btn--line" href="%s" target="_blank" rel="noopener noreferrer">Submit your writing</a></li>'
        '<li id="bp-voices"><p class="bpx-co3__k">Voices of Perfect Nations <span class="bpx-air"><i aria-hidden="true"></i>Launching soon</span></p>'
        '<h4 id="bp-voices-h">%s</h4>'
        '<p>%s</p>'
        '<div class="bpx-btns"><a class="bpx-btn bpx-btn--line" href="%s" target="_blank" rel="noopener noreferrer">Nominate yourself</a>'
        '<a class="bpx-btn bpx-btn--line" href="%s" target="_blank" rel="noopener noreferrer">Suggest a guest</a></div></li>'
        '<li><p class="bpx-co3__k">Co-designers</p><h4>Join the Design Studio.</h4><p>%s</p>'
        '<a class="bpx-btn bpx-btn--line" href="%s" target="_blank" rel="noopener noreferrer">Become a Co-designer</a></li></ul></div>'
        '</div></section>'
        % (mandates, ent(p['people']),
           ent(name), ent(name), ent(wx_mail), ent(vh), ent(vp), ent(contact('voices')), ent(contact('guest')), raw(cd), ent(co)))


def firms(d):
    """Already working in <Nation> (v11.5): independent firms and social enterprises at work in the nation, in their
    own band directly after 02 Capital and before 03 Solutions (the Steward-General, 9 Nov 2026). They have nothing
    to do with Perfect Nations beyond being identified and highlighted by it, so the one line under the heading says
    so, and nothing in the band suggests they work with, for or through Perfect Nations. The anchor bp-enterprises,
    the heading id bp-ent-h (script.js writes the live heading into it) and the data key enterprises are unchanged."""
    name = d['nation']
    e = d.get('enterprises') or {}
    ents = ''.join('<li><span class="bpx-ent__s">%s</span><h3>%s</h3>%s<a href="%s" target="_blank" rel="noopener noreferrer">%s</a></li>'
                   % (ent(x.get('standard', '')), ent(x['name']), '<p>%s</p>' % ent(x['text']) if x.get('text') else '',
                      ent(https(x['url'], allow_mail=True)), ent(x.get('source') or 'Source'))
                   for x in e.get('items') or [] if x.get('name') and x.get('url'))
    if not ents:
        ents = ('<li class="bpx-ents__none"><h3>The first firms and social enterprises at work in %s are being gathered.</h3>'
                '<p>Name one already at work there: it may be highlighted here, with its source.</p></li>' % ent(the_name(name)))
    # v16.17 (Preeti Sinha, Founder, 4 Dec 2026): "This section should have its own heading like the AI for Dev section
    # and should say Innovators Already Working in [Nation] across all 195 blueprints": an eyebrow and the band heading
    # in the AI band's style; the stored heading ("Already working in the Bahamas.") keeps its article
    heading = e.get('heading') or 'Already working in %s.' % name
    if heading.startswith('Already working in '):
        heading = 'Innovators already working in ' + heading[len('Already working in '):]
    return (
        '<section class="bpx-band bpx-er bpx-firms" id="bp-enterprises" aria-labelledby="bp-ent-h"><div class="bpx-in">'
        '<div class="bpx-ent__h"><div><p class="bpx-eb">Innovators &#183; %s</p><h2 class="bpx-h2 bpx-ent__t" id="bp-ent-h">%s</h2>'
        # v14.4: the line "None is a partner of Perfect Nations." is removed (Preeti Sinha, 21 Nov 2026)
        '<p class="bpx-lead bpx-ent__l">Independent firms and social enterprises already at work in %s, highlighted by Perfect Nations.</p></div>'
        '<a class="bpx-link" href="%s" target="_blank" rel="noopener noreferrer">Suggest an enterprise</a></div>'
        '<p class="bpx-swipe" aria-hidden="true">Swipe for every enterprise</p><ul class="bpx-ents bpx-rail">%s</ul>'
        '</div></section>'
        % (ent(name), ent(heading), ent(name),
           ent(https('https://perfectnations.com/contact/?about=enterprise&country=%s' % urllib.parse.quote(name, safe=''))), ents))


# v16.16 (Preeti Sinha, Founder, 3 Dec 2026): "In each blueprint, I want to add a section to show how AI is helping
# with development. Put it before the enterprises section."
AI_STANDARDS = ('Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood', 'Enablers')
AI_STATUS = {'At scale': 'on', 'In use': 'on', 'Rolling out': 'go', 'Under way': 'go', 'Pilot': 'go'}
AI_ORDER = {s: i for i, s in enumerate(AI_STANDARDS)}
AI_NET = ('<svg class="bpf-ai__net" viewBox="0 0 220 120" aria-hidden="true" focusable="false">'
          '<g class="bpf-ai__ln"><path d="M18 86 62 40 112 70 158 22 204 58"/><path d="M62 40 84 104 112 70 150 96 204 58"/>'
          '<path d="M18 86 84 104"/><path d="M112 70 158 22"/><path d="M150 96 158 22"/></g>'
          '<g class="bpf-ai__nd"><circle cx="18" cy="86" r="4"/><circle cx="62" cy="40" r="5"/><circle cx="84" cy="104" r="4"/>'
          '<circle cx="112" cy="70" r="7"/><circle cx="150" cy="96" r="4"/><circle cx="158" cy="22" r="5"/><circle cx="204" cy="58" r="4"/></g></svg>')


def ai_formal(d):
    """How AI is helping <Nation> develop (v16.16): programmes already using artificial intelligence for the seven
    basic standards of living (and Enablers, for public services that serve no one standard), deployed or piloted
    only, each with its dated source. Data key ai.items in data/<slug>.json: standard, name, who, status
    (At scale, In use, Rolling out, Under way or Pilot), text, figure and label (optional, from the source), source,
    url. Other people's programmes, so the band says AI; Perfect Nations Intelligence is never named here. A nation
    without items has no band yet. Placed before Already working in <Nation>; an Earthrise band between the light
    Concepts and enterprise bands."""
    name = d['nation']
    a = d.get('ai') or {}
    items = [x for x in a.get('items') or [] if x.get('name') and x.get('text') and ok_https(x.get('url'))]
    if not items:
        return ''
    for x in items:
        if x.get('standard') not in AI_STANDARDS:
            sys.exit('%s: ai item %r has the standard %r, not one of %s' % (name, x['name'], x.get('standard'), ', '.join(AI_STANDARDS)))
        if x.get('status') not in AI_STATUS:
            sys.exit('%s: ai item %r has the status %r, not one of %s' % (name, x['name'], x.get('status'), ', '.join(AI_STATUS)))
    items.sort(key=lambda x: AI_ORDER[x['standard']])
    cards = []
    for x in items:
        fig = ''
        if x.get('figure'):
            m = re.match(r'^(?:~|Up to |About )?(?:[A-Z]{1,3}\s?)?[$€£]', x['figure'])
            fig = '<p class="bpf-ai__f"><b%s>%s</b> %s</p>' % (' class="bpx-money"' if m else '', ent(x['figure']), ent(x.get('label') or ''))
        cards.append(
            '<li class="bpf-ai__c"><p class="bpf-ai__k"><span>%s</span><i class="bpf-ai__st bpf-ai__st--%s">%s</i></p>'
            '<h3>%s</h3>%s<p class="bpf-ai__t">%s</p>%s'
            '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a></li>'
            % (ent(x['standard']), AI_STATUS[x['status']], ent(x['status']), ent(x['name']),
               '<p class="bpf-ai__w">%s</p>' % ent(x['who']) if x.get('who') else '', ent(x['text']), fig,
               ent(https(x['url'])), ent(x.get('source') or 'Source')))
    many = len(items) > 1
    return (
        '<section class="bpx-band bpf-ai" id="bp-ai" aria-labelledby="bp-ai-h"><div class="bpx-in">'
        '<div class="bpf-ai__h"><div><p class="bpx-eb">SI for development &#183; %s</p>'
        '<h2 class="bpx-h2" id="bp-ai-h">%s</h2>'
        '<p class="bpx-lead">%s</p></div>%s</div>'
        '%s<ul class="bpf-ai__l bpf-ai__l--n%d%s">%s</ul>'
        '<div class="bpf-ai__ft"><a class="bpx-link" href="https://perfectnations.com/innovators/">SI at work in every nation</a>'
        '<a class="bpx-link" href="%s" target="_blank" rel="noopener noreferrer">Suggest an SI programme</a></div>'
        '</div></section>'
        % (ent(name), ent(re.sub(r'\bAI\b', 'SI', a.get('heading') or '') or 'How super intelligence (SI) is helping %s develop.' % the_name(name)),
           ent(a.get('lead') or 'Programmes already at work for food, water, shelter, energy, education, health and livelihood, each with its source. Each keeps its own word for its technology.'),
           AI_NET, '<p class="bpx-swipe" aria-hidden="true">Swipe for every programme</p>' if many else '',
           min(len(items), 4), ' bpx-rail' if many else '', ''.join(cards),
           ent(https('https://perfectnations.com/contact/?about=innovator&country=%s' % urllib.parse.quote(name, safe='')))))


# The second Nation Portrait, the flag edition (painted 31 October 2026; the Steward-General, 8 Nov 2026: "a
# second set of the 40 nations portraits with the flag imagery ... for other parts in the blueprints").
# It closes the page, beside "Design Perfect <Nation> with us". The file is uploaded to the Media Library in
# November 2026 as pn-portrait-flag-<slug>.png (1264 px square, from its Canva link in the Project doc
# claude/nation-portraits-v4-canva.md); until it is there, the figure removes itself and the close keeps
# one column. Afghanistan, Kenya and Rwanda gained their flag editions on 7 Dec 2026 (Preeti Sinha, Founder: "Yes all 3.
# For Afghanistan use former islamic republic flag"), carried in their own files as "flag_portrait".
FLAG_EDITION = ('angola', 'bangladesh', 'barbados', 'botswana', 'brazil', 'burundi', 'colombia', 'cote-divoire', 'dr-congo', 'ecuador', 'egypt', 'eswatini', 'ethiopia', 'fiji', 'ghana', 'india', 'indonesia', 'jamaica', 'jordan', 'lesotho', 'madagascar', 'malawi', 'mexico', 'morocco', 'mozambique', 'namibia', 'nigeria', 'pakistan', 'philippines', 'republic-of-congo', 'senegal', 'somalia', 'south-africa', 'south-sudan', 'sri-lanka', 'tanzania', 'uganda', 'ukraine', 'vietnam', 'zambia', 'zimbabwe')
# v16.17 (4 Dec 2026): the 41 flag editions were uploaded to the Media Library on 4 Dec 2026 (ids 18949 to 18989),
# so they live in the December 2026 folder; Barbados (painted 14 Nov 2026) joins the 40.
FLAG_DIR = 'https://perfectnations.com/wp-content/uploads/2026/12/'


# 23 Dec 2026 (Preeti Sinha, President and CEO): a flag edition shows only for the nations listed under "shown" in
# data/flag-editions.json, always with the note there. A flag_portrait in a nation file is not enough by itself.
FLAG_RULES = json.loads((DATA / 'flag-editions.json').read_text(encoding='utf-8'))


def flag_fig(name, slug, title, fp=None):
    if slug not in FLAG_RULES['shown']:
        return ''
    # v16.17: a nation painted later carries its own flag edition in tools/nation/<slug>.json as "flag_portrait"
    # {"image": the 768 px copy, ending -768x768.png}, so no list needs editing when the scheduled task adds one
    img = (fp or {}).get('image') or ''
    if ok_https(img) and img.endswith('-768x768.png'):
        u = img[:-len('-768x768.png')]
    elif slug in FLAG_EDITION:
        u = FLAG_DIR + 'pn-portrait-flag-' + slug
    else:
        return ''
    return (
        '<figure class="bpx-port bpx-port--flag"><span class="bpx-frame">'
        '<img src="%s-768x768.png" srcset="%s-300x300.png 300w, %s-768x768.png 768w" sizes="(min-width:960px) 250px, 190px" '
        'alt="%s, flag edition: the nation portrait of %s painted with its flag" width="768" height="768" loading="lazy" decoding="async" '
        'onerror="var f=this.closest(\'figure\');if(f){f.remove();}"></span>'
        '<figcaption class="bpx-frame__cap">%s<small>Nation Portrait, flag edition &#183; '
        '<a href="https://perfectnations.com/art-of-nations/" target="_blank" rel="noopener noreferrer">Art of Nations</a></small>'
        '<span style="display:block;margin-top:6px;font-size:.78rem;font-weight:400;line-height:1.4">%s</span></figcaption></figure>'
        % (u, u, u, ent(title), ent(name), ent(title), ent(FLAG_RULES['note'])))


def committed(s):
    """v11.5: the Sources name the list as visitors see it: "each register line" (or entry) becomes "each line of
    Capital already committed". Only the name of the list changes; every source, date and figure is kept."""
    return re.sub(r'\beach register (line|entry)\b', r'each \1 of Capital already committed', plain(s))


def close(d, p):
    name, slug = d['nation'], p['slug']
    srcs = ''.join('<li>%s</li>' % raw(committed(s)) for s in p['sources'])
    return (
        '<section class="bpx-band bpx-dp bpx-close" aria-labelledby="bp-close-h"><div class="bpx-in bpx-close__grid"><div class="bpx-close__words">'
        '<p class="bpx-eb">%s ReDesign Studio is open</p><h2 class="bpx-h2" id="bp-close-h">Design Perfect %s with us.</h2>'
        '<p class="bpx-lead">%s</p><div class="bpx-btns">'
        '<a class="bpx-btn" href="https://perfectnations.com/design-studio/" target="_blank" rel="noopener noreferrer">Enter the ReDesign Studio</a>'
        '<a class="bpx-btn bpx-btn--line" href="https://perfectnations.com/contact/?nation=%s" target="_blank" rel="noopener noreferrer">Write to us</a></div>'
        '<div class="bpx-btns bpx-btns--az">%s<a class="bpx-btn bpx-btn--line" href="https://perfectnations.com/blueprints/" target="_blank" rel="noopener noreferrer">All 195 nations</a></div>'
        '<details class="bpx-sources" id="bp-sources"><summary>Sources</summary><ol>%s</ol></details></div>%s</div></section>'
        '<div class="bpx-toast" id="bp-toast" role="status" aria-live="polite" hidden><span>Opening your email app. If nothing opens, write to <b>contact@perfectnations.com</b></span>'
        '<button type="button" id="bp-toast-copy">Copy address</button><button type="button" class="bpx-x" id="bp-toast-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>'
        % (ent(the_title(name)), ent(name), ent(one_line(p['close_lead'])), urllib.parse.quote(slug), prev_next(slug), srcs,
           flag_fig(name, slug, (p.get('portrait') or {}).get('title') or ('%s in Bloom' % name))))


RULE = '<div class="bpx-rule" aria-hidden="true"></div>'


# ---------------------------------------------------------------- the page

NEIGHBOURS = {}


def neighbours(slug):
    """v14.6: the blueprints before and after this one, in alphabetical order of the names visitors see (accents set
    aside, so Côte d’Ivoire follows Costa Rica and Türkiye follows Tunisia). The order wraps: Zimbabwe leads to
    Afghanistan. Paths come from window.PNHG_CFG.paths in pages/home-hero.html (Côte d’Ivoire lives at cote-d-ivoire)."""
    if not NEIGHBOURS:
        src = (PAGES / 'home-hero.html').read_text(encoding='utf-8')
        c = re.search(r'window\.PNHG_CFG=(\{.*?\});\s*\n', src, re.S)
        paths = json.loads(c.group(1)).get('paths', {}) if c else {}
        rows = []
        for sl in open_slugs():
            f = DATA / ('%s.json' % sl)
            if f.exists():
                nm = json.loads(f.read_text(encoding='utf-8'))['nation']
                key = unicodedata.normalize('NFKD', plain(nm)).encode('ascii', 'ignore').decode().lower()
                rows.append((key, sl, nm, 'https://perfectnations.com/blueprints/%s/' % paths.get(sl, sl)))
        rows.sort()
        for i, r in enumerate(rows):
            NEIGHBOURS[r[1]] = (rows[i - 1][2:], rows[(i + 1) % len(rows)][2:])
    return NEIGHBOURS.get(slug)


def prev_next(slug):
    nb = neighbours(slug)
    if not nb:
        return ''
    (pn, pu), (nn, nu) = nb
    return ('<nav class="bpx-pn" aria-label="Blueprints, A to Z">'
            '<a class="bpx-btn bpx-btn--line bpx-pn__a bpx-pn__a--prev" href="%s" rel="prev" aria-label="Previous blueprint: %s">%s</a>'
            '<a class="bpx-btn bpx-btn--line bpx-pn__a" href="%s" rel="next" aria-label="Next blueprint: %s">%s</a></nav>'
            % (pu, ent(pn), ent(pn), nu, ent(nn), ent(nn)))


def open_slugs():
    man = json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))
    out = []
    for key, v in man['pages'].items():
        m = re.match(r'^pages/blueprint-([a-z-]+)\.html$', v.get('file', ''))
        if key.startswith('pn-bp-') and m:
            out.append(m.group(1))
    return sorted(set(out))


# ---------------------------------------------------------------- v16: the formal blueprint (Albania first)
# Preeti Sinha, Founder, 27-29 Nov 2026: bolder headlines, bigger type, fewer facts; the Newswire prominent;
# the Solutions, the capital already committed and the Living Line in the Data Room; the national symbols after the
# assets; one mandate, the <Nation> Accord, convened by Perfect Nations. "Make the Albania page live" (29 Nov 2026).
# Only the nations in FORMAL are built this way; every other blueprint keeps v15.
FORMAL = {'albania', 'barbados'}
# v16.5 (Preeti Sinha, Founder, 3 Dec 2026: "take out the co-designers ... and the redesign studio mandate options ... leave all
# the attractive elements in there and make it ... extremely attractive to the government of Barbados ... as well as all the
# funders and investors"): the flagship formal blueprint. On top of the formal bands it keeps the stars, the
# enterprises and the Nation Portrait, and adds the nation's record of landmarks (capital.landmarks), a milestone in the
# National Day band (milestone in tools/nation/<slug>.json) and Government Access in the Data Room.
FLAGSHIP = {'barbados'}
# v16.14 (Preeti Sinha, Founder, 3 Dec 2026: "Ok I am satisfied with the Barbados blueprint. Now build up all the other 195
# blueprints to the standard of the Barbados blueprint. Start alphabetically."): every nation is built on the flagship
# layout. Each band shows when the nation has its content (the record of landmarks, the symbols, the milestone, the
# Blueprint in brief in the Letter, Concepts, the Data Room page) and stays out until it does, so the nations fill in
# alphabetically without a second layout.
FORMAL = FLAGSHIP = {f.stem for f in (Path(__file__).resolve().parent / 'nation').glob('*.json')
                     if (Path(__file__).resolve().parent.parent / 'data' / (f.stem + '.json')).exists()}
FORMAL_VERSION = '16.31'  # 16.31: one way to join: the development partners' panel becomes one line under Join the Design Studio (Preeti Sinha, 25 Dec 2026). 16.30: no padlocks in the Design Studio band: each part is a link that opens in the app, free to every Co-Designer; the deals coming to market, kept by Perfect Nations, are one line above the briefing button (Preeti Sinha, 25 Dec 2026). 16.29: the greeting of the Letter opens the full Letter, now a post for every nation (Preeti Sinha, 25 Dec 2026); 16.28: one open Design Studio: everyone who joins is a Co-Designer, free; Coming to market counts the deals on the way and asks for a nation briefing, in place of the PN Pipeline card, which Perfect Nations keeps (Preeti Sinha, Chief Designer, 23 Dec 2026).  # 16.27: a nation with its landmark deals (capital.landmarks) shows them in place of the rolling Newswire, so its blueprint needs no continuous news updates; the flag edition, the seal and Get State of Nations move to the landmarks band; a nation without landmarks keeps the Newswire until they are written (Preeti Sinha, President and CEO, 22 Dec 2026: "Remove the continuous updates deals ... modify that to permanent landmark deals").  # 16.26: the cautious register for the 71 nations in data/caution.json: no ruler, photograph or greeting on the National Day band, the Letter to the people, the mandates to partners and investors (none under comprehensive US sanctions), a pen name for every Co-designer and Voice, no government said to confirm the estimate (Preeti Sinha, President and CEO, 19 Dec 2026: "There should be a cautious tone to these blueprints and the deals").  # 16.25: Perfect <Nation> Design Studio shows how many more deals the nation has in the Perfect Nations deal database (IFC, DFC and INDIGO), from its snapshot, read again after the page loads every 15 minutes; members open them in the app (Preeti Sinha, President and CEO, 17 Dec 2026: "For blueprints yes n more deals... in deal database").  # 16.24: Enter Perfect <Nation> opens the nation's Data Room in the Perfect Nations app, for every nation (Preeti Sinha, 17 Dec 2026: "Move the Data Rooms into the app's Co-Designer tier").  # 16.23: the Design Studio band in the app's three tiers: Visitors see a first look, Members (free, in the Perfect Nations app) see every deal, Co-Designers (by invitation) see everything; Join Perfect Nations, free and Become a Co-Designer open the app; the Letter is signed President and CEO (Preeti Sinha, 16 Dec 2026: "This section needs updating on all blueprints to align with Visitor, Member and Co-Designer" and "Yes change everywhere to President and CEO on website and app").  # 16.22: the band reads SI for development and How super intelligence (SI) is helping <nation> develop; each programme keeps its own word for its technology (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "Use SI everywhere instead of AI only leave AI where needed for fundraising under AI grants").  # 16.21.1: a name that takes the article reads with it in nine more places ("Who is financing the Holy See.", "What the Bahamas owns"), through the_name() (the Nation Stewards, 6 Dec 2026; the Blueprints Steward, 7 Dec 2026).  # 16.21: the band reads Perfect <Nation> Design Studio, under the gold line Design Perfect <Nation>, together (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026).  # 16.20: the Data Room becomes Perfect <Nation>, under the Perfect Nations Design Studio; Become a Co-Designer (free, by invitation) in place of Join as a Deal Maker and Join the Deal Maker Portal; officials join as Co-Designers; the Letter is signed Founder and Chief Designer (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026).  # 16.19: the BASE standards, never a count of seven: the stars panel reads "Every BASE standard, with its source" (Preeti Sinha, Founder, 5 Dec 2026).  # 16.18: Innovators already working in <Nation> with its own eyebrow; the portrait line one size smaller and tighter, like a subheading (Preeti Sinha, Founder, 4 Dec 2026)  # 16.17: Innovators already working in <Nation>, with its own eyebrow; the Nation Portrait is larger and carries one poetic line on the national symbols and assets it portrays; the flag edition (41 nations) opens Who is financing <Nation> (Preeti Sinha, Founder, 4 Dec 2026)  # 16.16: How AI is helping <Nation> develop, before Already working in <Nation> (Preeti Sinha, Founder, 3 Dec 2026)  # 16.15: a Newswire headline in another language shows in English (title_en, translated by Perfect Nations), with the source's own words in small type under it, named by language (Preeti Sinha, Founder, 3 Dec 2026: "Should we have English translation, at least of the headlines")  # 16.14: all 195 nations on the flagship layout (Preeti Sinha, Founder, 3 Dec 2026)  # 16.13: the <Nation> Blueprint in brief moves into the Letter as its blueprint panel, and its band is gone; the Concept leaves the Letter and stays in Concepts for <Nation> (Preeti Sinha, Founder, 3 Dec 2026)  # 16.12: the Letter carries the nation's Concept as a blueprint panel, The <Nation> Blueprint over the Concept's title; the Barbados Letter refined to one page (Preeti Sinha, Founder, 3 Dec 2026)  # 16.11: the <Nation> Blueprint in brief (data key brief, the flagship); Perfect Nations(R) Intelligence as a slim Earthrise band; the Blueprint band reads Contact Perfect Nations alone (Preeti Sinha, Founder, 3 Dec 2026)  # 16.10: Already working in <Nation> rotates as a carousel, every enterprise ever found kept (Preeti Sinha, Founder, 3 Dec 2026)  # 16.9: The <Nation> Blueprint band made neutral (Perfect Nations can convene; Contact Perfect Nations; no Convened by, no Scope and fees); 03 Perfect Capita with BASE, the Basic Standards for Everyone; the Letter above the stars (Preeti Sinha, Founder, 3 Dec 2026)  # 16.8: Enter the <Nation> Data Room, where the nation has its Data Room page (pn-dr-<slug> in the manifest), Barbados first (Preeti Sinha, Founder, 3 Dec 2026)  # 16.7: The Perfect Nations(R) Wire . <Nation>, and Read the Perfect Nations(R) Wire  # 16.6: The <Nation> Blueprint, Financing Basic Standards of Living for All, in place of the Accord; Join as a Deal Maker in place of Open the Data Room; Perfect Nations(R) Intelligence alone on the Newswire card; Get State of Nations, free (Preeti Sinha, Founder, 3 Dec 2026)  # 16.5: the flagship formal blueprint, Barbados first (Preeti Sinha, Founder, 3 Dec 2026)  # 16.4: 16.4: Perfect Nations Intelligence in place of the Nation Steward, no character line; Deal Notes and External article on the Newswire (Preeti Sinha, 30 Nov 2026)  # 16.3: the Solutions leave the Data Room; the nation's approved Concepts show, free, as Concepts for <Nation> (Preeti Sinha, 30 Nov 2026)  # 16.2: "Every development loan, bond, grant and guarantee" (Preeti Sinha, 29 Nov 2026: use the word development)


def hero_formal(d, p):
    name = d['nation']
    rec = [x for x in (d.get('capital') or {}).get('record') or [] if x.get('value') and x.get('text') and ok_https(x.get('url'))]
    fig = ''
    if rec:
        x = rec[0]
        fig = ('<div class="bpf-fig"><b class="bpx-money">%s</b><span>%s</span>'
               '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a></div>'
               % (ent(x['value']), ent(x['text']), ent(https(x['url'])), ent(x.get('source') or 'Source')))
    long_name = ' is-long' if len(name) > 11 else ''
    return (
        '<section class="bpx-band bpx-er bpx-hero bpf-hero" aria-labelledby="bp-h1"><div class="bpx-in bpx-hero__grid">'
        '<div class="bpx-hero__head"><div class="bpx-kick"><span class="bpx-cup">%s</span><p class="bpx-eb">%s</p></div>'
        '<h1 class="bpx-h1%s" id="bp-h1">%s</h1><p class="bpx-hero__nation">%s</p>%s'
        '<div class="bpx-btns bpf-ctas">%s'
        # v16.6 (Preeti Sinha, Founder, 3 Dec 2026): "open Data room should be join as a deal-maker"
        # v16.20 (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026): no fees; the second membership is the
        # Co-Designer, by invitation, in the Perfect Nations Design Studio
        '<a class="bpx-btn bpx-btn--line" href="https://app.perfectnations.com/co-designer" target="_blank" rel="noopener">Become a Co-Designer</a></div></div>'
        '<div class="bpx-globe-cell"><div class="bpx-globe" id="%s-globe" role="img" aria-label="%s, in gold on the globe">'
        '%s<canvas class="bpx-globe__still"></canvas><canvas class="bpx-globe__gl"></canvas></div></div>'
        '</div></section>'
        % (cup(), ent(p['eyebrow']), long_name, ent(name), ent((d.get('hero') or {}).get('lead', '')), fig,
           '<a class="bpx-btn" href="#bp-record">See the landmark deals</a>' if landmarks(d) else
           '<a class="bpx-btn" href="#bp-newswire">Read the Perfect Nations&#174; Wire</a>',
           p['slug'], ent(name), globe_svg(p['slug'], p['globe'])))


def landmarks(d):
    """v16.27: the landmark deals a nation shows, each with a year, a title and an https source."""
    return [x for x in (d.get('capital') or {}).get('landmarks') or [] if x.get('year') and x.get('title') and ok_https(x.get('url'))]


def newswire_formal(d, p):
    # v16.27 (Preeti Sinha, President and CEO, 22 Dec 2026): the landmark deals replace the rolling Newswire
    if landmarks(d):
        return ''
    name = d['nation']
    steward = d.get('steward') or {}
    rows = []
    for w in d.get('newswire') or []:
        if not (w.get('title') and ok_https(w.get('url'))):
            continue
        cls = ' class="bpf-more" hidden' if len(rows) >= 4 else ''
        tm = '<time datetime="%s">%s</time>' % (ent(w.get('date', '')), ent(w.get('label') or short_date(w.get('date'))))
        if has_dn(w):
            n = int(w['dn'])
            rows.append('<li%s>%s<a href="%s%s">%s</a><span class="bpf-src"><b class="bpx-dn">%s</b>%s</span></li>'
                        % (cls, tm, SON_URL, dn_href(w), wire_title(w['dn_title'], w.get('dn_figure')), dn_label(w), ext_link(w)))
        else:
            head, orig = wire_head(w, 'bpf-orig')
            rows.append('<li%s>%s<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>%s<span class="bpf-src"><i class="bpx-xl">External article</i> %s</span></li>'
                        % (cls, tm, ent(https(w['url'])), head, orig, ent(w.get('source', ''))))
    if not rows:
        rows = ['<li><b>The first sourced news for %s is in review.</b></li>' % ent(name)]
    more = ('<button type="button" class="bpf-all" data-more="%d">All %d stories</button>' % (len(rows), len(rows))) if len(rows) > 4 else ''
    # v16.4 (Preeti Sinha, 30 Nov 2026): Perfect Nations Intelligence, the seal of the logo, in place of the Nation Steward
    # v16.6 (Preeti Sinha, Founder, 3 Dec 2026): "Just say Perfect Nations (R) Intelligence"
    stew = '<div class="bpx-stew bpf-stew bpx-pni">%s<p><b>Perfect Nations&#174; Intelligence</b></p></div>' % pni_seal()
    disclose = ''
    # v16.17 (Preeti Sinha, Founder, 4 Dec 2026): the flag edition of the Nation Portrait "On the top above or with who
    # is financing [nation]": beside the heading on a laptop, above it on a phone. Only where the flag edition is painted.
    flag = flag_fig(name, p.get('slug') or '', (p.get('portrait') or {}).get('title') or ('%s in Bloom' % name), p.get('flag_portrait'))
    return (
        '<section class="bpx-band bpx-iv bpf-nw" id="bp-newswire" aria-labelledby="bp-nw-h"><div class="bpx-in">'
        '<div class="bpf-nw__top%s"><div class="bpf-nw__head"><div><p class="bpx-eb">The Perfect Nations&#174; Wire &#183; %s</p><h2 class="bpx-h2" id="bp-nw-h">Who is financing %s.</h2>'
        '<p class="bpx-lead">Every development loan, bond, grant and guarantee for %s, as it is announced, each dated and sourced.</p></div>%s</div>%s</div>'
        '<ul class="bpf-wire">%s</ul>'
        # v16.6 (Preeti Sinha, Founder, 3 Dec 2026): "Follow Barbados should be Get State of Nations - Free"
        '<div class="bpf-nw__foot">%s<a class="bpx-btn" href="https://perfectnations.com/subscribe/">Get State of Nations &#183; free</a></div>%s'
        '</div></section>'
        % (' bpf-nw__top--port' if flag else '', ent(name), ent(the_name(name)), ent(the_name(name)), stew, flag, ''.join(rows), more, disclose))


def symbols_formal(d):
    syms = [s for s in d.get('symbols') or [] if s.get('title')]
    if not syms:
        return ''
    cards = []
    for s in syms:
        if ok_https(s.get('img')):
            art = '<img src="%s" alt="%s" width="120" height="120" loading="lazy" decoding="async">' % (ent(https(s['img'])), ent(s.get('alt') or s['title']))
        else:
            art = '<span class="bpf-sym__type" aria-hidden="true">%s</span>' % ent(s.get('mark') or s['title'][:1])
        cards.append('<li class="bpf-sym%s">%s<p><i>%s</i><b>%s</b></p></li>'
                     % (' is-flag' if s.get('flag') else '', art, ent(s.get('kicker') or ''), ent(s['title'])))
    track = ''.join(cards)
    return (
        '<section class="bpf-syms" aria-labelledby="bp-sym-h"><div class="bpx-in bpf-syms__in">'
        '<p class="bpf-syms__h" id="bp-sym-h"><span>The symbols of %s</span><i>%s</i></p></div>'
        '<div class="bpf-syms__view"><ul class="bpf-syms__track">%s%s</ul></div>'
        '</section>'
        % (ent(d['nation']), ent(d.get('name_native') or ''), track, track.replace('<li class="bpf-sym', '<li aria-hidden="true" class="bpf-dup bpf-sym')))


def dataroom_formal(d, p, flagship=False):
    name, slug = d['nation'], p['slug']
    cov = d.get('coverage') or {}
    g, bind = standards(d)
    gap = ''
    if bind and cov.get('gap'):
        x = g[bind]
        src = ('<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(x['url'])), ent(x.get('source') or 'Source'))
               if ok_https(x.get('url')) else ent(x.get('source') or ''))
        gap = ('<div class="bpf-gap"><p class="bpx-eb">The gap &#183; %s</p><b>%s</b><span>%s</span><small>%s</small></div>'
               % (lab(bind), ent(cov['gap']), ent(gap_label(cov.get('gap_text'), cov['gap'])), src))
    n_assets = len([a for a in (d.get('assets') or {}).get('items') or [] if a])
    n_lines = len([x for x in (d.get('capital') or {}).get('register') or [] if x.get('name') and x.get('url')])
    # v16.30 (Preeti Sinha, Chief Designer, 25 Dec 2026: "why is the design studio showing still with locked material ...
    # Free to co-designers and pipeline only for me"): an arrow in place of the padlock, and each part is a link
    go = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 17L17 7M9 7h8v8"/></svg>'
    way = ''
    # v16.3: the Solutions leave the Data Room: the approved ones are Concepts, free (concepts_formal)
    rooms = [('Capital already committed', 'Who already finances %s, line by line, as a spreadsheet' % the_name(name), '%d lines' % n_lines),
             ('The Living Line', 'Food, water, shelter, energy, education, health and livelihood', 'BASE standards'),
             ('The Asset Ledger', 'What %s owns, with its source' % the_name(name), '%d assets' % n_assets)]  # v16.11: "Capitalize A and L" (Preeti Sinha, 3 Dec 2026)
    gov = also = ''
    if flagship:
        # v16.5: on the flagship the stars carry the gap, so the Data Room opens with its rooms alone
        gap = ''
        n_way = coming_count(slug, name)
        if n_way and not sanctioned(slug):
            # v16.30: the count alone, outside the parts a Co-Designer opens
            way = ('<p class="bpf-way"><b>%s coming to market for %s.</b> <span>Perfect Nations keeps this list and shares it by briefing.</span></p>'
                   % ('1 deal is' if n_way == 1 else '%d deals are' % n_way, ent(the_name(name))))
    # v16.8 (Preeti Sinha, Founder, 3 Dec 2026: the cards should match the Data Room): where the nation has its own Data
    # Room page, each card counts what that room holds, from the free counts the page itself publishes (dr-data, "cnt").
    # The asset ledger there is the full one (29 assets for Barbados), not only the assets this blueprint shows.
    cnt = dataroom_counts(slug)
    if cnt:
        n_cap = (cnt.get('cap') or {}).get('all')
        n_al = (cnt.get('al') or {}).get('all')
        fixed = []
        for t, s, c in rooms:
            if t == 'Capital already committed' and n_cap:
                c = '%d lines' % n_cap
            elif t == 'The Asset Ledger' and n_al:
                c = '%d assets' % n_al
            fixed.append((t, s, c))
        rooms = fixed
    # v16.25 (Preeti Sinha, President and CEO, 17 Dec 2026: "For blueprints yes n more deals... in deal database"): the
    # deals for the nation in the Perfect Nations deal database beyond its own register (IFC, DFC and INDIGO), counted
    # from its snapshot (tools/site_data.py) and read again after the page loads; members open them in the app.
    more = more_deals(slug)
    if more > 0:
        rooms.append(('More deals for %s' % the_name(name),
                      'In the Perfect Nations deal database, from IFC, DFC and INDIGO',
                      '%s more deals' % '{:,}'.format(more)))
    if flagship:
        q = urllib.parse.quote(name)
        # v16.17 (Preeti Sinha, Founder, 4 Dec 2026): where a nation's government is not recognised, the panel is written
        # to the nation, naming no authority (tools/nation/<slug>.json "gov_access", Afghanistan first)
        who = raw(p['gov_access']) if p.get('gov_access') else 'Ministries and agencies of the Government of %s' % ent(the_name(name))
        # v16.20 (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026): officials join as Co-Designers, by invitation
        gov = ('<p class="bpf-gov"><b>For the Government of %s</b><span>%s join as Co-Designers, free.</span>'
               '<a href="https://perfectnations.com/contact/?about=nations-access&amp;country=%s">Write to Perfect Nations</a></p>'
               % (ent(the_name(name)), who, q)) if not p.get('gov_access') else (
              '<p class="bpf-gov"><b>For %s</b><span>%s join as Co-Designers, free.</span>'
              '<a href="https://perfectnations.com/contact/?about=nations-access&amp;country=%s">Write to Perfect Nations</a></p>'
              % (ent(name), who, q))
        # v16.26: in the cautious register the panel never addresses the nation's government. v16.31 (Preeti Sinha, 25 Dec
        # 2026: "what is different for someone to join the design studio and for development partners to join"): everyone
        # joins the same way, so the partners' panel is gone and one line under Join says it is open to them too; none
        # under comprehensive US sanctions. A gov_access line she chose for a nation (Afghanistan, 4 Dec 2026) stays.
        if governed(slug) and not p.get('gov_access'):
            gov = ''
            if not sanctioned(slug):
                also = '<p class="bpf-also">Open to all, including development partners and investors working in %s.</p>' % ent(the_name(name))
    # v16.8 (Preeti Sinha, Founder, 3 Dec 2026: "on the Barbados blueprint, there should be a button for me to enter the
    # data room"): where the nation has its own Data Room page (pn-dr-<slug>, built by tools/build_data_room.py), the
    # band opens it first. Everyone may enter: the first lines of each room are free, and members and administrators
    # see the whole room there. The two portals follow as line buttons.
    room_url = dataroom_url(slug)
    # Preeti Sinha, Founder, 3 Dec 2026: "Say enter the Barbados data room"
    # v16.20 (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026): "change the data room title to Perfect (the
    # nation), so Perfect Barbados or Perfect Algeria, Perfect Nations Design Studio"
    # v16.24 (Preeti Sinha, 17 Dec 2026: "Move the Data Rooms into the app's Co-Designer tier"): Enter Perfect <Nation>
    # opens the nation's Data Room in the Perfect Nations app, for every nation; Co-Designers see every room there.
    enter = ('<a class="bpx-btn" href="https://app.perfectnations.com/dataroom/%s" target="_blank" rel="noopener">Enter Perfect %s</a>'
             % (ent(slug), ent(name)))
    return (
        '<section class="bpx-band bpx-lg bpf-dr" id="bp-dataroom" aria-labelledby="bp-dr-h"><div class="bpx-in">'
        # v16.21 (Preeti Sinha, Founder and Chief Designer, 6 Dec 2026): "I would like the design studio to be in the same
        # font and next to the nation. So Perfect Barbados Design Studio. The smaller gold line can read something like,
        # Design perfect Barbados together." ... "And the same across all blueprints."
        '<div class="bpf-dr__grid%s">%s<div class="bpf-dr__room"><p class="bpx-eb">Design Perfect %s, together</p>'
        '<h2 class="bpx-h2" id="bp-dr-h">Perfect %s Design Studio.</h2>'
        '<p class="bpx-lead">The full blueprint of %s, for those who will design and finance it. Everyone who joins is a Co-Designer, free, and opens every part below, line by line.</p>'
        '<ul class="bpf-rooms">%s</ul>%s'
        # v16.6 (Preeti Sinha, Founder, 3 Dec 2026): "first one join the observer portal second one join the deal maker portal"
        # v16.20: the second is Become a Co-Designer (Membership, by invitation; no fees)
        # v16.23 (Preeti Sinha, 16 Dec 2026: "This section needs updating on all blueprints to align with Visitor, Member and
        # Co-Designer"): the three tiers of the Perfect Nations app. Join Perfect Nations, free (Members) and Become a
        # Co-Designer open the app; the WordPress memberships are off.
        '<div class="bpx-btns">%s<a class="bpx-btn%s" href="https://app.perfectnations.com/sign-in" target="_blank" rel="noopener">Join the Design Studio, free</a>%s'
        # v16.28 (Preeti Sinha, Chief Designer, 23 Dec 2026): one community, everyone a Co-Designer; the Pipeline is kept by
        # Perfect Nations, and a briefing on the nation is asked for (never under comprehensive US sanctions)
        '%s</div>%s</div></div>'
        '</div></section>'
        % (' bpf-dr__grid--solo' if not gap else '', gap, ent(name), ent(name), ent(the_name(name)),
           ''.join('<li><a href="%s" target="_blank" rel="noopener">%s<b>%s</b><span>%s</span><em%s>%s</em></a></li>'
                   % (('https://app.perfectnations.com/register?nation=%s&amp;name=%s' % (ent(slug), urllib.parse.quote(name)))
                      if t.startswith('More deals for') else 'https://app.perfectnations.com/dataroom/%s' % ent(slug), go, ent(t), ent(s), (' data-pn-more="%s"' % ent(slug)) if t.startswith('More deals for') else '', ent(c))
                   for t, s, c in rooms), way,
           enter, ' bpx-btn--line' if enter else '', also,
           '' if sanctioned(slug) else '<a class="bpx-btn bpx-btn--line" href="https://perfectnations.com/contact/?about=briefing&amp;country=%s">Request a nation briefing</a>' % urllib.parse.quote(name),
           gov))


def more_deals(slug):
    """v16.25: the nation's deals in the Perfect Nations deal database beyond its own register lines there (IFC, DFC
    and INDIGO), from the website's snapshot; 0 when it cannot be read."""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import site_data
    sn = site_data.load('nations')
    if not sn or slug not in sn.get('n', {}):
        return 0
    deals, register = sn['n'][slug][0], sn['n'][slug][1]
    return max(0, int(deals) - int(register))


def more_js(slug):
    """v16.25: the script that reads the snapshot again after the page loads and writes the nation's count."""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import site_data
    return site_data.LOADER_JS + (
        "window.pnSnap('nations', function (N) {\n"
        "  var el = document.querySelector('[data-pn-more=\"%s\"]'), r = N.n ? N.n['%s'] : null;\n"
        "  if (!el || !r) { return; }\n"
        "  var m = r[0] - r[1];\n"
        "  if (m > 0) { el.textContent = m.toLocaleString('en-US') + ' more deals'; }\n"
        "});\n" % (slug, slug))


def dataroom_counts(slug):
    """v16.8: the free counts the nation's Data Room page publishes (pages/data-room-<slug>.html, the dr-data JSON,
    key "cnt": cap, al and pl, each with "all"), or {} if the nation has no Data Room page."""
    if not dataroom_url(slug):
        return {}
    path = PAGES / ('data-room-%s.html' % slug)
    if not path.exists():
        return {}
    m = re.search(r'<script type="application/json" id="dr-data">(.*?)</script>', path.read_text(encoding='utf-8'), re.S)
    try:
        return (json.loads(m.group(1)) or {}).get('cnt') or {} if m else {}
    except ValueError:
        return {}


def dataroom_url(slug):
    """v16.8: the address of the nation's Data Room page, from pn-dr-<slug> in pages/manifest.json, or '' if it has none."""
    man = json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))
    url = ((man.get('pages') or {}).get('pn-dr-' + slug) or {}).get('url') or ''
    return url if url.startswith('https://perfectnations.com/') else ''


SHOWN_ROWS = ('The challenge', 'The deal that shows it can work')


def concept_rows(rows):
    """v16.6 (Preeti Sinha, Founder, 3 Dec 2026: "Compact the concept note"): the challenge and the deal that shows it
    can work stay in view; what Perfect Nations proposes, who could take it forward and the first step open with
    Read the full Concept. Every word of the approved Concept stays on the page."""
    dl = lambda rs: '<dl>%s</dl>' % ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % (ent(t), v) for t, v in rs)
    shown = [r for r in rows if r[0] in SHOWN_ROWS]
    rest = [r for r in rows if r[0] not in SHOWN_ROWS]
    if not rest:
        return dl(rows)
    return '%s<details class="bpf-con__more"><summary>Read the full Concept</summary>%s</details>' % (dl(shown), dl(rest))


def concepts_formal(d, son):
    """v16.3 (Preeti Sinha, Founder, 30 Nov 2026): Concepts for <Nation>, the ideas Perfect Nations proposes for
    the nation, not yet in place, free to read. Only the Concepts she has approved (tools/concepts.py); none, no band."""
    import concepts as CONCEPTS
    name = d['nation']
    cs = CONCEPTS.for_nation(name, son)
    if not cs:
        return ''
    cards = []
    for c in cs:
        at = CONCEPTS.STATUS.index(c['status'])
        path = ''.join('<li%s>%s</li>' % (' class="is-on" aria-current="step"' if i == at else (' class="is-done"' if i < at else ''), ent(x))
                       for i, x in enumerate(CONCEPTS.STATUS))
        s0 = (c['sources'] or [{}])[0]
        rows = []
        ch = ent(c['challenge'])
        if ok_https(s0.get('url')):
            ch += ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(s0['url'])), ent(s0.get('label') or 'Source'))
        rows.append(('The challenge', ch))
        rows.append(('What Perfect Nations proposes', ent(c['proposes'])))
        rows.append(('Who could take it forward', ent(c['who'])))
        rows.append(('The first step', ent(c['first'])))
        pr = c.get('proof') or {}
        if pr.get('name') and ok_https(pr.get('url')):
            fig = ''
            if pr.get('figure'):
                fig = '<span class="bpx-money">%s</span> ' % ent(pr['figure']) if re.match(r'^(?:~|Up to |About )?(?:[A-Z]{1,3}\s?)?[$]', pr['figure']) else '<b>%s</b> ' % ent(pr['figure'])
            rows.append(('The deal that shows it can work', fig + ent('%s, %s, %s%s' % (pr['name'], pr.get('where', ''), pr.get('year', ''), (': %s.' % pr['label']) if pr.get('label') else ''))
                         + ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(pr['url'])), ent(pr.get('source') or 'Source'))))
        st = c.get('step') or {}
        if c['status'] != 'Concept' and st.get('text'):
            rows.append((c['status'], ent('%s: %s' % (short_date(st['date']), st['text']))
                         + ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(st['url'])), ent(st.get('source') or 'Source'))))
        q = urllib.parse.quote(name)
        cards.append(
            '<article class="bpf-con" id="concept-%02d"><div class="bpf-con__h">'
            '<p class="bpf-con__k"><b>%s</b><span>No. %02d &#183; %s</span></p>'
            '<h3>%s</h3>%s'
            '<ol class="bpf-con__path" aria-label="Where this Concept stands">%s</ol></div>'
            '<div class="bpf-con__x">%s</div>'
            '<div class="bpf-con__ft"><p>%s</p><div class="bpx-btns">'
            # v16.6 (Preeti Sinha, Founder, 3 Dec 2026): "Remove all concepts": the All Concepts button is gone
            '<a class="bpx-btn" href="https://perfectnations.com/contact/?about=solution-%d&amp;country=%s">Discuss this Concept</a></div></div>'
            '</article>'
            % (c['no'], ent(CONCEPTS.LABEL), c['no'], ent(short_date(c['approved'])), ent(c['title']),
               '<p class="bpf-con__i">%s</p>' % ent(c['standfirst']) if c.get('standfirst') else '', path,
               concept_rows(rows),
               ent(CONCEPTS.OPEN_LINE), c['solution'], q))
    return (
        '<section class="bpx-band bpx-iv bpf-cons" id="bp-concepts" aria-labelledby="bp-con-h"><div class="bpx-in">'
        '<p class="bpx-eb">Concepts for %s</p>'
        '<h2 class="bpx-h2" id="bp-con-h">An idea for %s, not yet in place.</h2>'
        '<p class="bpx-lead">Proposed by Perfect Nations, free to read, and open to any nation or financier to take forward.</p>'
        '%s</div></section>'
        % (ent(name), ent(the_name(name)), ''.join(cards)))


def accord_formal(d, p, flagship=False):
    name, slug = d['nation'], p['slug']
    the_gap = 'the gap'
    if flagship:
        g, bind = standards(d)
        if bind and not (num(g[bind].get('value')) and g[bind]['value'] >= 100):
            the_gap = 'the %s gap' % lab(bind).lower()
    q = urllib.parse.quote(name)
    return (
        '<section class="bpx-band bpx-iv bpf-accord" aria-labelledby="bp-acc-h"><div class="bpx-in bpf-accord__in">'
        # v16.6 (Preeti Sinha, Founder, 3 Dec 2026): "Remove one gap one solution one table... make it a Financing Basic
        # Standards of Living for All. Make barbados accord as Barbados Blueprint"
        # v16.9 (Preeti Sinha, Founder, 3 Dec 2026): "make this section a little more neutral. It would say perfect nation
        # can convene - contact perfect nations ... and remove convened by ... on top.. remove scope and fees"
        '<p class="bpx-eb">%s Blueprint</p>'
        '<div class="bpf-accord__row"><span>%s</span><svg class="bpf-logo" viewBox="12 12 488 488" role="img" aria-label="The Perfect Nations logo" focusable="false"><g>'
        '<use href="#pnk-cl"/><use href="#pnk-s0"/><use href="#pnk-s1"/><use href="#pnk-s2"/><use href="#pnk-s3"/><use href="#pnk-s4"/><use href="#pnk-s5"/><use href="#pnk-s6"/>'
        '</g></svg><span>Funders</span></div>'
        '<h2 class="bpx-h2" id="bp-acc-h">Financing Basic Standards of Living for All.</h2>'
        # v16.11 (Preeti Sinha, Founder, 3 Dec 2026): "just say contact Perfect Nations and take out that sentence"
        '<p class="bpx-lead"><a class="bpf-accord__ct" href="https://perfectnations.com/contact/?country=%s">Contact Perfect Nations</a></p>'
        '<div class="bpx-btns">%s'
        '<a class="bpx-btn%s" href="https://perfectnations.com/contact/?about=funders&amp;country=%s">I represent a funder</a></div>'
        '</div></section>'
        % (ent(the_title(name)), ent(name), q,
           # v16.26: in the cautious register Perfect Nations offers no service to the government, so its button is left out
           '' if governed(name) else '<a class="bpx-btn" href="https://perfectnations.com/contact/?about=briefing&amp;country=%s">I represent the Government</a>' % q,
           '' if governed(name) else ' bpx-btn--line', q))


def close_formal(d, p):
    srcs = ''.join('<li>%s</li>' % raw(committed(s)) for s in p['sources'])
    return (
        '<section class="bpx-band bpx-dp bpx-close bpf-close" aria-label="More blueprints"><div class="bpx-in">'
        '<div class="bpx-btns bpx-btns--az">%s<a class="bpx-btn bpx-btn--line" href="https://perfectnations.com/blueprints/">All 195 nations</a></div>'
        '<details class="bpx-sources" id="bp-sources"><summary>Sources</summary><ol>%s</ol></details>'
        '</div></section>'
        % (prev_next(p['slug']), srcs))


# ---------------------------------------------------------------- v16.5: the flagship formal blueprint (Barbados first)

def milestone_formal(p):
    """The nation's milestone in the National Day band (tools/nation/<slug>.json, milestone: k, text, source, url),
    for example "Barbados at 60". Without one, nothing shows."""
    m = p.get('milestone') or {}
    if not (m.get('k') and m.get('text')):
        return ''
    k = ent(m['k'])
    if ok_https(m.get('url')):
        k = '<a href="%s" target="_blank" rel="noopener noreferrer" title="Source: %s">%s</a>' % (ent(https(m['url'])), ent(m.get('source') or 'Source'), k)
    return '<div class="bpf-ms"><span class="bpf-ms__k">%s</span><b>%s</b></div>' % (k, ent(m['text']))


def record_formal(d, p):
    """The nation's record: its landmarks in development finance, oldest first, each with its year, its figure (gold
    only when it is money), one line and its source (data/<slug>.json, capital.landmarks). Without landmarks, no band."""
    name = d['nation']
    c = d.get('capital') or {}
    items = landmarks(d)
    if not items:
        return ''
    lis = []
    for i, x in enumerate(items):
        fig = ''
        if plain(x.get('figure')):
            fig = '<b class="bpf-tl__fig%s">%s</b>' % (' bpx-money' if x.get('money') else '', ent(x['figure']))
        lis.append('<li style="--i:%d"><span class="bpf-tl__y">%s</span>%s<h3>%s</h3>%s'
                   '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a></li>'
                   % (i, ent(x['year']), fig, ent(x['title']), '<p>%s</p>' % ent(x['text']) if x.get('text') else '',
                      ent(https(x['url'])), ent(x.get('source') or 'Source')))
    first, last = items[0]['year'], items[-1]['year']
    # v16.27: the flag edition of the Nation Portrait sits beside the heading, as it did on the Newswire band
    flag = flag_fig(name, p.get('slug') or '', (p.get('portrait') or {}).get('title') or ('%s in Bloom' % name), p.get('flag_portrait'))
    return (
        '<section class="bpx-band bpx-lg bpf-rec" id="bp-record" aria-labelledby="bp-rec-h"><div class="bpx-in">'
        '%s<div class="bpx-head bpf-rec__head"><div>%s<h2 class="bpx-h2" id="bp-rec-h">%s</h2></div>'
        '<div><p class="bpx-lead">%s</p>'
        '<a class="bpx-link" href="https://perfectnations.com/capital-architecture/" target="_blank" rel="noopener noreferrer">Capital Architecture</a></div></div>%s'
        '<p class="bpx-swipe" aria-hidden="true">Swipe for all %s</p><ol class="bpf-tl bpx-rail" data-n="%d">%s</ol>'
        '<div class="bpf-nw__foot"><div class="bpx-stew bpf-stew bpx-pni">%s<p><b>Perfect Nations&#174; Intelligence</b></p></div>'
        '<a class="bpx-btn" href="https://perfectnations.com/subscribe/">Get State of Nations &#183; free</a></div>'
        '</div></section>'
        % ('<div class="bpf-nw__top bpf-nw__top--port"><div class="bpf-nw__head">' if flag else '', step_eb('02', 'Capital', 'The laurels', '%s Record' % the_title(name)), ent(c.get('heading') or 'The record of %s.' % name),
           ent(c['lead']) if c.get('lead') else '%s landmarks in how %s finances its future, from %s to %s, each with its source.' % (
               WORDS[len(items)] if len(items) < len(WORDS) else len(items), ent(the_name(name)), ent(first), ent(last)),
           ('</div>%s</div>' % flag) if flag else '',
           WORDS[len(items)].lower() if len(items) < len(WORDS) else len(items), len(items), ''.join(lis), pni_seal()))


def strength_line(g, bind):
    """One line that leads with what the nation has achieved: the standards met, those almost there (95 and over),
    then the one furthest from reach. Figures as the nation file shows them."""
    met = [n for n in ORDER if num(g[n].get('value')) and g[n]['value'] >= 100]
    near = sorted([n for n in ORDER if n != bind and num(g[n].get('value')) and 95 <= g[n]['value'] < 100], key=lambda n: -g[n]['value'])
    def names(ns):
        ws = [lab(n) for n in ns]
        return ws[0] if len(ws) == 1 else ', '.join(ws[:-1]) + ' and ' + ws[-1]
    out = []
    if met:
        out.append('%s %s met.' % (names(met), 'is' if len(met) == 1 else 'are'))
    if near:
        parts = ['%s, at %s,' % (lab(n).lower() if k else lab(n), shown_text(g[n])) for k, n in enumerate(near)]
        out.append('%s %s almost there.' % (parts[0] if len(parts) == 1 else ' '.join(parts[:-1]) + ' and ' + parts[-1], 'is' if len(near) == 1 else 'are'))
    if bind and not (num(g[bind].get('value')) and g[bind]['value'] >= 100):
        out.append('%s, at %s, is furthest from reach.' % (lab(bind), shown_text(g[bind])))
    return ' '.join(out)


def stars_formal(d, p):
    """Perfect <Nation>, star by star, on the flagship: the stars of the logo filling to the nation's figure on
    each standard, a line that leads with what is met, and the card beneath; the figures and their sources one
    click away. The price, the method and the Gap are in the Data Room (the Living Line)."""
    name = d['nation']
    g, bind = standards(d)
    x = g[bind] if bind else None
    call = ''
    if x:
        call_src = ('<a id="bp-call-s" href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(x['url'])), ent(x.get('source') or 'Source'))
                    if ok_https(x.get('url')) else '<a id="bp-call-s" hidden></a>')
        call = ('<div class="bpx-call" id="bp-call" style="--c:%s" aria-live="polite"><b id="bp-call-v">%s</b><div class="bpx-call__t">'
                '<small><span id="bp-call-n">%s</span><span id="bp-call-f"> &#183; furthest from reach</span></small><span id="bp-call-l">%s</span>%s</div></div>'
                % (COLOURS[ORDER.index(bind)], shown(x), lab(bind), ent(x.get('note') or ''), call_src))
    tiles = []
    for k, n in enumerate(ORDER):
        y = g[n]
        src = '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(https(y['url'])), ent(y.get('source') or 'Source')) if ok_https(y.get('url')) else ''
        tiles.append('<li data-i="%d" data-c="%s"%s><span>%s</span><b>%s</b>%s%s</li>' % (
            k, COLOURS[k], ' class="is-bind"' if n == bind else '', lab(n), shown(y),
            '<small>%s</small>' % ent(y['note']) if y.get('note') else '', src))
    return (
        '<section class="bpx-band bpx-dp bpx-pc bpf-pc" id="bp-pc" aria-labelledby="bp-pcx-h"><div class="bpx-in">'
        '<div class="bpx-pc__grid"><div class="bpx-pc__head">%s<h2 class="bpx-h2" id="bp-pcx-h">Perfect %s, <em>star by star.</em></h2>'
        # v16.9 (Preeti Sinha, Founder, 3 Dec 2026): "add the terminology on BASE, B-A-S-E, as the basic standards for everyone"
        '<p class="bpf-base"><b>BASE</b><span>Basic Standards for Everyone: food, water, shelter, energy, education, health and livelihood.</span></p>'
        '<p class="bpf-pc__lead">%s</p>'
        '<div class="bpf-pc__go"><a class="bpx-link" href="https://perfectnations.com/perfect-capita/" target="_blank" rel="noopener noreferrer">How Perfect Capita works</a>'
        '<a class="bpx-link" href="#bp-dataroom">The Living Line, in Perfect __PN_NATION__</a></div></div>'
        '<div class="bpx-pc__sky">%s%s<p class="bpx-pc__cap">Tap a star for its figure and source.</p></div>'
        '<div class="bpx-pc__rest">'
        '<details class="bpx-more bpx-how"><summary aria-label="Read more: every BASE standard, with its source">Every BASE standard, with its source</summary>'
        '<div class="bpx-more__b"><ul class="bpx-std" aria-label="%s: each standard, with its source">%s</ul>'
        '<p><a href="https://perfectnations.com/perfect-capita/#pq-measures" target="_blank" rel="noopener noreferrer">The strict measures</a></p></div></details>'
        '</div></div></div></section>'
        # v16.9 (Preeti Sinha, Founder, 3 Dec 2026): "Anything called solutions as the page should now be called perfect
        # capita. So here number 3 should be perfect capita, the 7 stars."
        % (step_pc(),
           ent(name), ent(strength_line(g, bind)), stars_svg(name, g, bind), call, ent(name), ''.join(tiles))
        ).replace('__PN_NATION__', ent(name))  # v16.20: The Living Line, in Perfect <Nation>


_PIPE = {}


def coming_count(slug, name):
    """v16.28: how many deals are coming to market for the nation: the count its own room publishes, or the Pipeline's rules."""
    cnt = dataroom_counts(slug)
    if cnt:
        return int((cnt.get('pl') or {}).get('c', 0))
    pipeline_counts(name)
    return len([r for r in _PIPE['rows'][0] if r.get('name_of_nation') == name])


def pipeline_counts(name):
    """The nation's lines in the PN Pipeline (tools/build_pn_pipeline.py, the same rules), counted, never summed:
    for example "1 coming · 5 comparable". Empty when the Pipeline cannot be built or the nation has no line."""
    if 'rows' not in _PIPE:
        try:
            sys.path.insert(0, str(ROOT / 'tools'))
            import build_pn_pipeline as BP
            _r, _l, _d, coming, closed, _w = BP.build_data()
            _PIPE['rows'] = (coming, closed)
        except Exception:
            _PIPE['rows'] = ([], [])
    coming, closed = _PIPE['rows']
    a = len([r for r in coming if r.get('name_of_nation') == name])
    b = len([r for r in closed if r.get('name_of_nation') == name])
    if not (a or b):
        return ''
    return '%d coming \u00b7 %d comparable' % (a, b) if a else '%d comparable' % b


FORMAL_JS = r'''(function(){
  var root = document.getElementById('%s'); if (!root) { return; }
  var b = root.querySelector('.bpf-all');
  if (b) { b.addEventListener('click', function(){ Array.prototype.forEach.call(root.querySelectorAll('.bpf-more'), function(li){ li.hidden = false; }); b.hidden = true; }); }
  /* v16.10 (Preeti Sinha, Founder, 3 Dec 2026: "Can we have a carousel of rotating enterprises? I don't want to archive
     anyone we've already found in the past."): Already working in the nation rotates, one card every 4.5 seconds, while
     it is in view; it stops on hover, focus or touch, never moves for prefers-reduced-motion, and has Previous, Pause
     and Next. Every enterprise stays in the list; the carousel only shows them in turn. */
  var ents = root.querySelector('#bp-enterprises .bpx-ents');
  if (ents) {
    ents.classList.add('bpf-carousel');
    var bar = document.createElement('div'); bar.className = 'bpf-car';
    function mk(cls, label, text) { var x = document.createElement('button'); x.type = 'button'; x.className = cls; x.setAttribute('aria-label', label); x.textContent = text; bar.appendChild(x); return x; }
    var prev = mk('bpf-car__b', 'Previous enterprise', '\u2190');
    var hold = mk('bpf-car__b bpf-car__p', 'Pause the rotation', 'Pause');
    var next = mk('bpf-car__b', 'Next enterprise', '\u2192');
    ents.parentNode.insertBefore(bar, ents.nextSibling);
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var paused = reduce, over = false, seen = false, quiet = 0;
    function setHold() { hold.textContent = paused ? 'Play' : 'Pause'; hold.setAttribute('aria-label', paused ? 'Play the rotation' : 'Pause the rotation'); hold.setAttribute('aria-pressed', paused ? 'true' : 'false'); }
    function moves() { return ents.scrollWidth > ents.clientWidth + 4; }
    function step(d) {
      var li = ents.querySelector('li'); if (!li) { return; }
      var gap = parseFloat(window.getComputedStyle(ents).columnGap) || 10;
      var w = li.getBoundingClientRect().width + gap, max = ents.scrollWidth - ents.clientWidth;
      var x = ents.scrollLeft + d * w;
      if (d > 0 && ents.scrollLeft >= max - 4) { x = 0; } else if (d < 0 && ents.scrollLeft <= 4) { x = max; }
      ents.scrollTo({ left: x, behavior: reduce ? 'auto' : 'smooth' });
    }
    function show() { bar.hidden = !moves(); }
    setHold(); show();
    window.addEventListener('resize', show);
    prev.addEventListener('click', function () { quiet = Date.now() + 9000; step(-1); });
    next.addEventListener('click', function () { quiet = Date.now() + 9000; step(1); });
    hold.addEventListener('click', function () { paused = !paused; setHold(); });
    ents.addEventListener('mouseenter', function () { over = true; });
    ents.addEventListener('mouseleave', function () { over = false; });
    ents.addEventListener('focusin', function () { over = true; });
    ents.addEventListener('focusout', function () { over = false; });
    ents.addEventListener('touchstart', function () { quiet = Date.now() + 12000; }, { passive: true });
    if (window.IntersectionObserver) { new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.4 }).observe(ents); } else { seen = true; }
    window.setInterval(function () {
      show();
      if (paused || over || !seen || document.hidden || Date.now() < quiet || !moves()) { return; }
      step(1);
    }, 4500);
  }
})();'''


def build_formal(slug, d, p, rid, css, globe, script, today, son=None):
    extra = (HERE / 'formal.css').read_text(encoding='utf-8').replace('#R', '#' + rid)
    head = ('<!-- PERFECT NATIONS . NATIONAL BLUEPRINT . %s . v%s FORMAL . %s . Built by tools/build_nations.py: never edit by hand. -->\n'
            '<!-- v16.0 (29 November 2026), Preeti Sinha, Founder: the formal blueprint. The globe and the head of\n'
            '     government; the Newswire first; the assets; the national symbols; Concepts for the nation (v16.3, free); the gap\n'
            '     and the Data Room (the capital already committed, the Living Line and the asset ledger); the %s Blueprint (the Accord until\n'
            '     v16.6), convened by Perfect\n'
            '     Nations; the Letter; the previous and next blueprints. Built only for the nations in FORMAL. -->\n'
            '%s'
            '<link rel="preconnect" href="https://raw.githubusercontent.com" crossorigin>\n'
            '<link rel="preload" as="image" href="%s" media="(min-width:768px)" crossorigin>\n'
            '<link rel="preload" as="image" href="%s" media="(max-width:767px)" crossorigin>\n'
            % (d['nation'].upper().encode('ascii', 'xmlcharrefreplace').decode('ascii'), FORMAL_VERSION, today, ent(d['nation']),
               ('<!-- v16.5 (3 December 2026), Preeti Sinha, Founder: the flagship formal blueprint. The ReDesign Studio, the three\n'
                '     mandates and the Co-designers are gone; the nation\'s record of landmarks, the stars, the enterprises,\n'
                '     Government Access in the Data Room and the Nation Portrait stay. -->\n') if slug in FLAGSHIP else '',
               EARTH['lg'][0], EARTH['sm'][0]))
    body = '\n'.join([
        '<style>\n%s\n%s\n</style>' % (css, extra),
        '<div id="%s" class="bpx bpf" data-version="%s">' % (rid, FORMAL_VERSION),
        kit(),
    ] + ([
        # v16.5, the flagship: hero, leader and milestone, Newswire, the record, assets, symbols, the stars,
        # Concepts, enterprises, the Data Room with Government Access, the Blueprint band on the gap, the Letter and portrait
        hero_formal(d, p),
        protocol_band(d, slug, milestone_formal(p)),
        newswire_formal(d, p),
        record_formal(d, p),
        assets(d, False),
        symbols_formal(d),
        RULE,
        # v16.9 (Preeti Sinha, Founder, 3 Dec 2026): "move the letter trident in blue above the number 3 star section"
        letter(d, p),
        stars_formal(d, p),
        concepts_formal(d, son),
        # v16.16 (Preeti Sinha, Founder, 3 Dec 2026): how AI is helping the nation develop, before the enterprises
        ai_formal(d),
        firms(d),
        dataroom_formal(d, p, True),
        accord_formal(d, p, True),
        close_formal(d, p),
    ] if slug in FLAGSHIP else [
        hero_formal(d, p),
        protocol_band(d, slug),
        newswire_formal(d, p),
        assets(d, False),
        symbols_formal(d),
        RULE,
        concepts_formal(d, son),
        ai_formal(d),
        dataroom_formal(d, p),
        accord_formal(d, p),
        letter(d, p),
        close_formal(d, p),
    ]) + [
        '</div>',
        wp_script(globe),
        wp_script(script),
        wp_script(FORMAL_JS % rid),
        wp_script(more_js(slug)),
    ])
    return head + body + '\n'


def build(slug, sbn, son, today):
    d = json.loads((DATA / ('%s.json' % slug)).read_text(encoding='utf-8'))
    p = json.loads((HERE / ('%s.json' % slug)).read_text(encoding='utf-8'))
    rid = p['root']
    if rid != 'pn-bp-' + slug:
        sys.exit('%s: the root must be pn-bp-%s' % (slug, slug))
    css = (HERE / 'style.css').read_text(encoding='utf-8').replace('#R', '#' + rid)
    gl = p['globe']
    globe_cfg = {'root': rid, 'lat': gl['lat'], 'lng': gl['lng'], 'outline': gl['outline'], 'tex': EARTH}
    globe = (HERE / 'globe.js').read_text(encoding='utf-8').replace('/*pn:globe-cfg*/', 'var CFG = %s;' % js_str(globe_cfg))
    cfg = {'root': rid, 'slug': slug, 'name': d['nation'], 'nameIn': the_name(d['nation']), 'colours': COLOURS}
    script = (HERE / 'script.js').read_text(encoding='utf-8').replace('/*pn:cfg*/', 'var CFG = %s;' % js_str(cfg)).replace('/*pn:held*/[]', TS.held_js(json.dumps(d)))
    if slug in FORMAL:
        page = build_formal(slug, d, p, rid, css, globe, script, today, son)
        return _finish(slug, rid, page)
    head = (
        '<!-- PERFECT NATIONS . NATIONAL BLUEPRINT . %s . v%s . %s . Built by tools/build_nations.py: never edit by hand. -->\n'
        '<!-- v15.5 (2 December 2026): What we do reads "Perfect Nations is a development finance platform.", as the homepage\n'
        '     states it (Preeti Sinha, Founder: "development finance platform across, like PitchBook"). -->\n'
        '<!-- v15.2 (24 November 2026): the three mandates, each with its own outcome (Preeti Sinha, Founder):\n'
        '     See the gap (The Nation Briefing), Build one solution (The Blueprint Lab), Close every gap (The Sovereign Mandate).\n'
        '     The stars of the logo replace the depth dots; figures only from an audited Floor (floors/<slug>.md). -->\n'
        '<!-- v14.8 (21 November 2026): the asset pictures made in October are switched on for the first 44 blueprints. -->\n'
        '<!-- v14.7.1 (21 November 2026): the asset pictures carry no AI illustration mark (the Founder). -->\n'
        '<!-- v14.7 (21 November 2026): picture cards for the assets where the nation switches them on (Austria first): each asset opens with its picture; phones swipe the cards. -->\n'
        '<!-- v15.3 (24 November 2026): the close has two rows: Enter the ReDesign Studio and Write to us; then the\n'
        '     previous and next blueprints, A to Z, and All 195 nations. Phones: the two buttons full width, then the\n'
        '     previous and next side by side, then All 195 nations (Preeti Sinha, Founder). -->\n'
        '<!-- v14.6 (21 November 2026): above All 195 nations, the previous and next blueprints, A to Z. -->\n'
        '<!-- v14.5 (21 November 2026): What we do: the firm line now ends at "a new-age sovereign advisory firm." -->\n'
        '<!-- v14.4 (21 November 2026): Already working in: the line "None is a partner of Perfect Nations." is removed. -->\n'
        '<!-- v14.2 (16 November 2026): the cup counts every sovereign asset, and What we do is about a third shorter. -->\n'
        '<!-- v14.1 (16 November 2026, evening): the Nation Steward card is back above the Newswire\'s news, as it was\n'
        '     before v14.0, on the request of Preeti Sinha, Founder. -->\n'
        '<!-- v14.0 (16 November 2026): Perfect Nations is run by Preeti Sinha, Founder: no Steward is named on the page\n'
        '     (the Newswire shows its date only; a Solution from the research desk is signed Perfect Nations), and the hero\n'
        '     names innovative financing for development alone. -->\n'
        '<!-- v12.0 (10 November 2026): light reading sections, Earthrise accents (the Steward-General, 10 Nov 2026). -->\n'
        '<!-- v11.7 (10 November 2026): the letterhead carries the registered mark, Perfect Nations&#174;. -->\n'
        '<!-- v11.5 (9 November 2026): three changes for clarity (the Steward-General, 9 Nov 2026). The register reads\n'
        '     Capital already committed; Already working in the nation is its own band after 02 Capital, its firms and\n'
        '     social enterprises independent and none a partner; Perfect Nations is a new-age sovereign advisory firm. -->\n'
        '<!-- v11.4 (9 November 2026): the Solution Perfect Nations designs for the nation leads its Solutions. -->\n'
        '<!-- v11.3 (9 November 2026): fewer words (the Steward-General, 9 Nov 2026). One headline and one line a section,\n'
        '     the detail one click away behind Read more; every figure and source kept. -->\n'
        '<!-- v11.2 (9 November 2026): the cup for Assets; the whole logo as a large seal, led by good governance; Co-design on ivory. -->\n'
        '<!-- v11.1 (9 November 2026): What Perfect Nations advises.\n'
        '     Each Solution reads The challenge, then What Perfect Nations advises. -->\n'
        '<!-- v11.0 (8 November 2026): the blueprint follows the new homepage. Perfect Nations as a new-age sovereign\n'
        '     advisory firm: the hero says what it does for this nation\n'
        '     (through FfD) with the nation at a glance in sourced figures; What we do for the nation (Assets. Capital.\n'
        '     Solutions., drawn from the logo kit, with the cup of good governance in one line and the whole logo as a\n'
        '     seal); 01 Assets as typographic cards (no photographs); 02 Capital (the record, the register and the\n'
        '     Newswire side by side, the laurels as its mark); 03 Solutions last (the stars of the logo in place\n'
        '     of the wheel, each star the nation\'s own figure with its source, no composite score, the price of Perfect\n'
        '     <Nation> where the data has it, and the Solutions); the Letter; Work with us (the three mandates, Writings,\n'
        '     Voices, the Co-designers and the Enterprises); the close and the Sources. Gold hairlines, not painted seams. -->\n'
        '<!-- v10.2 (8 November 2026): the second Nation Portrait, the flag edition, closes the page beside "Design\n'
        '     Perfect <Nation> with us" (40 nations). It shows once pn-portrait-flag-<slug>.png is in the Media Library. -->\n'
        '<!-- v10.0 (7 November 2026): one design for all 44 blueprints, in the site palette; the globe drawn by the page\n'
        '     itself. Served live from GitHub by the Perfect Nations Live Pages plugin (root %s); the code below\n'
        '     is also the fallback when a data file cannot be read. -->\n'
        '<link rel="preconnect" href="https://raw.githubusercontent.com" crossorigin>\n'
        '<link rel="preload" as="image" href="%s" media="(min-width:768px)" crossorigin>\n'
        '<link rel="preload" as="image" href="%s" media="(max-width:767px)" crossorigin>\n'
        % (d['nation'].upper().encode('ascii', 'xmlcharrefreplace').decode('ascii'), VERSION, today, rid, EARTH['lg'][0], EARTH['sm'][0]))
    ps_html, ps_css = perfect_states(slug, rid)
    if ps_html:
        head += ('<!-- v15.5.2 (2 December 2026): the Perfect States panel under the hero: the website of the 50 states, perfectstates.com\n'
                 '     (Preeti Sinha, Founder: "add a bold dialog box about the Perfect States website"). -->\n')
    body = '\n'.join([
        '<style>\n%s\n%s\n</style>' % (css, ps_css),
        '<div id="%s" class="bpx" data-version="%s">' % (rid, VERSION),
        kit(),
        hero(d, p),
        ps_html,
        protocol_band(d, slug),
        what_we_do(d),
        assets(d),
        RULE,
        capital(d, p),
        RULE,
        firms(d),
        RULE,
        solutions(d, p, sbn, son),
        letter(d, p),
        work(d, p),
        RULE,
        close(d, p),
        '</div>',
        wp_script(globe),
        wp_script(script),
    ])
    page = head + body + '\n'
    return _finish(slug, rid, page)


def _finish(slug, rid, page):
    first = re.search(r'\bid\s*=\s*["\'](pn-[a-z0-9-]+)["\']', page)
    if not first or first.group(1) != rid:
        sys.exit('%s: the first pn- id must be %s, found %s' % (slug, rid, first and first.group(1)))
    others = set(re.findall(r'\bid\s*=\s*["\'](pn-[a-z0-9-]+)["\']', page)) - {rid}
    if others:
        sys.exit('%s: ids starting with pn- other than the root: %s' % (slug, sorted(others)))
    if re.search(r'(?:class|id)\s*=\s*["\'][^"\']*laurel', page, re.I):
        sys.exit('%s: a class or id holds the word laurel (the header would replace that drawing)' % slug)
    bad = [(i, c) for i, c in enumerate(page) if ord(c) > 126]
    if bad:
        sys.exit('%s: non-ASCII characters in the page: %r' % (slug, bad[:5]))
    page = TS.unlink(page)  # 24 Dec 2026: no link to a blocked source
    (PAGES / ('blueprint-%s.html' % slug)).write_text(page, encoding='utf-8')
    return len(page)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slugs', nargs='*')
    ap.add_argument('--solutions', default=str(DATA / 'solutions-by-nation.json'))
    ap.add_argument('--son', default=str(DATA / 'state-of-nations.json'))
    ap.add_argument('--manifest', action='store_true', help='raise every built pn-bp-<slug> to this version in pages/manifest.json')
    ap.add_argument('--no-snapshot', action='store_true',
                    help='build without the deal database snapshot; the "More deals" line is then left out')
    args = ap.parse_args()
    # 24 Dec 2026: pages built where the branch site-data had not been fetched lost their "More deals" line without a
    # word. The builder now fetches the snapshot itself, and stops before it writes any page if it cannot be read.
    if not args.no_snapshot:
        sys.path.insert(0, str(HERE.parent))
        import site_data
        site_data.fetch()
        if not (site_data.load('nations') or {}).get('n'):
            sys.exit('stopped, no page written: the deal database snapshot (branch site-data, site/nations.json) cannot be '
                     'read, so the "More deals" line would be lost. Check the connection to GitHub and run it again.')
    slugs = args.slugs or open_slugs()
    sbn = json.loads(Path(args.solutions).read_text(encoding='utf-8')) if Path(args.solutions).exists() else None
    son = json.loads(Path(args.son).read_text(encoding='utf-8')) if Path(args.son).exists() else None
    if not sbn:
        print('note: no solutions-by-nation file; the Solution for each nation is left to the live page')
    MEDIA.update(json.loads((HERE / 'media.json').read_text(encoding='utf-8'))['images'])
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    total = 0
    for s in slugs:
        n = build(s, sbn, son, today)
        total += n
        print('pages/blueprint-%s.html: %d characters' % (s, n))
    print('%d pages, %d characters on average' % (len(slugs), total // max(1, len(slugs))))
    if args.manifest:
        path = PAGES / 'manifest.json'
        man = json.loads(path.read_text(encoding='utf-8'))
        for s in slugs:
            hit = False
            for key, v in man['pages'].items():
                if v.get('file') == 'pages/blueprint-%s.html' % s:
                    v['version'] = FORMAL_VERSION if s in FORMAL else VERSION
                    hit = True
            if not hit:
                # v12.3: a new blueprint joins the manifest (its pn-bp-<slug> key turns it gold across the site)
                nm = json.loads((DATA / ('%s.json' % s)).read_text(encoding='utf-8'))['nation']
                man['pages']['pn-bp-' + s] = {'file': 'pages/blueprint-%s.html' % s, 'version': VERSION,
                                             'title': '%s blueprint' % nm, 'url': 'https://perfectnations.com/blueprints/%s/' % s}
        man['updated'] = today
        path.write_text(json.dumps(man, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
        print('pages/manifest.json: %d blueprints at v%s' % (len(slugs), VERSION))


if __name__ == '__main__':
    main()
