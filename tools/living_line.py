#!/usr/bin/env python3
"""Price the Living Line for a nation by one method, the same for every nation, and add the World Bank lines of its
asset ledger. Writes into the nation's private Data Room input (.local-dr/<slug>.json), never into the public files.

Preeti Sinha, Founder, 6 Dec 2026, choosing how every Data Room is priced by 31 December 2026: "One method, all
nations: same sourced formula everywhere (World Bank poverty line in local prices, plus public spending on schools and
health). Every Data Room priced by 31 Dec; national tariffs added nation by nation in 2027."

THE METHOD (v1.0), in two parts that do not overlap, as for Barbados and Kenya:
  1. What a person needs to buy (food, water, shelter, energy and a livelihood): the World Bank poverty line for the
     nation's income group (US$3.00 a day for low-income economies, US$4.20 for lower-middle-income and US$8.30 for
     upper-middle-income and high-income economies, in 2021 purchasing power parity), turned into local currency with
     the PPP conversion factor for household consumption of 2021 (PA.NUS.PRVT.PP), carried to the latest year by the
     consumer price index (FP.CPI.TOTL) and turned into US dollars at that year's official rate (PA.NUS.FCRF).
     The line covers every purchased standard together, so food, water, shelter and energy are shown "with
     livelihood", and the coverage of livelihood on the nation's blueprint counts the people below it.
  2. What the state provides: public spending on education per person (SE.XPD.TOTL.GD.ZS x NY.GDP.PCAP.CD, the same
     year) and government health spending per person (SH.XPD.GHED.PC.CD).
  Perfect Capita = 1 + 2, a person a year. The price of the Living Line = Perfect Capita x population.
  The Gap = population x (1 - coverage) x cost, for livelihood (the purchased line), education and health, using the
  coverage the blueprint publishes (data/<slug>.json, guarantees): an upper bound, as for Barbados and Kenya.
  A nation priced in full by its own poverty lines and tariffs (Barbados, Kenya) keeps that pricing.

THE WORLD BANK FILE (written by the Data Room Steward from the World Bank API, api.worldbank.org/v2, read twice):
    ISO3,ALB
    ISO2,AL
    INCOME,UMC,Upper middle income
    PA.NUS.PRVT.PP,2021,52.2404674742227
    FP.CPI.TOTL,2021,111.2
    ...                                   one line per indicator and year: CODE,YEAR,VALUE

    python3 tools/living_line.py albania --wb /tmp/wb-albania.txt [--asof 2026-12-07]
    python3 tools/living_line.py albania --repo      # from data/world-bank/indicators.json (tools/fetch_world_bank.py)

A NATIONAL INDEX, ANDORRA ALONE (7 Dec 2026). The World Bank publishes no consumer price index for Andorra. Preeti
Sinha, Founder, chose on 7 December 2026 to "use the index of Andorra's Department of Statistics for Andorra alone"
(decision 1 in pull request #458). NATIONAL_CPI below holds that index, read month by month from the Department's
own releases; it is used only for a nation listed there and only when the World Bank file has no FP.CPI.TOTL.
Every other step of the method is unchanged. Argentina joined on 7 December 2026 ("Yes price argentina", decision 1
in pull request #455): INDEC's national consumer price index, the average of 2025 over the average of 2021.

A NATIONAL EXCHANGE RATE, MALAWI ALONE (19 Dec 2026). The World Bank file carries Malawi's consumer price index to 2025
but its official exchange rate (PA.NUS.FCRF) only to 2023. Preeti Sinha, President and CEO, chose on 19 December 2026:
"Use Malawian exchange rate" (decision 1 in pull request #772). NATIONAL_FX below holds the Reserve Bank of Malawi's
official US dollar middle rate for 2025; it is used only for a nation listed there, only for the year of its consumer
price index, and only when the World Bank file has no official rate for that year. Every other step is unchanged.

It writes "living_line" (method one) and "wb" (the inputs, for the audit) into .local-dr/<slug>.json, and adds the
World Bank lines of the asset ledger (LEDGER below) that the input does not already carry. It prints every step of
the arithmetic, for the Auditor.
"""
import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION = '1.0'
LINES = {'LIC': 3.00, 'LMC': 4.20, 'UMC': 8.30, 'HIC': 8.30}
GROUP = {'LIC': 'low-income', 'LMC': 'lower-middle-income', 'UMC': 'upper-middle-income', 'HIC': 'high-income'}
LINES_URL = 'https://www.worldbank.org/en/news/factsheet/2025/06/05/june-2025-update-to-global-poverty-lines'

# National consumer price indices, only where the World Bank publishes none and the Founder has chosen the nation's own
# index (Preeti Sinha, Founder, 7 Dec 2026, Andorra alone). Each month is the "Index general" as first published in the
# Department's monthly release (the Department revises its monthly indices once a year after the year closes). The
# release for December 2025 (due 15 January 2026) could not be opened, so the index is the average of the twelve months
# to November 2025, each read on its own release; the exchange rate is the World Bank's for 2025.
A142 = 'https://sig.govern.ad/SIGDDE.Public/Files/Documents/Notes_premsa_noticies/A142_%s.pdf'
INDEC = 'https://apis.datos.gob.ar/series/api/series/?ids=148.3_INIVELNAL_DICI_M_26&format=csv&start_date=2021-01-01'
NATIONAL_CPI = {
    'argentina': {
        'source': 'INDEC (Instituto Nacional de Estad\u00edstica y Censos), Consumer Price Index, national general level, base '
                  'December 2016 = 100 (series 148.3_INIVELNAL_DICI_M_26 of the Government of Argentina\u2019s time-series service)',
        'short': 'INDEC, Argentina\u2019s national statistics office',
        'url': 'https://datos.gob.ar/dataset/sspm-indice-precios-al-consumidor-nacional-ipc-base-diciembre-2016',
        'year': '2025',
        'period': '2025',
        'decided': 'Preeti Sinha, Founder, 7 December 2026 (decision 1 in pull request #455)',
        'base_months': [
            ('2021-01', 401.5071, INDEC),
            ('2021-02', 415.8595, INDEC),
            ('2021-03', 435.8657, INDEC),
            ('2021-04', 453.6503, INDEC),
            ('2021-05', 468.725, INDEC),
            ('2021-06', 483.6049, INDEC),
            ('2021-07', 498.0987, INDEC),
            ('2021-08', 510.3942, INDEC),
            ('2021-09', 528.4968, INDEC),
            ('2021-10', 547.0802, INDEC),
            ('2021-11', 560.9184, INDEC),
            ('2021-12', 582.4575, INDEC),
        ],
        'months': [
            ('2025-01', 7864.1257, INDEC),
            ('2025-02', 8052.9927, INDEC),
            ('2025-03', 8353.3158, INDEC),
            ('2025-04', 8585.6078, INDEC),
            ('2025-05', 8714.4871, INDEC),
            ('2025-06', 8855.5681, INDEC),
            ('2025-07', 9023.973, INDEC),
            ('2025-08', 9193.2441, INDEC),
            ('2025-09', 9384.0922, INDEC),
            ('2025-10', 9603.8623, INDEC),
            ('2025-11', 9841.3581, INDEC),
            ('2025-12', 10121.3715, INDEC),
        ],
    },
    'andorra': {
        'source': 'Andorra\u2019s Department of Statistics (Departament d\u2019Estad\u00edstica, Govern d\u2019Andorra), '
                  'A142. Consumer Price Index of Andorra, base 2021 = 100',
        'short': 'Andorra\u2019s Department of Statistics',
        'url': 'https://www.estadistica.ad/',
        'base': ('2021', 100.0),
        'year': '2025',
        'period': 'the twelve months to November 2025',
        'decided': 'Preeti Sinha, Founder, 7 December 2026 (decision 1 in pull request #458)',
        'months': [
            ('2024-12', 116.88, A142 % '20250115'),
            ('2025-01', 116.48, A142 % '20250217'),
            ('2025-02', 116.59, A142 % '20250317'),
            ('2025-03', 117.83, A142 % '20250414'),
            ('2025-04', 118.35, A142 % '20250519'),
            ('2025-05', 118.25, A142 % '20250616'),
            ('2025-06', 118.48, A142 % '20250714'),
            ('2025-07', 117.88, A142 % '20250818'),
            ('2025-08', 117.92, A142 % '20250915'),
            ('2025-09', 119.41, A142 % '20251013'),
            ('2025-10', 119.59, A142 % '20251117'),
            ('2025-11', 119.99, A142 % '20251215'),
        ],
    },
}
# National official exchange rates, only where the World Bank file has no official rate (PA.NUS.FCRF) for the year of the
# consumer price index and the President and CEO has chosen the nation's own (Preeti Sinha, 19 Dec 2026, Malawi alone).
# Malawi: the Reserve Bank of Malawi's table of official exchange rates, US dollar, 1 January to 31 December 2025, read
# on 19 December 2026: the middle rate was 1,734.0118 kwacha per US dollar on every one of the 247 days it lists (buying
# 1,717.0236, selling 1,751.0000), from 2 January to 31 December 2025, so its average for 2025 is 1,734.0118.
NATIONAL_FX = {
    'malawi': {
        'source': 'Reserve Bank of Malawi, official exchange rates, US dollar middle rate, 2025 (1,734.0118 kwacha per US '
                  'dollar on every day listed, 2 January to 31 December 2025)',
        'short': 'Reserve Bank of Malawi',
        'url': 'https://www.rbm.mw/Statistics/MajorRates/',
        'year': '2025',
        'rate': 1734.0118,
        'decided': 'Preeti Sinha, President and CEO, 19 December 2026 (\u201cUse Malawian exchange rate\u201d, decision 1 '
                   'in pull request #772)',
    },
}
WB = 'https://data.worldbank.org/indicator/%s?locations=%s'
METHOD_CODES = ['PA.NUS.PRVT.PP', 'FP.CPI.TOTL', 'PA.NUS.FCRF', 'SP.POP.TOTL', 'NY.GDP.MKTP.CD', 'NY.GDP.PCAP.CD',
                'SE.XPD.TOTL.GD.ZS', 'SH.XPD.GHED.PC.CD']
# The asset ledger lines that the World Bank publishes for every nation: (class, item, code, how the figure reads, name)
LEDGER = [
    ('Land', 'Land area', 'AG.LND.TOTL.K2', '{:,.0f} km²', 'Land area (sq. km)'),
    ('Land', 'Agricultural land', 'AG.LND.AGRI.ZS', '{:.1f}% of land', 'Agricultural land (% of land area)'),
    ('Land', 'Arable land', 'AG.LND.ARBL.ZS', '{:.1f}% of land', 'Arable land (% of land area)'),
    ('Land', 'Protected land', 'ER.LND.PTLD.ZS', '{:.1f}% of land', 'Terrestrial protected areas (% of total land area)'),
    ('Minerals and hydrocarbons', 'Mineral rents', 'NY.GDP.MINR.RT.ZS', '{:.2f}% of GDP', 'Mineral rents (% of GDP)'),
    ('Minerals and hydrocarbons', 'Oil rents', 'NY.GDP.PETR.RT.ZS', '{:.2f}% of GDP', 'Oil rents (% of GDP)'),
    ('Minerals and hydrocarbons', 'Natural gas rents', 'NY.GDP.NGAS.RT.ZS', '{:.2f}% of GDP', 'Natural gas rents (% of GDP)'),
    ('Water', 'Renewable fresh water', 'ER.H2O.INTR.PC', '{:,.0f} m³ a person a year', 'Renewable internal freshwater resources per capita (cubic meters)'),
    ('Water', 'Water stress', 'ER.H2O.FWST.ZS', '{:.1f}% of available fresh water withdrawn', 'Level of water stress: freshwater withdrawal as a proportion of available freshwater resources'),
    ('Coast and ocean', 'Ocean protected', 'ER.MRN.PTMR.ZS', '{:.1f}% of territorial waters', 'Marine protected areas (% of territorial waters)'),
    ('Energy', 'Access to electricity', 'EG.ELC.ACCS.ZS', '{:.1f}% of people', 'Access to electricity (% of population)'),
    ('Energy', 'Renewable energy', 'EG.FEC.RNEW.ZS', '{:.1f}% of final energy use', 'Renewable energy consumption (% of total final energy consumption)'),
    ('Forest and natural capital', 'Forest', 'AG.LND.FRST.ZS', '{:.1f}% of land', 'Forest area (% of land area)'),
    ('Institutions', 'International reserves', 'FI.RES.TOTL.CD', '$', 'Total reserves (includes gold, current US$)'),
    ('Institutions', 'Reserves in months of imports', 'FI.RES.TOTL.MO', '{:.1f} months of imports', 'Total reserves in months of imports'),
    ('People', 'Population', 'SP.POP.TOTL', '{:,.0f}', 'Population, total'),
    ('People', 'Urban population', 'SP.URB.TOTL.IN.ZS', '{:.1f}% of people', 'Urban population (% of total population)'),
    ('People', 'Life expectancy', 'SP.DYN.LE00.IN', '{:.1f} years at birth', 'Life expectancy at birth, total (years)'),
    ('People', 'Human Capital Index', 'HD.HCI.OVRL', '{:.2f} (0 to 1)', 'Human Capital Index (HCI) (scale 0-1)'),
    ('People', 'Remittances received', 'BX.TRF.PWKR.CD.DT', '$', 'Personal remittances, received (current US$)'),
]
LEDGER_CODES = [c for _, _, c, _, _ in LEDGER]
STD = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']


def read_wb(path):
    meta, vals = {}, {}
    for ln in open(path, encoding='utf-8'):
        ln = ln.strip()
        if not ln or ln.startswith('#'):
            continue
        p = [x.strip() for x in ln.split(',')]
        if p[0] in ('ISO3', 'ISO2'):
            meta[p[0].lower()] = p[1].upper()
        elif p[0] == 'INCOME':
            meta['income'] = p[1].upper()
            meta['income_name'] = ','.join(p[2:]).strip()
        elif len(p) == 3 and p[2] not in ('', 'NA', 'null', 'None'):
            vals.setdefault(p[0], {})[p[1]] = float(p[2])
    return meta, vals


def latest(vals, code, year=None):
    s = vals.get(code) or {}
    if year is not None:
        return (year, s[year]) if year in s else (None, None)
    if not s:
        return None, None
    y = max(s)
    return y, s[y]


def money(v):
    if v >= 1e9:
        return 'US$%s billion' % ('%.3f' % (v / 1e9)).rstrip('0').rstrip('.')
    if v >= 1e6:
        return 'US$%s million' % ('%.1f' % (v / 1e6)).rstrip('0').rstrip('.')
    return 'US${:,.0f}'.format(v)


def fig(fmt, v):
    return money(v) if fmt == '$' else fmt.format(v)


def coverage(d):
    return {x['name'].rstrip('s'): float(x['value']) for x in d.get('guarantees') or [] if x.get('value') is not None}


def price(name, meta, vals, cov, log, slug=None):
    """Return the living_line block, or None with the reason in log when an input is missing."""
    inc = meta.get('income')
    if inc not in LINES:
        log.append('Income group %r is not one of LIC, LMC, UMC, HIC: not priced.' % inc)
        return None
    line = LINES[inc]
    y21, ppp = latest(vals, 'PA.NUS.PRVT.PP', '2021')
    yb, cpi21 = latest(vals, 'FP.CPI.TOTL', '2021')
    yc, cpi = latest(vals, 'FP.CPI.TOTL')
    nat = NATIONAL_CPI.get(slug) if (cpi21 is None or cpi is None) else None
    at = yc
    if nat:
        if nat.get('base_months'):
            yb, cpi21 = '2021', sum(m[1] for m in nat['base_months']) / len(nat['base_months'])
            for m, v, u in nat['base_months']:
                log.append('  %s  %.4f  %s' % (m, v, u))
            log.append('  average of %d months of 2021 = %.4f' % (len(nat['base_months']), cpi21))
        else:
            yb, cpi21 = nat['base']
        cpi = sum(m[1] for m in nat['months']) / len(nat['months'])
        yc, at = nat['year'], nat['period']
        log.append('No World Bank consumer price index: %s, chosen by %s.' % (nat['source'], nat['decided']))
        for m, v, u in nat['months']:
            log.append('  %s  %.2f  %s' % (m, v, u))
        log.append('  average of %d months = %.4f (base %s = %.4f)' % (len(nat['months']), cpi, yb, cpi21))
    yfx, fx = latest(vals, 'PA.NUS.FCRF', yc) if yc else (None, None)
    natfx = NATIONAL_FX.get(slug) if (fx is None and (NATIONAL_FX.get(slug) or {}).get('year') == yc) else None
    if natfx:
        yfx, fx = natfx['year'], natfx['rate']
        log.append('No World Bank official exchange rate for %s: %s, chosen by %s.' % (yc, natfx['source'], natfx['decided']))
    if fx is None:
        yfx, fx = latest(vals, 'PA.NUS.FCRF')
    yp, pop = latest(vals, 'SP.POP.TOTL')
    yg, gdp = latest(vals, 'NY.GDP.MKTP.CD')
    ye, edu = latest(vals, 'SE.XPD.TOTL.GD.ZS')
    yh, hea = latest(vals, 'SH.XPD.GHED.PC.CD')
    need = {'PPP 2021 (PA.NUS.PRVT.PP)': ppp, 'CPI 2021 (FP.CPI.TOTL)': cpi21, 'CPI latest': cpi,
            'exchange rate (PA.NUS.FCRF)': fx, 'population (SP.POP.TOTL)': pop}
    miss = [k for k, v in need.items() if v is None]
    if miss:
        log.append('Missing: %s: not priced.' % ', '.join(miss))
        return None
    iso2 = meta.get('iso2', '')
    lcu21 = line * 365 * ppp
    lcu = lcu21 * cpi / cpi21
    buy = lcu / fx
    log.append('Line: US$%.2f a day (2021 PPP), %s economies.' % (line, GROUP[inc]))
    log.append('x 365 x PPP 2021 %.6g = %.2f LCU a year at 2021 prices' % (ppp, lcu21))
    log.append('x CPI %s %.6g / CPI 2021 %.6g = %.2f LCU a year at %s prices' % (at, cpi, cpi21, lcu, at))
    log.append('/ %.6g LCU per US$ (%s) = US$%.2f a person a year' % (fx, yfx, buy))
    rows, gaps, parts = [], {}, [buy]
    for s in ('Food', 'Water', 'Shelter', 'Energy'):
        rows.append([s, None, None, 'In the basic needs line, priced with livelihood', '', ''])
    edu_pp = None
    if edu is not None:
        _, gpc = latest(vals, 'NY.GDP.PCAP.CD', ye)
        if gpc is None:
            log.append('No GDP per person for %s, the year of the education figure: education not priced.' % ye)
        else:
            edu_pp = edu / 100.0 * gpc
            log.append('Education: %.4g%% of GDP (%s) x GDP per person US$%.2f (%s) = US$%.2f' % (edu, ye, gpc, ye, edu_pp))
    for s, cost, src, url in (
            ('Education', edu_pp, 'Public spending on education, %.2f%% of GDP (%s), a person a year' % (edu or 0, ye), WB % ('SE.XPD.TOTL.GD.ZS', iso2)),
            ('Health', hea, 'Government health spending per person (%s)' % yh, WB % ('SH.XPD.GHED.PC.CD', iso2))):
        if cost is None:
            rows.append([s, None, None, 'Not yet priced: no World Bank figure', '', ''])
            continue
        parts.append(cost)
        c = cov.get(s)
        g = pop * (1 - c / 100.0) * cost if c is not None else None
        gaps[s] = g
        rows.append([s, round(cost, 2), round(g) if g is not None else None, src, url, ''])
    c = cov.get('Livelihood')
    g = pop * (1 - c / 100.0) * buy if c is not None else None
    gaps['Livelihood'] = g
    rows.append(['Livelihood', round(buy, 2), round(g) if g is not None else None,
                 'World Bank poverty line for %s economies, US$%.2f a day (2021 PPP), at %s prices' % (GROUP[inc], line, yc)
                 if not nat else 'World Bank poverty line for %s economies, US$%.2f a day (2021 PPP), at prices of %s (consumer price index of %s)' % (GROUP[inc], line, at, nat['short']),
                 LINES_URL, 'With food, water, shelter and energy'])
    pc = sum(parts)
    total = pop * pc
    gap = sum(v for v in gaps.values() if v is not None)
    for s in ('Education', 'Health', 'Livelihood'):
        log.append('Gap %s: %s' % (s, 'not measured (no coverage on the blueprint)' if gaps.get(s) is None
                                   else 'pop %.0f x (1 - %.4g / 100) x %.2f = %.0f' % (pop, cov.get(s), [r for r in rows if r[0] == s][0][1], gaps[s])))
    log.append('Perfect Capita = %s = US$%.2f; price = %.0f x %.2f = US$%.0f; Gap = US$%.0f'
               % (' + '.join('%.2f' % p for p in parts), pc, pop, pc, total, gap))
    order = {s: i for i, s in enumerate(STD)}
    rows.sort(key=lambda r: order[r[0]])
    notes = ['A Perfect Nations estimate by one method for every nation (method v%s, 6 December 2026), to be confirmed with %s.' % (VERSION, name),
             'What a person needs to buy is the World Bank poverty line for %s economies, US$%.2f a day in 2021 purchasing power, carried to %s prices; public spending on education and health completes the cost of the BASE standards.' % (GROUP[inc], line, yc),
             'The Gap charges the full cost for every person below a line, before what each already pays: an upper bound.']
    if nat:
        notes[1] = ('What a person needs to buy is the World Bank poverty line for %s economies, US$%.2f a day in 2021 purchasing power, '
                    'carried to the prices of %s with the consumer price index of %s, because the World Bank publishes no consumer '
                    'price index for %s; public spending on education and health completes the cost of the BASE standards.'
                    % (GROUP[inc], line, at, nat['short'] + (' (the average of 2025 over the average of 2021)' if nat.get('base_months')
                                                             else ' (base 2021 = 100)'), name))
    if not gaps.get('Livelihood') and gaps.get('Livelihood') != 0:
        notes.append('Livelihood coverage is not measured on the blueprint, so the Gap leaves out what people need to buy.')
    out = {'method': 'one-method v%s' % VERSION, 'priced': None, 'population': '{:,.0f} ({}, World Bank)'.format(pop, yp),
           'currency': 'US dollars, at %.6g local currency units to US$1.00 (%s, %s)' % (fx, yfx, natfx['short'] if natfx else 'World Bank'),
           'rows': rows, 'perfect_capita': 'US${:,.2f}'.format(pc), 'price': money(total), 'gap': money(gap),
           'gap_share': ('%.1f%% of GDP' % (100.0 * gap / gdp)) if gdp else 'GDP not published', 'notes': notes}
    if natfx:
        out['notes'].append('Prices are turned into US dollars at the official rate of the %s for %s (%s kwacha per US dollar), '
                            'because the World Bank publishes no official exchange rate for %s for that year.'
                            % (natfx['short'], natfx['year'], '{:,.4f}'.format(natfx['rate']), name))
        out['fx'] = {'source': natfx['source'], 'url': natfx['url'], 'decided': natfx['decided'], 'year': natfx['year'],
                     'rate': natfx['rate']}
    if nat:
        out['cpi'] = {'source': nat['source'], 'url': nat['url'], 'decided': nat['decided'], 'period': at,
                      'base': list(nat['base']) if nat.get('base') else ['2021', round(cpi21, 4)], 'average': round(cpi, 4),
                      'months': [list(m) for m in nat['months']]}
        if nat.get('base_months'):
            out['cpi']['base_months'] = [list(m) for m in nat['base_months']]
    return out


def ledger_lines(meta, vals):
    iso2 = meta.get('iso2', '')
    out = []
    for cls, item, code, fmt, nm in LEDGER:
        y, v = latest(vals, code)
        if v is None:
            continue
        out.append([cls, item, fig(fmt, v), y, 'World Bank, %s (%s)' % (nm, code), WB % (code, iso2)])
    return out


def read_repo(slug):
    """The nation's figures from data/world-bank/indicators.json, written by tools/fetch_world_bank.py."""
    with open(os.path.join(ROOT, 'data', 'world-bank', 'indicators.json'), encoding='utf-8') as f:
        wb = json.load(f)
    iso3 = (wb.get('slugs') or {}).get(slug)
    c = (wb.get('countries') or {}).get(iso3 or '')
    if not c:
        sys.exit('The World Bank publishes no figures for %s in data/world-bank/indicators.json: price it by hand or leave it '
                 'unpriced. Nothing was written.' % slug)
    vals = {code: {y: float(v) for y, v in ys.items()} for code, ys in c['values'].items()}
    return {'iso3': iso3, 'iso2': c['iso2'], 'income': c['income'], 'income_name': c.get('income_name', '')}, vals, wb.get('read')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slug')
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument('--wb', help='a World Bank file (CODE,YEAR,VALUE lines)')
    src.add_argument('--repo', action='store_true', help='read data/world-bank/indicators.json')
    ap.add_argument('--asof', help='the date the inputs were read (YYYY-MM-DD)')
    a = ap.parse_args()
    with open(os.path.join(ROOT, 'data', '%s.json' % a.slug), encoding='utf-8') as f:
        d = json.load(f)
    if a.repo:
        meta, vals, read = read_repo(a.slug)
        a.asof = a.asof or read
    else:
        meta, vals = read_wb(a.wb)
    path = os.path.join(ROOT, '.local-dr', '%s.json' % a.slug)
    private = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {
        'nation': d['nation'], 'slug': a.slug, 'version': 1, 'ledger': [], 'uncounted': {}, 'gaps': [], 'open': []}
    log = []
    ll = private.get('living_line') or {}
    if ll.get('method', '').startswith('one-method') or not ll:
        new = price(d['nation'], meta, vals, coverage(d), log, a.slug)
        if new:
            new['priced'] = a.asof
            private['living_line'] = new
    else:
        log.append('Kept: this nation is priced in full by its own lines (%s).' % (ll.get('priced') or 'earlier'))
    have = {(r[0], r[1]) for r in private.get('ledger') or []}
    added = [r for r in ledger_lines(meta, vals) if (r[0], r[1]) not in have]
    private['ledger'] = (private.get('ledger') or []) + added
    private['wb'] = {'read': a.asof, 'iso3': meta.get('iso3'), 'iso2': meta.get('iso2'), 'income': meta.get('income'),
                     'values': vals, 'source': 'World Bank API, https://api.worldbank.org/v2/country/%s' % (meta.get('iso3') or '')}
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(private, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('\n'.join(log))
    print('.local-dr/%s.json: living line %s; %d World Bank ledger lines added (%d in all)'
          % (a.slug, 'priced' if private.get('living_line', {}).get('perfect_capita') else 'NOT priced', len(added), len(private['ledger'])))


if __name__ == '__main__':
    main()
