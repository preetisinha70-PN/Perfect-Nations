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

// The library image for a deal: the image of its standard (or the general image when it has none) that fits every
// nation of the deal, looking first in the deal's own region; null when no image fits, or the deal names no nation.
export function dealPhoto(w: Wire, size: 768 | 1024 = 768): { uri: string; pictured: string } | null {
  const ns = (w.nations ?? []).map(norm);
  if (!ns.length) return null;
  const s = (w.standard ?? '').replace(/s$/, '');
  const std = STDS.includes(s) ? s.toLowerCase() : 'general';
  const own = w.region ? REGION[w.region] : undefined;
  const regions = [...(own ? [own] : []), ...Object.values(REGION).filter((r) => r !== own)];
  for (const region of regions) {
    const key = `${std}-${region}`;
    const fit = FIT_SETS[key];
    const pictured = PICTURED[key];
    if (fit && pictured && ns.every((n) => fit.has(n))) return { uri: `${BASE}${key}-${size}x${size}.jpg`, pictured };
  }
  return null;
}
