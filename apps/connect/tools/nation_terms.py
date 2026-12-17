"""Writes src/lib/nationTerms.ts: the other names members use for a nation, and each nation's Nation Portraits.

Run from apps/connect:  python3 tools/nation_terms.py

- ALIASES: the names that also mean a nation (DRC, Ivory Coast, UK, UAE, Turkey, Burma ...). The same list is in
  private.nation_terms in the database (migration 20261217_16), which tags each post with the nations it names.
- PORTRAITS: the flag edition (the nation painted with its flag) and the colours edition of each Nation Portrait,
  the 768 px copies in the perfectnations.com Media Library. The flag editions come from tools/build_nations.py
  (FLAG_EDITION, the 41 of December 2026) and from tools/nation/<slug>.json ("flag_portrait"); the colours editions
  from art/catalogue.json (the 40 of October 2026) and tools/nation/<slug>.json ("portrait").
  Preeti Sinha, President and CEO, 17 Dec 2026: "when we mention a country, perhaps the flag edition of the nation
  portrait could pop up".
"""
import glob
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
REPO = os.path.dirname(os.path.dirname(APP))

ALIASES = {
    'cote-divoire': ["Côte d'Ivoire", "Cote d'Ivoire", 'Cote d’Ivoire', 'Ivory Coast'],
    'dr-congo': ['DRC', 'Democratic Republic of the Congo', 'Democratic Republic of Congo', 'Congo-Kinshasa'],
    'republic-of-congo': ['Republic of Congo', 'Congo-Brazzaville', 'Congo Republic'],
    'united-states': ['USA', 'U.S.A.', 'United States of America'],
    'united-kingdom': ['UK', 'Britain', 'Great Britain'],
    'united-arab-emirates': ['UAE'],
    'turkiye': ['Turkey', 'Turkiye'],
    'czechia': ['Czech Republic'],
    'eswatini': ['Swaziland'],
    'myanmar': ['Burma'],
    'cabo-verde': ['Cape Verde'],
    'timor-leste': ['East Timor', 'Timor Leste'],
    'laos': ['Lao PDR'],
    'holy-see': ['Vatican', 'Vatican City'],
    'north-macedonia': ['Macedonia'],
    'vietnam': ['Viet Nam'],
    'sao-tome-and-principe': ['Sao Tome and Principe', 'São Tomé', 'Sao Tome'],
    'gambia': ['The Gambia'],
    'brunei': ['Brunei Darussalam'],
    'kyrgyzstan': ['Kyrgyz Republic'],
    'russia': ['Russian Federation'],
    'syria': ['Syrian Arab Republic'],
    'south-korea': ['Republic of Korea'],
    'north-korea': ['DPRK'],
    'saint-lucia': ['St Lucia', 'St. Lucia'],
    'saint-kitts-and-nevis': ['St Kitts and Nevis', 'St. Kitts and Nevis', 'St Kitts', 'St. Kitts'],
    'saint-vincent-and-the-grenadines': ['St Vincent and the Grenadines', 'St. Vincent and the Grenadines', 'St Vincent', 'St. Vincent'],
    'micronesia': ['Federated States of Micronesia'],
    'trinidad-and-tobago': ['Trinidad'],
    'antigua-and-barbuda': ['Antigua'],
    'bosnia-and-herzegovina': ['Bosnia'],
    'papua-new-guinea': ['PNG'],
}

# Flag editions not to show yet. Moldova: uploaded, held for permission to reproduce the State Flag
# (claude/nation-portraits-151-flag-edition.md, 17 Dec 2026).
HELD = {'moldova'}


def portraits():
    flag, colours = {}, {}
    src = open(os.path.join(REPO, 'tools', 'build_nations.py'), encoding='utf-8').read()
    m = re.search(r"^FLAG_EDITION = \(([^)]*)\)", src, re.M)
    for slug in re.findall(r"'([a-z0-9-]+)'", m.group(1) if m else ''):
        flag[slug] = 'https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-flag-%s-768x768.png' % slug
    cat = open(os.path.join(REPO, 'art', 'catalogue.json'), encoding='utf-8').read()
    for url, slug in re.findall(r'(https://perfectnations\.com/wp-content/uploads/2026/10/pn-portrait-([a-z0-9-]+)-768x768\.png)', cat):
        colours.setdefault(slug, url)
    for f in sorted(glob.glob(os.path.join(REPO, 'tools', 'nation', '*.json'))):
        slug = os.path.basename(f)[:-5]
        d = json.load(open(f, encoding='utf-8'))
        fp, cp = d.get('flag_portrait') or {}, d.get('portrait') or {}
        if isinstance(fp, dict) and str(fp.get('image', '')).endswith('-768x768.png'):
            flag[slug] = fp['image']
        if isinstance(cp, dict) and str(cp.get('image', '')).endswith('-768x768.png'):
            colours.setdefault(slug, cp['image'])
    for slug in HELD:
        flag.pop(slug, None)
    return flag, colours


def main():
    flag, colours = portraits()
    slugs = sorted(set(flag) | set(colours))
    lines = [
        '// Written by tools/nation_terms.py: do not edit by hand.',
        '// The other names that mean a nation, and the Nation Portraits (768 px) to show when a member names one.',
        '// The same names are in private.nation_terms, which tags each post with the nations it names.',
        'export const ALIASES: Record<string, string[]> = ' + json.dumps(ALIASES, ensure_ascii=False, indent=2) + ';',
        '',
        '// flag: the flag edition; colours: the colours edition (shown when a nation has no flag edition yet).',
        'export const PORTRAITS: Record<string, { flag?: string; colours?: string }> = {',
    ]
    for s in slugs:
        o = {}
        if s in flag:
            o['flag'] = flag[s]
        if s in colours:
            o['colours'] = colours[s]
        lines.append('  %s: %s,' % (json.dumps(s), json.dumps(o)))
    lines.append('};')
    out = os.path.join(APP, 'src', 'lib', 'nationTerms.ts')
    open(out, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    print('flag editions %d, colours editions %d, nations with a portrait %d -> %s' % (len(flag), len(colours), len(slugs), out))
    # With --sql, also print the rows of private.nation_terms for a new migration (as in 20261217_16).
    import sys
    if '--sql' in sys.argv:
        rows = []
        for slug, names in ALIASES.items():
            for n in names:
                rows.append("(%s, '%s', %d)" % ("'" + n.replace("'", "''") + "'", slug, len(n)))
        print(',\n'.join(rows))


if __name__ == '__main__':
    main()
