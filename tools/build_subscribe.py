#!/usr/bin/env python3
"""Fill the static five deals and the edition of pages/subscribe.html from data/ticker.json.

The page reads data/ticker.json again after it loads (cache 'no-cache'), so this copy only shows
when the live file cannot be read. Run from the repository root:  python3 tools/build_subscribe.py
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import trusted_sources as TS  # noqa: E402  (24 Dec 2026: no link to a blocked source)
PART = ROOT / 'pages' / 'subscribe.html'
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']


def a(text):
    text = re.sub(r'\s+', ' ', str(text)).strip().replace("'", '’')
    return html.escape(text, quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def day(iso):
    y, m, d = iso.split('-')
    return '%d %s %s' % (int(d), MON[int(m) - 1], y)


def put(page, name, body, inline=False):
    pat = re.compile(r'(<!-- GENERATED:%s -->)(.*?)(<!-- /GENERATED:%s -->)' % (name, name), re.S)
    if not pat.search(page):
        sys.exit('marker GENERATED:%s not found' % name)
    sep = '' if inline else '\n'
    return pat.sub(lambda m: m.group(1) + sep + body + sep + m.group(3), page, count=1)


def main():
    tk = json.loads((ROOT / 'data' / 'ticker.json').read_text(encoding='utf-8'))
    items = [d for d in tk.get('items', []) if d.get('nation') and (d.get('line') or d.get('title'))][:5]
    if len(items) < 3:
        sys.exit('data/ticker.json: fewer than three deals')
    rows = []
    for i, d in enumerate(items):
        url = str(d.get('url') or '')
        url = url if re.match(r'^https://[^\s"<>]+$', url) else ''
        n = '%02d' % (i + 1) + (' &#183; %s' % a(d['signal']) if d.get('signal') else '')
        k = a(d['nation']) + (' &#183; %s' % day(d['date']) if re.match(r'^\d{4}-\d{2}-\d{2}$', str(d.get('date', ''))) else '')
        src = ('<a href="%s" target="_blank" rel="noopener">%s</a>' % (a(url), a(d.get('source') or 'Source'))) if url else a(d.get('source', ''))
        rows.append('<li class="pnsb-d"><span class="n">%s</span><span class="k">%s</span>%s<span class="t">%s</span>'
                    '<span class="s">%sSource: %s</span></li>' % (
                        n, k, '<span class="f">%s</span>' % a(d['figure']) if d.get('figure') else '',
                        a(d.get('line') or d.get('title')), (a(d['type']) + ' &#183; ') if d.get('type') else '', src))
    page = PART.read_text(encoding='utf-8')
    page = put(page, 'SUB-DEALS', '\n'.join(rows))
    up = str(tk.get('updated', ''))
    if re.match(r'^\d{4}-\d{2}-\d{2}$', up):
        page = put(page, 'SUB-EDITION', '<p class="pnsb-ed" data-k="edition">The wire, %s%s</p>' % (
            day(up), (', ' + a(tk['edition'])) if tk.get('edition') else ''), inline=True)
    if any(ord(c) > 126 for c in page):
        sys.exit('non-ASCII character in pages/subscribe.html')
    page = TS.unlink(page)
    PART.write_text(page, encoding='utf-8')
    print('pages/subscribe.html: %d deals written in' % len(items))


if __name__ == '__main__':
    main()
