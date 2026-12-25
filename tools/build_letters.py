#!/usr/bin/env python3
"""Build the full Letters to the Nations (pages/letter-dear-<slug>.html) for the blueprints that become full editions.

Letters v8.2 (25 November 2026); v8.3 adds the More Letters band (tools/letters_band.py). The first 44 letters are hand files; this script writes the next ones in the same
design (the CSS, the header and the WordPress fallback of pages/letter-dear-kenya.html, v8.1.3), so a Letter reads the
same whichever nation it is written to. Brief: Project doc claude/full-blueprints-151.md (Preeti Sinha, Founder, 24 Nov 2026: "We need to develop each of the 195 blueprints as a full blueprint").

Each Letter is built from:
  tools/nation/<slug>.json   the opening paragraph and the quotation (the Letter already on the blueprint)
  tools/letters/words.json   what the nation has already built (one paragraph, every figure from its blueprint) and
                             the sources of that paragraph, and its two-letter code (the seal and the page root)
  (style 2, v8.4: words marked "style": 2 use ahead2, imagine2 and invite2 below; governance nations are written to
  their people with their status named, as data/caution.json and the cautious-tone guide ask)
  data/<slug>.json           the work ahead: the three standards furthest from reach, with their sourced figures,
                             and the five Sovereign Assets for the closing paragraph
The page root is #pn-letter-<code>; the WordPress post (slug dear-<slug>, category Letter To The Nations, one Custom
HTML block holding <div id="pn-letter-<code>"> and a fallback line) is published only after the pull request is merged.

    python3 tools/build_letters.py                 build every nation in tools/letters/words.json
    python3 tools/build_letters.py benin chad      build these only
    python3 tools/build_letters.py --posts         also write tools/letters/posts.json: for each Letter, the WordPress
                                                   post to publish after the merge (title, slug, category 643, excerpt,
                                                   one Custom HTML block with the root and a fallback line, and the meta
                                                   that keeps Jetpack from emailing subscribers)
    python3 tools/build_letters.py --manifest      also add or raise pn-letter-<code> in pages/manifest.json and set
                                                   the letter link (letter.url) in tools/nation/<slug>.json
Each run ends by writing the "More Letters to the Nations" band into every Letter (tools/letters_band.py); with
--manifest it raises the version of every Letter whose page changed.
Then: python3 tools/check_page.py pages/letter-dear-*.html, and python3 tools/build_nations.py --manifest so each
blueprint shows "Read the full letter". Never edit a built letter by hand; change the words and build again.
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
PAGES, DATA, HERE = ROOT / 'pages', ROOT / 'data', ROOT / 'tools'
VERSION = '8.4'  # 8.4: the last 131 nations (Preeti Sinha, 25 Dec 2026: the Letters to the Nations "for all nations in full as posts"), style 2 below; 8.3: the Letters are signed President and CEO, Perfect Nations; her title reads President and CEO everywhere (Preeti Sinha, 16 Dec 2026: "Yes change everywhere to President and CEO on website and app")
TEMPLATE = PAGES / 'letter-dear-kenya.html'
TEMPLATE_ROOT = 'pn-letter-ke'
ORDER = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihoods']
SHOW = {'Livelihoods': 'Livelihood'}


def ent(s):
    return html.escape(s or '', quote=True).replace('&#x27;', '&#8217;')


def text(s):
    """Plain words to HTML: escape, then curly apostrophes and quotation marks as the hand letters write them."""
    s = ent(s)
    return s.replace('&#8217;', '&#8217;').replace('’', '&#8217;').replace('“', '&#8220;').replace('”', '&#8221;').replace('—', '&#8212;')


def style(root):
    t = TEMPLATE.read_text(encoding='utf-8')
    font = re.search(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?family=Caveat[^>]*>', t).group(0)
    css = re.search(r'<style>.*?</style>', t, re.S).group(0)
    assert TEMPLATE_ROOT in css
    return font, css.replace(TEMPLATE_ROOT, root)


def lower_first(s):
    return s if re.match(r'^(\d|WHO|US\$|UN)', s) else s[:1].lower() + s[1:]


def plain_note(g):
    """One standard's figure as a clause a reader can follow, from its note in data/<slug>.json."""
    n, disp = (g.get('note') or '').strip(), (g.get('display') or '').strip()
    n = re.sub(r';\s*\d{4},\s*dated$', '', n)
    n = re.sub(r',\s*dated$', '', n)
    n = re.sub(r';\s*(19|20)\d{2}$', '', n)
    n = re.sub(r'\s*\(\d{4}\)', '', n)
    n = n.replace('; safely managed sanitation is not measured', '')
    n = n.replace('against the Living Line of 1,000', 'against the 1,000 a decent life needs')
    n = re.sub(r'^About ([\d,.]+) kWh of electricity a person a year', r'each of you uses about \1 kWh of electricity a year', n)
    if n.startswith('Not food insecure; '):
        n = n[len('Not food insecure; '):]
    m = re.match(r'^Above (.+?); ([\d.]+%) live below it$', n)
    if m:
        n = '%s live below %s' % (m.group(2), m.group(1))
    if n.startswith('City dwellers outside slums; '):
        n = n[len('City dwellers outside slums; '):].replace('live in slums', 'of city dwellers live in slums')
    if n == 'Safely managed drinking water':
        n = '%s have safely managed drinking water' % disp
    elif n.startswith('Safely managed sanitation'):
        n = '%s have safely managed sanitation%s' % (disp, n[len('Safely managed sanitation'):])
    elif n == 'WHO service coverage index':
        n = 'the WHO service coverage index stands at %s' % disp
    n = n.replace('; ', ', and ')
    return '%s (%s)' % (lower_first(n), g.get('source') or '')


def work_ahead(d):
    gs = [g for g in d['guarantees'] if isinstance(g.get('value'), (int, float))]
    gs.sort(key=lambda g: (g['value'], ORDER.index(g['name']) if g['name'] in ORDER else 9))
    a, b, c = gs[0], gs[1], gs[2]
    nm = lambda g: SHOW.get(g['name'], g['name'])
    s = ('The work ahead is plain, and it is worth saying plainly. %s sets your Coverage today: %s. %s and %s come next: %s; and %s. '
         'Each of them is within your reach.' % (nm(a), plain_note(a), nm(b), nm(c).lower(), plain_note(b), plain_note(c)))
    return s, [x for x in (a, b, c)]


def assets_phrase(d):
    names = [x['name'] for x in d['assets']['items'] if x.get('name')]
    parts = ['your ' + (n[4:] if n.startswith('The ') else n).lower() for n in names]
    s = ', '.join(parts[:-1]) + ' and ' + parts[-1] if len(parts) > 1 else parts[0]
    return s[:1].upper() + s[1:]


def imagine(name, d, lead):
    return ('%s: a morning when every family eats well and drinks clean water from a tap; when every home is sound and lit, '
            'and every meal is cooked on clean fuel; when every child walks to a school where a teacher is waiting, and reads with '
            'ease by the age of ten; when every mother lives a short walk from a clinic with a nurse on duty; and when every adult '
            'earns a decent living. None of this needs a miracle. %s are assets no balance sheet counts, and together they can carry '
            'every one of your citizens to food, water, shelter, energy, education, health and a livelihood.'
            % (lead % name, assets_phrase(d)))


# ---------------------------------------------------------------- style 2 (v8.4, 25 December 2026)
CAUTION = json.loads((DATA / 'caution.json').read_text(encoding='utf-8'))['nations']
THE_NAMES = {'Bahamas', 'Comoros', 'Dominican Republic', 'Holy See', 'Maldives', 'Marshall Islands', 'Netherlands',
             'Solomon Islands', 'United Arab Emirates', 'United Kingdom', 'United States'}
# lines of an asset ledger that are finance, not assets a balance sheet leaves out
FINANCE = {'The Debt Ceiling', 'The Credit', 'The Borrowing Power', 'The Bond Market', 'The Green Bond Programme',
           'The Income', 'The Bank', 'The Property'}


def the_name(name):
    return 'the ' + name if name in THE_NAMES else name


def governed(slug):
    return CAUTION.get(slug, {}).get('register') == 'governance'


def closed(slug):
    """Comprehensive US sanctions: no invitation and no Design Studio button."""
    return CAUTION.get(slug, {}).get('us_sanctions') == 'comprehensive'


def gaps2(d):
    """The standards still short, the one the blueprint names first (coverage.set_by) at the head. The WHO index is
    an index, not a share of people, so it is named only below 80."""
    gs = [g for g in d['guarantees'] if isinstance(g.get('value'), (int, float)) and g['value'] < 97
          and not (g['name'] == 'Health' and g['value'] >= 80)]
    first = (d.get('coverage') or {}).get('set_by') or ''
    gs.sort(key=lambda g: (g['name'].rstrip('s') != first.rstrip('s'), g['value']))
    return gs[:3]


def note2(g):
    s = plain_note(g)
    m = re.search(r', and ([\d.]+)% of city dwellers live in slums( \(UN-Habitat, 2022\))?', s)
    if m:  # the slum figure is UN-Habitat's, not the sanitation source's: named as such, and only where it is large
        s = s.replace(m.group(0), '')
        if float(m.group(1)) >= 15:
            s += ', and %s%% of city dwellers live in slums (UN-Habitat)' % m.group(1)
    return s


def ahead2(d, gs, gov):
    if not gs:
        return ''
    nm = [SHOW.get(g['name'], g['name']) for g in gs]
    s = 'The work ahead is plain, and it is worth saying plainly. %s is furthest from reach: %s.' % (nm[0], note2(gs[0]))
    if len(gs) == 2:
        s += ' %s comes next: %s.' % (nm[1], note2(gs[1]))
    elif len(gs) == 3:
        s += ' %s and %s come next: %s; and %s.' % (nm[1], nm[2].lower(), note2(gs[1]), note2(gs[2]))
    return s if gov else s + (' It is within your reach.' if len(gs) == 1 else ' Both are within your reach.' if len(gs) == 2 else ' Each of them is within your reach.')


def picture(g):
    n = g.get('note') or ''
    return {
        'Food': 'when no one at any table wonders about the next meal',
        'Water': 'when every tap runs with safe water',
        'Shelter': 'when every family in the city lives in a sound home' if n.startswith('City dwellers outside') else 'when every home has safe sanitation',
        'Energy': 'when every meal is cooked on clean fuel' if re.search(r'(9[5-9][\d.]*|100)% have electricity', n) else 'when every home has power it can count on, and every meal is cooked on clean fuel',
        'Education': 'when every child leaves primary school a reader' if 'read' in n else 'when every young person finishes lower secondary school',
        'Health': 'when a nurse and the right medicine are close to every home',
        'Livelihoods': 'when every household has an income it can live on',
    }[g['name']]


def assets2(d, gov=False):
    out = FINANCE | ({'The People', 'The Diaspora', 'The Visitors'} if gov else set())  # people do not belong to anyone
    names = [x['name'] for x in d['assets']['items'] if x.get('name') and x['name'] not in out]
    parts = ['your ' + {'The Diaspora': 'people abroad', 'The Oil and Gas': 'oil and gas'}.get(n, re.sub('^The ', '', n).lower()) for n in names]
    s = ', '.join(parts[:-1]) + ' and ' + parts[-1] if len(parts) > 1 else parts[0]
    return s[:1].upper() + s[1:]


def imagine2(slug, name, d, gs, gov):
    pics = '; '.join(picture(g) for g in gs)
    pics = re.sub(r'; (?=[^;]*$)', '; and ', pics) if len(gs) > 1 else pics
    base = 'the BASE standards, the Basic Standards for Everyone: food, water, shelter, energy, education, health and livelihood'
    if gov:
        how = 'Through independent, monitored channels%s, finance could reach households, clinics, farmers and schools directly, and help every one of you toward %s.' % (
            ', and only where sanctions allow' if closed(slug) or 'sanctions' in json.dumps(d).lower() else '', base)
        return 'Imagine Perfect %s: a morning %s. %s belong to you, the people of %s. %s' % (name, pics, assets2(d, True), the_name(name), how)
    return ('Now imagine Perfect %s: a morning %s. None of this needs a miracle. %s are assets no balance sheet counts, and '
            'together they can carry every one of you to %s.' % (name, pics, assets2(d), base))


def status2(slug, name):
    """The constraint, named early (steward-standard, Cautious tone, rule 1), and its source."""
    c = CAUTION[slug]
    if c.get('freedom_house') is not None:
        return ('We write to you, the people of %s. Freedom House rates the country Not Free, at %d out of 100 '
                'in 2026.' % (the_name(name), c['freedom_house']), ['Freedom House, Freedom in the World 2026', 'https://www.freedomhouse.org/country/Scores'])
    if c.get('hotspot_rank'):
        return ('We write to you, the people of %s, in the middle of a humanitarian emergency.' % the_name(name),
                ['Perfect Nations Hotspots (INFORM Severity Index, September 2026)', 'https://perfectnations.com/hotspots/'])
    return ('We write to you, the people of %s. The Democracy Index of the Economist Intelligence Unit rates '
            'the system of government authoritarian (2025).' % the_name(name), ['EIU Democracy Index 2025', 'https://worldpopulationreview.com/country-rankings/democracy-index-by-country'])


def invite2(slug, name, gov):
    if closed(slug):
        return ('This letter asks nothing of you, and it offers nothing to the state. It is a record, kept in the open, of what a decent '
                'life for every one of you would take. You deserve no less than anyone on earth.')
    if gov:
        return ('So this is an invitation to the development partners and investors who already work beside you: begin with the standard '
                'furthest from reach, and publish what is delivered. People of %s who live abroad are welcome in the Perfect %s Design Studio, '
                'under a pen name if they wish. We ask no one inside the country to tell a story in public.' % (the_name(name), name))
    return ('So this is an invitation. Bring your vision, your story and your ideas to the Perfect %s Design Studio, and join our '
            'community of Co-Designers. Perfect %s will not be designed for you. It will be designed by you.' % (name, name))


def dump_like(obj, original):
    """JSON written in the same layout as the file it replaces: one line, or indented by the same number of spaces."""
    lines = original.rstrip('\n').split('\n')
    if len(lines) == 1:
        return json.dumps(obj, ensure_ascii=False) + '\n'
    return json.dumps(obj, ensure_ascii=False, indent=len(lines[1]) - len(lines[1].lstrip(' '))) + '\n'


def first_sentence(s):
    m = re.match(r'^(.+?[.!?])(\s|$)', s)
    return m.group(1) if m else s


def build(slug, w, man, today):
    d = json.loads((DATA / ('%s.json' % slug)).read_text(encoding='utf-8'))
    p = json.loads((HERE / 'nation' / ('%s.json' % slug)).read_text(encoding='utf-8'))
    name, code = d['nation'], w['iso2'].upper()
    root = 'pn-letter-%s' % code.lower()
    opening = p['letter']['paras'][0]
    if '…' in opening or '<' in opening:
        raise SystemExit('%s: the opening of the Letter is shortened or holds markup; write it in full first' % slug)
    two = w.get('style') == 2
    gov = two and governed(slug)
    dear, extra = name, []
    if two:
        used = gaps2(d)
        built = w['built']
        if gov:
            line, src_ = status2(slug, name)
            built, extra, dear = line + ' ' + built, [src_], 'people of ' + the_name(name)
        paras = [opening, built, w.get('ahead') or ahead2(d, used, gov), w.get('imagine') or imagine2(slug, name, d, used, gov)]
    else:
        ahead, used = work_ahead(d)
        paras = [opening, w['built'], ahead, imagine(name, d, w.get('imagine_lead') or 'Now imagine Perfect %s')]
    invite = ('So this is an invitation. Bring your vision, your story and your solutions to the Perfect %s Design Studio, '
              'and join the Co-Designers who are already imagining what comes next. Perfect %s will not be designed for you. '
              'It will be designed by you.' % (name, name))
    if two:
        invite = invite2(slug, name, gov)
    bp = (man['pages'].get(p['root']) or {}).get('url') or 'https://perfectnations.com/blueprints/%s/' % slug
    src, seen = [], set()
    for label, url in [tuple(x) for x in extra + w['sources']] + [('%s: %s' % (g.get('source'), SHOW.get(g['name'], g['name']).lower()), g.get('url')) for g in used]:
        if url and url.startswith('https://') and url not in seen:
            seen.add(url)
            src.append('<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (ent(url), text(label)))
    src.append('<a href="%s#bp-sources" target="_blank" rel="noopener noreferrer">every other figure: the %s blueprint</a>' % (ent(bp), text(name)))
    font, css = style(root)
    head = ('<!-- PERFECT NATIONS . LETTERS TO THE NATIONS . DEAR %s . v8 LETTER . %s . v%s (%s): built by tools/build_letters.py in the design of the '
            'hand letters (v8.1.3): never edit by hand . The letterhead carries the registered mark, Perfect Nations&#174; . Signed by Preeti Sinha, '
            'Founder . WordPress post, slug dear-%s, category Letters to the Nations, one Custom HTML block -->\n'
            '<!-- Excerpt: %s -->\n' % (name.upper(), today, VERSION, today, slug, first_sentence(opening)))
    body = ''.join('    <p class="lt-p">%s</p>\n' % text(x) for x in paras)
    out = (head + font + '\n' + css + '\n\n'
           '<div id="%s">\n'
           '  <a class="lt-back" href="%s" target="_blank" rel="noopener noreferrer">The %s blueprint</a>\n'
           '  <article class="lt-sheet" aria-labelledby="lt-dear">\n'
           '    <div class="lt-lh"><span>Perfect Nations&#174; &middot; Letters to the Nations</span><span>%s</span></div>\n'
           '    <h1 class="lt-dear" id="lt-dear">Dear %s,</h1>\n'
           '%s'
           '    <blockquote class="lt-q">%s</blockquote>\n'
           '    <p class="lt-p">%s</p>\n'
           '    <div class="lt-sig">\n'
           '      <div><p>Yours in design,</p><b>Preeti Sinha</b><p style="font-size:.92rem;margin-top:4px;">President and CEO, Perfect Nations</p></div>\n'
           '      <span class="lt-seal" aria-hidden="true"><i>Letter</i><b>%s</b></span>\n'
           '    </div>\n'
           '  </article>\n'
           '  <p class="lt-src">Sources: %s</p>\n'
           '  <div class="lt-next">\n'
           '%s'
           '    <a class="lt-btn lt-btn--line" href="%s" target="_blank" rel="noopener noreferrer">Read the %s blueprint</a>\n'
           '  </div>\n'
           '</div>\n'
           % (root, ent(bp), text(name), text(name), text(dear), body, text(p['letter']['quote']), text(invite), code,
              ' &middot; '.join(src),
              '' if two and closed(slug) else '    <a class="lt-btn" href="%s#bp-dataroom" target="_blank" rel="noopener noreferrer">Enter the Design Studio</a>\n' % ent(bp),
              ent(bp), text(name)))
    out = out.encode('ascii', 'xmlcharrefreplace').decode('ascii')  # the pages are plain ASCII, as the checks require
    f = PAGES / ('letter-dear-%s.html' % slug)
    out = TS.unlink(out)
    f.write_text(out, encoding='utf-8')
    return f, root, name


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    words = json.loads((HERE / 'letters' / 'words.json').read_text(encoding='utf-8'))
    slugs = args or [k for k in words if not k.startswith('_')]
    mpath = PAGES / 'manifest.json'
    mtxt = mpath.read_text(encoding='utf-8')
    man = json.loads(mtxt)
    today = date.today().isoformat()
    posts = []
    before = {}
    for slug in slugs:
        r = 'pn-letter-%s' % words[slug]['iso2'].lower()
        f = PAGES / ('letter-dear-%s.html' % slug)
        before[r] = f.read_text(encoding='utf-8') if f.exists() else ''
    for slug in slugs:
        f, root, name = build(slug, words[slug], man, today)
        bp = 'https://perfectnations.com/blueprints/%s/' % slug
        opening = json.loads((HERE / 'nation' / ('%s.json' % slug)).read_text(encoding='utf-8'))['letter']['paras'][0]
        dear = 'people of ' + the_name(name) if words[slug].get('style') == 2 and governed(slug) else name
        posts.append({'title': 'Dear %s' % dear, 'slug': 'dear-%s' % slug, 'status': 'publish', 'categories': [643],
                      'excerpt': first_sentence(opening),
                      'content': '<!-- wp:html -->\n<div id="%s"><p>Dear %s, the full letter from Perfect Nations is loading. '
                                 '<a href="%s">Read the %s blueprint</a>.</p></div>\n<!-- /wp:html -->' % (root, ent(dear), bp, ent(name)),
                      'meta': {'_jetpack_dont_email_post_to_subs': '1'}})
        print('%s: %d characters' % (f.relative_to(ROOT), len(f.read_text(encoding='utf-8'))))
        if '--manifest' in sys.argv:
            url = 'https://perfectnations.com/dear-%s/' % slug
            man['pages'][root] = {'file': 'pages/letter-dear-%s.html' % slug, 'version': (man['pages'].get(root) or {}).get('version') or VERSION,
                                  'title': 'Letter: Dear %s' % name, 'url': url}
            np_ = HERE / 'nation' / ('%s.json' % slug)
            nt = np_.read_text(encoding='utf-8')
            nj = json.loads(nt)
            if nj['letter'].get('url') != url:
                nj['letter']['url'] = url
                np_.write_text(dump_like(nj, nt), encoding='utf-8')
    sys.path.insert(0, str(HERE))
    import letters_band
    changed = letters_band.run(man, before)
    print('More Letters band: %d Letter pages changed' % len(changed))
    if '--manifest' in sys.argv:
        for r in changed:
            man['pages'][r]['version'] = letters_band.bump(man['pages'][r].get('version'))
    if '--posts' in sys.argv:
        (HERE / 'letters' / 'posts.json').write_text(json.dumps({'about': 'WordPress posts for the Letters built by tools/build_letters.py. Publish each only after the pull request that adds its page is merged (Settings > Perfect Nations Live > Refresh now, then LiteSpeed Cache > Purge All).', 'posts': posts}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print('tools/letters/posts.json: %d posts' % len(posts))
    if '--manifest' in sys.argv:
        mpath.write_text(dump_like(man, mtxt), encoding='utf-8')
        print('pages/manifest.json: %d letters' % len([k for k in man['pages'] if k.startswith('pn-letter-')]))


if __name__ == '__main__':
    main()
