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

// What each image shows, for the caption under the photo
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

// The library image for a deal, by its standard and region; null when the deal has no region we hold.
export function dealPhoto(w: Wire, size: 768 | 1024 = 768): { uri: string; pictured: string } | null {
  const region = w.region ? REGION[w.region] : undefined;
  if (!region) return null;
  const s = (w.standard ?? '').replace(/s$/, '');
  const std = STDS.includes(s) ? s.toLowerCase() : 'general';
  const key = `${std}-${region}`;
  const pictured = PICTURED[key];
  if (!pictured) return null;
  return { uri: `${BASE}${key}-${size}x${size}.jpg`, pictured };
}
