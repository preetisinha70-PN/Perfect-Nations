#!/usr/bin/env python3
"""Build the one-file Perfect Nations homepage, pages/home.html.

The homepage is pasted once into ONE Elementor Custom HTML widget on page 13465 (slug home-2).
Its first root id is pn-home, so the Perfect Nations Live Pages plugin serves this file in place
of the paste. The parts below stay separate files so each can be edited and checked on its own;
this script joins them, in order, with the gold line (pages/home-rule.html) at the section break.

Before joining, it writes the static Solutions cards into pages/home-solutions.html (the blocks
GENERATED:SOLUTIONS, SOLUTIONS-COUNT and SOLUTIONS-LATEST) from data/state-of-nations.json, so the
section shows the latest Solutions even when the live file cannot be read.

Run from the repository root:  python3 tools/build_home.py
Then bump "pn-home" in pages/manifest.json and open a pull request "For approval: Homepage vX.Y ...".
"""
import html
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import trusted_sources as TS  # noqa: E402  (24 Dec 2026: no link to a blocked source)
PAGES = ROOT / 'pages'
DATA = ROOT / 'data'
SITE = 'https://perfectnations.com'
VERSION = '16.43'  # 16.41: one deal database: the platform band, the deal tape and State of Nations on the homepage count every deal in the Perfect Nations deal database (the blueprint registers, IFC, DFC and INDIGO, each deal once), with the deals of each BASE standard, the Enablers, the most active funders and the most financed nations, built from its snapshot and read again after the page loads, refreshed every 15 minutes; a line says how deals are counted (home-platform v2.1, tools/site_data.py; Preeti Sinha, President and CEO, 17 Dec 2026: "Go ahead with all your recommendations").  # 16.40: the jump watch is removed now the homepage opens at its top (home-top v1.5; Preeti Sinha, President and CEO, 17 Dec 2026: "Ok its working now. Can you pls remove the jump Box").  # 16.39: the homepage's body is always a normal page: on her phone it was laid out as a centred box one screen tall (the Coming soon page's style), which pushed the top half of the homepage, from the menu to the BASE standards, above the top of the page where no one can scroll (home-top v1.4; Preeti Sinha, President and CEO, 17 Dec 2026: "Still jumping - this is becoming tiresome ... can u fix it finally please").  # 16.38: the guard holds every box around the homepage at its top (the body, or a container that scrolls in place of the page), and the jump watch writes which boxes are scrolled, how the page and body scroll and where each part starts (home-top v1.3; Preeti Sinha, President and CEO, 17 Dec 2026: "Still jumping to the standard section", the watch reading position 0 throughout).  # 16.37: on phones the BASE standards are a compact list in one card, with no row that scrolls sideways (home-platform v2.0), and the jump watch samples the position four times a second and writes how the page was opened, the address, the position at each stage, the focus and what is at the top (home-top v1.2) (Preeti Sinha, President and CEO, 17 Dec 2026: "Still jumping to base standards????" and "if needed, can you reformat the base standard so that they don't have a grid structure").  # 16.36: a jump watch for signed-in visitors until 24 Dec 2026 (home-top v1.1; Preeti Sinha, President and CEO, 17 Dec 2026: "its stil jumping on the phone").  # 16.35: on phones the row of BASE tiles no longer snaps, which pulled the page down to it while loading on Chrome for Android (platform v1.9; Preeti Sinha, President and CEO, 17 Dec 2026: "near tab jumps to standards on homepage").  # 16.34: the planet's country outlines (about 105 KB) leave the page for assets/home/pnhg-world.json, read after the page has loaded (hero v10.6; Preeti Sinha, President and CEO, 17 Dec 2026: "Yes", to making the homepage lighter).  # 16.33: the page first, the planet after: the planet's libraries (about 1 MB) are no longer preloaded and load only after the page has loaded, never on a slow or data-saving connection, and the open blueprints list is read after the page has loaded (hero v10.5, Nations Menu v3.4; Preeti Sinha, President and CEO, 17 Dec 2026: "Absolutely important for me that the site loads very fast").  # 16.32: the homepage opens at its top on a slow phone too: the guard is the first script of the page (pages/home-top.html), holds the top until two seconds after the page has loaded, and lets go only when the visitor scrolls or opens a link (hero v10.4; Preeti Sinha, President and CEO, 17 Dec 2026: "Perfect nations.com is slow to load and jumps to this section of homepage").  # 16.31: the deal tape (home-capital-wire v2.4) and State of Nations on the homepage (home-newswire v1.9) read the live deal count too, through tools/live_deals.py, shared with the platform band (home-platform v1.8) and the About page (Preeti Sinha, 17 Dec 2026: "Yes update everywhere" and "Update deal number here automatically too").  # 16.30: the number of deals on the platform band is read live from the deal database of the Perfect Nations app, and the figure opens Every deal in the app (home-platform v1.8; Preeti Sinha, 17 Dec 2026: "This should update automatically").  # 16.29: The President's Vision; the Op-Eds signed President and CEO; her title reads President and CEO everywhere (Preeti Sinha, 16 Dec 2026: "Yes change everywhere to President and CEO on website and app").  # 16.27: All N innovations counts every innovation on Innovator Profiles, the uncapped Innovator Directory included (home-platform; Preeti Sinha, Founder and Chief Designer, 15 Dec 2026: "I want thousands of innovators in the site").  # 16.26: each Perfect Nations Op-Ed card opens the Op-Ed's own post, and All Op-Eds opens /op-eds/ (home-founders-note v3.0; Preeti Sinha, 14 Dec 2026: "Kindly proceed to do the best strategy").  # 16.25: Perfect Nations Op-Eds (the nameplate, at her word: "It should say Perfect Nations Op-Eds instead of founders op-eds"): the latest six as cards, one row on a laptop, two by two on a phone, each opening its Op-Ed in full on State of Nations; Op-Ed No. 2, The Green Trillions Need an Address (home-founders-note v2.0, built by tools/build_op_eds.py from data/op-eds.json; Preeti Sinha, Founder and Chief Designer, 14 Dec 2026: "display at least 6 opeds on the homepage horizontally ... and as compact 6 cards on the mobile").  # 16.24: the homepage always opens at its top, never partway down (hero v10.2; Preeti Sinha, Founder and Chief Designer, 14 Dec 2026: "pn jumps to this when I open homepage").  # 16.23: Civilization Re-Defined and Designing the Prosperity of Nations at the sizes of a display headline and its line, so the planet shows on the first screen (hero v10.1; Preeti Sinha, Founder and Chief Designer, 12 Dec 2026: "The civilization redefined and designing the Prosperity fonts on homepage hero are too big").  # 16.22: Civilization Re-Defined is the headline, the largest type on the site, with Designing the Prosperity of Nations under it, the next largest; The development finance platform for every nation moves under the planet and the line Perfect Nations provides ... is gone (hero v10.0); the Wire band's lead figure is smaller than its headline and the band is more compact (home-newswire v1.8); a smaller Op-Ed title, an upright nameplate, compact on phones (home-founders-note v1.4) (Preeti Sinha, Founder and Chief Designer, 12 Dec 2026).  # 16.21: the Cup carries the Vision and the Mission that include building the community (home-cup v1.6; Preeti Sinha, Founder and Chief Designer, 12 Dec 2026: "Update the mission and vision of pn to include building the pn community").  # 16.20: The Founder's Op-Ed moves after the Perfect Nations Wire (news first, then the view) and takes the look of a newspaper's opinion page (home-founders-note v1.3; Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "make the format of the op-ed slightly different ... like the one you had for the concept note on the state of the nations").  # 16.19: The Founder's Op-Ed leads the homepage under the deal tape: No. 1, From Appeal to Architecture (home-founders-note v1.1, renamed from The Founder's Note at her word the same day; Preeti Sinha, Founder and Chief Designer, 11 Dec 2026: "write my first oped to publish today").  # 16.18.2: the first paint of the Wire band without the other routine government borrowing removed from the wire (Preeti Sinha, Founder, 10 Dec 2026: "Yes remove routine ones").  # 16.18.1: the first paint of the Wire band without the routine treasury securities and government bond tenders (Gabon, New Zealand), removed from the wire (Preeti Sinha, Founder, 10 Dec 2026: "Yes remove them").  # 16.18: the Wire band reads Get it every morning and Free. One email each morning (home-newswire v1.7; Preeti Sinha, Founder and Chief Designer, 8 Dec 2026: "State of nations is a daily newswire not weekly"). The Concept band leaves the homepage (8 Dec 2026: "This concept did not update on monday... anyways take it out of homepage"). The membership button reads Become a Co-Designer (home-membership v2.1; 8 Dec 2026: "Button can say become a co-designer").  # 16.17: Perfect States in old navy, with 50 stars that light in gold for the open state blueprints and the stripes along its foot (home-blueprints v7.6; Preeti Sinha, Founder, 6 Dec 2026: "Make the Perfect States USA band in old navy blue and make it a little bit more interesting"); the Convenor reads "Convening the nations that know the gap and the capital that can close it" and "One nation, one deal, one gap closed at a time" (home-convenor v1.3; 6 Dec 2026: "There is no accord").  # 16.16: the Cup carries the Vision and Mission of 5 Dec 2026 (home-cup v1.5); the platform tiles read BASE, not BASE 1 to 7, and "A market in each" (home-platform v1.7); Imagine ends "stands above the Living Line" (home-imagine v2.2) (Preeti Sinha, Founder, 5 Dec 2026: "I want to call the standards BASE standards and reduce any emphasis on 7 or seven standards").  # 16.15: 16.15: the Cup carries the new Vision and Mission, and What we mean by development finance (home-cup v1.4; Preeti Sinha, Founder, 5 Dec 2026).  # 16.14: no deal circles on the planet (hero v9.5; Preeti Sinha, Founder, 4 Dec 2026: 'Remove the circles from the globe in the hero homepage as one cannot click on the circles')  # 16.13: the Perfect Nations(R) Wire in place of the newswire and the Capital Wire (home-newswire v1.6, home-capital-wire v2.3; Preeti Sinha, Founder, 3 Dec 2026: 'Everywhere call tge wire or newswire or capital wire or solutions wire as the Perfect Nations (R) Wire')  # 16.12: a deal read by a Perfect Nations Analysis says Analysis No. N on the newswire and the deal card (home-newswire v1.5, hero v9.4; State of Nations v12.0, Preeti Sinha, Founder, 3 Dec 2026)  # 16.11: Return in every homepage search opens every deal and mention of the words typed (/search/?q=), never only the blueprint (hero v9.3, home-platform v1.6, Nations Menu v3.3; Preeti Sinha, Founder, 2 Dec 2026)
# 16.10: Perfect States is one slim row again, with a small flag: the 50 state chips leave the homepage, every state stays on perfectstates.com (home-blueprints v7.5; Preeti Sinha, Founder, 2 Dec 2026: "make the section about the 50 states much slimmer like it used to be")
# 16.9: Membership on the homepage is one bright gold band that opens /membership/; the portal cards and sign-up buttons leave the homepage (home-membership v2.0; Preeti Sinha, Founder, 2 Dec 2026)
# 16.8: Membership has two portals, the Observer Portal (free) and the Deal Maker Portal (US$995 a year or US$149 a month, one person), with a Founding Member offer (home-membership v1.6; Preeti Sinha, Founder, 2 Dec 2026)
# 16.7: a tap on a deal circle opens the deal card on the planet: figure, Deal Note and source (hero v9.2, State of Nations v1.4; Preeti Sinha, Founder, 2 Dec 2026)
# 16.6: the Perfect States plate opens perfectstates.com, its own website (blueprints v7.4; 2 Dec 2026). 16.5: Perfect States under the flag of the United States, with the open states as flag chips (blueprints v7.3; Preeti Sinha, Founder, 2 Dec 2026). 16.4: a key explains the deal circles on the planet, and a tap on a circle no longer opens the blueprint beneath it (hero v9.1; Preeti Sinha, Founder, 2 Dec 2026)
# 16.3: Perfect States returns: one slim row closes Blueprints of Nations, with the states open (home-blueprints v7.2; Preeti Sinha, Founder, 2 Dec 2026: "I would like to add back the 50 states of United States")
# 16.2: State of Nations on the homepage reads in the Deal Note format of State of Nations and is about a quarter shorter (home-newswire v1.3; Preeti Sinha, Founder, 2 Dec 2026)
# 16.1: the platform eyebrow reads "The development finance platform" (home-platform v1.5; Preeti Sinha, Founder, 2 Dec 2026: "development finance platform across, like PitchBook")
# 16.0: the PitchBook order (Preeti Sinha, Founder, 2 Dec 2026: "make it live"): the hero states "The development finance platform for every nation" over the golden planet, lit with the Capital Wire deals, with the search on the first screen (hero v9.0); then the Capital Wire, State of Nations, the platform, the Blueprints, the Concept of the week (home-concept), Membership (the portals open the Data Room) and the close, which now carries "Designing the Prosperity of Nations". One count on the page, the platform's: the tape and the newswire show the deal index.
# 15.6: the Data Room has three rooms; the Solutions leave it as Perfect Nations Concepts, free on State of Nations (home-dataroom v1.2; Preeti Sinha, 30 Nov 2026)
# 15.5: the Pipeline in the platform section, and the Deal Maker Portal for deal makers (30 Nov 2026)
# 15.4: State of Nations and the Blueprints sit directly under the Capital Wire, before the platform; the hero line names Perfect Nations a new-age sovereign advisory firm (hero v8.4; Preeti Sinha, Founder, 30 Nov 2026)
# 15.3: BASE and the Enablers in the platform section (29 Nov 2026). 15.2: Energy counts by purpose and labels by fuel (29 Nov 2026). 15.1: 15.1: Innovator Profiles in the platform section (29 Nov 2026). 15.0: the platform (home-platform): one search across nations, funders and standards, the BASE standards and the League Tables in brief, in the PitchBook model; Preeti Sinha, 29 Nov 2026
# 14.1: Membership names its three levels Observer, Envoy and Delegation (home-membership v1.1; Preeti Sinha, 29 Nov 2026)
# 14.0: for banks, funders and governments: Subscribe free first, the newswire leads (home-newswire), the Solutions
# move to the Data Room, then the Blueprints, Membership (home-membership) and Perfect Nations, the Convenor (home-convenor).
# Imagine, Now possible, the Solutions, Governance first, What we do and the close leave the homepage; their parts stay in
# pages/ and return with one line in ORDER (Preeti Sinha, Founder, 28 Nov 2026).
# 13.4: the hero globe's borders are fine engraved bronze lines, not thick dark ones (hero v8.2; the Founder, 24 Nov 2026)
# 13.3: our AI is called Perfect Nations Intelligence; other people's programmes keep their own word (Preeti Sinha, Founder, 24 Nov 2026)
# 13.2: Now possible: AI joins innovative finance; a slim band before the Solutions, the AI line on each Solution, and AI in Governance first and the Cup (Preeti Sinha, Founder, 24 Nov 2026)
# 13.1: Palestine links to /blueprints/state-of-palestine/ (hero v8.1, nations menu v3.2), 21 Nov 2026
# 13.0: the Mission, the hero, Governance first, Imagine, the Studio and the Solutions name innovative financing for development alone; no Steward named (the Founder, 16 Nov 2026)
# v12.5: the globe draws the borders of newly opened nations at their raised height (hero v7.9; the Steward-General, 11 Nov 2026)
# v12.4: Governance first: one line on great local leadership, honest, dedicated and committed to basic standards of living for every citizen (the Steward-General, 11 Nov 2026)
# v12.3: the globe's borders are thin dark ribbons, clear on phones (hero v7.8; the Steward-General, 11 Nov 2026)
# v12.2: the globe draws every border again: long straight borders follow the curve of the planet (hero v7.7; the Steward-General, 10 Nov 2026)
# v12.1: What we do ends with its three tiles on the homepage: the closing seal row is left out, as Governance first just above carries the seal (the Steward-General, 10 Nov 2026)
# v12.0: Governance first moves after Solutions, before What we do; the Perfect Nations Cup is the whole logo on its seal, and the cup alone stays the symbol of Assets (the Steward-General, 10 Nov 2026)
# v11.9: Governance first: a slim band under the Capital Wire, with the Perfect Nations Cup (the Steward-General, 10 Nov 2026)
# v11.8: the nation summary pop-up of Blueprints of Nations keeps ivory type on Earthrise (the Steward-General, 10 Nov 2026)
# v11.7: The Blueprint Lab opens the Contact page on The Blueprint Lab, ?about=lab (the Steward-General, 10 Nov 2026)
# v11.6: light: Blueprints, Solutions and the close on ivory and paper, Earthrise for the accents (10 Nov 2026)
# v11.5: the close button of every pop-up is one design: a gold X drawn as two strokes, centred in a circle (the Steward-General, 9 Nov 2026)
SOLUTIONS_SHOWN = 6
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
          'October', 'November', 'December']

# The page, top to bottom. 'rule' places the gold line (pages/home-rule.html) between two sections.
# 9 Nov 2026, the Steward-General: the gold line replaces the painted botanical seams everywhere, so
# the seams (pages/home-seams.html and the seam drawing that was here) are retired from the site.
# v11.4 (9 Nov 2026), the Steward-General: the hero loses the line under the globe and the figures row; Imagine a
# Perfect Nation plays by itself in a rapid, unending loop (v2.0); the Blueprints portraits are smaller on laptops.
# v11.2 (9 Nov 2026): faster changes between the three acts of Imagine a Perfect Nation (the Steward-General).
# v11.1 (9 Nov 2026): every element of the logo in one gold, #E3C258, with no dimmed parts (the Steward-General).
# v11.0 (9 Nov 2026), the Steward-General: "Make the site lively, exciting and easy to understand."
# After the hero and the Capital Wire, the story "Imagine a Perfect Nation" (home-imagine.html, new):
# the world today, then a nation with all the BASE standards, then how it is reached; the dots build
# the logo. Every section keeps one headline and one line, with the detail one click away.
# v10.1 (9 Nov 2026): What Perfect Nations advises.
# Each Solution card reads The challenge, then What Perfect Nations advises (the field "advises").
# v10.0 (8 Nov 2026), the Steward-General's decision, after Goldman Sachs, J.P. Morgan and the World Bank:
# the homepage leads with outcomes, research and original work, and says only a little about the
# structure of the firm. The hero, the Capital Wire, the Blueprints of Nations, then the Solutions from
# State of Nations (new, home-solutions.html), a short What we do band whose tiles open the About page,
# and the close. The Cup (Vision and Mission), Assets, Capital, Perfect Capita and the Founder's Vision
# move to the About page (tools/build_about.py copies the parts there); their part files stay.
# v9.0.1 (8 Nov 2026): the Capital laurels show again (no class name may contain "laurel": header v19.1
# replaces any such drawing with the cup mark).
# v9.0 (8 Nov 2026): Assets. Capital. Solutions. (the gold, the laurels, the stars).
ORDER = [
    'nations-menu.html',          # the moving list of 195 nations (also on other pages)
    'home-hero.html',             # 01 Civilization Re-Defined and Designing the Prosperity of Nations, the golden planet, then the development finance platform for every nation and the search (v10.0)
    'home-capital-wire.html',     # 01b the Capital Wire, the deal tape (kept by the Correspondent; shows the deal index count since v16.0)
    'home-newswire.html',         # 02 State of Nations, the newswire for development finance: five deals to know
    'home-founders-note.html',    # 02b The Founder's Op-Ed, after the Perfect Nations Wire: news first, then the view (v16.20; the opinion-page look, v1.3); since v16.19 (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026)
    'rule',
    'home-platform.html',         # 03 the platform: search, four numbers, BASE, the League Tables in brief (written by tools/home_platform.py); before the Blueprints since v16.0
    'home-blueprints.html',       # 04 Blueprints of Nations
    # 'home-concept.html' left the homepage in v16.18 (Preeti Sinha, Founder and Chief Designer, 8 Dec 2026: "This concept did not
    # update on monday... anyways take it out of homepage"); the Concepts stay on State of Nations
    'home-membership.html',       # 06 Membership: one bright gold band, See the deal before it closes, that opens /membership/ (v2.0; home-dataroom.html is kept in pages/)
    'home-convenor.html',         # 07 Perfect Nations, the Convenor: the close, with Designing the Prosperity of Nations
]

def ascii_html(text):
    """Escape for HTML, curl straight apostrophes, and turn every non-ASCII character into an entity."""
    text = re.sub(r'\s+', ' ', str(text)).strip().replace("'", '\u2019')
    return html.escape(text, quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def is_money(fig):
    return bool(re.match(r'^(?:[A-Z]{1,3}\s?)?[$\u00a3\u20ac\u20a6]|^[A-Z]{2,3}\s?[0-9]', fig))


def day(iso, long=False):
    y, m, d = iso.split('-')
    return '%d %s %s' % (int(d), MONTHS[int(m) - 1] if long else MONTHS[int(m) - 1][:3], y)


def source_name(label):
    return re.split(r',|:| \(| \u201c', str(label or ''))[0].strip()


def solutions():
    """The Solutions Perfect Nations designs (kind "design"), newest first, as the live script in
    home-solutions.html sorts them (v11.3: the market deals are Deal Notes on State of Nations)."""
    son = json.loads((DATA / 'state-of-nations.json').read_text(encoding='utf-8'))
    ds = [s for s in son.get('dispatches', [])
          if s.get('kind') == 'design' and isinstance(s.get('no'), int) and s.get('title') and re.match(r'^\d{4}-\d{2}-\d{2}$', str(s.get('date', '')))]
    ds.sort(key=lambda s: (s['date'], s['no']), reverse=True)
    return ds


def solution_card(s, i):
    """One card, the same markup the live script draws (keep the two in step)."""
    lead, no = i == 0, int(s['no'])
    url = str(s.get('url') or '')
    href = url if re.match(r'^https://[^\s"<>]+$', url) else '%s/state-of-nations/#solution-%02d' % (SITE, no)
    out = ['<li class="pnso-c%s" data-no="%d" style="--i:%d">' % (' pnso-c--lead' if lead else '', no, i),
           '<span class="pnso-wm" aria-hidden="true">%02d</span>' % no, '<div class="pnso-l">',
           '<p class="pnso-k">%s<span>Solution No. %02d</span><time datetime="%s">%s</time></p>' % (
               '<b class="pnso-n">%s</b>' % ascii_html(s['nation']) if s.get('nation') else '', no, s['date'], day(s['date'])),
           '<h3 class="pnso-t"><a href="%s">%s</a></h3>' % (ascii_html(href), ascii_html(s['title']))]
    fig = str(s.get('figure') or '').strip()
    if fig and re.search(r'[0-9]', fig):
        out.append('<p class="pnso-f%s"><b>%s</b>%s</p>' % (
            ' is-money' if is_money(fig) else '', ascii_html(fig),
            '<span>%s</span>' % ascii_html(s['caption']) if s.get('caption') else ''))
    if lead and s.get('kind') == 'design' and s.get('standfirst'):
        out.append('<p class="pnso-i">%s</p>' % ascii_html(s['standfirst']))
    if lead:
        stds = [x for x in s.get('standards') or [] if x]
        if stds:
            out.append('<ul class="pnso-std" aria-label="The basic standards of living it serves">%s</ul>'
                       % ''.join('<li>%s</li>' % ascii_html(x) for x in stds))
        figs = [x for x in (s.get('figures') or [])[1:4] if x and re.search(r'[0-9]', str(x[0])) and x[1]]
        if len(figs) == 3:
            out.append('<ul class="pnso-figs" aria-label="The deal in figures">%s</ul>' % ''.join(
                '<li%s><b>%s</b><span>%s</span></li>' % (' class="is-money"' if is_money(str(x[0])) else '',
                                                         ascii_html(x[0]), ascii_html(x[1])) for x in figs))
    out.append('</div>')
    if s.get('challenge') and s.get('advises'):
        # v13.2: Now possible with AI, after the finance (24 Nov 2026)
        ai = '<div class="pnso-ai"><dt>Now possible with Perfect Nations Intelligence</dt><dd>%s</dd></div>' % ascii_html(s['ai']) if s.get('ai') else ''
        out.append('<dl class="pnso-x">%s%s</dl>' % (''.join(
            '<div><dt>%s</dt><dd>%s</dd></div>' % (t, ascii_html(s[k]))
            for t, k in (('The challenge', 'challenge'), ('What Perfect Nations advises', 'advises'))), ai))
    elif s.get('standfirst'):
        out.append('<p class="pnso-sf">%s</p>' % ascii_html(s['standfirst']))
    src = next((x for x in s.get('sources') or [] if x and str(x.get('url', '')).startswith('https://') and source_name(x.get('label'))), None)
    foot = ''
    if src:
        foot = '<a class="pnso-src" href="%s" target="_blank" rel="noopener noreferrer">Source: %s</a>' % (
            ascii_html(src['url']), ascii_html(source_name(src['label'])))
    out.append('<p class="pnso-ft">%s<span class="pnso-go" aria-hidden="true">Read the Solution</span></p></li>' % foot)
    return ''.join(out)


def put(page, name, body, inline=False):
    pat = re.compile(r'(<!-- GENERATED:%s(?![\w-])[^>]*-->)(.*?)(<!-- /GENERATED:%s -->)' % (re.escape(name), re.escape(name)), re.S)
    if not pat.search(page):
        sys.exit('marker GENERATED:%s not found' % name)
    sep = '' if inline else '\n'
    return pat.sub(lambda m: m.group(1) + sep + body + sep + m.group(3), page, count=1)


def write_solutions():
    """The static Solutions in pages/home-solutions.html, from data/state-of-nations.json."""
    part = PAGES / 'home-solutions.html'
    ds = solutions()
    code = part.read_text(encoding='utf-8')
    code = put(code, 'SOLUTIONS', '\n'.join(solution_card(s, i) for i, s in enumerate(ds[:SOLUTIONS_SHOWN])))
    code = put(code, 'SOLUTIONS-COUNT', str(len(ds)), inline=True)
    code = put(code, 'SOLUTIONS-LATEST', '<time data-k="latest" datetime="%s">%s</time>' % (ds[0]['date'], day(ds[0]['date'], True)), inline=True)
    part.write_text(code, encoding='utf-8')
    return len(ds)


WIRE_SHOWN = 5


def _key(u):
    return str(u or '').split('#')[0].rstrip('/')


def deal_notes():
    """v16.2: the Deal Notes by the address of the article they cover (a note's "wire", as State of Nations reads
    them, and the live script in home-newswire.html). Each: [number, the Perfect Nations headline, link]."""
    son = json.loads((DATA / 'state-of-nations.json').read_text(encoding='utf-8'))
    out = {}
    deals = [x for x in son.get('deals') or [] if isinstance(x, dict) and isinstance(x.get('no'), int) and x['no'] > 0 and x.get('title')]
    for x in deals:
        own, u = str(x.get('url') or ''), str(x.get('wire') or '')
        an = int(x.get('an') or 0) if x.get('kind') == 'deal' else 0  # v16.12: a Perfect Nations Analysis (State of Nations v12.0)
        href = own if re.match(r'^https://[^\s"<>]+$', own) else ('%s/state-of-nations/#analysis-%d' % (SITE, an) if an else '%s/state-of-nations/#deal-%02d' % (SITE, x['no']))
        # 25 Dec 2026: a blocked or watch-list address is never written into the page, not even as a look-up key
        if re.match(r'^https://[^\s"<>]+$', u) and _key(u) not in out and not TS.blocked(u):
            out[_key(u)] = [x['no'], str(x['title']), href, an]
    return out


def wire_item(d, i, notes=None):
    """One deal of the newswire, the same markup the live script in home-newswire.html draws (keep the two in step)."""
    lead = i == 0
    url = str(d.get('url') or '')
    url = url if re.match(r'^https://[^\s"<>]+$', url) else ''
    n = (notes or {}).get(_key(url)) if url else None
    out = ['<li class="pnnw-i%s%s">' % (' pnnw-i--lead' if lead else '', ' has-dn' if n else ''),
           '<span class="pnnw-no" aria-hidden="true">%02d</span>' % (i + 1)]
    slug = str(d.get('slug') or '')
    nation = ascii_html(d.get('nation', ''))
    k = ('<a href="%s/blueprints/%s/">%s</a>' % (SITE, slug, nation)) if re.match(r'^[a-z0-9-]+$', slug) else '<b>%s</b>' % nation
    if re.match(r'^\d{4}-\d{2}-\d{2}$', str(d.get('date', ''))):
        k += '<time datetime="%s">%s</time>' % (d['date'], day(d['date']))
    if d.get('signal'):
        k += '<em class="pnnw-sig">%s</em>' % ascii_html(d['signal'])
    if n:
        k += '<b class="pnnw-dn">%s</b>' % (('Analysis No. %d' % n[3]) if len(n) > 3 and n[3] else ('Deal Note No. %02d' % n[0]))
    out.append('<p class="pnnw-k">%s</p>' % k)
    if d.get('figure'):
        out.append('<p class="pnnw-f">%s</p>' % ascii_html(d['figure']))
    if n:
        out.append('<h3 class="pnnw-t"><a href="%s">%s</a></h3>' % (ascii_html(n[2]), ascii_html(n[1])))
    else:
        head = ascii_html(d.get('line') or d.get('title') or '')
        out.append('<h3 class="pnnw-t">%s</h3>' % ('<a href="%s" target="_blank" rel="noopener">%s</a>' % (ascii_html(url), head) if url else head))
    s = ''
    if d.get('type'):
        s += '%s &#183; ' % ascii_html(d['type'])
    src = ascii_html(d['source']) if d.get('source') else ''
    if n and url:
        s += ('<a class="pnnw-ext" href="%s" target="_blank" rel="noopener noreferrer" aria-label="External article%s, opens in a new tab">'
              '<b>External article</b>%s</a>' % (ascii_html(url), (' at ' + src) if src else '', src))
    elif src:
        s += 'Source: ' + ('<a href="%s" target="_blank" rel="noopener">%s</a>' % (ascii_html(url), src) if url else src)
    out.append('<p class="pnnw-s">%s</p>' % s)
    out.append('</li>')
    return ''.join(out)


def write_newswire():
    """The static newswire in pages/home-newswire.html, from data/ticker.json (the Correspondent's ranked wire)."""
    part = PAGES / 'home-newswire.html'
    tk = json.loads((DATA / 'ticker.json').read_text(encoding='utf-8'))
    items = [d for d in tk.get('items', []) if d.get('nation') and (d.get('line') or d.get('title'))][:WIRE_SHOWN]
    if len(items) < 3:
        sys.exit('data/ticker.json: fewer than three deals to show')
    code = part.read_text(encoding='utf-8')
    notes = deal_notes()
    blob = json.dumps(notes, ensure_ascii=True, separators=(',', ':')).replace('&', '\\u0026').replace('<', '\\u003c').replace('>', '\\u003e')
    code = put(code, 'NOTES', '<script type="application/json" id="pnnwNotes">%s</script>' % blob, inline=True)
    code = put(code, 'WIRE', '\n'.join(wire_item(d, i, notes) for i, d in enumerate(items)))
    # v16.0: one count on the homepage, the platform's deal index (Preeti Sinha, 2 Dec 2026), not the ticker's own count
    n_deals, n_nations = record_count()
    code = put(code, 'WIRE-DEALS', '{:,}'.format(n_deals), inline=True)
    code = live_block(code, n_deals)  # v16.30: the live deal count
    code = put(code, 'WIRE-NATIONS', str(n_nations), inline=True)
    up = str(tk.get('updated', ''))
    if re.match(r'^\d{4}-\d{2}-\d{2}$', up):
        ed = '<time data-k="edition" datetime="%s">Updated %s%s</time>' % (
            up, day(up), (', ' + ascii_html(tk['edition'])) if tk.get('edition') else '')
        code = put(code, 'WIRE-EDITION', ed, inline=True)
    code = TS.unlink(code)
    part.write_text(code, encoding='utf-8')
    return len(items)


def write_dataroom():
    """The counts of the three rooms in pages/home-dataroom.html, from the data files (v14.2; three rooms from
    home-dataroom v1.2, 30 Nov 2026: the Solutions leave the Data Room as Perfect Nations Concepts)."""
    part = PAGES / 'home-dataroom.html'
    n_sol = len(solutions())  # still counted for the build report only
    rec = json.loads((DATA / 'capital-architecture.json').read_text(encoding='utf-8')).get('record') or {}
    bp = json.loads((DATA / 'blueprints.json').read_text(encoding='utf-8'))
    n_bp = bp.get('count') if isinstance(bp.get('count'), int) else len(bp.get('open') or [])
    if not (n_sol and rec.get('count') and rec.get('nations') and n_bp):
        sys.exit('home-dataroom: a count is missing')
    code = part.read_text(encoding='utf-8')
    # v15.0: the same deal index as the platform section and the League Tables, so the homepage shows one number
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import deals_index
    idx = deals_index.build()
    rec = {'count': len(idx), 'nations': len({x['nation'] for x in idx})}
    code = put(code, 'DR-CAP', '{:,}'.format(int(rec['count'])), inline=True)
    code = put(code, 'DR-CAPN', 'deals in %d nations' % int(rec['nations']), inline=True)
    code = put(code, 'DR-BP', str(int(n_bp)), inline=True)
    part.write_text(code, encoding='utf-8')
    return n_sol, rec['count'], rec['nations'], n_bp


_RECORD = []


def live_block(code, n_deals):
    """v16.30: the script that reads the live deal count (tools/live_deals.py), between GENERATED:LIVE-DEALS markers,
    added at the end of the part the first time."""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import live_deals
    body = '<script><!--%s//--></script>' % live_deals.live_js(n_deals)
    if '<!-- GENERATED:LIVE-DEALS -->' not in code:
        code = code.rstrip('\n') + '\n<!-- GENERATED:LIVE-DEALS -->\n<!-- /GENERATED:LIVE-DEALS -->\n'
    return put(code, 'LIVE-DEALS', body)


def record_count():
    """Deals on record and the nations they reach: the one deal database (tools/site_data.py), else the deal index."""
    if not _RECORD:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import site_data  # v16.39: the one deal database, when its snapshot can be read
        c = site_data.load('counts')
        if c:
            _RECORD.extend([int(c['deals']), int(c['nations'])])
        else:
            import deals_index
            idx = deals_index.build()
            _RECORD.extend([len(idx), len({x['nation'] for x in idx})])
    return _RECORD[0], _RECORD[1]


def write_tape():
    """v16.0: the Capital Wire shows the platform's count (data-count and the static text) and the ticker's edition."""
    part = PAGES / 'home-capital-wire.html'
    code = part.read_text(encoding='utf-8')
    n_deals, n_nations = record_count()
    cnt = '{:,} deals &#183; {} nations'.format(n_deals, n_nations)
    code, k1 = re.subn(r'(<div id="pn-tick" data-count=")[^"]*(")', lambda m: m.group(1) + cnt + m.group(2), code, count=1)
    # v16.30: each count is marked for the live deal count of the app's database (tools/live_deals.py)
    live = '{n} deals &#183; %d nations' % n_nations
    code, k2 = re.subn(r'<b class="cw-cnt"[^>]*>[^<]*</b>', lambda m: '<b class="cw-cnt" data-pn-deals="%s">%s</b>' % (live, cnt), code)
    code = live_block(code, n_deals)
    tk = json.loads((DATA / 'ticker.json').read_text(encoding='utf-8'))
    up = str(tk.get('updated', ''))
    k3 = 0
    if re.match(r'^\d{4}-\d{2}-\d{2}$', up):
        ed = 'Updated %d %s%s' % (int(up[8:]), MONTHS[int(up[5:7]) - 1][:3], (', ' + ascii_html(tk['edition'])) if tk.get('edition') else '')
        code, k3 = re.subn(r'(<span class="cw-upd">)[^<]*(</span>)', lambda m: m.group(1) + ed + m.group(2), code)
    if k1 != 1 or k2 != 2 or k3 != 2:
        sys.exit('home-capital-wire.html: expected data-count once and two counts and two editions (%d, %d, %d)' % (k1, k2, k3))
    # 25 Dec 2026: the deals the tape opens with (pnCwSeed) follow data/ticker.json at every build, trusted sources
    # only; until now they were a fixed copy of 5 November 2026
    seed = dict(tk)
    seed['items'] = [x for x in tk.get('items') or [] if str(x.get('url') or '').startswith('https://') and TS.trusted(x['url'])][:12]
    if len(seed['items']) < 4:
        sys.exit('data/ticker.json: fewer than four deals for the Capital Wire')
    blob = json.dumps(seed, ensure_ascii=True, separators=(',', ':')).replace('&', '\\u0026').replace('<', '\\u003c').replace('>', '\\u003e')
    code, k4 = re.subn(r'(<script type="application/json" id="pnCwSeed">).*?(</script>)', lambda m: m.group(1) + blob + m.group(2), code, flags=re.S)
    signals = ('Record', 'First', 'Oversubscribed', 'Innovative')  # the script's own list
    rows = []
    for i, x in enumerate(seed['items']):
        n, f, ln = (ascii_html(x.get(k) or '') for k in ('nation', 'figure', 'line'))
        sg = x.get('signal') if x.get('signal') in signals else ''
        rows.append('          <li><button class="cw-i" type="button" data-i="%d" aria-label="%s, %s, %s%s. Open the deal"><span class="cw-n">%s</span>'
                    '<span class="cw-f">%s</span><span class="cw-l">%s</span>%s</button></li>'
                    % (i, n, f, ln, ', ' + sg if sg else '', n, f, ln, '<span class="cw-s">%s</span>' % sg if sg else ''))
    code, k5 = re.subn(r'(<ul class="cw-list" id="pnCwList">\n).*?(\n        </ul>)', lambda m: m.group(1) + '\n'.join(rows) + m.group(2), code, flags=re.S)
    if k4 != 1 or k5 != 1:
        sys.exit('home-capital-wire.html: expected one pnCwSeed and one pnCwList (%d, %d)' % (k4, k5))
    part.write_text(code, encoding='utf-8')
    return cnt


def write_concept():
    """v16.0: the newest approved Perfect Nations Concept in pages/home-concept.html (tools/concepts.py)."""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import concepts
    cs = concepts.approved()
    if not cs:
        sys.exit('home-concept: no approved Concept to show')
    c = cs[0]
    no = int(c['no'])
    href = '%s/state-of-nations/#%s' % (SITE, concepts.anchor(no))
    meta = ['<b>No. %02d</b>' % no]
    bp = str(c.get('blueprint') or '')
    if c.get('nation'):
        meta.append(('<a href="%s">%s</a>' % (ascii_html(bp), ascii_html(c['nation']))) if re.match(r'^https://perfectnations\.com/[^\s"<>]*$', bp)
                    else '<span>%s</span>' % ascii_html(c['nation']))
    if c.get('standards'):
        meta.append('<span>%s</span>' % ' &#183; '.join(ascii_html(x) for x in c['standards']))
    meta.append('<span class="pnhc-st">%s</span>' % ascii_html(c.get('status') or 'Concept'))
    out = ['<article class="pnhc-art" id="pnhc-%02d">' % no, '<div class="pnhc-l">',
           '<p class="pnhc-meta">%s</p>' % ''.join(meta),
           '<h3 class="pnhc-t"><a href="%s">%s</a></h3>' % (ascii_html(href), ascii_html(c['title']))]
    if c.get('standfirst'):
        out.append('<p class="pnhc-sf">%s</p>' % ascii_html(c['standfirst']))
    fig = str(c.get('figure') or '').strip()
    src = next((x for x in c.get('sources') or [] if concepts.https(x.get('url')) and x.get('label')), None)
    if fig and src:
        out.append('<p class="pnhc-fig"><b>%s</b><span>%s</span></p>' % (ascii_html(fig), ascii_html(c.get('caption') or '')))
        out.append('<a class="pnhc-src" href="%s" target="_blank" rel="noopener noreferrer">Source: %s</a>' % (ascii_html(src['url']), ascii_html(src['label'])))
    out.append('</div>')
    out.append('<dl class="pnhc-cols"><div><dt>The challenge</dt><dd>%s</dd></div><div><dt>What Perfect Nations proposes</dt><dd class="pnhc-pro">%s</dd></div></dl>'
               % (ascii_html(c['challenge']), ascii_html(c['proposes'])))
    out.append('</article>')
    out.append('<div class="pnhc-ft"><p class="pnhc-note">Open to any nation or financier to take forward. Not investment advice.</p>'
               '<a class="pnhc-btn" href="%s">Read the whole Concept</a></div>' % ascii_html(href))
    part = PAGES / 'home-concept.html'
    code = put(part.read_text(encoding='utf-8'), 'CONCEPT', '\n'.join(out))
    part.write_text(code, encoding='utf-8')
    return no, c['title']


def us_stars(n, total=50):
    """v16.17: 50 stars in two staggered rows, as on the canton of the flag; the first n (the open state
    blueprints) carry the class on and light in gold. --i orders them left to right for the lighting."""
    import math
    pts = []
    for k in range(10):
        r = 4.0 if k % 2 == 0 else 1.62
        a = math.radians(-90 + 36 * k)
        pts.append('%.2f %.2f' % (r * math.cos(a), r * math.sin(a)))
    star = 'M' + 'L'.join(pts) + 'Z'
    cols = (total + 1) // 2
    uses = []
    for i in range(total):
        c, row = divmod(i, 2)
        x = 5 + 10 * c + 5 * row
        y = 5 + 10 * row
        cls = ' class="on"' if i < n else ''
        uses.append('<use href="#pnfbStar" x="%d" y="%d"%s style="--i:%d"/>' % (x, y, cls, i))
    w = 10 * cols + 10
    return ('<svg class="pnfb-us__stars" viewBox="0 0 %d 20" aria-hidden="true" focusable="false">'
            '<defs><path id="pnfbStar" d="%s"/></defs>%s</svg>' % (w, star, ''.join(uses)))


def write_states():
    """v16.3: the number of American states with an open blueprint (pn-us-<state> in pages/manifest.json).
    v16.5: also the flag of the United States (drawn to scale by tools/us_extras.py) and the open states as flag chips.
    v16.10: the slim row keeps the flag and the count; the chips are written only where GENERATED:US-STATES remains."""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import us_extras
    part = PAGES / 'home-blueprints.html'
    man = json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))
    keys = [k for k in man.get('pages', {}) if re.match(r'^pn-us-[a-z0-9-]+$', k)]
    if not keys:
        sys.exit('home-blueprints: no open state blueprint in pages/manifest.json')
    chips, n = us_extras.open_states(keys, link_cls='pnfb-us__op')
    code = part.read_text(encoding='utf-8')
    code = put(code, 'US-OPEN', str(n), inline=True)
    code = put(code, 'US-FLAG', us_extras.us_flag('pnfb-us__svg'), inline=True)
    if '<!-- GENERATED:US-STARS' in code:  # v16.17: the 50 stars of the old navy row, gold for the open states
        code = put(code, 'US-STARS', us_stars(n), inline=True)
    if '<!-- GENERATED:US-STATES' in code:  # v16.10: the slim row carries no state chips; the list returns only if its marker does
        code = put(code, 'US-STATES', chips, inline=True)
    part.write_text(code, encoding='utf-8')
    return n


def main():
    today = date.today().isoformat()
    if 'home-platform.html' in ORDER:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import home_platform
        print('pages/home-platform.html: %s deals, %d nations, %d funders, %d Solutions' % home_platform.build())
    if 'home-dataroom.html' in ORDER:
        print('pages/home-dataroom.html: %d Solutions, %s lines in %s nations, %d nations recorded' % write_dataroom())
    if 'home-newswire.html' in ORDER:
        print('pages/home-newswire.html: %d deals written in' % write_newswire())
    if 'home-capital-wire.html' in ORDER:
        print('pages/home-capital-wire.html: the tape shows %s' % write_tape())
    if 'home-blueprints.html' in ORDER:
        print('pages/home-blueprints.html: %d American states open' % write_states())
    if 'home-concept.html' in ORDER:
        print('pages/home-concept.html: Concept No. %02d, %s' % write_concept())
    if 'home-solutions.html' in ORDER:
        n = write_solutions()
        print('pages/home-solutions.html: %d of %d Solutions written in' % (min(n, SOLUTIONS_SHOWN), n))
    parts = []
    for item in ORDER:
        if item == 'rule':
            parts.append('<div class="pn-rule" aria-hidden="true"></div>')
            continue
        code = (PAGES / item).read_text(encoding='utf-8').strip()
        if item == 'home-steps.html' and 'home-governance.html' in ORDER:
            # v12.1: on the homepage, Governance first (just above) shows the whole logo on its seal, so What we do
            # ends with its three tiles: the closing row with the same seal is left out here (the About page keeps it).
            lines = code.split('\n')
            kept = [ln for ln in lines if '<div class="pnsp-all">' not in ln]
            if len(lines) - len(kept) != 1:
                raise SystemExit('home-steps.html: expected one closing seal row (<div class="pnsp-all">)')
            code = '\n'.join(kept)
        parts.append('<!-- ======== part: pages/%s ======== -->\n%s' % (item, code))
    head = '''<!-- ===========================================================================
PERFECT NATIONS - HOMEPAGE - THE WHOLE PAGE IN ONE FILE - v%s - %s
Paste this file ONCE into ONE Elementor Custom HTML widget on the homepage (page 13465), in a Full
Width container with padding 0, and delete every other widget on the page. From then on the Perfect
Nations Live Pages plugin serves pages/home.html from GitHub in place of the paste (root id pn-home,
the first id on the page), so the homepage changes only through GitHub. Do not edit the paste.
Built by tools/build_home.py from the parts named below, in this order. Edit a part, run the build,
and open a pull request; never edit this file by hand.
Palette: Earthrise and ivory grounds, gold only for what a visitor can act on; a fine gold line
(pages/home-rule.html) marks each section break.
v11.3: the Solutions section shows the Solutions Perfect Nations designs, one for every blueprint nation (9 Nov 2026).
v10.1: Gold line in place of the painted botanical seams (the Steward-General, 9 Nov 2026), on every page.
=========================================================================== -->
<div id="pn-home" hidden></div>
''' % (VERSION, today)
    shared = [(PAGES / 'home-top.html').read_text(encoding='utf-8').strip()]   # v16.32: first, so the page opens at its top
    if any('#pnk-' in x for x in parts):   # the logo kit, only when a part draws the logo
        shared.append((PAGES / 'home-logo-kit.html').read_text(encoding='utf-8').strip())
    if 'rule' in ORDER:
        shared.append((PAGES / 'home-rule.html').read_text(encoding='utf-8').strip())
    page = head + '\n'.join(shared) + '\n' + '\n'.join(parts) + '\n'
    first = re.search(r'\bid\s*=\s*["\'](pn-[a-z0-9-]+)["\']', page, re.I)
    if not first or first.group(1) != 'pn-home':
        sys.exit('the first pn- id must be pn-home, found %s' % (first.group(1) if first else None))
    bad = [(i, c) for i, c in enumerate(page) if ord(c) > 126]
    if bad:
        sys.exit('non-ASCII characters in a part: %r' % bad[:5])
    if re.search(r'(?:class|id)="[^"]*laurel', page, re.I):
        sys.exit('a class or id contains "laurel" (the header replaces such drawings with the cup mark)')
    page = TS.unlink(page)
    (PAGES / 'home.html').write_text(page, encoding='utf-8')
    print('pages/home.html', len(page), 'characters,', len(ORDER), 'items')


if __name__ == '__main__':
    main()
