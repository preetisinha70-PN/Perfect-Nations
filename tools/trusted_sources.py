"""Trusted sources: the one rule every Perfect Nations builder uses before a link leaves perfectnations.com.

Decided by Preeti Sinha, President and CEO, 19 December 2026 ("Yes do 1 and 2"): cite and link only trusted sources
(development banks and finance institutions, governments and central banks, the UN family, regulators' disclosure
systems and a few major news agencies), and keep news articles private, held on file for checking. The lists are
data/trusted-sources.json and data/blocked-sources.json; the database keeps the same rule in public.is_trusted_url().

    from trusted_sources import trusted
    trusted('https://www.afdb.org/en/news/...')   # True
    trusted('https://www.thevaluechainng.com/...')   # False
"""
import html
import json
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent


def _load(name):
    try:
        return json.loads((ROOT / 'data' / name).read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {}


_T = _load('trusted-sources.json')
_B = _load('blocked-sources.json')
DOMAINS = tuple(sorted({d.lower() for d in _T.get('domains', [])}))
LABELS = tuple(_T.get('labels', ['gov', 'gob', 'gouv']))
EXCLUDE = tuple(_T.get('exclude_country_domains', {}).keys())
BLOCKED = tuple(sorted({d.lower() for g in _B.get('groups', []) for d in g.get('domains', {})}))
# Private leads only (24 Dec 2026, Preeti Sinha: "Unblock the 4 private sites"): read to find a deal, never cited or linked.
LEADS = tuple(sorted(d.lower() for d in _B.get('leads_only', {}).get('domains', {})))
# Found on public malware and phishing lists, 19 Dec 2026 (private.domain_checks): never linked until cleared.
WATCH = ('ecseonline.com', 'fsdafrica.org', 's3-eu-west-1.amazonaws.com', 'microinvest.md',
         # 24 Dec 2026: on a public phishing or malware list that day (perhaps false alarms); unlinked until checked
         # (pratham.org, Pratham's own site, came off the same day at the President and CEO's word)
         'seedsindia.org', 'assnat.cm')


def host(url):
    h = urlparse(str(url or '')).netloc.lower().split(':')[0]
    return h[4:] if h.startswith('www.') else h


def _under(h, d):
    return h == d or h.endswith('.' + d)


def blocked(url):
    h = host(url)
    return bool(h) and any(_under(h, d) for d in BLOCKED + LEADS + WATCH)


def trusted(url):
    """True when a link may leave perfectnations.com: https, not blocked, and a trusted domain or a government site."""
    u = str(url or '')
    if not u.startswith('https://'):
        return False
    h = host(u)
    if not h or blocked(u):
        return False
    if _under(h, 'perfectnations.com') or any(_under(h, d) for d in DOMAINS):
        return True
    parts = h.split('.')
    return any(x in parts for x in LABELS) and parts[-1] not in EXCLUDE


import re  # noqa: E402

_PAREN = re.compile(r'\s*\(([^()]*)\)')


def publisher(label):
    """The publisher a source label names ("Hurriyet Daily News, 16 Dec 2026" -> "Hurriyet Daily News")."""
    return str(label or '').split(',')[0].split('\u201c')[0].split(' (')[0].strip()


def held_names(sources):
    """The publishers of a Deal Note's sources that are not trusted: their names are never printed."""
    return sorted({publisher(s.get('label') or s.get('text')) for s in (sources or [])
                   if not trusted(s.get('url')) and len(publisher(s.get('label') or s.get('text'))) > 3}, key=len, reverse=True)


def scrub(text, names):
    """Drops the citations of held sources from a text: inside brackets, a part naming one of them goes, and an
    empty bracket goes with it ("12 years (Hurriyet Daily News; Turkiye Today)" -> "12 years")."""
    if not names or not isinstance(text, str) or '(' not in text:
        return text

    def one(m):
        keep = [x for x in m.group(1).split(';')
                if not any(n in x and len(x.strip()) <= len(n) + 24 for n in names)]
        return (' (%s)' % ';'.join(keep).strip()) if keep and ''.join(keep).strip() else ''
    return _PAREN.sub(one, text)


def scrub_note(d):
    """A Deal Note with the citations of its held sources taken out of its text (19 Dec 2026)."""
    names = held_names(d.get('sources'))
    if not names:
        return d
    d = dict(d)
    for k in ('standfirst', 'caption', 'figure', 'view', 'advises', 'challenge', 'kick'):
        if isinstance(d.get(k), str):
            d[k] = scrub(d[k], names)
    for k in ('terms', 'figures'):
        if isinstance(d.get(k), list):
            d[k] = [[x[0], scrub(x[1], names)] + list(x[2:]) if isinstance(x, list) and len(x) > 1 else x for x in d[k]]
    if isinstance(d.get('body'), list):
        d['body'] = [scrub(x, names) for x in d['body']]
    return d


_A = re.compile(r'<a\b([^>]*?)\bhref=(\\?")(https?://[^"\\]+)\\?"([^>]*)>(.*?)(<\\?/a>)', re.S)


def unlink(page):
    """24 Dec 2026 (Preeti Sinha, President and CEO: "Yes" to removing every link to a blocked source). Takes the link
    off every blocked source in a built page and keeps the words. Beside a Deal Note, the outside link goes entirely:
    the Deal Note carries the deal."""
    def one(m):
        if not blocked(html.unescape(m.group(3))):
            return m.group(0)
        if re.search(r'class=\\?"(?:bpx|pnnw)-ext\b', m.group(1) + m.group(4)):
            return ''
        rest = re.sub(r'\s*\b(?:target|rel|title|aria-label)=(\\?").*?\1', '', m.group(1) + m.group(4)).strip()
        return '<a%s>%s%s' % (' ' + rest if rest else '', m.group(5), m.group(6))
    page = _A.sub(one, page)
    return re.sub(r'(<p class="pnnw-s">[^<]*?)\s*(?:&#183;|\u00b7)\s*</p>', r'\1</p>', page)


def held_js(text):
    """The blocked domains a nation's own file links to, for the page script that draws links while a page is open
    (tools/nation/script.js). Only those: a page never carries the whole blocked list, which scanners could misread."""
    hosts = {host(u) for u in re.findall(r'https?://[^"\\\s]+', text)}
    return json.dumps(sorted(d for d in set(BLOCKED + LEADS + WATCH) if any(_under(h, d) for h in hosts)), separators=(',', ':'))


def js_list():
    """The rule as the page script reads it (one JSON object)."""
    return json.dumps({'d': list(DOMAINS), 'l': list(LABELS), 'x': list(EXCLUDE), 'b': list(BLOCKED + LEADS + WATCH)},
                      separators=(',', ':'))


if __name__ == '__main__':
    import sys
    for u in sys.argv[1:]:
        print(trusted(u), u)
