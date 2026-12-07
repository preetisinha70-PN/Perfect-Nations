#!/usr/bin/env python3
"""Read the World Bank figures every Data Room needs, for every nation, straight from the World Bank API, and keep them
in data/world-bank/indicators.json (public World Bank data, each value with its year).

Preeti Sinha, Founder, 6 Dec 2026: a Data Room for every nation by 31 December 2026, the Living Line priced by one
method for all. The Stewards' tools cannot reach api.worldbank.org one nation at a time, so the workflow
.github/workflows/world-bank-data.yml runs this on GitHub's own machines (by hand, every Monday, and when this file
changes) and commits the file to main when a value changed. tools/living_line.py <slug> --repo reads it.

Source: World Bank, World Development Indicators and the country list, https://api.worldbank.org/v2 (CC BY 4.0).
"""
import datetime
import json
import os
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'world-bank', 'indicators.json')
API = 'https://api.worldbank.org/v2'
YEARS = '2015:2026'
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from living_line import METHOD_CODES, LEDGER  # noqa: E402

CODES = list(dict.fromkeys(METHOD_CODES + [c for _, _, c, _, _ in LEDGER]))
# The ISO 3166 alpha-3 code the World Bank uses for each blueprint nation (None: the World Bank publishes no data).
SLUG_ISO3 = {
    'afghanistan': 'AFG', 'albania': 'ALB', 'algeria': 'DZA', 'andorra': 'AND', 'angola': 'AGO', 'antigua-and-barbuda': 'ATG',
    'argentina': 'ARG', 'armenia': 'ARM', 'australia': 'AUS', 'austria': 'AUT', 'azerbaijan': 'AZE', 'bahamas': 'BHS',
    'bahrain': 'BHR', 'bangladesh': 'BGD', 'barbados': 'BRB', 'belarus': 'BLR', 'belgium': 'BEL', 'belize': 'BLZ',
    'benin': 'BEN', 'bhutan': 'BTN', 'bolivia': 'BOL', 'bosnia-and-herzegovina': 'BIH', 'botswana': 'BWA', 'brazil': 'BRA',
    'brunei': 'BRN', 'bulgaria': 'BGR', 'burkina-faso': 'BFA', 'burundi': 'BDI', 'cabo-verde': 'CPV', 'cambodia': 'KHM',
    'cameroon': 'CMR', 'canada': 'CAN', 'central-african-republic': 'CAF', 'chad': 'TCD', 'chile': 'CHL', 'china': 'CHN',
    'colombia': 'COL', 'comoros': 'COM', 'costa-rica': 'CRI', 'cote-divoire': 'CIV', 'croatia': 'HRV', 'cuba': 'CUB',
    'cyprus': 'CYP', 'czechia': 'CZE', 'denmark': 'DNK', 'djibouti': 'DJI', 'dominica': 'DMA', 'dominican-republic': 'DOM',
    'dr-congo': 'COD', 'ecuador': 'ECU', 'egypt': 'EGY', 'el-salvador': 'SLV', 'equatorial-guinea': 'GNQ', 'eritrea': 'ERI',
    'estonia': 'EST', 'eswatini': 'SWZ', 'ethiopia': 'ETH', 'fiji': 'FJI', 'finland': 'FIN', 'france': 'FRA', 'gabon': 'GAB',
    'gambia': 'GMB', 'georgia': 'GEO', 'germany': 'DEU', 'ghana': 'GHA', 'greece': 'GRC', 'grenada': 'GRD',
    'guatemala': 'GTM', 'guinea-bissau': 'GNB', 'guinea': 'GIN', 'guyana': 'GUY', 'haiti': 'HTI', 'holy-see': None,
    'honduras': 'HND', 'hungary': 'HUN', 'iceland': 'ISL', 'india': 'IND', 'indonesia': 'IDN', 'iran': 'IRN', 'iraq': 'IRQ',
    'ireland': 'IRL', 'israel': 'ISR', 'italy': 'ITA', 'jamaica': 'JAM', 'japan': 'JPN', 'jordan': 'JOR',
    'kazakhstan': 'KAZ', 'kenya': 'KEN', 'kiribati': 'KIR', 'kuwait': 'KWT', 'kyrgyzstan': 'KGZ', 'laos': 'LAO',
    'latvia': 'LVA', 'lebanon': 'LBN', 'lesotho': 'LSO', 'liberia': 'LBR', 'libya': 'LBY', 'liechtenstein': 'LIE',
    'lithuania': 'LTU', 'luxembourg': 'LUX', 'madagascar': 'MDG', 'malawi': 'MWI', 'malaysia': 'MYS', 'maldives': 'MDV',
    'mali': 'MLI', 'malta': 'MLT', 'marshall-islands': 'MHL', 'mauritania': 'MRT', 'mauritius': 'MUS', 'mexico': 'MEX',
    'micronesia': 'FSM', 'moldova': 'MDA', 'monaco': 'MCO', 'mongolia': 'MNG', 'montenegro': 'MNE', 'morocco': 'MAR',
    'mozambique': 'MOZ', 'myanmar': 'MMR', 'namibia': 'NAM', 'nauru': 'NRU', 'nepal': 'NPL', 'netherlands': 'NLD',
    'new-zealand': 'NZL', 'nicaragua': 'NIC', 'niger': 'NER', 'nigeria': 'NGA', 'north-korea': 'PRK',
    'north-macedonia': 'MKD', 'norway': 'NOR', 'oman': 'OMN', 'pakistan': 'PAK', 'palau': 'PLW', 'palestine': 'PSE',
    'panama': 'PAN', 'papua-new-guinea': 'PNG', 'paraguay': 'PRY', 'peru': 'PER', 'philippines': 'PHL', 'poland': 'POL',
    'portugal': 'PRT', 'qatar': 'QAT', 'republic-of-congo': 'COG', 'romania': 'ROU', 'russia': 'RUS', 'rwanda': 'RWA',
    'saint-kitts-and-nevis': 'KNA', 'saint-lucia': 'LCA', 'saint-vincent-and-the-grenadines': 'VCT', 'samoa': 'WSM',
    'san-marino': 'SMR', 'sao-tome-and-principe': 'STP', 'saudi-arabia': 'SAU', 'senegal': 'SEN', 'serbia': 'SRB',
    'seychelles': 'SYC', 'sierra-leone': 'SLE', 'singapore': 'SGP', 'slovakia': 'SVK', 'slovenia': 'SVN',
    'solomon-islands': 'SLB', 'somalia': 'SOM', 'south-africa': 'ZAF', 'south-korea': 'KOR', 'south-sudan': 'SSD',
    'spain': 'ESP', 'sri-lanka': 'LKA', 'sudan': 'SDN', 'suriname': 'SUR', 'sweden': 'SWE', 'switzerland': 'CHE',
    'syria': 'SYR', 'tajikistan': 'TJK', 'tanzania': 'TZA', 'thailand': 'THA', 'timor-leste': 'TLS', 'togo': 'TGO',
    'tonga': 'TON', 'trinidad-and-tobago': 'TTO', 'tunisia': 'TUN', 'turkiye': 'TUR', 'turkmenistan': 'TKM', 'tuvalu': 'TUV',
    'uganda': 'UGA', 'ukraine': 'UKR', 'united-arab-emirates': 'ARE', 'united-kingdom': 'GBR', 'united-states': 'USA',
    'uruguay': 'URY', 'uzbekistan': 'UZB', 'vanuatu': 'VUT', 'venezuela': 'VEN', 'vietnam': 'VNM', 'yemen': 'YEM',
    'zambia': 'ZMB', 'zimbabwe': 'ZWE',
}


def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'perfectnations.com data build (contact@perfectnations.com)'})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:  # noqa: BLE001
            if i == tries - 1:
                raise
            print('retry %s: %s' % (url, e))
            time.sleep(5 * (i + 1))


def main():
    want = {v for v in SLUG_ISO3.values() if v}
    meta = get('%s/country?format=json&per_page=400' % API)
    countries = {}
    for c in meta[1]:
        if c['id'] in want:
            countries[c['id']] = {'iso2': c['iso2Code'], 'name': c['name'], 'income': c['incomeLevel']['id'],
                                  'income_name': c['incomeLevel']['value'], 'values': {}}
    names = {}
    for code in CODES:
        data = get('%s/country/all/indicator/%s?format=json&per_page=20000&date=%s' % (API, code, YEARS))
        rows = data[1] if len(data) > 1 and data[1] else []
        n = 0
        for r in rows:
            iso = r.get('countryiso3code')
            if iso in countries and r.get('value') is not None:
                countries[iso]['values'].setdefault(code, {})[r['date']] = r['value']
                n += 1
            names[code] = r['indicator']['value']
        print('%s: %d values' % (code, n))
        time.sleep(1)
    old = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    out = {'about': 'World Bank figures for the Data Rooms of the blueprint nations, read from the World Bank API by '
                    'tools/fetch_world_bank.py (World Development Indicators, CC BY 4.0). Do not edit by hand.',
           'source': API, 'years': YEARS, 'read': old.get('read'),
           'indicators': {c: {'name': names.get(c, ''), 'url': 'https://data.worldbank.org/indicator/%s' % c} for c in CODES},
           'slugs': SLUG_ISO3, 'countries': dict(sorted(countries.items()))}
    if json.dumps({k: v for k, v in out.items() if k != 'read'}, sort_keys=True) != \
            json.dumps({k: v for k, v in old.items() if k != 'read'}, sort_keys=True):
        out['read'] = datetime.date.today().isoformat()
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        with open(OUT, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, separators=(',', ':'), sort_keys=False)
            f.write('\n')
        print('%s: written, %d nations' % (os.path.relpath(OUT, ROOT), len(countries)))
    else:
        print('No value changed')


if __name__ == '__main__':
    main()
