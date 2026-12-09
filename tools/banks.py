#!/usr/bin/env python3
"""Private sector banks in the deal index and on the Perfect Nations(R) Wire.

Asked by Preeti Sinha, Founder and Chief Designer, 9 Dec 2026: "Create a league tables for private sector banks".
Used by tools/build_league.py (the League Tables, section "Private sector banks") and tools/home_platform.py
(the homepage card "Most active private banks"). Adds no fact: it reads the deal index (tools/deals_index.py) and
the arrangers recorded on the wire (data/state-of-nations.json, since 21 Nov 2026), each with its source.

Which banks count: commercial and investment banks. Development banks, central banks, export-import banks,
public agencies with "bank" in their names, and banks owned by a state are not private sector banks and are left
out (they stay in the funders tables). Branches and subsidiaries are counted with their group (Stanbic with the
Standard Bank Group, Citigroup Global Markets with Citi).

Two roles, read from each deal as recorded (the record names every party to a deal in one list, "by"):
  lead      Lenders and arrangers: the bank is named among the parties to a deal made to someone else (a syndicate
            it leads or joins, a bond it arranges, a project it co-finances).
  partner   Partner banks: the deal is made to the bank itself (its name, or the short name the record gives it in
            brackets, is in the deal's title): a development financier lends to it, invests in it, buys its bond or
            guarantees its loans, and the bank lends on to small businesses, farmers, homes or projects.
"""
import json
import os
import re
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# One name for each banking group.
GROUP = {
    'Standard Chartered Bank': 'Standard Chartered', 'Standard Chartered Bank Botswana': 'Standard Chartered',
    'HSBC': 'HSBC',
    'Citi': 'Citi', 'Citibank': 'Citi', 'Citigroup': 'Citi', 'Citigroup Global Markets Limited': 'Citi',
    'J.P. Morgan': 'J.P. Morgan', 'J.P. Morgan Securities plc': 'J.P. Morgan', 'JPMorgan': 'J.P. Morgan',
    'JPMorgan Chase Bank': 'J.P. Morgan',
    'Societe Generale': 'Société Générale', 'Société Générale Côte d’Ivoire': 'Société Générale',
    'Société Générale Ghana': 'Société Générale', 'Société Générale Sénégal': 'Société Générale',
    'BNP Paribas Bank Polska': 'BNP Paribas',
    'Crédit Agricole CIB': 'Crédit Agricole',
    'Natixis CIB': 'Natixis',
    'Banco Santander Chile': 'Santander', 'Santander México': 'Santander',
    'BBVA México': 'BBVA', 'Casa de Bolsa BBVA México': 'BBVA', 'BBVA Casa de Bolsa': 'BBVA',
    'Scotiabank Mexico': 'Scotiabank', 'Scotiabank México': 'Scotiabank', 'Scotiabank Inverlat': 'Scotiabank',
    'Standard Bank': 'Standard Bank Group', 'Stanbic Bank Tanzania': 'Standard Bank Group',
    'Stanbic Bank Uganda': 'Standard Bank Group', 'Stanbic Bank Zimbabwe': 'Standard Bank Group',
    'Goldman Sachs International': 'Goldman Sachs',
    'UniCredit Bank': 'UniCredit', 'UniCredit Bank Czech Republic and Slovakia': 'UniCredit',
    'Sumitomo Mitsui Banking Corporation': 'SMBC',
    'Ecobank Centrafrique': 'Ecobank', 'Absa Bank Ghana': 'Absa', 'Access Bank Ghana': 'Access Bank',
    'FirstBank UK': 'FirstBank', 'Bank of Africa United Kingdom': 'Bank of Africa',
    'NLB Banka Podgorica': 'NLB', 'UBS AG': 'UBS', 'Westpac Banking Corporation': 'Westpac',
    'Banco Promerica RD': 'Banco Promerica', 'Scotiabank': 'Scotiabank',
}
# A group's local banks and arms, by the start of their names.
PREFIX = [('Standard Chartered', 'Standard Chartered'), ('Stanbic', 'Standard Bank Group'), ('Standard Bank', 'Standard Bank Group'),
          ('Soci\u00e9t\u00e9 G\u00e9n\u00e9rale', 'Soci\u00e9t\u00e9 G\u00e9n\u00e9rale'), ('Societe Generale', 'Soci\u00e9t\u00e9 G\u00e9n\u00e9rale'),
          ('Citi', 'Citi'), ('HSBC', 'HSBC'), ('J.P. Morgan', 'J.P. Morgan'), ('JPMorgan', 'J.P. Morgan'), ('BNP Paribas', 'BNP Paribas'),
          ('Cr\u00e9dit Agricole', 'Cr\u00e9dit Agricole'), ('Natixis', 'Natixis'), ('Banco Santander', 'Santander'),
          ('Santander', 'Santander'), ('BBVA', 'BBVA'), ('Casa de Bolsa BBVA', 'BBVA'), ('Scotiabank', 'Scotiabank'),
          ('UniCredit', 'UniCredit'), ('Ecobank', 'Ecobank'), ('Absa', 'Absa'), ('Access Bank', 'Access Bank'),
          ('Bank of Africa', 'Bank of Africa'), ('Equity Bank', 'Equity Bank'), ('KCB Bank', 'KCB'), ('ProCredit', 'ProCredit'),
          ('Raiffeisen', 'Raiffeisen'), ('Erste', 'Erste'), ('OTP Bank', 'OTP Bank'), ('NLB', 'NLB'), ('Addiko', 'Addiko'),
          ('Banco Promerica', 'Banco Promerica'), ('Goldman Sachs', 'Goldman Sachs'), ('Deutsche Bank', 'Deutsche Bank'),
          ('Barclays', 'Barclays'), ('Commerzbank', 'Commerzbank'), ('Sumitomo Mitsui', 'SMBC'), ('SMBC', 'SMBC'),
          ('MUFG', 'MUFG'), ('Mizuho', 'Mizuho'), ('Emirates NBD', 'Emirates NBD'), ('First Abu Dhabi', 'First Abu Dhabi Bank'),
          ('UBS', 'UBS'), ('Westpac', 'Westpac')]
# Banks whose names do not say "bank".
ALSO = {'Goldman Sachs', 'Morgan Stanley', 'MUFG', 'Natixis', 'SEB', 'Swedbank', 'UBS', 'Barrenjoey Markets',
        'Credit Suisse', 'Itaú Unibanco', 'Crédit Coopératif', 'Emirates NBD', 'Citi', 'Citigroup', 'HSBC',
        'J.P. Morgan', 'JPMorgan', 'BNP Paribas', 'Société Générale', 'Societe Generale',
        'Crédit Agricole', 'Crédit Agricole CIB', 'Commerzbank', 'Barclays', 'ING', 'Santander', 'BBVA', 'Nomura',
        'Mizuho', 'Daiwa', 'Raiffeisen Bank International', 'Nedbank', 'Absa'}
BANKISH = re.compile(r'bank|banque|banco|banca', re.I)
# Not private sector banks: development, central and export-import banks, public agencies, banks owned by a state.
PUBLIC = re.compile(
    r'development|central bank|reserve bank|monetary authority|sid bank|nationalbank|norges bank|bank negara|bank of ghana|national bank of georgia|world bank'
    r'|investment bank|infrastructure bank|export-import|\bexim|eximbank|afreximbank|instituto de crédito oficial'
    r'|kommunalbanken|husbanken|nwb bank|bng bank|kfw|british business bank|bank gospodarstwa|banque des territoires'
    r'|fomento|bancomext|banco nacional de panam|banco da amaz|banco do nordeste|bancoestado|strategic banking'
    r'|municipality credit|iller banka|İller|otbasy|crédit et d.investissement|credit guarantee|hacienda'
    r'|mortgage bank|grameen|foundation|ecowas|black sea|nadbank|bank of industry|caisse d.epargne de l.etat'
    r'|bank of china|^icbc$|bank of communications|state bank of india|vakıfbank|krungthai|la banque agricole'
    r'|bank for economic|islamic development|asian|african|european|inter-american|caribbean development|ifc\b|idb'
    r'|international finance corporation', re.I)
# One name for two different banks: each is kept with its nation.
SAME_NAME = {'NMB Bank'}
ROLE = re.compile(r'\s*\((?:[^()]*)\)\s*$')


def bank(name):
    """The banking group a name belongs to, or None when the name is not a private sector bank."""
    if not name:
        return None
    n = ROLE.sub('', name).strip()  # "Citi (issuing and paying agent)", "Vista Bank Burkina (arranger)"
    if not n or PUBLIC.search(n):
        return None
    g = GROUP.get(n)
    if not g:
        g = next((grp for pre, grp in PREFIX if n.lower().startswith(pre.lower())), None)
    if g:
        return g
    if n in ALSO or BANKISH.search(n):
        return n
    return None


def _aliases(raw, x):
    """The names the record gives a bank in a deal: its own, and a short name in brackets after it."""
    out = [raw]
    for m in re.finditer(re.escape(raw) + r'\s*\(([^()]{2,40})\)', '%s %s' % (x.get('text', ''), x.get('detail', ''))):
        out.append(m.group(1))
    return out


def role(raw, x):
    """partner when the deal is made to the bank itself, else lead."""
    title = x.get('deal', '')
    for a in _aliases(raw, x):
        if a and a in title:
            # "Infrastructure loan from Standard Chartered Bank Botswana": the bank named as the lender
            return 'lead' if re.search(r'\b(?:from|by)\s+(?:the\s+)?' + re.escape(a), title) else 'partner'
    return 'lead'


def tables(deals):
    """{role: {group: {'deals': [i...], 'nations': Counter, 'std': Counter, 'latest': 'YYYY-MM'}}} from the deal index."""
    T = {'lead': defaultdict(lambda: {'deals': [], 'nations': Counter(), 'std': Counter(), 'latest': ''}),
         'partner': defaultdict(lambda: {'deals': [], 'nations': Counter(), 'std': Counter(), 'latest': ''})}
    for i, x in enumerate(deals):
        seen = set()
        for raw in x.get('by', []) or []:
            g = bank(raw)
            if not g:
                continue
            if g in SAME_NAME:
                g = '%s (%s)' % (g, x.get('name_of_nation', ''))
            r = role(ROLE.sub('', raw).strip(), x)
            if (r, g) in seen:
                continue
            seen.add((r, g))
            e = T[r][g]
            e['deals'].append(i)
            e['nations'][x['nation']] += 1
            for s in x.get('standards', []):
                e['std'][s] += 1
            if x.get('date') and x['date'] > e['latest']:
                e['latest'] = x['date']
    return T


def ranked(t):
    return sorted(t, key=lambda g: (-len(t[g]['deals']), -len(t[g]['nations']), g))


def arrangers():
    """Banks named as arrangers of bonds and loans on the wire (recorded since 21 Nov 2026, each with its source):
    [(group, items, nations)], most items first."""
    p = os.path.join(ROOT, 'data', 'state-of-nations.json')
    with open(p, encoding='utf-8') as f:
        wire = json.load(f).get('wire', [])
    cnt, nat = Counter(), defaultdict(set)
    for w in wire:
        if not w.get('arrangers_source'):
            continue
        seen = set()
        for a in w.get('arrangers') or []:
            g = bank(a)
            if g and g not in seen:
                seen.add(g)
                cnt[g] += 1
                nat[g].add(w.get('where') or '')
    return [(g, cnt[g], len(nat[g])) for g in sorted(cnt, key=lambda g: (-cnt[g], -len(nat[g]), g))]


if __name__ == '__main__':
    import sys
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import deals_index as di
    deals = di.build()
    T = tables(deals)
    for r in ('lead', 'partner'):
        names = ranked(T[r])
        print('%s: %d banks, %d deals' % (r, len(names), len({i for g in names for i in T[r][g]['deals']})))
        for g in names[:25]:
            print('  %3d %2d  %s' % (len(T[r][g]['deals']), len(T[r][g]['nations']), g))
    print('arrangers on the wire:', arrangers()[:15])
