#!/usr/bin/env python3
"""Perfect Nations Op-Eds, built from data/op-eds.json (newest first).

v3.0 (14 Dec 2026), Preeti Sinha, Founder and Chief Designer: "I don't want the long form of the op-eds on the state of
the wire. The short cards are fine. What would be the best way to load the op-eds on WordPress or on GitHub? Should
they be separate posts, or would you create a page with all of them? Kindly proceed to do the best strategy."
The strategy, as for the Dispatches: every Op-Ed is its own WordPress post, in the category Op-Eds, at
https://perfectnations.com/<slug>/, with its own title, description, date and author for search engines and for
sharing; the post holds a short fallback, and the Live Pages plugin serves the Op-Ed in full from
pages/op-ed-<slug>.html (manifest key pn-oped@<slug>). One page, https://perfectnations.com/op-eds/ (WordPress page
holding root pn-opeds), lists every Op-Ed (pages/op-eds.html). GitHub stays the single source: data/op-eds.json.
State of Nations now shows the cards only. The homepage, State of Nations and the newsletter cards open the posts.

v2.2 (14 Dec 2026), Preeti Sinha, Founder and Chief Designer: "Remove views from founder and remove the other line
too" and "Remove nations solutions, not blame". The lead line under the nameplate (The view from the Founder and Chief
Designer of Perfect Nations: solutions, not blame.), two lines on a phone, is gone.

v2.1 (14 Dec 2026), Preeti Sinha, Founder and Chief Designer: "It should say Perfect Nations Op-Eds instead of founders
op-eds." The nameplate reads Perfect Nations Op-Eds, beside The opinion page (was By Perfect Nations), and each Op-Ed
reads Perfect Nations Op-Ed No. N.

Preeti Sinha, Founder and Chief Designer, 14 Dec 2026: "I would like all to display at least 6 opeds on the homepage
horizontally in the oped section and as compact 6 cards on the mobile. The newsletter should also feature latest 6
opeds. All above with links to all opeds."

Writes:
  pages/home-founders-note.html  the homepage section (root pn-note): the ink nameplate, then the latest six Op-Eds as
                                 cards in one row on a laptop and as compact cards, two by two, on a phone.
  pages/op-eds-son.html          the State of Nations section (read by tools/build_state_of_nations.py): the same cards.
  pages/op-eds.html              the page of all Op-Eds, https://perfectnations.com/op-eds/ (root pn-opeds).
  pages/op-ed-<slug>.html        each Op-Ed in full, on its own post (root pn-oped, manifest key pn-oped@<slug>).
  pages/manifest.json            the entries for the last two (with --manifest).
Every card opens the Op-Ed's own post. The newsletter (tools/build_newsletter.py) reads data/op-eds.json itself.

Rules: ASCII only (HTML entities), no contractions, every figure with its source in "sources".
Usage: python3 tools/build_op_eds.py [--manifest]
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data' / 'op-eds.json'
HOME = ROOT / 'pages' / 'home-founders-note.html'
SONP = ROOT / 'pages' / 'op-eds-son.html'
INDEXP = ROOT / 'pages' / 'op-eds.html'
MANIFEST = ROOT / 'pages' / 'manifest.json'
SITE = 'https://perfectnations.com'
SON = SITE + '/state-of-nations/'
INDEX = SITE + '/op-eds/'
WRITE = 'https://perfectnations.com/contact/?about=op-ed'
HOTSPOTS = 'https://perfectnations.com/hotspots/'
SHOWN = 6
VERSION = '3.1'  # 3.1: the Op-Eds are signed President and CEO, Perfect Nations; her title reads President and CEO everywhere (Preeti Sinha, 16 Dec 2026: "Yes change everywhere to President and CEO on website and app")


def a(s):
    """Attribute-safe text; the data already holds entities, so only quotes and bare ampersands are escaped."""
    s = re.sub(r'&(?![#a-zA-Z0-9]+;)', '&amp;', str(s))
    return s.replace('"', '&quot;').replace('<', '&lt;').replace('>', '&gt;')


def load():
    d = json.loads(DATA.read_text(encoding='utf-8'))
    eds = sorted(d['eds'], key=lambda e: (e['date'], e['no']), reverse=True)
    seen = set()
    for e in eds:
        for k in ('no', 'slug', 'date', 'label', 'title', 'stand', 'author', 'role', 'first', 'body', 'close', 'sources'):
            if not e.get(k):
                sys.exit('Op-Ed No. %s: "%s" is missing' % (e.get('no'), k))
        if e['no'] in seen:
            sys.exit('Op-Ed No. %s appears twice' % e['no'])
        if not re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', e['slug']):
            sys.exit('Op-Ed No. %s: the slug must be lower case words joined by hyphens' % e['no'])
        seen.add(e['no'])
    return d, eds


CSS = r'''
#pn-note{
  --np:#F3EBD8; --ink:#14110C; --ink2:#2E2A22; --ink3:#6B6250; --tc:#8A3A22; --g:#E3C258;
  --hd:var(--pn-font-heading,"Barlow Condensed","Arial Narrow",Arial,sans-serif);
  --sf:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Noto Serif","Times New Roman",serif;
  position:relative; width:100vw; margin-left:calc(50% - 50vw); overflow-x:clip; box-sizing:border-box;
  background:#F6F0E2; color:var(--ink); font-family:var(--sf); line-height:1.5; padding:clamp(20px,3.2vh,34px) 0;
}
#pn-note *, #pn-note *::before, #pn-note *::after{ box-sizing:border-box; }
#pn-note h1, #pn-note h2, #pn-note h3{ text-shadow:none !important; margin:0; text-transform:none !important; }
#pn-note p{ margin:0; }
#pn-note a{ text-decoration:none; }
#pn-note .fn-in{ max-width:1240px; margin:0 auto; padding:0 clamp(16px,4vw,48px); }
#pn-note .fn-page{ background:var(--np); border:1px solid var(--ink); box-shadow:0 0 0 5px var(--np), 0 0 0 6px var(--ink), 0 18px 40px -28px rgba(20,17,12,.6); }
/* the ink nameplate */
#pn-note .fn-mast{ display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr); align-items:center; gap:6px 18px; padding:10px clamp(14px,2.2vw,26px); background:var(--ink); color:#F4ECD8; }
#pn-note .fn-mast__k{ font-family:var(--hd); font-size:.64rem; font-weight:700; letter-spacing:.24em; text-transform:uppercase; color:rgba(244,236,216,.78); }
#pn-note .fn-mast__h{ display:flex; align-items:center; gap:16px; font-family:var(--sf) !important; font-style:normal; font-weight:700; font-size:clamp(1.5rem,2.4vw,2.1rem); line-height:1; letter-spacing:0; color:#F4ECD8 !important; }
#pn-note .fn-mast__h::before, #pn-note .fn-mast__h::after{ content:""; flex:none; width:8px; height:8px; border:1px solid #F4ECD8; transform:rotate(45deg); }
#pn-note .fn-mast__n{ justify-self:end; font-family:var(--hd); font-size:.64rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:rgba(244,236,216,.78); }
#pn-note .fn-lead-line{ margin:0 clamp(14px,2.2vw,26px); padding:8px 0 7px; border-bottom:1px solid var(--ink); text-align:center; font-style:italic; font-size:.98rem; color:var(--ink3); }
/* the Op-Eds: one row of columns on a laptop, the newest first */
#pn-note .fn-rail{ list-style:none; margin:0; padding:16px clamp(14px,2.2vw,26px) 4px; display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); }
#pn-note .fn-card{ min-width:0; border-left:1px solid rgba(20,17,12,.3); }
#pn-note .fn-card:first-child{ border-left:0; }
#pn-note .fn-card > a{ display:flex; flex-direction:column; height:100%; padding:4px 18px 10px; color:var(--ink); }
#pn-note .fn-card:first-child > a{ padding-left:0; }
#pn-note .fn-card:last-child > a{ padding-right:0; }
#pn-note .fn-c-eye{ font-family:var(--hd); font-size:.68rem; font-weight:700; letter-spacing:.18em; text-transform:uppercase; color:var(--tc); }
#pn-note .fn-c-eye span{ color:var(--ink3); }
#pn-note .fn-c-eye span.fn-c-new{ color:#F6F0E2; }
#pn-note .fn-c-new{ display:inline-block; margin-right:8px; padding:2px 6px 1px; background:var(--tc); color:#F6F0E2; letter-spacing:.14em; }
#pn-note .fn-c-t{ margin-top:7px; font-family:var(--sf) !important; font-weight:700; font-size:clamp(1.25rem,1.7vw,1.6rem); line-height:1.08; letter-spacing:-.005em; color:var(--ink) !important; }
#pn-note .fn-c-s{ margin-top:8px; font-style:italic; font-size:.98rem; line-height:1.42; color:var(--ink2); }
#pn-note .fn-c-by{ margin-top:10px; padding-top:8px; border-top:1px solid rgba(20,17,12,.22); font-family:var(--hd); font-size:.76rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--ink); }
#pn-note .fn-c-by small{ font-size:.68rem; letter-spacing:.08em; color:var(--ink3); }
#pn-note .fn-c-f{ margin-top:10px; font-size:.95rem; line-height:1.55; color:var(--ink2); display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:5; overflow:hidden; }
#pn-note .fn-c-f::first-letter{ float:left; font-weight:700; font-size:2.9rem; line-height:.8; margin:5px 6px 0 0; color:var(--tc); }
#pn-note .fn-c-go{ margin-top:auto; padding-top:12px; font-family:var(--hd); font-size:.8rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--ink); }
#pn-note .fn-c-go::after{ content:" \2192"; font-family:Arial,sans-serif; letter-spacing:0; }
#pn-note .fn-card > a:hover .fn-c-t, #pn-note .fn-card > a:focus-visible .fn-c-t{ text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:4px; }
#pn-note .fn-card > a:focus-visible{ outline:2px solid var(--tc); outline-offset:2px; }
#pn-note .fn-card--you > a{ justify-content:flex-start; }
#pn-note .fn-card--you .fn-c-t{ color:var(--tc) !important; }
#pn-note .fn-card--you .fn-c-go{ align-self:flex-start; padding:9px 14px; background:var(--g); color:#14110C; margin-top:14px; }
#pn-note .fn-rail[data-n="5"] .fn-c-f, #pn-note .fn-rail[data-n="6"] .fn-c-f{ display:none; }
#pn-note .fn-rail[data-n="5"] .fn-c-t, #pn-note .fn-rail[data-n="6"] .fn-c-t{ font-size:clamp(1.05rem,1.35vw,1.25rem); }
#pn-note .fn-rail[data-n="5"] .fn-c-s, #pn-note .fn-rail[data-n="6"] .fn-c-s{ font-size:.88rem; }
/* every Op-Ed (the page of all Op-Eds): rows of three */
#pn-note .fn-rail--all{ grid-auto-flow:row; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px 0; }
#pn-note .fn-rail--all .fn-card:nth-child(3n+1){ border-left:0; }
#pn-note .fn-rail--all .fn-card:nth-child(3n+1) > a{ padding-left:0; }
#pn-note .fn-rail--all .fn-card:nth-child(3n) > a{ padding-right:0; }
/* the close */
#pn-note .fn-foot{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px 16px; margin:8px clamp(14px,2.2vw,26px) 0; padding:12px 0 14px; border-top:1px solid var(--ink); }
#pn-note .fn-foot__q{ font-style:italic; font-size:.95rem; color:var(--ink3); }
#pn-note .fn-act{ display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
#pn-note .fn-btn{ display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:10px 18px; border:1px solid var(--ink); background:transparent; color:var(--ink) !important;
  font-family:var(--hd); font-size:.84rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; text-decoration:none; cursor:pointer; }
#pn-note .fn-btn.gold{ background:var(--g); border-color:var(--g); color:#14110C !important; }
#pn-note .fn-btn.gold::after{ content:"\2192"; font-family:Arial,sans-serif; letter-spacing:0; }
#pn-note .fn-btn:hover{ background:#14110C; color:#F4ECD8 !important; }
#pn-note .fn-btn.gold:hover{ background:#F0D68F; color:#14110C !important; }
#pn-note .fn-btn:focus-visible{ outline:2px solid var(--tc); outline-offset:2px; }
#pn-note sup.pn-reg{ position:relative !important; top:0 !important; }
@media (max-width:900px){
  #pn-note .fn-mast{ grid-template-columns:1fr; text-align:center; }
  #pn-note .fn-mast__h{ justify-content:center; }
  #pn-note .fn-mast__k, #pn-note .fn-mast__n{ justify-self:center; }
  #pn-note .fn-mast__k:empty{ display:none; }
  #pn-note .fn-rail{ grid-auto-flow:row; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px 0; }
  #pn-note .fn-card:nth-child(3n+1){ border-left:0; }
  #pn-note .fn-card:nth-child(3n+1) > a{ padding-left:0; }
  #pn-note .fn-c-f{ display:none; }
}
/* phones: compact cards, two by two */
@media (max-width:600px){
  #pn-note{ padding:14px 0; }
  #pn-note .fn-in{ padding:0 10px; }
  #pn-note .fn-mast{ gap:2px; padding:8px 12px; }
  #pn-note .fn-mast__h{ gap:10px; font-size:1.3rem; }
  #pn-note .fn-mast__k, #pn-note .fn-mast__n{ font-size:.58rem; }
  #pn-note .fn-lead-line{ margin:0 12px; padding:6px 0; font-size:.86rem; line-height:1.35; }
  #pn-note .fn-rail{ grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; padding:10px 12px 2px; }
  #pn-note .fn-card, #pn-note .fn-card:first-child{ border:1px solid rgba(20,17,12,.28); background:#F8F2E4; }
  #pn-note .fn-card:first-child{ border-top:3px solid var(--tc); }
  #pn-note .fn-card:last-child:nth-child(odd){ grid-column:1 / -1; }
  #pn-note .fn-card > a, #pn-note .fn-card:first-child > a, #pn-note .fn-card:last-child > a, #pn-note .fn-card:nth-child(3n+1) > a{ padding:9px 10px 10px; }
  #pn-note .fn-c-eye{ font-size:.56rem; letter-spacing:.12em; }
  #pn-note .fn-c-new{ margin-right:5px; padding:1px 4px 0; }
  #pn-note .fn-c-t, #pn-note .fn-rail[data-n="5"] .fn-c-t, #pn-note .fn-rail[data-n="6"] .fn-c-t{ margin-top:5px; font-size:1.02rem; line-height:1.12; }
  #pn-note .fn-c-s, #pn-note .fn-rail[data-n="5"] .fn-c-s, #pn-note .fn-rail[data-n="6"] .fn-c-s{ margin-top:5px; font-size:.8rem; line-height:1.35; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; overflow:hidden; }
  #pn-note .fn-c-by{ display:none; }
  #pn-note .fn-c-go{ padding-top:8px; font-size:.66rem; letter-spacing:.12em; }
  #pn-note .fn-card--you .fn-c-go{ margin-top:8px; padding:7px 10px; }
  #pn-note .fn-foot{ margin:6px 12px 0; padding:10px 0 12px; }
  #pn-note .fn-foot__q{ display:none; }
  #pn-note .fn-act{ width:100%; gap:8px; }
  #pn-note .fn-btn{ flex:1 1 0; justify-content:center; min-height:42px; padding:9px 12px; font-size:.74rem; letter-spacing:.12em; }
}
'''

# an Op-Ed in full, on its own post: the opinion page, two columns of text
CSS_ART = r'''
#pn-note .fn-arts{ margin:6px clamp(14px,2.2vw,26px) 0; }
#pn-note .fn-art{ display:block; }
#pn-note .fn-mast a{ color:inherit !important; text-decoration:none; }
#pn-note .fn-more-h{ margin:18px clamp(14px,2.2vw,26px) 0; padding:10px 0 0; border-top:3px double var(--ink); font-family:var(--hd); font-size:.76rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--tc); }
#pn-note .fn-title{ font-size:clamp(1.9rem,3vw,2.7rem) !important; }
/* a post sits inside the theme's padded containers: zero them on the post that holds an Op-Ed, and hide the theme title */
body:has(#pn-note){ background:#F6F0E2 !important; }
.site-content:has(#pn-note), #content:has(#pn-note), .ast-container:has(#pn-note), #primary:has(#pn-note), .site-main:has(#pn-note),
article:has(#pn-note), .entry-content:has(#pn-note), .wp-block-html:has(#pn-note), .elementor-widget-html:has(#pn-note),
.elementor-widget-wrap:has(#pn-note), .e-con:has(#pn-note), .e-con-inner:has(#pn-note){
  margin-top:0 !important; padding-top:0 !important; margin-bottom:0 !important; padding-bottom:0 !important;
  border:0 !important; box-shadow:none !important; background:transparent !important; max-width:none !important; }
article:has(#pn-note) .entry-header, article:has(#pn-note) .entry-meta, article:has(#pn-note) .post-thumb,
article:has(#pn-note) .ast-single-post-order, article:has(#pn-note) .post-thumb-img-content{ display:none !important; }
#pn-note .fn-cols{ display:grid; grid-template-columns:minmax(0,.9fr) minmax(0,2.1fr); gap:0; padding:16px 0 4px; }
#pn-note .fn-head{ padding-right:24px; border-right:1px solid rgba(20,17,12,.35); }
#pn-note .fn-eye{ font-family:var(--hd); font-size:.68rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--tc); }
#pn-note .fn-eye span{ color:var(--ink3); }
#pn-note .fn-title{ margin-top:8px; font-family:var(--sf) !important; font-weight:700; font-size:clamp(1.6rem,2.4vw,2.15rem); line-height:1.06; letter-spacing:-.01em; color:var(--ink) !important; }
#pn-note .fn-stand{ margin-top:10px; font-style:italic; font-size:1.08rem; line-height:1.42; color:var(--ink2); }
#pn-note .fn-by{ display:flex; align-items:center; flex-wrap:wrap; gap:4px 10px; margin-top:14px; padding-top:10px; border-top:1px solid rgba(20,17,12,.25); font-family:var(--hd); font-size:.84rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--ink); }
#pn-note .fn-by i{ display:inline-block; width:8px; height:8px; transform:rotate(45deg); background:var(--tc); }
#pn-note .fn-by small{ font-size:.74rem; letter-spacing:.1em; color:var(--ink3); }
#pn-note .fn-pull{ margin-top:18px; padding:14px 0 0; border-top:3px double var(--ink); font-family:var(--sf); font-weight:700; font-size:1.25rem; line-height:1.2; color:var(--ink); }
#pn-note .fn-pull::before{ content:"\201C"; display:block; height:.5em; font-size:3rem; line-height:.8; color:var(--tc); }
#pn-note .fn-body{ padding-left:24px; }
#pn-note .fn-lead{ column-count:2; column-gap:26px; column-rule:1px solid rgba(20,17,12,.2); font-size:1.02rem; line-height:1.6; color:var(--ink2); }
#pn-note .fn-lead p + p{ margin-top:10px; }
#pn-note .fn-lead b{ font-family:var(--hd); font-size:1.08rem; letter-spacing:.02em; color:var(--ink); }
#pn-note .fn-first::first-letter{ float:left; font-weight:700; font-size:3.7rem; line-height:.8; margin:6px 8px 0 0; color:var(--tc); }
#pn-note .fn-close{ margin-top:12px !important; font-family:var(--hd); font-size:1.35rem; font-weight:700; line-height:1.15; color:var(--ink) !important; break-inside:avoid; }
#pn-note .fn-src{ margin-top:12px !important; padding-top:8px; border-top:1px solid rgba(20,17,12,.2); font-size:.8rem !important; line-height:1.45; color:var(--ink3); column-span:all; }
#pn-note .fn-src a{ color:var(--ink3); text-decoration:underline; }
#pn-note .fn-src b{ font-family:var(--hd); font-size:.7rem; letter-spacing:.14em; text-transform:uppercase; color:var(--tc); }
@media (max-width:900px){
  #pn-note .fn-cols{ grid-template-columns:1fr; }
  #pn-note .fn-head{ padding:0 0 14px; border-right:0; border-bottom:1px solid rgba(20,17,12,.35); }
  #pn-note .fn-body{ padding:14px 0 0; }
  #pn-note .fn-lead{ column-count:1; }
}
@media (max-width:600px){
  #pn-note .fn-arts{ margin:6px 12px 0; }
  #pn-note .fn-cols{ padding:10px 0 2px; }
  #pn-note .fn-eye{ font-size:.62rem; letter-spacing:.14em; }
  #pn-note .fn-title{ margin-top:6px; font-size:1.5rem; }
  #pn-note .fn-stand{ margin-top:6px; font-size:.95rem; line-height:1.38; }
  #pn-note .fn-by{ margin-top:10px; padding-top:8px; font-size:.76rem; }
  #pn-note .fn-by small{ font-size:.66rem; }
  #pn-note .fn-pull{ margin-top:12px; padding-top:10px; font-size:1.02rem; }
  #pn-note .fn-pull::before{ font-size:2.2rem; }
  #pn-note .fn-lead{ font-size:.95rem; line-height:1.5; }
  #pn-note .fn-first::first-letter{ margin:4px 6px 0 0; font-size:2.9rem; }
}
'''


def url_of(e):
    return '%s/%s/' % (SITE, e['slug'])


def card(e, newest):
    new = '<span class="fn-c-new">Latest</span>' if newest else ''
    return ('<li class="fn-card"><a href="%s">'
            '<p class="fn-c-eye">%sNo. %d <span>&#183; %s</span></p>'
            '<h3 class="fn-c-t">%s</h3>'
            '<p class="fn-c-s">%s</p>'
            '<p class="fn-c-by">%s <small>%s</small></p>'
            '<p class="fn-c-f">%s</p>'
            '<span class="fn-c-go">Read the Op-Ed</span></a></li>'
            % (a(url_of(e)), new, e['no'], e['label'], e['title'], e['stand'], e['author'], e['role'], e['first']))


def you_card():
    return ('<li class="fn-card fn-card--you"><a href="%s">'
            '<p class="fn-c-eye">Co-Designers</p>'
            '<h3 class="fn-c-t">The next Op-Ed could be yours</h3>'
            '<p class="fn-c-s">Invited Co-Designers write op-eds on how each crisis can be resolved, every figure with its source.</p>'
            '<span class="fn-c-go">Write an op-ed</span></a></li>' % a(WRITE))


def rail(eds, newest_no, limit=SHOWN, every=False, label='The latest Op-Eds'):
    """Cards for the Op-Eds given; a Co-Designers' card closes the row while it holds fewer than six."""
    shown = eds if every else eds[:limit]
    items = [card(e, e['no'] == newest_no) for e in shown]
    if every or len(items) < limit:
        items.append(you_card())
    cls = 'fn-rail fn-rail--all' if every else 'fn-rail'
    n = 3 if every else len(items)
    return '<ul class="%s" data-n="%d" aria-label="%s">\n%s\n</ul>' % (cls, n, label, '\n'.join(items))


def mast(tag='h2', link=False):
    """The ink nameplate: Perfect Nations Op-Eds between The opinion page and Every week, free to read (v2.2: no lead line)."""
    name = 'Perfect Nations Op-Eds'
    if link:
        name = '<a href="%s">%s</a>' % (a(INDEX), name)
    ident = ' id="fn-title"' if tag in ('h1', 'h2') else ''
    return ('<header class="fn-mast"><p class="fn-mast__k">The opinion page</p>'
            '<%s class="fn-mast__h"%s>%s</%s>'
            '<p class="fn-mast__n">Every week &#183; free to read</p></header>' % (tag, ident, name, tag))


def foot(buttons, note=True):
    """The close: a line on the sources, then the buttons given as (label, href, gold)."""
    links = ''.join('<a class="fn-btn%s" href="%s">%s</a>' % (' gold' if g else '', a(h), t) for t, h, g in buttons)
    q = '<p class="fn-foot__q">Every figure has a primary source, listed under each Op-Ed.</p>' if note else ''
    return '<div class="fn-foot">%s<p class="fn-act">%s</p></div>' % (q, links)


def article(e):
    srcs = ' &#183;\n'.join('<a href="%s" target="_blank" rel="noopener">%s</a>' % (a(u), t) for t, u in e['sources'])
    body = '\n'.join('<p>%s</p>' % p for p in e['body'])
    pull = '<p class="fn-pull">%s</p>' % e['pull'] if e.get('pull') else ''
    return ('<article class="fn-art" aria-labelledby="op-ed-t">\n'
            '<div class="fn-cols"><div class="fn-head">'
            '<p class="fn-eye">Perfect Nations Op-Ed <span>&#183; No. %d &#183; <time datetime="%s">%s</time></span></p>'
            '<h1 class="fn-title" id="op-ed-t">%s</h1>'
            '<p class="fn-stand">%s</p>'
            '<p class="fn-by"><i aria-hidden="true"></i>%s <small>%s</small></p>%s</div>\n'
            '<div class="fn-body"><div class="fn-lead">\n<p class="fn-first">%s</p>\n%s\n<p class="fn-close">%s</p>\n'
            '<p class="fn-src"><b>Sources</b><br>\n%s.\nInstitutions are named for reference only.</p>\n'
            '</div></div></div>\n</article>'
            % (e['no'], e['date'], e['label'], e['title'], e['stand'], e['author'], e['role'], pull,
               e['first'], body, e['close'], srcs))


def banner(where, eds):
    return ('<!-- ===========================================================================\n'
            'PERFECT NATIONS - %s - PERFECT NATIONS OP-EDS - v%s - %s\n'
            'BUILT by tools/build_op_eds.py from data/op-eds.json. Do not edit by hand: change the data, then run the build.\n'
            'v3.0 (14 Dec 2026): every Op-Ed on its own post, https://perfectnations.com/<slug>/, and all of them on\n'
            '  https://perfectnations.com/op-eds/; State of Nations shows the cards only (Preeti Sinha, Founder and Chief\n'
            '  Designer, on State of Nations: "The short cards are fine.").\n'
            'v2.2 (14 Dec 2026): no lead line under the nameplate (Preeti Sinha: "Remove views from founder and remove the\n'
            '  other line too", "Remove nations solutions, not blame").\n'
            'v2.1 (14 Dec 2026): the nameplate reads Perfect Nations Op-Eds (Preeti Sinha: "It should say Perfect Nations\n'
            '  Op-Eds instead of founders op-eds").\n'
            'v2.0 (14 Dec 2026): the latest six Op-Eds as cards, in one row on a laptop and two by two on a phone; while there\n'
            '  are fewer than six, the last card invites Co-Designers to write one.\n'
            'Op-Eds: %s.\n'
            '=========================================================================== -->\n'
            % (where, VERSION, eds[0]['date'], ', '.join('No. %d %s' % (e['no'], re.sub(r'&#?\w+;', "'", e['title'])) for e in eds)))


def styled(root, css):
    return '<style>' + css.replace('#pn-note', '#' + root) + '</style>\n'


def manifest(eds):
    """Add or refresh the manifest entries of the page of all Op-Eds and of each Op-Ed's post."""
    raw = MANIFEST.read_text(encoding='utf-8')
    m = json.loads(raw)
    pages = m['pages']
    want = {'pn-opeds': {'file': 'pages/op-eds.html', 'version': VERSION, 'title': 'Perfect Nations Op-Eds', 'url': INDEX}}
    for e in eds:
        want['pn-oped@' + e['slug']] = {'file': 'pages/op-ed-%s.html' % e['slug'], 'version': VERSION,
                                       'title': 'Perfect Nations Op-Ed No. %d: %s' % (e['no'], html.unescape(e['title'])),
                                       'url': url_of(e)}
    changed = [k for k, v in want.items() if pages.get(k) != v]
    for k in changed:
        pages[k] = want[k]
    if changed:
        MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('pages/manifest.json: %s' % (', '.join(changed) if changed else 'unchanged'))


def main():
    d, eds = load()
    newest = eds[0]['no']
    invited = len(eds) < SHOWN
    write = [('Write an op-ed', WRITE, True)]
    out = {}
    out[HOME] = (banner('HOMEPAGE', eds) + styled('pn-note', CSS) +
                 '<section id="pn-note" aria-labelledby="fn-title">\n<div class="fn-in"><div class="fn-page">\n'
                 + mast() + '\n' + rail(eds, newest) + '\n'
                 + foot([('All Op-Eds', INDEX, False)] + ([] if invited else write) + [('See the Hotspots', HOTSPOTS, False)]) +
                 '\n</div></div>\n</section>\n')
    out[SONP] = (banner('STATE OF NATIONS', eds) + styled('pn-note', CSS +
                 '#pn-son #pn-note{ width:auto; margin:0; padding:0 6px; background:transparent; overflow-x:visible; }\n'
                 '#pn-son #pn-note .fn-in{ max-width:none; padding:0; }\n'
                 '@media (max-width:600px){ #pn-son #pn-note{ margin:0 -14px; } }\n') +
                 '<div id="pn-note">\n<div class="fn-in"><div class="fn-page">\n'
                 + mast() + '\n' + rail(eds, newest) + '\n'
                 + foot([('All Op-Eds', INDEX, False)] + ([] if invited else write) + [('See the Hotspots', HOTSPOTS, False)]) +
                 '\n</div></div>\n</div>\n')
    out[INDEXP] = (banner('THE PAGE OF ALL OP-EDS (/op-eds/)', eds) + styled('pn-opeds', CSS + CSS_ART) +
                   '<section id="pn-opeds" aria-labelledby="fn-title">\n<div class="fn-in"><div class="fn-page">\n'
                   + mast('h1') + '\n' + rail(eds, newest, every=True, label='Every Perfect Nations Op-Ed') + '\n'
                   + foot([('See the Hotspots', HOTSPOTS, False), ('State of Nations', SON, False)]) +
                   '\n</div></div>\n</section>\n')
    for e in eds:
        others = [x for x in eds if x['no'] != e['no']]
        more = ('<p class="fn-more-h">More Perfect Nations Op-Eds</p>\n' + rail(others, newest, limit=3, label='More Op-Eds') + '\n')
        out[ROOT / 'pages' / ('op-ed-%s.html' % e['slug'])] = (
            banner('OP-ED No. %d (/%s/)' % (e['no'], e['slug']), [e]) + styled('pn-oped', CSS + CSS_ART) +
            '<div id="pn-oped">\n<div class="fn-in"><div class="fn-page">\n'
            + mast('p', link=True) + '\n<div class="fn-arts">\n' + article(e) + '\n</div>\n' + more
            + foot([('All Op-Eds', INDEX, False), ('Write an op-ed', WRITE, True), ('See the Hotspots', HOTSPOTS, False)], note=False) +
            '\n</div></div>\n</div>\n')
    for p, s in out.items():
        bad = [c for c in s if ord(c) > 127]
        if bad:
            sys.exit('%s: non-ASCII characters %r' % (p.name, sorted(set(bad))[:8]))
        p.write_text(s, encoding='utf-8')
        print('%s: %d characters' % (p.relative_to(ROOT), len(s)))
    if '--manifest' in sys.argv:
        manifest(eds)


if __name__ == '__main__':
    main()
