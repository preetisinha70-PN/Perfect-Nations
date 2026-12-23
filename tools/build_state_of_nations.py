#!/usr/bin/env python3
"""Build the State of Nations page (perfectnations.com/state-of-nations/) and its nation data.

The page is about Solutions: one Solution that Perfect Nations designs for every open blueprint nation,
to end extreme poverty and secure the seven basic standards of living through innovative finance.
v9.0 (16 Nov 2026): no super intelligence on the site (Preeti Sinha, Founder): every sentence naming it is
  gone from the Solutions, the Deal Notes, the playbook and the lead; the page script drops any such sentence a
  data file carries later (tools/no_si.py holds the same rule).
v8.0: Perfect Nations Solutions, designed by Perfect Nations (the Steward-General, 9 Nov 2026).
  "dispatches" in data/state-of-nations.json now holds the designed Solutions (kind "design"): no, slug,
  nation, blueprint, title, standfirst (the idea), challenge (sourced), advises (the finance Perfect Nations
  advises; never a sentence about super intelligence, 16 Nov 2026), how (Assets, Capital, Solutions), proof (the deal that
  proves it, from data/capital-architecture.json or a nation's record), first (the first move), standards,
  figure, caption, gap_seen and sources. The market deals that were Solutions move to "deals" and show as
  Deal Notes above the wire. The nation finder band is retired: the page links each Solution to the
  nation's seven standards in data/solutions-by-nation.json, which now names the nation's design.
v7.3: fewer words, and richer advice (9 Nov 2026).
  One headline and one line per band, the detail one click away in a Read more disclosure or the
  dispatch; the ticker carries three Solutions and five deals; the count above each standard's nations
  is shorter. The PLAYBOOK advice is unchanged here.
v7.2: What Perfect Nations advises (9 Nov 2026).
  Each Solution reads as an advisory firm's advice to a client: the challenge, then what Perfect Nations advises
  (the field "advises" in data/state-of-nations.json and in each standard of the playbook below). The
  steps of a Solution are 01 The challenge, 02 The deal, 03 What Perfect Nations advises.

    python3 tools/build_state_of_nations.py           build pages/state-of-nations.html and the data
    python3 tools/build_state_of_nations.py --data    rebuild data/solutions-by-nation.json only

Sources (never edited here):
  src/state-of-nations.html        the page itself (style, markup, script), root id pn-son
  data/state-of-nations.json       the Solutions ("dispatches") and the wire; kept by the Correspondent
  data/<nation>.json               each open blueprint: coverage, guarantees, capital.register;
                                   kept by the Nation Stewards
  data/blueprints.json             the index of open blueprints (names, urls)
  data/capital-architecture.json   the instrument library whose deals prove the playbook
  pages/home-rule.html             the gold line between sections, shared with the homepage (in place
                                   of the painted botanical seams since v7.2, 9 Nov 2026)

Writes:
  data/solutions-by-nation.json    the page reads it on every visit; it mirrors the nation files and
                                   adds no fact (data: commit straight to main)
  pages/state-of-nations.html      the one-file page, served by the Perfect Nations Live Pages plugin
                                   (manifest key pn-son); goes through a pull request

The State of Nations Steward (skill steward-state-of-nations) runs the page build; the Correspondent
runs --data after every watch. Plain ASCII out: every other character becomes an HTML entity.
"""
import html
import json
import urllib.parse
import re
import sys
import unicodedata
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
PAGES = ROOT / 'pages'
SRC = ROOT / 'src' / 'state-of-nations.html'
OUT = PAGES / 'state-of-nations.html'
NATION_DATA = DATA / 'solutions-by-nation.json'
sys.path.insert(0, str(ROOT / 'tools'))
import concepts as CONCEPTS  # noqa: E402  (tools/concepts.py: which Solutions are published as Concepts)
import trusted_sources as TS  # noqa: E402  (tools/trusted_sources.py: v13.11, the trusted sources)
from urllib.parse import quote  # noqa: E402

VERSION = '13.14'  # v13.13: a Deal Note gives the first lines of the Perfect Nations view; the full view and advice are for Co-Designers, in the Perfect Nations app, and are never written into the page (Preeti Sinha, President and CEO, 19 Dec 2026: "Yes please", then "Yes").  # v13.12: the masthead date follows the latest edition, and a wire entry without an address no longer stops the build (Preeti Sinha, 19 Dec 2026: "State of nations page did not update ? Different deals on wire in app versus website?").  # v13.11: trusted sources only, and a term sheet for every deal: a deal reported only in the news names no article and links none (Perfect Nations holds it on file for checking), opens its own term sheet written from the facts of the deal (public.auto_terms), and shows the Auditor's check; a link leaves the page only for a trusted source, data/trusted-sources.json (Preeti Sinha, President and CEO, 19 Dec 2026: "Yes do 1 and 2"; "Automatic term sheet").  # v13.10: the page opens at its masthead, with the homepage's guard: the body a normal page, held at its top until it has loaded (Preeti Sinha, 18 Dec 2026: "State of nations still jumping to perfect nations wire !! Can you please really fix it .. like thr homepage").  # v13.9: the wire is read from the one deal database (site/wire.json, from public.site_wire()), the file's wire only if it cannot be read (Preeti Sinha, President and CEO, 17 Dec 2026: "I want only one database from which even the state of nations pulls").  # v13.8: the lead story carries its date in its top line (Preeti Sinha, 17 Dec 2026: "I need a date here for the top article").  # v13.7: the Op-Eds signed President and CEO; her title reads President and CEO everywhere (Preeti Sinha, 16 Dec 2026: "Yes change everywhere to President and CEO on website and app").  # v13.6: the search under the dateline opens the Perfect Nations Deal Database in the app, with the words typed (Preeti Sinha, 16 Dec 2026: "Yes").  # v13.5: Perfect Nations Op-Eds as cards only, each opening its own post; no Op-Ed in full on this page (Preeti Sinha, Founder and Chief Designer, 14 Dec 2026: "The short cards are fine.").  # v13.4: Perfect Nations Op-Eds (so named at her word the same day): the latest six as cards, then every Op-Ed in full, the newest first and any other at #op-ed-N, built from data/op-eds.json by tools/build_op_eds.py (Preeti Sinha, Founder and Chief Designer, 14 Dec 2026: "display at least 6 opeds ... with links to all opeds").  # v13.3: Solutions in Design in quieter, professional type: an upright title, a smaller lead, card names and lines in their own case at about 16 and 13 px (Preeti Sinha, Founder and Chief Designer, 12 Dec 2026: "Make them more professional").  # v13.2: The Founder's Op-Ed in the same format as on the homepage, its style, page and script read from pages/home-founders-note.html (Preeti Sinha, Founder and Chief Designer, 12 Dec 2026: "use same format as on homepage").  # v13.1: The Founder's Op-Ed directly after Perfect Nations Analysis, before the Wire (Preeti Sinha, Founder and Chief Designer, 12 Dec 2026: "It should come after analysis").  # v13.0: the newsletter's masthead (laurels, the logo in its gold ring, Georgia); The Founder's Op-Ed after the Wire; Solutions in Design (every designed Solution from No. 1, in Earthrise green) in place of the Concepts (Preeti Sinha, Founder and Chief Designer, 11 Dec 2026).  # v12.3.2: the other routine government borrowing (treasury bills, bond auctions and tenders, regular domestic and regional-market issues) leaves the wire (Preeti Sinha, Founder, 10 Dec 2026: "Yes remove routine ones")  # v12.3.1: the routine treasury securities and government bond tenders leave the wire (Gabon, New Zealand; Preeti Sinha, Founder, 10 Dec 2026: "Yes remove them")  # v12.3: a Deal Note ends with Contact Perfect Nations, which opens the Contact page on Discuss a deal (Preeti Sinha, Founder, 9 Dec 2026)  # v12.2: State of Nations is a daily newsletter: Get it every morning, and the morning edition holds the Deal of the Day, the Perfect Nations(R) Wire, the Analysis and the Nation Portrait (Preeti Sinha, Founder, 6 Dec 2026: 'We are going to do daily State of Nations Newsletter')  # v12.1: the wire is the Perfect Nations(R) Wire, everywhere on the page (Preeti Sinha, Founder, 3 Dec 2026: 'Everywhere call tge wire or newswire or capital wire or solutions wire as the Perfect Nations (R) Wire')  # v12.0: the long Deal Notes become Perfect Nations Analysis No. 1, 2, 3 in their own series; no Latest on the wire box; the Analysis column holds the weekly Analyses alone (Preeti Sinha, Founder, 3 Dec 2026: "Yes make the 3 changes")  # v11.5: a search bar under the dateline: the words typed open /search/?q=, every deal, Pipeline line, Deal Note and Newswire item (Preeti Sinha, Founder, 2 Dec 2026: "The State of Nations page needs a search button too")  # v11.4: the Concepts become their own tight page inside the paper; vintage ears; the close becomes a subscription coupon (Preeti Sinha, 1 Dec 2026)  # v11.3: a Deal Note with a term sheet for every deal; External article on every outside link; the Perfect Nations Analysis column (Preeti Sinha, 30 Nov 2026)  # v11.2: the lead story is the latest deal on the wire, of any kind (Preeti Sinha, 30 Nov 2026)  # v11.1: the Solutions leave the Data Room and the approved ones are published, free, as Perfect Nations Concepts: the Concepts column, the opinion page of the newspaper (Preeti Sinha, 30 Nov 2026)  # v11.0: State of Nations looks like a newspaper; the lead story is the latest Nation-led deal (Preeti Sinha, 30 Nov 2026)  # v10.4: the wire leads with the deals nations do themselves (Preeti Sinha, 30 Nov 2026)  # v10.3: "Every development loan, bond, grant and guarantee" (Preeti Sinha, 29 Nov 2026: use the word development)  # v10.2: the Data Room is in the Investor Portal (Observer, Investor and Deal Maker Portals; Preeti Sinha, 29 Nov 2026)
# v10.0: v10.0: the newswire for development finance first; the Solutions move to the Data Room: the page shows The challenge, and a locked line opens /membership/ (Preeti Sinha, Founder, 28 Nov 2026)
# v9.4: our AI is called Perfect Nations Intelligence (24 Nov 2026)
# 9.2: the nation list sorts by letters alone, accents set aside; Palestine links to its page (Preeti Sinha, Founder, 21 Nov 2026)
# 9.1: each standard filter shows the Solutions designed for it (the Founder, 21 Nov 2026)
# 8.5: Solutions No. 45 to 50: Cameroon, Chad, Cuba, Iraq, Palestine and Nigeria, after Energy and Health were re-measured (the Steward-General, 12 Nov 2026)
# v8.4: light reading sections, Earthrise accents (the Steward-General, 10 Nov 2026)
# v8.3: Discuss this Solution in the reader of every Solution (the Steward-General, 10 Nov 2026)
# v8.2: the close button of every pop-up is one design: a gold X drawn as two strokes, centred in a circle (the Steward-General, 9 Nov 2026)
ORDER = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood']
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
          'October', 'November', 'December']
WIRE_STATIC = 12     # wire items written into the page besides the lead story (the live file replaces them)
SOL_SHOWN = 7        # Solutions shown on a laptop before Show all (the lead and six)
TICK_WIRE = 5        # deals in the moving list, after the three newest Solutions
SITE = 'https://perfectnations.com'

# ---------------------------------------------------------------------------------------------
# THE PLAYBOOK: for each standard, the instrument that closes the gap, the deal that proved it, and
# what Perfect Nations advises ("advises", written from "ffd" and adding no fact; it opens with
# the nations it addresses, as the label above it already names Perfect Nations; the page and the
# blueprints show "advises", and keep "ffd" and the internal "si" notes in the data only). "lib" names an instrument in
# data/capital-architecture.json, whose figure, place, year and source are used unchanged. Food and
# Health carry their own primary source.
# Changing a line here is a page change: raise VERSION and open a pull request.
# ---------------------------------------------------------------------------------------------
PLAYBOOK = {
    'Food': {
        'head': 'Protect the harvest before it fails.',
        'name': 'Sovereign drought insurance',
        'ffd': 'Parametric cover releases funds on measured rainfall, so food reaches families within weeks of a failed season, without waiting for an appeal.',
        'proof': {'where': 'Malawi', 'year': '2024', 'figure': '$11.2M',
                  'label': 'released after the El Niño drought, for food aid to about 235,000 households',
                  'source': 'African Development Bank, August 2024',
                  'url': 'https://www.afdb.org/en/news-and-events/press-releases/african-development-bank-group-and-african-risk-capacity-group-issue-112-million-insurance-payout-government-malawi-73593'},
        'si': 'SI reads rainfall, harvests and food prices district by district, sets the trigger and prices the cover before the season begins.',
        'advises': 'Nations where food is furthest from reach should buy drought insurance that releases funds on measured rainfall, with the trigger and the price of the cover set district by district before the season begins.',
        'first': 'sovereign drought insurance',
    },
    'Water': {
        'head': 'Turn cheaper debt into safe water.',
        'name': 'Debt-for-climate-resilience swap',
        'ffd': 'Guarantees replace costly debt with cheaper debt, and the savings are committed to water and sewerage.',
        'lib': 'debt-for-climate',
        'si': 'SI maps every household without safe water at home, prices each connection, and follows the savings into every main and treatment plant.',
        'advises': 'Nations where water is furthest from reach should swap costly debt for cheaper, guaranteed debt and commit the savings to water and sewerage.',
        'first': 'a debt-for-resilience swap bound to water',
    },
    'Shelter': {
        'head': 'Ring-fence bond money for homes and sanitation.',
        'name': 'Social bond',
        'ffd': 'The proceeds can be spent only on eligible homes, toilets and sewers, reported to investors every year.',
        'lib': 'social-bond',
        'si': 'SI finds the homes without a safe toilet, groups them into programmes investors can finance, and reports each unit delivered.',
        'advises': 'Nations where shelter is furthest from reach should issue a social bond whose proceeds can be spent only on eligible homes, toilets and sewers.',
        'first': 'a social bond for homes and sanitation',
    },
    'Energy': {
        'head': 'Finance clean power and clean cooking at national scale.',
        'name': 'Sovereign green bond',
        'ffd': 'Bond money ring-fenced for clean energy under a published framework, with every allocation reported to investors.',
        'lib': 'green-bond',
        'si': 'SI counts the households still cooking with wood, charcoal or kerosene, prices the switch per home, and tracks every project the bond finances.',
        'advises': 'Nations where energy is furthest from reach should issue a sovereign green bond ring-fenced for clean power and clean cooking.',
        'first': 'a sovereign green bond for clean power and cooking',
    },
    'Education': {
        'head': 'Finance learning, not only classrooms.',
        'name': 'Program-for-Results',
        'ffd': 'Each tranche of the loan is released only when pupils reach an agreed learning level, verified independently.',
        'lib': 'program-for-results',
        'si': 'SI tracks reading levels school by school, sets the targets that release each tranche, and flags the schools falling behind.',
        'advises': 'Nations where education is furthest from reach should borrow on a Program-for-Results basis, releasing each tranche only when pupils reach an agreed learning level, verified independently.',
        'first': 'a Program-for-Results that rewards learning',
    },
    'Health': {
        'head': 'Let lower debt costs finance care.',
        'name': 'Debt-for-health guarantee',
        'ffd': 'A development bank guarantee cuts the cost of existing debt, and the savings are bound to the health system before they can be spent elsewhere.',
        'proof': {'where': 'Barbados', 'year': '2026', 'figure': '$175M',
                  'label': 'IDB guarantee, 20 years; about US$160 million of the savings for health care',
                  'source': 'Inter-American Development Bank, project BA-U0003',
                  'url': 'https://www.iadb.org/en/project/BA-U0003'},
        'si': 'SI prices the essential services each citizen lacks, finds the costly debt to refinance, and follows every saving into clinics and care.',
        'advises': 'Nations where health is furthest from reach should refinance costly debt behind a development bank guarantee and bind the savings to the health system before they can be spent elsewhere.',
        'first': 'a debt-for-health guarantee',
    },
    'Livelihood': {
        'head': 'Let local banks lend to the enterprises that hire.',
        'name': 'Small-business credit guarantee',
        'ffd': 'A facility guarantees most of each small-business loan, so local banks lend to firms they would otherwise turn away.',
        'lib': 'sme-credit-guarantee',
        'si': 'SI matches enterprises to lenders, prices the risk the guarantee must carry, and counts the jobs each loan creates.',
        'advises': 'Nations where livelihoods are furthest from reach should set up a facility that guarantees most of each small-business loan, so that local banks lend to the firms they would otherwise turn away.',
        'first': 'a small-business credit guarantee',
    },
}

# Words that tie an instrument on a nation's record to a standard (name, detail and text are read).
AT_WORK = {
    'Food': r'\bfood|agri|\bfarm|nutrition|irrigat|\bcrops?\b',
    'Water': r'\bwater|sanitation|sewer',
    'Shelter': r'\bhous|sanitation|toilet|\bhomes?\b|slum|shelter',
    'Energy': r'\benergy|\bpower\b|electri|hydro|solar|geotherm|clean cooking|\bgrid\b|transmission',
    'Education': r'educat|\bschool|learning|literacy|teacher|pupil',
    'Health': r'\bhealth|hospital|clinic|vaccin|medical',
    'Livelihood': r'\bjobs?\b|employment|small business|\bm?smes?\b|enterprise|livelihood|entrepreneur',
}

def fold(text):
    """One alphabetical order across the site: letters only, accents set aside (Côte d’Ivoire with C, Türkiye with T),
    on the request of Preeti Sinha, Founder, 21 November 2026."""
    return ''.join(c for c in unicodedata.normalize('NFD', text) if not unicodedata.combining(c)).lower()



def a(text):
    """Escape for HTML and turn every non-ASCII character into a numeric entity."""
    return html.escape(str(text), quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def std_name(s):
    return 'Livelihood' if str(s).startswith('Livelihood') else str(s)


def load(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))


def short_date(iso):
    y, m, d = iso.split('-')
    return '%d %s %s' % (int(d), MONTHS[int(m) - 1][:3], y)


def long_date(iso):
    y, m, d = iso.split('-')
    return '%d %s %s' % (int(d), MONTHS[int(m) - 1], y)


# ---------------------------------------------------------------------------------------------
# THE NATION DATA
# ---------------------------------------------------------------------------------------------
def playbook():
    lib = {}
    for fam in load(DATA / 'capital-architecture.json')['index']['families']:
        for it in fam.get('items', []):
            lib[it['id']] = it
    out = []
    for s in ORDER:
        p = dict(PLAYBOOK[s])
        if 'lib' in p:
            it = lib.get(p.pop('lib'))
            if not it:
                sys.exit('playbook: %s names an instrument missing from capital-architecture.json' % s)
            p['proof'] = {k: it.get(k, '') for k in ('where', 'year', 'figure', 'label', 'source', 'url')}
        # v9.3: what AI makes possible for the standard, on the blueprints of nations without a designed Solution
        # (written from the internal "si" note: the site says AI for what exists today, 24 Nov 2026)
        if p.get('si'):
            p['ai'] = re.sub(r'^SI\b', 'Perfect Nations Intelligence', p['si'])
        p['standard'] = s
        out.append(p)
    return out


def at_work(d, far):
    """The instrument on the nation's record that best serves its furthest standard, or None.
    The name and note count most; the text counts only when it names the standard itself."""
    best, top = None, 0
    word = re.compile(r'\b%s' % far.lower(), re.I)
    for i, r in enumerate((d.get('capital') or {}).get('register', [])):
        if not str(r.get('url', '')).startswith('https://'):
            continue
        head = ' '.join(str(r.get(k, '')) for k in ('name', 'note', 'detail'))
        text = str(r.get('text', ''))
        score = 3 * len(re.findall(AT_WORK[far], head, re.I))
        if word.search(text):
            score += 2 + len(re.findall(AT_WORK[far], text, re.I))
        if str(r.get('status', '')).lower() in ('completed', 'closed', 'cancelled', 'withdrawn'):
            score -= 1
        if score > top:
            best, top = r, score
    if not best:
        return None
    return {'name': best.get('name', ''), 'amount': best.get('amount', ''), 'money': bool(best.get('money')),
            'status': best.get('status', ''), 'url': best.get('url', '')}


def is_design(s):
    """A Solution that Perfect Nations designed (v8.0), as opposed to a deal read as a Solution before it."""
    return s.get('kind') == 'design' or bool(s.get('advises') and s.get('how'))


def design_of(solutions, name):
    """The nation's designed Solution, in brief, for the blueprints and the page: no, title, idea, advice."""
    ds = sorted([s for s in solutions if s.get('nation') == name and is_design(s)], key=lambda s: s['no'], reverse=True)
    if not ds:
        return None
    d = ds[0]
    return {'no': d['no'], 'title': d['title'], 'idea': d.get('standfirst', ''), 'advises': d.get('advises', ''),
            'ai': d.get('ai', ''), 'url': '%s/state-of-nations/#solution-%02d' % (SITE, d['no'])}


def nations(solutions):
    index = load(DATA / 'blueprints.json')
    rows = []
    for e in index.get('open', []):
        slug = e.get('slug')
        f = DATA / ('%s.json' % slug)
        if not slug or not f.exists():
            continue
        d = load(f)
        cv = d.get('coverage') or {}
        far = std_name(cv.get('set_by') or '')
        if far not in ORDER or not cv.get('gap'):
            continue
        seven = []
        src = {}
        for g in d.get('guarantees', []):
            name = std_name(g.get('name', ''))
            if name not in ORDER:
                continue
            v = g.get('value')
            seven.append([name, g.get('display', ''), v if isinstance(v, (int, float)) else None,
                          g.get('note', ''), g.get('source', ''), g.get('url', '')])
            if name == far:
                src = {'label': g.get('source', ''), 'url': g.get('url', '')}
        seven.sort(key=lambda x: ORDER.index(x[0]))
        work = at_work(d, far)
        name = e.get('name') or d.get('nation') or slug
        rows.append({
            'slug': slug, 'name': name, 'url': e.get('url') or '%s/blueprints/%s/' % (SITE, slug),
            'standard': far, 'gap': cv.get('gap', ''), 'gap_text': cv.get('gap_text', ''),
            'source': src, 'seven': seven, 'at_work': work,
            'solutions': sorted([s['no'] for s in solutions if s.get('nation') == name and is_design(s)], reverse=True),
            'design': design_of(solutions, name),
        })
    rows.sort(key=lambda r: fold(r['name']))
    return rows


def std_counts(nat):
    c = {s: 0 for s in ORDER}
    for n in nat['nations']:
        c[n['standard']] += 1
    return c


def build_data():
    son = load(DATA / 'state-of-nations.json')
    data = {
        'page': 'solutions-by-nation',
        'updated': date.today().isoformat(),
        'about': ('Built by tools/build_state_of_nations.py from data/<nation>.json (coverage, guarantees, '
                  'capital.register) and data/capital-architecture.json. Read by perfectnations.com/state-of-nations/ '
                  'on every visit. Adds no fact: change a figure in its nation file, then rebuild.'),
        'standards': playbook(),
        'nations': nations(son.get('dispatches', [])),
    }
    NATION_DATA.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
    return data, son


# ---------------------------------------------------------------------------------------------
# THE PAGE PARTS (the page script draws the same markup from the live files)
# ---------------------------------------------------------------------------------------------
MARKS = re.compile('[\u0300-\u036f]')
MONEY = re.compile(r'^(?:~|Up to |About )?(?:[A-Z]{1,3}\s?)?[$]|^(?:EUR|GHS|KSh|KES|INR|FJD|R\$|M)\s?[0-9]')


def nrm(t):
    """As the page script's nrm(): lower case, no accents, words only (for the nation search)."""
    t = MARKS.sub('', unicodedata.normalize('NFD', str(t or '').lower()))
    return re.sub(r'[^a-z0-9]+', ' ', t).strip()


def std_chips(stds):
    """The standards a Solution moves; the first (the one it is designed for) is filled and decides its filter."""
    return '<ul class="sn-std">%s</ul>' % ''.join(('<li class="is-lead" title="Designed for %s">%s</li>' % (a(s), a(s))) if i == 0 else '<li>%s</li>' % a(s) for i, s in enumerate(stds))


LOCK_ROW = ('<div class="sn-lock"><dt>What Perfect Nations advises</dt><dd><span class="sn-lockbar" aria-hidden="true"></span>'
            '<a href="https://app.perfectnations.com/sign-in" target="_blank" rel="noopener">Open to Co-Designers</a></dd></div>')


def solution_card(s):
    """A Perfect Nations Solution: nation and number, the name, the idea, The challenge, What Perfect Nations
    advises, the standards it moves and Read the Solution (the reader opens on the page)."""
    no = int(s['no'])
    stds = s.get('standards', [])
    bp = ' data-bp="%s"' % a(s['blueprint']) if str(s.get('blueprint', '')).startswith('https://') else ''
    rows = [(t, s.get(k)) for t, k in (('The challenge', 'challenge'),) if s.get(k)]
    # v10.0: What Perfect Nations advises (and the AI line) is in the Data Room: never written into the page
    ai = LOCK_ROW
    return ''.join([
        '<li class="sn-c" data-no="%d" data-std="%s"%s data-q="%s">' % (no, a(';'.join(stds)), bp, a(nrm('%s %s' % (s.get('nation', ''), s['title'])))),
        '<div class="sn-c__k"><b>%s</b><span>Solution No. %02d</span></div>' % (a(s.get('nation', '')), no),
        '<h3><a href="#solution-%02d">%s</a></h3>' % (no, a(s['title'])),
        '<p class="sn-c__i">%s</p>' % a(s['standfirst']) if s.get('standfirst') else '',
        '<dl class="sn-c__x">%s%s</dl>' % (''.join('<div><dt>%s</dt><dd>%s</dd></div>' % (t, a(w)) for t, w in rows), ai) if rows else '',
        '<div class="sn-c__ft">%s<span class="sn-c__go">Read the Solution</span></div></li>' % std_chips(stds)])


def designs(son):
    return sorted([s for s in son.get('dispatches', []) if is_design(s)], key=lambda s: s['no'], reverse=True)


# ---------------------------------------------------------------------------------------------
# v13.0 (11 Dec 2026): The Founder's Op-Ed and Solutions in Design
WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']


def weekday(iso):
    y, m, d = (int(x) for x in iso.split('-'))
    return WEEKDAYS[date(y, m, d).weekday()]


def oped_block():
    """Perfect Nations Op-Eds (v13.5): the latest six as cards only, each opening the Op-Ed's own post (v13.4 also held
    every Op-Ed in full; Preeti Sinha, 14 Dec 2026: "I don't want the long form of the op-eds on the state of the wire.
    The short cards are fine."). Built by tools/build_op_eds.py from data/op-eds.json into pages/op-eds-son.html, in the same
    format as the homepage's part, so the two never differ (Preeti Sinha, Founder and Chief Designer, 14 Dec 2026:
    "display at least 6 opeds ... with links to all opeds")."""
    src = (PAGES / 'op-eds-son.html').read_text(encoding='utf-8')
    body = re.sub(r'^<!--.*?-->\s*', '', src, count=1, flags=re.S)
    if 'id="fn-title"' not in body or 'class="fn-rail' not in body:
        sys.exit("Perfect Nations Op-Eds: run python3 tools/build_op_eds.py first (pages/op-eds-son.html is incomplete)")
    return body.strip()


def design_list(son):
    """Solutions in Design: every designed Solution, from No. 1, each opening to its challenge, the advice and the first move."""
    ds = sorted(designs(son), key=lambda x: int(x['no']))
    out = []
    for d in ds:
        no = int(d['no'])
        stds = [std_name(x) for x in (d.get('standards') or [])]
        rows = []
        if d.get('challenge'):
            rows.append('<p><b>The challenge</b>%s</p>' % a(d['challenge']))
        if d.get('advises'):
            rows.append('<p><b>What Perfect Nations advises</b>%s</p>' % a(d['advises']))
        if d.get('first'):
            rows.append('<p><b>The first move</b>%s</p>' % a(d['first']))
        acts = []
        if d.get('blueprint'):
            acts.append('<a href="%s">The %s blueprint</a>' % (a(d['blueprint']), a(d.get('nation', ''))))
        acts.append('<a href="https://perfectnations.com/contact/?about=solution-%d&amp;country=%s">Discuss this Solution</a>'
                    % (no, a(urllib.parse.quote(d.get('nation', '')))))
        out.append(
            '<li class="sn-sd__c" id="solution-%02d"><button type="button" class="sn-sd__b" aria-expanded="false" aria-controls="sn-sd-%02d">'
            '<span class="sn-sd__no">%02d</span><span class="sn-sd__nat">%s</span><span class="sn-sd__t">%s</span><span class="sn-sd__s">%s</span></button>'
            '<div class="sn-sd__d" id="sn-sd-%02d" hidden>%s<p class="sn-sd__std">%s</p><p class="sn-sd__a">%s</p></div></li>'
            % (no, no, no, a(d.get('nation', '')), a(d['title']), a(d.get('standfirst', '')), no, ''.join(rows),
               ''.join('<i>%s</i>' % a(x) for x in stds), ''.join(acts)))
    return '\n'.join(out), len(ds)


def solution_cards(son):
    ds = designs(son)
    out = []
    for i, s in enumerate(ds):
        c = solution_card(s)
        if i == 0:
            c = c.replace('<li class="sn-c"', '<li class="sn-c sn-c--lead"', 1)
        elif i >= SOL_SHOWN:
            c = c.replace('<li class="sn-c"', '<li class="sn-c" hidden', 1)
        out.append(c)
    return '\n'.join(out), len(ds)


CON_SHOWN = 4         # Concepts shown on a laptop before Show all (two on phones, set by the script)


def concept_card(c):
    """A Perfect Nations Concept (v11.1): an idea Perfect Nations proposes, not yet in place, in full and free.
    The label, the number, the nation and the day it was approved; the name, the idea, the figure, where it stands
    (Concept, Taken up, In place) and the standards; then The challenge, What Perfect Nations proposes, Who could take
    it forward, The first step and The deal that shows it can work; the open line, the actions and the sources.
    The page script draws the same card from the live file (conCard)."""
    no, src0 = c['no'], (c['sources'] or [{}])[0]
    stds = c['standards']
    k = ('<p class="sn-con__k"><b>%s</b><span>No. %02d</span><span>%s</span><time datetime="%s">%s</time></p>'
         % (CONCEPTS.LABEL, no, a(c['nation']), a(c['approved']), a(short_date(c['approved']))))
    fig = ''
    if c.get('figure'):
        fig = '<p class="sn-con__fig"><b%s>%s</b>%s</p>' % (' class="is-money"' if MONEY.match(c['figure']) else '', a(c['figure']),
                                                          '<span>%s</span>' % a(c['caption']) if c.get('caption') else '')
    at = CONCEPTS.STATUS.index(c['status'])
    path = '<ol class="sn-con__path" aria-label="Where this Concept stands">%s</ol>' % ''.join(
        '<li%s>%s</li>' % (' class="is-on" aria-current="step"' if i == at else (' class="is-done"' if i < at else ''), a(x))
        for i, x in enumerate(CONCEPTS.STATUS))
    head = '<header class="sn-con__h">%s<h3>%s</h3>%s%s%s%s</header>' % (
        k, a(c['title']), '<p class="sn-con__i">%s</p>' % a(c['standfirst']) if c.get('standfirst') else '', fig, path, std_chips(stds))
    def dl(rows, cls='sn-con__x'):
        return '<dl class="%s">%s</dl>' % (cls, ''.join('<div%s><dt>%s</dt><dd>%s</dd></div>' % (k, t, d) for t, d, k in rows))
    # v11.4: three columns on a laptop (the idea; the challenge and the proposal; the first step and the proof), with
    # Who could take it forward and the sources behind Read the whole Concept (the page script opens it).
    ch = a(c['challenge'])
    if CONCEPTS.https(src0.get('url')):
        ch += ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (a(src0['url']), a(src0.get('label') or 'Source'))
    main = dl([('The challenge', ch, ''), ('What Perfect Nations proposes', a(c['proposes']), ' class="is-pro"')])
    side = []
    if c.get('first'):
        side.append(('The first step', a(c['first']), ''))
    pr = c.get('proof') or {}
    if pr.get('name') and CONCEPTS.https(pr.get('url')):
        line = ''
        if pr.get('figure'):
            line += '<b%s>%s</b> ' % (' class="is-money"' if MONEY.match(pr['figure']) else '', a(pr['figure']))
        line += a('%s, %s, %s' % (pr['name'], pr.get('where', ''), pr.get('year', '')))
        if pr.get('label'):
            line += a(': %s.' % pr['label'])
        line += ' <a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (a(pr['url']), a(pr.get('source') or 'Source'))
        side.append(('The deal that shows it can work', line, ''))
    st = c.get('step') or {}
    if c['status'] != 'Concept' and st.get('text'):
        side.append((c['status'], a('%s: %s ' % (short_date(st['date']), st['text'])) +
                     '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (a(st['url']), a(st.get('source') or 'Source')), ' class="is-step"'))
    side = dl(side, 'sn-con__x sn-con__y') if side else ''
    srcs = [x for x in c['sources'] if CONCEPTS.https(x.get('url'))]
    src = ''
    if srcs:
        src = '<p class="sn-con__src">Sources: %s</p>' % ' &#183; '.join(
            '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>' % (a(x['url']), a(x.get('label') or x['url'])) for x in srcs)
    more_id = CONCEPTS.anchor(no) + '-more'
    more = '<div class="sn-con__w" id="%s">%s%s</div>' % (more_id, dl([('Who could take it forward', a(c['who']), '')]) if c.get('who') else '', src)
    q = urllib.parse.quote(c['nation'])
    acts = '<a class="sn-btn" href="%s/contact/?about=solution-%d&amp;country=%s">Discuss this Concept</a>' % (SITE, c['solution'], q)
    if CONCEPTS.https(c.get('blueprint')):
        acts += '<a class="sn-btn sn-btn--line" href="%s">The %s blueprint</a>' % (a(c['blueprint']), a(c['nation']))
    tg = '<button type="button" class="sn-con__tg" aria-expanded="false" aria-controls="%s">Read the whole Concept</button>' % more_id
    ft = '<footer class="sn-con__ft"><p class="sn-con__open">%s</p>%s<div class="sn-con__acts">%s</div></footer>' % (
        a(CONCEPTS.OPEN_LINE), tg, acts)
    return ('<article class="sn-con" id="%s" data-no="%d" data-sol="%d" data-std="%s">%s%s%s%s%s</article>'
            % (CONCEPTS.anchor(no), no, c['solution'], a(';'.join(stds)), head, main, side, more, ft))


def concept_cards(son):
    cs = CONCEPTS.approved(son)
    out = []
    for i, c in enumerate(cs):
        card = concept_card(c)
        if i >= CON_SHOWN:
            card = card.replace('<article class="sn-con"', '<article class="sn-con" hidden', 1)
        out.append(card)
    return '\n'.join(out), len(cs)


def an_of(d):
    """v12.0: the number of a Perfect Nations Analysis (a Deal Note of kind "deal" with "an"), else 0."""
    try:
        return int(d.get('an') or 0) if d.get('kind') == 'deal' else 0
    except (TypeError, ValueError):
        return 0


def note_label(d):
    return ('Analysis No. %d' % an_of(d)) if an_of(d) else ('Deal Note No. %02d' % int(d['no']))


def note_href(d):
    return ('#analysis-%d' % an_of(d)) if an_of(d) else ('#deal-%02d' % int(d['no']))


def deal_card(d):
    """A Perfect Nations Analysis in the Analysis column (v12.0; a long Deal Note before)."""
    no = int(d['no'])
    href = d['url'] if str(d.get('url', '')).startswith('https://') else note_href(d)
    k = '<b>%s</b>' % note_label(d)
    if d.get('nation'):
        k += '<span>%s</span>' % a(d['nation'])
    if re.match(r'^\d{4}-\d{2}-\d{2}$', str(d.get('date', ''))):
        k += '<time datetime="%s">%s</time>' % (a(d['date']), a(short_date(d['date'])))
    fig = ''
    if d.get('figure'):
        fig = '<p class="sn-d__f"><b%s>%s</b>%s</p>' % (' class="is-money"' if MONEY.match(d['figure']) else '', a(d['figure']),
                                                         '<span>%s</span>' % a(d['caption']) if d.get('caption') else '')
    return '<li class="sn-d" data-no="%d" data-an="%d"><p class="sn-d__k">%s</p><h3><a href="%s">%s</a></h3>%s</li>' % (no, an_of(d), k, a(href), a(d['title']), fig)


def deals(son):
    """The Perfect Nations Analysis column, newest first: the Analyses alone (v12.0: kind "deal" with "an")."""
    seen, out = set(), []
    pool = [d for d in son.get('deals', []) if an_of(d)]
    pool.sort(key=lambda d: (str(d.get('date', '')), d.get('no', 0)), reverse=True)
    for d in pool:
        if not d.get('no') or not d.get('title') or d['no'] in seen:
            continue
        seen.add(d['no'])
        out.append(deal_card(d))
    return '\n'.join(out), len(out)


EURO, POUND = '\u20ac', '\u00a3'
MONEY_RX = re.compile(r'(?:US\$|USD ?|R\$|\$|' + EURO + r'|EUR ?|' + POUND + r'|KSh ?|Rs\.? ?)\d[\d.,]*(?: ?(?:billion|million|trillion|bn|mn|tn|m|b)\b)?'
                      r'|\d[\d.,]*(?: ?(?:billion|million|trillion|bn|mn)) (?:euros?|dollars?|yuan|pounds?)\b', re.I)


def figure_of(title):
    """As the page script's figureOf(): the first sum of money in a headline, for the lead story."""
    m = MONEY_RX.search(str(title or ''))
    return re.sub(r'\s+', ' ', m.group(0)) if m and re.search(r'\d', m.group(0)) else ''


def name_line(w):
    by = w.get('by') or []
    out = ('By ' + ' and '.join('<b>%s</b>' % a(x) for x in by) + ', ') if by else 'Press release, '
    out += '<span class="sn-w__src">%s</span>' % a(w.get('source', ''))
    if w.get('agency'):
        out += ' (%s)' % a(w['agency'])
    return out


def w_trusted(w):
    """v13.11: a wire item's source may be named and linked only when it is trusted (the database says so in "trusted")."""
    return w.get('trusted') is not False and TS.trusted(w.get('url'))


def w_key(w):
    """v13.11: the key of a wire item, as the page script's wKey(): its database id, else its date and headline."""
    return str(w.get('id') or (str(w.get('date', '')) + '-' + nrm(w.get('title', '')).replace(' ', '-')[:48]))


def w_href(w):
    return '#wire-' + quote(w_key(w), safe='')


def check_line(w):
    v = w.get('verified') if isinstance(w.get('verified'), dict) else None
    if v and re.match(r'^\d{4}-\d{2}-\d{2}$', str(v.get('on', ''))):
        return '<span class="sn-chk is-ok">Verified by %s</span>' % a(v.get('by') or 'Perfect Nations Auditor')
    return '<span class="sn-chk">Perfect Nations Wire</span>'


def sheet_of(w):
    """v13.11: the term sheet the database wrote for the deal (public.auto_terms), else one from its facts."""
    sh = w.get('sheet') if isinstance(w.get('sheet'), dict) else None
    if sh and sh.get('terms'):
        return sh
    t, f, n = [], figure_of(w.get('title')), w.get('nations') or []
    if w.get('type'):
        t.append(['Instrument', w['type']])
    if f:
        t.append(['Amount', f])
    if n:
        t.append(['Nations' if len(n) > 1 else 'Nation', ', '.join(n[:8])])
    elif w.get('where') and w.get('where') != w.get('region'):
        t.append(['Where', w['where']])
    for k, lab in (('region', 'Region'), ('standard', 'BASE standard')):
        if w.get(k):
            t.append([lab, w[k]])
    if w.get('capital') in ('public', 'private'):
        t.append(['Capital', w['capital'].capitalize() + ' capital'])
    if w.get('sovereign') is True:
        t.append(['Nation-led', 'The nation raised or committed this money itself'])
    if re.match(r'^\d{4}-\d{2}-\d{2}$', str(w.get('date', ''))):
        t.append(['Announced', long_date(w['date'])])
    return {'figure': f or None, 'terms': t, 'unstated': ([] if f else ['amount']) + ['tenor', 'pricing']}


def note_of(w, son_notes, by_no):
    if w.get('note') and int(w['note']) in by_no:
        return by_no[int(w['note'])]
    return son_notes.get(w.get('url')) if w.get('url') else None


def notes_by_url(son):
    """v11.3: the Deal Note of each wire item, by the url of the article it reads ("wire")."""
    urls = {w.get('url') for w in son.get('wire', []) if w.get('url')}
    return {d['wire']: d for d in son.get('deals', []) if d.get('no') and d.get('title') and d.get('wire') and d.get('wire') in urls}


def notes_by_no(son):
    """v13.11: the Deal Notes by number (the database names a wire item's Deal Note in "note")."""
    return {int(d['no']): d for d in son.get('deals', []) if d.get('no') and d.get('title')}


def ext_link(w, cls=''):
    """v11.3: every link to another publisher is marked. v13.11: only a trusted source is linked, marked Source."""
    if not w_trusted(w):
        return ''
    src = w.get('source') or 'the source'
    return ('<a class="sn-ext%s" href="%s" target="_blank" rel="noopener noreferrer" aria-label="Source: %s, opens in a new tab">'
            '<b>Source</b> %s</a>') % ((' ' + cls) if cls else '', a(w['url']), a(src), a(src))


def term_sheet(d, n=0):
    t = [x for x in (d.get('terms') or []) if x and len(x) > 1 and x[0] and x[1]]
    if not t:
        return ''
    t = t[:n] if n else t
    return '<dl class="sn-ts%s">%s</dl>' % (' sn-ts--top' if n else '', ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % (a(x[0]), a(x[1])) for x in t))


def wire_item(w, note=None):
    """v11.0: a newspaper brief: Nation-led, the instrument and the place; the headline; the date, writer and paper.
    v11.3: a deal with a Deal Note opens it, under the Perfect Nations headline. v13.11: a deal without one opens its own
    term sheet; a source is named and linked only when trusted, else the Auditor's check is shown."""
    nl = w.get('sovereign') is True
    k = ('<b class="sn-nl">Nation-led</b>' if nl else '')
    if w.get('type'):
        k += '<span>%s</span>' % a(w['type'])
    if w.get('where'):
        k += '<span>%s</span>' % a(w['where'])
    head = '<li class="sn-w%s%s" data-type="%s" data-region="%s" data-nation="%s" data-key="%s" data-q="%s"%s>' % (
        ' is-nl' if nl else '', ' has-dn' if note else '', a(w.get('type', '')), a(w.get('region', '')),
        a(';'.join(w.get('nations') or [])), a(w_key(w)), a(w.get('title', '')), ' data-sov="1"' if nl else '')
    tm = '<time datetime="%s">%s</time>' % (a(w['date']), a(short_date(w['date'])))
    xl = ext_link(w)
    if note:
        fig = ''
        if note.get('figure'):
            fig = '<b class="sn-w__fig%s">%s</b>' % (' is-money' if MONEY.match(note['figure']) else '', a(note['figure']))
        return ''.join([head, '<p class="sn-w__k">%s</p>' % k,
                        '<h3><a href="%s">%s</a></h3>' % (note_href(note), a(note['title'])),
                        '<p class="sn-w__by">%s<span class="sn-w__dn">%s</span>%s</p>' % (tm, note_label(note), fig),
                        ('<p class="sn-w__x">%s</p>' % xl) if xl else '', '</li>'])
    sh = sheet_of(w)
    who = ('<span class="sn-xl">Source</span>' + name_line(w)) if xl else (check_line(w) + '<span class="sn-w__dn">Term sheet</span>')
    fig = '<b class="sn-w__fig is-money">%s</b>' % a(sh['figure']) if sh.get('figure') else ''
    return ''.join([head, '<p class="sn-w__k">%s</p>' % k,
                    '<h3><a href="%s">%s</a></h3>' % (w_href(w), a(w['title'])),
                    '<p class="sn-w__by">%s%s%s</p></li>' % (tm, who, fig)])


def wire_sorted(son):
    """The wire, latest first; deals of the same day keep the order of the file."""
    ws = [w for w in son.get('wire', []) if re.match(r'^\d{4}-\d{2}-\d{2}$', str(w.get('date', ''))) and w.get('title')]
    return sorted(ws, key=lambda w: w['date'], reverse=True)


def top_story(son):
    """v11.2: the front page leads with the latest deal on the wire, of any kind; on a day with several
    deals, a Nation-led deal ("sovereign": true) leads, then the order of the file."""
    ws = wire_sorted(son)
    if not ws:
        return '', ''
    same = [x for x in ws if x['date'] == ws[0]['date']]
    w = next((x for x in same if x.get('sovereign') is True), same[0])
    n = note_of(w, notes_by_url(son), notes_by_no(son))
    k = ('<b class="sn-dn">%s</b>' % note_label(n)) if n else ''
    k += '<b class="sn-nl">Nation-led</b>' if w.get('sovereign') is True else ''
    if w.get('type'):
        k += '<span>%s</span>' % a(w['type'])
    if w.get('where'):
        k += '<span>%s</span>' % a(w['where'])
    if w.get('date'):
        k += '<span class="sn-top__d">%s</span>' % long_date(w['date'])  # v13.8: the lead story's date
    out = ['<p class="sn-top__k">%s</p>' % k]
    xl = ext_link(w)
    if n:
        href = note_href(n)
        out.append('<h2><a href="%s">%s</a></h2>' % (href, a(n['title'])))
        if n.get('standfirst'):
            out.append('<p class="sn-top__s">%s</p>' % a(n['standfirst']))
        if n.get('figure'):
            out.append('<p class="sn-top__fig"><b>%s</b>%s</p>' % (a(n['figure']), '<span>%s</span>' % a(n['caption']) if n.get('caption') else ''))
        out.append(term_sheet(n, 4))
        out.append('<p class="sn-top__acts"><a class="sn-btn" href="%s">%s</a>%s</p>' % (href, 'Read the Analysis' if an_of(n) else 'Read the Deal Note and term sheet', xl))
        return '\n'.join(x for x in out if x), w_key(w)
    out.append('<h2><a href="%s">%s</a></h2>' % (w_href(w), a(w['title'])))
    sh = sheet_of(w)
    f = sh.get('figure') or figure_of(w['title'])
    if f:
        out.append('<p class="sn-top__fig"><b>%s</b><span>%s</span></p>' % (a(f), a((w.get('type') or 'The deal') + (', ' + w['where'] if w.get('where') else ''))))
    out.append(term_sheet({'terms': [x for x in sh.get('terms') or [] if x[0] not in ('Amount', 'Announced')]}, 4))
    out.append('<p class="sn-top__by">%s &middot; %s</p>' % (name_line(w) if xl else check_line(w), a(long_date(w['date']))))
    ar = [x for x in (w.get('arrangers') or []) if x and 'not published' not in x.lower()]
    if ar:
        out.append('<p class="sn-top__by">Arranged by %s.</p>' % a(', '.join(ar)))
    out.append('<p class="sn-top__acts"><a class="sn-btn" href="%s">Read the term sheet</a>%s</p>' % (w_href(w), xl))
    return '\n'.join(x for x in out if x), w_key(w)


BRIEF_N = 0          # v12.0: no Latest on the wire box under the lead story; the wire starts after it


def wire(son, top_key=''):
    """The wire, latest first, and the latest briefs under the lead story (the wire hides both until a filter is on)."""
    ws = wire_sorted(son)
    nats = set()
    for w in ws:
        for n in w.get('nations') or []:
            nats.add(n.strip().lower())
    notes, by_no = notes_by_url(son), notes_by_no(son)
    brief = [w for w in ws if w_key(w) != top_key][:BRIEF_N]
    skip = {w_key(w) for w in brief}
    if top_key:
        skip.add(top_key)
    items = []
    for w in ws[:WIRE_STATIC + 1 + BRIEF_N]:
        li = wire_item(w, note_of(w, notes, by_no))
        if w_key(w) in skip:
            li = li.replace('<li class="sn-w', '<li hidden class="sn-w', 1)
        items.append(li)
    return '\n'.join(items), '\n'.join(wire_item(w, note_of(w, notes, by_no)) for w in brief), len(ws), len(nats)


def ticker(son):
    """The tape: the five latest deals, then the three newest Concepts (v11.1). v13.11: each opens on the page."""
    items, notes, by_no = [], notes_by_url(son), notes_by_no(son)
    for w in wire_sorted(son)[:TICK_WIRE]:
        n = note_of(w, notes, by_no)
        if n:
            items.append('<a href="%s">%s<span>%s</span></a>' % (note_href(n), a(n['title']), note_label(n)))
        else:
            items.append('<a href="%s">%s<span>%s</span></a>' % (w_href(w), a(w['title']), a(w.get('source', '') if w_trusted(w) else 'Perfect Nations Wire')))
    dup = ''.join(re.sub(r'^<a ', '<a tabindex="-1" ', x) for x in items)
    return ''.join(items) + '<span class="sn-tick__dup" aria-hidden="true">%s</span>' % dup


def rule_block():
    code = (PAGES / 'home-rule.html').read_text(encoding='utf-8').strip()
    return re.sub(r'^\s*<!--.*?-->\s*', '', code, count=1, flags=re.S)


def put(page, slot, body):
    key = '<!--pn:%s-->' % slot
    if key not in page:
        sys.exit('slot %s not found in %s' % (key, SRC.name))
    return page.replace(key, body)


def build_page(nat, son):
    page = SRC.read_text(encoding='utf-8')
    cards, n_con = concept_cards(son)
    n_sol = len(designs(son))
    dl, n_deal = deals(son)
    top, top_key = top_story(son)
    wl, briefs, n_wire, n_wnat = wire(son, top_key)
    today = date.today().isoformat()
    page = page.replace('/*pn:version*/', VERSION).replace('/*pn:built*/', today)
    page = put(page, 'rule', rule_block())
    dlist, n_design = design_list(son)
    page = put(page, 'design', dlist)
    page = page.replace('<!--pn:n-design-->', str(n_design))
    page = put(page, 'oped', oped_block())
    ed = son.get('updated') or today
    page = put(page, 'ed-weekday', weekday(ed))
    page = put(page, 'ed-day', long_date(ed))
    page = page.replace('<!--pn:n-con-->', str(n_con))
    page = page.replace('<!--pn:n-con-w-->', 'Concept' if n_con == 1 else 'Concepts')
    page = put(page, 'deals', dl)
    page = put(page, 'wire', wl)
    page = put(page, 'top', top)
    page = put(page, 'top-key', a(top_key))
    page = page.replace('/*pn:trusted*/null', TS.js_list())
    page = put(page, 'tick', ticker(son))
    page = page.replace('<!--pn:n-sol-->', str(n_sol))
    page = put(page, 'n-deal', str(n_deal))
    page = page.replace('<!--pn:n-wire-->', str(n_wire))
    page = put(page, 'n-wnat', str(n_wnat))
    page = put(page, 'n-wnat2', str(n_wnat))
    page = put(page, 'edition', long_date(son.get('updated') or today))
    try:
        page.encode('ascii')
    except UnicodeEncodeError as e:
        bad = page[e.start:e.start + 40]
        sys.exit('non-ASCII character in the built page near: %r (write it as an HTML entity in the source)' % bad)
    m = re.search(r'\bid\s*=\s*["\'](pn-[a-z0-9-]+)["\']', page, re.I)
    if not m or m.group(1) != 'pn-son':
        sys.exit('the first pn- id must be pn-son (found %s)' % (m.group(1) if m else 'none'))
    left = re.findall(r'<!--pn:[a-z-]+-->', page)
    if left:
        sys.exit('unfilled slots: %s' % ', '.join(left))
    OUT.write_text(page, encoding='utf-8')
    return {'solutions': n_sol, 'concepts': n_con, 'deals': n_deal, 'wire': n_wire, 'bytes': len(page.encode('ascii'))}


def db_wire(son):
    """v13.9: the wire as the one deal database holds it (site/wire.json on the branch site-data, written every 15
    minutes by tools/site_snapshot.py from public.site_wire()), in place of the file's wire; the file's wire if the
    snapshot cannot be read or holds fewer than 100 entries."""
    try:
        import site_data  # noqa: E402  (tools/site_data.py)
        site_data.fetch()
        w = site_data.load('wire')
    except Exception:  # noqa: BLE001
        w = None
    ws = (w or {}).get('wire') if isinstance(w, dict) else None
    if isinstance(ws, list) and len(ws) >= 100:
        son = dict(son)
        son['wire'] = ws
        print('wire: %d entries from the deal database (site/wire.json, %s)' % (len(ws), w.get('asof', '')))
    else:
        print('wire: the deal database snapshot was not read; %d entries from data/state-of-nations.json' % len(son.get('wire', [])))
    return son


def teaser(t):
    """The first lines of a Perfect Nations view: its first sentence when the view runs past 220 characters, as
    public.note_teaser in the deal database (v13.13, 19 Dec 2026)."""
    t = str(t or '')
    if len(t) <= 220:
        return t
    m = re.match(r'^([\s\S]{60,250}?[.!?])(\s|$)', t)
    return m.group(1) if m else t[:200] + '\u2026'


def public_note(d):
    """A Deal Note as the website shows it: the full view and advice stay with the Co-Designers (v13.13)."""
    d = dict(d)
    for k in ('view', 'advises'):
        if isinstance(d.get(k), str) and d[k]:
            d[k] = teaser(d[k])
    return d


def main():
    nat, son = build_data()
    son = db_wire(son)
    full = [d.get('no') for d in son.get('deals', []) if public_note(d) != d]
    if full:  # 19 Dec 2026: the full view lives in the database only (private.set_deal_view), never in the public file
        print('WARNING: Deal Notes %s hold a full Perfect Nations view in data/state-of-nations.json, which is public. '
              'Put the full view in the database with private.set_deal_view and keep only its first sentence in the file.'
              % ', '.join(str(n) for n in full))
    son = dict(son, deals=[public_note(TS.scrub_note(d)) for d in son.get('deals', [])])  # v13.11: held sources' names out of the text; v13.13: the first lines of the view only
    counts = std_counts(nat)
    print('data/solutions-by-nation.json: %d nations (%s)' % (
        len(nat['nations']), ', '.join('%s %d' % (s, counts[s]) for s in ORDER)))
    if '--data' in sys.argv:
        return
    info = build_page(nat, son)
    print('pages/state-of-nations.html v%s: %d Concepts published (of %d Solutions designed), %d Analyses, %d on the wire, %d bytes' % (
        VERSION, info['concepts'], info['solutions'], info['deals'], info['wire'], info['bytes']))


if __name__ == '__main__':
    main()
