#!/usr/bin/env python3
"""Build one weekend edition of State of Nations: The Week in Review (Saturday) or The Week Ahead (Sunday).

v1.0 (18 Dec 2026), Preeti Sinha, President and CEO: "Maybe we should set up the newsletter to go out on weekdays, as not
much happens on the weekends and the banks don't announce deals. ... for the weekend, Saturday and Sunday, I want a
different, much more analytical newsletter to go out. This would have much more of the op-eds, maybe some description of
the courses, and just different materials than the deals and the wires. Maybe a recap of the week and on Saturday, and
looking ahead for the week coming on Sunday." She approved the plan below and 8 am New York for both ("Yes, start this
Saturday").

v1.3 (19 Dec 2026), Preeti Sinha, President and CEO, on the first Saturday edition as Jetpack emailed it: "can we remove the
text on the top and bottom of newsletter and can the newsletter take up the whole screen on mobile. And the op-ed should be
a box like on state of nations and should open into full read which is a separate post". (1) The Op-Ed is a card, as on
State of Nations: the ink nameplate Perfect Nations Op-Eds, the number and date, the title, the standfirst, the byline and
the opening paragraph, then Read the full Op-Ed, which opens the Op-Ed's own post (https://perfectnations.com/<slug>/), and
All Op-Eds. The full text is no longer in the edition. (2) The foot under the closing panel (the forward line, the colophon,
"Forwarded to you? Subscribe free", the copyright) is gone; the postal address the law asks for and "Research, not
investment advice" are one small line at the foot of the closing panel (weekday builder v4.16, legal_line). (3) Wider on a
phone: the bands' side margin is 8 px and every card's padding 16 px 14 px 18 px in post.html (v4.16, tighten).

v1.4 (19 Dec 2026), the President and CEO: "I would like to leave in 'Forwarded to you? Subscribe free · © 2026' block.
Can you reduce the white spacing on top and bottom." The colophon strip is back under the closing panel (weekday v4.17,
colophon); the masthead starts 10 px from the top and the closing panel is 24 px deep above and below.

v1.1 (19 Dec 2026): trusted sources only (builder v4.14). A Saturday deal must have a trusted source (a primary source
can be added under "sources" in the spec); the Op-Ed and the calendar name only trusted sources; blocked domains
(data/blocked-sources.json) are never named or linked; the post body is written in plain ASCII so that Jetpack sends it.

  python3 tools/build_weekend.py SPEC.json OUTDIR

SATURDAY, The Week in Review (spec "edition": "saturday"):
  I    The Week in Numbers: the Deal Notes dated in the week (spec "week": [first, last] day; Monday to Friday by default),
       routine government borrowing and Analyses left out, counted by deals, nations and kind. Counts, never sums of money.
  II   The Deals That Mattered: three to five Deal Notes of the week ("top": [{"deal": n, "why": "45 words or fewer"}]).
  III  Perfect Nations Analysis: one to three Analyses ("analyses": [Analysis numbers]).
  IV   The Perfect Nations Op-Ed, as a card that opens its own post ("oped": its number in data/op-eds.json).
  V    Making Capital Do Good: a lesson from the courses ("course", below).
SUNDAY, The Week Ahead (spec "edition": "sunday"):
  I    The Week Ahead: dated development and ESG events of the coming seven days ("calendar": up to 10 items, the keys of
       the weekday issue's "coming": date, nation, kind, what, source, url).
  II   What to Watch: three themes ("watch": [{"head": "a few words", "text": "60 words or fewer"}]), the Perfect Nations view.
  III  The Perfect Nations Op-Ed, as a card ("oped").
  IV   Making Capital Do Good: the course of the week ("course").
  V    Nation in Focus ("portrait": a nation slug with tools/nation/<slug>.json portrait.image; "portrait_note").
Both: "date", "issue" (the weekend number), "subject", "preheader", "headline" (70 characters or fewer) and "intro"
(the editor's letter, 90 words or fewer). "course": {"title", "track", "price", "status" ("Open" or "Preparing"),
"lessons": [lesson titles], "lesson": {"no", "title", "text": 90 words or fewer} (Saturday), "text": 70 words or fewer
(Sunday), "url"}; its facts come only from claude/courses.md in the Project.

Writes post.html (one Custom HTML block, compact, for the WordPress post that Jetpack emails; refused over 65,000 bytes),
preview.html (the same in a page, for previews) and issue.json. The look is the weekday issue's: the vintage masthead
on newsprint, Earthrise for the Perfect Nations view, gold only for money and actions. Links leave perfectnations.com
only for primary sources (development banks, governments, the UN; v4.13 of the weekday builder).
"""
import html
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_newsletter as b  # noqa: E402
from build_newsletter import (e, SITE, SON, LOGO, LAUREL_L, LAUREL_R, PAPER, INK, TM, TD, EARTH, EARTH_DEEP, BLUE, MONEY,  # noqa: E402
                              FILLET, HAIR, SERIF, SANS, CAPS, GOLD, IVORY, CARD, SIDE, BAND_CLOSE, ROMAN, NUMBER, POSTAL)

ROOT = Path(__file__).resolve().parent.parent
VERSION = '1.4'
LIMIT = 65000
COURSES = 'https://perfectnations.com/contact/'


def words(t):
    return len(re.findall(r"[\w’'%$€£.,-]+", html.unescape(re.sub(r'<[^>]+>', ' ', t or ''))))


def check(spec):
    bad = []
    if spec.get('edition') not in ('saturday', 'sunday'):
        bad.append('"edition" is "saturday" or "sunday"')
    if len(spec.get('headline', '')) > 70:
        bad.append('the headline is over 70 characters')
    if words(spec.get('intro', '')) > 90:
        bad.append('the intro is over 90 words')
    for t in spec.get('top', []):
        if words(t.get('why', '')) > 45:
            bad.append('the why of deal %s is over 45 words' % t.get('deal'))
    for w in spec.get('watch', []):
        if words(w.get('text', '')) > 60:
            bad.append('What to Watch "%s" is over 60 words' % w.get('head'))
    c = spec.get('course') or {}
    if words((c.get('lesson') or {}).get('text', '')) > 90 or words(c.get('text', '')) > 70:
        bad.append('the course text is too long (90 words for a lesson, 70 for a course)')
    for x in spec.get('calendar', []):
        if not (x.get('date') and x.get('url') and x.get('what')):
            bad.append('every calendar event has a date, what and url')
        elif x['date'] <= spec['date']:
            bad.append('the event of %s is not after the edition' % x['date'])
    if bad:
        sys.exit('Refused: ' + '; '.join(bad) + '.')


def nations_of(d):
    out = []
    for p in re.split(r',\s*|\s+and\s+', d.get('nation') or ''):
        p = p.strip()
        if p and not re.search(r'\b(nations|countries|Global|Regional)\b', p, re.I) and p not in out:
            out.append(p)
    return out


def week_deals(data, spec):
    d0 = date.fromisoformat(spec['date'])
    if spec.get('week'):
        a, z = spec['week']
    else:
        mon = d0 - timedelta(days=d0.weekday() + (7 if d0.weekday() < 5 else 0))
        a, z = mon.isoformat(), (mon + timedelta(days=4)).isoformat()
    out = [d for d in data['deals'] if d.get('no') is not None and not d.get('an') and a <= (d.get('date') or '') <= z
           and not b.routine(d)]
    return out, a, z


def masthead(spec, label, motto, issue, edition):
    day = b.long_date(spec['date'])
    wd, wdate = day.split(' ', 1) if ' ' in day else (day, '')

    def laurel(lines):
        txt = '<br>'.join('<span style="color:%s">%s</span>' % (EARTH, x) for x in lines)
        return ('<td width="38%%" valign="middle" style="width:38%%;padding:0">'
                '<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr>'
                '<td width="24" style="width:24px;padding:0;line-height:0;font-size:0"><img src="%s" width="24" height="58" alt="" style="display:block;width:24px;height:58px;border:0"></td>'
                '<td align="center" valign="middle" style="padding:0 4px;text-align:center">'
                '<p style="margin:0;font-family:%s;font-size:10px;font-weight:700;letter-spacing:.12em;line-height:1.35;text-transform:uppercase;color:%s">%s</p></td>'
                '<td width="24" style="width:24px;padding:0;line-height:0;font-size:0"><img src="%s" width="24" height="58" alt="" style="display:block;width:24px;height:58px;border:0"></td>'
                '</tr></table></td>' % (LAUREL_L, CAPS, EARTH, txt, LAUREL_R))

    B = [b.band_open(PAPER, '10px %dpx 0' % SIDE),
         '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>',
         laurel(['The Weekend', 'Edition']),
         '<td width="24%%" align="center" valign="middle" style="width:24%%;padding:0 6px">'
         '<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr>'
         '<td style="background:%s;border:2px solid %s;border-radius:50%%;padding:8px;line-height:0"><img src="%s" width="44" height="44" alt="Perfect Nations" style="display:block;width:44px;height:44px;border:0"></td>'
         '</tr></table><p style="margin:5px 0 0;text-align:center;font-family:%s;font-size:10px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:%s">Est. 2026</p></td>'
         % (EARTH, FILLET, LOGO, CAPS, EARTH),
         laurel([wd, wdate]),
         '</tr></table>',
         '<p style="margin:12px 0 0;text-align:center;font-family:%s;font-size:46px;line-height:1.02;font-weight:700;letter-spacing:-1px;color:%s">State of Nations</p>'
         '<p style="margin:4px 0 0;text-align:center;font-family:%s;font-size:15px;font-style:italic;color:%s">%s</p>' % (SERIF, INK, SERIF, TM, e(motto)),
         '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:10px 0 0"><tr>'
         '<td style="border-top:1px solid %s;border-bottom:3px double %s;padding:7px 0 6px;text-align:center">'
         '<p style="margin:0;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">%s &nbsp;&middot;&nbsp; Weekend No. %d</p>'
         '<p style="margin:2px 0 0;font-family:%s;font-size:14px;font-style:italic;color:%s">%s &nbsp;&middot;&nbsp; <!--READ--></p></td></tr></table>'
         % (INK, INK, SERIF, INK, e(label), issue, SERIF, TM, e(edition)),
         '<p style="margin:18px 0 8px;font-family:%s;font-size:28px;line-height:1.12;font-weight:700;color:%s">%s</p>'
         '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;color:%s">%s</p>'
         '<p style="margin:10px 0 0;font-family:%s;font-size:14px;font-style:italic;color:%s">Preeti Sinha, President and CEO, Perfect Nations</p>'
         % (SERIF, INK, e(spec['headline']), SERIF, TM, e(spec['intro']), SERIF, TD)]
    return B


def tiles(items):
    cells = []
    for i, (num, lab) in enumerate(items):
        cells.append('<td width="33%%" valign="top" style="width:33%%;padding:%s">'
                     '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s;border:1px solid %s;border-top:3px solid %s"><tr>'
                     '<td align="center" style="padding:12px 6px 10px"><p style="margin:0;font-family:%s;font-size:30px;line-height:1;font-weight:700;color:%s">%s</p>'
                     '<p style="margin:6px 0 0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:%s">%s</p></td></tr></table></td>'
                     % ('0 4px 0 0' if i == 0 else ('0 0 0 4px' if i == len(items) - 1 else '0 2px'), CARD, HAIR, EARTH, SERIF, EARTH, num, CAPS, TM, e(lab)))
    return '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:16px 0 0"><tr>%s</tr></table>' % ''.join(cells)


def op_ed(n, no):
    """v1.3: the Op-Ed as a card, as on State of Nations, opening the Op-Ed's own post, where it is read in full."""
    d = json.loads((ROOT / 'data/op-eds.json').read_text(encoding='utf-8'))
    x = next((y for y in d['eds'] if int(y['no']) == int(no)), None)
    if not x:
        sys.exit('Refused: no Op-Ed No. %s in data/op-eds.json.' % no)
    newest = max(d['eds'], key=lambda y: (y['date'], int(y['no'])))
    url = SITE + '/%s/' % x['slug']
    NP, INK2, INK3, TC = '#F3EBD8', '#2E2A22', '#6B6250', '#8A3A22'
    cap = 'margin:0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#D6CDB8' % CAPS
    mast = ('<tr><td align="center" style="background:%s;padding:9px 12px 10px">'
            '<p style="%s"><span style="color:%s">%s</span> &middot; The opinion page</p>'
            '<p style="margin:3px 0;font-family:%s;font-size:20px;line-height:1.1;font-weight:700;color:%s">&#9671;&nbsp; Perfect Nations Op-Eds &nbsp;&#9671;</p>'
            '<p style="%s">Every week &middot; free to read</p></td></tr>' % (INK, cap, GOLD, ROMAN[n - 1], SERIF, IVORY, cap))
    tag = ('<span style="background:%s;color:%s;padding:1px 5px">Latest</span>&nbsp; ' % (TC, NP)) if int(newest['no']) == int(x['no']) else ''
    c = ['<p style="margin:0;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">%sNo. %d <span style="color:%s">&middot; %s</span></p>'
         % (CAPS, TC, tag, int(x['no']), INK3, x['label']),
         '<p style="margin:6px 0 0;font-family:%s;font-size:26px;line-height:1.08;font-weight:700"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
         % (SERIF, e(url), INK, x['title']),
         '<p style="margin:8px 0 0;font-family:%s;font-size:16px;line-height:1.42;font-style:italic;color:%s">%s</p>' % (SERIF, INK2, x['stand']),
         '<p style="margin:10px 0 0;padding:8px 0 0;border-top:1px solid #C9BFA9;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">'
         '<span style="color:%s">&#9670;</span>&nbsp; %s &nbsp;<span style="font-size:11px;letter-spacing:.08em;color:%s">%s</span></p>'
         % (CAPS, INK, TC, x['author'], INK3, x['role'])]
    first = x.get('first') or ''
    if first:
        c.append('<p style="margin:10px 0 0;font-family:%s;font-size:15px;line-height:1.55;color:%s">'
                 '<span style="float:left;font-family:%s;font-size:40px;line-height:.85;font-weight:700;padding:4px 6px 0 0;color:%s">%s</span>%s</p>'
                 % (SERIF, INK2, SERIF, TC, first[0], first[1:]))
    act = ('display:inline-block;margin:0 8px 8px 0;padding:11px 16px;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.14em;'
           'text-transform:uppercase;text-decoration:none;color:%s;' % (CAPS, INK))
    c.append('<div style="clear:both;margin:14px 0 0;border-top:1px solid %s;font-size:0;line-height:0">&nbsp;</div>' % INK)
    c.append('<p style="margin:14px 0 0;line-height:1">'
             '<a href="%s" style="%sbackground:%s;border:1px solid %s">Read the full Op-Ed &rarr;</a>'
             '<a href="%s" style="%sborder:1px solid %s">All Op-Eds</a></p>'
             % (e(url), act, GOLD, GOLD, e(SITE + '/op-eds/'), act, INK))
    return ('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s;border:1px solid %s">%s'
            '<tr><td class="pn-card" style="padding:16px 18px 10px">%s</td></tr></table>' % (NP, INK, mast, ''.join(c)), int(x['no']))


def course(n, spec):
    c = spec.get('course')
    if not c:
        return ''
    url = c.get('url') or COURSES
    inner = [b.eyebrow(n, 'Making Capital Do Good'),
             '<p style="margin:0 0 6px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:%s">%s%s &middot; Taught by Preeti Sinha</p>'
             % (CAPS, BLUE, e(c.get('track', 'The courses')), (' &middot; ' + e(c['price'])) if c.get('price') else ''),
             b.h2(c['title'], size=24)]
    les = c.get('lesson')
    if les:
        inner.append('<p style="margin:10px 0 4px;font-family:%s;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">Lesson %s &middot; %s</p>'
                     % (CAPS, EARTH, e(les.get('no', '')), e(les['title'])))
        inner.append('<p style="margin:0;font-family:%s;font-size:16px;line-height:1.6;color:%s">%s</p>' % (SERIF, INK, e(les['text'])))
    if c.get('text'):
        inner.append('<p style="margin:10px 0 0;font-family:%s;font-size:16px;line-height:1.6;color:%s">%s</p>' % (SERIF, INK, e(c['text'])))
    if c.get('lessons'):
        rows = ''.join('<tr><td width="28" valign="top" style="width:28px;padding:4px 0;font-family:%s;font-size:15px;font-weight:700;color:%s">%d</td>'
                       '<td valign="top" style="padding:4px 0;font-family:%s;font-size:15px;line-height:1.4;color:%s">%s</td></tr>'
                       % (SERIF, MONEY, i + 1, SERIF, INK, e(t)) for i, t in enumerate(c['lessons']))
        inner.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:12px 0 0;border-top:1px solid %s">%s</table>' % (HAIR, rows))
    inner.append('<p style="margin:10px 0 0;font-family:%s;font-size:13px;line-height:1.5;color:%s">%s. Taught in the Perfect Nations app, with live teaching for institutions on request.</p>'
                 % (SANS, TD, 'Open now' if c.get('status') == 'Open' else 'Places can be reserved now'))
    inner.append(b.button('Ask about the course' if url == COURSES else 'See the course', url, 'gold'))
    return b.card(''.join(inner), EARTH, pad='20px 22px')


def build(spec):
    check(spec)
    data = json.loads((ROOT / 'data/state-of-nations.json').read_text(encoding='utf-8'))
    by = {int(x['no']): x for x in data['deals'] if x.get('no') is not None}
    b.add_sources(spec, by)
    by = {k: b.TS.scrub_note(v) for k, v in by.items()}  # v1.2: held sources' names out of the Deal Notes' text
    an = {int(x['an']): b.TS.scrub_note(x) for x in data['deals'] if x.get('an')}
    sat = spec['edition'] == 'saturday'
    if sat:
        b.check_sources([t['deal'] for t in spec.get('top', [])], by, 'The Saturday edition')
    issue = int(spec.get('issue', 1))
    n = 0
    meta = {'version': VERSION, 'edition': spec['edition'], 'date': spec['date'], 'issue': issue}

    if sat:
        week, a, z = week_deals(data, spec)
        nat = []
        for d in week:
            for x in nations_of(d):
                if x not in nat:
                    nat.append(x)
        span = '%s to %s' % (b.day_month(a), b.day_month(z))
        B = masthead(spec, 'The Week in Review', 'The weekend briefing on how nations finance their future', issue,
                     'The week of %s' % span)
        pub = [x for x in data['deals'] if x.get('an') and a <= (x.get('date') or '') <= z]
        B.append(tiles([(str(len(week)), 'deals this week'), (str(len(nat)), 'nations'), (str(len(pub)), 'new analyses')]))
        B.append(BAND_CLOSE)
        B.append(b.band_open(PAPER, '0 %dpx 30px' % SIDE))
        # I. the week in numbers
        n += 1
        kinds = {}
        for d in week:
            kinds[b.kind_of(d)] = kinds.get(b.kind_of(d), 0) + 1
        rows = sorted(kinds.items(), key=lambda kv: (-kv[1], kv[0]))[:8]
        top = rows[0][1] if rows else 1
        lines = ''.join('<tr><td width="150" valign="middle" style="width:150px;padding:5px 10px 5px 0;font-family:%s;font-size:13px;font-weight:700;color:%s">%s</td>'
                        '<td valign="middle" style="padding:5px 0"><table role="presentation" width="100%%" cellpadding="0" cellspacing="0"><tr>'
                        '<td width="%d%%" style="width:%d%%;background:%s;height:14px;font-size:0;line-height:0">&nbsp;</td>'
                        '<td style="padding:0 0 0 8px;font-family:%s;font-size:14px;font-weight:700;color:%s">%d</td></tr></table></td></tr>'
                        % (SANS, INK, e(k), max(4, int(80.0 * v / top)), max(4, int(80.0 * v / top)), (EARTH, BLUE)[i % 2], SANS, EARTH, v)
                        for i, (k, v) in enumerate(rows))
        B.append(b.double_rule('24px 0 20px'))
        B.append(b.card(b.eyebrow(n, 'The Week in Numbers')
                        + b.h2('%d deals for %d nations, %s' % (len(week), len(nat), span))
                        + b.tbl('', lines)
                        + '<p style="margin:12px 0 0;font-family:%s;font-size:12px;line-height:1.5;color:%s">A count of deals by kind, not of money: '
                          'Perfect Nations never adds deal sizes together. Routine government borrowing is left out.</p>' % (SANS, TD), pad='22px 24px'))
        # II. the deals that mattered
        if spec.get('top'):
            n += 1
            B.append(b.double_rule())
            B.append(b.eyebrow(n, 'The Deals That Mattered'))
            for i, t in enumerate(spec['top'][:5]):
                d = by[int(t['deal'])]
                body = ['<p style="margin:0 0 8px">%s&nbsp;&nbsp;<span style="font-family:%s;font-size:13px;color:%s">%s &middot; %s</span></p>'
                        % (b.pill(b.kind_of(d)), SANS, TD, e(d.get('nation', '')), e(b.day_month(d.get('date')))),
                        '<p style="margin:0;font-family:%s;font-size:20px;line-height:1.2;font-weight:700"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                        % (SERIF, e(b.href(d)), INK, e(d['title'])),
                        b.figure_line(d, 30),
                        '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;color:%s"><b style="color:%s">Why it mattered.</b> %s</p>'
                        % (SERIF, INK, EARTH, e(t['why'])),
                        b.source_line(d)]
                B.append(b.card(''.join(body), (EARTH, BLUE)[i % 2], pad='16px 18px'))
        # III. the analyses
        if spec.get('analyses'):
            n += 1
            c = [b.eyebrow(n, 'Perfect Nations Analysis', IVORY, GOLD, GOLD)]
            for i, no in enumerate(spec['analyses'][:3]):
                x = an[int(no)]
                c.append('<p style="margin:%s;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#BFD6D1">Analysis No. %d &middot; %s</p>'
                         '<p style="margin:0 0 8px;font-family:%s;font-size:22px;line-height:1.18;font-weight:700"><a href="%s" style="color:%s;text-decoration:none">%s</a></p>'
                         '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.6;color:#DCE7E4">%s</p>'
                         % ('0 0 8px' if i == 0 else '20px 0 8px;padding-top:16px;border-top:1px solid #2F6670', CAPS, int(x['an']), e(x.get('nation', '')),
                            SERIF, e(b.href(x)), IVORY, e(x['title']), SERIF, e(x['standfirst'])))
                if x.get('view'):
                    c.append('<p style="margin:10px 0 0;font-family:%s;font-size:16px;line-height:1.55;font-style:italic;color:%s">%s</p>' % (SERIF, GOLD, e(x['view'])))
            c.append(b.button('Read every Analysis', SON + '#analysis', 'gold'))
            B.append(b.double_rule())
            B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s;border:1px solid %s;border-top:4px solid %s">'
                     '<tr><td class="pn-card" style="padding:22px 24px">%s</td></tr></table>' % (EARTH, EARTH_DEEP, GOLD, ''.join(c)))
        meta.update({'top': [int(t['deal']) for t in spec.get('top', [])], 'analyses': spec.get('analyses') or [],
                     'week': [a, z], 'deals': len(week), 'nations': len(nat)})
    else:
        cal = sorted(spec.get('calendar') or [], key=lambda c: c['date'])[:10]
        B = masthead(spec, 'The Week Ahead', 'The weekend briefing on how nations finance their future', issue,
                     '%s dated event%s in the week ahead' % (NUMBER.get(len(cal), str(len(cal))).capitalize(), '' if len(cal) == 1 else 's'))
        B.append(BAND_CLOSE)
        B.append(b.band_open(PAPER, '0 %dpx 30px' % SIDE))
        # I. the week ahead
        if cal:
            n += 1
            d0 = date.fromisoformat(spec['date'])
            rows = []
            for i, c in enumerate(cal):
                dd = date.fromisoformat(c['date'])
                line = '' if i == len(cal) - 1 else 'border-bottom:1px solid %s;' % HAIR
                src = ('<a href="%s" style="color:%s">%s</a>' % (e(c['url']), TD, e(c.get('source') or 'Source'))) if b.primary(c['url']) else 'Perfect Nations'
                rows.append('<tr><td width="58" valign="top" style="width:58px;padding:12px 10px 12px 0;%stext-align:center">'
                            '<p style="margin:0;font-family:%s;font-size:26px;line-height:1;font-weight:700;color:%s">%d</p>'
                            '<p style="margin:3px 0 0;font-family:%s;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:%s">%s</p></td>'
                            '<td valign="top" style="padding:12px 0 12px 12px;%sborder-left:1px solid %s">'
                            '<p style="margin:0 0 3px;font-family:%s;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:%s">%s</p>'
                            '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.45;color:%s">%s</p>'
                            '<p style="margin:3px 0 0;font-family:%s;font-size:12px;color:%s">Source: %s</p></td></tr>'
                            % (line, SERIF, EARTH, dd.day, CAPS, BLUE, dd.strftime('%a %b') if dd.year == d0.year else dd.strftime('%b %Y'),
                               line, HAIR, CAPS, BLUE, e(c.get('nation', '')) + ((' &middot; <span style="color:%s">%s</span>' % (EARTH, e(c['kind']))) if c.get('kind') else ''),
                               SERIF, INK, e(c['what']), SANS, TD, src))
            B.append(b.double_rule('24px 0 20px'))
            B.append(b.card(b.eyebrow(n, 'The Week Ahead') + b.h2('On the calendar for development finance') + b.tbl('', ''.join(rows)), pad='22px 24px 10px'))
        # II. what to watch
        if spec.get('watch'):
            n += 1
            c = [b.eyebrow(n, 'What to Watch', IVORY, GOLD, GOLD),
                 '<p style="margin:0 0 4px;font-family:%s;font-size:22px;line-height:1.2;font-weight:700;color:%s">The Perfect Nations view of the week ahead</p>' % (SERIF, IVORY)]
            for i, w in enumerate(spec['watch'][:3]):
                c.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:14px 0 0"><tr>'
                         '<td width="34" valign="top" style="width:34px;font-family:%s;font-size:26px;line-height:1;font-weight:700;color:%s">%d</td>'
                         '<td valign="top"><p style="margin:0 0 4px;font-family:%s;font-size:18px;line-height:1.25;font-weight:700;color:%s">%s</p>'
                         '<p style="margin:0;font-family:%s;font-size:16px;line-height:1.55;color:#DCE7E4">%s</p></td></tr></table>'
                         % (SERIF, GOLD, i + 1, SERIF, IVORY, e(w['head']), SERIF, e(w['text'])))
            B.append(b.double_rule())
            B.append('<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:%s;border:1px solid %s;border-top:4px solid %s">'
                     '<tr><td class="pn-card" style="padding:22px 24px">%s</td></tr></table>' % (EARTH, EARTH_DEEP, GOLD, ''.join(c)))
        meta.update({'calendar': cal, 'watch': [w['head'] for w in spec.get('watch', [])]})

    # the op-ed, as a card that opens its own post (v1.3)
    if spec.get('oped'):
        n += 1
        B.append(b.double_rule())
        blk, no = op_ed(n, spec['oped'])
        B.append(blk)
        meta['oped'] = no
    # the course
    if spec.get('course'):
        n += 1
        B.append(b.double_rule())
        B.append(course(n, spec))
        meta['course'] = spec['course'].get('title')
    # Sunday: the nation in focus
    if not sat and spec.get('portrait'):
        n += 1
        slug = spec['portrait']
        p = json.loads((ROOT / ('tools/nation/%s.json' % slug)).read_text(encoding='utf-8'))
        bp = next((x for x in json.loads((ROOT / 'data/blueprints.json').read_text(encoding='utf-8'))['open'] if x['slug'] == slug), None)
        port = p['portrait']
        burl = bp['url'] if bp else SITE
        B.append(b.double_rule())
        B.append(b.eyebrow(n, 'Nation in Focus'))
        B.append('<table role="presentation" align="center" width="320" cellpadding="0" cellspacing="0" style="width:100%%;max-width:320px;margin:0 auto;background:%s"><tr><td style="padding:10px">'
                 '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="border:2px solid %s"><tr><td style="padding:8px;line-height:0">'
                 '<a href="%s"><img src="%s" width="276" alt="%s" style="display:block;width:100%%;max-width:276px;height:auto;border:0"></a></td></tr></table></td></tr></table>'
                 % (EARTH, FILLET, e(burl), e(port['image']), e(html.unescape(port.get('alt', '')))))
        B.append('<p style="margin:14px 0 0;text-align:center;font-family:%s;font-size:22px;font-weight:700;color:%s">%s</p>'
                 '<p style="margin:10px 0 0;text-align:center;font-family:%s;font-size:16px;line-height:1.55;font-style:italic;color:%s">%s</p>'
                 % (SERIF, INK, e(html.unescape(port['title'])), SERIF, TM, e(html.unescape(port.get('line', '')))))
        if spec.get('portrait_note'):
            B.append('<p style="margin:10px 0 0;text-align:center;font-family:%s;font-size:15px;line-height:1.5;color:%s">%s</p>' % (SERIF, INK, e(spec['portrait_note'])))
        B.append('<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td>%s</td></tr></table>'
                 % b.button('See the %s blueprint' % p.get('name', slug.title()), burl, 'earth'))
        meta['portrait'] = slug

    # the closing panel, with the legal line at its foot (v1.3)
    B.append(BAND_CLOSE + b.band_open(EARTH, '0', 'pn-x')
             + '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px %dpx 24px;text-align:center">'
             '<p style="margin:0 0 8px;font-family:%s;font-size:23px;line-height:1.2;font-weight:700;color:%s">%s</p>'
             '<p style="margin:0 auto;max-width:460px;font-family:%s;font-size:16px;line-height:1.55;color:#DCE7E4">State of Nations returns on Monday at 7 am with the Deal of the Day and the Perfect Nations&#174; Wire.</p>'
             '<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td>%s</td></tr></table>'
             '<p style="margin:16px 0 0;font-family:%s;font-size:15px;line-height:1.5;color:#DCE7E4">Write an Op-Ed, or ask about a course: <a href="%s/contact/" style="color:%s;font-weight:700">write to us</a>.</p>'
             '%s</td></tr></table>%s'
             % (SIDE, SERIF, IVORY, 'Enjoy your Sunday' if sat else 'Have a good week', SERIF, b.button('Open State of Nations', SON, 'gold'), SERIF, SITE, GOLD,
                '', BAND_CLOSE))
    # v1.4: the colophon strip under the panel, tight above and below
    B.append(b.band_open(PAPER, '12px %dpx 14px' % SIDE) + b.colophon(spec['date'][:4]) + BAND_CLOSE)

    sheet = ''.join(B)
    mins = max(1, int(round(words(sheet) / 230.0)))
    sheet = sheet.replace('<!--READ-->', 'A %s-minute read' % NUMBER.get(mins, str(mins)))
    meta.update({'minutes': mins, 'subject': spec['subject'], 'excerpt': b.ascii_only(spec.get('preheader') or spec['intro'])})
    return sheet, meta


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    spec = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    sheet, meta = build(spec)
    post = '<!-- wp:html -->\n%s\n<!-- /wp:html -->' % b.compact(sheet)
    size = len(post.encode('utf-8'))
    (out / 'post.html').write_text(post, encoding='utf-8')
    (out / 'preview.html').write_text('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
                                      '<title>%s</title></head><body style="margin:0;padding:0;background:%s">%s</body></html>'
                                      % (e(meta['subject']), PAPER, b.tighten(sheet)), encoding='utf-8')
    (out / 'issue.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding='utf-8')
    print('%s (%s): post %d bytes, a %d-minute read' % (meta['subject'], meta['edition'], size, meta['minutes']))
    if size > LIMIT:
        sys.exit('Refused: the post is %d bytes, over the %d the WordPress connection takes; shorten the edition.' % (size, LIMIT))


if __name__ == '__main__':
    main()
