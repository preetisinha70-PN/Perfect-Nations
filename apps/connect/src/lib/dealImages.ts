// The deal image library (19 Dec 2026): 40 documentary-style images made with Canva, one for each BASE standard in
// each region and one general image per region for deals with no single standard. They live in the perfectnations.com
// media library as pn-deal-[standard]-[region].jpg. They are illustrations, not photos of the deal, so every photo card
// says so in its caption (her approval, 19 Dec 2026).
import type { Wire } from './types';

const BASE = 'https://perfectnations.com/wp-content/uploads/2026/12/pn-deal-';

const REGION: Record<string, string> = {
  Africa: 'africa',
  Americas: 'americas',
  'Asia-Pacific': 'asia-pacific',
  Europe: 'europe',
  'Middle East': 'middle-east',
};

// What each image shows, read to screen readers only (the caption under the photo was removed at her request, 19 Dec 2026)
const PICTURED: Record<string, string> = {
  'food-africa': 'Women farmers harvest maize beside a new irrigation channel.',
  'water-africa': 'Women fill water containers at a new solar-powered water point.',
  'shelter-africa': 'Builders lay blocks for new affordable homes as a family walks to a finished house.',
  'energy-africa': 'A technician fits solar panels on the roof of a village health post.',
  'education-africa': 'Girls write in their exercise books as their teacher walks between the desks.',
  'health-africa': 'A nurse checks a young mother and her baby at a rural clinic.',
  'livelihood-africa': 'Women traders at a busy market, one checking a payment on her phone.',
  'general-africa': 'Workers build a new road bridge above a growing town.',
  'food-americas': 'A farmer picks ripe coffee cherries on a steep hillside.',
  'water-americas': 'A mother and her son fill buckets at a new community tap.',
  'shelter-americas': 'Workers finish a row of new, brightly painted homes.',
  'energy-americas': 'Technicians check solar panels on a high plateau in the Andes.',
  'education-americas': 'Children read together at a rural school in the mountains.',
  'health-americas': 'A community health worker checks an elderly woman\u2019s blood pressure at home.',
  'livelihood-americas': 'A weaver at her loom in a small family workshop.',
  'general-americas': 'Dock workers at a busy container port at sunrise.',
  'food-asia-pacific': 'Farmers harvest rice by hand in a flooded paddy.',
  'water-asia-pacific': 'Women collect clean water from a new village tap stand.',
  'shelter-asia-pacific': 'Workers roof new storm-resilient homes as a family moves in.',
  'energy-asia-pacific': 'Technicians walk the coast toward a row of wind turbines.',
  'education-asia-pacific': 'Teenage girls study while their teacher writes on the blackboard.',
  'health-asia-pacific': 'A midwife takes a pregnant woman\u2019s blood pressure at a rural clinic.',
  'livelihood-asia-pacific': 'A tailor at work in her shop as a loan officer talks with her.',
  'general-asia-pacific': 'Commuters board a new metro train above a growing city.',
  'food-europe': 'Farmers harvest grapes in a hillside vineyard.',
  'water-europe': 'Engineers inspect the pipes of a water treatment plant.',
  'shelter-europe': 'Builders fit new windows in a repaired apartment block.',
  'energy-europe': 'Technicians install solar panels on an apartment roof.',
  'education-europe': 'Students work on laptops in a renovated classroom.',
  'health-europe': 'A doctor and a nurse talk with a patient in a renovated ward.',
  'livelihood-europe': 'A young baker hands a fresh loaf to a customer.',
  'general-europe': 'Railway workers lay new track in a mountain valley.',
  'food-middle-east': 'Farmers harvest wheat beside an irrigation canal.',
  'water-middle-east': 'Engineers check the pipes of a desalination plant.',
  'shelter-middle-east': 'A father and his children walk up a newly rebuilt street.',
  'energy-middle-east': 'Technicians tend long rows of panels at a desert solar park.',
  'education-middle-east': 'A teacher helps a girl with her writing.',
  'health-middle-east': 'A nurse gives a toddler a routine vaccination.',
  'livelihood-middle-east': 'A young woman paints pottery in a ceramics workshop.',
  'general-middle-east': 'Port workers on a canal as a container ship passes.',
  // Photos made for one deal each (20 Dec 2026, her "Yes make new images"): perfectnations.com media 20062 to 20070
  'indonesia-marine-plastic': 'Villagers sort plastic bottles into sacks at a community waste bank on a beach lined with fishing boats.',
  'turkiye-exports': 'Workers in a textile factory fold finished garments and pack them into export cartons.',
  'argentina-urea-wheat': 'A farmer checks young wheat on the Pampas at dawn, a tractor with a fertilizer spreader behind him.',
  'bosnia-green-business': 'A woodworker and his apprentice fit an energy-efficient window in a family workshop, a snowy town beyond the door.',
  'samoa-resilience': 'Villagers rebuild a traditional open-sided fale with a strengthened roof beside the lagoon.',
  'egypt-suez-wind': 'Two engineers walk beneath wind turbines on the desert coast of the Gulf of Suez.',
  'bahamas-affordable-homes': 'A mother and her children carry boxes into their new home as builders finish the house next door.',
  'drc-census': 'A census worker with a tablet talks with a mother outside her home.',
  'cambodia-water-solar': 'A farmer waters her vegetables from a rainwater tank with a small solar pump, rice paddies behind.',
};

const STDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood'];

// Which nations each image can stand for (19 Dec 2026). Preeti Sinha, 3.25 pm, on the Health image of Asia-Pacific shown
// for an Indonesian deal: "This is not an image of Indonesia". Each image shows people and places of one part of its
// region (checked by eye, image by image), so an image is used only for the nations it fits. A deal whose nation no image
// fits opens on its motion card, as before the photo cards.
const SARI = ['India', 'Bangladesh', 'Nepal', 'Sri Lanka'];
const PK_AF_BD = ['Pakistan', 'Afghanistan', 'Bangladesh'];
const SE_ASIA = ['Brunei', 'Cambodia', 'Indonesia', 'Laos', 'Malaysia', 'Myanmar', 'Philippines', 'Singapore', 'Thailand', 'Timor-Leste', 'Vietnam'];
const PACIFIC = ['Fiji', 'Kiribati', 'Marshall Islands', 'Micronesia', 'Nauru', 'Palau', 'Papua New Guinea', 'Samoa', 'Solomon Islands', 'Tonga', 'Tuvalu', 'Vanuatu'];
const ASIA_PACIFIC = ['Afghanistan', 'Bangladesh', 'Bhutan', 'Brunei', 'Cambodia', 'China', 'India', 'Indonesia', 'Japan', 'Laos', 'Malaysia', 'Maldives', 'Mongolia', 'Myanmar', 'Nepal', 'North Korea', 'Pakistan', 'Philippines', 'Singapore', 'South Korea', 'Sri Lanka', 'Thailand', 'Timor-Leste', 'Vietnam', 'Australia', 'New Zealand', ...PACIFIC];
const SUB_SAHARAN = ['Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cameroon', 'Central African Republic', 'Chad', 'Comoros', 'Côte d’Ivoire', 'Djibouti', 'DR Congo', 'Equatorial Guinea', 'Eritrea', 'Eswatini', 'Ethiopia', 'Gabon', 'Gambia', 'Ghana', 'Guinea', 'Guinea-Bissau', 'Kenya', 'Lesotho', 'Liberia', 'Madagascar', 'Malawi', 'Mali', 'Mauritius', 'Mozambique', 'Namibia', 'Niger', 'Nigeria', 'Republic of the Congo', 'Rwanda', 'São Tomé and Príncipe', 'Senegal', 'Seychelles', 'Sierra Leone', 'Somalia', 'South Africa', 'South Sudan', 'Tanzania', 'Togo', 'Uganda', 'Zambia', 'Zimbabwe'];
const MESO_ANDES = ['Mexico', 'Guatemala', 'Belize', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panama', 'Colombia', 'Ecuador', 'Peru', 'Bolivia'];
const AMERICAS = ['Antigua and Barbuda', 'Argentina', 'Bahamas', 'Barbados', 'Belize', 'Bolivia', 'Brazil', 'Canada', 'Chile', 'Colombia', 'Costa Rica', 'Cuba', 'Dominica', 'Dominican Republic', 'Ecuador', 'El Salvador', 'Grenada', 'Guatemala', 'Guyana', 'Haiti', 'Honduras', 'Jamaica', 'Mexico', 'Nicaragua', 'Panama', 'Paraguay', 'Peru', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Suriname', 'Trinidad and Tobago', 'United States', 'Uruguay', 'Venezuela'];
const ARAB = ['Bahrain', 'Iraq', 'Jordan', 'Kuwait', 'Lebanon', 'Oman', 'Palestine', 'Qatar', 'Saudi Arabia', 'Syria', 'United Arab Emirates', 'Yemen', 'Egypt', 'Libya', 'Tunisia', 'Algeria', 'Morocco', 'Sudan', 'Mauritania'];
const EUROPE = ['Albania', 'Andorra', 'Austria', 'Belarus', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Italy', 'Latvia', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova', 'Monaco', 'Montenegro', 'Netherlands', 'North Macedonia', 'Norway', 'Poland', 'Portugal', 'Romania', 'San Marino', 'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Ukraine', 'United Kingdom'];

const FITS: Record<string, string[]> = {
  'food-asia-pacific': SARI, 'water-asia-pacific': SARI, 'health-asia-pacific': SARI,
  'education-asia-pacific': PK_AF_BD,
  'shelter-asia-pacific': [...SE_ASIA, ...PACIFIC], 'livelihood-asia-pacific': SE_ASIA, 'general-asia-pacific': SE_ASIA,
  'energy-asia-pacific': ASIA_PACIFIC,
  'general-americas': AMERICAS,
};
for (const s of STDS) {
  const k = s.toLowerCase();
  FITS[`${k}-africa`] = SUB_SAHARAN;
  FITS[`${k}-middle-east`] = ARAB;
  FITS[`${k}-europe`] = EUROPE;
  if (!FITS[`${k}-americas`]) FITS[`${k}-americas`] = MESO_ANDES;
}
FITS['general-africa'] = SUB_SAHARAN;
FITS['general-middle-east'] = ARAB;
FITS['general-europe'] = EUROPE;

const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, "'").toLowerCase().trim();
const FIT_SETS: Record<string, Set<string>> = Object.fromEntries(Object.entries(FITS).map(([k, v]) => [k, new Set(v.map(norm))]));

// Every fitting library image for a deal, best first: the image of its standard (or the general image when it has
// none) that fits every nation of the deal, looking first in the deal's own region. Used only when a new image is added
// to the library and given to a deal in PHOTO_OF below.
export function photoCandidates(w: Wire): string[] {
  const ns = (w.nations ?? []).map(norm);
  if (!ns.length) return [];
  const s = (w.standard ?? '').replace(/s$/, '');
  const std = STDS.includes(s) ? s.toLowerCase() : 'general';
  const own = w.region ? REGION[w.region] : undefined;
  const regions = [...(own ? [own] : []), ...Object.values(REGION).filter((r) => r !== own)];
  return regions.map((r) => `${std}-${r}`).filter((k) => FIT_SETS[k] && PICTURED[k] && ns.every((n) => FIT_SETS[k].has(n)));
}

// One photo, one deal (20 Dec 2026). Preeti Sinha, on the rooftop solar image shown for the Bosnia and Herzegovina deal
// (EBRD, EUR 15m, Deal Note No. 210) after the Austrian wind deal: "Do not use the same photo twice for different deals.
// Just use it once. Take this out as photo already used." Each library image now belongs to one deal only, for good:
// the deal where it first showed in Latest news keeps it, and images not yet shown went to the newest deal they fit,
// never next to another photo card. Every other deal opens on its motion card. A new image added to the library is
// given to one deal here (photoCandidates lists the images a deal can take); an image is never given twice.
const PHOTO_OF: Record<string, string> = {
  '4420b23b0c1a92a2d6444e1f26713f89': 'education-asia-pacific', // 2026-12-18 Bangladesh: ADB, Bangladesh sign $795m loans for agri, education
  '0f43ff20f7e8427d1ce151a3cfae4dcd': 'energy-europe', // 2026-12-16 Austria: EIB commits €400 million to Austrian wind
  '1eee1202bde107eb44e0542d2fbf39ff': 'livelihood-middle-east', // 2026-12-16 Tunisia: AfDB approves €154 million loan to modernize Tunis-Bizerte railway lin
  '516f05f387faa63206ecd6cbfee83a00': 'water-middle-east', // 2026-12-16 Morocco: Le Maroc signe avec la KfW des accords de financement de 501 millions 
  '6fd0f696acfd28980833d938e75bcf9d': 'general-africa', // 2026-12-15 Ethiopia: Bondholders back Ethiopia’s $1 billion eurobond restructuring with 98
  '87ce6b407acce4e283b7d06e98152e8c': 'food-africa', // 2026-12-14 Zambia, Uganda, Tanzania, Malawi: BII deepens long-standing partnership with ET
  '11c269e030b1976679a003db079ee4ac': 'livelihood-americas', // 2026-12-14 El Salvador: El Salvador podría recibir hasta $214 millones para modernizar adu
  'cc19797416ebcea81bec78a0a49591cd': 'energy-middle-east', // 2026-12-11 Syria: Signing of Grant Agreement with Syria: Contributing to stable power supp
  '6bd9d74f0740fafda1ecb269859a3560': 'water-europe', // 2026-12-11 Germany: K+S secures €250 million EIB loan for Werra 2060
  'b083f04176644f3f3e9c29114b322d3e': 'water-africa', // 2026-12-11 Madagascar: World Bank Pumps $59.5M More into Madagascar’s Drought-Ravaged Sout
  'f70d41505ac3f83eab8c5675975246f2': 'energy-asia-pacific', // 2026-12-09 India: MIGA Mobilizes $1 Billion For India’s Solar, Battery Projects
  '5cb52ee4d5555d618198e8ab22779922': 'general-asia-pacific', // 2026-12-07 Philippines: ADB Approves $650 Million Loan to Advance Resilience in the Philip
  '816914a557ecbc92d80312ed9e5f1aee': 'energy-africa', // 2026-12-04 Nigeria: Renewvia Closes US$3 Million for Niger Delta Mesh-Grids
  '250e6e64214f81437ec6c9fc658bbf77': 'food-asia-pacific', // 2026-12-03 Bangladesh: ADB Approves $100 Million to Transform High-Value Crops, Agribusine
  '1d73b7fd88e1b78cb600caf6efacc8d7': 'livelihood-africa', // 2026-12-02 Kenya: EBRD extends US$ 100 million trade line to KCB Bank Kenya
  '326cd0bf7d3e00b772ac18037923137e': 'energy-americas', // 2026-12-02 Mexico: Banca Mifel prints green bonds
  'e5b719489af74eea59f993b6c6a9cd3a': 'shelter-americas', // 2026-12-02 El Salvador: Asamblea autoriza préstamo de $230 millones del Banco Mundial para
  '9706e609926a4259340a3db22a0e677d': 'general-americas', // 2026-12-02 Costa Rica: BID aprueba préstamo de $25 millones para revitalizar el centro his
  '666f9c1e9d26a7f3f78034829a654b9e': 'water-asia-pacific', // 2026-11-27 Nepal: ADB approves $50 million loan for Kathmandu Valley water sector reforms
  'dcbfdc7e832c17c9870e79db2e23bb97': 'livelihood-europe', // 2026-11-26 Portugal: EIF and Five Credit Open New Financing Channel for Portuguese SMEs wi
  '69e232d655ccdb6a7ebcc012b8ee4997': 'shelter-europe', // 2026-11-25 Ireland: Dublin City Council and EIB announce €119 million housing partnership
  'ce5e96a08b18ccf04f2c9e08c42129d3': 'general-middle-east', // 2026-11-17 Jordan: Jordan raises $564m through 1st municipal sukuk issuance
  'e3b1075195b975cfc91f028fa2589d4e': 'health-middle-east', // 2026-11-16 Sudan: $26 million committed to restore healthcare for 3.1 million Sudanese
  '6998af546793c2fc22619d4ef1770e1f': 'general-europe', // 2026-11-13 Ukraine: EIB Group agrees new guarantees to unlock €286 million for Ukrainian S
  'a44a1a00c34d190a64a7cbcdf04df9de': 'livelihood-asia-pacific', // 2026-11-10 Vietnam: IFC and SMBC Help Expand Finance for Small Businesses and Support Job 
  // New photos, one made for each deal (20 Dec 2026, her "Yes make new images"), so the newest deals alternate photo and motion cards
  'a9725f9c26ae2683b7cd2e78e39850a3': 'indonesia-marine-plastic', // 2026-12-16 Indonesia: ADB, waste management and marine plastic
  'fde1ff0ccec3fc8c03c3839445d01e29': 'turkiye-exports', // 2026-12-16 Türkiye: World Bank backs $2 bln facility for exports, jobs
  '9e63ac7844ed94022ed9a58c237a7e2e': 'argentina-urea-wheat', // 2026-12-16 Argentina: Pampa project finance for its urea plant
  '2124c664cd53fa6e0683e7b345e8d672': 'bosnia-green-business', // 2026-12-15 Bosnia and Herzegovina: EBRD €15m, green business loans (Deal Note No. 210)
  '993e7dd75cf70e4d51bd6e5dc541486b': 'samoa-resilience', // 2026-12-14 Samoa: World Bank, disaster resilience and private investment
  'beafd074682674eda4534f9c2d5b58d8': 'egypt-suez-wind', // 2026-12-14 Egypt: AfDB $100m in the 900 MW Shadwan wind project
  '9a6241603f88f5228dbeeeeb164e67ba': 'bahamas-affordable-homes', // 2026-12-12 The Bahamas: IDB $50m for affordable housing
  '67e407d67c2f5f9daf40e88c3a03b018': 'drc-census', // 2026-12-11 DR Congo: ADF $90m for census and mining governance
  '26a49559a507cc1f45c22aeed46885ec': 'cambodia-water-solar', // 2026-12-10 Cambodia: WISE and AMK Bank, climate-resilient water and solar
};

// The guard: if an image were ever listed for two deals, only the first keeps it.
const GIVEN = new Set<string>();
for (const [id, key] of Object.entries(PHOTO_OF)) {
  if (GIVEN.has(key) || !PICTURED[key]) delete PHOTO_OF[id];
  else GIVEN.add(key);
}

// The deal's own library image, or null: a deal without an image of its own opens on its motion card.
export function dealPhoto(w: Wire, size: 768 | 1024 = 768): { uri: string; pictured: string } | null {
  const key = PHOTO_OF[w.id];
  if (!key) return null;
  return { uri: `${BASE}${key}-${size}x${size}.jpg`, pictured: PICTURED[key] };
}
