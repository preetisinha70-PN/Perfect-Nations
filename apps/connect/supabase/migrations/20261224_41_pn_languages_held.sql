-- Quality check of the new languages (24 Dec 2026, the step promised in 20261224_40). Held back until a native speaker or
-- a better translator can vouch for them: headings refused (Tamazight), visibly wrong (Nauruan, Quechua, Guarani and
-- others) or not possible to vouch for. Their stored headings are marked to be made again (an empty translation).
update public.nation_languages n
   set more_langs = coalesce((select jsonb_agg(e order by o) from jsonb_array_elements(n.more_langs) with ordinality x(e, o)
                               where e ->> 'lang' not in ('zgh','na','gil','pau','mh','sg','fj','hif','tvl','ho','qu','ay','gn','bm','lua','kg','nr')), '[]'::jsonb)
 where n.more_langs <> '[]'::jsonb;
update public.translation_cache set translated = ''
 where lang in ('zgh','na','gil','pau','mh','sg','fj','hif','tvl','ho','qu','ay','gn','bm','lua','kg','nr');
-- One Oromo heading the translator could not make stays in English, as other refused lines do.
update public.translation_cache set translated = source where lang = 'om' and source = 'Open the blueprint' and translated = '';
