#!/usr/bin/env python3
"""The Perfect Nations deal index: one line for every deal in every nation's capital instruments register.

Shared by the standard pages (tools/build_standards.py), the League Tables and the Funder Profiles
(tools/build_league.py). It adds no fact: every line is read from data/<nation>.json as published. It only
(1) names each funder once (GROUPS), (2) leaves out the nation's own issuing offices, which are issuers, not
funders (NOT_FUNDER), (3) tags each deal with the standards whose page counts it (data/standards/<slug>.json),
and (4) reads the most recent dated event in each deal's detail line, up to the record date.

    python3 tools/deals_index.py     # prints the registers' own count (data/deals.json was retired on 17 Dec 2026)
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STANDARDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
          'November', 'December']
SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
REGIONS = {'africa': 'Africa', 'americas': 'Americas', 'asia': 'Asia', 'europe': 'Europe',
           'middle-east': 'Middle East', 'oceania': 'Oceania'}

# One name for each funder, so a league table counts a group once.
GROUPS = {
    'British Asian India Foundation': 'British Asian Trust', 'CIFF': 'Children\u2019s Investment Fund Foundation',
    "Children's Investment Fund Foundation": 'Children\u2019s Investment Fund Foundation',
    'World Bank': 'World Bank Group', 'World Bank (IDA)': 'World Bank Group', 'IDA': 'World Bank Group',
    'IBRD': 'World Bank Group', 'World Bank (IBRD)': 'World Bank Group', 'World Bank Group': 'World Bank Group',
    'IFC': 'World Bank Group', 'International Finance Corporation': 'World Bank Group', 'MIGA': 'World Bank Group',
    'IDA Private Sector Window': 'World Bank Group',
    'Inter-American Development Bank': 'IDB Group', 'IDB': 'IDB Group', 'IDB Invest': 'IDB Group',
    'IDB Group': 'IDB Group',
    'African Development Bank': 'African Development Bank Group', 'African Development Fund':
    'African Development Bank Group', 'AfDB': 'African Development Bank Group',
    'African Development Bank Group': 'African Development Bank Group',
    'European Union': 'European Union', 'European Commission': 'European Union', 'EU': 'European Union',
    'European Union (Connecting Europe Facility)': 'European Union', 'Council of the EU': 'European Union',
    'Asian Development Bank': 'Asian Development Bank', 'ADB': 'Asian Development Bank',
    'European Investment Bank': 'European Investment Bank', 'EIB': 'European Investment Bank',
    'EIB Global': 'European Investment Bank', 'EIB Group': 'European Investment Bank',
    'European Investment Bank (EIB Global)': 'European Investment Bank',
    'AFD': 'AFD', 'French Development Agency': 'AFD', 'Agence Française de Développement': 'AFD',
    'Agence française de développement': 'AFD',
    'Asian Infrastructure Investment Bank': 'Asian Infrastructure Investment Bank', 'AIIB':
    'Asian Infrastructure Investment Bank',
    'Islamic Development Bank': 'Islamic Development Bank', 'IsDB': 'Islamic Development Bank',
    'Islamic Development Bank Group': 'Islamic Development Bank',
    'IMF': 'International Monetary Fund', 'International Monetary Fund': 'International Monetary Fund',
    'JICA': 'JICA', 'Japan International Cooperation Agency': 'JICA',
    'Japan': 'Government of Japan',
    'Australia': 'Government of Australia', 'Australian Government': 'Government of Australia',
    'Australian Government (DFAT)': 'Government of Australia', 'DFAT': 'Government of Australia',
    'Department of Foreign Affairs and Trade': 'Government of Australia',
    'China': 'Government of China',
    'France': 'Government of France', 'Federal Republic of Germany': 'Government of Germany',
    'Norway': 'Government of Norway', 'Republic of Korea': 'Government of the Republic of Korea',
    'Saudi Arabia': 'Government of Saudi Arabia',
    'New Zealand': 'Government of New Zealand', 'New Zealand Government': 'Government of New Zealand',
    'United Kingdom': 'Government of the United Kingdom',
    'UK Foreign, Commonwealth and Development Office': 'Government of the United Kingdom',
    'United States': 'Government of the United States',
    'OPEC Fund': 'OPEC Fund for International Development',
    'Standard Chartered Bank': 'Standard Chartered',
    'BOAD': 'West African Development Bank (BOAD)', 'West African Development Bank (BOAD)':
    'West African Development Bank (BOAD)',
    'WFP': 'World Food Programme',
    'CIP': 'Copenhagen Infrastructure Partners',
    'DPI': 'Development Partners International', 'African Development Partners IV': 'Development Partners International',
    'ADP IV': 'Development Partners International',
    'GEF Capital': 'GEF Capital Partners', 'GEF Capital Partners, LLC': 'GEF Capital Partners',
    'Bill & Melinda Gates Foundation': 'Gates Foundation',
    'CERF': 'Central Emergency Response Fund', 'UN CERF': 'Central Emergency Response Fund',
    'UN Central Emergency Response Fund': 'Central Emergency Response Fund',
    'United Nations Central Emergency Response Fund': 'Central Emergency Response Fund',
    'RPFF': 'Rome Process/Mattei Plan Financing Facility',
    'Rome Process / Mattei Plan Financing Facility': 'Rome Process/Mattei Plan Financing Facility',
    'Uptime': 'Uptime Global', 'Uptime Catalyst Facility': 'Uptime Global',
    'MicroBuild Fund': 'Habitat for Humanity, MicroBuild Fund', 'MicroBuild': 'Habitat for Humanity, MicroBuild Fund',
    'MicroBuild Fund 1': 'Habitat for Humanity, MicroBuild Fund',
    "Habitat for Humanity's MicroBuild Fund": 'Habitat for Humanity, MicroBuild Fund',
    'Habitat for Humanity\u2019s MicroBuild Fund': 'Habitat for Humanity, MicroBuild Fund',
    'Amethis Fund III': 'Amethis', 'Amethis MENA Fund II': 'Amethis', 'Amethis MENA Fund III': 'Amethis',
    'Poul Due Jensen Foundation': 'Grundfos Foundation', 'The Grundfos Foundation': 'Grundfos Foundation',
    'Lok Capital Fund V': 'Lok Capital', 'Lok Capital V': 'Lok Capital', 'Lok Capital Fund IV': 'Lok Capital',
    'Lok Capital IV': 'Lok Capital', 'Lok Capital IV LLC': 'Lok Capital',
    'CFBF': 'Climate Finance Blending Facility', 'Climate Finance Blending Facility Limited':
    'Climate Finance Blending Facility', 'Infracredit': 'InfraCredit',
    'Infrastructure Credit Guarantee Company': 'InfraCredit',
    'Acumen Hardest-to-Reach': 'Acumen', 'Hardest-to-Reach': 'Acumen',
    'BGFA': 'Beyond the Grid Fund for Africa', 'The Beyond the Grid Fund for Africa': 'Beyond the Grid Fund for Africa',
}
# The type of each funder, as the capital instruments register labels deal types (multi, regional, bilat,
# private, impact). Known institutions are typed here; any other funder takes the most common type of its
# deals, with a nation's own bond deals read as private (the banks that arrange them).
FUNDER_TYPE = {}
for _t, _names in {
    'multi': ['World Bank Group', 'International Monetary Fund', 'Green Climate Fund', 'UNDP', 'UNICEF',
              'World Food Programme', 'FAO', 'Global Environment Facility', 'Global Partnership for Education',
              'Global Financing Facility', 'Climate Investment Funds', 'Clean Technology Fund', 'IFAD', 'UNEP', 'UNOPS',
              'World Health Organization', 'Adaptation Fund', 'Pandemic Fund',
              'Global Fund to Fight AIDS, Tuberculosis and Malaria', 'Global Concessional Financing Facility',
              'Global Shield Financing Facility', 'ESMAP', 'PROBLUE', 'PROGREEN', 'Early Learning Partnership',
              'Livable Planet Fund', 'Forest Carbon Partnership Facility', 'UN-Habitat', 'UNCTAD', 'IFRC',
              'CCRIF SPC', 'OPEC Fund for International Development', 'Central Emergency Response Fund'],
    'regional': ['European Investment Bank', 'Asian Development Bank', 'African Development Bank Group', 'IDB Group',
                 'EBRD', 'Asian Infrastructure Investment Bank', 'Council of Europe Development Bank',
                 'Islamic Development Bank', 'Caribbean Development Bank', 'Nordic Investment Bank', 'CAF', 'CABEI',
                 'Afreximbank', 'BADEA', 'West African Development Bank (BOAD)', 'European Investment Fund',
                 'Arab Fund for Economic and Social Development', 'Development Bank of Southern Africa',
                 'Eurasian Fund for Stabilization and Development', 'International Islamic Trade Finance Corporation',
                 'CARICOM Development Fund', 'ASEAN Infrastructure Fund', 'African Risk Capacity',
                 'Pacific Community (SPC)', 'Sustainable Energy Fund for Africa', 'InvestEU', 'E5P',
                 'Canadian Climate and Nature Fund for the Private Sector in Asia',
                 'Caribbean Community Climate Change Centre', 'Rome Process/Mattei Plan Financing Facility'],
    'bilat': ['European Union', 'JICA', 'AFD', 'KfW', 'U.S. International Development Finance Corporation',
              'Saudi Fund for Development', 'Abu Dhabi Fund for Development', 'Millennium Challenge Corporation',
              'UK Caribbean Infrastructure Fund', 'Ireland Trust Fund', 'International Partners Group', 'Proparco',
              'FMO', 'DEG', 'British International Investment', 'Norfund', 'Swedfund', 'Finnfund', 'FinDev Canada',
              'Japan Fund for the Joint Crediting Mechanism', 'Japan Fund for Prosperous and Resilient Asia and the Pacific',
              'Climate Finance Blending Facility', 'Beyond the Grid Fund for Africa'],
    'private': ['Standard Chartered', 'HSBC', 'BNP Paribas', 'Soci\u00e9t\u00e9 G\u00e9n\u00e9rale', 'Commerzbank',
                'First Abu Dhabi Bank', 'NMB Bank', 'Masdar', 'ACWA Power', 'TotalEnergies', 'Eni', 'ConocoPhillips',
                'Qair', 'Sunly', 'ACEA', 'Copenhagen Infrastructure Partners', 'InfraCredit'],
    'impact': ['The Nature Conservancy', 'Conservation International', 'Acumen', 'responsAbility',
               'Save the Children Australia', 'GiveWell', 'Coefficient Giving', 'Gates Foundation',
               'Development Partners International', 'GEF Capital Partners', 'Uptime Global',
               'British Asian Trust', 'Children\u2019s Investment Fund Foundation', 'Michael & Susan Dell Foundation',
               'JSW Foundation', 'Dubai Cares', 'Habitat for Humanity, MicroBuild Fund', 'Amethis',
               'Grundfos Foundation', 'Google.org', 'Lok Capital'],
}.items():
    for _n in _names:
        FUNDER_TYPE[_n] = _t


def funder_type(name, deal_types):
    """The type of a funder: known institutions by name, else by the deals it appears in."""
    if name in FUNDER_TYPE:
        return FUNDER_TYPE[name]
    if name.startswith(('Government of', 'U.S. ', 'Export-Import Bank')):
        return 'bilat'
    t = deal_types.most_common(1)[0][0] if deal_types else 'private'
    return 'private' if t == 'govt' else t


# A nation's own issuing offices issue its debt; they are not its funders.
NOT_FUNDER = re.compile(r'^(Ministry|Ministère|Public Debt Management|State Treasury|National Treasury|Treasury'
                        r'|UMOA-Titres|Central Bank|Reserve Bank|Banque Centrale|Eastern Caribbean Securities'
                        r'|Debt Management|National Debt Management)', re.I)


def slug(s):
    """The address of a funder's profile: perfectnations.com/funders/#<slug>."""
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('\u00e9', 'e').replace('\u00e8', 'e')).strip('-')


def load_json(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f:
        return json.load(f)


def nation_name(j):
    n = j.get('nation')
    return n if isinstance(n, str) else (n or {}).get('name', '')


def deal_date(text, upto):
    """The most recent dated event in a detail line, up to the record date, as (year, month)."""
    best = None
    for d, mon, y in re.findall(r'(\d{1,2})?\s*(' + '|'.join(MONTHS) + r')\s+(\d{4})', text):
        k = (int(y), MONTHS.index(mon) + 1)
        if k <= upto and (best is None or k > best):
            best = k
    if best:
        return best
    ys = [int(y) for y in re.findall(r'\b(20[12]\d)\b', text) if int(y) <= upto[0]]
    return (max(ys), 0) if ys else (0, 0)


def when(dt):
    return ('%s %d' % (SHORT[dt[1] - 1], dt[0]) if dt[1] else str(dt[0])) if dt and dt[0] else ''


def funders(r, nation):
    """The funders of a deal, each named once, without the nation's own issuing offices."""
    out = []
    for b in r.get('by', []) or []:
        if not b or NOT_FUNDER.search(b) or b in ('Government of ' + nation, nation):
            continue
        g = GROUPS.get(b, b)
        if g not in out:
            out.append(g)
    return out


def nations():
    out = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json'))):
        s = os.path.splitext(os.path.basename(f))[0]
        try:
            j = load_json('data/%s.json' % s)
        except ValueError:
            continue
        if isinstance(j, dict) and 'capital' in j and 'guarantees' in j:
            out[s] = j
    return out


def fuel_rule(std):
    """The fuel rule of a standard (Energy): compiled fossil and clean patterns, or None."""
    f = std.get('fuel')
    return (re.compile(f['fossil'], re.I), re.compile(f['clean'], re.I)) if f else None


def fuel_class(text, rule):
    """Count by purpose, label by fuel (29 Nov 2026): 'clean', 'mixed' (clean alongside gas or diesel) or
    'apart' (gas or diesel alone for power: shown apart, not counted as clean power)."""
    if not rule:
        return 'clean'
    fossil, clean = rule
    if not fossil.search(text):
        return 'clean'
    return 'mixed' if clean.search(text) else 'apart'


ENABLERS = 'Enablers'


def enabler_rules():
    """Enablers (29 Nov 2026): every development deal that serves no BASE standard directly, sorted by kind;
    fossil-fuel production or export, and military spending, are left out."""
    e = load_json('data/enablers.json')
    return (re.compile(e['not'], re.I), [(k['key'], k['label'], re.compile(k['match'], re.I)) for k in e['kinds']])


def enabler_kind(r, erules):
    """The kind of an Enabler deal, as (key, label), or None when the deal is left out."""
    t = ' '.join(str(r.get(k, '')) for k in ('name', 'detail'))
    rxn, kinds = erules
    if rxn.search(t):
        return None
    for key, label, rx in kinds:
        if rx.search(t):
            return key, label
    return None


def standard_rules():
    rules = {}
    for p in glob.glob(os.path.join(ROOT, 'data', 'standards', '*.json')):
        std = load_json(os.path.relpath(p, ROOT))
        rules[std['name']] = (re.compile(std['match'], re.I), re.compile(std['not'], re.I) if std.get('not') else None,
                              set(std.get('exclude', [])), tuple(std.get('exclude_prefix', [])), fuel_rule(std))
    return rules


def standards_of(r, rules):
    t = ' '.join(str(r.get(k, '')) for k in ('name', 'detail'))
    out = []
    for name in STANDARDS:
        if name not in rules:
            continue
        rx, rxn, excl, expre, fuel = rules[name]
        if rx.search(t) and not (rxn and rxn.search(t)) and r['name'] not in excl and not r['name'].startswith(expre):
            if fuel_class(t, fuel) == 'apart':
                continue  # gas or diesel alone for power: shown apart on the standard page, not counted
            out.append(name)
    return out


def build(asof='2026-11-29'):
    upto = tuple(int(x) for x in asof.split('-')[:2])
    bp = {o['slug']: o for o in load_json('data/blueprints.json')['open']}
    rules = standard_rules()
    erules = enabler_rules()
    deals = []
    for s, j in nations().items():
        nm = nation_name(j)
        for r in j['capital'].get('register', []):
            if r.get('cat') == 'humanitarian':
                continue
            dt = deal_date(str(r.get('detail', '')), upto)
            deals.append({
                'nation': s, 'name_of_nation': nm, 'region': (bp.get(s) or {}).get('region', ''),
                'url_of_nation': (bp.get(s) or {}).get('url', 'https://perfectnations.com/blueprints/%s/' % s),
                'deal': r['name'], 'detail': r.get('detail', ''), 'amount': r.get('amount', ''),
                'money': bool(r.get('money')), 'status': r.get('status', ''), 'type': r.get('cat', ''),
                'funders': funders(r, nm), 'by': r.get('by', []), 'date': '%04d-%02d' % dt if dt[0] else '',
                'standards': standards_of(r, rules), 'url': r.get('url', ''),
            })
            x = deals[-1]
            ek = None if x['standards'] else enabler_kind(r, erules)
            x['enabler'] = ek[0] if ek else ''
    deals.sort(key=lambda d: (d['date'], d['name_of_nation']), reverse=True)
    return deals


if __name__ == '__main__':
    # Retired 17 Dec 2026 (One deal database, step 1; Preeti Sinha, President and CEO: "Go ahead with all your
    # recommendations"): data/deals.json is no longer written. Every count and list on the website comes from the one
    # deal database (Supabase) through its snapshot (tools/site_data.py); this module stays the library the builders
    # use to read the capital instruments registers. Run it to see the registers' own count.
    d = build(__import__('datetime').date.today().isoformat())
    print('the capital instruments registers: %d deals, %d with a funder, %d tagged to a BASE standard, %d Enablers'
          % (len(d), sum(1 for x in d if x['funders']), sum(1 for x in d if x['standards']),
             sum(1 for x in d if x['enabler'])))
