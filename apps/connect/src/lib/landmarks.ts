// Landmark deals: the stories of the instruments that changed how nations pay for what their people need, told in the
// full-screen story format and placed between the deals of Latest news (19 Dec 2026). Preeti Sinha, President and CEO:
// "Deal story is not particularly working for me ... some examples of the leading innovative financing instruments like
// the Rhino Bond, IFFIm, education, educate girls", then "take other examples from the capital architecture page as well,
// especially the 5 or 6 key deals we have, including the Kenyan token", and to place them between the deals.
// Eleven come from the audited Perfect Nations Analyses (Deal Notes, read from public.deal_notes_cards); three from the
// five the Capital Architecture page leads with, written here from their sources (Ecuador, Chile, Kenya); three more
// written from their sources (Danske Bank's Financing for Healthier Lives, the IFC Forests Bond and the ICRC humanitarian
// impact bond). English only for now: the Analyses have no French or Spanish text yet.
import { supabase } from './supabase';
import type { DealNote } from './types';

export type Role = { k: string; v: string };
export type Landmark = {
  key: string; // n217, ecuador-social-bond ...
  note?: number;
  wire?: string | null;
  kicker: string; // the instrument, the years and the place
  instrument: string;
  title: string;
  nation: string; // as written ("Global", "Ghana and Indonesia")
  nations: string[]; // nation names for flags
  figure: string;
  figureLabel: string;
  image?: string; // a picture of the main thing of the deal (every landmark has one since 20 Dec 2026)
  imageAlt?: string;
  imageFocus?: number; // where the subject sits across the picture, 0 to 100 (the story's first slide is cut to a tall frame)
  standards: string[];
  problem: string;
  idea: string;
  roles: Role[];
  how: string | null;
  results: [string, string][];
  status: string | null;
  notYet: string[];
  elsewhere: string | null;
  kick: string | null;
  source: { label: string; url?: string } | null;
  own?: boolean; // designed by Perfect Nations
};

// The order they appear in: a mix of standards, places and instruments.
export const LANDMARK_ORDER = ['n217', 'kenya-m-akiba', 'n206', 'danske-healthier-lives', 'ecuador-social-bond', 'n215', 'ifc-forests-bond', 'chile-slb', 'n222', 'icrc-hib', 'n216', 'n221', 'n218', 'n207', 'n219', 'n220', 'n223'];
const NOTES = LANDMARK_ORDER.filter((k) => k.startsWith('n')).map((k) => Number(k.slice(1)));

// The Capital Architecture page's images for the deals it leads with
const CA_IMG = 'https://perfectnations.com/wp-content/uploads/2026/12/pn-ca-';
const LM_IMG = 'https://perfectnations.com/wp-content/uploads/2026/12/pn-landmark-';
const IMAGES: Record<string, [string, string, number?]> = {
  n221: [`${CA_IMG}outcome-bond-reforestation-768x432.jpg`, 'Forestry workers planting native seedlings at the edge of a rainforest'],
  n206: [`${CA_IMG}development-impact-bond-classroom-768x432.jpg`, 'Girls in school uniforms listening to their teacher in a village classroom'],
  'ecuador-social-bond': [`${CA_IMG}social-bond-family-homes-768x432.jpg`, 'A mother and child walking past new family homes'],
  'chile-slb': [`${CA_IMG}sustainability-linked-solar-768x432.jpg`, 'Rows of solar panels in a high desert below the Andes'],
  'kenya-m-akiba': [`${CA_IMG}standard-tokens-phone-768x432.jpg`, 'A shopkeeper checking her phone at her counter'],
  // A picture of the main thing of each deal (20 Dec 2026, her request: a black rhino for the Rhino Bond, and for every
  // other landmark deal a picture of the main thing of the deal). Made in Canva in the same documentary style as the deal
  // image library; in the perfectnations.com media library (ids 20043 to 20054), shown at 1024 x 576.
  ...Object.fromEntries(([
    ['n217', 'black-rhino', 'A black rhino browsing the leaves of a thorny bush in South African thicket', 70],
    ['n223', 'spekboom-restoration', 'Workers planting rows of spekboom cuttings on degraded land in the Eastern Cape', 35],
    ['danske-healthier-lives', 'hospital-vietnam', 'A nurse checks the blood pressure of an elderly woman in a hospital ward in Vietnam', 45],
    ['n215', 'vaccination', 'A nurse gives a baby a routine vaccine on the mother’s lap in a rural health clinic', 45],
    ['ifc-forests-bond', 'kasigau-elephants', 'A herd of elephants with a calf walks through bushland below Mount Kasigau in Kenya', 40],
    ['n222', 'clean-cookstove-ghana', 'A woman in Ghana cooks on a clean cookstove in her courtyard while her daughter watches', 45],
    ['icrc-hib', 'rehabilitation-nigeria', 'A young man with a new prosthetic leg walks between parallel bars as a physiotherapist encourages him', 50],
    ['n216', 'school-karnataka', 'Pupils in uniform walk through the gate of a public school in Karnataka, India', 45],
    ['n218', 'pandemic-support', 'A masked health worker hands a box of supplies to a mother holding her small daughter', 60],
    ['n207', 'classroom-india', 'A young girl reads from a picture book as her teacher listens in a primary school in India', 40],
    ['n219', 'water-purifier-vietnam', 'Schoolchildren in Vietnam fill their cups with clean water from a purifier at school', 50],
    ['n220', 'plastic-recycling-accra', 'Workers sort used plastic bottles by colour at a recycling centre in Accra, Ghana', 40],
  ] as const).map(([k, f, alt, x]): [string, [string, string, number]] => [k, [`${LM_IMG}${f}-1024x576.jpg`, alt, x]])),
};
const pic = (key: string) => ({ image: IMAGES[key]?.[0], imageAlt: IMAGES[key]?.[1], imageFocus: IMAGES[key]?.[2] });

// Those written from their sources (checked 19 Dec 2026).
const WRITTEN: Landmark[] = [
  {
    key: 'kenya-m-akiba',
    kicker: 'Retail government bond by mobile phone, 2017 · Nairobi',
    instrument: 'Retail government bond',
    title: 'M-Akiba: a Kenyan government bond for KES 3,000, bought by phone',
    nation: 'Kenya', nations: ['Kenya'],
    figure: 'KES 3,000', figureLabel: 'to own a Kenyan government bond, by phone',
    standards: ['Livelihood'],
    problem: 'Owning a government bond was something few Kenyans had ever done: 85% of the people who bought M-Akiba had never bought a bond before.',
    idea: 'Kenya’s National Treasury sold a three-year, tax-free bond paying 10% a year in units of KES 3,000, about US$30, that anyone could buy and be paid on a mobile phone.',
    roles: [
      { k: 'Who puts the money in', v: 'Kenyan citizens, from KES 3,000, through M-Pesa and Airtel Money' },
      { k: 'Who issues it', v: 'The National Treasury, through the Central Bank of Kenya' },
      { k: 'Who keeps the register', v: 'CDSC holds the register of bondholders and makes the payments' },
    ],
    how: 'A retail bond sells government debt in small units straight to citizens. M-Akiba ran on mobile money, so anyone with a phone could buy it, hold it and be paid.',
    results: [['300,000+', 'registered at the launch'], ['5,988', 'bought at the launch, June 2017'], ['KES 247.75M', 'raised, of KES 1bn offered'], ['85%', 'first-time bond buyers']],
    status: 'Launched 30 June 2017, after a pilot in March 2017.',
    notYet: [],
    elsewhere: 'Uptake was low: the timing was poor, the purchase was confusing and some found the minimum too high. Perfect Nations’ Standard Tokens build on this precedent: small units of finance, priced by region, each tied to one of the BASE standards. Designed by Perfect Nations, pending compliance review.',
    kick: 'A government bond that fits in a phone, and in a citizen’s budget.',
    source: { label: 'FSD Kenya, “The story of M-Akiba”', url: 'https://www.fsdkenya.org/blogs-publications/blog/the-story-of-m-akiba-selling-kenyan-treasury-bonds-via-mobile/' },
    own: true,
  },
  {
    key: 'ecuador-social-bond',
    kicker: 'Sovereign social bond with an IDB guarantee, 2020 · Ecuador',
    instrument: 'Social bond',
    title: 'Ecuador’s social bond: US$400 million for first homes, backed by a development bank',
    nation: 'Ecuador', nations: ['Ecuador'],
    figure: '$400M', figureLabel: 'for affordable homes for 24,000+ families',
    standards: ['Shelter'],
    problem: 'Families on low and middle incomes in Ecuador needed mortgages they could afford to buy a first home.',
    idea: 'Ecuador sold US$400 million of social bonds to international investors, the first sovereign social bond, with a US$300 million guarantee from the Inter-American Development Bank. The money funds mortgages at a preferential 4.99% under the Casa para Todos programme.',
    roles: [
      { k: 'Who puts the money in', v: 'International investors' },
      { k: 'Who backs it', v: 'The Inter-American Development Bank, with a US$300 million guarantee' },
      { k: 'Where the money goes', v: 'First-home buyers on low and middle incomes, through banks and a securitisation scheme' },
    ],
    how: 'A social bond keeps its money for social projects. Here a development bank guaranteed part of the risk, which the IDB says made the bond attractive to investors and cut Ecuador’s cost of borrowing.',
    results: [['$400M', 'the first sovereign social bond'], ['$300M', 'guarantee from the IDB'], ['24,000+', 'families to buy a first home'], ['4.99%', 'mortgage rate for buyers']],
    status: 'Issued in 2020. About US$1.35 billion was mobilised for housing.',
    notYet: ['The bond’s tenor and yield', 'Homes financed so far'],
    elsewhere: 'The pattern travels: a nation names a social programme, a development bank guarantees part of the risk, and investors lend at a lower cost than the nation could alone. Ecuador also kept 15% of the loans, US$150 million, for homes worth up to US$40,000.',
    kick: 'A guarantee turned a nation’s promise of a home into a bond investors wanted.',
    source: { label: 'Inter-American Development Bank', url: 'https://www.iadb.org/en/news/ecuador-issues-worlds-first-sovereign-social-bond-support-idb-guarantee' },
  },
  {
    key: 'chile-slb',
    kicker: 'Sustainability-linked bond, 2022–2042 · Santiago',
    instrument: 'Sustainability-linked bond',
    title: 'Chile’s sustainability-linked bond: miss the climate targets and the coupon rises',
    nation: 'Chile', nations: ['Chile'],
    figure: '$2B', figureLabel: 'the first sovereign bond of its kind',
    standards: ['Energy'],
    problem: 'Chile had set itself two climate targets: greenhouse gas emissions of no more than 95 MtCO2e in 2030, and 60% of its electricity from non-conventional renewables by 2032.',
    idea: 'On 2 March 2022 Chile priced US$2 billion of 20-year bonds at a 4.340% coupon. If it misses either target, the coupon rises by 12.5 basis points from March 2034.',
    roles: [
      { k: 'Who puts the money in', v: 'International bond investors' },
      { k: 'Who borrows', v: 'The Republic of Chile, through its Ministry of Finance' },
      { k: 'What raises the cost', v: 'Emissions above 95 MtCO2e in 2030, or renewables below 60% of power in 2032: 12.5 basis points each' },
    ],
    how: 'A sustainability-linked bond does not keep its money for set projects. Its cost depends instead on targets the issuer sets in advance: miss them, and it pays more interest.',
    results: [['US$2bn', 'raised, March 2022'], ['4.340%', 'coupon, 20 years to 2042'], ['+25 bps', 'the most the coupon can rise'], ['60%', 'renewables target for 2032']],
    status: 'Under way: the targets are tested in 2030 and 2032.',
    notYet: ['Emissions measured against the 2030 target'],
    elsewhere: 'Chile was the first nation to issue one, after its green bonds of 2019 and its social and sustainable bonds of 2021. Any nation with targets it can measure can tie its borrowing cost to them, and investors then watch the targets as closely as the budget.',
    kick: 'A nation put its climate promise into the price of its debt.',
    source: { label: 'Ministry of Finance of Chile', url: 'https://biblio.hacienda.cl/chile-s-sustainability-linked-bond-report/2-2022-slb-bond-issuance-and-slb-framework' },
  },  // Three more (19 Dec 2026, 5.25 pm, her request: "create at least the landmark deals of all the outcome bonds done by
  // the World Bank and others ... add the landmark deal done by Danske Bank ... when Alecta, the Swedish pension fund,
  // bought the bonds"). The World Bank's seven outcome bonds are the Deal Notes 217 to 223 above. Danske Bank's is a
  // guaranteed social bond, not an outcome bond (her correction, 19 Dec 2026, 10.01 pm), so it does not answer a search
  // for outcome or impact bonds.
  {
    key: 'danske-healthier-lives',
    kicker: 'Social bond with an aid-agency guarantee, 2021–2026 · Developing nations',
    instrument: 'Guaranteed social bond',
    title: 'Financing for Healthier Lives: a Swedish guarantee brought pension money to clinics and small firms',
    nation: 'Developing nations', nations: [],
    figure: '$177.5M', figureLabel: 'raised from Swedish institutional investors, June 2021',
    standards: ['Health', 'Water', 'Livelihood'],
    problem: 'Companies in health care, water and sanitation and lending to small businesses in developing nations struggle to raise capital, and pension funds had few ways to lend to them at a risk they could accept.',
    idea: 'Danske Bank, the Swiss impact manager responsAbility and Sida, Sweden’s development agency, built a US$177.5 million social bond. Sida guarantees the first 25% of any losses, so Swedish pension money could lend to companies in health care, water and sanitation, clean energy and financial inclusion.',
    roles: [
      { k: 'Who puts the money in', v: 'Alecta, Sweden’s largest pension fund (US$100 million), and Afa Försäkring' },
      { k: 'Who backs it', v: 'Sida, Sweden’s development agency: a first-loss guarantee on the first 25% of any losses' },
      { k: 'Who arranges it', v: 'Danske Bank, which designed the bond and placed it with investors' },
      { k: 'Where the money goes', v: 'Loans chosen and managed by responsAbility; the first to a hospital in An Giang, Vietnam' },
    ],
    how: 'A social bond keeps its money for social lending. Here a public guarantor takes the first losses, and each dollar Sida guaranteed brought in four dollars of private investment.',
    results: [['$177.5M', 'raised, June 2021'], ['$100M', 'from Alecta'], ['25%', 'of first losses guaranteed by Sida'], ['1 to 4', 'each guaranteed dollar brought four private dollars']],
    status: 'Launched in June 2021 for five and a half years, paying six-month US dollar Libor plus 2%.',
    notYet: ['Loans made and people reached so far'],
    elsewhere: 'Danske Bank says the deal made Sida the first public aid agency in the world to guarantee a social bond to private investors. The pattern travels: an aid agency takes the first loss, a specialist manager picks the borrowers, and a bank brings the pension funds.',
    kick: 'A small public guarantee unlocked pension money four times its size.',
    source: { label: 'responsAbility, 14 June 2021', url: 'https://www.responsability.com/en/press-releases/sweden-s-government-teams-up-with-responsability-to-mobilize-usd-177-5-million-from-private-investors-via-innovative-social-bond' },
  },
  {
    key: 'ifc-forests-bond',
    kicker: 'Forests Bond, cash or carbon-credit coupon, 2016–2021 · Kenya',
    instrument: 'Forests Bond',
    title: 'The IFC Forests Bond: interest paid in cash or in carbon credits from a Kenyan forest',
    nation: 'Kenya', nations: ['Kenya'],
    figure: '$152M', figureLabel: 'raised for a forest on an elephant migration corridor',
    standards: ['Livelihood'],
    problem: 'The Kasigau Corridor in eastern Kenya, between two national parks, is a migration route for endangered African elephants, and private money to keep such forests standing was scarce: there was no established market for what they provide.',
    idea: 'IFC, a member of the World Bank Group, sold a five-year US$152 million bond whose investors could take each coupon in cash, at 1.546% a year, or in carbon credits from the Kasigau Corridor REDD project, which pays tens of thousands of farmers to protect the forest.',
    roles: [
      { k: 'Who puts the money in', v: 'CalSTRS, TIAA-CREF, QBE and Treehouse Investments' },
      { k: 'Who issues it', v: 'IFC, a member of the World Bank Group' },
      { k: 'Who backs the credits', v: 'BHP Billiton: a US$12 million price support that buys the credits when investors take cash' },
      { k: 'Where the money goes', v: 'The Kasigau Corridor REDD project, run by Wildlife Works' },
    ],
    how: 'Investors could take each coupon in what the project produced: carbon credits from avoided deforestation, which they could retire against their own emissions or sell.',
    results: [['$152M', 'raised, above a $75–150M target'], ['1.546%', 'cash coupon, five years'], ['$12M', 'price support from BHP Billiton'], ['4 Nov 2021', 'matured']],
    status: 'Completed: issued in November 2016, it matured on 4 November 2021.',
    notYet: ['How many investors took carbon credits instead of cash'],
    elsewhere: 'Any nation with a verified carbon, water or biodiversity project can use the pattern: a highly rated issuer borrows, the project’s output can pay the coupon, and a company that needs the credits stands behind their price.',
    kick: 'A standing forest paid the interest.',
    source: { label: 'IFC, 31 October 2016', url: 'https://pressroom.ifc.org/all/pages/PressDetail.aspx?ID=25834' },
  },
  {
    key: 'icrc-hib',
    kicker: 'Humanitarian impact bond, 2017–2022 · Mali, Nigeria and DR Congo',
    instrument: 'Humanitarian impact bond',
    title: 'The first humanitarian impact bond: three rehabilitation centres for people disabled by conflict',
    nation: 'Mali, Nigeria and DR Congo', nations: ['Mali', 'Nigeria', 'DR Congo'],
    figure: 'CHF 26M', figureLabel: 'pledged for results by four governments and a foundation',
    standards: ['Health'],
    problem: 'People who lose a limb or their mobility in conflict need a mobility device and years of care. In Nigeria alone about 29 million people live with a disability, and many have no rehabilitation service.',
    idea: 'The ICRC borrowed from social investors to build and run three new physical rehabilitation centres, in Mopti, Maiduguri and Kinshasa. After five years, governments and a foundation repaid the investors according to how efficiently the centres gave people back their mobility.',
    roles: [
      { k: 'Who puts the money in', v: 'Social investors, including Bank Lombard Odier and New Re' },
      { k: 'Who pays for results', v: 'Switzerland, Belgium, Italy, the United Kingdom and the “la Caixa” Foundation' },
      { k: 'Where the money goes', v: 'The ICRC, with the local partners that own and run each centre' },
      { k: 'What decides the repayment', v: 'People given back their mobility for each rehabilitation professional' },
    ],
    how: 'An impact bond lends today against payments that come only if agreed results are reached. Here investors carried the risk for five years, and the outcome funders paid at the end, on results.',
    results: [['3,000+', 'people with disabilities helped'], ['3', 'new centres: Mopti, Maiduguri, Kinshasa'], ['9%', 'more efficient than the benchmark centre'], ['100%', 'of their money back to investors']],
    status: 'Completed in July 2022: investors were repaid in full, with no financial gain.',
    notYet: [],
    elsewhere: 'Where donors will pay for results but cannot pay up front, investors can carry the years in between. The pattern fits any service with a measure that can be checked: devices fitted, children vaccinated, girls enrolled.',
    kick: 'Investors took the risk, donors paid for results, and people walked again.',
    source: { label: 'ICRC, 28 July 2022', url: 'https://ir.icrc.org/en/2022/07/first-humanitarian-impact-bond-successfully-brings-physical-rehabilitation-services-to-conflict-affected-communities/' },
  },
];

// Who does what, read from the English names of a Deal Note's term sheet.
const ROLE_KEYS: [RegExp, string][] = [
  [/^(investors?|lead investor|investors (named|quoted))$/i, 'Who puts the money in'],
  [/^(issuer|borrower)$/i, 'Who issues it'],
  [/^(service providers?|to the projects?|what the forgone coupons finance|use of proceeds|recipient|beneficiar(y|ies))$/i, 'Where the money goes'],
  [/^(evaluator|measurement|verification|verifier)$/i, 'Who checks the results'],
  [/^(outcome funders?|who funds the success payment|buyer of the credits|outcome payers?)$/i, 'Who pays for results'],
  [/^(donors|backing)$/i, 'Who pays it back'],
];

// Where a Deal Note's term sheet does not name the parties in those words, or its years do not say where it stands
// (written from the same Deal Notes, 19 Dec 2026).
const ROLES: Record<number, Role[]> = {
  216: [
    { k: 'Who backs it', v: 'Canada, Sweden and the UK: US$342 million in guarantees and capital, and US$100 million in grants' },
    { k: 'Who lends', v: 'The Asian Development Bank: at least US$500 million more for education' },
    { k: 'Where the money goes', v: 'Schools in lower middle-income nations, first in Karnataka, India' },
  ],
  218: [
    { k: 'Who issues it', v: 'The World Bank (IBRD): US$100 million over five years' },
    { k: 'Where the money goes', v: 'UNICEF: US$50 million at once' },
    { k: 'What decides the repayment', v: 'Donations from private individuals in 18 target countries' },
  ],
};
const STATUS: Record<number, string> = {
  215: 'Raising since 2006: its latest bond, priced in April 2026, runs to 2031.',
  216: 'Active: in July 2026 it joined a US$182.89 million ADB programme for public schools in Karnataka, India.',
  218: 'Repaid early: private donations passed US$50 million, and UNICEF repaid the World Bank before the bond matured in March 2026.',
};

// The first sentences of a paragraph, as many as fit in max characters (at least one), so a slide ends on a full stop.
function lead(p: string | null | undefined, max: number): string | null {
  if (!p) return null;
  const xs = p.replace(/\s*\(Perfect Nations Analys[^)]*\)/g, '').split(/(?<=[.!?])\s+(?=[A-Z“"‘(])/);
  let out = xs[0];
  for (const x of xs.slice(1)) { if ((out + ' ' + x).length > max) break; out += ' ' + x; }
  return out;
}
// A term-sheet value without its source in brackets at the end: "Nuveen (World Bank)" → "Nuveen"
const bare = (v: string) => v.replace(/\s*\([^()]*\)\s*$/, '').trim();

function sections(body: DealNote['body']): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const parts = Array.isArray(body) ? body : typeof body === 'string' ? body.split(/\n+/) : [];
  let h = '';
  for (const p of parts) {
    const m = /^##\s+(.*)$/.exec(String(p).trim());
    if (m) { h = m[1].toLowerCase(); out[h] = []; } else if (h && String(p).trim()) out[h].push(String(p).trim());
  }
  return out;
}

function fromNote(n: DealNote): Landmark {
  const key = `n${n.no}`;
  const s = sections(n.body);
  const roles: Role[] = [];
  for (const [re, label] of ROLE_KEYS) {
    const t = (n.terms ?? []).find((x) => x && re.test(x[0] ?? ''));
    if (t && !roles.some((r) => r.k === label)) roles.push({ k: label, v: bare(t[1]) });
  }
  // four roles at most: the issuer gives way first
  if (roles.length > 4) { const i = roles.findIndex((r) => r.k === 'Who issues it'); roles.splice(i >= 0 ? i : 4, 1); }
  roles.splice(4);
  const years = /(\d{4})\s*[–-]\s*(\d{4})/.exec(n.kicker ?? '');
  const end = years ? Number(years[2]) : null;
  const now = new Date().getFullYear();
  const status = STATUS[n.no] ?? (end == null ? null : end < now ? `Completed in ${end}.` : end === now ? `Runs to ${end}.` : `Under way: it runs to ${end}.`);
  const instrument = (n.kicker ?? '').split('·')[0].replace(/,\s*\d{4}.*$/, '').replace(/\s*\([^()]*\)\s*$/, '').trim();
  const nations = (n.nation ?? '').split(/\s+and\s+|,\s*/).map((x) => x.trim()).filter((x) => x && !/^(global|emerging markets|developing nations|five nations)$/i.test(x));
  const firstPara = (h: string[]) => (h.length ? h[0] : null);
  const src = (n.sources ?? []).find((x) => x.url);
  return {
    key, note: n.no, wire: n.wire_id,
    kicker: n.kicker ?? '',
    instrument,
    title: n.title,
    nation: n.nation ?? '',
    nations,
    figure: n.figure ?? (n.figures?.[0]?.[0] ?? ''),
    figureLabel: n.caption ?? (n.figures?.[0]?.[1] ?? ''),
    ...pic(key),
    standards: n.standards ?? [],
    problem: n.challenge ?? n.standfirst ?? n.title,
    idea: n.standfirst ?? '',
    roles: ROLES[n.no] ?? roles,
    how: lead(firstPara(s['what it is'] ?? []), 260),
    results: (n.figures ?? []).slice(0, 4),
    status,
    notYet: (n.unstated ?? []).slice(0, 2),
    elsewhere: lead(firstPara(s['could it work elsewhere'] ?? s['what it means for the nation'] ?? s['what it means for the nations'] ?? []), 430),
    kick: n.kick,
    source: src ? { label: src.label ?? src.text ?? 'Source', url: src.url } : null,
  };
}

// One Deal Note at a time: the deal_notes_cards view takes about 0.7 seconds a note for visitors, so asking for all eleven
// at once ran past the database's time limit for visitors (found live, 19 Dec 2026). Only the columns the story uses.
const COLS = 'no, wire_id, kicker, title, nation, standards, unstated, standfirst, figure, caption, terms, challenge, body, figures, kick, sources';
let cache: Promise<Landmark[]> | null = null;
// All the landmark deals, in their order; kept while the app is open (asked again next time if a note did not come).
export function fetchLandmarks(): Promise<Landmark[]> {
  if (!cache) {
    let complete = true;
    cache = (async () => {
      const rows = await Promise.all(NOTES.map(async (no) => {
        const { data, error } = await supabase.from('deal_notes_cards').select(COLS).eq('no', no).maybeSingle();
        if (error || !data) complete = false;
        return (data as DealNote | null) ?? null;
      }));
      const byKey = new Map<string, Landmark>();
      for (const n of rows) {
        if (!n) continue;
        try { byKey.set(`n${n.no}`, fromNote(n)); } catch { complete = false; }
      }
      for (const w of WRITTEN) byKey.set(w.key, { ...w, ...pic(w.key) });
      return LANDMARK_ORDER.map((k) => byKey.get(k)).filter((x): x is Landmark => !!x);
    })().catch(() => { complete = false; return WRITTEN.map((w) => ({ ...w, ...pic(w.key) })); });
    cache.then(() => { if (!complete) cache = null; });
  }
  return cache;
}

// Landmark deals that answer a search in Latest news (her question, 19 Dec 2026: "why is there no outcome bond in the
// deals?"). Every word of the search (accents and a plural s ignored) must appear in the landmark's own words; a BASE
// standard or a deal type chosen must match too. Regions, public or private capital and nation-led filters leave them out.
const fold = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// alts (19 Dec 2026): the search as the database reads it (public.search_terms): the words typed, corrected, then the
// other names of the same thing. The other names count only as whole phrases. A search of two words or more looks for
// itself as a phrase first, and only when no landmark has the phrase does it fall back to every word, in any order.
// Phrases first, because word by word "impact bond" also found "a Swiss impact manager ... a social bond": her
// correction, 19 Dec 2026, 10.01 pm, on Danske Bank's Financing for Healthier Lives, "This one is a social bond. It's not
// an outcome bond."
export function landmarksFor(all: Landmark[], p: { q: string; standards: string[]; regions: string[]; types: string[]; capital: string | null; nation_led: boolean }, alts: string[] = []): Landmark[] {
  if (p.regions.length || p.capital || p.nation_led) return [];
  const wordsOf = (s: string) => fold(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2).map((w) => w.replace(/s$/, ''));
  const words = wordsOf(p.q);
  if (!words.length && !p.standards.length && !p.types.length) return [];
  const typed = [words, wordsOf(alts[0] ?? '')].filter((ws) => ws.length);
  const others = alts.slice(1).map(wordsOf).filter((ws) => ws.length);
  const phrases = [...(words.length >= 2 ? typed : []), ...others].map((ws) => ` ${ws.join(' ')} `);
  const rows = all.map((l) => {
    const hay = fold([l.title, l.instrument, l.kicker, l.nation, l.nations.join(' '), l.idea, l.problem, l.roles.map((r) => r.v).join(' '), l.standards.join(' ')].join(' '));
    return { l, hay, hayWords: ` ${wordsOf(hay).join(' ')} ` };
  }).filter(({ l, hay }) => (!p.standards.length || l.standards.some((s) => p.standards.includes(s)))
    && (!p.types.length || p.types.some((ty) => hay.includes(fold(ty).replace(/s$/, '')))));
  if (!words.length) return rows.map((r) => r.l);
  const byPhrase = rows.filter((r) => phrases.some((ph) => r.hayWords.includes(ph)));
  if (words.length >= 2 && byPhrase.length) return byPhrase.map((r) => r.l);
  // a named idea (it has other names of another length: social impact bond, SIB) is never matched word by word
  if (words.length >= 2 && others.some((ws) => ws.length !== words.length)) return [];
  return rows.filter((r) => byPhrase.includes(r) || typed.some((ws) => ws.every((w) => r.hay.includes(w)))).map((r) => r.l);
}
