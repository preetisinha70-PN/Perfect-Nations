#!/usr/bin/env python3
"""Build one issue of State of Nations, the Perfect Nations newsletter.

v5.1 (22 Dec 2026), Preeti Sinha, President and CEO: one weekly edition on Mondays, with the Op-Eds, and "Deal of the week
should be selected as the most innovative deal of the week or the first of its kind to market". "weekly": true in a spec
makes the issue the weekly edition: "lead" is then required and is the editor's choice, a deal dated in the seven days up
to the issue's date (it need not be the State of Nations page's lead), and the daily labels become weekly ones. Without
"weekly" nothing changes.

v5.0 (19 Dec 2026), Preeti Sinha, President and CEO: "Can we make the newsletter design more innovative, new-age and
exciting", then, of the draft, "Yes I like it". The vintage masthead gives way to a hero on deep Earthrise (NIGHT): a
slim top bar (the seal, STATE OF NATIONS, the date), the turning globe with the day's deal nations lit in coral
(tools/build_newsletter_globe.py, OUTDIR/globe.gif, shown once its Media Library address is given as "globe_url"; until
then the Earthrise map, "map_url"), the edition line, the headline and the intro, centred; then a strip of three big
counts on Earthrise (stat_strip). Sections are numbered 01, 02 ... (was I, II ...) beside a coral bar, hairlines replace
the double rules, and the closing panel is NIGHT. Gold stays only for money and actions; coral marks, never money.

v4.16 (19 Dec 2026), Preeti Sinha, President and CEO, of the Jetpack email on her phone: "can we remove the text on the top
and bottom of newsletter and can the newsletter take up the whole screen on mobile". (1) The foot under the closing panel
(the forward line, the colophon, "Forwarded to you? Subscribe free", the copyright) is gone: Jetpack's own footer already
gives the copyright and the unsubscribe link. Only the quiz answer stays there. The postal address, which the law asks of a
newsletter, and "Research, not investment advice" move into one small line at the foot of the closing panel (legal_line).
(2) Wider on a phone: the bands' side margin is 8 px (was 12) and, in post.html, every card's padding is 16 px 14 px 18 px
(tighten), as the phone rules gave it in email.html; Jetpack's email carries no style block, so those rules never reached it.
Jetpack's own frame (its header, "Read on blog or Reader", the title, and its footer) cannot be changed from a post.
v4.17 (19 Dec 2026), the President and CEO: "I would like to leave in 'Forwarded to you? Subscribe free · © 2026' block.
Can you reduce the white spacing on top and bottom." The line is back, in a slim ivory strip under the closing panel with
the postal line and the research note under it (colophon); the masthead starts 10 px from the top (was 18) and the
closing panel is 24 px deep above and below (was 34 and 36).

v4.13 (18 Dec 2026): links leave perfectnations.com only for trusted sources (see TRUSTED); other sources are named without a link.
v4.15 (19 Dec 2026): the trusted sources are one list, data/trusted-sources.json (tools/trusted_sources.py), shared with the
website, the app and the database (public.is_trusted_url).
v4.14 (19 Dec 2026): only trusted sources are named; blocked domains (data/blocked-sources.json) never appear; a featured deal
       with no trusted source stops the build; the post body and excerpt are written in ASCII so that Jetpack sends them.

v4.12 (18 Dec 2026): sent by Jetpack, from a WordPress post (post.html, written compact to stay under 65,000 bytes).
On Jetpack the daily issue leaves the Op-Eds section out ("oped": false): the weekend editions carry the Op-Eds.

v4.11 (17 Dec 2026), Preeti Sinha, President and CEO, of the Educate Girls impact bond (2015-2018) among the day's deals:
"This is an old deal.. we need to put this in analysis". A Deal Note that carries a Perfect Nations Analysis number
(its "an") is an Analysis, never one of the day's deals: the builder takes it out of the Wire list and, when the issue
has no Analysis yet, makes it the Analysis of the issue; an issue that leads with one is refused. The Quiz, the Number
and the Thread may still draw on it.

v4.10 (14 Dec 2026): each Op-Ed links to its own post (https://perfectnations.com/<slug>/), and All Op-Eds to
https://perfectnations.com/op-eds/ (Preeti Sinha: "Kindly proceed to do the best strategy").

v4.9 (14 Dec 2026), Preeti Sinha, Founder and Chief Designer: "The newsletter should also feature latest 6 opeds ... with
links to all opeds." and "It should say Perfect Nations Op-Eds instead of founders op-eds." The Perfect Nations
Op-Eds section (the nameplate Perfect Nations Op-Eds beside The opinion page, with no lead line: "Remove views from founder
and remove the other line too", "Remove nations solutions, not blame") is in every issue and lists the latest six Op-Eds, read from
data/op-eds.json (built into the homepage and State of Nations by tools/build_op_eds.py): under the ink nameplate, the
newest with its standfirst and byline, then the others, each a title with its number and date; every one links to the
Op-Ed in full on State of Nations (#op-ed-N), and All Op-Eds and Write an op-ed close it. The edition line names the
Op-Ed only in the seven days after a new one.

v4.8 (13 Dec 2026), Preeti Sinha, Founder and Chief Designer: "You make this section of explaining a product slightly shorter
and compact. And I want you to move the analysis and the op-ed on the newsletter to after the Perfect Nations Wire. And
put the analysis in Earthrise and the op-ed in the same format as on the homepage." (1) The Instrument, Explained is
shorter and compact: the explanation 50 words at most (was 70), three steps at most (was four), each 25 words or fewer
(was 35); a smaller term (22 px), smaller numbered circles and tighter spacing. (2) The Analysis and the Founder's Op-Ed
come directly after the Perfect Nations(R) Wire, before The Instrument, Explained. (3) The Analysis sits in a deep
Earthrise panel, as Perfect Nations Analysis does on State of Nations: ivory type, the pull quote in gold, a gold button.
(4) The Op-Ed takes the homepage's format: the ink nameplate "The Founder's Op-Ed" between "By Perfect Nations" and
"Every week, free to read", the lead line, the number and date, the title, the standfirst, the byline, the pull quote under
a double rule, the opening paragraph with its drop cap, then Read the whole Op-Ed and Write an op-ed; one column, as on a
phone. Its words are still read from pages/home-founders-note.html.

v4.7 (12 Dec 2026), Preeti Sinha, Founder and Chief Designer: "The op-Ed is also not in today's newsletter?" and, of
State of Nations, "It should come after analysis." The Founder's Op-Ed of the week has its own section, directly after
the Analysis: its number and date, the title (linking to /state-of-nations/#op-ed), the standfirst, the pull quote, the
byline and Read the Op-Ed. The words are read from the homepage's part (pages/home-founders-note.html), as State of
Nations reads them, so the three never differ. It is in every issue for seven days from the Op-Ed's date, unless the
spec says "oped": false; the edition line names it.

v4.6 (10 Dec 2026), the Founder on issue 4: "instead of the vintage mastheads on the left and right here, should we use
the laurels? And within the laurels, just say Perfect Nations Wire, and give on the other one in the other right side,
say the date of the edition. Keep the text small. Also the map, can you put that in the earthrise color? It looked more
dramatic." and "Can you make the font of the quiz a little smaller? I would like the quiz section to be more compact."
(1) The two corners are laurels (two Earthrise branches drawn by tools/build_newsletter_laurel.py) round a 10 px label:
"The Perfect Nations(R) Wire" on the left, the weekday and date on the right; the dateline keeps the number, the volume,
what is in the edition and the reading time. (2) The map is drawn in Earthrise again, framed in Earthrise. (3) The Quiz:
the question 16 px (was 20), the answers 15 px (was 17) with 30 px letter cells, tighter padding. (4) No routine
government borrowing ("make newsletter build refuse them"): an issue whose lead or Wire list holds a Deal Note for routine
treasury bills, treasury securities or government bond tenders or auctions is refused, unless its kicker or title shows
a label (green, social, sustainability, blue, transition, sukuk, diaspora), a first or liability management.

v4.5 (9 Dec 2026), the Founder: "I would like the newsletter heading to have the old vintage masthead. The green is too
dark to start. Can we determine a unique newsprint color or stay with ivory for the base color." and "Can the newsletter be
a bit wider on the mobile and laptop". (1) The masthead is the vintage masthead of v2.3 on the State of Nations newsprint
(#F6F0E2, the page's own paper): the cartouche ears either side of the Earthrise seal, the serif nameplate in ink, the
motto, the dateline between a rule and a double rule; then the map, now drawn on the newsprint (ink dots, gold marks), the
headline, the intro and the three counts on cards. Earthrise stays for the Perfect Nations view and the closing panel.
(2) Wider: the column is up to 880 px on a laptop (was 760) and every band's side margin is 12 px (was 20), with cards
padded 16 px.

v4.4 (9 Dec 2026), the Founder on the preview of issue 3: "Today's newsletter leads with Hungary but State of Nations has
Pakistan. These two should be the same at 7 am when the newsletter goes out" and, of the masthead's intro, "Can we keep
this section a bit shorter and a slightly smaller font or more compact font". (1) The Deal of the Day is the deal the
State of Nations page leads with: the latest day on the Perfect Nations(R) Wire, a Nation-led deal first on that day,
then the order of the file (top_story in tools/build_state_of_nations.py and topStory in its page), read from the same
data/state-of-nations.json. A spec without "lead" takes it; a spec whose "lead" is another deal is refused, so that the
headline and the intro are written for the page's lead. (2) The intro is 45 words at most (one or two short sentences),
set at 15 px with a line height of 1.45 (it was 17 px and 1.6).

v4.3 (8 Dec 2026), the Founder on Sample 6: "Can you use the full width for the newsletter." Her phone app wrapped the
issue in Buttondown's 20 px page padding; a plain body rule now removes it (see BUTTONDOWN_FIT).

v4.2 (8 Dec 2026), the Founder on Sample 4 in her phone and laptop mail apps: "Still not coming full width on laptop and
mobile", "I don't like the crimson lines ... Maybe a lighter green or a blue" (she chose blue #1F5F8B and kept Earthrise).
Her apps ignore style blocks, so (1) the rules that take away Buttondown's box also go in as plain rules, for Buttondown's
inliner to write into its template's own elements; (2) the sizes the phone rules used to set are now the defaults (the
nameplate 46 px, the lead headline 28 px, section headlines 24 px, side padding 20 px, the nation column 96 px), and the
dateline is two short lines; (3) blue replaces terracotta for eyebrows, labels and card edges; (4) the Nation Portrait
is a centred plate 320 px wide at most ("Can you make the size of the nation's portrait smaller.").

v4.1 (8 Dec 2026), Preeti Sinha, Founder, on the Buttondown previews: "It's still coming in this format. Needs to be fixed
for format for the email." and "Can it fill the whole page on the mobile and the laptop?" The issue fills the reader's
window: full-width bands (the masthead in Earthrise, a gold line, the newsprint in ivory, the closing panel in Earthrise,
the foot in ivory), each holding a column up to COL (760) pixels wide, so lines stay readable on a laptop. The sand desk,
the sheet's border and the gold frame inside the masthead are gone, and the masthead's top line is the logo and the
wordmark, centred (the number and date stay in the dateline; "Vol. I" drops on phones). Buttondown's default template
wraps an issue in 20 px of page padding, a 600 px white box with 20 px of its own padding, its title block and a
"Did someone forward you this?" line; the issue's style block (BUTTONDOWN_FIT, inside @media screen so the template keeps
it as a style block) takes those away in every mail app that reads style blocks, and keeps Buttondown's unsubscribe
and "Powered by Buttondown" lines under the issue, centred on the ivory.
v4.0 (8 Dec 2026), Preeti Sinha, Founder: "I like the format of the Childhood Capital newswire. Can you adopt that for Perfect
Nations newswire and use the Perfect Nations coloring for it?" and "still try to keep a newspaper theme if possible." The
parts of The Childhood Capital Brief, set on the State of Nations newsprint (ivory #F6F0E2 on the sand desk #E6DCC4):
  the masthead panel in Earthrise, framed by a gold hairline: the logo, the number and date, the serif nameplate between
  fillets, the dateline, the map of the day's nations edge to edge, the day's headline ("headline"), the intro and three
  counts (deals today, nations, deals on the Wire this year);
  I The Deal of the Day as a feature card (the deal's own picture, a label, the figure large in deep gold, the standfirst,
  the Perfect Nations view, a gold button, the source and the banks); II Deals to know: the first "know" (3) Wire deals as
  cards with a coloured rule down the left; III the rest of the Perfect Nations(R) Wire in the newspaper's columns;
  IV The Instrument, Explained, with numbered steps ("explainer.steps", optional); V The Number: one figure, as written
  in one of the day's Deal Notes ("number"), on gold only when it is money; VI The Wire in Numbers: the year's deals on
  the Wire counted by kind (or by region, "chart_by"), never sums of money; VII Coming Up; VIII The Quiz; IX The
  Analysis in a double-ruled frame; X The Nation Portrait; the closing panel in Earthrise; the colophon with the postal
  line. Roman-numbered sections between double rules, square corners, Georgia with Barlow Condensed capitals.
  New spec keys, all optional: "headline", "know", "number" {"figure", "text" (40 words or fewer), "deal"},
  "explainer.steps" [{"head", "text" (35 words or fewer)}] (up to four), "chart" (false to leave it out), "chart_by",
  "contacts_line" (the line above the masthead, for a sender readers should add to their contacts), "postal",
  "unsubscribe_url" (on Buttondown: "{{ unsubscribe_url }}", since its naked template adds no footer of its own).

Asked by Preeti Sinha, Founder, 6 Dec 2026: "We are going to do daily State of Nations Newsletter. Send it to
me for approval." Each issue is drawn only from data/state-of-nations.json (the Deal Notes and Analyses already
on perfectnations.com/state-of-nations/) and the nation files, so every figure links to a Deal Note that
carries its sources.

  No picture of the deal (the Founder, 8 Dec 2026: "i think don't add images in the newletter", choosing the Deal of the
  Day picture of the four kinds offered): "lead_picture" is ignored. The map, the Nation Portrait and the logo stay.
v3.1 (7 Dec 2026), Preeti Sinha, Founder, on the v3.0 sample: "Take out the base standards. One photo of main deal is good but it
should be photo related to the deal . Remove in their words as they dodn't make it us. Remove  the thread. Remove the money. Remove
photos from countries. In the coming up only highlight development and esg deals not normal treasury issuance." So: At a Glance
keeps the map only; the Deal of the Day carries one picture of the deal itself (spec "lead_picture", an illustration made for
the deal and kept in the Media Library), never a picture of the country; In their words, The Thread and The Money are gone, and
so are the nations' pictures in the Wire; each event in Coming up names its kind (spec "kind": Green bond, Board approval...),
and Coming up holds only development and ESG deals, never routine treasury bills or bond auctions.
v3.0 (7 Dec 2026), Preeti Sinha, Founder: "Show name the best most interesting version of the newsletter to make it the best
newsletter in the world". Four new things, taken from the best daily briefings and made our own:
  At a Glance, under the intro: a dot map of the world in Earthrise with the day's nations in gold and the Deal of the Day
  ringed (drawn by tools/build_newsletter_map.py into OUTDIR/map.png; the daily task puts it in the Media Library and gives
  its address as "map_url"), and the BASE standards strip: how many of the day's deals move each standard, from their
  Deal Notes.
  The Money, Nation by Nation: the day's deals in US dollars as gold bars, largest first, each as its Deal Note gives it;
  deals in other currencies are listed in their own currencies, never converted.
  The Quiz: one question on a fact from the day's Deal Notes, three answers, the answer at the foot of the edition.
  A reading time in the dateline, the standards of each deal in its Wire line, a preheader of the editor's choosing and a
  line asking readers to forward the edition.
v2.5 (7 Dec 2026): the League Table is out for now (it shows only when the spec says "league": true); instead each deal
names its banks, development and private, by role (Lender, Co-financier, Guarantor, Arrangers), from its Deal Note's
terms and the wire's arrangers; the Deal of the Day carries a picture of its nation and each Wire item a small one, from
the Media Library (the blueprint's asset pictures, else the Nation Portrait). The Founder, 7 Dec 2026: "take out the
league tables and instead add the name of the banks involved in the deal, both development and investment private
sector banks, under the news article in the newswire. Should we add some images of the countries from our media library?"
v2.4 (7 Dec 2026): five new parts every day (Preeti Sinha, Founder: "Do 3, 4,5 and 7 and 8 everyday", choosing from the
alternatives to a Wire that reads as one deal after another): In their words (a short quote from an official release,
credited and linked), The Thread (one paragraph linking the day's deals into a trend), The Instrument, explained (plain
words on the instrument behind one deal), Coming up (dated events, each with its source) and The League Table (the
investment and commercial banks that arranged the year's deals on the Perfect Nations(R) Wire, each with its deals as
bullets, counted by the builder from data/state-of-nations.json; development banks are left out. The Founder, 7 Dec:
"bullet point the name of the deals under them, under the name of the bank").
v2.3 (7 Dec 2026): each ear is an ornate cartouche: a crest of acanthus scrollwork, a palmette and corner rosettes over a
double Earthrise frame that runs down both sides of the text and closes in a pendant below (Preeti Sinha, Founder: "No ornate
left and right ears in newsletter masthead?").
v2.2 (7 Dec 2026): ornate ears, each framed by a crest of scrollwork above and a rule with a hanging ornament below, either
side of the Earthrise seal; the serif nameplate as in v2.0 (Preeti Sinha, Founder: "Not happy with newsletter masthead. Try again.
The left and right ears should be ornate. State of nations can be as before").
v2.1 (7 Dec 2026): the vintage masthead (an image, Media Library 19296), the ears (the wire; Est. 2026; In this edition), the
Vol. and No. dateline, and the wire with the nation on the left (Preeti Sinha, Founder: "I meant vintage masthead for newspaper";
"Instead of the $amount I would prefer name of nation in the left side of the wire column"; "Say something other than free on
the top right masthead").
v2.0 (7 Dec 2026), Preeti Sinha, Founder: "make the style of the newsletter a bit more decorative with vintage
frames and resembling a newspaper. Use earthrise color for the green." The issue is a broadsheet on ivory, like
the State of Nations page: a framed sheet (a hairline and a double rule), ears either side of the Earthrise seal,
the serif nameplate, a dateline between a rule and a double rule, Roman-numbered sections between rules, a drop
cap, the Perfect Nations view in an Earthrise box, the Analysis in a double-ruled frame, the Nation Portrait in an
Earthrise picture frame with a gold fillet and a brass plate, and the close as a cut-out coupon. Earthrise
(#0B3D45) is the green; terracotta (#8A3A22) the kickers; deep gold (#7E5A0C) only for money; ink on ivory.
The layout is fluid (one column, max 640 px) and every style is inline, so the same markup serves the approval
email and the WordPress post that Jetpack sends to subscribers (as one Custom HTML block).

    python3 tools/build_newsletter.py SPEC.json OUTDIR

SPEC.json holds the editorial choices of the day:
    {"date": "2026-12-07", "issue": 1,
     "intro": "one or two short sentences, 45 words at most, full forms only",   (v4.4: 45 words at most)
     "lead": 121,                      Deal Note number of the Deal of the Day: the deal State of Nations leads with
                                       (v4.4: left out, the builder takes it; any other deal is refused)
     "wire": [130, 122, ...],          Deal Note numbers for the Perfect Nations(R) Wire, in order
     "analysis": 14,                   Perfect Nations Analysis number (optional)
     "portrait": "bulgaria",           nation slug for the Nation Portrait (optional)
     "oped": false,                    (v4.7, optional: leave out the Founder's Op-Ed, which is in for seven days from its date)
     "portrait_note": "one sentence",  (optional)
     "where": {"130": "Kazakhstan, Kyrgyzstan"},  (optional: names for a note filed under "Four nations")
     "words": {"quote": "15 words or fewer, exactly as published", "who": "Name", "role": "title, institution",
               "source": "the publisher", "url": "the page the quote is read on", "deal": 121},
     "thread": {"head": "a short headline", "text": "one paragraph, 110 words or fewer, only from the Deal Notes' facts",
                "deals": [122, 124]},
     "explainer": {"term": "Counter-guarantee", "text": "50 words or fewer, plain language", "deal": 130},
     "coming": [{"date": "2026-12-10", "nation": "Kenya", "what": "one line", "source": "publisher", "url": "..."}],
     "banks": {"132": [["Lenders", "a bank the sources name"]]},  (optional: banks by role, where the Deal Note's terms lack them)
     "league": false,                  (optional: the League Table, out for now)
     "quiz": {"q": "one question, 30 words or fewer", "options": ["54", "504", "5,004"], "answer": "504",
              "deal": 125, "say": "the answer as a short phrase, from the Deal Note"},   (v3.0)
     "map_url": "https://perfectnations.com/wp-content/uploads/...png",  (v3.0: the map in the Media Library; without it the map is left out)
     "preheader": "the line the inbox shows after the subject",            (v3.0, optional)
     "lead_picture": {"url": "https://perfectnations.com/wp-content/uploads/...", "alt": "what it shows",
                      "caption": "one line, from the Deal Note"},   (v3.1: a picture of the deal; without it, no picture)
     coming[].kind: "Green bond"                                   (v3.1: the kind of deal, shown beside the nation)
                                       (dated events after the issue date, each read on its source; up to 6)
     "subject": "the email subject",   (optional)
     "draft_id": 19289,                (optional: the WordPress draft, linked from the approval copy)
     "headline": "What moved in development finance today",            (v4.0, optional)
     "know": 3,                        (v4.0: how many Wire deals become cards; the rest stay in columns)
     "number": {"figure": "1.5 million", "text": "one or two sentences", "deal": 81},   (v4.0, optional)
     explainer.steps: [{"head": "Donors promise", "text": "25 words or fewer"}]  (v4.8: up to three)
     "chart": true, "chart_by": "type"}  (v4.0: the Wire in Numbers, by "type" or "region")

Writes to OUTDIR:
    map.png        the map of At a Glance (v3.0; needs Pillow), to upload to the Media Library
    email.html     the issue as an email
    post.html      the same issue as WordPress block markup (one Custom HTML block), for the post Jetpack sends
    approval.html  the email with a gold "For your approval" band, and approval.txt, its plain-text part
    issue.json     title, subject, excerpt and the Deal Notes used (so the next issue does not repeat them)
Voice: full forms, curly quotes; gold marks only sourced monetary values.
"""
import html
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import trusted_sources as TS  # noqa: E402  (tools/trusted_sources.py, v4.15)

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://perfectnations.com'
SEAL = SITE + '/wp-content/uploads/2026/11/cropped-pn-seal-email-signature-64x64.png'  # v5.0: the seal in the top bar
SON = SITE + '/state-of-nations/'
LOGO = SITE + '/wp-content/uploads/2026/11/pn-logo-7-stars-e3c258.png'
# v2.1: the vintage masthead (Media Library 19296; drawn by tools/build_newsletter_masthead.py, 2400 x 660)
MASTHEAD = SITE + '/wp-content/uploads/2026/12/pn-state-of-nations-masthead-1024x282.png'  # v2.1 only, retired in v2.2
# v2.3: the cartouche of the ears, top and bottom pieces (drawn by tools/build_newsletter_ears.py, 600 px wide at 2x;
# v2.2's simpler frames, Media Library 19297 and 19298, are retired)
EAR_TOP = SITE + '/wp-content/uploads/2026/12/pn-son-cartouche-top.png'
EAR_BOTTOM = SITE + '/wp-content/uploads/2026/12/pn-son-cartouche-bottom.png'
# v4.6: the laurel branches either side of the corner labels (drawn by tools/build_newsletter_laurel.py)
LAUREL_L = SITE + '/wp-content/uploads/2026/12/pn-son-laurel-left.png'
LAUREL_R = SITE + '/wp-content/uploads/2026/12/pn-son-laurel-right.png'

PAPER, DESK, INK, TM, TD = '#F6F0E2', '#E6DCC4', '#14110C', '#3A3328', '#6B6152'
# v4.2: blue #1F5F8B for eyebrows, labels and card edges in place of terracotta (the Founder, 8 Dec 2026: "I don't like
# the crimson lines ... Maybe a lighter green or a blue", choosing blue, and keeping Earthrise #0B3D45 for the panels)
EARTH, EARTH_DEEP, BLUE, MONEY, FILLET, HAIR = '#0B3D45', '#082A30', '#1F5F8B', '#7E5A0C', '#C9A13F', '#CFC2A4'
SERIF = "Georgia,'Times New Roman',serif"
CAPS = "'Barlow Condensed','Arial Narrow',sans-serif"
ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII']

PRIMARY = ('iadb.org', 'adb.org', 'afdb.org', 'eib.org', 'ebrd.com', 'ifc.org', 'worldbank.org', 'imf.org', 'aiib.org',
           'isdb.org', 'ndb.int', 'gov', 'gob', 'gouv', 'europa.eu', 'un.org', 'finance.gov.mv')
SHORT = {'iadb.org': 'IDB', 'adb.org': 'ADB', 'afdb.org': 'AfDB', 'eib.org': 'EIB', 'ebrd.com': 'EBRD', 'ifc.org': 'IFC',
         'worldbank.org': 'World Bank', 'imf.org': 'IMF'}

e = lambda s: html.escape(str(s), quote=True)


def money(f):
    f = str(f or '')
    for a, b in (('EUR ', '€'), ('GBP ', '£')):
        if f.startswith(a):
            f = b + f[len(a):]
    return f


def name(label):
    """The publisher of a source label, without the reporter or the title."""
    return label.split(',')[0].split('“')[0].split(' (')[0].strip()


def source(d):
    """The first primary source of a Deal Note, else its first trusted source: (short name, url). v4.14: a source that
    is not trusted is never named; with none, the Deal Note itself stands as the source."""
    srcs = d.get('sources') or []
    for s in srcs:
        host = urlparse(s.get('url', '')).netloc.lower()
        if not blocked(s.get('url')) and any(p in host.split('.') or host.endswith(p) for p in PRIMARY):
            for k, v in SHORT.items():
                if host.endswith(k):
                    return v, s['url']
            return name(s['label']), s['url']
    for s in srcs:
        if primary(s.get('url')):
            return name(s['label']), s['url']
    return 'Perfect Nations Deal Note', href(d) if d.get('no') is not None else SON


def href(d):
    return SON + ('#analysis-%d' % d['an'] if d.get('an') else '#deal-%02d' % int(d['no']))


def usd(fig):
    """v3.0: a figure written in US dollars, in millions (US$643m, US$1.2bn, US$39.9m), else None. Never converts."""
    m = re.match(r'^US\$\s?([\d.,]+)\s?(m|bn|trn|million|billion)?$', str(fig or '').strip())
    if not m:
        return None
    v = float(m.group(1).replace(',', ''))
    return v * {'bn': 1e3, 'billion': 1e3, 'trn': 1e6}.get(m.group(2) or 'm', 1)


STANDARDS = ('Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood')
NUMBER = {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten',
          11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen'}


def long_date(iso):
    d = date.fromisoformat(iso)
    return '%s %d %s %d' % (d.strftime('%A'), d.day, d.strftime('%B'), d.year)


def words(t):
    return len(re.findall(r"[\w\u2019'%$\u20ac\u00a3.,-]+", t))


INTRO_WORDS = 45


def son_lead(data):
    """v4.4: the Deal Note the State of Nations page leads with, by the page's own rule (top_story in
    tools/build_state_of_nations.py, topStory in its page): the latest day on the wire, a Nation-led deal
    ("sovereign": true) first on that day, then the order of the file. Returns (Deal Note number or None, wire item)."""
    ws = [w for w in data.get('wire', []) if re.match(r'^\d{4}-\d{2}-\d{2}$', str(w.get('date', '')))
          and str(w.get('url', '')).startswith('https://')]
    ws = sorted(ws, key=lambda w: w['date'], reverse=True)
    if not ws:
        return None, None
    same = [x for x in ws if x['date'] == ws[0]['date']]
    w = next((x for x in same if x.get('sovereign') is True), same[0])
    urls = {x.get('url') for x in data.get('wire', [])}
    notes = {d['wire']: d for d in data.get('deals', []) if d.get('no') and d.get('title') and d.get('wire') in urls}
    n = notes.get(w['url'])
    return (int(n['no']) if n else None), w


def check_weekly_lead(spec, data):
    """v5.1: the Deal of the Week is chosen (the most innovative, or a first of its kind), from the last seven days."""
    if spec.get('lead') in (None, '', 'auto'):
        sys.exit('The Deal of the Week: set "lead" to the Deal Note number of the most innovative deal of the week, or of a first of its kind.')
    no = int(spec['lead'])
    d = {int(x['no']): x for x in data['deals'] if x.get('no') is not None}.get(no)
    if not d:
        sys.exit('The Deal of the Week: there is no Deal Note No. %d.' % no)
    age = (date.fromisoformat(spec['date']) - date.fromisoformat(d['date'])).days
    if not 0 <= age <= 7:
        sys.exit('The Deal of the Week: Deal Note No. %d is dated %s, outside the seven days before the issue.' % (no, d['date']))
    if no in [int(x) for x in spec.get('wire', [])]:
        sys.exit('The Deal of the Week: Deal Note No. %d leads the issue, so take it out of "wire".' % no)


WEEKLY_WORDS = [('The Daily Briefing', 'The Weekly Briefing'), ('The Deal of the Day', 'The Deal of the Week'),
                ('deals today', 'deals this week'), ('more to know today', 'more to know this week'),
                ('of today&#8217;s deals', 'of this week&#8217;s deals'), ('Seen today.', 'Seen this week.'),
                ('Today&#8217;s answer', 'This week&#8217;s answer')]


def weekly_words(sheet):
    """v5.1: the builder's own daily labels, in the weekly edition's words."""
    for a, b in WEEKLY_WORDS:
        sheet = sheet.replace(a, b)
    return sheet


def check_lead(spec, data):
    """v4.4: the Deal of the Day is the deal State of Nations leads with. Fills a missing "lead"; refuses any other."""
    if spec.get('weekly'):
        return check_weekly_lead(spec, data)
    no, w = son_lead(data)
    if no is None:
        sys.exit('The lead: State of Nations leads with "%s" (%s), which has no Deal Note, so no issue can lead with the same '
                 'deal. Its Deal Note must be written first.' % ((w or {}).get('title', 'nothing'), (w or {}).get('date', '')))
    if spec.get('lead') in (None, '', 'auto'):
        spec['lead'] = no
    elif int(spec['lead']) != no:
        d = {int(x['no']): x for x in data['deals'] if x.get('no') is not None}.get(no, {})
        sys.exit('The lead: State of Nations leads with Deal Note No. %d (%s: %s), so the newsletter must too. Set "lead" to %d, '
                 'take it out of "wire", and write the headline, the intro, the subject and the preheader for it.'
                 % (no, d.get('nation', ''), d.get('title', ''), no))
    if no in [int(x) for x in spec.get('wire', [])]:
        sys.exit('The lead: Deal Note No. %d leads the issue, so take it out of "wire".' % no)


# v4.6: no routine government borrowing in the issue (the Founder, 10 December 2026: "make newsletter build refuse them").
# A Deal Note whose instrument (the kicker before " · ") is a treasury security, bill or bond sold at a regular
# tender or auction is refused, unless its kicker or title shows a label, a first or liability management.
ROUTINE = re.compile(r'\b(treasury (securities|security|bills?|bonds?|notes?)|t-bills?|bills?|tenders?|auctions?)\b', re.I)
LABELLED = re.compile(r'\b(green|social|sustainab\w*|blue|transition|sukuk|diaspora|debut|first|inaugural|maiden|'
                      r'buyback|exchange|switch|swap|conversion|restructur\w*)\b', re.I)


def routine(d):
    """True when a Deal Note is routine government borrowing (a treasury bill, security or a bond tender or auction)."""
    kind = (d.get('kicker') or '').split(' · ')[0].split(' &middot; ')[0]
    return bool(ROUTINE.search(kind)) and not LABELLED.search(kind + ' ' + (d.get('title') or ''))


def check_routine(spec, data):
    """v4.6: refuse an issue that leads with, or lists on the Wire, routine treasury bills, securities or bond tenders."""
    by = {int(x['no']): x for x in data.get('deals', []) if x.get('no') is not None}
    for n in [spec['lead']] + list(spec.get('wire', [])):
        d = by.get(int(n))
        if d and routine(d):
            where = 'leads the issue' if int(n) == int(spec['lead']) else 'is on the Wire list'
            sys.exit('Routine borrowing: Deal Note No. %d (%s, %s) %s. Routine treasury bills, treasury securities and '
                     'government bond tenders or auctions do not run in State of Nations; take it out of the issue.'
                     % (int(n), d.get('nation', ''), d.get('kicker', '').split(' · ')[0], where))


OPED_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
               'November', 'December']


def oped(d0):
    """v4.9: the latest six Founder's Op-Eds, newest first, from data/op-eds.json; 'new' when the newest is under seven days old."""
    try:
        d = json.loads((ROOT / 'data/op-eds.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return None
    eds = sorted(d.get('eds') or [], key=lambda x: (x['date'], x['no']), reverse=True)[:6]
    if not eds:
        return None
    plain = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t or ''))).strip()
    out = [{'no': int(x['no']), 'date': plain(x['label']), 'title': plain(x['title']), 'stand': plain(x['stand']),
            'name': plain(x['author']), 'role': plain(x['role']), 'url': SITE + '/%s/' % x['slug']} for x in eds]
    return {'eds': out, 'new': 0 <= (d0 - date.fromisoformat(eds[0]['date'])).days < 7}


def check_spec(spec):
    """Refuse an issue whose new parts break the rules: a quote over 15 words, a long thread or explainer, an undated event."""
    if words(spec.get('intro', '')) > INTRO_WORDS:
        sys.exit('The intro: %d words; %d at most (one or two short sentences: the count of deals and nations, and the lead).'
                 % (words(spec['intro']), INTRO_WORDS))
    w = spec.get('words')
    if w:
        for k in ('quote', 'who', 'source', 'url'):
            if not w.get(k):
                sys.exit('words.%s is missing' % k)
        if words(w['quote']) > 15:
            sys.exit('In their words: the quote has %d words; 15 at most.' % words(w['quote']))
        if '"' in w['quote']:
            sys.exit('In their words: no straight quotation marks inside the quote.')
    t = spec.get('thread')
    if t and words(t.get('text', '')) > 110:
        sys.exit('The Thread: %d words; 110 at most.' % words(t['text']))
    x = spec.get('explainer')
    if x and words(x.get('text', '')) > 50:
        sys.exit('The Instrument, Explained: %d words; 50 at most (v4.8: shorter and compact).' % words(x['text']))
    q = spec.get('quiz')
    if q:
        opts = q.get('options') or []
        if not q.get('q') or not 2 <= len(opts) <= 4 or q.get('answer') not in opts:
            sys.exit('The Quiz: a question, two to four options and an answer that is one of them.')
        if words(q['q']) > 30:
            sys.exit('The Quiz: the question has %d words; 30 at most.' % words(q['q']))
        if not q.get('deal'):
            sys.exit('The Quiz: name the Deal Note that holds the answer.')
        days = [int(spec['lead'])] + [int(x) for x in spec.get('wire', [])] + list(spec.get('_analyses', []))
        if int(q['deal']) not in days:
            sys.exit('The Quiz: the answer must come from one of today\'s deals.')
    for c in spec.get('coming') or []:
        date.fromisoformat(c['date'])
        if not c.get('url') or not c.get('what'):
            sys.exit('Coming up: every event needs what and url.')


NOT_ARRANGING = ('paying agent', 'settlement agent', 'fiscal agent', 'trustee', 'registrar', 'listing agent', 'calculation agent')
SAME_BANK = {'JPMorgan': 'J.P. Morgan', 'JP Morgan': 'J.P. Morgan', 'J.P.Morgan': 'J.P. Morgan', 'Citigroup': 'Citi',
             'BofA Securities': 'Bank of America', 'HSBC Bank': 'HSBC', 'Standard Chartered Bank': 'Standard Chartered'}


# development finance institutions are lenders, not arranging banks: they stay out of the League Table
DFI = ('IFC', 'International Finance Corporation', 'IDB Invest', 'World Bank', 'MIGA', 'AfDB', 'African Development Bank', 'ADB',
       'Asian Development Bank', 'EBRD', 'EIB', 'BII', 'British International Investment', 'DFC', 'Proparco', 'FMO', 'DEG', 'AIIB',
       'IsDB', 'CAF', 'Afreximbank', 'TDB', 'NDB')


def league(data, year):
    """The investment and commercial banks that arranged the year's deals on the Perfect Nations(R) Wire, as the issuers
    published them: [(bank, number of deals, the deals newest first)], most deals first. Development finance
    institutions (DFI) are lenders, not arranging banks, and are left out. A bank named only as paying, settlement or fiscal agent, trustee
    or registrar is not counted as arranging."""
    tally = {}
    for x in data.get('wire') or []:
        if not str(x.get('date', '')).startswith(str(year)):
            continue
        seen = set()
        for a in x.get('arrangers') or []:
            a = (a or '').strip()
            role = (re.search(r'\(([^)]*)\)', a) or [None, ''])[1].lower()
            if not a or a.lower().startswith('not published') or any(r in role for r in NOT_ARRANGING):
                continue
            bank = re.sub(r'\s*\([^)]*\)', '', a).strip()
            bank = SAME_BANK.get(bank, bank)
            if bank in DFI or bank in seen:
                continue
            seen.add(bank)
            tally.setdefault(bank, []).append(x)
    rows = [(b, len(xs), sorted(xs, key=lambda x: x['date'], reverse=True)) for b, xs in tally.items()]
    return sorted(rows, key=lambda r: (-r[1], -int(r[2][0]['date'].replace('-', '')), r[0]))


BANK_ROLES = (('lender', 'Lender'), ('lenders', 'Lenders'), ('cofinancier', 'Co-financier'), ('co-financier', 'Co-financier'),
              ('cofinanciers', 'Co-financiers'), ('guarantor', 'Guarantor'), ('arranger', 'Arrangers'), ('arrangers', 'Arrangers'),
              ('lead manager', 'Lead managers'), ('lead managers', 'Lead managers'), ('bookrunners', 'Bookrunners'),
              ('structuring agent', 'Structuring agent'), ('underwriter', 'Underwriters'), ('underwriters', 'Underwriters'))


def banks(d, data, spec):
    """v2.5: the banks involved in a deal, development and private, by role, from the Deal Note's terms (Lender,
    Co-financier, Guarantor, Arrangers...) and the arrangers the wire records for the same announcement; the spec may give
    them instead ("banks": {"130": [["Guarantor", "EIB Group"]]}). Never a name the sources do not give."""
    given = (spec.get('banks') or {}).get(str(d.get('no')))
    if given:
        return [tuple(x) for x in given]
    out, seen = [], set()
    for row in d.get('terms') or []:
        if not isinstance(row, (list, tuple)) or len(row) < 2:
            continue
        role = str(row[0]).strip().lower()
        lab = next((b for a, b in BANK_ROLES if role == a), None)
        if not lab:
            continue
        v = str(row[1]).split(';')[0]
        v = re.split(r',\s+(?:approved|signed|for the|amount|as stated)', v)[0].strip().rstrip('.')
        if not v or v.lower().startswith(('not named', 'not published', 'not stated')):
            continue
        v = re.sub(r'\s*\((?:amount|for)[^)]*\)', '', v)
        if v.lower() in seen:
            continue
        seen.add(v.lower())
        out.append((lab, v))
    urls = {s.get('url') for s in d.get('sources') or []}
    for x in data.get('wire') or []:
        if x.get('url') in urls and x.get('arrangers'):
            arr = [a for a in x['arrangers'] if a and not a.lower().startswith('not published')]
            if arr and not any(r == 'Arrangers' for r, _ in out):
                out.append(('Arrangers', ', '.join(arr)))
    return out


def banks_line(d, data, spec, size=13):
    b = banks(d, data, spec)
    if not b:
        return ''
    return ('<p style="margin:3px 0 0;font-family:%s;font-size:%dpx;line-height:1.4;color:%s">%s</p>'
            % (SERIF, size, TM, ' &middot; '.join('<span style="font-family:%s;font-size:%dpx;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:%s">%s</span> %s'
                                                  % (CAPS, size - 2, EARTH, e(r), e(v)) for r, v in b)))


_NATIONS = None


def nation_picture(name):
    """v2.5: a picture of the nation from the Media Library: the first asset picture of its blueprint (an illustration
    made for Perfect Nations), else its Nation Portrait. (url, thumb, alt) or None."""
    global _NATIONS
    if _NATIONS is None:
        _NATIONS = {}
        for f in (ROOT / 'data').glob('*.json'):
            try:
                x = json.loads(f.read_text(encoding='utf-8'))
            except Exception:
                continue
            if isinstance(x, dict) and isinstance(x.get('assets'), dict) and x.get('nation'):
                _NATIONS[str(x['nation']).strip().lower()] = f.stem
    slug = _NATIONS.get(str(name or '').strip().lower())
    if not slug:
        return None
    x = json.loads((ROOT / 'data' / (slug + '.json')).read_text(encoding='utf-8'))
    for it in (x.get('assets') or {}).get('items') or []:
        imgs = it.get('images') or []
        if imgs and it.get('thumb'):
            return imgs[0], it['thumb'], it.get('alt') or name
    n = ROOT / 'tools' / 'nation' / (slug + '.json')
    if n.exists():
        p = (json.loads(n.read_text(encoding='utf-8')).get('portrait') or {})
        if p.get('image'):
            return p['image'], p['image'], html.unescape(p.get('alt') or name)
    return None


# ---- v4.0: the Brief layout on newsprint -----------------------------------------------------------------------------
# Preeti Sinha, Founder, 8 Dec 2026: "I like the format of the Childhood Capital newswire. Can you adopt that for Perfect
# Nations newswire and use the Perfect Nations coloring for it?" and "still try to keep a newspaper theme if possible."
# So the parts of The Childhood Capital Brief (a branded masthead panel with a hero, an intro and three counts; deal cards
# with a coloured rule, a label, the figure large and a button; a deal explained in numbered steps; a number of the day;
# a chart of counts; a closing panel) are set on the ivory newsprint of State of Nations, with its serif nameplate, its
# dateline, Roman-numbered sections, hairlines and double rules, square corners, and the Perfect Nations colours:
# Earthrise for the panels, terracotta for labels, deep gold for money on ivory, gold only for money, actions and chapter
# numbers.
GOLD, IVORY, EARTH_MID, TINT, CARD, MUTE = '#E3C258', '#F4ECD8', '#14606F', '#E3ECE9', '#FFFCF4', '#B9AE95'
SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif"
NIGHT, CORAL, MINT, TEALTXT = '#082A30', '#E8875F', '#B9D2CD', '#7FB8B0'  # v5.0: the hero, the coral mark, its text
POSTAL = ['Perfect Nations LLC', '41 State St, New Rochelle, NY 10801']  # the postal line the law asks of a newsletter, as The Childhood Capital Brief gives it


def tbl(style='', inner='', attrs=''):
    return ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"%s style="%s">%s</table>'
            % (attrs, style, inner))


def button(text, url, tone='gold'):
    """An action: gold with ink type (the main actions), or Earthrise with ivory type. Square corners, a hairline frame."""
    bg, fg, edge = (GOLD, INK, MONEY) if tone == 'gold' else (EARTH, IVORY, EARTH_DEEP)
    return ('<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0 0"><tr>'
            '<td style="background:%s;border:1px solid %s"><a href="%s" style="display:inline-block;padding:11px 20px;font-family:%s;'
            'font-size:14px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s;text-decoration:none">%s &rarr;</a></td></tr></table>'
            % (bg, edge, e(url), CAPS, fg, e(text)))


def numeral(n):
    """v5.0: sections are numbered 01, 02 ... (were Roman)."""
    return '%02d' % int(n)


def eyebrow(n, text, colour=BLUE, num=MONEY, bar=CORAL):
    """A section label (a short coral rule, then spaced capitals), with its number (v5.0: 01, 02 ...)."""
    return ('<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px"><tr>'
            '<td valign="middle" style="padding:0 10px 0 0"><div style="width:26px;height:3px;background:%s;font-size:0;line-height:0">&nbsp;</div></td>'
            '<td valign="middle" style="font-family:%s;font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">%s%s</td></tr></table>'
            % (bar, CAPS, colour, ('<span style="color:%s">%s</span> &middot; ' % (num, numeral(n))) if n else '', text))


def h2(text, colour=INK, size=27, cls='pn-h2'):
    return ('<p class="%s" style="margin:0 0 14px;font-family:%s;font-size:%dpx;line-height:1.16;font-weight:700;color:%s">%s</p>'
            % (cls, SERIF, size, colour, text))


def pill(text, fg=EARTH, bg=TINT):
    return ('<span style="display:inline-block;background:%s;color:%s;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;'
            'text-transform:uppercase;padding:3px 9px;border:1px solid %s">%s</span>' % (bg, fg, CAPS, fg, e(text)))


def card(inner, accent=None, bg=CARD, pad='18px 16px', margin='0 0 16px', border=HAIR):
    """A card on the newsprint: a hairline frame, square corners, and the Brief's coloured rule down the left."""
    left = ('border-left:5px solid %s;' % accent) if accent else ''
    return ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="margin:%s;background:%s;border:1px solid %s;%s">'
            '<tr><td class="pn-card" style="padding:%s">%s</td></tr></table>' % (margin, bg, border, left, pad, inner))


COL = 880  # v4.5: wider on a laptop (was 760)
SIDE = 8  # v4.16: the side margin of every band (v4.5: 12, was 20), so the issue fills Jetpack's frame on a phone
BAND_CLOSE = '</td></tr></table></td></tr></table>'


def band_open(bg, pad='0', cls='pn-in'):
    """v4.1: a band across the whole window, in one colour, holding a centred column up to COL pixels wide."""
    return ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="width:100%%;background:%s"><tr><td align="center" style="padding:0">'
            '<table class="pn-wrap" role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="width:100%%;max-width:%dpx;margin:0 auto">'
            '<tr><td class="%s" style="padding:%s">' % (bg, COL, cls, pad))


def colophon(year, postal=None):
    """v4.17: the slim strip under the closing panel: Forwarded to you? Subscribe free, the copyright, then the legal line."""
    return ('<p style="margin:0;text-align:center;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:%s">'
            'Forwarded to you? <a href="%s/subscribe/" style="color:%s">Subscribe free</a> &nbsp;&middot;&nbsp; &copy; %s Perfect Nations</p>'
            % (CAPS, INK, SITE, EARTH, year)) + legal_line(postal, TD, '6px 0 0', True)


def legal_line(postal=None, colour='#9FBDB8', margin='18px 0 0', centre=False):
    """v4.16: the one line the law asks of a newsletter (the postal address), with the research note, at the foot of the
    closing panel; it replaces the colophon that sat under the panel."""
    return ('<p style="margin:%s;%sfont-family:%s;font-size:11px;line-height:1.5;color:%s">%s &middot; Research, not investment advice</p>'
            % (margin, 'text-align:center;' if centre else '', SANS, colour, ' &middot; '.join(e(x) for x in (postal or POSTAL))))


def double_rule(margin='26px 0 22px'):
    """v5.0: a hairline between sections (was a rule over a double rule, the newsprint manner)."""
    return ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="margin:%s"><tr>'
            '<td style="border-top:1px solid %s;height:1px;font-size:0;line-height:0">&nbsp;</td></tr></table>'
            % (margin, HAIR))


SPACER = '<div style="height:24px;line-height:24px;font-size:0">&nbsp;</div>'  # v5.0: the first section starts under the strip, with no rule


def short_date(d0):
    return '%d %s %d' % (d0.day, d0.strftime('%b'), d0.year)


def hero(d0, kicker, line, headline, intro, picture=None, alt='', byline=None):
    """v5.0: the hero on deep Earthrise (NIGHT): the top bar, the turning globe (or the map), the kicker with a coral dot,
    the edition line with <!--READ-->, the headline and the intro, centred. Returns closed bands."""
    bar = ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"><tr>'
           '<td valign="middle" style="padding:0"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
           '<td valign="middle" style="padding:0 9px 0 0;line-height:0"><a href="%s"><img src="%s" width="28" height="28" alt="Perfect Nations" '
           'style="display:block;width:28px;height:28px;border:0;border-radius:50%%"></a></td>'
           '<td valign="middle" style="font-family:%s;font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;white-space:nowrap;color:%s">'
           '<a href="%s" style="color:%s;text-decoration:none">State of Nations</a></td></tr></table></td>'
           '<td align="right" valign="middle" style="font-family:%s;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:%s">%s</td></tr></table>'
           % (SITE, SEAL, CAPS, IVORY, SON, IVORY, CAPS, TEALTXT, e(short_date(d0))))
    pic = ''
    if picture:
        gif = str(picture).lower().split('?')[0].endswith('.gif')
        pic = ('<p style="margin:%s;text-align:center;line-height:0"><a href="%s"><img src="%s" width="%d" alt="%s" '
               'style="display:inline-block;width:100%%;max-width:%dpx;height:auto;border:0"></a></p>'
               % ('4px 0 0' if gif else '14px 0 4px', SON, e(picture), 320 if gif else COL, e(alt), 320 if gif else COL))
    inner = [pic,
             '<p style="margin:%s;text-align:center;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:%s">'
             '<span style="color:%s">&#9679;</span>&nbsp; %s</p>' % ('6px 0 0' if pic else '18px 0 0', CAPS, MINT, CORAL, kicker),
             '<p style="margin:5px 0 0;text-align:center;font-family:%s;font-size:14px;font-style:italic;line-height:1.45;color:%s">%s &nbsp;&middot;&nbsp; <!--READ--></p>' % (SERIF, TEALTXT, line),
             '<p style="margin:12px 0 0;text-align:center;font-family:%s;font-size:31px;line-height:1.12;font-weight:700;letter-spacing:-.4px;color:%s">%s</p>' % (SERIF, IVORY, e(headline)),
             '<p style="margin:12px 0 0;text-align:center;font-family:%s;font-size:16px;line-height:1.55;color:%s">%s</p>' % (SERIF, MINT, e(intro))]
    if byline:
        inner.append('<p style="margin:10px 0 0;text-align:center;font-family:%s;font-size:14px;font-style:italic;color:%s">%s</p>' % (SERIF, TEALTXT, byline))
    return (band_open(NIGHT, '14px %dpx 0' % (SIDE + 6)) + bar + BAND_CLOSE
            + band_open(NIGHT, '0 %dpx 22px' % (SIDE + 6)) + ''.join(inner) + BAND_CLOSE)


def stat_strip(items):
    """v5.0: three big counts on Earthrise, hairlines between (counts, never sums of money, so never gold)."""
    cells = []
    for i, (num, lab) in enumerate(items):
        cells.append('<td width="33%%" align="center" valign="top" style="width:33%%;padding:14px 4px 16px;%s">'
                     '<p style="margin:0;font-family:%s;font-size:40px;line-height:1;font-weight:700;color:%s">%s</p>'
                     '<p style="margin:6px 0 0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:%s">%s</p></td>'
                     % ('' if i == len(items) - 1 else 'border-right:1px solid #1F5A63;', SERIF, IVORY, e(str(num)), CAPS, MINT, e(lab)))
    return (band_open(EARTH, '0 %dpx' % SIDE)
            + '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #1F5A63;border-bottom:1px solid #1F5A63"><tr>%s</tr></table>' % ''.join(cells)
            + BAND_CLOSE)


def is_money(fig):
    return bool(re.search(r'(US\$|\$|€|£|¥|₹|EUR |GBP |USD |\b(?:million|billion|bn|trn)\b)', str(fig or '')))


def kind_of(d):
    return (d.get('kicker') or '').split(' · ')[0].split(' &middot; ')[0].strip()


def day_month(iso):
    try:
        x = date.fromisoformat(str(iso)[:10])
    except ValueError:
        return ''
    return '%d %s %d' % (x.day, x.strftime('%b'), x.year)


# v4.13 (18 Dec 2026): Buttondown closed the newsletter's account after it "was reported for linking to malicious sites"
# (Preeti Sinha, President and CEO: "Wonder what malicious sites?"). The issue now links out only to trusted sources:
# development banks and finance institutions, governments and central banks, the UN family and major news agencies. A
# source anywhere else is named, without a link; the Deal Note on perfectnations.com keeps every source and its link.
# v4.15: the list of trusted sources is data/trusted-sources.json (tools/trusted_sources.py); see primary().


def primary(url):
    """v4.13: True when a link may leave perfectnations.com (a trusted source), else False. v4.14: never a blocked one.
    v4.15: the one rule, data/trusted-sources.json, read by tools/trusted_sources.py (the database keeps the same rule
    in public.is_trusted_url)."""
    u = str(url or '')
    if u.startswith('http://'):
        u = 'https://' + u[7:]
    return TS.trusted(u)


# v4.14 (19 Dec 2026): Preeti Sinha, President and CEO: "remove lesser know sites and any suspicious sites like Hurriyet
# news ... especially be careful of iran, lebanon Palestine and any nations under war or considered rogue nations".
# data/blocked-sources.json lists the domains Perfect Nations never uses (sanctioned or designated media, state media of
# Iran, Russia and North Korea, Hürriyet, and the lesser-known sites found in the deal data). In the issue a source is
# named only when it is trusted; a featured deal with no trusted source stops the build (check_sources).
def _blocked_domains():
    try:
        data = json.loads((ROOT / 'data/blocked-sources.json').read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return ()
    return tuple(sorted({d.lower() for g in data.get('groups', []) for d in g.get('domains', {})}))


BLOCKED = TS.BLOCKED


def blocked(url):
    return TS.blocked(url)


def trusted_sources(d):
    return [s for s in (d.get('sources') or []) if primary(s.get('url'))]


def add_sources(spec, by):
    """v4.14: "sources" in a spec adds a primary source found on the day to a Deal Note, ahead of its own:
    {"193": [{"label": "IDB Invest, ...", "url": "https://idbinvest.org/..."}]}."""
    for no, extra in (spec.get('sources') or {}).items():
        d = by.get(int(no))
        if d is not None:
            d['sources'] = list(extra) + [s for s in (d.get('sources') or []) if s.get('url') not in {x.get('url') for x in extra}]


def check_sources(nos, by, where='The issue'):
    bad = []
    for no in nos:
        d = by.get(int(no))
        if d is not None and not trusted_sources(d):
            bad.append('No. %d (%s; sources: %s)' % (int(no), d.get('nation', ''),
                       ', '.join(urlparse(s.get('url', '')).netloc for s in d.get('sources') or []) or 'none'))
    if bad:
        sys.exit('%s cites only trusted sources (v4.14). These Deal Notes have none: %s. Swap them for deals with a '
                 'trusted source, or add the institution\'s own release under "sources" in the spec.' % (where, '; '.join(bad)))


def source_line(d, colour=TD):
    nm, u = source(d)
    if not trusted_sources(d):
        return ('<p style="margin:12px 0 0;font-family:%s;font-size:13px;line-height:1.45;color:%s">Source: '
                '<a href="%s" style="color:%s">Deal Note No. %d</a></p>' % (SANS, colour, e(href(d)), colour, int(d['no'])))
    src = ('<a href="%s" style="color:%s">%s</a>' % (e(u), colour, e(nm))) if primary(u) else e(nm)
    return ('<p style="margin:12px 0 0;font-family:%s;font-size:13px;line-height:1.45;color:%s">Source: %s'
            ' &middot; <a href="%s" style="color:%s">Deal Note No. %d</a></p>' % (SANS, colour, src, e(href(d)), colour, int(d['no'])))


def figure_line(d, size=34, cls='pn-big'):
    """The figure large (deep gold when it is money, as its Deal Note gives it), then what it is."""
    fig = money(d.get('figure', ''))
    col = MONEY if is_money(fig) else EARTH
    return ('<p style="margin:10px 0 10px;font-family:%s;line-height:1.1"><span class="%s" style="font-family:%s;font-size:%dpx;font-weight:700;color:%s">%s</span>'
            '<span style="font-family:%s;font-size:14px;color:%s">&nbsp;&nbsp;%s</span></p>'
            % (SERIF, cls, SERIF, size, col, e(fig), SANS, TD, e(d.get('caption', ''))))


def wire_counts(data, year, by='type', top=8):
    """The Wire in numbers: the deals on the Perfect Nations(R) Wire in the year, counted by kind (or region). Counts,
    never sums of money."""
    rows = [x for x in data.get('wire') or [] if str(x.get('date', '')).startswith(str(year))]
    tally = {}
    for x in rows:
        k = (x.get(by) or 'Other').strip()
        tally[k] = tally.get(k, 0) + 1
    ranked = sorted(tally.items(), key=lambda kv: (-kv[1], kv[0]))
    head, rest = ranked[:top], ranked[top:]
    return len(rows), head, rest


def check_v4(spec, by):
    """v4.0: the new parts are drawn only from the Deal Notes: the Number must appear, as written, in its Deal Note; an
    explainer's steps are at most three, each with a head and 25 words or fewer (v4.8; were four and 35)."""
    nb = spec.get('number')
    if nb:
        if not nb.get('figure') or not nb.get('deal') or not nb.get('text'):
            sys.exit('The Number: figure, text and deal are needed.')
        d = by.get(int(nb['deal']))
        if not d:
            sys.exit('The Number: Deal Note %s is not on record.' % nb['deal'])
        blob = html.unescape(json.dumps(d, ensure_ascii=False))
        bare = lambda s: re.sub(r'[\s ]', '', str(s))
        if bare(nb['figure']) not in bare(blob) and bare(money(nb['figure'])) not in bare(blob):
            sys.exit('The Number: "%s" is not in Deal Note No. %s, as written.' % (nb['figure'], nb['deal']))
        if words(nb['text']) > 40:
            sys.exit('The Number: %d words; 40 at most.' % words(nb['text']))
    x = spec.get('explainer') or {}
    st = x.get('steps') or []
    if len(st) > 3:
        sys.exit('The Instrument, Explained: three steps at most.')
    for s in st:
        if not s.get('head') or not s.get('text') or words(s['text']) > 25:
            sys.exit('The Instrument, Explained: each step needs a head and 25 words or fewer.')


def analyses_out(spec, data):
    """v4.11: a Deal Note with an Analysis number ("an") goes in the Analysis section, never among the day's deals."""
    an_of = {int(x['no']): int(x['an']) for x in data['deals'] if x.get('no') is not None and x.get('an')}
    if spec.get('lead') is not None and int(spec['lead']) in an_of:
        sys.exit('The lead: Deal Note No. %s is Perfect Nations Analysis No. %d, not a new deal; lead with a deal of the day.'
                 % (spec['lead'], an_of[int(spec['lead'])]))
    moved = [int(n) for n in spec.get('wire', []) if int(n) in an_of]
    if moved:
        spec['wire'] = [n for n in spec.get('wire', []) if int(n) not in an_of]
        spec['_analyses'] = moved
        if not spec.get('analysis'):
            spec['analysis'] = an_of[moved[0]]
        print('v4.11: Deal Note No. %s %s Perfect Nations Analysis, so out of the Wire%s.'
              % (', '.join(str(n) for n in moved), 'is a' if len(moved) == 1 else 'are',
                 '; Analysis No. %s leads the Analysis section' % spec['analysis']))
    return spec


def body(spec, map_src=None, globe_src=None):
    data = json.loads((ROOT / 'data/state-of-nations.json').read_text(encoding='utf-8'))
    spec = analyses_out(spec, data)
    check_lead(spec, data)
    check_spec(spec)
    by = {int(x['no']): x for x in data['deals'] if x.get('no') is not None}
    add_sources(spec, by)
    # v4.15: a held (untrusted) source's name is taken out of a Deal Note's text, not only its source line
    by = {k: TS.scrub_note(v) for k, v in by.items()}
    an = {int(x['an']): TS.scrub_note(x) for x in data['deals'] if x.get('an')}
    check_v4(spec, by)
    day = long_date(spec['date'])
    d0 = date.fromisoformat(spec['date'])
    issue = int(spec.get('issue', 1))
    lead = by[int(spec['lead'])]
    wire = [by[int(n)] for n in spec.get('wire', [])]
    where = lambda d: (spec.get('where') or {}).get(str(d['no'])) or d.get('nation') or ''
    nations = []
    for d in [lead] + wire:
        for n in where(d).split(', '):
            if n and n not in nations:
                nations.append(n)
    know = max(0, min(int(spec.get('know', 3)), len(wire)))
    cards, rest = wire[:know], wire[know:]
    year_count, chart_rows, chart_rest = wire_counts(data, d0.year, spec.get('chart_by', 'type'))

    B = []
    if spec.get('contacts_line'):
        B.append(band_open(PAPER, '10px %dpx' % SIDE)
                 + '<p style="margin:0;text-align:center;font-family:%s;font-size:12px;line-height:1.5;color:%s">%s</p>'
                 % (SANS, TD, e(spec['contacts_line'])) + BAND_CLOSE)

    # ---- the masthead (v4.5): the vintage masthead on the State of Nations newsprint, as on the page ------------------
    # the Founder, 9 Dec 2026: "I would like the newsletter heading to have the old vintage masthead. The green is too dark
    # to start." The cartouche ears of v2.3 either side of the seal, the serif nameplate in ink, the motto, the dateline
    # between a rule and a double rule, then the map (drawn on newsprint), the headline, the intro and the three counts.
    op = oped(d0) if spec.get('oped', True) else None
    extra = []
    if spec.get('analysis'):
        extra.append('an Analysis')
    if op and op['new']:
        extra.append('a Perfect Nations Op-Ed')
    if spec.get('portrait'):
        extra.append('a Nation Portrait')
    tail = (extra[0] if len(extra) == 1 else ', '.join(extra[:-1]) + ' and ' + extra[-1]) if extra else ''
    edition = '%d deal%s for %d nation%s%s' % (len(wire) + 1, '' if not wire else 's', len(nations), '' if len(nations) == 1 else 's', (', ' + tail) if tail else '')

    # v5.0: the hero on deep Earthrise and the strip of counts (the vintage masthead, laurels and map card are retired)
    head = spec.get('headline') or 'What moved in development finance today'
    pic = globe_src or map_src
    alt = ('The globe, turning, with the %s nations of today&#8217;s deals lit' if globe_src else
           'A map of the world with the %s nations of today&#8217;s deals marked') % NUMBER.get(len(nations), str(len(nations)))
    B.append(hero(d0, 'The Daily Briefing &nbsp;&middot;&nbsp; No. %d' % issue, e(edition[0].upper() + edition[1:]), head, spec['intro'], pic, alt))
    B.append(stat_strip([(len(wire) + 1, 'deals today'), (len(nations), 'nations' if len(nations) != 1 else 'nation'),
                         (year_count, 'on the Wire in %d' % d0.year)]))
    B.append(band_open(PAPER, '0 %dpx 30px' % SIDE))

    n = 0
    # ---- I. the deal of the day: the feature card -------------------------------------------------------------------
    n += 1
    B.append(SPACER)
    B.append(eyebrow(n, 'The Deal of the Day'))
    # v4.0: no picture of the deal (the Founder, 8 Dec 2026: "don't add images in the newsletter", choosing the Deal of the
    # Day picture); "lead_picture" in a spec is ignored, so no Canva picture is made for the issue
    pic = {}
    inner = []
    if pic.get('url'):
        inner.append('<a href="%s"><img src="%s" width="574" alt="%s" style="display:block;width:100%%;height:auto;border:0"></a>'
                     % (e(href(lead)), e(pic['url']), e(pic.get('alt') or lead['title'])))
    cap = (pic.get('caption') or pic.get('alt') or '').rstrip('. ')
    body_ = ['<p style="margin:0 0 10px">%s&nbsp;&nbsp;<span style="font-family:%s;font-size:13px;color:%s">%s &middot; %s</span></p>'
             % (pill(kind_of(lead)), SANS, TD, e(where(lead)), e(day_month(lead.get('date'))))]
    body_.append('<p class="pn-h2" style="margin:0;font-family:%s;font-size:24px;line-height:1.15;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                 % (SERIF, INK, e(href(lead)), INK, e(lead['title'])))
    body_.append(figure_line(lead, 42))
    body_.append('<p style="margin:0;font-family:%s;font-size:16px;line-height:1.6;color:%s">%s</p>' % (SERIF, INK, e(lead['standfirst'])))
    if lead.get('view'):
        body_.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0 0;background:%s"><tr><td style="padding:14px 16px">'
                     '<p style="margin:0 0 6px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">The Perfect Nations view</p>'
                     '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;font-style:italic;color:%s">%s</p></td></tr></table>'
                     % (EARTH, CAPS, GOLD, SERIF, IVORY, e(lead['view'])))
    body_.append(button('Read the Deal Note', href(lead), 'gold'))
    body_.append(source_line(lead))
    body_.append(banks_line(lead, data, spec, 14))
    if pic.get('url') and cap:
        body_.append('<p style="margin:8px 0 0;font-family:%s;font-size:11px;font-style:italic;color:%s">Picture: %s. Illustration, Perfect Nations.</p>' % (SERIF, TD, e(cap)))
    B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background:%s;border:1px solid %s;border-top:5px solid %s">'
             '<tr><td style="line-height:0">%s</td></tr><tr><td class="pn-card" style="padding:16px 16px 18px">%s</td></tr></table>'
             % (CARD, HAIR, EARTH, ''.join(inner), ''.join(body_)))

    # ---- II. deals to know: the Brief's cards, a coloured rule down the left of each ------------------------------
    if cards:
        n += 1
        B.append(double_rule())
        B.append(eyebrow(n, 'Deals to know'))
        B.append(h2('%s more to know today' % NUMBER.get(len(cards), str(len(cards))).capitalize()))
        tones = [(EARTH, EARTH, TINT, 'earth'), (BLUE, BLUE, '#E2ECF3', 'gold'), (EARTH_MID, EARTH_MID, TINT, 'earth')]
        for i, d in enumerate(cards):
            bar, fg, bg, bt = tones[i % 3]
            c = ['<p style="margin:0 0 10px">%s&nbsp;&nbsp;<span style="font-family:%s;font-size:13px;color:%s">%s &middot; %s</span></p>'
                 % (pill(kind_of(d), fg, bg), SANS, TD, e(where(d)), e(day_month(d.get('date'))))]
            c.append('<p class="pn-h3" style="margin:0;font-family:%s;font-size:20px;line-height:1.25;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                     % (SERIF, INK, e(href(d)), INK, e(d['title'])))
            c.append(figure_line(d, 28, 'pn-mid'))
            c.append('<p style="margin:0;font-family:%s;font-size:15px;line-height:1.6;color:%s">%s</p>' % (SERIF, TM, e(d['standfirst'])))
            c.append(button('Read the Deal Note', href(d), bt))
            c.append(source_line(d))
            c.append(banks_line(d, data, spec))
            B.append(card(''.join(c), bar))

    # ---- III. the rest of the Perfect Nations(R) Wire: the newspaper's columns -----------------------------------------
    if rest:
        n += 1
        B.append(double_rule())
        B.append(eyebrow(n, 'The Perfect Nations&#174; Wire'))
        B.append(h2('%s more financings, nation by nation' % NUMBER.get(len(rest), str(len(rest))).capitalize()))
        rows = []
        for i, d in enumerate(rest):
            nm, u = source(d)
            place = '<br>'.join(e(x) for x in where(d).split(', '))
            line = '' if i == len(rest) - 1 else 'border-bottom:1px solid %s;' % HAIR
            rows.append('<tr><td class="pn-nat" width="96" valign="top" style="width:96px;padding:12px 10px 12px 0;%sfont-family:%s;font-size:15px;line-height:1.2;font-weight:700;color:%s">%s</td>'
                        '<td valign="top" style="padding:12px 0 12px 12px;%sborder-left:1px solid %s">'
                        '<p style="margin:0 0 3px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">'
                        '<span style="font-family:%s;font-size:15px;letter-spacing:0;text-transform:none;color:%s">%s</span> &nbsp;&middot;&nbsp; %s</p>'
                        '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.35;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                        '<p style="margin:4px 0 0;font-family:%s;font-size:12px;line-height:1.45;color:%s">Source: %s &middot; '
                        '<a href="%s" style="color:%s;font-weight:700;text-decoration:none">Deal Note &rarr;</a></p>%s</td></tr>'
                        % (line, SERIF, EARTH, place, line, HAIR, CAPS, BLUE, SERIF,
                           MONEY if is_money(d.get('figure')) else EARTH, e(money(d.get('figure', ''))), e(kind_of(d)),
                           SERIF, INK, e(href(d)), INK, e(d['title']), SANS, TD, ('<a href="%s" style="color:%s">%s</a>' % (e(u), TD, e(nm))) if primary(u) else e(nm), e(href(d)), EARTH, banks_line(d, data, spec, 13)))
        B.append(card(tbl('', ''.join(rows)), pad='6px 16px'))

    # ---- v4.8: the Analysis, in Earthrise, directly after the Wire (as Perfect Nations Analysis on State of Nations) -----
    if spec.get('analysis'):
        n += 1
        a = an[int(spec['analysis'])]
        c = [eyebrow(n, 'Perfect Nations Analysis', IVORY, GOLD, GOLD),
             '<p style="margin:0 0 8px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#BFD6D1">Analysis No. %d &middot; %s</p>'
             % (CAPS, int(a['an']), e(a.get('nation', ''))),
             '<p class="pn-h2" style="margin:0 0 10px;font-family:%s;font-size:23px;line-height:1.18;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
             % (SERIF, IVORY, e(href(a)), IVORY, e(a['title'])),
             '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.6;color:#DCE7E4">%s</p>' % (SERIF, e(a['standfirst']))]
        if a.get('kick'):
            c.append('<p style="margin:16px 0 0;padding:12px 0 0;border-top:1px solid #2F6670;font-family:%s;font-size:19px;line-height:1.35;font-style:italic;color:%s">'
                     '&ldquo;%s&rdquo;</p>' % (SERIF, GOLD, e(a['kick'].rstrip('.')) + '.'))
        c.append(button('Read the Analysis', href(a), 'gold'))
        B.append(double_rule())
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background:%s;border:1px solid %s;border-top:4px solid %s">'
                 '<tr><td class="pn-card" style="padding:22px 24px">%s</td></tr></table>' % (EARTH, EARTH_DEEP, GOLD, ''.join(c)))

    # ---- v4.9: the Founder's Op-Eds, the latest six, under the homepage's ink nameplate -----------------------------
    if op:
        n += 1
        NP, INK2, INK3, TC = '#F3EBD8', '#2E2A22', '#6B6250', '#8A3A22'
        cap = 'margin:0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#D6CDB8' % CAPS
        mast = ('<tr><td align="center" style="background:%s;padding:9px 14px 10px">'
                '<p style="%s"><span style="color:%s">%s</span> &middot; The opinion page</p>'
                '<p style="margin:3px 0;font-family:%s;font-size:24px;line-height:1.1;font-weight:700;color:%s">&#9671;&nbsp; Perfect Nations Op-Eds &nbsp;&#9671;</p>'
                '<p style="%s">Every week &middot; free to read</p>'
                '</td></tr>' % (INK, cap, GOLD, numeral(n), SERIF, IVORY, cap))
        c = []  # v4.9: no lead line under the nameplate (Preeti Sinha, 14 Dec 2026: "Remove views from founder")
        eye = ('<p style="margin:0;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">%s'
               'No. %d <span style="color:%s">&middot; %s</span></p>')
        for i, x in enumerate(op['eds']):
            if i == 0:
                tag = '<span style="background:%s;color:%s;padding:1px 5px">Latest</span>&nbsp; ' % (TC, NP)
                c.append(eye % (CAPS, TC, tag, x['no'], INK3, e(x['date'])))
                c.append('<p class="pn-h2" style="margin:6px 0 0;font-family:%s;font-size:26px;line-height:1.08;font-weight:700"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                         % (SERIF, e(x['url']), INK, e(x['title'])))
                if x['stand']:
                    c.append('<p style="margin:8px 0 0;font-family:%s;font-size:16px;line-height:1.42;font-style:italic;color:%s">%s</p>' % (SERIF, INK2, e(x['stand'])))
                c.append('<p style="margin:10px 0 0;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">'
                         '<span style="color:%s">&#9670;</span>&nbsp; %s &nbsp;<span style="font-size:11px;letter-spacing:.08em;color:%s">%s</span></p>'
                         % (CAPS, INK, TC, e(x['name']), INK3, e(x['role'])))
                c.append('<p style="margin:10px 0 0"><a href="%s" style="font-family:%s;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:%s;text-decoration:none">Read the Op-Ed &rarr;</a></p>'
                         % (e(x['url']), CAPS, INK))
            else:
                c.append('<div style="margin:12px 0 0;padding:10px 0 0;border-top:%s">' % ('3px double ' + INK if i == 1 else '1px solid #C9BFA9'))
                c.append(eye % (CAPS, TC, '', x['no'], INK3, e(x['date'])))
                c.append('<p style="margin:4px 0 0;font-family:%s;font-size:18px;line-height:1.2;font-weight:700"><a href="%s" style="color:%s;text-decoration:none">%s</a></p></div>'
                         % (SERIF, e(x['url']), INK, e(x['title'])))
        act = ('display:inline-block;margin:0 8px 8px 0;padding:11px 16px;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.14em;'
               'text-transform:uppercase;text-decoration:none;color:%s;' % (CAPS, INK))
        c.append('<div style="clear:both;margin:14px 0 0;border-top:1px solid %s;font-size:0;line-height:0">&nbsp;</div>' % INK)
        c.append('<p style="margin:14px 0 0;line-height:1">'
                 '<a href="%s" style="%sbackground:%s;border:1px solid %s">All Op-Eds &rarr;</a>'
                 '<a href="%s" style="%sborder:1px solid %s">Write an op-ed</a></p>'
                 % (e(SITE + '/op-eds/'), act, GOLD, GOLD, e(SITE + '/contact/?about=op-ed'), act, INK))
        B.append(double_rule())
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background:%s;border:1px solid %s"><tr><td style="padding:5px">'
                 '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid %s;background:%s">%s'
                 '<tr><td class="pn-card" style="padding:16px 20px 18px">%s</td></tr></table></td></tr></table>'
                 % (NP, INK, INK, NP, mast, ''.join(c)))

    # ---- IV. the instrument, explained: the Brief's deal explainer, in numbered steps -----------------------------------
    x = spec.get('explainer')
    if x:
        n += 1
        seen = by.get(int(x['deal'])) if x.get('deal') else None
        B.append(double_rule())
        c = [eyebrow(n, 'The Instrument, Explained', EARTH, MONEY, EARTH),
             '<p class="pn-h3" style="margin:0 0 8px;font-family:%s;font-size:22px;line-height:1.15;font-weight:700;color:%s">%s</p>' % (SERIF, INK, e(x['term']))]
        c.append('<p style="margin:0;font-family:%s;font-size:15px;line-height:1.5;color:%s">%s</p>' % (SERIF, INK, e(x['text'])))
        for i, s in enumerate(x.get('steps') or []):
            c.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 0"><tr>'
                     '<td width="34" valign="top" style="width:34px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
                     '<td align="center" valign="middle" width="24" height="24" style="width:24px;height:24px;background:%s;border-radius:50%%;font-family:%s;font-size:13px;font-weight:700;color:%s">%d</td>'
                     '</tr></table></td><td valign="top"><p style="margin:1px 0 1px;font-family:%s;font-size:15px;line-height:1.3;font-weight:700;color:%s">%s</p>'
                     '<p style="margin:0;font-family:%s;font-size:14px;line-height:1.45;color:%s">%s</p></td></tr></table>'
                     % (EARTH if i else BLUE, SANS, IVORY, i + 1, SANS, INK, e(s['head']), SERIF, TM, e(s['text'])))
        if seen:
            c.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 0;background:%s;border:1px solid %s"><tr><td style="padding:8px 12px">'
                     '<p style="margin:0;font-family:%s;font-size:14px;line-height:1.45;color:%s"><strong style="font-family:%s;color:%s">Seen today.</strong> '
                     '<a href="%s" style="color:%s">%s</a></p></td></tr></table>'
                     % (CARD, HAIR, SERIF, INK, SANS, EARTH, e(href(seen)), INK, e(seen['title'])))
        B.append(card(''.join(c), bg=TINT, border='#C9DAD5', pad='16px 18px'))

    # ---- V. the number of the day: one figure from one Deal Note, gold only when it is money ----------------------------
    nb = spec.get('number')
    if nb:
        n += 1
        d = by[int(nb['deal'])]
        nm, u = source(d)
        gold = is_money(nb['figure'])
        bg, fg, sub, lab = (GOLD, INK, '#3A2F12', '#5A430C') if gold else (EARTH, IVORY, '#DCE7E4', '#CFE0DC')
        B.append(double_rule())
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background:%s;border:1px solid %s"><tr><td class="pn-card" style="padding:22px 24px 24px">'
                 '<p style="margin:0 0 6px;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">%s &middot; The Number</p>'
                 '<p class="pn-num" style="margin:0;font-family:%s;font-size:52px;line-height:1;font-weight:700;letter-spacing:-1px;color:%s">%s</p>'
                 '<p style="margin:12px 0 0;font-family:%s;font-size:17px;line-height:1.55;color:%s">%s</p>'
                 '<p style="margin:10px 0 0;font-family:%s;font-size:13px;color:%s">Source: %s &middot; <a href="%s" style="color:%s">Deal Note No. %d</a></p>'
                 '</td></tr></table>'
                 % (bg, MONEY if gold else EARTH_DEEP, CAPS, lab, numeral(n), SERIF, fg, e(money(nb['figure'])), SERIF, sub, e(nb['text']),
                    SANS, sub, ('<a href="%s" style="color:%s">%s</a>' % (e(u), sub, e(nm))) if primary(u) else e(nm), e(href(d)), sub, int(d['no'])))

    # ---- VI. the Wire in numbers: the Brief's chart, counts of deals by kind, never sums of money ---------------------
    if chart_rows and spec.get('chart', True):
        n += 1
        top = chart_rows[0][1]
        shades = [EARTH, BLUE, EARTH_MID]
        rows = []
        for i, (k, v) in enumerate(chart_rows):
            w = max(4, int(round(100.0 * v / top)))
            col = shades[i % 3]
            rows.append('<tr><td class="pn-cl" width="128" valign="middle" style="width:128px;padding:5px 10px 5px 0;font-family:%s;font-size:12px;line-height:1.25;font-weight:700;color:%s">%s</td>'
                        '<td valign="middle" style="padding:5px 0"><table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"><tr>'
                        '<td width="%d%%" style="width:%d%%;background:%s;height:14px;font-size:0;line-height:0">&nbsp;</td>'
                        '<td style="padding:0 0 0 8px;white-space:nowrap;font-family:%s;font-size:14px;font-weight:700;color:%s">%d</td>%s</tr></table></td></tr>'
                        % (SANS, INK, e(k), min(w, 88), min(w, 88), col, SANS, col, v,
                           '<td width="%d%%" style="width:%d%%"></td>' % (100 - min(w, 88), 100 - min(w, 88)) if w < 88 else ''))
        if chart_rest:
            v = sum(c for _, c in chart_rest)
            lo, hi = min(c for _, c in chart_rest), max(c for _, c in chart_rest)
            w = max(4, int(round(100.0 * v / top)))
            rows.append('<tr><td class="pn-cl" valign="middle" style="padding:5px 10px 5px 0;font-family:%s;font-size:13px;line-height:1.25;font-weight:700;color:%s">%s other kinds, %s</td>'
                        '<td valign="middle" style="padding:5px 0"><table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"><tr>'
                        '<td width="%d%%" style="width:%d%%;background:%s;height:14px;font-size:0;line-height:0">&nbsp;</td>'
                        '<td style="padding:0 0 0 8px;white-space:nowrap;font-family:%s;font-size:14px;font-weight:700;color:%s">%d</td>%s</tr></table></td></tr>'
                        % (SANS, INK, NUMBER.get(len(chart_rest), str(len(chart_rest))).capitalize(),
                           ('one to %s deals each' % NUMBER.get(hi, str(hi))) if lo == 1 and hi > 1 else ('%s deal%s each' % (NUMBER.get(hi, str(hi)), '' if hi == 1 else 's')),
                           min(w, 88), min(w, 88), MUTE, SANS, TD, v,
                           '<td width="%d%%" style="width:%d%%"></td>' % (100 - min(w, 88), 100 - min(w, 88)) if w < 88 else ''))
        by_what = 'region' if spec.get('chart_by') == 'region' else 'kind'
        c = [eyebrow(n, 'The Wire in Numbers'),
             h2('The Wire in %d: %d deals, by %s' % (d0.year, year_count, by_what)),
             tbl('', ''.join(rows)),
             '<p style="margin:14px 0 0;font-family:%s;font-size:12px;line-height:1.5;color:%s">A count of deals, not of money. Perfect Nations never adds deal sizes '
             'together, because they mix currencies and meanings. <a href="%s" style="color:%s">See every deal on the Wire</a>.</p>' % (SANS, TD, e(SON), TD)]
        B.append(double_rule())
        B.append(card(''.join(c), pad='22px 24px'))

    # ---- VII. coming up: dated development and ESG events, each with its source ---------------------------------------
    cs = sorted((c for c in spec.get('coming') or [] if c['date'] > spec['date']), key=lambda c: c['date'])[:6]
    if cs:
        n += 1
        rows = []
        for i, c in enumerate(cs):
            dd = date.fromisoformat(c['date'])
            line = '' if i == len(cs) - 1 else 'border-bottom:1px solid %s;' % HAIR
            rows.append('<tr><td width="58" valign="top" style="width:58px;padding:12px 10px 12px 0;%stext-align:center">'
                        '<p style="margin:0;font-family:%s;font-size:26px;line-height:1;font-weight:700;color:%s">%d</p>'
                        '<p style="margin:3px 0 0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">%s</p></td>'
                        '<td valign="top" style="padding:12px 0 12px 12px;%sborder-left:1px solid %s">'
                        '<p style="margin:0 0 3px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">%s</p>'
                        '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.45;color:%s">%s</p>'
                        '<p style="margin:3px 0 0;font-family:%s;font-size:12px;color:%s">Source: %s</p></td></tr>'
                        % (line, SERIF, EARTH, dd.day, CAPS, BLUE, dd.strftime('%b %Y') if dd.year != d0.year else dd.strftime('%b'),
                           line, HAIR, CAPS, BLUE, e(c.get('nation', '')) + ((' &middot; <span style="color:%s">%s</span>' % (EARTH, e(c['kind']))) if c.get('kind') else ''),
                           SERIF, INK, e(c['what']), SANS, TD, ('<a href="%s" style="color:%s">%s</a>' % (e(c['url']), TD, e(c.get('source') or name(urlparse(c['url']).netloc)))) if primary(c['url']) else 'Perfect Nations'))
        B.append(double_rule())
        B.append(card(eyebrow(n, 'Coming Up') + h2('On the calendar for development finance') + tbl('', ''.join(rows)), pad='22px 24px 10px'))

    # ---- VIII. the quiz ----------------------------------------------------------------------------------------------
    q = spec.get('quiz')
    if q:
        n += 1
        opts = ''.join('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 4px;border:1px solid %s;background:%s"><tr>'
                       '<td width="30" align="center" valign="middle" style="width:30px;vertical-align:middle;background:%s;font-family:%s;font-size:13px;font-weight:700;color:%s;padding:6px 0">%s</td>'
                       '<td valign="middle" style="vertical-align:middle;padding:6px 10px;font-family:%s;font-size:15px;line-height:1.3;color:%s">%s</td></tr></table>'
                       % (HAIR, CARD, EARTH, CAPS, IVORY, 'ABCD'[i], SERIF, INK, e(o)) for i, o in enumerate(q['options']))
        B.append(double_rule())
        B.append(card(eyebrow(n, 'The Quiz') + '<p class="pn-qz" style="margin:0 0 10px;font-family:%s;font-size:16px;line-height:1.35;font-weight:700;color:%s">%s</p>%s'
                      '<p style="margin:8px 0 0;font-family:%s;font-size:12px;font-style:italic;color:%s">The answer is at the foot of this edition.</p>'
                      % (SERIF, INK, e(q['q']), opts, SERIF, TD), EARTH, pad='16px 16px'))

    # ---- X. the nation portrait, framed ----------------------------------------------------------------------------
    if spec.get('portrait'):
        n += 1
        slug = spec['portrait']
        p = json.loads((ROOT / ('tools/nation/%s.json' % slug)).read_text(encoding='utf-8'))
        bp = next((x for x in json.loads((ROOT / 'data/blueprints.json').read_text(encoding='utf-8'))['open'] if x['slug'] == slug), None)
        port = p['portrait']
        line = html.unescape(port.get('line', ''))
        burl = bp['url'] if bp else SITE
        B.append(double_rule())
        B.append(eyebrow(n, 'The Nation Portrait'))
        # v4.2: a smaller plate, 320 px at most and centred (the Founder, 8 Dec 2026: "Can you make the size of the nation's
        # portrait smaller."); set by width and max-width, so it holds in mail apps that ignore style blocks
        B.append('<table role="presentation" align="center" width="320" cellpadding="0" cellspacing="0" border="0" style="width:100%%;max-width:320px;margin:0 auto;background:%s"><tr><td style="padding:10px">'
                 '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="border:2px solid %s"><tr><td style="padding:8px;line-height:0">'
                 '<a href="%s"><img src="%s" width="276" alt="%s" style="display:block;width:100%%;max-width:276px;height:auto;border:0"></a></td></tr></table></td></tr></table>'
                 % (EARTH, FILLET, e(burl), e(port['image']), e(html.unescape(port.get('alt', '')))))
        B.append('<p style="margin:14px 0 0;text-align:center;font-family:%s;font-size:22px;font-weight:700;color:%s">%s</p>'
                 '<p style="margin:2px 0 0;text-align:center;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">Nation Portrait &middot; Art of Nations</p>'
                 '<p style="margin:10px 0 0;text-align:center;font-family:%s;font-size:16px;line-height:1.55;font-style:italic;color:%s">%s</p>'
                 % (SERIF, INK, e(html.unescape(port['title'])), CAPS, TD, SERIF, TM, e(line)))
        if spec.get('portrait_note'):
            B.append('<p style="margin:10px 0 0;text-align:center;font-family:%s;font-size:15px;line-height:1.5;color:%s">%s</p>' % (SERIF, INK, e(spec['portrait_note'])))
        B.append('<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto"><tr><td>%s</td></tr></table>'
                 % button('See the %s blueprint' % p.get('name', slug.title()), burl, 'earth'))

    # ---- the closing panel: Earthrise, as the Brief closes -------------------------------------------------------------
    B.append(BAND_CLOSE + band_open(NIGHT, '0', 'pn-x')  # v5.0: NIGHT (was Earthrise)
            
             + '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" class="pn-in" style="padding:24px %dpx 24px;text-align:center">'
             '<p class="pn-h2" style="margin:0 0 8px;font-family:%s;font-size:24px;line-height:1.2;font-weight:700;color:%s">Explore all %d deals on the Wire</p>'
             '<p style="margin:0 auto;max-width:460px;font-family:%s;font-size:16px;line-height:1.55;color:#DCE7E4">Search by nation, region and instrument. Every figure is linked to its source and date.</p>'
             '<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto"><tr><td>%s</td></tr></table>'
             '<p style="margin:18px 0 0;font-family:%s;font-size:15px;line-height:1.5;color:#DCE7E4">Know a deal we have missed? <a href="%s/contact/" style="color:%s;font-weight:700">Write to us</a>.</p>'
             '<p style="margin:6px 0 0;font-family:%s;font-size:15px;font-style:italic;color:#CFE0DC">State of Nations, Perfect Nations</p>'
             '%s</td></tr></table>%s'
             % (SIDE, SERIF, IVORY, len(data.get('wire') or []), SERIF, button('Open State of Nations', SON, 'gold'), SERIF, SITE, GOLD, SERIF,
                '', BAND_CLOSE))

    # the foot (v4.17): the quiz answer, then the colophon strip (Forwarded to you? Subscribe free, the copyright, the
    # postal line), on the ivory band, tight above and below
    B.append(band_open(PAPER, '12px %dpx 14px' % SIDE))
    if q:
        qi = q['options'].index(q['answer'])
        B.append('<p style="margin:0 0 12px;padding:0 0 10px;border-bottom:1px solid %s;text-align:center;font-family:%s;font-size:15px;line-height:1.5;color:%s">'
                 '<span style="font-family:%s;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">Today&#8217;s answer</span> &nbsp;'
                 '<strong>%s, %s.</strong> %s <a href="%s" style="color:%s;font-weight:700">Deal Note &rarr;</a></p>'
                 % (HAIR, SERIF, INK, CAPS, BLUE, 'ABCD'[qi], e(q['answer']), e(q.get('say', '')), e(href(by[int(q['deal'])])), EARTH))
    B.append(colophon(d0.year, spec.get('postal')))
    B.append(BAND_CLOSE)

    # the reading time, from the words of the sheet at 230 words a minute
    text = html.unescape(re.sub(r'<[^>]+>', ' ', ''.join(B)))
    mins = max(1, int(round(words(text) / 230.0)))
    B = [b.replace('<!--READ-->', 'A %s-minute read' % NUMBER.get(mins, str(mins))) for b in B]
    title = 'State of Nations · %s' % day
    meta = {'title': title, 'subject': spec.get('subject') or title, 'excerpt': ascii_only(spec.get('preheader') or spec['intro']), 'date': spec['date'], 'issue': issue,
            'version': '5.1', 'oped': (op or {}).get('no'), 'lead': int(spec['lead']), 'wire': [int(x) for x in spec.get('wire', [])], 'analysis': spec.get('analysis'),
            'portrait': spec.get('portrait'), 'nations': nations, 'explainer': (spec.get('explainer') or {}).get('term'),
            'number': spec.get('number'), 'coming': spec.get('coming') or [], 'quiz': spec.get('quiz'), 'map': map_src, 'globe': globe_src, 'minutes': mins}
    return ''.join(B), meta, lead


def sturdy(sheet):
    """v4.0: markup that a newsletter service's own template cannot restyle. Buttondown's default template inlines its
    CSS over the issue's (paragraphs reset to 16 px with 16 px margins, links turned its accent blue; first preview,
    8 Dec 2026), so every paragraph becomes a div, and the text of every link sits in a span that carries the link's
    own colour. Nothing changes in how the issue looks anywhere else."""
    sheet = re.sub(r'<p(?=[\s>])', '<div', sheet).replace('</p>', '</div>')

    def keep(m):
        attrs, inner = m.group(1), m.group(2)
        c = re.search(r'(?:^|;|")\s*color:\s*(#[0-9A-Fa-f]{3,8})', attrs)
        if not c or '<img' in inner or '<span style="color:' in inner[:30]:
            return m.group(0)
        return '<a %s><span style="color:%s">%s</span></a>' % (attrs, c.group(1), inner)
    return re.sub(r'<a ([^>]*)>(.*?)</a>', keep, sheet, flags=re.S)


# v4.1: Buttondown's default template (Free plan) puts 20 px of padding round the page, a 600 px white box with 20 px of
# its own padding, its title block and a "Did someone forward you this?" line round the issue. Inside @media screen the
# rules stay a style block (Buttondown inlines plain rules but keeps media blocks), and with !important they win over the
# template's inline styles in every mail app that reads style blocks (its icon, title block and forward line are hidden;
# the issue carries its own logo and "Forwarded to you?" line). Buttondown's unsubscribe and "Powered by Buttondown" lines
# stay, centred under the issue, on the template's light grey (#fafafa, set inline with !important on the body, so it
# cannot be changed).
BUTTONDOWN_FIT = ('@media screen{body{padding:0!important;margin:0!important}.email-body{padding:0!important;margin:0!important;max-width:none!important}'
                  '.newsletter-icon,.newsletter-masthead,.email-preamble{display:none!important}'
                  '.email-container{width:100%!important;max-width:none!important;padding:0!important;border:0!important;border-radius:0!important;'
                  'background:transparent!important;background-color:transparent!important;border-style:none!important;border-width:0!important;box-shadow:none!important}'
                  '.email-actions--unsubscribe,.powered-by,.social-links{max-width:none!important;padding:0 20px!important;text-align:center!important}}')
# v4.2: the Founder's mail apps (8 Dec 2026, phone and laptop) ignore style blocks, so the same rules also go in as plain
# rules: Buttondown's CSS inliner writes plain rules into the style attributes of the elements they match, its own
# template's included, and an inline !important wins in every mail app.
# Sample 5 (8 Dec 2026) came back full width with the title block hidden; the template then re-added a 1 px grey
# border and a white ground by longhand properties, so the rule names those longhands too.
# v4.3: Sample 6 on the Founder's phone (8 Dec 2026) still showed 20 px strips at the sides: her mail app puts the
# message in a wrapper of its own, gives that wrapper Buttondown's rule body{padding:20px} and drops the email's
# own body styles. A plain body{padding:0!important} rule, which stays in the issue's style block, cancels it.
BUTTONDOWN_INLINE = BUTTONDOWN_FIT[len('@media screen{'):-1]
PHONE = ('@media (max-width:620px){.pn-wrap{width:100%!important}.pn-in{padding-left:12px!important;padding-right:12px!important}'
         '.pn-card{padding:16px 16px 18px!important}.pn-flag{font-size:38px!important;letter-spacing:-.5px!important}.pn-h1{font-size:25px!important}'
         '.pn-h2{font-size:22px!important}.pn-h3{font-size:19px!important}.pn-big{font-size:32px!important}.pn-mid{font-size:26px!important}'
         '.pn-num{font-size:46px!important}.pn-tn{font-size:26px!important}.pn-tl{font-size:10px!important;letter-spacing:.08em!important}'
         '.pn-nat{width:84px!important;font-size:14px!important;padding-right:8px!important}.pn-cl{width:118px!important;font-size:12px!important}'
         '.pn-date{font-size:11px!important;letter-spacing:.1em!important}.pn-qz{font-size:16px!important}}')


def build(spec, map_src=None, globe_src=None):
    sheet, meta, lead = body(spec, map_src, globe_src)
    sheet = sturdy(sheet)
    email = ('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
             '<meta name="color-scheme" content="light"><title>%s</title>'
             '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&display=swap" rel="stylesheet">'
             '<style>%s%s%s</style></head>'
             '<body style="margin:0;padding:0;background:%s">'
             '<div style="display:none;max-height:0;overflow:hidden">%s</div><!--APPROVAL-->%s</body></html>'
             % (e(meta['title']), BUTTONDOWN_INLINE, BUTTONDOWN_FIT, PHONE, PAPER, e(spec.get('preheader') or lead['standfirst'][:180]), sheet))
    post = '<!-- wp:html -->\n%s\n<!-- /wp:html -->' % compact(sheet)
    return email, post, meta


# v4.12 (18 Dec 2026): the newsletter moved from Buttondown to Jetpack (Preeti Sinha, President and CEO: "Switch
# newsletter to jetpack thanks"). Jetpack emails the post, and the WordPress connection takes a post body of at most
# 64 KB, so post.html is written compact: no class attributes (they serve only the phone rules of email.html's style
# block, which a post does not carry), no border="0" (a table has no border by default), and shorter font stacks.
POST_LIMIT = 65000


CARD_PAD = '16px 14px 18px'  # v4.16: a card's padding in post.html, the phone rule of email.html (.pn-card) written in


def tighten(sheet):
    """v4.16: Jetpack's email carries no style block, so the phone rule for cards is written into each card (class pn-card):
    narrower padding, so the text runs wider in Jetpack's frame on a phone."""
    return re.sub(r'(<td[^>]*\bclass="pn-card"[^>]*\bstyle="[^"]*?)\bpadding:[^;"]*', r'\g<1>padding:' + CARD_PAD, sheet)


def compact(sheet):
    t = re.sub(r'\s+class="[^"]*"', '', tighten(sheet))
    t = t.replace(' border="0"', '')
    t = t.replace("font-family:Georgia,'Times New Roman',serif", 'font-family:Georgia,serif')
    t = t.replace("font-family:'Helvetica Neue',Helvetica,Arial,sans-serif", 'font-family:Helvetica,Arial,sans-serif')
    return ascii_only(t)


# v4.14 (18 Dec 2026): a post body holding characters beyond plain ASCII (such as €, ü, ’ or ®) never reaches
# WordPress.com from this site, so Jetpack never emails it; the same body with those characters written as numeric
# entities (&#8364;) goes through at once. The same holds for the excerpt; the title may keep its characters. Tested on
# 18 Dec 2026 with test posts 19959 to 19967. So the body (post.html) and the excerpt (issue.json) are written in ASCII.
def ascii_only(t):
    return ''.join(c if ord(c) < 128 else '&#%d;' % ord(c) for c in t)


def approval(email, spec):
    """The copy sent to the Founder for approval: the issue with a gold band on top, and a plain-text part."""
    draft = spec.get('draft_id')
    link = (' <a href="%s/wp-admin/post.php?post=%d&amp;action=edit" style="color:#14110C;font-weight:700">Open the WordPress draft</a>'
            % (SITE, int(draft))) if draft else ''
    band = ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#FBE7A6"><tr><td align="center" style="padding:14px 16px">'
            '<p style="margin:0;max-width:600px;font-family:%s;font-size:15px;line-height:1.5;color:#14110C">'
            '<strong>FOR YOUR APPROVAL.</strong> This is State of Nations No. %d as subscribers would read it. Nothing has gone to anyone else. '
            'To send it to subscribers, press Publish on the WordPress draft, or tell Claude &ldquo;approved&rdquo;. To change it, tell Claude what to change.%s</p></td></tr></table>'
            % (SERIF, int(spec.get('issue', 1)), link))
    appr = email.replace('<!--APPROVAL-->', band)
    t = re.sub(r'<head>.*?</head>', '', email, flags=re.S)
    t = re.sub(r'<div style="display:none.*?</div>', '', t, flags=re.S)
    t = re.sub(r'<a href="([^"]+)"[^>]*>(.*?)</a>', lambda m: m.group(2) + (' (' + html.unescape(m.group(1)) + ')' if m.group(2).strip() and 'img' not in m.group(2) else ''), t, flags=re.S)
    t = re.sub(r'<span style="float:left[^>]*>(.)</span>', r'\1', t)
    t = re.sub(r'</(p|tr)>', '\n', t)
    t = html.unescape(re.sub(r'<[^>]+>', '', t))
    t = re.sub(r'[ \t ]+', ' ', t)
    t = re.sub(r'\n\s*\n+', '\n\n', t).strip()
    head = ('FOR YOUR APPROVAL. This is State of Nations No. %d as subscribers would read it. To send it to subscribers, press Publish '
            'on the WordPress draft%s, or tell Claude "approved".\n\n' % (int(spec.get('issue', 1)),
            (' (%s/wp-admin/post.php?post=%d&action=edit)' % (SITE, int(draft))) if draft else ''))
    return appr, head + t


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    spec = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    son = json.loads((ROOT / 'data/state-of-nations.json').read_text(encoding='utf-8'))
    check_lead(spec, son)
    check_routine(spec, son)
    by_son = {int(x['no']): x for x in son['deals'] if x.get('no') is not None}
    add_sources(spec, by_son)
    check_sources([spec['lead']] + list(spec.get('wire', [])) + ([spec['number']['deal']] if spec.get('number') else []), by_son)
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    map_src = None
    try:
        sys.path.insert(0, str(ROOT / 'tools'))
        import build_newsletter_map
        data = json.loads((ROOT / 'data/state-of-nations.json').read_text(encoding='utf-8'))
        by = {int(x['no']): x for x in data['deals'] if x.get('no') is not None}
        names = []
        for no in [spec['lead']] + list(spec.get('wire', [])):
            d = by[int(no)]
            for nm in ((spec.get('where') or {}).get(str(d['no'])) or d.get('nation') or '').split(', '):
                if nm and nm not in names:
                    names.append(nm)
        lead_nm = (spec.get('where') or {}).get(str(spec['lead'])) or by[int(spec['lead'])].get('nation')
        drawn, missing = build_newsletter_map.draw(names, out / 'map.png', [lead_nm])
        if missing:
            print('map: no place for %s' % ', '.join(missing))
        # the map shows only once it has an address the reader can load (the Media Library), never a local file
        map_src = spec.get('map_url')
        if not map_src:
            print('map: drawn to %s; upload it to the Media Library and add its address as "map_url" to show it' % (out / 'map.png'))
    except ImportError as ex:
        print('map: not drawn (%s); At a Glance shows the BASE standards only' % ex)
    # v5.0: the turning globe of the hero; shown once its Media Library address is given as "globe_url"
    globe_src = spec.get('globe_url')
    try:
        import build_newsletter_globe
        drawn, missing = build_newsletter_globe.draw(names, out / 'globe.gif', [lead_nm])
        if not globe_src:
            print('globe: drawn to %s (%d nations); upload it to the Media Library and add its address as "globe_url" to show it'
                  % (out / 'globe.gif', len(drawn)))
    except Exception as ex:  # the hero then shows the map
        print('globe: not drawn (%s)' % ex)
    email, post, meta = build(spec, map_src, globe_src)
    if spec.get('weekly'):
        email, post = weekly_words(email), weekly_words(post)
    (out / 'email.html').write_text(email, encoding='utf-8')
    (out / 'post.html').write_text(post, encoding='utf-8')
    (out / 'issue.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
    appr, text = approval(email, spec)
    (out / 'approval.html').write_text(appr, encoding='utf-8')
    (out / 'approval.txt').write_text(text, encoding='utf-8')
    print('%s: email %d bytes, post %d bytes, %d nations' % (meta['title'], len(email), len(post.encode('utf-8')), len(meta['nations'])))
    if len(post.encode('utf-8')) > POST_LIMIT:
        print('post: %d bytes, over the %d the WordPress connection takes; leave out the last Wire deal and build again'
              % (len(post.encode('utf-8')), POST_LIMIT))


if __name__ == '__main__':
    main()
