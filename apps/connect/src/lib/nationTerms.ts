// Written by tools/nation_terms.py: do not edit by hand.
// The other names that mean a nation, and the Nation Portraits (768 px) to show when a member names one.
// The same names are in private.nation_terms, which tags each post with the nations it names.
export const ALIASES: Record<string, string[]> = {
  "cote-divoire": [
    "Côte d'Ivoire",
    "Cote d'Ivoire",
    "Cote d’Ivoire",
    "Ivory Coast"
  ],
  "dr-congo": [
    "DRC",
    "Democratic Republic of the Congo",
    "Democratic Republic of Congo",
    "Congo-Kinshasa"
  ],
  "republic-of-congo": [
    "Republic of Congo",
    "Congo-Brazzaville",
    "Congo Republic"
  ],
  "united-states": [
    "USA",
    "U.S.A.",
    "United States of America"
  ],
  "united-kingdom": [
    "UK",
    "Britain",
    "Great Britain"
  ],
  "united-arab-emirates": [
    "UAE"
  ],
  "turkiye": [
    "Turkey",
    "Turkiye"
  ],
  "czechia": [
    "Czech Republic"
  ],
  "eswatini": [
    "Swaziland"
  ],
  "myanmar": [
    "Burma"
  ],
  "cabo-verde": [
    "Cape Verde"
  ],
  "timor-leste": [
    "East Timor",
    "Timor Leste"
  ],
  "laos": [
    "Lao PDR"
  ],
  "holy-see": [
    "Vatican",
    "Vatican City"
  ],
  "north-macedonia": [
    "Macedonia"
  ],
  "vietnam": [
    "Viet Nam"
  ],
  "sao-tome-and-principe": [
    "Sao Tome and Principe",
    "São Tomé",
    "Sao Tome"
  ],
  "gambia": [
    "The Gambia"
  ],
  "brunei": [
    "Brunei Darussalam"
  ],
  "kyrgyzstan": [
    "Kyrgyz Republic"
  ],
  "russia": [
    "Russian Federation"
  ],
  "syria": [
    "Syrian Arab Republic"
  ],
  "south-korea": [
    "Republic of Korea"
  ],
  "north-korea": [
    "DPRK"
  ],
  "saint-lucia": [
    "St Lucia",
    "St. Lucia"
  ],
  "saint-kitts-and-nevis": [
    "St Kitts and Nevis",
    "St. Kitts and Nevis",
    "St Kitts",
    "St. Kitts"
  ],
  "saint-vincent-and-the-grenadines": [
    "St Vincent and the Grenadines",
    "St. Vincent and the Grenadines",
    "St Vincent",
    "St. Vincent"
  ],
  "micronesia": [
    "Federated States of Micronesia"
  ],
  "trinidad-and-tobago": [
    "Trinidad"
  ],
  "antigua-and-barbuda": [
    "Antigua"
  ],
  "bosnia-and-herzegovina": [
    "Bosnia"
  ],
  "papua-new-guinea": [
    "PNG"
  ]
};

// The nation portraits without flags, the same pictures the blueprints use (tools/nation/<slug>.json on main). The flag
// editions are retired (Preeti Sinha, President and CEO, 23 Dec 2026) and left the app on 24 Dec 2026: never add one back.
export const PORTRAITS: Record<string, { colours?: string }> = {
  "afghanistan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/07/afghanistan-hindu-kush-in-bloom.png-768x768.png"},
  "albania": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-albania-768x768.png"},
  "algeria": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-algeria-768x768.png"},
  "andorra": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-andorra-768x768.png"},
  "angola": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-angola-768x768.png"},
  "antigua-and-barbuda": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-antigua-and-barbuda-768x768.png"},
  "argentina": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-argentina-768x768.png"},
  "armenia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-armenia-768x768.png"},
  "australia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-australia-768x768.png"},
  "austria": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-austria-768x768.png"},
  "azerbaijan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-azerbaijan-768x768.png"},
  "bahamas": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-bahamas-768x768.png"},
  "bahrain": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-bahrain-768x768.png"},
  "bangladesh": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-bangladesh-768x768.png"},
  "barbados": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-barbados-768x768.png"},
  "belarus": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-belarus-768x768.png"},
  "belgium": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-belgium-768x768.png"},
  "belize": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-belize-768x768.png"},
  "benin": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-benin-768x768.png"},
  "bhutan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-bhutan-768x768.png"},
  "bolivia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-bolivia-768x768.png"},
  "bosnia-and-herzegovina": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-bosnia-and-herzegovina-768x768.png"},
  "botswana": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-botswana-768x768.png"},
  "brazil": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-brazil-768x768.png"},
  "brunei": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-brunei-768x768.png"},
  "bulgaria": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-bulgaria-768x768.png"},
  "burkina-faso": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-burkina-faso-768x768.png"},
  "burundi": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-burundi-768x768.png"},
  "cabo-verde": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-cabo-verde-768x768.png"},
  "cambodia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-cambodia-768x768.png"},
  "cameroon": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-cameroon-768x768.png"},
  "canada": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-canada-768x768.png"},
  "central-african-republic": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-central-african-republic-768x768.png"},
  "chad": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-chad-768x768.png"},
  "chile": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-chile-768x768.png"},
  "china": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-china-768x768.png"},
  "colombia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-colombia-768x768.png"},
  "comoros": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-comoros-768x768.png"},
  "costa-rica": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-costa-rica-768x768.png"},
  "cote-divoire": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-cote-divoire-768x768.png"},
  "croatia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-croatia-768x768.png"},
  "cuba": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-cuba-768x768.png"},
  "cyprus": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-cyprus-768x768.png"},
  "czechia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-czechia-768x768.png"},
  "denmark": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-denmark-768x768.png"},
  "djibouti": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-djibouti-768x768.png"},
  "dominica": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-dominica-768x768.png"},
  "dominican-republic": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-dominican-republic-768x768.png"},
  "dr-congo": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-dr-congo-768x768.png"},
  "ecuador": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-ecuador-768x768.png"},
  "egypt": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-egypt-768x768.png"},
  "el-salvador": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-el-salvador-768x768.png"},
  "equatorial-guinea": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-equatorial-guinea-768x768.png"},
  "eritrea": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-eritrea-768x768.png"},
  "estonia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-estonia-768x768.png"},
  "eswatini": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-eswatini-768x768.png"},
  "ethiopia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-ethiopia-768x768.png"},
  "fiji": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-fiji-768x768.png"},
  "finland": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-finland-768x768.png"},
  "france": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-france-768x768.png"},
  "gabon": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-gabon-768x768.png"},
  "gambia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-gambia-768x768.png"},
  "georgia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-georgia-768x768.png"},
  "germany": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-germany-768x768.png"},
  "ghana": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-ghana-768x768.png"},
  "greece": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-greece-768x768.png"},
  "grenada": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-grenada-768x768.png"},
  "guatemala": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-guatemala-768x768.png"},
  "guinea": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-guinea-768x768.png"},
  "guinea-bissau": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-guinea-bissau-768x768.png"},
  "guyana": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-guyana-768x768.png"},
  "haiti": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-haiti-768x768.png"},
  "holy-see": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-holy-see-768x768.png"},
  "honduras": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-honduras-768x768.png"},
  "hungary": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-hungary-768x768.png"},
  "iceland": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-iceland-768x768.png"},
  "india": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-india-768x768.png"},
  "indonesia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-indonesia-768x768.png"},
  "iran": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-iran-768x768.png"},
  "iraq": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-iraq-768x768.png"},
  "ireland": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-ireland-768x768.png"},
  "israel": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-israel-768x768.png"},
  "italy": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-italy-768x768.png"},
  "jamaica": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-jamaica-768x768.png"},
  "japan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-japan-768x768.png"},
  "jordan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-jordan-768x768.png"},
  "kazakhstan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-kazakhstan-768x768.png"},
  "kenya": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/vibrant-floral-artwork-mountain-768x960.png"},
  "kiribati": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-kiribati-768x768.png"},
  "kuwait": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-kuwait-768x768.png"},
  "kyrgyzstan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-kyrgyzstan-768x768.png"},
  "laos": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-laos-768x768.png"},
  "latvia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-latvia-768x768.png"},
  "lebanon": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-lebanon-768x768.png"},
  "lesotho": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-lesotho-768x768.png"},
  "liberia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-liberia-768x768.png"},
  "libya": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-libya-768x768.png"},
  "liechtenstein": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-liechtenstein-768x768.png"},
  "lithuania": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-lithuania-768x768.png"},
  "luxembourg": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-luxembourg-768x768.png"},
  "madagascar": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-madagascar-768x768.png"},
  "malawi": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-malawi-768x768.png"},
  "malaysia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-malaysia-768x768.png"},
  "maldives": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-maldives-768x768.png"},
  "mali": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-mali-768x768.png"},
  "malta": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-malta-768x768.png"},
  "marshall-islands": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-marshall-islands-768x768.png"},
  "mauritania": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-mauritania-768x768.png"},
  "mauritius": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-mauritius-768x768.png"},
  "mexico": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-mexico-768x768.png"},
  "micronesia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-micronesia-768x768.png"},
  "moldova": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-moldova-768x768.png"},
  "monaco": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-monaco-768x768.png"},
  "mongolia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-mongolia-768x768.png"},
  "montenegro": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-montenegro-768x768.png"},
  "morocco": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-morocco-768x768.png"},
  "mozambique": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-mozambique-768x768.png"},
  "myanmar": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-myanmar-768x768.png"},
  "namibia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-namibia-768x768.png"},
  "nauru": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-nauru-768x768.png"},
  "nepal": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-nepal-768x768.png"},
  "netherlands": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-netherlands-768x768.png"},
  "new-zealand": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-new-zealand-768x768.png"},
  "nicaragua": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-nicaragua-768x768.png"},
  "niger": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-niger-768x768.png"},
  "nigeria": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-nigeria-768x768.png"},
  "north-korea": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-north-korea-768x768.png"},
  "north-macedonia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-north-macedonia-768x768.png"},
  "norway": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-norway-768x768.png"},
  "oman": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-oman-768x768.png"},
  "pakistan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-pakistan-768x768.png"},
  "palau": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-palau-768x768.png"},
  "palestine": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-palestine-768x768.png"},
  "panama": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-panama-768x768.png"},
  "papua-new-guinea": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-papua-new-guinea-768x768.png"},
  "paraguay": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-paraguay-768x768.png"},
  "peru": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-peru-768x768.png"},
  "philippines": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-philippines-768x768.png"},
  "poland": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-poland-768x768.png"},
  "portugal": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-portugal-768x768.png"},
  "qatar": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-qatar-768x768.png"},
  "republic-of-congo": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-republic-of-congo-768x768.png"},
  "romania": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-romania-768x768.png"},
  "russia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-russia-768x768.png"},
  "rwanda": {"colours": "https://perfectnations.com/wp-content/uploads/2026/08/Thousand-Hills-in-Bloom-Rwanda-1-768x1020.png"},
  "saint-kitts-and-nevis": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-saint-kitts-and-nevis-768x768.png"},
  "saint-lucia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-saint-lucia-768x768.png"},
  "saint-vincent-and-the-grenadines": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-saint-vincent-and-the-grenadines-768x768.png"},
  "samoa": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-samoa-768x768.png"},
  "san-marino": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-san-marino-768x768.png"},
  "sao-tome-and-principe": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-sao-tome-and-principe-768x768.png"},
  "saudi-arabia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-saudi-arabia-768x768.png"},
  "senegal": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-senegal-768x768.png"},
  "serbia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-serbia-768x768.png"},
  "seychelles": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-seychelles-768x768.png"},
  "sierra-leone": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-sierra-leone-768x768.png"},
  "singapore": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-singapore-768x768.png"},
  "slovakia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-slovakia-768x768.png"},
  "slovenia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-slovenia-768x768.png"},
  "solomon-islands": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-solomon-islands-768x768.png"},
  "somalia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-somalia-768x768.png"},
  "south-africa": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-south-africa-768x768.png"},
  "south-korea": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-south-korea-768x768.png"},
  "south-sudan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-south-sudan-768x768.png"},
  "spain": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-spain-768x768.png"},
  "sri-lanka": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-sri-lanka-768x768.png"},
  "sudan": {"colours": "https://perfectnations.com/wp-content/uploads/2026/12/pn-portrait-sudan-768x768.png"},
  "tanzania": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-tanzania-768x768.png"},
  "uganda": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-uganda-768x768.png"},
  "ukraine": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-ukraine-768x768.png"},
  "vietnam": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-vietnam-768x768.png"},
  "zambia": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-zambia-768x768.png"},
  "zimbabwe": {"colours": "https://perfectnations.com/wp-content/uploads/2026/10/pn-portrait-zimbabwe-768x768.png"},
};
