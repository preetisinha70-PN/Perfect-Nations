#!/usr/bin/env python3
"""Build one issue of State of Nations, the daily Perfect Nations newsletter.

Asked by Preeti Sinha, Founder, 6 Dec 2026: "We are going to do daily State of Nations Newsletter. Send it to
me for approval." Each issue is drawn only from data/state-of-nations.json (the Deal Notes and Analyses already
on perfectnations.com/state-of-nations/) and the nation files, so every figure links to a Deal Note that
carries its sources.

    python3 tools/build_newsletter.py SPEC.json OUTDIR

SPEC.json holds the editorial choices of the day:
    {"date": "2026-12-07", "issue": 1,
     "intro": "two sentences, full forms only",
     "lead": 121,                      Deal Note number of the Deal of the Day
     "wire": [130, 122, ...],          Deal Note numbers for the Capital Wire, in order
     "analysis": 14,                   Perfect Nations Analysis number (optional)
     "portrait": "bulgaria",           nation slug for the Nation Portrait (optional)
     "portrait_note": "one sentence",  (optional)
     "where": {"130": "Kazakhstan, Kyrgyzstan"},  (optional: names for a note filed under "Four nations")
     "subject": "the email subject"}  (optional)

Writes to OUTDIR:
    email.html   the issue as an email (table layout, inline styles), for approval and for reading
    post.html    the same issue as WordPress block markup, for the post Jetpack sends to subscribers
    issue.json   title, subject, excerpt and the Deal Notes used (so the next issue does not repeat them)
Voice: full forms, curly quotes; gold marks only sourced monetary values and actionable elements.
"""
import html
import json
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://perfectnations.com'
SON = SITE + '/state-of-nations/'
LOGO = SITE + '/wp-content/uploads/2026/11/pn-logo-7-stars-e3c258.png'

INK, MUTED, GOLD, GOLD_LINE, IVORY, TEAL, CARD = '#16252A', '#5A676B', '#8E6A14', '#C9A13F', '#F6F1E7', '#0F2226', '#FFFFFF'
HEAD = "'Barlow Condensed','Arial Narrow',Arial,sans-serif"
BODY = "'Barlow Semi Condensed','Segoe UI',Arial,sans-serif"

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


def name(label):
    """The publisher of a source label, without the reporter or the title."""
    return label.split(',')[0].split('“')[0].split(' (')[0].strip()


def href(d):
    return SON + ('#analysis-%d' % d['an'] if d.get('an') else '#deal-%02d' % int(d['no']))


def long_date(iso):
    d = date.fromisoformat(iso)
    return '%s %d %s %d' % (d.strftime('%A'), d.day, d.strftime('%B'), d.year)


def button(text, url, dark=False):
    bg, fg = (GOLD_LINE, TEAL) if dark else (TEAL, '#FBE7A6')
    return ('<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 0"><tr>'
            '<td style="background:%s;border-radius:3px"><a href="%s" style="display:inline-block;padding:11px 20px;'
            'font-family:%s;font-size:15px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:%s;'
            'text-decoration:none">%s &rarr;</a></td></tr></table>' % (bg, e(url), HEAD, fg, e(text)))


def eyebrow(n, text, color=GOLD):
    return ('<p style="margin:0 0 8px;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.18em;'
            'text-transform:uppercase;color:%s">%s &middot; %s</p>' % (HEAD, color, n, e(text)))


def build(spec):
    data = json.loads((ROOT / 'data/state-of-nations.json').read_text(encoding='utf-8'))
    by = {int(x['no']): x for x in data['deals'] if x.get('no') is not None}
    an = {int(x['an']): x for x in data['deals'] if x.get('an')}
    day = long_date(spec['date'])
    issue = int(spec.get('issue', 1))
    lead = by[int(spec['lead'])]
    wire = [by[int(n)] for n in spec.get('wire', [])]
    nations = []
    for d in [lead] + wire:
        w = (spec.get('where') or {}).get(str(d['no']))
        for n in (w.split(', ') if w else (d.get('nations') or [d.get('nation')])):
            if n and n not in nations and 'nation' not in n.lower():
                nations.append(n)
    title = 'State of Nations · %s' % day
    subject = spec.get('subject') or 'State of Nations · %s' % day

    # ---- the email -------------------------------------------------------------------------------------------
    E = []
    E.append('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
             '<meta name="color-scheme" content="light"><title>%s</title>'
             '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow+Semi+Condensed:wght@400;600&display=swap" rel="stylesheet">'
             '<style>@media (max-width:620px){.pn-w{width:100%%!important}.pn-p{padding-left:18px!important;padding-right:18px!important}'
             '.pn-h1{font-size:30px!important}.pn-h2{font-size:24px!important}.pn-big{font-size:38px!important}'
             '.pn-fig{display:block!important;width:auto!important;padding:14px 0 2px!important;border-bottom:0!important}.pn-row{display:block!important;width:auto!important;padding-top:0!important}.pn-date{letter-spacing:.08em!important;font-size:12px!important}'
             'p,li{font-size:16px!important}}</style></head>' % e(title))
    E.append('<body style="margin:0;padding:0;background:%s">' % IVORY)
    E.append('<div style="display:none;max-height:0;overflow:hidden">%s</div>' % e(lead['standfirst'][:180]))
    E.append('<!--APPROVAL-->')
    E.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background:%s"><tr><td align="center" style="padding:0 0 28px">' % IVORY)
    E.append('<table role="presentation" class="pn-w" width="640" cellpadding="0" cellspacing="0" border="0" style="width:640px;max-width:640px">')

    # masthead
    E.append('<tr><td class="pn-p" style="background:%s;padding:26px 36px 24px;border-bottom:3px solid %s">'
             '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"><tr>'
             '<td width="64" valign="middle"><img src="%s" width="54" height="54" alt="Perfect Nations" style="display:block;border:0;width:54px;height:54px"></td>'
             '<td valign="middle" style="padding-left:14px"><p class="pn-h1" style="margin:0;font-family:%s;font-size:38px;line-height:1;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#FBF6EA">State of Nations</p>'
             '<p style="margin:6px 0 0;font-family:%s;font-size:14px;letter-spacing:.04em;color:#E3C258">The daily briefing on how nations finance their future</p></td></tr></table>'
             '<p class="pn-date" style="margin:16px 0 0;font-family:%s;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#C8D3D1">%s &nbsp;&middot;&nbsp; No. %d &nbsp;&middot;&nbsp; Perfect Nations</p></td></tr>'
             % (TEAL, GOLD_LINE, LOGO, HEAD, BODY, HEAD, e(day), issue))
    # intro
    E.append('<tr><td class="pn-p" style="background:%s;padding:24px 36px 6px"><p style="margin:0;font-family:%s;font-size:17px;line-height:1.55;color:%s">%s</p></td></tr>'
             % (CARD, BODY, INK, e(spec['intro'])))

    # 01 the deal of the day
    s_name, s_url = source(lead)
    std = ', '.join(lead.get('standards') or [])
    E.append('<tr><td class="pn-p" style="background:%s;padding:22px 36px 26px">' % CARD)
    E.append(eyebrow('01', 'The Deal of the Day'))
    E.append('<p style="margin:0 0 6px;font-family:%s;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:%s">%s &middot; %s%s</p>'
             % (HEAD, MUTED, e(lead.get('kicker', '')), e(lead.get('nation', '')), (' &middot; ' + e(std)) if std else ''))
    E.append('<h2 class="pn-h2" style="margin:0 0 10px;font-family:%s;font-size:28px;line-height:1.12;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></h2>'
             % (HEAD, INK, e(href(lead)), INK, e(lead['title'])))
    E.append('<p class="pn-big" style="margin:0;font-family:%s;font-size:46px;line-height:1;font-weight:700;color:%s">%s</p>'
             '<p style="margin:2px 0 12px;font-family:%s;font-size:13px;color:%s">%s</p>'
             % (HEAD, GOLD, e(money(lead['figure'])), BODY, MUTED, e(lead.get('caption', ''))))
    E.append('<p style="margin:0 0 12px;font-family:%s;font-size:16px;line-height:1.55;color:%s">%s</p>' % (BODY, INK, e(lead['standfirst'])))
    if lead.get('view'):
        E.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-left:3px solid %s;background:#FBF6EA;padding:12px 16px">'
                 '<p style="margin:0 0 4px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">The Perfect Nations view</p>'
                 '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.5;color:%s">%s</p></td></tr></table>'
                 % (GOLD_LINE, HEAD, MUTED, BODY, INK, e(lead['view'])))
    E.append('<p style="margin:10px 0 0;font-family:%s;font-size:13px;color:%s">Source: <a href="%s" style="color:%s">%s</a></p>' % (BODY, MUTED, e(s_url), MUTED, e(s_name)))
    E.append(button('Read the Deal Note', href(lead)))
    E.append('</td></tr>')

    # 02 the capital wire
    if wire:
        E.append('<tr><td class="pn-p" style="background:%s;padding:24px 36px 14px;border-top:1px solid #E7DFCC">' % CARD)
        E.append(eyebrow('02', 'The Perfect Nations® Wire'))
        E.append('<p style="margin:0 0 6px;font-family:%s;font-size:15px;color:%s">%d more financings, each with its Deal Note and sources.</p>' % (BODY, MUTED, len(wire)))
        E.append('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">')
        for d in wire:
            n, u = source(d)
            where = (spec.get('where') or {}).get(str(d['no'])) or d.get('nation') or ''
            E.append('<tr><td class="pn-fig" width="118" valign="top" style="width:118px;padding:12px 12px 12px 0;border-bottom:1px solid #EFE8D8;font-family:%s;font-size:21px;line-height:1.1;font-weight:700;color:%s">%s</td>'
                     '<td class="pn-row" valign="top" style="padding:12px 0;border-bottom:1px solid #EFE8D8">'
                     '<p style="margin:0 0 3px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:%s">%s</p>'
                     '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.4;color:%s"><a href="%s" style="color:%s;text-decoration:none;font-weight:600">%s</a></p>'
                     '<p style="margin:3px 0 0;font-family:%s;font-size:13px;color:%s">Source: <a href="%s" style="color:%s">%s</a> &middot; <a href="%s" style="color:%s;font-weight:600">Deal Note &rarr;</a></p></td></tr>'
                     % (HEAD, GOLD, e(money(d['figure'])), HEAD, MUTED, e(where), BODY, INK, e(href(d)), INK, e(d['title']),
                        BODY, MUTED, e(u), MUTED, e(n), e(href(d)), GOLD))
        E.append('</table></td></tr>')

    # 03 the analysis
    n = 3
    if spec.get('analysis'):
        a = an[int(spec['analysis'])]
        E.append('<tr><td class="pn-p" style="background:%s;padding:24px 36px 26px;border-top:1px solid #E7DFCC">' % CARD)
        E.append(eyebrow('%02d' % n, 'The Analysis'))
        E.append('<p style="margin:0 0 6px;font-family:%s;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:%s">Perfect Nations Analysis No. %d &middot; %s</p>' % (HEAD, MUTED, int(a['an']), e(a.get('nation', ''))))
        E.append('<h2 class="pn-h2" style="margin:0 0 10px;font-family:%s;font-size:26px;line-height:1.15;font-weight:700;color:%s"><a href="%s" style="color:%s;text-decoration:none">%s</a></h2>' % (HEAD, INK, e(href(a)), INK, e(a['title'])))
        E.append('<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;color:%s">%s</p>' % (BODY, INK, e(a['standfirst'])))
        if a.get('kick'):
            E.append('<p style="margin:12px 0 0;font-family:%s;font-size:20px;line-height:1.3;font-style:italic;color:%s">“%s”</p>' % (HEAD, INK, e(a['kick'].rstrip('.')) + '.'))
        E.append(button('Read the Analysis', href(a)))
        E.append('</td></tr>')
        n += 1

    # 04 the nation portrait
    if spec.get('portrait'):
        slug = spec['portrait']
        p = json.loads((ROOT / ('tools/nation/%s.json' % slug)).read_text(encoding='utf-8'))
        bp = next((x for x in json.loads((ROOT / 'data/blueprints.json').read_text(encoding='utf-8'))['open'] if x['slug'] == slug), None)
        port = p['portrait']
        line = html.unescape(port.get('line', ''))
        E.append('<tr><td class="pn-p" style="background:%s;padding:26px 36px 28px">' % TEAL)
        E.append(eyebrow('%02d' % n, 'The Nation Portrait', '#E3C258'))
        E.append('<a href="%s"><img src="%s" width="568" alt="%s" style="display:block;width:100%%;max-width:568px;height:auto;border:2px solid %s"></a>'
                 % (e(bp['url'] if bp else SITE), e(port['image']), e(html.unescape(port.get('alt', ''))), GOLD_LINE))
        E.append('<p style="margin:14px 0 4px;font-family:%s;font-size:24px;font-weight:700;color:#FBF6EA">%s</p>' % (HEAD, e(html.unescape(port['title']))))
        E.append('<p style="margin:0;font-family:%s;font-size:16px;line-height:1.5;font-style:italic;color:#D9E2E0">%s</p>' % (BODY, e(line)))
        if spec.get('portrait_note'):
            E.append('<p style="margin:10px 0 0;font-family:%s;font-size:15px;line-height:1.5;color:#C8D3D1">%s</p>' % (BODY, e(spec['portrait_note'])))
        E.append(button('See the %s blueprint' % p.get('name', slug.title()), bp['url'] if bp else SITE, dark=True))
        E.append('</td></tr>')

    # close
    E.append('<tr><td class="pn-p" style="background:%s;padding:24px 36px 26px;border-top:3px solid %s">'
             '<p style="margin:0 0 6px;font-family:%s;font-size:24px;font-weight:700;color:%s">Design Perfect Nations with us.</p>'
             '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;color:%s">Perfect Nations designs how nations can finance a basic standard of living for every citizen. Bring your ideas, your capital or your nation&#8217;s story to the Design Studio.</p>'
             '%s</td></tr>' % (CARD, GOLD_LINE, HEAD, INK, BODY, INK, button('Enter the Design Studio', SITE + '/design-studio/')))
    E.append('<tr><td class="pn-p" style="padding:18px 36px 0"><p style="margin:0;font-family:%s;font-size:12px;line-height:1.6;color:%s">'
             'State of Nations is the daily newsletter of Perfect Nations. Every figure links to a Deal Note on '
             '<a href="%s" style="color:%s">perfectnations.com/state-of-nations</a>, with its sources and dates. '
             'Institutions are named for reference only; none is a partner of Perfect Nations.<br>'
             'Forwarded to you? <a href="%s/subscribe/" style="color:%s;font-weight:700">Subscribe free</a> &middot; '
             '&copy; %d Perfect Nations &middot; <a href="%s/contact/" style="color:%s">Write to us</a></p></td></tr>'
             % (BODY, MUTED, SON, MUTED, SITE, GOLD, date.fromisoformat(spec['date']).year, SITE, MUTED))
    E.append('</table></td></tr></table></body></html>')
    email = ''.join(E)

    # ---- the WordPress post (block markup; Jetpack emails it on publish) -------------------------------------------
    P = []
    def para(t, extra=''):
        P.append('<!-- wp:paragraph %s--><p%s>%s</p><!-- /wp:paragraph -->' % (extra and (extra + ' ') or '', '', t))
    def h(t, lvl=2):
        P.append('<!-- wp:heading {"level":%d} --><h%d class="wp-block-heading">%s</h%d><!-- /wp:heading -->' % (lvl, lvl, t, lvl))
    def btn(t, u):
        P.append('<!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button">'
                 '<a class="wp-block-button__link wp-element-button" href="%s">%s</a></div><!-- /wp:button --></div><!-- /wp:buttons -->' % (e(u), e(t)))
    def sep():
        P.append('<!-- wp:separator --><hr class="wp-block-separator has-alpha-channel-opacity"/><!-- /wp:separator -->')

    para('<strong>%s · No. %d</strong>' % (e(day), issue))
    para(e(spec['intro']))
    sep()
    h('01 · The Deal of the Day')
    h('<a href="%s">%s</a>' % (e(href(lead)), e(lead['title'])), 3)
    para('<strong>%s</strong> · %s' % (e(money(lead['figure'])), e(lead.get('caption', ''))))
    para(e(lead['standfirst']))
    if lead.get('view'):
        P.append('<!-- wp:quote --><blockquote class="wp-block-quote"><!-- wp:paragraph --><p><strong>The Perfect Nations view.</strong> %s</p><!-- /wp:paragraph --></blockquote><!-- /wp:quote -->' % e(lead['view']))
    para('Source: <a href="%s">%s</a>' % (e(s_url), e(s_name)))
    btn('Read the Deal Note', href(lead))
    if wire:
        sep()
        h('02 · The Perfect Nations® Wire')
        items = []
        for d in wire:
            nm, u = source(d)
            where = (spec.get('where') or {}).get(str(d['no'])) or d.get('nation') or ''
            items.append('<!-- wp:list-item --><li><strong>%s</strong> · %s: <a href="%s">%s</a> (source: <a href="%s">%s</a>)</li><!-- /wp:list-item -->'
                         % (e(money(d['figure'])), e(where), e(href(d)), e(d['title']), e(u), e(nm)))
        P.append('<!-- wp:list --><ul class="wp-block-list">%s</ul><!-- /wp:list -->' % ''.join(items))
    k = 3
    if spec.get('analysis'):
        a = an[int(spec['analysis'])]
        sep()
        h('%02d · The Analysis' % k)
        h('<a href="%s">%s</a>' % (e(href(a)), e(a['title'])), 3)
        para('<em>Perfect Nations Analysis No. %d · %s</em>' % (int(a['an']), e(a.get('nation', ''))))
        para(e(a['standfirst']))
        btn('Read the Analysis', href(a))
        k += 1
    if spec.get('portrait'):
        sep()
        h('%02d · The Nation Portrait' % k)
        P.append('<!-- wp:image {"sizeSlug":"large","linkDestination":"custom"} --><figure class="wp-block-image size-large"><a href="%s"><img src="%s" alt="%s"/></a>'
                 '<figcaption class="wp-element-caption"><strong>%s</strong>. %s</figcaption></figure><!-- /wp:image -->'
                 % (e(bp['url'] if bp else SITE), e(port['image']), e(html.unescape(port.get('alt', ''))), e(html.unescape(port['title'])), e(line)))
        if spec.get('portrait_note'):
            para(e(spec['portrait_note']))
        btn('See the %s blueprint' % p.get('name', slug.title()), bp['url'] if bp else SITE)
    sep()
    h('Design Perfect Nations with us.', 3)
    para('Perfect Nations designs how nations can finance a basic standard of living for every citizen. Bring your ideas, your capital or your nation’s story to the Design Studio.')
    btn('Enter the Design Studio', SITE + '/design-studio/')
    para('<em>Every figure links to a Deal Note on <a href="%s">State of Nations</a>, with its sources and dates. Institutions are named for reference only; none is a partner of Perfect Nations. Forwarded to you? <a href="%s/subscribe/">Subscribe free</a>.</em>' % (SON, SITE))
    post = '\n\n'.join(P)

    meta = {'title': title, 'subject': subject, 'excerpt': spec['intro'], 'date': spec['date'], 'issue': issue,
            'lead': int(spec['lead']), 'wire': [int(x) for x in spec.get('wire', [])], 'analysis': spec.get('analysis'),
            'portrait': spec.get('portrait'), 'nations': nations}
    return email, post, meta


def approval(email, spec):
    """The copy sent to the Founder for approval: the issue with a gold band on top, and a plain-text part."""
    draft = spec.get('draft_id')
    link = (' <a href="%s/wp-admin/post.php?post=%d&amp;action=edit" style="color:#16252A;font-weight:700">Open the WordPress draft</a>'
            % (SITE, int(draft))) if draft else ''
    band = ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background:#FBE7A6"><tr><td align="center" style="padding:14px 16px">'
            '<p style="margin:0;max-width:600px;font-family:%s;font-size:15px;line-height:1.5;color:#16252A">'
            '<strong>FOR YOUR APPROVAL.</strong> This is State of Nations No. %d as subscribers would read it. Nothing has gone to anyone else. '
            'To send it to subscribers, press Publish on the WordPress draft, or tell Claude &ldquo;approved&rdquo;. To change it, tell Claude what to change.%s</p></td></tr></table>'
            % (BODY, int(spec.get('issue', 1)), link))
    appr = email.replace('<!--APPROVAL-->', band)
    import re
    t = re.sub(r'<head>.*?</head>', '', email, flags=re.S)
    t = re.sub(r'<div style="display:none.*?</div>', '', t, flags=re.S)
    t = re.sub(r'<a href="([^"]+)"[^>]*>(.*?)</a>', lambda m: m.group(2) + (' (' + html.unescape(m.group(1)) + ')' if m.group(2).strip() and 'img' not in m.group(2) else ''), t, flags=re.S)
    t = re.sub(r'</(p|h2|tr)>', '\n', t)
    t = html.unescape(re.sub(r'<[^>]+>', '', t))
    t = re.sub(r'[ \t]+', ' ', t)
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
