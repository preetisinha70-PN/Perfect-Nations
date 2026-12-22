#!/usr/bin/env python3
"""Build perfectstates.com, the website of Perfect States, v1.0 (2 Dec 2026).

Preeti Sinha, Founder, 2 Dec 2026: "We are now going to move the state files over to perfectstates.com."

  python3 tools/build_perfect_states_site.py      writes sites/perfectstates/ (also run by build_us_state.py and
                                                  build_us_states.py after every build)

Reads the one-file pages the Perfect States builders write:
  pages/us-states.html        the home page (the golden map of the 50 states, every state in one line)
  pages/us-<slug>.html        each open state blueprint: every pn-us-<slug> key in pages/manifest.json
and wraps each in a whole web page: the head (title, description, canonical address, sharing tags), the Barlow type
served from the site itself (assets/fonts, SIL Open Font License), the Perfect States header and footer.

Writes sites/perfectstates/: index.html, <slug>/index.html, 404.html, sitemap.xml, robots.txt, favicon.svg and
.htaccess. The fonts in assets/fonts are kept in the repository. The perfectstates-site workflow copies the folder to
the branch perfectstates-site, which the perfectstates.com website on Hostinger deploys. No WordPress, no plugin:
plain pages, so the site is fast and a merged pull request is the only way to change it.
"""
import html
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import us_extras  # noqa: E402
import audit_state_wire  # noqa: E402

PAGES = ROOT / 'pages'
OUT = ROOT / 'sites' / 'perfectstates'
SITE = us_extras.SITE
PN = 'https://perfectnations.com'
FONTS = [('Barlow Condensed', 'barlow-condensed', (400, 500, 600, 700, 800)),
         ('Barlow Semi Condensed', 'barlow-semi-condensed', (400, 500, 600, 700))]
# The Americana redesign (Preeti Sinha, Founder, 12 Dec 2026: "more emotional and related to American culture"): the
# headlines are set in Libre Caslon, a revival of the Caslon type that printed the Declaration of Independence in 1776
# (SIL Open Font License, assets/fonts/OFL-Libre-Caslon.txt). Barlow stays for labels, figures in tables and forms.
SERIF_FONTS = [('Libre Caslon Display', 'libre-caslon-display', 400, 'normal'),
               ('Libre Caslon Text', 'libre-caslon-text', 400, 'normal'),
               ('Libre Caslon Text', 'libre-caslon-text', 400, 'italic'),
               ('Libre Caslon Text', 'libre-caslon-text', 700, 'normal')]
STAR = 'M12 2.6l2.8 6 6.6.7-4.9 4.4 1.4 6.5L12 16.9l-5.9 3.3 1.4-6.5-4.9-4.4 6.6-.7z'

# Perfect States colors (Preeti, 3 Dec 2026): Old Glory Blue on ivory, with the Perfect Nations fonts and layout, and
# flag red only as a small accent. The state pages are built in Perfect Nations colors (deep teal and gold), so every
# page written here is recolored with this map; perfectnations.com keeps its own colors.
OLD_GLORY_BLUE = '#0A3161'
OLD_GLORY_RED = '#B31942'
PALETTE = {
    # teal -> Old Glory Blue
    '#0B3D45': OLD_GLORY_BLUE, '#082A30': '#071F40', '#093741': '#0A2D59', '#093239': '#082951', '#082F37': '#08294F',
    '#0F4C5C': '#14427A', '#12586A': '#1B4F8F', '#10262B': '#0E1B2E', '#34464A': '#3B475A', '#5C696C': '#5E6878',
    # gold -> ivory and white on blue
    '#E3C258': '#F4ECD8', '#F0D68F': '#FFFFFF', '#FBE7A6': '#FFFFFF', '#FFF1C2': '#FFFFFF', '#FFD45C': '#FFFFFF',
    '#C9A85C': '#9FB1CF', '#1A140C': OLD_GLORY_BLUE,
    # brick labels on ivory -> flag red, used only for small labels
    '#8A3A22': OLD_GLORY_RED, '#B48A2C': OLD_GLORY_RED,
    # dark gold lead text on ivory -> a lighter Old Glory Blue
    '#8C6A12': '#1B4F8F',
}
RGB = {
    '11,61,69': '10,49,97', '16,38,43': '14,27,46', '8,42,48': '7,31,64', '2,16,20': '2,10,26', '92,105,108': '94,104,120',
    '227,194,88': '244,236,216', '201,168,92': '159,177,207', '138,58,34': '179,25,66', '26,20,12': '10,49,97',
}
_HEX = re.compile('|'.join(re.escape(k) for k in PALETTE), re.I)
_RGB = re.compile(r'rgba?\(\s*(%s)\s*([,)])' % '|'.join(r'\s*,\s*'.join(k.split(',')) for k in RGB))


def recolor(text):
    text = _HEX.sub(lambda m: PALETTE[m.group(0).upper()], text)
    return _RGB.sub(lambda m: m.group(0).replace(m.group(1), RGB[re.sub(r'\s', '', m.group(1))]), text)


def ent(s):
    return us_extras.ent(s)


def text_of(fragment):
    t = re.sub(r'<[^>]+>', ' ', fragment)
    t = html.unescape(t)
    return re.sub(r'\s+', ' ', t).strip()


def open_states():
    man = json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))
    names = {s['slug']: s['name'] for s in json.loads((ROOT / 'data' / 'us-states.json').read_text(encoding='utf-8'))['states']}
    out = []
    for k in sorted(man.get('pages', {})):
        m = re.match(r'^pn-us-([a-z0-9-]+)$', k)
        if m and (PAGES / ('us-%s.html' % m.group(1))).exists():
            out.append((m.group(1), names[m.group(1)]))
    return out


# The logo (Preeti Sinha, Founder, 3 Dec 2026): the Perfect Nations cup, laurels and stars, drawn in ivory on Old
# Glory Blue, so Perfect States reads as one family with Perfect Nations. tools/perfect_states_logo.svg is the source;
# it is written to assets/ps-logo.svg and favicon.svg.
LOGO = (ROOT / 'tools' / 'perfect_states_logo.svg').read_text(encoding='utf-8')
# the same mark with no tile behind it, for the header and footer (Preeti, 3 Dec 2026: no square frame)
MARK = re.sub(r'<rect[^>]*/>', '', LOGO, count=1).replace('scale(.86)', 'scale(1)')


def mark(cls='ps-mark'):
    return '<img class="%s" src="/assets/ps-mark.svg" alt="" width="44" height="44">' % cls


CHROME = r'''
html{ -webkit-text-size-adjust:100%; }
body{ margin:0; background:#F4ECD8; color:#10262B; font-family:"Barlow Semi Condensed",Arial,sans-serif; overflow-x:hidden; overflow-x:clip; }
:root{ --pn-font-heading:"Barlow Condensed","Arial Narrow",Arial,sans-serif; --pn-font-body:"Barlow Semi Condensed",Arial,sans-serif; }
.ps-skip{ position:absolute; left:-9999px; top:0; z-index:99; padding:10px 16px; background:#E3C258; color:#1A140C; font-weight:700; }
.ps-skip:focus{ left:12px; top:12px; }
.ps-hd{ position:sticky; top:0; z-index:50; background:#0B3D45; color:#F4ECD8; border-bottom:1px solid rgba(227,194,88,.35); font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; }
.ps-hd__in{ display:flex; align-items:center; gap:18px; max-width:1336px; margin:0 auto; padding:0 clamp(16px,4vw,48px); height:64px; }
.ps-brand{ display:flex; align-items:center; gap:11px; color:#F4ECD8; text-decoration:none; margin-right:auto; min-width:0; }
.ps-mark{ width:44px; height:44px; flex:none; display:block; }
.ps-brand__w{ display:flex; flex-direction:column; line-height:1; min-width:0; }
.ps-brand__t{ font-size:1.42rem; font-weight:700; letter-spacing:.01em; white-space:nowrap; }
.ps-brand__s{ margin-top:4px; font-size:.6rem; font-weight:600; letter-spacing:.2em; text-transform:uppercase; color:rgba(244,236,216,.66); white-space:nowrap; }
.ps-nav{ display:flex; align-items:center; gap:4px; }
.ps-nav > a,.ps-drop > summary{ display:inline-flex; align-items:center; min-height:40px; padding:0 12px; border-radius:999px; color:#F4ECD8; text-decoration:none; font-size:.8rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; cursor:pointer; list-style:none; }
.ps-drop > summary::-webkit-details-marker{ display:none; }
.ps-drop > summary::after{ content:""; width:6px; height:6px; margin-left:9px; border-right:1.5px solid currentColor; border-bottom:1.5px solid currentColor; transform:translateY(-2px) rotate(45deg); }
.ps-nav > a:hover,.ps-drop > summary:hover,.ps-drop[open] > summary{ background:rgba(244,236,216,.08); }
.ps-nav > a.ps-cta{ margin-left:6px; background:#E3C258; color:#1A140C; }
.ps-nav > a.ps-cta:hover{ background:#F0D68F; }
.ps-drop{ position:relative; }
.ps-drop__p{ position:absolute; right:0; top:calc(100% + 8px); width:min(320px,86vw); margin:0; padding:10px; list-style:none; background:#082A30; border:1px solid rgba(227,194,88,.3); border-radius:14px; box-shadow:0 24px 48px -16px rgba(0,0,0,.6); }
.ps-drop__p a{ display:flex; align-items:center; gap:10px; padding:9px 10px; border-radius:9px; color:#F4ECD8; text-decoration:none; font-size:1rem; font-weight:600; letter-spacing:.02em; }
.ps-drop__p a:hover{ background:rgba(244,236,216,.07); }
.ps-drop__p img{ width:auto; height:18px; border-radius:2px; box-shadow:0 0 0 1px rgba(244,236,216,.25); }
.ps-drop__p .ps-drop__all{ margin-top:6px; border-top:1px solid rgba(244,236,216,.12); border-radius:0 0 9px 9px; color:#E3C258; font-size:.78rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; }
.ps-drop__p .ps-drop__k{ padding:4px 10px 6px; font-size:.62rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:rgba(244,236,216,.6); }
.ps-hd a:focus-visible,.ps-hd summary:focus-visible,.ps-ft a:focus-visible{ outline:2px solid #E3C258; outline-offset:2px; }
.ps-only-phone{ display:none; }
@media (max-width:760px){
  .ps-hd__in{ height:56px; gap:8px; }
  .ps-mark{ width:40px; height:40px; }
  .ps-brand__t{ font-size:1.22rem; }
  .ps-brand__s{ font-size:.52rem; letter-spacing:.16em; }
  .ps-only-laptop{ display:none !important; }
  .ps-only-phone{ display:block; }
  .ps-nav > a,.ps-drop > summary{ padding:0 10px; font-size:.72rem; letter-spacing:.12em; }
  .ps-nav > a.ps-cta{ margin-left:2px; }
  .ps-drop{ position:static; }
  .ps-drop__p{ position:fixed; left:12px; right:12px; top:62px; width:auto; max-height:calc(100vh - 80px); overflow:auto; }
}
/* Phones (Preeti, 3 Dec 2026: "improve the design for mobile ... no menu on the top"): one Menu button opens a
   panel with a state search, the main links and Contact; the home page offers a state picker instead of 50 chips. */
.ps-menu > summary{ gap:9px; border:1px solid rgba(244,236,216,.35); }
.ps-menu[open] > summary{ background:#F4ECD8; color:#0A3161; }
.ps-menu__i{ display:inline-grid; gap:3px; width:16px; }
.ps-menu__i i{ display:block; height:2px; border-radius:2px; background:currentColor; }
.ps-menu__p{ padding:16px; }
.ps-menu__k{ display:block; margin:0 0 6px; font-size:.62rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:rgba(244,236,216,.7); }
.ps-menu__q{ width:100%; box-sizing:border-box; font:inherit; font-family:"Barlow Semi Condensed",Arial,sans-serif; font-size:1.05rem; letter-spacing:0; text-transform:none; padding:11px 14px; border-radius:10px; border:0; background:#F4ECD8; color:#0E1B2E; }
.ps-menu__s{ display:grid; grid-template-columns:1fr 1fr; gap:2px 8px; margin:10px 0 0; padding:0; list-style:none; max-height:38vh; overflow:auto; }
.ps-drop__p .ps-menu__s a{ padding:8px 6px; font-size:.98rem; }
.ps-menu__none{ margin:10px 4px 0; font-size:.95rem; color:rgba(244,236,216,.75); }
.ps-menu__l{ margin:12px 0 0; padding:10px 0 0; list-style:none; border-top:1px solid rgba(244,236,216,.14); }
.ps-drop__p .ps-menu__l a{ padding:10px 6px; font-size:1.08rem; }
.ps-drop__p a.ps-menu__c{ justify-content:center; margin-top:12px; padding:13px 16px 11px; border-radius:999px; background:#F4ECD8; color:#0A3161; font-size:.78rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; }
.ps-pick{ display:none; }
@media (max-width:760px){
  .ps-only-phone.ps-menu{ display:block; }
  .pnfx-openk,.pnfx-opens{ display:none !important; }
  .ps-pick{ display:grid; gap:8px; margin:6px 0 4px; }
  .ps-pick label{ font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.68rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:rgba(244,236,216,.75); }
  .ps-pick__r{ display:grid; grid-template-columns:1fr auto; gap:8px; }
  .ps-pick select{ font:inherit; font-family:"Barlow Semi Condensed",Arial,sans-serif; font-size:1.05rem; padding:12px 14px; border-radius:12px; border:0; background:#F4ECD8; color:#0E1B2E; min-width:0; }
  .ps-pick button{ border:0; border-radius:12px; padding:0 18px; background:#B31942; color:#FFFFFF; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.8rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; cursor:pointer; }
}
/* the home page map on phones: state initials large enough to read (Preeti, 3 Dec 2026) */
@media (max-width:760px){
  #pn-us .pnus-map .pnus-labels,#pn-us .pnus-map .pnus-leaders{ display:inline !important; }
  #pn-us .pnus-map .pnus-lb{ font-size:21px; }
  #pn-us .pnus-map .pnus-lb--s{ font-size:16px; }
  #pn-us .pnus-map .pnus-lb--c{ font-size:19px; }
}
.ps-ft{ background:#082A30; color:rgba(244,236,216,.84); font-size:.95rem; line-height:1.5; }
.ps-ft__in{ display:grid; gap:24px 40px; grid-template-columns:minmax(0,1.5fr) repeat(2,minmax(0,1fr)); max-width:1336px; margin:0 auto; padding:clamp(28px,4vw,44px) clamp(16px,4vw,48px) 18px; }
.ps-ft__b p{ margin:10px 0 0; max-width:46ch; }
.ps-ft__brand{ display:flex; align-items:center; gap:10px; color:#F4ECD8; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:1.4rem; font-weight:700; text-decoration:none; }
.ps-ft__k{ margin:0 0 8px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.68rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:#E3C258; }
.ps-ft ul{ margin:0; padding:0; list-style:none; display:grid; gap:4px; }
.ps-ft ul a{ color:#F4ECD8; text-decoration:none; }
.ps-ft ul a:hover{ text-decoration:underline; text-decoration-color:#E3C258; text-underline-offset:3px; }
.ps-ft__legal{ grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:4px 18px; padding-top:16px; border-top:1px solid rgba(244,236,216,.12); font-size:.78rem; color:rgba(244,236,216,.6); }
@media (max-width:760px){
  .ps-ft__in{ grid-template-columns:1fr 1fr; gap:20px; }
  .ps-ft__b{ grid-column:1 / -1; }
}
.ps-about h2{ margin:34px 0 10px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:clamp(1.5rem,3vw,2.1rem); line-height:1.05; color:#0B3D45; }
.ps-about p,.ps-about li{ font-size:1.08rem; line-height:1.6; color:#34464A; max-width:66ch; }
.ps-about ol{ padding-left:1.2em; }
.ps-about li{ margin:0 0 8px; }
.ps-about p.ps-about__t{ font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:clamp(1.3rem,2.4vw,1.8rem); line-height:1.15; color:#8C6A12; margin:0 0 14px; }
.ps-about a:not(.ps-404__b){ color:#0B3D45; }
.ps-founder{ display:grid; grid-template-columns:270px 1fr; gap:44px; align-items:start; margin:14px 0 6px; }
.ps-founder__ph{ position:relative; margin:0 0 0 4px; padding:0 18px 18px 0; }
.ps-founder__ph::before{ content:""; position:absolute; left:18px; top:18px; right:0; bottom:0; border:2px solid #B31942; border-radius:999px 999px 22px 22px; }
.ps-founder__ph::after{ content:""; position:absolute; left:-14px; right:32px; bottom:-14px; height:58%; background:#0B3D45; border-radius:0 0 22px 22px; z-index:0; }
.ps-founder__ph img{ position:relative; z-index:1; display:block; width:100%; height:auto; aspect-ratio:4 / 5; object-fit:cover; object-position:50% 20%; border-radius:999px 999px 22px 22px; background:#E9DFC6; box-shadow:0 26px 44px -22px rgba(16,38,43,.55); }
.ps-founder__star{ position:absolute; z-index:2; left:-6px; bottom:4px; width:58px; height:58px; display:grid; place-items:center; border-radius:50%; background:#0B3D45; box-shadow:0 0 0 4px #F4ECD8; }
.ps-founder__star svg{ width:30px; height:30px; }
.ps-about p.ps-founder__n{ margin:6px 0 0; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:clamp(2rem,4vw,2.6rem); font-weight:700; line-height:1; color:#0B3D45; }
.ps-about p.ps-founder__r{ margin:8px 0 18px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.8rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:#8A3A22; }
.ps-about ul.ps-founder__f{ display:flex; flex-wrap:wrap; gap:12px 30px; margin:18px 0 0; padding:16px 0 0; list-style:none; border-top:1px solid rgba(16,38,43,.15); }
.ps-about ul.ps-founder__f li{ margin:0; font-size:1rem; }
.ps-about ul.ps-founder__f b{ display:block; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:1.6rem; color:#0B3D45; }
@media (max-width:700px){
  .ps-founder{ grid-template-columns:1fr; gap:34px; }
  .ps-founder__ph{ width:min(78%,280px); margin:6px auto 0; }
  .ps-about p.ps-founder__n,.ps-about p.ps-founder__r{ text-align:center; }
}
.ps-about__ctas{ display:flex; flex-wrap:wrap; gap:12px; margin-top:10px; }
.ps-404 a.ps-404__b--line{ background:transparent; box-shadow:inset 0 0 0 2px #0B3D45; color:#0B3D45; }
.ps-ct form{ display:grid; grid-template-columns:1fr 1fr; gap:14px 18px; margin:22px 0 0; }
.ps-ct label{ display:flex; flex-direction:column; gap:6px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:#0B3D45; }
.ps-ct .ps-ct__w{ grid-column:1 / -1; }
.ps-ct input,.ps-ct select,.ps-ct textarea{ font:inherit; font-family:"Barlow Semi Condensed",Arial,sans-serif; font-size:1.02rem; letter-spacing:0; text-transform:none; color:#10262B; background:#fff; border:1px solid rgba(16,38,43,.25); border-radius:8px; padding:11px 12px; width:100%; box-sizing:border-box; }
.ps-ct textarea{ min-height:150px; resize:vertical; }
.ps-ct input:focus,.ps-ct select:focus,.ps-ct textarea:focus{ outline:2px solid #E3C258; outline-offset:1px; }
.pnst-btn:not(.pnst-btn--line),.pnus-btn:not(.pnus-btn--line){ background:#0A3161 !important; color:#F4ECD8 !important; box-shadow:none !important; }
.pnst-hero .pnst-btn:not(.pnst-btn--line),.pnus-hero .pnus-btn:not(.pnus-btn--line){ background:#F4ECD8 !important; color:#0A3161 !important; }
.ps-ct button{ justify-self:start; border:0; cursor:pointer; padding:14px 26px 12px; border-radius:999px; background:#0A3161; color:#F4ECD8; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.18em; text-transform:uppercase; }
.ps-ct .ps-ct__err{ color:#8A3A22; font-size:.95rem; margin:0; }
.ps-ct .ps-ct__ok{ margin:18px 0 0; padding:14px 16px; background:#fff; border-left:4px solid #B31942; border-radius:6px; }
@media (max-width:640px){ .ps-ct form{ grid-template-columns:1fr; } }
.ps-nl{ background:#0A3161; color:#FFFFF0; }
.ps-nl__in{ display:grid; grid-template-columns:minmax(0,1.1fr) minmax(0,1fr); gap:18px 40px; align-items:center; max-width:1336px; margin:0 auto; padding:clamp(26px,4vw,40px) clamp(16px,4vw,48px); }
.ps-nl p.ps-nl__k{ margin:0 0 6px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.7rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:#FFFFF0; }
.ps-nl h2{ margin:0 0 8px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:clamp(1.5rem,3vw,2.1rem); line-height:1.05; color:#FFFFF0; }
.ps-nl p{ margin:0; font-size:1.02rem; line-height:1.5; color:rgba(255,255,240,.84); max-width:52ch; }
.ps-nl form{ display:flex; flex-wrap:wrap; gap:10px; }
.ps-nl input{ flex:1 1 220px; min-width:0; font:inherit; font-size:1.02rem; color:#0F1B2D; background:#fff; border:0; border-radius:999px; padding:13px 18px; }
.ps-nl input:focus{ outline:2px solid #FFFFF0; outline-offset:2px; }
.ps-nl button{ flex:none; border:0; cursor:pointer; padding:14px 24px 12px; border-radius:999px; background:#B31942; color:#FFFFFF; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.18em; text-transform:uppercase; }
.ps-nl button:hover{ background:#8E1434; }
.ps-nl__fine{ flex-basis:100%; font-size:.82rem !important; color:rgba(255,255,240,.62) !important; }
.ps-nl__msg{ flex-basis:100%; font-size:.95rem !important; color:#FFFFF0 !important; }
@media (max-width:760px){ .ps-nl__in{ grid-template-columns:1fr; } }
.ps-404{ max-width:760px; margin:0 auto; padding:clamp(48px,10vh,110px) clamp(16px,4vw,48px); }
.ps-404 p.ps-404__k{ margin:0 0 10px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.74rem; font-weight:700; letter-spacing:.22em; text-transform:uppercase; color:#8A3A22; }
.ps-404 h1{ margin:0 0 12px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:clamp(2.2rem,5vw,3.4rem); line-height:1; color:#0B3D45; }
.ps-404 a.ps-404__b{ display:inline-flex; margin-top:18px; padding:14px 26px 12px; border-radius:999px; background:#0A3161; color:#F4ECD8; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.18em; text-transform:uppercase; text-decoration:none; }
'''

AMERICANA = r'''
/* ===== Americana (Preeti Sinha, Founder, 12 Dec 2026: "redesign this website to make it more emotional and related to
   American culture"). Heritage editorial: Caslon headlines, navy and ivory, flag red for small marks, square tailored
   edges, paper grain, ribbon and star ornaments. Layered over the page styles, so every page takes it. ===== */
:root{ --am-navy:#0A3161; --am-deep:#0A2240; --am-ink:#16233A; --am-ivory:#F5EFE2; --am-paper:#FBF8F0; --am-cream:#EFE6D2; --am-red:#B31942; --am-mut:#4E5A6E;
  --am-serif:"Libre Caslon Display","Libre Caslon Text",Georgia,"Times New Roman",serif; --am-text:"Libre Caslon Text",Georgia,"Times New Roman",serif;
  --am-grain:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .25 0 0 0 0 .14 0 0 0 .075 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  --am-pin:repeating-linear-gradient(90deg,rgba(255,255,255,.028) 0 1px,transparent 1px 10px); }
body{ background:var(--am-ivory) var(--am-grain); color:var(--am-ink); }
/* the masthead */
.ps-hd{ background:var(--am-deep); border-bottom:0; box-shadow:0 1px 0 rgba(245,239,226,.14); }
.ps-ribbon{ height:7px; background:linear-gradient(180deg,var(--am-red) 0 3px,var(--am-ivory) 3px 4px,var(--am-red) 4px 7px); }
.ps-hd__in{ height:72px; }
.ps-brand__t{ font-family:var(--am-serif); font-weight:400; font-size:1.62rem; letter-spacing:.01em; }
.ps-brand__s{ margin-top:5px; font-size:.56rem; letter-spacing:.28em; color:rgba(245,239,226,.6); }
.ps-nav > a,.ps-drop > summary{ border-radius:0; font-size:.74rem; letter-spacing:.2em; }
.ps-nav > a:hover,.ps-drop > summary:hover,.ps-drop[open] > summary{ background:transparent; text-decoration:underline; text-decoration-color:var(--am-red); text-decoration-thickness:2px; text-underline-offset:8px; }
.ps-nav > a.ps-cta{ background:transparent; color:var(--am-ivory); box-shadow:inset 0 0 0 1px rgba(245,239,226,.7); margin-left:10px; padding:0 18px; }
.ps-nav > a.ps-cta:hover{ background:var(--am-ivory); color:var(--am-deep); text-decoration:none; }
.ps-drop__p{ border-radius:2px; background:var(--am-deep); border-color:rgba(245,239,226,.2); }
.ps-drop__p a{ border-radius:0; }
.ps-menu > summary{ border-radius:0; }
.ps-drop__p a.ps-menu__c{ border-radius:0; }
.ps-menu__q,.ps-pick select,.ps-pick button{ border-radius:0 !important; }
@media (max-width:760px){
  .ps-hd__in{ height:60px; }
  .ps-brand__t{ font-size:1.3rem; }
  .ps-brand__s{ font-size:.5rem; letter-spacing:.22em; }
  .ps-drop__p{ top:70px; }
}
/* type: Caslon headlines over every page */
main h1,main h2,.ps-nl h2{ font-family:var(--am-serif) !important; font-weight:400 !important; letter-spacing:-.01em !important; text-transform:none !important; }
main h1{ line-height:1 !important; }
main h2{ line-height:1.06 !important; }
main h3{ font-family:var(--am-text) !important; font-weight:400 !important; letter-spacing:0 !important; text-transform:none !important; line-height:1.18 !important; }
main .pnst-line{ font-family:var(--am-text) !important; font-weight:400 !important; letter-spacing:0 !important; line-height:1.25 !important; }
main .pnst-figs b,main .pnus-figs b,main .pnst-as__n,main .pnst-as__f,main .pnst-si__big,main .pnst-cap1__f,main .psw-f,main .psw-n b,main .ps-founder__f b,main .pnus-row__nm,main .pnst-std__nm{ font-family:var(--am-text) !important; font-weight:400 !important; letter-spacing:-.005em !important; }
main .ps-about p.ps-about__t,main .ps-about p.ps-founder__n{ font-family:var(--am-text); font-weight:400; }
main .ps-about p.ps-about__t{ font-style:italic; color:var(--am-navy); }
main .pnst-eb::before,main .pnus-eb::before{ content:"\2605" !important; width:auto !important; height:auto !important; background:none !important; opacity:1 !important; color:var(--am-red); font-size:1.05em; letter-spacing:0; }
main .pnst-hero .pnst-eb::before,main .pnus-hero .pnus-eb::before{ color:#E8A3B4; }
main #pn-us h2.pnus-h1{ margin:0; max-width:none; color:var(--am-ivory) !important; font-size:clamp(2.6rem,5.4vw,5rem); }
/* the bands: deep navy with a fine pinstripe; ivory and paper with grain */
main .pnst-hero,main .pnus-hero,main .pnst-si,main .psw-h{ background:var(--am-pin),radial-gradient(70% 80% at 85% 20%,rgba(27,79,143,.35) 0%,rgba(27,79,143,0) 65%),var(--am-deep) !important; }
main .pnst-iv,main .pnus-list,main .pnus-close{ background:var(--am-grain),var(--am-ivory) !important; }
main .pnst-pp,main .pnus-how{ background:var(--am-grain),var(--am-paper) !important; }
main .pnfx-bar{ background:var(--am-navy) !important; }
/* tailored edges: square buttons and chips, cards with a hairline */
main .pnst-btn,main .pnus-btn,main .pnst-chip,main .pnus-tab,main .pnus-chip,main .pnus-so,main .pnus-more,main .pnus-find input,main .pnfx-op,main .ps-404__b,main .psw-c,main .ps-ct button,main .ps-ct input,main .ps-ct select,main .ps-ct textarea,main .pnus-card__ac,main .pnus-row.is-live .pnus-row__ac{ border-radius:0 !important; }
main .pnst-btn,main .pnus-btn,main .ps-404__b{ letter-spacing:.22em !important; }
main .pnst-as,main .pnst-mapcard,main .pnst-sol,main .pnst-si__bill,main .pnst-si__card,main .pnfx-sy,main .pnus-card,main .pnus-step,main .pnst-hold,main .psw-i{ border-radius:2px !important; }
main .pnst-iv .pnst-as:not(.pnst-as--lead),main .pnst-pp .pnst-mapcard,main .pnst-iv .pnst-sol,main .pnfx-sy,main .pnus-step,main .pnst-pp .pnst-sol{ background:var(--am-paper) !important; box-shadow:0 0 0 1px rgba(10,49,97,.16),0 18px 30px -26px rgba(10,34,64,.45) !important; border-color:transparent !important; }
main .pnst-as--lead{ background:var(--am-pin),var(--am-navy) !important; }
main .psw-i{ background:var(--am-paper); border-top:3px double var(--am-navy); box-shadow:0 0 0 1px rgba(10,49,97,.14); }
main .pn-rule{ background:none !important; height:auto !important; border:0 !important; }
/* the Wednesday letter on cream, the footer in deep navy with its closing line */
.ps-nl{ background:var(--am-grain),var(--am-cream); color:var(--am-ink); border-top:1px solid rgba(10,49,97,.18); }
.ps-nl p.ps-nl__k{ color:var(--am-red); }
.ps-nl h2{ color:var(--am-navy); font-size:clamp(1.7rem,3.2vw,2.4rem); }
.ps-nl p{ color:var(--am-mut); }
.ps-nl input{ border-radius:0; box-shadow:inset 0 0 0 1px rgba(10,49,97,.3); }
.ps-nl input:focus{ outline-color:var(--am-navy); }
.ps-nl button{ border-radius:0; background:var(--am-navy); }
.ps-nl button:hover{ background:var(--am-deep); }
.ps-nl__fine{ color:var(--am-mut) !important; }
.ps-nl__msg{ color:var(--am-navy) !important; }
.ps-ft{ background:var(--am-pin),var(--am-deep); }
.ps-ft__motto{ text-align:center; padding:clamp(34px,5vw,56px) 16px clamp(22px,3vw,30px); border-bottom:1px solid rgba(245,239,226,.12); max-width:1336px; margin:0 auto; }
.ps-ft__stars{ margin:0 0 10px; font-size:.8rem; letter-spacing:.9em; color:rgba(245,239,226,.55); }
.ps-ft__line{ margin:0; font-family:var(--am-text); font-style:italic; font-size:clamp(1.4rem,3vw,2.2rem); line-height:1.2; color:var(--am-ivory); }
.ps-ft__brand{ font-family:var(--am-serif); font-weight:400; }
.ps-ft__k{ color:#E8A3B4; }
/* the home page opening: the flag and the promise */
.ps-open{ background:var(--am-grain),var(--am-ivory); border-bottom:1px solid rgba(10,49,97,.14); }
.ps-open__in{ display:grid; grid-template-columns:minmax(0,1.02fr) minmax(0,1fr); gap:clamp(24px,4vw,64px); align-items:center; max-width:1336px; margin:0 auto; padding:clamp(40px,6vw,88px) clamp(16px,4vw,48px) clamp(36px,5vw,72px); }
.ps-kick{ display:flex; align-items:center; gap:12px; margin:0 0 20px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.26em; text-transform:uppercase; color:var(--am-red); }
.ps-kick::after{ content:""; flex:0 0 64px; height:1px; background:currentColor; opacity:.6; }
main .ps-open h1{ margin:0; font-size:clamp(2.7rem,5.6vw,5.4rem); line-height:1 !important; color:var(--am-navy); text-wrap:balance; }
main .ps-open h1 em{ font-family:var(--am-text); font-style:italic; color:var(--am-red); }
.ps-open__lead{ margin:22px 0 0; max-width:54ch; font-family:var(--am-text); font-size:clamp(1.06rem,1.35vw,1.22rem); line-height:1.65; color:#2B3548; }
.ps-open__ctas{ display:flex; flex-wrap:wrap; gap:12px; margin-top:28px; }
.ps-btn{ display:inline-flex; align-items:center; gap:12px; padding:16px 26px 14px; background:var(--am-navy); color:var(--am-ivory); font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.8rem; font-weight:700; letter-spacing:.22em; text-transform:uppercase; text-decoration:none; }
.ps-btn:hover{ background:var(--am-deep); }
.ps-btn--line{ background:transparent; color:var(--am-navy); box-shadow:inset 0 0 0 1px var(--am-navy); }
.ps-btn--line:hover{ background:var(--am-navy); color:var(--am-ivory); }
.ps-open__art{ margin:0; position:relative; }
.ps-open__art img{ display:block; width:100%; height:auto; box-shadow:0 0 0 1px rgba(10,49,97,.16),0 30px 40px -28px rgba(10,34,64,.55); }
.ps-open__art figcaption{ margin:10px 0 0; font-family:var(--am-text); font-style:italic; font-size:.95rem; color:var(--am-mut); }
/* the story bands: a full-width photograph with one line about the BASE standards */
.ps-band{ position:relative; overflow:hidden; min-height:clamp(420px,62vh,640px); display:flex; align-items:flex-end; background:var(--am-deep); color:var(--am-ivory); }
.ps-band picture,.ps-band img{ position:absolute; inset:0; width:100%; height:100%; }
.ps-band img{ object-fit:cover; object-position:center 55%; }
.ps-band::after{ content:""; position:absolute; inset:0; background:linear-gradient(90deg,rgba(10,34,64,.86) 0%,rgba(10,34,64,.55) 38%,rgba(10,34,64,0) 70%),linear-gradient(0deg,rgba(10,34,64,.55) 0%,rgba(10,34,64,0) 45%); }
.ps-band__in{ position:relative; z-index:1; width:100%; max-width:1336px; margin:0 auto; padding:clamp(40px,6vw,84px) clamp(16px,4vw,48px); }
.ps-band__k{ display:flex; align-items:center; gap:12px; margin:0 0 14px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.26em; text-transform:uppercase; color:#F2B8C6; }
.ps-band__k::before{ content:"\2605"; letter-spacing:0; }
.ps-band__h{ margin:0; max-width:17ch; font-family:var(--am-serif); font-size:clamp(2rem,4.2vw,3.6rem); line-height:1.04; color:var(--am-ivory); text-wrap:balance; }
.ps-band__p{ margin:18px 0 0; max-width:50ch; font-family:var(--am-text); font-size:clamp(1rem,1.3vw,1.15rem); line-height:1.6; color:rgba(245,239,226,.9); }
main .ps-band + .pn-rule,main .pn-rule:has(+ .ps-band){ display:none !important; }
.ps-band--family-table img{ object-position:center 60%; }
.ps-band--prairie-barn img{ object-position:30% 60%; }
@media (min-width:761px){
  .ps-band--prairie-barn::after{ background:linear-gradient(270deg,rgba(10,34,64,.86) 0%,rgba(10,34,64,.55) 38%,rgba(10,34,64,0) 70%),linear-gradient(0deg,rgba(10,34,64,.55) 0%,rgba(10,34,64,0) 45%); }
  .ps-band--prairie-barn .ps-band__in{ display:flex; flex-direction:column; align-items:flex-end; text-align:right; }
  .ps-band--prairie-barn .ps-band__k{ flex-direction:row-reverse; }
}
@media (max-width:760px){
  .ps-band{ min-height:520px; }
  .ps-band::after{ background:linear-gradient(0deg,rgba(10,34,64,.92) 0%,rgba(10,34,64,.6) 48%,rgba(10,34,64,.05) 78%); }
  .ps-band--main-street img{ object-position:58% 50%; }
}
/* the creed: the Preamble and the BASE standards (Basic Standards for Everyone) */
.ps-creed{ background:var(--am-grain),var(--am-paper); }
.ps-creed__in{ max-width:1336px; margin:0 auto; padding:clamp(44px,6vw,84px) clamp(16px,4vw,48px); }
.ps-creed blockquote{ max-width:900px; margin:0 auto; text-align:center; }
.ps-creed blockquote p{ margin:0; font-family:var(--am-text); font-style:italic; font-size:clamp(1.25rem,2.3vw,1.85rem); line-height:1.45; color:var(--am-navy); }
.ps-creed blockquote p b{ font-style:normal; font-weight:400; font-family:var(--am-serif); font-size:1.12em; }
.ps-creed cite{ display:block; margin-top:16px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-style:normal; font-size:.74rem; font-weight:700; letter-spacing:.24em; text-transform:uppercase; color:var(--am-red); }
.ps-creed cite a{ color:inherit; text-underline-offset:3px; }
.ps-orn{ display:flex; align-items:center; justify-content:center; gap:16px; margin:clamp(34px,4vw,52px) auto; color:var(--am-red); font-size:.9rem; }
.ps-orn::before,.ps-orn::after{ content:""; width:min(160px,28vw); height:3px; border-top:1px solid rgba(10,49,97,.45); border-bottom:1px solid rgba(10,49,97,.45); }
.ps-creed__k{ margin:0 0 12px; text-align:center; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.26em; text-transform:uppercase; color:var(--am-red); }
main .ps-creed h2{ margin:0 auto; text-align:center; font-size:clamp(2rem,4vw,3.3rem); color:var(--am-navy); max-width:22ch; }
.ps-creed__sub{ margin:14px auto 0; max-width:60ch; text-align:center; font-size:1.08rem; line-height:1.6; color:var(--am-mut); }
.ps-base{ display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); margin:clamp(28px,4vw,48px) 0 0; padding:0; list-style:none; border-top:1px solid rgba(10,49,97,.3); border-bottom:1px solid rgba(10,49,97,.3); }
.ps-base li{ padding:26px 18px 24px; border-left:1px solid rgba(10,49,97,.16); text-align:center; }
.ps-base li:first-child{ border-left:0; }
.ps-base__n{ display:block; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.74rem; font-weight:700; color:var(--am-red); letter-spacing:.24em; }
.ps-base__t{ display:block; margin-top:8px; font-family:var(--am-serif); font-size:1.65rem; line-height:1.05; color:var(--am-navy); }
.ps-base__d{ display:block; margin-top:10px; font-size:.98rem; line-height:1.45; color:var(--am-mut); }
@media (max-width:1100px){ .ps-base{ grid-template-columns:repeat(4,minmax(0,1fr)); } .ps-base li:nth-child(5){ border-left:0; } .ps-base li:nth-child(n+5){ border-top:1px solid rgba(10,49,97,.16); } }
@media (max-width:760px){
  .ps-open__in{ grid-template-columns:1fr; padding-top:30px; }
  .ps-open__art{ order:-1; max-width:440px; }
  .ps-kick{ font-size:.68rem; letter-spacing:.22em; margin-bottom:14px; }
  .ps-base{ grid-template-columns:1fr 1fr; }
  .ps-base li{ padding:20px 12px; border-left:0; border-top:1px solid rgba(10,49,97,.16); }
  .ps-base li:nth-child(even){ border-left:1px solid rgba(10,49,97,.16); }
  .ps-base li:first-child,.ps-base li:nth-child(2){ border-top:0; }
  .ps-base li:last-child{ grid-column:1 / -1; border-left:0; }
  .ps-base__t{ font-size:1.4rem; }
}
'''


SCRIPT = r'''
(function(){
  /* other websites open in a new tab; the menus close on a click outside or Escape */
  var host = window.location.hostname;
  Array.prototype.forEach.call(document.querySelectorAll('a[href^="http"]'), function (a) {
    var h = '';
    try { h = new URL(a.href).hostname; } catch (e) { return; }
    if (h !== host) {
      if (!a.target) { a.target = '_blank'; }
      if (!/noopener/.test(a.rel || '')) { a.rel = ((a.rel || '') + ' noopener').trim(); }
    }
  });
  /* phone menu: filter the states as the visitor types; the home page picker opens the chosen state */
  var q = document.getElementById('ps-find');
  if (q) {
    q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase(), shown = 0;
      Array.prototype.forEach.call(document.querySelectorAll('.ps-menu__s li'), function (li) {
        var ok = !v || li.textContent.toLowerCase().indexOf(v) !== -1;
        li.hidden = !ok; if (ok) { shown++; }
      });
      document.querySelector('.ps-menu__none').hidden = shown > 0;
    });
  }
  var pick = document.getElementById('ps-pick');
  if (pick) {
    pick.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = pick.elements.state.value;
      if (v) { window.location.href = '/' + v + '/'; }
    });
    pick.elements.state.addEventListener('change', function () { if (this.value) { window.location.href = '/' + this.value + '/'; } });
  }
  var drops = document.querySelectorAll('.ps-drop');
  function closeAll(except) {
    Array.prototype.forEach.call(drops, function (d) { if (d !== except) { d.removeAttribute('open'); } });
  }
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('.ps-drop') : null;
    closeAll(d);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(null); } });
  /* the Wednesday letter: send the address to Buttondown; with no Buttondown username set, write the request by email */
  Array.prototype.forEach.call(document.querySelectorAll('.ps-nl__f'), function (f) {
    var msg = f.querySelector('.ps-nl__msg');
    function say(t) { msg.textContent = t; msg.hidden = false; }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var em = f.email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { say('Please enter a valid email address.'); f.email.focus(); return; }
      var to = f.getAttribute('action');
      if (!to) {
        say('Your email is opening with the request filled in. Send it and we will add you.');
        location.href = 'mailto:contact@perfectstates.com?subject=' + encodeURIComponent('Subscribe me to the Perfect States letter') + '&body=' + encodeURIComponent('Please add ' + em + ' to the Perfect States Wednesday letter.');
        return;
      }
      var data = new FormData(); data.append('email', em); data.append('embed', '1');
      f.querySelector('button').disabled = true;
      fetch(to, { method: 'POST', body: data, mode: 'no-cors' }).then(function () {
        say('Thank you. Please check your inbox to confirm your subscription.'); f.reset();
      }).catch(function () {
        say('That did not go through. Please try again, or write to contact@perfectstates.com.');
      }).then(function () { f.querySelector('button').disabled = false; });
    });
  });
})();
'''


DEPLOY = r"""#!/bin/sh
# perfectstates.com: bring the website up to date with the branch perfectstates-site of the Perfect Nations repository.
# Written by tools/build_perfect_states_site.py; never edit by hand. The website keeps a clone of the branch in
# public_html/_deploy; a cron job of the hosting account runs this file every 10 minutes:
#   /bin/sh <public_html>/_deploy/.deploy.sh
# It fetches the branch, writes its files over the website with Git itself (a separate index, so the clone stays as it
# is), and removes any file the branch no longer has. The clone and .well-known are never touched.
set -e
DIR=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$DIR/.." && pwd)
cd "$DIR"
git fetch -q origin perfectstates-site
git reset -q --hard FETCH_HEAD
GIT_INDEX_FILE="$DIR/.git/website-index"
export GIT_INDEX_FILE
cd "$ROOT"
git --git-dir="$DIR/.git" --work-tree="$ROOT" read-tree FETCH_HEAD
git --git-dir="$DIR/.git" --work-tree="$ROOT" checkout-index -a -f
git --git-dir="$DIR/.git" --work-tree="$ROOT" clean -fdq -e /_deploy/ -e /.well-known/
"""


def font_css():
    out = []
    for fam, folder, weights in FONTS:
        for w in weights:
            f = '%s-latin-%d-normal.woff2' % (folder, w)
            if not (OUT / 'assets' / 'fonts' / f).exists():
                sys.exit('missing font sites/perfectstates/assets/fonts/%s' % f)
            out.append("@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:swap;src:url('/assets/fonts/%s') format('woff2')}" % (fam, w, f))
    for fam, folder, w, style in SERIF_FONTS:
        f = '%s-latin-%d-%s.woff2' % (folder, w, style)
        if not (OUT / 'assets' / 'fonts' / f).exists():
            sys.exit('missing font sites/perfectstates/assets/fonts/%s' % f)
        out.append("@font-face{font-family:'%s';font-style:%s;font-weight:%d;font-display:swap;src:url('/assets/fonts/%s') format('woff2')}" % (fam, style, w, f))
    return '\n'.join(out)


def header(states):
    items = ''.join('<li><a href="/%s/"><img src="%s" alt="" width="27" height="18" loading="lazy" decoding="async">%s</a></li>' % (
        s, us_extras.FLAGCDN % us_extras.symbols()['states'][s]['flag'], ent(n)) for s, n in states)
    plain = ''.join('<li><a href="/%s/">%s</a></li>' % (s, ent(n)) for s, n in states)
    return '''<a class="ps-skip" href="#main">Skip to the page</a>
<header class="ps-hd">
  <div class="ps-ribbon" aria-hidden="true"></div>
  <div class="ps-hd__in">
    <a class="ps-brand" href="/" aria-label="Perfect States, home">%s<span class="ps-brand__w"><span class="ps-brand__t">Perfect States</span><span class="ps-brand__s">Est. 2026 &middot; New York</span></span></a>
    <nav class="ps-nav" aria-label="Perfect States">
      <a class="ps-only-laptop" href="/#pnus-list">The 50 states</a>
      <details class="ps-drop ps-only-laptop">
        <summary>Blueprints</summary>
        <ul class="ps-drop__p">
          <li class="ps-drop__k">Open now</li>
          %s
          <li><a class="ps-drop__all" href="/#pnus-list">All 50 states</a></li>
          <li class="ps-only-phone"><a class="ps-drop__all" href="/about/">About Perfect States</a></li>
          <li class="ps-only-phone"><a class="ps-drop__all" href="%s/">Perfect Nations</a></li>
        </ul>
      </details>
      <a class="ps-only-laptop" href="/statehouse-wire/">Statehouse Wire</a>
      <a class="ps-only-laptop" href="/about/">About</a>
      <a class="ps-only-laptop" href="%s/">Perfect Nations</a>
      <a class="ps-cta ps-only-laptop" href="/contact/">Contact</a>
      <details class="ps-drop ps-menu ps-only-phone">
        <summary aria-label="Menu"><span class="ps-menu__i" aria-hidden="true"><i></i><i></i><i></i></span>Menu</summary>
        <div class="ps-drop__p ps-menu__p">
          <label class="ps-menu__k" for="ps-find">Find a state</label>
          <input id="ps-find" class="ps-menu__q" type="search" placeholder="Type a state, such as Texas" autocomplete="off">
          <ul class="ps-menu__s">%s</ul>
          <p class="ps-menu__none" hidden>No state by that name.</p>
          <ul class="ps-menu__l">
            <li><a href="/#pnus-list">The 50 states</a></li>
            <li><a href="/statehouse-wire/">The Statehouse Wire</a></li>
            <li><a href="/about/">About Perfect States</a></li>
            <li><a href="%s/">Perfect Nations</a></li>
          </ul>
          <a class="ps-menu__c" href="/contact/">Contact Perfect States</a>
        </div>
      </details>
    </nav>
  </div>
</header>''' % (mark(), items, PN, PN, plain, PN)


# The Wednesday letter (Preeti Sinha, Founder, 2 Dec 2026: "let's build a newsletter to send out on Wednesdays
# at 9 a.m."; 3 Dec 2026: "add the sign up form"; 10 Dec 2026: "let's choose buttondown and create a new account with
# contact@perfectstates.com"). Sign-ups go to the Perfect States newsletter on Buttondown, which sends the letter.
# BUTTONDOWN_USER is the Buttondown username of that newsletter; empty, the form writes the request by email instead.
BUTTONDOWN_USER = 'PerfectStates'
NEWSLETTER_ACTION = ('https://buttondown.com/api/emails/embed-subscribe/%s' % BUTTONDOWN_USER) if BUTTONDOWN_USER else ''


def signup(h='h2'):
    return '''<section class="ps-nl" id="newsletter" aria-labelledby="ps-nl-h">
  <div class="ps-nl__in">
    <div>
      <p class="ps-nl__k">The Wednesday letter</p>
      <%s id="ps-nl-h">Perfect States, every Wednesday.</%s>
      <p>One letter a week, at 9 in the morning Eastern: what the state blueprints show about the BASE standards, and what changed.</p>
    </div>
    <form class="ps-nl__f" method="post" action="%s" novalidate>
      <label class="ps-skip" for="ps-nl-email">Your email</label>
      <input id="ps-nl-email" name="email" type="email" autocomplete="email" placeholder="Your email" required>
      <button type="submit" data-reach-submit>Subscribe</button>
      <p class="ps-nl__msg" role="status" hidden></p>
      <p class="ps-nl__fine">Free. One email a week. Unsubscribe at any time from any letter.</p>
    </form>
  </div>
</section>''' % (h, h, ent(NEWSLETTER_ACTION))


def footer(states):
    return '''<footer class="ps-ft">
  <div class="ps-ft__motto">
    <p class="ps-ft__stars" aria-hidden="true">&#9733; &#9733; &#9733; &#9733; &#9733;</p>
    <p class="ps-ft__line">A more perfect Union, one state at a time.</p>
  </div>
  <div class="ps-ft__in">
    <div class="ps-ft__b">
      <a class="ps-ft__brand" href="/">%s Perfect States</a>
      <p>The BASE standards for every American: food, water, shelter, energy, education, health and a livelihood, state by state.</p>
    </div>
    <div><p class="ps-ft__k">Perfect States</p><ul><li><a href="/#pnus-list">The 50 state blueprints</a></li><li><a href="/statehouse-wire/">The Statehouse Wire</a></li><li><a href="/about/">About Perfect States</a></li><li><a href="/contact/">Contact Perfect States</a></li></ul></div>
    <div><p class="ps-ft__k">Perfect Nations</p><ul>
      <li><a href="%s/">Perfect Nations</a></li>
      <li><a href="%s/blueprints/united-states/">The United States blueprint</a></li>
      <li><a href="%s/blueprints/">Blueprints of Nations</a></li>
      <li><a href="%s/contact/">Contact</a></li>
    </ul></div>
    <p class="ps-ft__legal"><span>&copy; %d Perfect Nations LLC</span><span>Perfect States is a subsidiary of Perfect Nations LLC</span><span>Perfect Nations&reg; is a registered trademark</span><span>New York</span></p>
  </div>
</footer>''' % (mark('ps-mark'), PN, PN, PN, PN, date.today().year)


WIRE_LAB = re.compile(r'<p class="pnfx-lab"><b>.*?</b><i><span class="pnfx-dot"></span>The wire &middot; (\d+) stories</i></p>', re.S)


def wire_label(body):
    """The moving tape on the home page and the blueprints names The Statehouse Wire and opens its page."""
    body = body.replace('aria-label="Investment news of the open Perfect States"', 'aria-label="The Statehouse Wire"')
    return WIRE_LAB.sub(lambda m: '<a class="pnfx-lab" href="/statehouse-wire/" style="text-decoration:none"><b>The Statehouse Wire</b>'
                        '<i><span class="pnfx-dot"></span>%s stories &middot; See all</i></a>' % m.group(1), body)


def document(path, title, desc, body, states):
    body = wire_label(body)
    url = SITE + path
    ld = json.dumps({'@context': 'https://schema.org', '@type': 'WebPage', 'name': title, 'url': url, 'description': desc,
                     'isPartOf': {'@type': 'WebSite', 'name': 'Perfect States', 'url': SITE + '/'},
                     'publisher': {'@type': 'Organization', 'name': 'Perfect Nations', 'url': PN + '/'}}, ensure_ascii=True)
    return '''<!DOCTYPE html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%s</title>
<meta name="description" content="%s">
<link rel="canonical" href="%s">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Perfect States">
<meta property="og:title" content="%s">
<meta property="og:description" content="%s">
<meta property="og:url" content="%s">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#0A2240">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/barlow-condensed-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/barlow-semi-condensed-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/libre-caslon-display-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://flagcdn.com">
<style>
%s
%s
%s
</style>
<script type="application/ld+json">%s</script>
</head>
<body>
%s
<main id="main">
%s
</main>
%s
%s
<script>%s</script>
</body>
</html>
''' % (ent(title), ent(desc), url, ent(title), ent(desc), url, font_css(), CHROME.strip(), AMERICANA.strip(), ld, header(states), body, signup(), footer(states), SCRIPT.strip())


def strip_banner(page):
    return re.sub(r'^\s*<!--.*?-->\s*', '', page, count=1, flags=re.S)


def write(rel, text):
    p = OUT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    bad = [c for c in text if ord(c) > 126]
    if bad:
        sys.exit('%s: non-ASCII characters %r' % (rel, bad[:5]))
    if rel.endswith(('.html', '.svg')):
        text = recolor(text)
    p.write_text(text, encoding='utf-8')


def about():
    """The About page (Preeti Sinha, Founder, 2 Dec 2026: keep the live site and add the About page)."""
    return '''<section class="ps-404 ps-about">
  <p class="ps-404__k">About Perfect States</p>
  <h1>Perfect States</h1>
  <p class="ps-about__t">The BASE standards for every American.</p>
  <p>Perfect States asks a simple question of each of the fifty states: what would it take for every resident to have food, water, shelter, energy, education, health and a livelihood?</p>
  <h2>A blueprint for each state.</h2>
  <ol>
    <li><b>Strengths.</b> What the state already owns: its land, water, funds, universities and, above all, its people.</li>
    <li><b>The BASE standards.</b> Where residents stand on each one, measured from official sources. Where no official measure is published, the page says so.</li>
    <li><b>Proposals.</b> The steps, in order, that would secure every standard for everyone, built on what the state already invests.</li>
  </ol>
  <h2>Every figure sourced.</h2>
  <p>Each figure comes from a primary publisher, such as the Census Bureau, the Bureau of Economic Analysis or the state itself, and carries its year and a link. Nothing is estimated.</p>
  <h2>The Founder.</h2>
  <div class="ps-founder">
    <figure class="ps-founder__ph"><img src="%s/wp-content/uploads/2026/02/Preeti-BW.jpeg" alt="Preeti Sinha, Founder of Perfect States" width="900" height="1125" loading="lazy" decoding="async" onerror="this.style.display='none'"><span class="ps-founder__star" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.6l2.8 6 6.6.7-4.9 4.4 1.4 6.5L12 16.9l-5.9 3.3 1.4-6.5-4.9-4.4 6.6-.7z" fill="#F4ECD8"/></svg></span></figure>
    <div>
      <p class="ps-founder__n">Preeti Sinha</p>
      <p class="ps-founder__r">Founder, Perfect States</p>
      <p>Preeti Sinha founded Perfect States to ask one question of every state: what would it take for every resident to have the BASE standards? She also founded Perfect Nations, which asks the same question of every nation.</p>
      <p>She has spent thirty years in finance. She began in investment banking at JP Morgan, Lehman Brothers, HSBC and Rabobank. At the African Development Bank she managed the thirteenth replenishment of the African Development Fund, which raised US$7.3 billion from 27 countries. From 2021 to 2024 she led the United Nations Capital Development Fund in New York as its Executive Secretary.</p>
      <ul class="ps-founder__f">
        <li><b>30 years</b> in finance</li>
        <li><b>US$7.3bn</b> raised from 27 countries</li>
        <li><b>New York</b> where Perfect States is based</li>
      </ul>
    </div>
  </div>
  <h2>A subsidiary of Perfect Nations LLC.</h2>
  <p>Perfect States is a subsidiary of Perfect Nations LLC. <a href="%s/">Perfect Nations</a> works with nations around the world on the same BASE standards.</p>
  <h2>The logo.</h2>
  <style>
/* the logo explained (Preeti Sinha, Founder, 12 Dec 2026: "the logo is different from pn ... explain ps logo") */
.ps-logo-ex{ display:grid; grid-template-columns:200px 1fr; gap:40px; align-items:center; margin:14px 0 6px; }
.ps-logo-ex__im{ margin:0; }
.ps-logo-ex__im img{ display:block; width:100%%; height:auto; border-radius:22%%; box-shadow:0 22px 40px -22px rgba(16,38,43,.55); }
.ps-about ul.ps-logo-ex__l{ margin:0; padding:0; list-style:none; }
.ps-about ul.ps-logo-ex__l li{ margin:0 0 12px; }
.ps-about p.ps-logo-ex__n{ margin:4px 0 0; font-size:.98rem; color:#5E6878; }
@media (max-width:700px){
  .ps-logo-ex{ grid-template-columns:1fr; gap:24px; }
  .ps-logo-ex__im{ width:min(56%%,200px); margin:4px auto 0; }
}
  </style>
  <div class="ps-logo-ex">
    <figure class="ps-logo-ex__im"><img src="/assets/ps-logo.svg" alt="The Perfect States logo: a ring of fifty stars around a cup, in ivory on blue, with the top star in red" width="200" height="200" loading="lazy" decoding="async"></figure>
    <div>
      <ul class="ps-logo-ex__l">
        <li><b>Fifty stars, one for each state.</b> They stand in a single ring, each the same size, so that no state is left outside the circle.</li>
        <li><b>The cup.</b> It comes from Perfect Nations and stands for good governance, which holds the BASE standards for every resident.</li>
        <li><b>The colors of the flag.</b> Ivory stars on Old Glory Blue, with the top star in flag red.</li>
      </ul>
      <p class="ps-logo-ex__n">The Perfect Nations logo sets the same cup in gold, inside laurels and stars, one for each BASE standard. Perfect States keeps the cup and gives it the fifty states.</p>
    </div>
  </div>
  <div class="ps-about__ctas"><a class="ps-404__b" href="/">See all 50 states</a> <a class="ps-404__b ps-404__b--line" href="/contact/">Contact Perfect States</a></div>
</section>''' % (PN, PN)


# The home page opening (Preeti Sinha, Founder, 12 Dec 2026: Americana): the flag and the promise, then the creed, the
# Preamble of the Constitution and the BASE standards, before the map of the fifty states. BASE is Basic Standards for
# Everyone, as on Perfect Nations; never a count of seven (Preeti Sinha, Founder, 12 Dec 2026).
BASE_STANDARDS = [('BASE', 'Food', 'Good food on every table, every day.'),
         ('BASE', 'Water', 'Clean, safe water from every tap.'),
         ('BASE', 'Shelter', 'A safe and decent home for every family.'),
         ('BASE', 'Energy', 'Heat in winter, light at night, power to work.'),
         ('BASE', 'Education', 'A good school for every child.'),
         ('BASE', 'Health', 'Care close to home, when it is needed.'),
         ('BASE', 'Livelihood', 'Honest work that pays a decent living.')]
PREAMBLE = 'https://www.archives.gov/founding-docs/constitution-transcript'


def opening():
    base = ''.join('<li><span class="ps-base__n">%s</span><span class="ps-base__t">%s</span><span class="ps-base__d">%s</span></li>' % s
                    for s in BASE_STANDARDS)
    return '''<section class="ps-open" aria-labelledby="ps-open-h">
  <div class="ps-open__in">
    <div class="ps-open__t">
      <p class="ps-kick">Fifty states &middot; One promise</p>
      <h1 id="ps-open-h">A good life, within reach of <em>every</em> American.</h1>
      <p class="ps-open__lead">From the harbors of Maine to the ranch country of Texas, from the farms of Iowa to the Pacific coast, families work for the same things: food on the table, clean water, a safe home, heat and light, a good school, care when they are sick, and honest work that pays. Perfect States shows, state by state, how each of the fifty can secure them for everyone who lives there.</p>
      <div class="ps-open__ctas"><a class="ps-btn" href="#pnus-list">Find your state</a><a class="ps-btn ps-btn--line" href="/about/">Our story</a></div>
    </div>
    <figure class="ps-open__art"><img src="/assets/photos/flag-heartland-1400.webp" srcset="/assets/photos/flag-heartland-800.webp 800w, /assets/photos/flag-heartland-1400.webp 1400w" sizes="(max-width:760px) 92vw, 48vw" alt="The flag of the United States waving on a tall flagpole beside a red barn and a white farmhouse, with wheat fields and a gravel lane at sunset" width="1400" height="1050" fetchpriority="high"></figure>
  </div>
</section>
<section class="ps-creed" aria-labelledby="ps-creed-h">
  <div class="ps-creed__in">
    <blockquote>
      <p>&ldquo;<b>We the People</b> of the United States, in Order to form a more perfect Union, &hellip; promote the general Welfare, and secure the Blessings of Liberty to ourselves and our Posterity &hellip;&rdquo;</p>
      <cite><a href="%s">The Preamble to the Constitution of the United States, 1787</a></cite>
    </blockquote>
    <p class="ps-orn" aria-hidden="true">&#9733;</p>
    <p class="ps-creed__k">BASE &middot; Basic Standards for Everyone</p>
    <h2 id="ps-creed-h">The BASE standards, for every American.</h2>
    <p class="ps-creed__sub">The same basic standards of living, in every one of the fifty states. Each blueprint shows where its residents stand on each one, and the steps that would secure every one of them for everyone.</p>
    <ul class="ps-base">%s</ul>
  </div>
</section>
''' % (PREAMBLE, base)


# The story bands (Preeti Sinha, Founder, 12 Dec 2026: photographs made in Canva for the Americana home page). Three
# full-width photographs, each with one short line about the BASE standards. The files are kept in the repository in
# sites/perfectstates/assets/photos (WebP, 1000 and 2000 pixels wide; the flag 800 and 1400), like the fonts.
PHOTOS = ['flag-heartland-800.webp', 'flag-heartland-1400.webp'] + ['%s-%d.webp' % (n, w) for n in ('main-street', 'family-table', 'prairie-barn') for w in (1000, 2000)]
BANDS = {
    'main-street': ('Every town in America',
                    'The same BASE standards, on every Main Street.',
                    'Food, water, a safe home, energy, a good school, care close to home and honest work. Every town asks for the same things, and every state can secure them.',
                    'A small-town Main Street at dusk, with lit shop windows and street lamps'),
    'family-table': ('Around the table',
                     'Good food on every table, and a decent living to pay for it.',
                     'A good life starts at home: a meal shared, a roof overhead, a job that pays. Each blueprint shows how close a state is to securing every BASE standard for every family.',
                     'A family passing bread and a water jug across a table set with a checked cloth'),
    'prairie-barn': ('From the land',
                     'Each state already holds what it needs.',
                     'Land, water, energy and the people who work them. The blueprints show, state by state, how they can secure the BASE standards for everyone who lives there.',
                     'A red barn and a windmill on the open prairie at sunrise, with a dirt road and a wire fence'),
}


def band(key):
    k, h, p, alt = BANDS[key]
    return '''<section class="ps-band ps-band--%s" aria-label="%s">
  <picture><img src="/assets/photos/%s-2000.webp" srcset="/assets/photos/%s-1000.webp 1000w, /assets/photos/%s-2000.webp 2000w" sizes="100vw" alt="%s" width="2000" height="1125" loading="lazy" decoding="async"></picture>
  <div class="ps-band__in">
    <p class="ps-band__k">%s</p>
    <p class="ps-band__h">%s</p>
    <p class="ps-band__p">%s</p>
  </div>
</section>
''' % (key, ent(k), key, key, key, ent(alt), ent(k), ent(h), ent(p))


CONTACT_TO = 'contact@perfectstates.com'
TOPICS = ['A state blueprint', 'A briefing for my state', 'A partnership', 'Press', 'Something else']


def contact():
    """The Contact page of Perfect States (Preeti Sinha, Founder, 2 Dec 2026: "develop its own about and contact
    page"). A static site sends no mail itself: the form writes the letter and opens the visitor's own email, addressed to
    CONTACT_TO, with the state and the subject filled in. ?about=blueprint|briefing and ?country=<State> preset the form."""
    names = [s['name'] for s in json.loads((ROOT / 'data' / 'us-states.json').read_text(encoding='utf-8'))['states']]
    opts = ''.join('<option>%s</option>' % ent(n) for n in ['All of the United States'] + names)
    tops = ''.join('<option>%s</option>' % t for t in TOPICS)
    return '''<section class="ps-404 ps-about ps-ct">
  <p class="ps-404__k">Contact Perfect States</p>
  <h1>Write to Perfect States</h1>
  <p class="ps-about__t">State leaders, agencies, foundations and partners: tell us which state, and what you would like to do.</p>
  <form id="ps-ct" novalidate>
    <label>Your name<input name="name" autocomplete="name" required></label>
    <label>Your email<input name="email" type="email" autocomplete="email" required></label>
    <label>Organization<input name="org" autocomplete="organization"></label>
    <label>State<select name="state">%s</select></label>
    <label class="ps-ct__w">About<select name="topic">%s</select></label>
    <label class="ps-ct__w">Your message<textarea name="msg" required></textarea></label>
    <p class="ps-ct__err ps-ct__w" id="ps-ct-err" role="alert" hidden>Please add your name, a valid email and a message.</p>
    <button type="submit">Write the email</button>
  </form>
  <p class="ps-ct__ok" id="ps-ct-ok" role="status" hidden>Your email is opening, addressed to Perfect States. If nothing opens, write to <a href="mailto:%s">%s</a>.</p>
  <h2>Prefer your own email?</h2>
  <p>Write to <a href="mailto:%s">%s</a>. Every letter is read in full.</p>
  <p>Perfect States is a subsidiary of Perfect Nations LLC.</p>
</section>
<script>
(function(){
  var f = document.getElementById('ps-ct'); if (!f) { return; }
  var q = {}; try { new URLSearchParams(location.search).forEach(function(v, k){ q[k] = v; }); } catch (e) {}
  var st = q.state || q.country || '';
  if (st === 'United States') { st = 'All of the United States'; }
  Array.prototype.forEach.call(f.state.options, function(o){ if (o.text === st) { f.state.value = o.text; } });
  if (q.about === 'blueprint') { f.topic.value = 'A state blueprint'; }
  if (q.about === 'briefing') { f.topic.value = 'A briefing for my state'; }
  f.addEventListener('submit', function(e){
    e.preventDefault();
    var ok = f.name.value.trim() && /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(f.email.value.trim()) && f.msg.value.trim();
    document.getElementById('ps-ct-err').hidden = !!ok;
    if (!ok) { return; }
    var subj = 'Perfect States: ' + f.topic.value + ' (' + f.state.value + ')';
    var body = f.msg.value.trim() + '\\n\\n' + f.name.value.trim() + (f.org.value.trim() ? ', ' + f.org.value.trim() : '') + '\\n' + f.email.value.trim() + '\\nState: ' + f.state.value;
    document.getElementById('ps-ct-ok').hidden = false;
    location.href = 'mailto:%s?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
  });
})();
</script>''' % (opts, tops, CONTACT_TO, CONTACT_TO, CONTACT_TO, CONTACT_TO, CONTACT_TO)


# The Statehouse Wire (Preeti Sinha, Founder, 3 Dec 2026: "build a new page with a newswire like in PN";
# she named it "The Statehouse Wire"). Every item comes from data/us/state-wire.json: dated, with its figure as
# published, one line, the kind and the source with its link. Nothing on this page is estimated.
WIRE_GROUPS = [('bonds', 'Bonds'), ('ratings', 'Ratings'), ('funds', 'Grants and funds'), ('budgets', 'Budgets')]
FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
               'November', 'December']


def wire_group(kind):
    k = kind.lower()
    if 'rating' in k:
        return 'ratings'
    if 'surplus' in k or 'budget' in k:
        return 'budgets'
    if 'bond' in k or 'note' in k or 'securitization' in k:
        return 'bonds'
    return 'funds'


def statehouse_wire(states):
    doc = us_extras.wire()
    items = doc['items']
    open_slugs = dict(states)
    flags = us_extras.symbols()['states']
    counts = {}
    rows, month = [], None
    done = audit_state_wire.checks()
    for it in items:
        g = wire_group(it['type'])
        counts[g] = counts.get(g, 0) + 1
        m = it['date'][:7]
        if m != month:
            if month is not None:
                rows.append('</ol>')
            y, mo = m.split('-')
            rows.append('<h2 class="psw-m" data-m="%s">%s %s</h2><ol class="psw-l">' % (m, FULL_MONTHS[int(mo) - 1], y))
            month = m
        name = ent(it['state'])
        flag = '<img src="%s" alt="" width="30" height="20" loading="lazy" decoding="async">' % (
            us_extras.FLAGCDN % flags[it['slug']]['flag']) if it['slug'] in flags else ''
        state = ('<a class="psw-s" href="/%s/">%s%s</a>' % (it['slug'], flag, name)) if it['slug'] in open_slugs \
            else '<span class="psw-s">%s%s</span>' % (flag, name)
        sig = ' <span class="psw-sig">%s</span>' % ent(it['signal']) if it.get('signal') else ''
        also = ' and <a href="%s">%s</a>' % (ent(it['url2']), ent(it['source2'])) if it.get('url2') else ''
        # the verified mark: only on an item that passed its second reading and has not changed since
        on = audit_state_wire.verified_on(it, done)
        mark = ('<img class="psw-v" src="/assets/ps-verified.svg" alt="Verified by Perfect States" title="Verified by Perfect States '
                'against its source, %s" width="46" height="46" loading="lazy" decoding="async">' % us_extras.when(on)) if on else ''
        rows.append('''<li class="psw-i" data-g="%s">
  <p class="psw-d"><time datetime="%s">%s</time></p>%s
  <div class="psw-b">
    <p class="psw-top">%s<span class="psw-k">%s</span>%s</p>
    <p class="psw-f">%s</p>
    <p class="psw-t">%s</p>
    <p class="psw-src">Source: <a href="%s">%s</a>%s</p>
  </div>
</li>''' % (g, it['date'], us_extras.when(it['date']), mark, state, ent(it['type']), sig, ent(it['figure']), ent(it['line']),
             ent(it['url']), ent(it['source']), also))
    if month is not None:
        rows.append('</ol>')
    n_states = len(set(it['slug'] for it in items))
    chips = '<button type="button" class="psw-c is-on" data-g="">All <b>%d</b></button>' % len(items) + ''.join(
        '<button type="button" class="psw-c" data-g="%s">%s <b>%d</b></button>' % (g, lab, counts.get(g, 0))
        for g, lab in WIRE_GROUPS if counts.get(g))
    return '''<style>
.psw-h{ background:#0A3161; color:#F4ECD8; }
.psw-h__in{ max-width:1100px; margin:0 auto; padding:clamp(36px,7vw,72px) clamp(16px,4vw,48px) clamp(28px,5vw,48px); }
.psw-h p.psw-kk{ margin:0 0 12px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.74rem; font-weight:700; letter-spacing:.22em; text-transform:uppercase; color:rgba(244,236,216,.75); }
.psw-h p.psw-kk i{ display:inline-block; width:9px; height:9px; margin-right:9px; border-radius:50%%; background:#B31942; box-shadow:0 0 0 4px rgba(179,25,66,.25); vertical-align:1px; }
.psw-h h1{ margin:0; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:clamp(2.6rem,7vw,4.6rem); line-height:.95; letter-spacing:.005em; }
.psw-h p.psw-lead{ margin:16px 0 0; max-width:60ch; font-size:clamp(1.05rem,2vw,1.2rem); line-height:1.55; color:rgba(244,236,216,.86); }
.psw-n{ display:flex; flex-wrap:wrap; gap:14px 40px; margin:26px 0 0; padding:18px 0 0; list-style:none; border-top:1px solid rgba(244,236,216,.2); }
.psw-n li{ font-size:.95rem; color:rgba(244,236,216,.75); }
.psw-n b{ display:block; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:2rem; line-height:1.05; color:#F4ECD8; }
.psw{ max-width:1100px; margin:0 auto; padding:clamp(22px,4vw,40px) clamp(16px,4vw,48px) clamp(40px,6vw,64px); }
.psw-cs{ display:flex; flex-wrap:wrap; gap:8px; margin:0 0 6px; position:sticky; top:64px; z-index:5; padding:10px 0; background:#F4ECD8; }
.psw-c{ font:inherit; cursor:pointer; border:1px solid rgba(10,49,97,.3); background:transparent; color:#0A3161; border-radius:999px; padding:8px 14px 7px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.78rem; font-weight:700; letter-spacing:.14em; text-transform:uppercase; }
.psw-c b{ margin-left:6px; opacity:.6; }
.psw-c.is-on{ background:#0A3161; border-color:#0A3161; color:#F4ECD8; }
.psw-m{ margin:26px 0 8px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.82rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:#B31942; }
.psw-l{ margin:0; padding:0; list-style:none; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
.psw-l[hidden],.psw-m[hidden]{ display:none; }
.psw-i{ position:relative; display:flex; flex-direction:column; gap:8px; padding:18px 20px 16px; background:#fff; border-radius:14px; border-top:3px solid #0A3161; box-shadow:0 1px 0 rgba(10,49,97,.12); }
.psw-i[hidden]{ display:none; }
.psw-v{ position:absolute; top:12px; right:14px; width:46px; height:46px; }
.psw-d,.psw-top{ padding-right:56px; }
.psw-d{ margin:0; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.74rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:#B31942; }
.psw-b{ display:flex; flex-direction:column; flex:1; }
.psw-src{ margin-top:auto !important; padding-top:10px; }
.psw-b p{ margin:0; }
.psw-top{ display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; }
.psw-s{ display:inline-flex; align-items:center; gap:8px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:1.15rem; font-weight:700; color:#0A3161; text-decoration:none; }
a.psw-s:hover{ text-decoration:underline; text-underline-offset:3px; }
.psw-s img{ width:30px; height:20px; border-radius:2px; box-shadow:0 0 0 1px rgba(10,49,97,.2); object-fit:cover; }
.psw-k{ font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.68rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:#3B475A; padding:4px 9px 3px; border-radius:999px; background:#F4ECD8; }
.psw-sig{ font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.68rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:#fff; padding:4px 9px 3px; border-radius:999px; background:#B31942; }
.psw-f{ margin-top:8px !important; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:1.9rem; font-weight:700; line-height:1; color:#0A3161; }
.psw-t{ margin-top:6px !important; font-size:1.08rem; line-height:1.45; color:#0E1B2E; }
.psw-src{ font-size:.88rem; color:#3B475A; }
.psw-src a{ color:#1B4F8F; }
.psw-note img{ float:left; margin:2px 14px 6px 0; }
.psw-note{ margin:34px 0 0; padding:18px 20px; border-left:4px solid #B31942; background:#fff; border-radius:8px; font-size:1rem; line-height:1.55; color:#3B475A; }
@media (max-width:760px){
  .psw-cs{ top:56px; flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; margin-right:-16px; padding-right:16px; }
  .psw-cs::-webkit-scrollbar{ display:none; }
  .psw-c{ flex:none; }
  .psw-l{ grid-template-columns:1fr; }
  .psw-i{ padding:16px; }
  .psw-f{ font-size:1.7rem; }
}
</style>
<section class="psw-h">
  <div class="psw-h__in">
    <p class="psw-kk"><i></i>Perfect States &middot; Updated %s</p>
    <h1>The Statehouse Wire</h1>
    <p class="psw-lead">What the fifty states are raising and spending on homes, water, roads, schools and the rest of daily life: bonds, budgets, grants and credit ratings, each dated and linked to its source.</p>
    <ul class="psw-n">
      <li><b>%d</b> stories</li>
      <li><b>%d</b> states</li>
      <li><b>%s</b> latest</li>
    </ul>
  </div>
</section>
<section class="psw" aria-label="The Statehouse Wire">
  <div class="psw-cs" role="group" aria-label="Show">%s</div>
  %s
  <p class="psw-note"><img src="/assets/ps-verified.svg" alt="" width="46" height="46" loading="lazy" decoding="async">The shield inside the fifty stars marks a story that Perfect States has read a second time against its source. Every figure is shown as its source published it, and every story links to that source: a state treasurer, a state agency, a federal department or a rating agency. Each state's full picture, with its Proposals for the BASE standards, is on its blueprint.</p>
</section>
<script>(function(){
  var chips = document.querySelectorAll('.psw-c');
  Array.prototype.forEach.call(chips, function (c) {
    c.addEventListener('click', function () {
      var g = c.getAttribute('data-g');
      Array.prototype.forEach.call(chips, function (x) { x.classList.toggle('is-on', x === c); });
      Array.prototype.forEach.call(document.querySelectorAll('.psw-i'), function (i) { i.hidden = !!g && i.getAttribute('data-g') !== g; });
      Array.prototype.forEach.call(document.querySelectorAll('.psw-l'), function (l) {
        var any = l.querySelector('.psw-i:not([hidden])');
        l.hidden = !any; l.previousElementSibling.hidden = !any;
      });
    });
  });
})();</script>''' % (us_extras.when(doc['updated']), len(items), n_states, us_extras.when(items[0]['date']), chips, '\n'.join(rows))


def main():
    states = open_states()
    if not states:
        sys.exit('no open state blueprint (pn-us-<slug> in pages/manifest.json)')
    urls = ['/']
    home = strip_banner((PAGES / 'us-states.html').read_text(encoding='utf-8'))
    opts = ''.join('<option value="%s">%s</option>' % (sl, ent(n)) for sl, n in states)
    picker = ('<form class="ps-pick" id="ps-pick"><label for="ps-pick-s">Find your state</label><div class="ps-pick__r">'
              '<select id="ps-pick-s" name="state"><option value="">Choose a state</option>%s</select>'
              '<button type="submit">Open</button></div></form>\n      ' % opts)
    home = home.replace('<p class="pnfx-openk">', picker + '<p class="pnfx-openk">', 1)
    # the opening carries the page's h1; the map band is headed The fifty states
    home = home.replace('<h1 class="pnus-h1" id="pnus-h1">Perfect States</h1>', '<h2 class="pnus-h1" id="pnus-h1">The fifty states</h2>', 1)
    for f in PHOTOS + ['states/%s-%d.webp' % (sl, w) for sl in us_extras.photos() for w in (1200, 2400)]:
        if not (OUT / 'assets' / 'photos' / f).exists():
            sys.exit('missing photograph sites/perfectstates/assets/photos/%s' % f)
    # the story bands: Main Street after the creed, the family table before How it works, the prairie before the close
    home = home.replace('<section class="pnus-band pnus-how"', band('family-table') + '<section class="pnus-band pnus-how"', 1)
    home = home.replace('<section class="pnus-band pnus-close"', band('prairie-barn') + '<section class="pnus-band pnus-close"', 1)
    home = opening() + band('main-street') + home
    write('index.html', document('/', 'Perfect States | The BASE standards for every American',
                                 'What each of the 50 American states owns, what the BASE standards cost for every resident, '
                                 'and the steps that secure them. A Perfect Nations platform.', home, states))
    for slug, name in states:
        page = strip_banner((PAGES / ('us-%s.html' % slug)).read_text(encoding='utf-8'))
        m = re.search(r'<p class="pnst-line">(.*?)</p>', page, re.S)
        line = text_of(m.group(1)) if m else ''
        desc = ('%s Perfect %s: what the state owns, what the BASE standards cost for every resident, '
                'and the steps that secure them.' % (line, name)).strip()
        write('%s/index.html' % slug, document('/%s/' % slug, 'Perfect %s | Perfect States' % name, desc, page, states))
        urls.append('/%s/' % slug)
    write('about/index.html', document('/about/', 'About Perfect States | The BASE standards for every American',
                                       'Perfect States asks what it would take for every resident of each of the fifty states to have the BASE standards.',
                                       about(), states))
    urls.append('/about/')
    write('contact/index.html', document('/contact/', 'Contact Perfect States', 'Write to Perfect States about a state blueprint, a briefing or a partnership.', contact(), states))
    urls.append('/contact/')
    write('statehouse-wire/index.html', document('/statehouse-wire/', 'The Statehouse Wire | Perfect States',
                                                 'What the fifty states are raising and spending on homes, water, roads and schools: bonds, budgets, grants and ratings, each dated and sourced.',
                                                 statehouse_wire(states), states))
    urls.append('/statehouse-wire/')
    write('404.html', document('/404.html', 'Page not found | Perfect States', 'This page is not on Perfect States.', '''<section class="ps-404">
  <p class="ps-404__k">Perfect States</p>
  <h1>This page is not here.</h1>
  <p>The address may have changed. Every open state blueprint is on the map of the 50 states.</p>
  <a class="ps-404__b" href="/">See all 50 states</a>
</section>''', states))
    today = date.today().isoformat()
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % ''.join(
        '  <url><loc>%s%s</loc><lastmod>%s</lastmod></url>\n' % (SITE, u, today) for u in urls))
    write('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % SITE)
    write('favicon.svg', LOGO)
    write('assets/ps-logo.svg', LOGO)
    write('assets/ps-mark.svg', MARK)
    write('assets/ps-verified.svg', (ROOT / 'tools' / 'perfect_states_verified.svg').read_text(encoding='utf-8'))
    write('assets/ps-flag.svg', (ROOT / 'tools' / 'perfect_states_flag.svg').read_text(encoding='utf-8'))
    write('.htaccess', '''# perfectstates.com (built by tools/build_perfect_states_site.py; never edit by hand)
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html
RedirectMatch 404 /\\.git
RedirectMatch 404 ^/_deploy(/|$)
RedirectMatch 404 /\\.deploy\\.sh$
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\\.perfectstates\\.com$ [NC]
RewriteRule ^ https://perfectstates.com%{REQUEST_URI} [L,R=301]
</IfModule>
<IfModule mod_headers.c>
<FilesMatch "\\.(woff2|svg|webp)$">
Header set Cache-Control "public, max-age=31536000, immutable"
</FilesMatch>
<FilesMatch "\\.html$">
Header set Cache-Control "public, max-age=300, must-revalidate"
</FilesMatch>
</IfModule>
''')
    write('.deploy.sh', DEPLOY)
    print('sites/perfectstates: %d pages (%s), 404, sitemap, robots, favicon, .htaccess' % (len(urls), ', '.join(urls)))


if __name__ == '__main__':
    main()
