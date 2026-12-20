-- Bond types, reviewed against their official definitions (19 Dec 2026, about 10.30 pm New York).
-- Preeti Sinha, 10.01 pm, on Danske Bank's Financing for Healthier Lives: "This one is a social bond. It's not an outcome
-- bond." Then, 10.03 pm: "find the official definitions of a social impact bond and a development impact bond and an
-- outcome bond, social bond, green bond, sustainability linked bond, and review all those that you call outcome bonds
-- ... Like educate girl is a development impact bond. I guess it can show up in search results both under development
-- impact bond and outcome bond."
--
-- The definitions used (see the review, claude/bond-types-review.md in the Perfect Nations project):
--   Impact bond (GO Lab, University of Oxford): payment for outcomes achieved, with up-front repayable finance from a
--     third party, repaid at least partly on those outcomes. Social impact bond: the outcome payer is the nation's own
--     government (central, regional or local). Development impact bond: the outcome payer is an external donor (a
--     government aid agency, a multilateral agency or a philanthropy) paying for results in a developing nation.
--     A humanitarian impact bond is a development impact bond for humanitarian work (the ICRC's, 2017).
--   Outcome bond (World Bank Treasury): a World Bank (IBRD) bond, principal protected in full or in part, whose return
--     is linked to the outcomes of one named project. It is a bond issued by the World Bank, not a contract between an
--     investor and an outcome payer, so it is not an impact bond.
--   Social, green and sustainability bonds (ICMA Principles): use-of-proceeds bonds; sustainability-linked bonds (ICMA
--     SLBP): general-purpose bonds whose terms change with key performance indicators.
--
-- What was wrong: the INDIGO import (pn-deal-import-indigo) labelled 309 of its 338 impact bonds "Development impact
-- bond", among them more than 280 social impact bonds commissioned by governments in the United Kingdom, the United
-- States, France, Japan and other high-income nations; and it labelled the World Bank's Wildlife Conservation Bond
-- (INDIGO-POJ-0247) a development impact bond.
--
-- 1. private.impact_bond_types: the type of each impact bond in a developing nation, read one by one from its outcome
--    payers (35 rows, 19 Dec 2026).
-- 2. private.indigo_bond_type(): the type of any INDIGO bond: the reviewed type, else an outcome bond or humanitarian
--    impact bond by name, else a social impact bond in a high-income nation (World Bank income groups, as read by
--    tools/fetch_world_bank.py on 7 Dec 2026), else the type its name gives, else "Impact bond" until reviewed.
-- 3. A trigger on public.deals keeps that type, and the first words of the deal's detail, through the weekly import.
-- 4. Search: a development impact bond search no longer brings back every impact and outcome bond. Outcome bond stays
--    the wide family (her words: a development impact bond "can show up ... both under development impact bond and
--    outcome bond"); impact bond, development impact bond and social impact bond each find their own kind only.

-- 1. The reviewed types of the impact bonds in developing nations
create table if not exists private.impact_bond_types (
  source_id text primary key,  -- the INDIGO project id, as in public.deals.source_id (without the nation suffix)
  instrument text not null check (instrument in ('Social impact bond', 'Development impact bond', 'Humanitarian impact bond', 'Outcome bond', 'Impact bond')),
  why text not null
);
revoke all on private.impact_bond_types from public, anon, authenticated;

insert into private.impact_bond_types (source_id, instrument, why) values
  ('INDIGO-POJ-0001', 'Social impact bond', 'Argentina: the Government of the City of Buenos Aires pays for outcomes; named a SIB'),
  ('INDIGO-POJ-0014', 'Development impact bond', 'Cambodia: USAID pays for outcomes'),
  ('INDIGO-POJ-0291', 'Development impact bond', 'Cambodia: the UK FCDO pays for outcomes'),
  ('INDIGO-POJ-0015', 'Development impact bond', 'Cameroon: the Global Financing Facility (World Bank) and Nutrition International pay for outcomes; named a DIB'),
  ('INDIGO-POJ-0016', 'Development impact bond', 'Cameroon: the Conrad N. Hilton Foundation, the Fred Hollows Foundation and Sightsavers pay for outcomes'),
  ('INDIGO-POJ-0315', 'Development impact bond', 'Cameroon: the Achmea Foundation pays for outcomes; named a DIB'),
  ('INDIGO-POJ-0023', 'Social impact bond', 'Colombia: the Department for Social Prosperity pays for outcomes, co-funded by the IDB and SECO; named a SIB'),
  ('INDIGO-POJ-0022', 'Social impact bond', 'Colombia: Cali Progresa con Empleo, a bono de impacto social of the Colombian SIBs programme, co-funded by SECO'),
  ('INDIGO-POJ-0211', 'Social impact bond', 'Colombia: CREO, a bono de impacto social; the Department for Social Prosperity pays for outcomes, co-funded by the IDB and SECO'),
  ('INDIGO-POJ-0057', 'Humanitarian impact bond', 'ICRC Programme for Humanitarian Impact Investment: Switzerland, Belgium, Italy, the UK and the la Caixa Foundation pay for outcomes'),
  ('INDIGO-POJ-0231', 'Development impact bond', 'Ethiopia: AFD pays for outcomes'),
  ('INDIGO-POJ-0035', 'Development impact bond', 'India: the Children''s Investment Fund Foundation pays for outcomes; named a DIB'),
  ('INDIGO-POJ-0036', 'Development impact bond', 'India: five foundations and companies pay for outcomes; named a DIB'),
  ('INDIGO-POJ-0037', 'Development impact bond', 'India: USAID and Merck for Mothers pay for outcomes'),
  ('INDIGO-POJ-0229', 'Development impact bond', 'India: CIFF, HSBC, JSW and Dubai Cares pay for outcomes'),
  ('INDIGO-POJ-0321', 'Development impact bond', 'India: foundations pay for outcomes'),
  ('INDIGO-POJ-0223', 'Development impact bond', 'Jordan: the IKEA Foundation, Novo Nordisk and NORAD pay for outcomes'),
  ('INDIGO-POJ-0043', 'Development impact bond', 'Kenya and Uganda: USAID, the UK FCDO and a philanthropy pay for outcomes; named a DIB'),
  ('INDIGO-POJ-0197', 'Development impact bond', 'Kenya: the UK FCDO pays for outcomes'),
  ('INDIGO-POJ-0304', 'Development impact bond', 'Kenya: CIFF and UNFPA pay for outcomes; named a DIB'),
  ('INDIGO-POJ-0323', 'Social impact bond', 'Mexico: the Government of Nuevo Leon pays for outcomes; named a SIB'),
  ('INDIGO-POJ-0301', 'Impact bond', 'Nigeria: a company, Unilever Nigeria, pays for outcomes; neither a government nor a donor'),
  ('INDIGO-POJ-0058', 'Development impact bond', 'Palestine: the World Bank pays for outcomes; named a DIB'),
  ('INDIGO-POJ-0059', 'Development impact bond', 'Peru: the Common Fund for Commodities pays for outcomes; named a DIB'),
  ('INDIGO-POJ-0274', 'Development impact bond', 'Sierra Leone: the UK FCDO, KOICA and foundations pay for most outcomes, with the Ministry of Basic and Secondary Education'),
  ('INDIGO-POJ-0275', 'Development impact bond', 'Sierra Leone: the UK FCDO, KOICA and foundations pay for most outcomes, with the Ministry of Basic and Secondary Education'),
  ('INDIGO-POJ-0276', 'Development impact bond', 'Sierra Leone: the UK FCDO, KOICA and foundations pay for most outcomes, with the Ministry of Basic and Secondary Education'),
  ('INDIGO-POJ-0073', 'Social impact bond', 'South Africa: the Western Cape Department of Social Development pays for outcomes, with a South African trust'),
  ('INDIGO-POJ-0074', 'Social impact bond', 'South Africa: Bonds4Jobs; the Gauteng Provincial Government and the National Treasury Jobs Fund pay for outcomes'),
  ('INDIGO-POJ-0247', 'Outcome bond', 'South Africa: the World Bank''s Wildlife Conservation Bond (Rhino Bond), an IBRD outcome bond, not an impact bond'),
  ('INDIGO-POJ-0288', 'Social impact bond', 'South Africa: the National Treasury and two national departments pay for outcomes'),
  ('INDIGO-POJ-0302', 'Social impact bond', 'Turkiye: the Istanbul Regional Development Agency, a Turkish public body, pays for outcomes')
on conflict (source_id) do update set instrument = excluded.instrument, why = excluded.why;

-- 2. The type of an INDIGO bond
create or replace function private.indigo_bond_type(p_source_id text, p_nation text, p_deal text)
returns text language sql stable set search_path = '' as $$
  select coalesce(
    (select t.instrument from private.impact_bond_types t
      where t.source_id = regexp_replace(coalesce(p_source_id, ''), '-[a-z-]+$', '')),
    case
      when p_deal ~* '(outcome bond|conservation bond|linked bond)' then 'Outcome bond'
      when p_deal ~* 'humanitarian impact' then 'Humanitarian impact bond'
      -- high-income nations (World Bank income groups, data/world-bank/indicators.json, read 7 Dec 2026): the impact
      -- bonds there are commissioned by their own governments
      when p_nation = any (array['andorra','antigua-and-barbuda','australia','austria','bahamas','bahrain','barbados',
        'belgium','brunei','bulgaria','canada','chile','costa-rica','croatia','cyprus','czechia','denmark','estonia',
        'finland','france','germany','greece','guyana','hungary','iceland','ireland','israel','italy','japan','kuwait',
        'latvia','liechtenstein','lithuania','luxembourg','malta','monaco','nauru','netherlands','new-zealand','norway',
        'oman','palau','panama','poland','portugal','qatar','romania','russia','saint-kitts-and-nevis','san-marino',
        'saudi-arabia','seychelles','singapore','slovakia','slovenia','south-korea','spain','sweden','switzerland',
        'trinidad-and-tobago','united-arab-emirates','united-kingdom','united-states','uruguay'])
        then 'Social impact bond'
      when p_deal ~* '(\mSIB\M|social impact bond|social outcomes)' then 'Social impact bond'
      when p_deal ~* '(\mDIB\M|development impact bond)' then 'Development impact bond'
      else 'Impact bond'  -- a developing nation's bond not yet reviewed
    end)
$$;

-- 3. Keep the type, and the first words of the detail, through every import
create or replace function private.keep_indigo_bond_type()
returns trigger language plpgsql set search_path = '' as $$
declare t text;
begin
  if new.source is distinct from 'indigo' then return new; end if;
  t := private.indigo_bond_type(new.source_id, new.nation_slug, new.deal);
  new.instrument := t;
  new.detail := regexp_replace(coalesce(new.detail, ''),
    '^(Development impact bond|Social impact bond|Humanitarian impact bond|Outcome bond|Impact bond)(?= ·|$)', t);
  return new;
end
$$;
drop trigger if exists pn_keep_indigo_bond_type on public.deals;
create trigger pn_keep_indigo_bond_type before insert or update of instrument, detail, deal, nation_slug on public.deals
  for each row when (new.source = 'indigo') execute function private.keep_indigo_bond_type();

update public.deals set instrument = instrument where source = 'indigo';

-- 4. Search: each kind of impact bond finds its own kind; outcome bond stays the wide family
update private.search_synonyms set alts = array['social impact bond', 'development impact bond', 'humanitarian impact bond',
  'environmental impact bond', 'pay for success', 'social outcomes partnership', 'social outcomes contract']
  where term = 'impact bond';
update private.search_synonyms set alts = array['dib', 'humanitarian impact bond'] where term = 'development impact bond';
update private.search_synonyms set alts = array['sib', 'pay for success', 'social outcomes partnership', 'social outcomes contract', 'social benefit bond']
  where term = 'social impact bond';
update private.search_synonyms set alts = array['social impact bond', 'impact bond'] where term = 'pay for success';
update private.search_synonyms set note = 'the wide family: World Bank outcome bonds, and impact bonds of every kind, all pay for results'
  where term = 'outcome bond';
insert into private.search_synonyms (term, alts, note) values
  ('humanitarian impact bond', array['hib', 'humanitarian outcome bond'], null),
  ('hib', array['humanitarian impact bond'], null),
  ('social outcomes partnership', array['social impact bond', 'sib', 'social outcomes contract'], 'the UK government''s name for a social impact bond since 2023')
on conflict (term) do update set alts = excluded.alts, note = excluded.note;
