#!/usr/bin/env python3
"""Refresh the generated blocks of the Perfect Nations Design Studio page, pages/design-studio.html
(the ReDesign Studio until v9.0, 6 Dec 2026).

The page is edited by hand, except two blocks that this script writes in place:
  GENERATED:RULE     the style of the gold line, copied from pages/home-rule.html (the line itself,
                     <div class="pn-rule">, sits before the close; since v6.2, 9 Nov 2026, it
                     replaces the painted botanical seam, the Steward-General's decision)
  GENERATED:NATIONS  the finder of the nation Design Studios, one entry per published
                     blueprint in pages/manifest.json

Run from the repository root:  python3 tools/build_studio.py
Then run tools/check_page.py on the page, raise "pn-ds" in pages/manifest.json and open a pull
request "For approval: ReDesign Studio vX.Y, [what changed]". The ReDesign Studio Steward
(skill steward-redesign-studio) runs this.
"""
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / 'pages'
PAGE = PAGES / 'design-studio.html'

def fold(text):
    """One alphabetical order across the site: letters only, accents set aside (Côte d’Ivoire with C, Türkiye with T),
    on the request of Preeti Sinha, Founder, 21 November 2026."""
    return ''.join(c for c in unicodedata.normalize('NFD', text) if not unicodedata.combining(c)).lower()



def ascii_html(text):
    """Escape for HTML and turn every non-ASCII character into a numeric entity."""
    return html.escape(text, quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def nations():
    data = json.loads((PAGES / 'manifest.json').read_text(encoding='utf-8'))
    seen, out = set(), []
    for key, entry in data.get('pages', {}).items():
        if not isinstance(entry, dict) or '@' in key:
            continue
        if not entry.get('file', '').startswith('pages/blueprint-'):
            continue
        url = entry.get('url', '')
        if not url or url in seen:
            continue
        seen.add(url)
        name = re.sub(r'\s*blueprint\b.*$', '', entry.get('title', ''), flags=re.I).strip()
        out.append((name, url))
    out.sort(key=lambda p: fold(p[0]))
    return out


def nations_block():
    rows = nations()
    opts = '\n'.join('            <option value="%s">%s</option>' % (ascii_html(u), ascii_html(n)) for n, u in rows)
    return ('          <label for="ds-nation">Find a nation&#8217;s Design Studio &middot; <b>%d open</b></label>\n'
            '          <select id="ds-nation" name="nation" required>\n'
            '            <option value="">Choose your nation</option>\n%s\n'
            '          </select>' % (len(rows), opts)), len(rows)


def rule_block():
    code = (PAGES / 'home-rule.html').read_text(encoding='utf-8').strip()
    code = re.sub(r'^\s*<!--.*?-->\s*', '', code, count=1, flags=re.S)  # drop the part banner
    return code


def put(page, name, body):
    pat = re.compile(r'(<!-- GENERATED:%s\b[^>]*-->)(.*?)(<!-- /GENERATED:%s -->)' % (name, name), re.S)
    if not pat.search(page):
        sys.exit('marker GENERATED:%s not found in %s' % (name, PAGE.name))
    return pat.sub(lambda m: m.group(1) + '\n' + body + '\n' + m.group(3), page, count=1)


def main():
    page = PAGE.read_text(encoding='utf-8')
    block, count = nations_block()
    page = put(page, 'NATIONS', block)
    page = put(page, 'RULE', rule_block())
    first = re.search(r'\bid\s*=\s*["\'](pn-[a-z0-9-]+)["\']', page, re.I)
    if not first or first.group(1) != 'pn-ds':
        sys.exit('the first pn- id must be pn-ds, found %s' % (first.group(1) if first else None))
    bad = [(i, c) for i, c in enumerate(page) if ord(c) > 126]
    if bad:
        sys.exit('non-ASCII characters in the page: %r' % bad[:5])
    PAGE.write_text(page, encoding='utf-8')
    print('pages/design-studio.html', len(page), 'characters,', count, 'nation Studios')


if __name__ == '__main__':
    main()
