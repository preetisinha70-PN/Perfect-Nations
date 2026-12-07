#!/usr/bin/env python3
"""Build one issue of State of Nations, the daily Perfect Nations newsletter.

Asked by Preeti Sinha, Founder, 6 Dec 2026: "We are going to do daily State of Nations Newsletter. Send it to
me for approval." Each issue is drawn only from data/state-of-nations.json (the Deal Notes and Analyses already
on perfectnations.com/state-of-nations/) and the nation files, so every figure links to a Deal Note that
carries its sources.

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
     "intro": "two sentences, full forms only",
     "lead": 121,                      Deal Note number of the Deal of the Day
     "wire": [130, 122, ...],          Deal Note numbers for the Perfect Nations(R) Wire, in order
     "analysis": 14,                   Perfect Nations Analysis number (optional)
     "portrait": "bulgaria",           nation slug for the Nation Portrait (optional)
     "portrait_note": "one sentence",  (optional)
     "where": {"130": "Kazakhstan, Kyrgyzstan"},  (optional: names for a note filed under "Four nations")
     "words": {"quote": "15 words or fewer, exactly as published", "who": "Name", "role": "title, institution",
               "source": "the publisher", "url": "the page the quote is read on", "deal": 121},
     "thread": {"head": "a short headline", "text": "one paragraph, 110 words or fewer, only from the Deal Notes' facts",
                "deals": [122, 124]},
     "explainer": {"term": "Counter-guarantee", "text": "70 words or fewer, plain language", "deal": 130},
     "coming": [{"date": "2026-12-10", "nation": "Kenya", "what": "one line", "source": "publisher", "url": "..."}],
     "banks": {"132": [["Lenders", "a bank the sources name"]]},  (optional: banks by role, where the Deal Note's terms lack them)
     "league": false,                  (optional: the League Table, out for now)
                                       (dated events after the issue date, each read on its source; up to 6)
     "subject": "the email subject",   (optional)
     "draft_id": 19289}                (optional: the WordPress draft, linked from the approval copy)

Writes to OUTDIR:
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

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://perfectnations.com'
SON = SITE + '/state-of-nations/'
LOGO = SITE + '/wp-content/uploads/2026/11/pn-logo-7-stars-e3c258.png'
# v2.1: the vintage masthead (Media Library 19296; drawn by tools/build_newsletter_masthead.py, 2400 x 660)
MASTHEAD = SITE + '/wp-content/uploads/2026/12/pn-state-of-nations-masthead-1024x282.png'  # v2.1 only, retired in v2.2
# v2.3: the cartouche of the ears, top and bottom pieces (drawn by tools/build_newsletter_ears.py, 600 px wide at 2x;
# v2.2's simpler frames, Media Library 19297 and 19298, are retired)
EAR_TOP = SITE + '/wp-content/uploads/2026/12/pn-son-cartouche-top.png'
EAR_BOTTOM = SITE + '/wp-content/uploads/2026/12/pn-son-cartouche-bottom.png'

PAPER, DESK, INK, TM, TD = '#F6F0E2', '#E6DCC4', '#14110C', '#3A3328', '#6B6152'
EARTH, EARTH_DEEP, TERRA, MONEY, FILLET, HAIR = '#0B3D45', '#082A30', '#8A3A22', '#7E5A0C', '#C9A13F', '#CFC2A4'
SERIF = "Georgia,'Times New Roman',serif"
CAPS = "'Barlow Condensed','Arial Narrow',sans-serif"
ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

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
    """The first primary source of a Deal Note, else its first source: (short name, url)."""
    srcs = d.get('sources') or []
    for s in srcs:
        host = urlparse(s.get('url', '')).netloc.lower()
        if any(p in host.split('.') or host.endswith(p) for p in PRIMARY):
            for k, v in SHORT.items():
                if host.endswith(k):
                    return v, s['url']
            return name(s['label']), s['url']
    s = srcs[0] if srcs else {'label': 'State of Nations', 'url': SON}
    return name(s['label']), s['url']


def href(d):
    return SON + ('#analysis-%d' % d['an'] if d.get('an') else '#deal-%02d' % int(d['no']))


def long_date(iso):
    d = date.fromisoformat(iso)
    return '%s %d %s %d' % (d.strftime('%A'), d.day, d.strftime('%B'), d.year)


def words(t):
    return len(re.findall(r"[\w\u2019'%$\u20ac\u00a3.,-]+", t))


def check_spec(spec):
    """Refuse an issue whose new parts break the rules: a quote over 15 words, a long thread or explainer, an undated event."""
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
    if x and words(x.get('text', '')) > 70:
        sys.exit('The Instrument, explained: %d words; 70 at most.' % words(x['text']))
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


# ---- the pieces of the broadsheet ----------------------------------------------------------------------------------
def button(text, url):
    return ('<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 0"><tr>'
            '<td style="background:%s;border:1px solid %s;outline:1px solid %s;outline-offset:2px"><a href="%s" style="display:inline-block;padding:10px 18px;'
            'font-family:%s;font-size:14px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#F4ECD8;text-decoration:none">%s &rarr;</a></td></tr></table>'
            % (EARTH, EARTH, FILLET, e(url), CAPS, e(text)))


def section(n, title):
    """A section head between rules, with a Roman numeral and Earthrise diamonds."""
    return ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:26px 0 14px"><tr>'
            '<td style="border-top:1px solid %s;border-bottom:1px solid %s;padding:6px 0 5px;text-align:center;font-family:%s;font-size:13px;'
            'font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:%s">'
            '<span style="color:%s">&#9670;</span>&nbsp; %s &middot; %s &nbsp;<span style="color:%s">&#9670;</span></td></tr></table>'
            % (INK, INK, CAPS, INK, EARTH, ROMAN[n - 1], e(title), EARTH))


def kicker(text):
    return ('<p style="margin:0 0 6px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">%s</p>'
            % (CAPS, TERRA, text))


def body(spec):
    check_spec(spec)
    data = json.loads((ROOT / 'data/state-of-nations.json').read_text(encoding='utf-8'))
    by = {int(x['no']): x for x in data['deals'] if x.get('no') is not None}
    an = {int(x['an']): x for x in data['deals'] if x.get('an')}
    day = long_date(spec['date'])
    issue = int(spec.get('issue', 1))
    lead = by[int(spec['lead'])]
    wire = [by[int(n)] for n in spec.get('wire', [])]
    where = lambda d: (spec.get('where') or {}).get(str(d['no'])) or d.get('nation') or ''
    nations = []
    for d in [lead] + wire:
        for n in where(d).split(', '):
            if n and n not in nations:
                nations.append(n)

    B = []
    # the sheet: a hairline, then a double rule
    B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s"><tr><td align="center" style="padding:18px 10px 28px">'
             '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:640px;background:%s;border:1px solid %s"><tr><td style="padding:5px">'
             '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:3px double %s"><tr><td class="pn-p" style="padding:18px 24px 24px">'
             % (DESK, PAPER, INK, INK))
    # the ears: the wire on the left, the date of founding in the middle, this edition on the right
    d0 = date.fromisoformat(spec['date'])
    extra = []
    if spec.get('analysis'):
        extra.append('an Analysis')
    if spec.get('portrait'):
        extra.append('a Nation Portrait')
    edition = '%d deals for %d nations%s' % (len(wire) + 1, len(nations), (', ' + ' and '.join(extra)) if extra else '')
    if len(extra) == 2:
        edition = '%d deals for %d nations, an Analysis and a Nation Portrait' % (len(wire) + 1, len(nations))
    def ear(kicker_, line_, colour):
        # a cartouche: the ornate top piece, the text between the 3px double Earthrise border that carries on
        # the frame lines drawn at the very sides of both pieces, and the ornate bottom piece, all one width
        return ('<td width="38%%" valign="middle" style="padding:0">'
                '<table role="presentation" width="100%%" align="center" cellpadding="0" cellspacing="0" border="0" style="max-width:216px;margin:0 auto">'
                '<tr><td style="padding:0;line-height:0;font-size:0"><img src="%s" width="216" alt="" style="display:block;width:100%%;height:auto;border:0"></td></tr>'
                '<tr><td style="padding:2px 6px 3px;border-left:3px double %s;border-right:3px double %s;text-align:center">'
                '<p style="margin:0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.1em;line-height:1.25;text-transform:uppercase;color:%s">%s</p>'
                '<p class="pn-ear" style="margin:2px 0 0;font-family:%s;font-size:12px;font-style:italic;line-height:1.3;color:%s">%s</p></td></tr>'
                '<tr><td style="padding:0;line-height:0;font-size:0"><img src="%s" width="216" alt="" style="display:block;width:100%%;height:auto;border:0"></td></tr>'
                '</table></td>'
                % (EAR_TOP, EARTH, EARTH, CAPS, colour, kicker_, SERIF, TM, line_, EAR_BOTTOM))
    B.append('<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>')
    B.append(ear('The Perfect Nations&#174; Wire', 'Development finance, nation by nation, as it is announced', INK))
    B.append('<td width="24%%" align="center" valign="middle" style="padding:0 6px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
             '<td style="background:%s;border:2px solid %s;border-radius:50%%;padding:8px;line-height:0"><img src="%s" width="48" height="48" alt="Perfect Nations" style="display:block;width:48px;height:48px;border:0"></td>'
             '</tr></table><p style="margin:5px 0 0;font-family:%s;font-size:10px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">Est. 2026</p></td>'
             % (EARTH, FILLET, LOGO, CAPS, EARTH))
    B.append(ear('In this edition', e(edition), EARTH))
    B.append('</tr></table>')
    # the nameplate and the dateline
    B.append('<p class="pn-flag" style="margin:10px 0 0;text-align:center;font-family:%s;font-size:46px;line-height:1.02;font-weight:700;letter-spacing:-1px;color:%s">State of Nations</p>' % (SERIF, INK))
    B.append('<p style="margin:4px 0 0;text-align:center;font-family:%s;font-size:15px;font-style:italic;color:%s">The daily briefing on how nations finance their future</p>' % (SERIF, TM))
    B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:10px 0 0"><tr>'
             '<td style="border-top:1px solid %s;border-bottom:3px double %s;padding:6px 0 5px;text-align:center;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">'
             'Vol. I &nbsp;&middot;&nbsp; No. %d &nbsp;&middot;&nbsp; %s Morning, %s %d, %d</td></tr></table>'
             % (INK, INK, SERIF, INK, issue, d0.strftime('%A'), d0.strftime('%B'), d0.day, d0.year))
    # the intro, with a drop cap
    intro = spec['intro']
    B.append('<p style="margin:16px 0 0;font-family:%s;font-size:17px;line-height:1.6;color:%s">'
             '<span style="float:left;font-family:%s;font-size:54px;line-height:44px;font-weight:700;color:%s;padding:4px 8px 0 0">%s</span>%s</p>'
             '<div style="clear:both;height:0;line-height:0;font-size:0">&nbsp;</div>'
             % (SERIF, INK, SERIF, EARTH, e(intro[0]), e(intro[1:])))

    # I. the deal of the day
    n = 1
    s_name, s_url = source(lead)
    std = ', '.join(lead.get('standards') or [])
    B.append(section(n, 'The Deal of the Day'))
    pic = nation_picture(lead.get('nation'))
    if pic:
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;border:1px solid %s"><tr><td style="padding:4px;line-height:0">'
                 '<a href="%s"><img src="%s" width="580" alt="%s" style="display:block;width:100%%;max-width:580px;height:auto;border:0"></a></td></tr></table>'
                 '<p style="margin:-6px 0 12px;font-family:%s;font-size:11px;font-style:italic;color:%s">%s. Illustration, Perfect Nations.</p>'
                 % (HAIR, e(href(lead)), e(pic[0]), e(pic[2]), SERIF, TD, e(pic[2].rstrip('. '))))
    B.append(kicker('%s &middot; %s%s' % (e(lead.get('kicker', '')), e(lead.get('nation', '')), (' &middot; ' + e(std)) if std else '')))
    B.append('<p class="pn-h2" style="margin:0 0 10px;font-family:%s;font-size:30px;line-height:1.12;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
             % (SERIF, INK, e(href(lead)), INK, e(lead['title'])))
    B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 12px"><tr>'
             '<td style="border-top:1px solid %s;border-bottom:1px solid %s;padding:8px 0">'
             '<span class="pn-big" style="font-family:%s;font-size:42px;line-height:1;font-weight:700;color:%s">%s</span>'
             '<span style="font-family:%s;font-size:14px;font-style:italic;color:%s">&nbsp;&nbsp;%s</span></td></tr></table>'
             % (HAIR, HAIR, SERIF, MONEY, e(money(lead['figure'])), SERIF, TD, e(lead.get('caption', ''))))
    B.append('<p style="margin:0 0 14px;font-family:%s;font-size:16px;line-height:1.6;color:%s">%s</p>' % (SERIF, INK, e(lead['standfirst'])))
    if lead.get('view'):
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s"><tr><td style="padding:4px">'
                 '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid %s"><tr><td style="padding:14px 16px">'
                 '<p style="margin:0 0 6px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#E3C258">&#9670;&nbsp; The Perfect Nations view</p>'
                 '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;font-style:italic;color:#F4ECD8">%s</p></td></tr></table></td></tr></table>'
                 % (EARTH, FILLET, CAPS, SERIF, e(lead['view'])))
    B.append('<p style="margin:10px 0 0;font-family:%s;font-size:13px;font-style:italic;color:%s">Source: <a href="%s" style="color:%s">%s</a></p>' % (SERIF, TD, e(s_url), TD, e(s_name)))
    B.append(banks_line(lead, data, spec, 14))
    B.append(button('Read the Deal Note', href(lead)))

    # in their words: a short quote from the official release, credited and linked
    w = spec.get('words')
    if w:
        who = e(w['who']) + ((', ' + e(w['role'])) if w.get('role') else '')
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:22px 0 0"><tr>'
                 '<td style="border-top:3px double %s;border-bottom:1px solid %s;padding:12px 6px 12px;text-align:center">'
                 '<p style="margin:0 0 6px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:%s">In their words</p>'
                 '<p class="pn-q" style="margin:0;font-family:%s;font-size:25px;line-height:1.3;font-style:italic;color:%s">'
                 '<span style="color:%s;font-size:34px;line-height:0">&ldquo;</span>%s<span style="color:%s;font-size:34px;line-height:0">&rdquo;</span></p>'
                 '<p style="margin:8px 0 0;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">%s</p>'
                 '<p style="margin:2px 0 0;font-family:%s;font-size:13px;font-style:italic;color:%s"><a href="%s" style="color:%s">%s</a>%s</p></td></tr></table>'
                 % (INK, INK, CAPS, TERRA, SERIF, INK, EARTH, e(w['quote']), EARTH, CAPS, INK, who, SERIF, TD, e(w['url']), TD, e(w['source']),
                    (' &middot; <a href="%s" style="color:%s">Deal Note &rarr;</a>' % (e(href(by[int(w['deal'])])), EARTH)) if w.get('deal') and int(w['deal']) in by else ''))

    # the thread: the day's deals, read together
    t = spec.get('thread')
    if t:
        n += 1
        B.append(section(n, 'The Thread'))
        if t.get('head'):
            B.append('<p class="pn-h2" style="margin:0 0 8px;font-family:%s;font-size:24px;line-height:1.2;font-weight:700;color:%s">%s</p>' % (SERIF, INK, e(t['head'])))
        B.append('<p style="margin:0;font-family:%s;font-size:16px;line-height:1.65;color:%s">%s</p>' % (SERIF, INK, e(t['text'])))
        links = [by[int(x)] for x in t.get('deals') or [] if int(x) in by]
        if links:
            B.append('<p style="margin:8px 0 0;font-family:%s;font-size:13px;font-style:italic;color:%s">The Deal Notes: %s</p>'
                     % (SERIF, TD, ' &middot; '.join('<a href="%s" style="color:%s">%s</a>' % (e(href(d)), EARTH, e(where(d) or d['title'])) for d in links)))

    # II. the wire
    if wire:
        n += 1
        B.append(section(n, 'The Perfect Nations® Wire'))
        B.append('<p style="margin:0 0 4px;font-family:%s;font-size:15px;font-style:italic;color:%s">%d more financings, each with its Deal Note and sources.</p>' % (SERIF, TD, len(wire)))
        B.append('<table role="presentation" width="100%" cellpadding="0" cellspacing="0">')
        for d in wire:
            nm, u = source(d)
            kind = (d.get('kicker') or '').split(' · ')[0].split(' &middot; ')[0]
            place = '<br>'.join(e(x) for x in where(d).split(', '))
            pic = nation_picture(d.get('nation')) if ', ' not in where(d) else None
            if pic:
                place += ('<br><img src="%s" width="96" alt="%s" style="display:block;width:96px;max-width:100%%;height:auto;margin-top:8px;border:1px solid %s">'
                          % (e(pic[1]), e(pic[2]), HAIR))
            B.append('<tr><td class="pn-nat" width="124" valign="top" style="width:124px;padding:11px 12px 11px 0;border-bottom:1px dotted %s;font-family:%s;font-size:17px;line-height:1.2;font-weight:700;color:%s">%s</td>'
                     '<td valign="top" style="padding:11px 0;border-bottom:1px dotted %s;border-left:1px solid %s;padding-left:12px">'
                     '<p style="margin:0 0 2px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">'
                     '<span style="color:%s;font-family:%s;font-size:14px;letter-spacing:0;text-transform:none">%s</span> &nbsp;&middot;&nbsp; %s</p>'
                     '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.35;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                     '<p style="margin:3px 0 0;font-family:%s;font-size:13px;font-style:italic;color:%s">Source: <a href="%s" style="color:%s">%s</a> &middot; <a href="%s" style="color:%s;font-style:normal;font-weight:700">Deal Note &rarr;</a></p>%s</td></tr>'
                     % (INK, SERIF, EARTH, place, INK, HAIR, CAPS, TERRA, MONEY, SERIF, e(money(d['figure'])), e(kind),
                        SERIF, INK, e(href(d)), INK, e(d['title']), SERIF, TD, e(u), TD, e(nm), e(href(d)), EARTH, banks_line(d, data, spec)))
        B.append('</table>')

    # the instrument, explained: a glossary card
    x = spec.get('explainer')
    if x:
        n += 1
        B.append(section(n, 'The Instrument, Explained'))
        seen = by.get(int(x['deal'])) if x.get('deal') else None
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#EFE6D0;border-left:4px solid %s"><tr><td style="padding:14px 16px">'
                 '<p style="margin:0 0 6px;font-family:%s;font-size:22px;font-weight:700;color:%s">%s</p>'
                 '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.6;color:%s">%s</p>%s</td></tr></table>'
                 % (EARTH, SERIF, EARTH, e(x['term']), SERIF, INK, e(x['text']),
                    ('<p style="margin:8px 0 0;font-family:%s;font-size:13px;font-style:italic;color:%s">Seen today: <a href="%s" style="color:%s">%s</a></p>'
                     % (SERIF, TD, e(href(seen)), EARTH, e(seen['title']))) if seen else ''))

    # coming up: dated events after the issue date, each with its source
    cs = sorted((c for c in spec.get('coming') or [] if c['date'] > spec['date']), key=lambda c: c['date'])[:6]
    if cs:
        n += 1
        B.append(section(n, 'Coming Up'))
        B.append('<table role="presentation" width="100%" cellpadding="0" cellspacing="0">')
        for c in cs:
            dd = date.fromisoformat(c['date'])
            B.append('<tr><td width="64" valign="top" style="width:64px;padding:9px 10px 9px 0;border-bottom:1px dotted %s;text-align:center">'
                     '<p style="margin:0;font-family:%s;font-size:24px;line-height:1;font-weight:700;color:%s">%d</p>'
                     '<p style="margin:2px 0 0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">%s</p></td>'
                     '<td valign="top" style="padding:9px 0 9px 12px;border-bottom:1px dotted %s;border-left:1px solid %s">'
                     '<p style="margin:0 0 2px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">%s</p>'
                     '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.4;color:%s">%s</p>'
                     '<p style="margin:2px 0 0;font-family:%s;font-size:13px;font-style:italic;color:%s">Source: <a href="%s" style="color:%s">%s</a></p></td></tr>'
                     % (INK, SERIF, EARTH, dd.day, CAPS, TERRA, dd.strftime('%b %Y').upper() if dd.year != date.fromisoformat(spec['date']).year else dd.strftime('%b').upper(),
                        INK, HAIR, CAPS, TERRA, e(c.get('nation', '')), SERIF, INK, e(c['what']), SERIF, TD, e(c['url']), TD, e(c.get('source') or name(urlparse(c['url']).netloc))))
        B.append('</table>')

    # the league table: the investment and commercial banks behind the year's deals, each with its deals
    yr = date.fromisoformat(spec['date']).year
    table = league(data, yr) if spec.get('league') else []
    if table:
        n += 1
        B.append(section(n, 'The League Table'))
        B.append('<p style="margin:0 0 8px;font-family:%s;font-size:15px;line-height:1.5;font-style:italic;color:%s">The investment and commercial banks that arranged '
                 'the %d deals on the Perfect Nations&reg; Wire, as the issuers named them, ranked by the number of deals.</p>' % (SERIF, TD, yr))
        rank, prev = 0, None
        for i, (bank, cnt, deals) in enumerate(table[:8]):
            if cnt != prev:
                rank, prev = i + 1, cnt
            items = ''.join(
                '<li style="margin:0 0 3px;font-family:%s;font-size:14px;line-height:1.4;color:%s">'
                '<span style="font-family:%s;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:%s">%s</span> &middot; '
                '<a href="%s" style="color:%s;text-decoration:none">%s</a> <span style="font-style:italic;color:%s">(%s)</span></li>'
                % (SERIF, INK, CAPS, TERRA, e(', '.join(x.get('nations') or [x.get('where', '')])), e(x['url']), INK, e(x['title']), TD,
                   e(long_date(x['date']).split(' ', 1)[1])) for x in deals)
            B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border-bottom:1px dotted %s"><tr>'
                     '<td width="34" valign="top" style="width:34px;padding:9px 6px 8px 0;font-family:%s;font-size:20px;font-weight:700;color:%s">%d</td>'
                     '<td valign="top" style="padding:9px 0 8px">'
                     '<p style="margin:0 0 4px;font-family:%s;font-size:17px;font-weight:700;color:%s">%s <span style="font-family:%s;font-size:12px;font-weight:700;'
                     'letter-spacing:.12em;text-transform:uppercase;color:%s">&nbsp;%d deal%s</span></p>'
                     '<ul style="margin:0;padding:0 0 0 18px">%s</ul></td></tr></table>'
                     % (INK, SERIF, EARTH, rank, SERIF, INK, e(bank), CAPS, TD, cnt, '' if cnt == 1 else 's', items))
        rest = [b for b, c, _ in table[8:]]
        if rest:
            B.append('<p style="margin:8px 0 0;font-family:%s;font-size:14px;line-height:1.45;color:%s"><strong>Also arranging:</strong> %s.</p>'
                     % (SERIF, INK, e(', '.join(rest[:-1]) + (' and ' if len(rest) > 1 else '') + rest[-1])))
        B.append('<p style="margin:8px 0 0;font-family:%s;font-size:12px;font-style:italic;color:%s">Counted from the lead managers, bookrunners and structuring agents '
                 'that issuers publish. Development banks that lend alongside them, paying and settlement agents, and domestic auctions (which have no arranger) are '
                 'not counted. Banks are named for reference only; none is a partner of Perfect Nations.</p>' % (SERIF, TD))

    # III. the analysis, in a double-ruled frame
    if spec.get('analysis'):
        n += 1
        a = an[int(spec['analysis'])]
        B.append(section(n, 'The Analysis'))
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:3px double %s"><tr><td style="padding:16px 18px 18px">' % EARTH)
        B.append(kicker('Perfect Nations Analysis No. %d &middot; %s' % (int(a['an']), e(a.get('nation', '')))))
        B.append('<p class="pn-h2" style="margin:0 0 10px;font-family:%s;font-size:26px;line-height:1.15;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                 % (SERIF, INK, e(href(a)), INK, e(a['title'])))
        B.append('<p style="margin:0;font-family:%s;font-size:16px;line-height:1.6;color:%s">%s</p>' % (SERIF, INK, e(a['standfirst'])))
        if a.get('kick'):
            B.append('<p style="margin:14px 0 0;padding:10px 0 0;border-top:1px solid %s;text-align:center;font-family:%s;font-size:21px;line-height:1.35;font-style:italic;color:%s">'
                     '<span style="color:%s">&ldquo;</span>%s<span style="color:%s">&rdquo;</span></p>'
                     % (HAIR, SERIF, INK, EARTH, e(a['kick'].rstrip('.')) + '.', EARTH))
        B.append('%s</td></tr></table>' % button('Read the Analysis', href(a)))

    # IV. the nation portrait, in an Earthrise picture frame with a gold fillet and a brass plate
    if spec.get('portrait'):
        n += 1
        slug = spec['portrait']
        p = json.loads((ROOT / ('tools/nation/%s.json' % slug)).read_text(encoding='utf-8'))
        bp = next((x for x in json.loads((ROOT / 'data/blueprints.json').read_text(encoding='utf-8'))['open'] if x['slug'] == slug), None)
        port = p['portrait']
        line = html.unescape(port.get('line', ''))
        burl = bp['url'] if bp else SITE
        B.append(section(n, 'The Nation Portrait'))
        B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s;border:1px solid %s"><tr><td style="padding:12px">'
                 '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:2px solid %s;background:%s"><tr><td style="padding:3px">'
                 '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:1px solid %s;background:%s"><tr><td style="padding:12px;line-height:0">'
                 '<a href="%s"><img src="%s" width="540" alt="%s" style="display:block;width:100%%;max-width:540px;height:auto;border:0"></a></td></tr></table>'
                 '</td></tr></table></td></tr></table>'
                 % (EARTH, EARTH_DEEP, FILLET, EARTH_DEEP, FILLET, PAPER, e(burl), e(port['image']), e(html.unescape(port.get('alt', '')))))
        B.append('<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:12px auto 0"><tr>'
                 '<td style="border:1px solid %s;outline:1px solid %s;outline-offset:2px;background:#F1E4BE;padding:7px 18px;text-align:center">'
                 '<p style="margin:0;font-family:%s;font-size:19px;font-weight:700;color:%s">%s</p>'
                 '<p style="margin:2px 0 0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">Nation Portrait &middot; Art of Nations</p></td></tr></table>'
                 % (MONEY, FILLET, SERIF, INK, e(html.unescape(port['title'])), CAPS, TD))
        B.append('<p style="margin:12px 0 0;text-align:center;font-family:%s;font-size:16px;line-height:1.55;font-style:italic;color:%s">%s</p>' % (SERIF, TM, e(line)))
        if spec.get('portrait_note'):
            B.append('<p style="margin:10px 0 0;text-align:center;font-family:%s;font-size:15px;line-height:1.5;color:%s">%s</p>' % (SERIF, INK, e(spec['portrait_note'])))
        B.append('<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto"><tr><td>%s</td></tr></table>'
                 % button('See the %s blueprint' % p.get('name', slug.title()), burl))

    # the close: a cut-out coupon
    B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:28px 0 0;border:2px dashed %s"><tr><td style="padding:14px 18px 18px">'
             '<p style="margin:0 0 4px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">&#9986;&nbsp; The Design Studio is open</p>'
             '<p style="margin:0 0 6px;font-family:%s;font-size:24px;font-weight:700;color:%s">Design Perfect Nations with us.</p>'
             '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;color:%s">Perfect Nations designs how nations can finance a basic standard of living for every citizen. Bring your ideas, your capital or your nation&#8217;s story to the Design Studio.</p>'
             '%s</td></tr></table>' % (INK, CAPS, TERRA, SERIF, INK, SERIF, INK, button('Enter the Design Studio', SITE + '/design-studio/')))
    # the foot of the sheet
    B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:22px 0 0"><tr><td style="border-top:3px double %s;padding:10px 0 0;text-align:center">'
             '<p style="margin:0;font-family:%s;font-size:12px;line-height:1.6;font-style:italic;color:%s">'
             'State of Nations is the daily newsletter of Perfect Nations. Every figure links to a Deal Note on '
             '<a href="%s" style="color:%s">perfectnations.com/state-of-nations</a>, with its sources and dates. '
             'Institutions are named for reference only; none is a partner of Perfect Nations.</p>'
             '<p style="margin:6px 0 0;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:%s">'
             'Forwarded to you? <a href="%s/subscribe/" style="color:%s">Subscribe free</a> &nbsp;&middot;&nbsp; &copy; %d Perfect Nations &nbsp;&middot;&nbsp; <a href="%s/contact/" style="color:%s">Write to us</a></p>'
             '</td></tr></table>'
             % (INK, SERIF, TD, SON, TD, CAPS, INK, SITE, EARTH, date.fromisoformat(spec['date']).year, SITE, INK))
    B.append('</td></tr></table></td></tr></table></td></tr></table>')

    title = 'State of Nations · %s' % day
    meta = {'title': title, 'subject': spec.get('subject') or title, 'excerpt': spec['intro'], 'date': spec['date'], 'issue': issue,
            'lead': int(spec['lead']), 'wire': [int(x) for x in spec.get('wire', [])], 'analysis': spec.get('analysis'),
            'portrait': spec.get('portrait'), 'nations': nations, 'words': spec.get('words'), 'thread': spec.get('thread'),
            'explainer': (spec.get('explainer') or {}).get('term'), 'coming': spec.get('coming') or [],
            'league': [[b, c] for b, c, _ in league(data, date.fromisoformat(spec['date']).year)[:8]]}
    return ''.join(B), meta, lead


def build(spec):
    sheet, meta, lead = body(spec)
    email = ('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
             '<meta name="color-scheme" content="light"><title>%s</title>'
             '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&display=swap" rel="stylesheet">'
             '<style>@media (max-width:620px){.pn-p{padding:14px 14px 20px!important}.pn-flag{font-size:34px!important;letter-spacing:-.5px!important}'
             '.pn-h2{font-size:24px!important}.pn-big{font-size:34px!important}.pn-ear{display:none!important}.pn-nat{width:92px!important;font-size:15px!important;padding-right:8px!important}.pn-q{font-size:21px!important}.pn-last{font-size:12px!important}}</style></head>'
             '<body style="margin:0;padding:0;background:%s">'
             '<div style="display:none;max-height:0;overflow:hidden">%s</div><!--APPROVAL-->%s</body></html>'
             % (e(meta['title']), DESK, e(lead['standfirst'][:180]), sheet))
    post = '<!-- wp:html -->\n%s\n<!-- /wp:html -->' % sheet
    return email, post, meta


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
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    email, post, meta = build(spec)
    (out / 'email.html').write_text(email, encoding='utf-8')
    (out / 'post.html').write_text(post, encoding='utf-8')
    (out / 'issue.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
    appr, text = approval(email, spec)
    (out / 'approval.html').write_text(appr, encoding='utf-8')
    (out / 'approval.txt').write_text(text, encoding='utf-8')
    print('%s: email %d bytes, post %d bytes, %d nations' % (meta['title'], len(email), len(post), len(meta['nations'])))


if __name__ == '__main__':
    main()
