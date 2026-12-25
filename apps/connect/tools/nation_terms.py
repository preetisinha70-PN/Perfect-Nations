"""Writes src/lib/nationTerms.ts: the other names members use for a nation, and each nation's Nation Portraits.

Run from apps/connect:  python3 tools/nation_terms.py

- ALIASES: the names that also mean a nation (DRC, Ivory Coast, UK, UAE, Turkey, Burma ...). The same list is in
  private.nation_terms in the database (migration 20261217_16), which tags each post with the nations it names.
- PORTRAITS: each nation's portrait without a flag, the same picture its blueprint uses ("portrait" in
  tools/nation/<slug>.json on main, read with git from origin/main: run git fetch origin main first).
  The flag editions are retired (Preeti Sinha, President and CEO, 23 Dec 2026) and left the app on 24 Dec 2026:
  never add one back.
"""
import json
import os
import subprocess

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

def portraits():
    def git(*args):
        return subprocess.run(('git', '-C', REPO) + args, capture_output=True, text=True, encoding='utf-8', check=True).stdout
    colours = {}
    for path in git('ls-tree', '--name-only', 'origin/main', 'tools/nation/').split():
        slug = os.path.basename(path)[:-5]
        if not path.endswith('.json') or slug == 'media':
            continue
        image = (json.loads(git('show', 'origin/main:' + path)).get('portrait') or {}).get('image') or ''
        if image:
            colours[slug] = image
    return colours


def main():
    colours = portraits()
    slugs = sorted(colours)
    lines = [
        '// Written by tools/nation_terms.py: do not edit by hand.',
        '// The other names that mean a nation, and the Nation Portraits (768 px) to show when a member names one.',
        '// The same names are in private.nation_terms, which tags each post with the nations it names.',
        'export const ALIASES: Record<string, string[]> = ' + json.dumps(ALIASES, ensure_ascii=False, indent=2) + ';',
        '',
        '// The nation portraits without flags, the same pictures the blueprints use (tools/nation/<slug>.json on main). The flag',
        '// editions are retired (Preeti Sinha, President and CEO, 23 Dec 2026) and left the app on 24 Dec 2026: never add one back.',
        'export const PORTRAITS: Record<string, { colours?: string }> = {',
    ]
    for s in slugs:
        lines.append('  %s: %s,' % (json.dumps(s), json.dumps({'colours': colours[s]})))
    lines.append('};')
    out = os.path.join(APP, 'src', 'lib', 'nationTerms.ts')
    open(out, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    print('%d nations with a portrait -> %s' % (len(slugs), out))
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
