-- Perfect Nations app: every national language on a nation's page (Preeti Sinha, 24 Dec 2026).
-- "I would say Flemish, not Netherlands. And yeah, should we have all the national languages for each country?"
-- Until now each nation had one language besides English. more_langs holds the others, most widely used first; the page
-- shows four and keeps the rest behind "More languages". The one on file (lang) stays the language the page opens in.
-- Adds columns only, so the published app and the store builds, which read the older columns, keep working.
-- Languages with official or national standing for the whole nation, from constitutions and laws, read beside Unicode
-- CLDR territory data. Languages official only in a region (Catalan in Spain) are not included. India: languages of the
-- Eighth Schedule. en is the name the translator uses; label, when given, is the name shown.
-- QUALITY CHECK BEFORE THE APP IS PUBLISHED: run pn-translate {"warm": true}; a language whose headings are refused is
-- taken out of more_langs again.
-- Not included yet: Tamazight (Algeria), Shikomori (Comoros), Kichwa (Ecuador), Afar (Ethiopia), nine smaller languages of
-- India's Eighth Schedule, Moore, Dioula and Fulfulde (Burkina Faso), and the national languages of Senegal and Mauritania.

alter table public.nation_languages
  add column if not exists label_en text,
  add column if not exists label_native text,
  add column if not exists more_langs jsonb not null default '[]'::jsonb;
alter table public.nation_languages drop constraint if exists nation_languages_more_langs_check;
alter table public.nation_languages add constraint nation_languages_more_langs_check check (jsonb_typeof(more_langs) = 'array');
comment on column public.nation_languages.more_langs is 'The nation''s other national languages, most widely used first: [{lang, en, native, label?}].';

-- The name shown, where it differs from the name of the language the translator writes.
update public.nation_languages set label_en = 'Flemish', label_native = 'Vlaams' where nation_slug = 'belgium';
update public.nation_languages set label_en = 'Dari', label_native = 'دری' where nation_slug = 'afghanistan';

update public.nation_languages n set more_langs = v.l::jsonb
from (values
  ('afghanistan', '[{"lang": "ps", "en": "Pashto", "native": "پښتو"}]'),
  ('belarus', '[{"lang": "ru", "en": "Russian", "native": "Русский"}]'),
  ('belgium', '[{"lang": "fr", "en": "French", "native": "Français"}, {"lang": "de", "en": "German", "native": "Deutsch"}]'),
  ('bolivia', '[{"lang": "qu", "en": "Quechua", "native": "Runasimi"}, {"lang": "ay", "en": "Aymara", "native": "Aymar Aru"}, {"lang": "gn", "en": "Guarani", "native": "Avañe’ẽ"}]'),
  ('bosnia-and-herzegovina', '[{"lang": "hr", "en": "Croatian", "native": "Hrvatski"}, {"lang": "sr", "en": "Serbian", "native": "Српски"}]'),
  ('botswana', '[{"lang": "tn", "en": "Setswana", "native": "Setswana"}]'),
  ('burundi', '[{"lang": "fr", "en": "French", "native": "Français"}]'),
  ('canada', '[{"lang": "fr", "en": "French", "native": "Français"}]'),
  ('central-african-republic', '[{"lang": "sg", "en": "Sango", "native": "Sängö"}]'),
  ('chad', '[{"lang": "ar", "en": "Arabic", "native": "العربية"}]'),
  ('comoros', '[{"lang": "ar", "en": "Arabic", "native": "العربية"}]'),
  ('cyprus', '[{"lang": "tr", "en": "Turkish", "native": "Türkçe"}]'),
  ('djibouti', '[{"lang": "ar", "en": "Arabic", "native": "العربية"}]'),
  ('dr-congo', '[{"lang": "sw", "en": "Swahili", "native": "Kiswahili"}, {"lang": "ln", "en": "Lingala", "native": "Lingála"}, {"lang": "lua", "en": "Luba-Lulua", "native": "Tshiluba"}, {"lang": "kg", "en": "Kongo", "native": "Kikongo"}]'),
  ('equatorial-guinea', '[{"lang": "fr", "en": "French", "native": "Français"}, {"lang": "pt", "en": "Portuguese", "native": "Português"}]'),
  ('eritrea', '[{"lang": "ar", "en": "Arabic", "native": "العربية"}]'),
  ('eswatini', '[{"lang": "ss", "en": "Swati", "native": "SiSwati", "label": "Swazi"}]'),
  ('ethiopia', '[{"lang": "om", "en": "Oromo", "native": "Oromoo"}, {"lang": "so", "en": "Somali", "native": "Soomaali"}, {"lang": "ti", "en": "Tigrinya", "native": "ትግርኛ"}]'),
  ('fiji', '[{"lang": "fj", "en": "Fijian (iTaukei)", "native": "Na Vosa Vakaviti", "label": "Fijian"}, {"lang": "hif", "en": "Fiji Hindi", "native": "Fiji Hindi"}]'),
  ('finland', '[{"lang": "sv", "en": "Swedish", "native": "Svenska"}]'),
  ('haiti', '[{"lang": "fr", "en": "French", "native": "Français"}]'),
  ('india', '[{"lang": "bn", "en": "Bangla", "native": "বাংলা"}, {"lang": "mr", "en": "Marathi", "native": "मराठी"}, {"lang": "te", "en": "Telugu", "native": "తెలుగు"}, {"lang": "ta", "en": "Tamil", "native": "தமிழ்"}, {"lang": "gu", "en": "Gujarati", "native": "ગુજરાતી"}, {"lang": "ur", "en": "Urdu", "native": "اردو"}, {"lang": "kn", "en": "Kannada", "native": "ಕನ್ನಡ"}, {"lang": "or", "en": "Odia", "native": "ଓଡ଼ିଆ"}, {"lang": "ml", "en": "Malayalam", "native": "മലയാളം"}, {"lang": "pa", "en": "Punjabi", "native": "ਪੰਜਾਬੀ"}, {"lang": "as", "en": "Assamese", "native": "অসমীয়া"}, {"lang": "ne", "en": "Nepali", "native": "नेपाली"}]'),
  ('iraq', '[{"lang": "ckb", "en": "Kurdish (Sorani)", "native": "کوردی", "label": "Kurdish"}]'),
  ('ireland', '[{"lang": "ga", "en": "Irish", "native": "Gaeilge"}]'),
  ('israel', '[{"lang": "ar", "en": "Arabic", "native": "العربية"}]'),
  ('kazakhstan', '[{"lang": "ru", "en": "Russian", "native": "Русский"}]'),
  ('kiribati', '[{"lang": "gil", "en": "Gilbertese", "native": "Taetae ni Kiribati"}]'),
  ('kyrgyzstan', '[{"lang": "ru", "en": "Russian", "native": "Русский"}]'),
  ('lesotho', '[{"lang": "st", "en": "Sesotho", "native": "Sesotho"}]'),
  ('luxembourg', '[{"lang": "lb", "en": "Luxembourgish", "native": "Lëtzebuergesch"}, {"lang": "de", "en": "German", "native": "Deutsch"}]'),
  ('madagascar', '[{"lang": "fr", "en": "French", "native": "Français"}]'),
  ('malawi', '[{"lang": "ny", "en": "Chichewa", "native": "Chichewa"}]'),
  ('mali', '[{"lang": "bm", "en": "Bambara", "native": "Bamanankan"}]'),
  ('marshall-islands', '[{"lang": "mh", "en": "Marshallese", "native": "Kajin Majel"}]'),
  ('mauritius', '[{"lang": "fr", "en": "French", "native": "Français"}]'),
  ('morocco', '[{"lang": "zgh", "en": "Standard Moroccan Tamazight", "native": "ⵜⴰⵎⴰⵣⵉⵖⵜ", "label": "Tamazight"}]'),
  ('nauru', '[{"lang": "na", "en": "Nauru", "native": "Dorerin Naoero"}]'),
  ('new-zealand', '[{"lang": "mi", "en": "Māori", "native": "Te Reo Māori"}]'),
  ('niger', '[{"lang": "ha", "en": "Hausa", "native": "Hausa"}]'),
  ('nigeria', '[{"lang": "ha", "en": "Hausa", "native": "Hausa"}, {"lang": "yo", "en": "Yoruba", "native": "Èdè Yorùbá"}, {"lang": "ig", "en": "Igbo", "native": "Asụsụ Igbo"}]'),
  ('north-macedonia', '[{"lang": "sq", "en": "Albanian", "native": "Shqip"}]'),
  ('palau', '[{"lang": "pau", "en": "Palauan", "native": "Tekoi er a Belau"}]'),
  ('papua-new-guinea', '[{"lang": "ho", "en": "Hiri Motu", "native": "Hiri Motu"}]'),
  ('paraguay', '[{"lang": "gn", "en": "Guarani", "native": "Avañe’ẽ"}]'),
  ('peru', '[{"lang": "qu", "en": "Quechua", "native": "Runasimi"}, {"lang": "ay", "en": "Aymara", "native": "Aymar Aru"}]'),
  ('philippines', '[{"lang": "fil", "en": "Filipino", "native": "Filipino"}]'),
  ('rwanda', '[{"lang": "sw", "en": "Swahili", "native": "Kiswahili"}, {"lang": "fr", "en": "French", "native": "Français"}]'),
  ('seychelles', '[{"lang": "fr", "en": "French", "native": "Français"}, {"lang": "crs", "en": "Seychellois Creole", "native": "Kreol Seselwa"}]'),
  ('singapore', '[{"lang": "zh", "en": "Chinese", "native": "中文"}, {"lang": "ms", "en": "Malay", "native": "Melayu"}, {"lang": "ta", "en": "Tamil", "native": "தமிழ்"}]'),
  ('somalia', '[{"lang": "ar", "en": "Arabic", "native": "العربية"}]'),
  ('south-africa', '[{"lang": "zu", "en": "Zulu", "native": "isiZulu"}, {"lang": "xh", "en": "Xhosa", "native": "isiXhosa"}, {"lang": "af", "en": "Afrikaans", "native": "Afrikaans"}, {"lang": "nso", "en": "Sepedi (Northern Sotho)", "native": "Sepedi", "label": "Sepedi"}, {"lang": "tn", "en": "Setswana", "native": "Setswana"}, {"lang": "st", "en": "Sesotho", "native": "Sesotho"}, {"lang": "ts", "en": "Tsonga", "native": "Xitsonga"}, {"lang": "ss", "en": "Swati", "native": "SiSwati", "label": "Swazi"}, {"lang": "ve", "en": "Venda", "native": "Tshivenḓa"}, {"lang": "nr", "en": "Southern Ndebele", "native": "isiNdebele", "label": "Ndebele"}]'),
  ('sri-lanka', '[{"lang": "ta", "en": "Tamil", "native": "தமிழ்"}]'),
  ('sudan', '[{"lang": "ar", "en": "Arabic", "native": "العربية"}]'),
  ('switzerland', '[{"lang": "fr", "en": "French", "native": "Français"}, {"lang": "it", "en": "Italian", "native": "Italiano"}, {"lang": "rm", "en": "Romansh", "native": "Rumantsch"}]'),
  ('timor-leste', '[{"lang": "tet", "en": "Tetum", "native": "Tetun"}]'),
  ('tuvalu', '[{"lang": "tvl", "en": "Tuvalu", "native": "Te Gana Tuvalu"}]'),
  ('uganda', '[{"lang": "sw", "en": "Swahili", "native": "Kiswahili"}]'),
  ('vanuatu', '[{"lang": "fr", "en": "French", "native": "Français"}]'),
  ('zimbabwe', '[{"lang": "sn", "en": "Shona", "native": "ChiShona"}, {"lang": "nd", "en": "Northern Ndebele", "native": "isiNdebele", "label": "Ndebele"}, {"lang": "ny", "en": "Chichewa", "native": "Chichewa"}, {"lang": "ts", "en": "Tsonga", "native": "Xitsonga"}, {"lang": "st", "en": "Sesotho", "native": "Sesotho"}, {"lang": "tn", "en": "Setswana", "native": "Setswana"}, {"lang": "xh", "en": "Xhosa", "native": "isiXhosa"}]')
) v(slug, l) where n.nation_slug = v.slug;

-- Two headlines the translator had left in French and Spanish. The French and Spanish texts are made again from these
-- by pn-deal-lang. The euro is stated in the deal's term sheet (Deal Note: EUR 476.6 million).
update public.deal_text set title = '€476.6 million agreement for the construction of the Houdemont hospital', updated_at = now()
 where wire_id = '323d384c4e7db3f4ea523bc7d87cf36b' and lang = 'en' and title like 'Un accord%';
update public.deal_text set title = 'Pampa closes the second-largest project finance in Argentine history for its urea plant', updated_at = now()
 where wire_id = '9e63ac7844ed94022ed9a58c237a7e2e' and lang = 'en' and title like 'Pampa cierra%';
