#!/usr/bin/env python3
"""Build pages/courses.html, the Making Capital Do Good courses on perfectnations.com/courses/.

    python3 tools/build_courses.py            # from data/courses.json
    python3 tools/build_courses.py --refresh apps/connect/content/courses.json   # first copy the outline from the app

The page is tools/courses/template.html with tools/courses/style.css and tools/courses/script.js inlined, and the
catalogue drawn in from data/courses.json, so every course, outline and price is in the page without scripts. In the
browser, script.js reads public.courses and public.course_lessons live and redraws the same markup, so the page follows
the app (prices, statuses, lessons) without a rebuild. The markup made here and in script.js must stay the same:
tools/preview_courses.py checks that the live redraw changes nothing when the database holds the same catalogue.

--refresh copies only the public outline (course fields, lesson titles, summaries, minutes and the preview flag) from
the app's content file: transcripts, quizzes, figures, readings and materials stay in the app for members with a place.
"""
import argparse
import html
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'courses'
DATA = ROOT / 'data' / 'courses.json'
OUT = ROOT / 'pages' / 'courses.html'
VERSION = '1.0'
APP = 'https://app.perfectnations.com/'
FLAGSHIP = 'innovative-instruments'
PHOTO = 'https://perfectnations.com/wp-content/uploads/2026/02/Preeti-BW.jpeg'
TERMS = ('Educational and professional development courses. They do not lead to a job, a certificate or a '
         'qualification. For education only, not investment advice.')
TRACKS = [('foundations', 'Foundations'), ('instruments', 'The instruments, in depth'), ('institutions', 'For institutions')]
BASE = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
STAR = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 '
        '6.6L12 17.3l-5.9 3.2 1.3-6.6-4.9-4.5 6.6-.8z"/></svg>')
KEEP = ['id', 'position', 'track', 'title', 'subtitle', 'level', 'price_usd', 'status', 'summary', 'audience', 'outcomes']


def e(s):
    """Escaped for HTML, and plain ASCII (every other character as an entity)."""
    return html.escape(str(s), quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def usd(n):
    return 'US$&nbsp;' + f'{int(n):,}'


def plural(n, one, many):
    return f'{n} {one if n == 1 else many}'


def refresh(app_file):
    src = json.loads(Path(app_file).read_text(encoding='utf-8'))
    cur = json.loads(DATA.read_text(encoding='utf-8')) if DATA.exists() else {}
    out = {'_note': cur.get('_note', ''), 'programme': {k: src['programme'][k] for k in ('name', 'line', 'live', 'note', 'tracks', 'teacher')},
           'courses': []}
    for c in src['courses']:
        d = {k: c.get(k) for k in KEEP}
        d['lessons'] = [{'title': l['title'], 'summary': l.get('summary'), 'minutes': l.get('minutes'), 'preview': bool(l.get('preview'))}
                        for l in c.get('lessons', [])]
        out['courses'].append(d)
    DATA.write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'refreshed {DATA.relative_to(ROOT)}: {len(out["courses"])} courses')


def minutes(ls):
    return sum(int(l.get('minutes') or 0) for l in ls)


def meta(c, ls):
    out = [plural(len(ls), 'lesson', 'lessons')]
    m = minutes(ls)
    if c['status'] == 'open' and m:
        out.append(f'{m} minutes')
    if c['status'] == 'open' and ls and ls[0].get('preview'):
        out.append('first lesson free')
    return ' &middot; '.join(out)


def open_line(n, total):
    if n == 0:
        return 'The courses are being written, one at a time. Reserve a place in any of them today.'
    if n >= total:
        return 'Every course is open. Start the first lesson of any course free.'
    if n == 1:
        return 'One course is open now; the others are being written, one at a time. Reserve a place in any of them today.'
    return f'{n} courses are open now; the others are being written, one at a time. Reserve a place in any of them today.'


def card(c):
    ls = c['lessons']
    is_open = c['status'] == 'open'
    o = [f'        <article class="pnco-c{" pnco-c--open" if is_open else ""}" id="course-{e(c["id"])}" data-track="{e(c["track"])}">']
    k = f'<span class="pnco-c__n">{int(c["position"]):02d}</span>'
    if c.get('level'):
        k += f'<span>{e(c["level"])}</span>'
    k += f'<span class="pnco-tag{" pnco-tag--open" if is_open else ""}">{"Open now" if is_open else "Being prepared"}</span>'
    o.append(f'          <p class="pnco-c__k">{k}</p>')
    o.append(f'          <h3 class="pnco-c__t">{e(c["title"])}</h3>')
    if c.get('subtitle'):
        o.append(f'          <p class="pnco-c__s">{e(c["subtitle"])}</p>')
    if c.get('summary'):
        o.append(f'          <p class="pnco-c__d">{e(c["summary"])}</p>')
    o.append(f'          <p class="pnco-c__m">{meta(c, ls)}</p>')
    o.append('          <details class="pnco-out"><summary>The outline</summary>')
    o.append('            <ol class="pnco-ls">')
    for l in ls:
        s = f'<small>{e(l["summary"])}</small>' if l.get('summary') else ''
        o.append(f'              <li><b>{e(l["title"])}</b>{s}</li>')
    o.append('            </ol>')
    oc = [x for x in (c.get('outcomes') or []) if str(x).strip()]
    if oc:
        o.append('            <p class="pnco-sub">You will be able to</p>')
        o.append('            <ul class="pnco-oc">' + ''.join(f'<li>{e(x)}</li>' for x in oc) + '</ul>')
    au = [x for x in (c.get('audience') or []) if str(x).strip()]
    if au:
        o.append('            <p class="pnco-sub">For</p>')
        o.append('            <ul class="pnco-aud">' + ''.join(f'<li>{e(x)}</li>' for x in au) + '</ul>')
    o.append('          </details>')
    o.append(f'          <div class="pnco-c__f"><p class="pnco-c__p">{usd(c["price_usd"])}<small>a place</small></p>'
             f'<a class="pnco-btn pnco-btn--sm" href="{APP}course/{e(c["id"])}" target="_blank" rel="noopener">'
             f'{"Take a place" if is_open else "Reserve a place"}</a></div>')
    o.append('        </article>')
    return '\n'.join(o)


def flag(c):
    ls = c['lessons']
    o = ['        <div class="pnco-flag" id="pncoFlag" aria-live="polite">']
    o.append('          <p class="pnco-flag__k"><i class="pnco-dot"></i>'
             + ('Open now &middot; The flagship course' if c['id'] == FLAGSHIP else 'Open now') + '</p>')
    o.append(f'          <p class="pnco-flag__t">{e(c["title"])}</p>')
    bits = [plural(len(ls), 'lesson', 'lessons')]
    if minutes(ls):
        bits.append(f'{minutes(ls)} minutes')
    if c.get('level'):
        bits.append(e(c['level']))
    o.append(f'          <p class="pnco-flag__m"><span>{" &middot; ".join(bits)}</span><b class="pnco-flag__p">{usd(c["price_usd"])}</b></p>')
    o.append('          <ol>')
    for l in ls:
        free = '<em class="pnco-free">Free</em>' if l.get('preview') else ''
        mins = f'<small>{int(l["minutes"])} min</small>' if l.get('minutes') else ''
        o.append(f'            <li><span>{e(l["title"])}{free}</span>{mins}</li>')
    o.append('          </ol>')
    first = 'Start the free first lesson' if ls and ls[0].get('preview') else 'Take a place'
    o.append(f'          <div class="pnco-flag__acts"><a class="pnco-btn" href="{APP}course/{e(c["id"])}" target="_blank" rel="noopener">{first}</a>'
             f'<a class="pnco-flag__more" href="#course-{e(c["id"])}">The outline</a></div>')
    o.append('          <p class="pnco-flag__n">The first lesson is free for members. Joining Perfect Nations is free.</p>')
    o.append('        </div>')
    return '\n'.join(o)


def build():
    d = json.loads(DATA.read_text(encoding='utf-8'))
    cs = sorted([c for c in d['courses'] if c.get('status') != 'hidden'], key=lambda c: c['position'])
    for c in cs:
        assert re.fullmatch(r'[a-z0-9-]{3,60}', c['id']), c['id']
        assert c['track'] in dict(TRACKS), c['track']
        assert int(c['price_usd']) > 0, c['id']
    opened = [c for c in cs if c['status'] == 'open']
    fl = next((c for c in opened if c['id'] == FLAGSHIP), opened[0] if opened else None)
    counts = {t: sum(1 for c in cs if c['track'] == t) for t, _ in TRACKS}
    tabs = [f'          <button type="button" class="pnco-tab" data-track="all" aria-pressed="true">All <i>{len(cs)}</i></button>']
    for t, name in TRACKS:
        hid = '' if counts[t] else ' hidden'
        tabs.append(f'          <button type="button" class="pnco-tab" data-track="{t}" aria-pressed="false"{hid}>{e(name)} <i>{counts[t]}</i></button>')
    teacher = d['programme']['teacher']
    rep = {
        'VERSION': VERSION,
        'DATE': date.today().isoformat(),
        'STYLE': (SRC / 'style.css').read_text(encoding='utf-8').strip(),
        'SCRIPT': (SRC / 'script.js').read_text(encoding='utf-8').strip(),
        'FLAGSHIP_ID': FLAGSHIP,
        'N_COURSES': str(len(cs)),
        'N_LESSONS': str(sum(len(c['lessons']) for c in cs)),
        'N_TRACKS': str(sum(1 for t in counts if counts[t])),
        'FROM_PRICE': usd(min(int(c['price_usd']) for c in cs)),
        'FLAG': flag(fl) if fl else '        <div class="pnco-flag" id="pncoFlag" hidden></div>',
        'BASE': '\n'.join(f'          <li>{STAR}<span>{b}</span></li>' for b in BASE),
        'TABS': '\n'.join(tabs),
        'CARDS': '\n'.join(card(c) for c in cs),
        'OPEN_LINE': e(open_line(len(opened), len(cs))),
        'TERMS': e(TERMS),
        'AI_NOTE': e(d['programme']['note']),
        'PHOTO': PHOTO,
        'TEACHER': e(teacher['name']),
        'TEACHER_TITLE': e(teacher['title']),
        'BIO': e(teacher['bio']),
    }
    page = (SRC / 'template.html').read_text(encoding='utf-8')
    for k, v in rep.items():
        page = page.replace('{{' + k + '}}', v)
    left = re.findall(r'\{\{[A-Z_]+\}\}', page)
    assert not left, left
    page = page.encode('ascii', 'xmlcharrefreplace').decode('ascii')
    OUT.write_text(page, encoding='utf-8')
    print(f'wrote {OUT.relative_to(ROOT)}: {len(page):,} bytes, {len(cs)} courses, {rep["N_LESSONS"]} lessons, flagship {fl["id"] if fl else "none"}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--refresh', metavar='APP_CONTENT_JSON')
    a = ap.parse_args()
    if a.refresh:
        refresh(a.refresh)
    build()
