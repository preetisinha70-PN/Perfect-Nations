#!/usr/bin/env python3
"""Previews and the parity check for pages/courses.html (tools/build_courses.py).

    python3 tools/preview_courses.py --out /tmp/previews [--fonts DIR]

1. Parity: the page is loaded with the database answering the same catalogue as data/courses.json. The live redraw
   (script.js) must leave the catalogue, the flagship card, the counts and the open line exactly as the build drew them
   (tag, class, id, link, track, hidden and text, element by element).
2. Follows the app: the database answers a changed catalogue (a second course open, a new price, a hidden course);
   the page must show it.
3. Previews: laptop (1440 px) and phone (390 px), full page, the first phone screen, and a phone shot with one outline
   open; script errors and sideways scroll are reported.
"""
import argparse
import copy
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from preview_page import font_css, stand_in  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / 'pages' / 'courses.html'
DATA = ROOT / 'data' / 'courses.json'
DB = 'https://jaehxbsqmodbbanaulbl.supabase.co/rest/v1/'

SNAP = '''() => {
  const walk = (n) => {
    if (n.nodeType === 3) { const t = n.textContent.replace(/\\s+/g, ' ').trim(); return t ? 'T:' + t : null; }
    if (n.nodeType !== 1) return null;
    const a = ['id', 'class', 'href', 'data-track', 'data-k', 'aria-pressed'].map(k => n.getAttribute(k) ? k + '=' + n.getAttribute(k) : '').filter(Boolean);
    if (n.hidden) a.push('hidden');
    return [n.tagName + '[' + a.join(' ') + ']', Array.from(n.childNodes).map(walk).filter(Boolean)];
  };
  return ['pncoList', 'pncoFlag', 'pncoStats', 'pncoTabs', 'pncoOpen'].map(id => walk(document.getElementById(id)));
}'''


def db_rows(d):
    cs, ls = [], []
    for c in d['courses']:
        cs.append({k: c.get(k) for k in ('id', 'position', 'track', 'title', 'subtitle', 'level', 'price_usd', 'status', 'summary', 'audience', 'outcomes')})
        for i, l in enumerate(c['lessons'], 1):
            ls.append({'course_id': c['id'], 'position': i, 'title': l['title'], 'summary': l.get('summary'), 'minutes': l.get('minutes'), 'is_preview': bool(l.get('preview'))})
    return [c for c in cs if c['status'] != 'hidden'], ls


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='/tmp/previews')
    ap.add_argument('--fonts')
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    data = json.loads(DATA.read_text(encoding='utf-8'))
    doc = ('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">%s</head><body>%s</body></html>'
           % (font_css(a.fonts) or '<style>body{margin:0}</style>', PAGE.read_text(encoding='utf-8')))

    changed = copy.deepcopy(data)
    for c in changed['courses']:
        if c['id'] == 'outcome-bonds':
            c['status'] = 'open'
            c['price_usd'] = 345
            for l in c['lessons']:
                l['minutes'] = 6
        if c['id'] == 'debt-swaps':
            c['status'] = 'hidden'

    def router(answer):
        def route(r):
            url = r.request.url
            if url.startswith('https://fonts.local/'):
                return r.fulfill(status=200, body=Path(url[len('https://fonts.local'):]).read_bytes(), content_type='font/woff2')
            if url.startswith(DB):
                if answer is None:
                    return r.fulfill(status=503, body='')
                cs, ls = answer
                body = cs if url[len(DB):].startswith('courses?') else ls
                return r.fulfill(status=200, body=json.dumps(body), content_type='application/json')
            if 'perfectnations.com/wp-content/uploads/' in url:
                return r.fulfill(status=200, body=stand_in(340, 340, 6), content_type='image/jpeg')
            return r.fulfill(status=404, body='')
        return route

    ok = True
    with sync_playwright() as p:
        b = p.chromium.launch()

        def load(answer, vp=None, mobile=False):
            ctx = b.new_context(viewport=vp or {'width': 1440, 'height': 900}, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
            pg = ctx.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'status of 503' not in m.text and 'status of 404' not in m.text else None)
            pg.route('**/*', router(answer))
            pg.set_content(doc, wait_until='load')
            pg.wait_for_timeout(900)
            return ctx, pg, errs

        # 1. parity
        ctx, pg, errs = load(None)
        built = pg.evaluate(SNAP)
        ctx.close()
        ctx, pg, errs2 = load(db_rows(data))
        live = pg.evaluate(SNAP)
        redrawn = pg.evaluate('document.getElementById("pncoList").innerHTML.indexOf("\\n") < 0')
        ctx.close()
        same = built == live
        print('parity, built against live redraw of the same catalogue:', 'same' if same else 'DIFFERENT', '(redrawn: %s)' % redrawn)
        if not same:
            ok = False
            for i, (x, y) in enumerate(zip(built, live)):
                if x != y:
                    print('   first difference in part', i)
                    print('   built:', json.dumps(x)[:1500])
                    print('   live: ', json.dumps(y)[:1500])
                    break
        for e in errs + errs2:
            ok = False
            print('   script error:', e)

        # 2. follows the app
        ctx, pg, errs3 = load(db_rows(changed))
        r = pg.evaluate('''() => ({
            ob: (document.querySelector('#course-outcome-bonds .pnco-tag') || {}).textContent,
            price: (document.querySelector('#course-outcome-bonds .pnco-c__p') || {}).textContent,
            meta: (document.querySelector('#course-outcome-bonds .pnco-c__m') || {}).textContent,
            swaps: !!document.getElementById('course-debt-swaps'),
            open: document.getElementById('pncoOpen').textContent,
            courses: document.querySelector('#pncoStats b[data-k=courses]').textContent,
            tab: document.querySelector('.pnco-tab[data-track=instruments] i').textContent })''')
        ctx.close()
        want = {'ob': 'Open now', 'swaps': False, 'courses': '14', 'tab': '7'}
        good = all(r[k] == v for k, v in want.items()) and '345' in r['price'] and '36 minutes' in r['meta'] and r['open'].startswith('2 courses are open')
        print('follows the app (2 open, new price, 1 hidden):', 'yes' if good else 'NO', r)
        ok = ok and good and not errs3

        # 3. previews (the database unreachable: the page as built)
        for label, vp, mobile in (('laptop', {'width': 1440, 'height': 900}, False), ('phone', {'width': 390, 'height': 844}, True)):
            ctx, pg, errs4 = load(None, vp, mobile)
            h = pg.evaluate('document.documentElement.scrollHeight')
            wide = pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1')
            if mobile:
                pg.screenshot(path=str(out / 'courses-phone-first.png'))
            pg.screenshot(path=str(out / ('courses-%s.png' % label)), full_page=True)
            print('%s: height %d px, sideways scroll: %s' % (label, h, wide))
            if mobile:
                pg.evaluate('location.hash = "#course-innovative-instruments"')
                pg.wait_for_timeout(400)
                el = pg.query_selector('#course-innovative-instruments')
                el.screenshot(path=str(out / 'courses-phone-outline.png'))
                pg.click('.pnco-tab[data-track=institutions]')
                pg.wait_for_timeout(200)
                shown = pg.evaluate('Array.from(document.querySelectorAll(".pnco-c")).filter(c => !c.hidden).length')
                print('   phone, For institutions shows %d courses' % shown)
                ok = ok and shown == 4
            ok = ok and not wide and not errs4
            for e in errs4:
                print('   script error:', e)
            ctx.close()
        b.close()
    print('ALL GOOD' if ok else 'PROBLEMS FOUND')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
