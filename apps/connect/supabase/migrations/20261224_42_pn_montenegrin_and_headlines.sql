-- Montenegro in its own language, and English headlines put right (Preeti Sinha, 24 Dec 2026: "Yes").
-- Montenegro: Article 13 of the Constitution makes Montenegrin the official language, with Serbian, Bosnian, Albanian and
-- Croatian also in official use. The order of those four follows the 2023 census. cnr is the ISO 639 code of Montenegrin.
update public.nation_languages set lang = 'cnr', lang_en = 'Montenegrin', lang_native = 'Crnogorski',
  more_langs = '[{"lang":"sr","en":"Serbian","native":"Српски"},{"lang":"bs","en":"Bosnian","native":"Bosanski"},{"lang":"sq","en":"Albanian","native":"Shqip"},{"lang":"hr","en":"Croatian","native":"Hrvatski"}]'::jsonb
 where nation_slug = 'montenegro';

-- 14 headlines published in English that the translator had stored in French: back to the headline as published.
update public.deal_text t set title = w.title, updated_at = now()
  from public.capital_wire w
 where t.wire_id = w.id and t.lang = 'en' and t.title is distinct from w.title and w.id in (
  '1e0dc4ec03881f8c728d775aca91bb54','cc19797416ebcea81bec78a0a49591cd','8f05126bfcaa7cd8e3a521743751ae36','ede35170607cf1efe3bb6ea572299acd',
  '9aa716ac285a4e7c08fc2030871b9d9e','1b3af68ab76b75777bd52bbc0a8a4824','1038cb414ca59ddd7f3cdaae2bb5f8fa','426af84c22614e89d30526ef9f14c847',
  '2856f2daa1b7e10bb6a7b52e6bb13ce4','c91e6e0bf19c9e4e8d617ca029a3939a','6e88065b7af97119a164b68ae12bb297','bf7bca2cf8e6dbf538984391ec49dc42',
  'c73f66ead9c329d43d32729ef1a8a6af','8d0cb337fee4a443f9b91508ee53ef57');

-- 10 headlines whose amounts kept a foreign form or were not clear in English.
-- China: the Ministry of Finance issued RMB 4 billion (law.asia, Global Times, 11 Nov 2026); the news report gave 535.1 million
-- with no currency. Bogota: MIGA's guarantee is COP 2.8 trillion on a loan of COP 1.3 trillion (Forbes Colombia, 6 Nov 2026).
update public.deal_text t set title = v.title, updated_at = now()
  from (values
   ('63c4d87c3940b6c10d7ec5039c70b5a7', 'FinDev Canada grants a US$40 million loan to DQD to drive Argentina’s clean energy transition'),
   ('0959d005fa9c4d729622d0515bd5e1c2', 'Government approves loan of up to US$900 million from the Inter-American Development Bank for the AUH and job training vouchers'),
   ('62843a16824160a08b24bd1d56caf28b', 'World Bank approves US$500 million loan for Bolivia aimed at fiscal sustainability'),
   ('44d08860e3a401b2def8107a7531265d', 'BNDES raises R$808.5 million with World Bank and climate investment fund at COP31'),
   ('6681ce8c109f9b3bbbd94b716e4d6164', 'China makes its debut in Canada with RMB 4 billion of sovereign green bonds'),
   ('106a4d75b5cdd1001f721101aa53f6de', 'EPM moves ahead to 2027 with US$1 billion in debt: what is behind it?'),
   ('e56103de2d5b73887260075a352051cd', 'World Bank Group gives a COP 2.8 trillion guarantee for the loan to Bogotá Metro Line 1'),
   ('3bd09eb9a83cded39c85f5c925984849', 'Colombia achieves record external debt issuance of US$5.2 billion'),
   ('417e0f6cfb74a048caa236fe4befcef5', 'IDB approves US$128.48 million to improve water access in Ecuador'),
   ('352b4f0fa2ad6c77f3a852c7cf1c0021', 'World Bank considers possible loans of up to US$5 billion for Venezuela')
  ) v(id, title) where t.wire_id = v.id and t.lang = 'en';
