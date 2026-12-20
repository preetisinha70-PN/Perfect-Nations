-- Search that answers, and answers more (19 Dec 2026).
-- Preeti Sinha, 19 Dec 2026, 8.21 pm New York, on searching "Outcome bond" in Latest news: "try to improve the search so
-- you get the results here. I don't want it to say 0 deals found in latest news or deals. Just say the number of deals
-- found. And keep trying to improve the search algorithm."
--
-- Why Latest news said 0: public.search_deals read every row of public.wire_cards before ranking, and each row of that
-- view cost about 38 ms (public.is_trusted_url, about 7 ms a call, ran five times a row, and public.auto_terms three
-- times), so one search took about 13 seconds. Members are cut off at 8 seconds and visitors at 3, so the app received
-- an error and showed nothing, although the Spekboom outcome bond (23 Apr 2026) is in Latest news.
--
-- 1. public.is_trusted_url gives the same answers, looking the host and its parent domains up in the indexes.
-- 2. public.wire_cards works out the source check and the term sheet once a row (OFFSET 0 on its two laterals).
-- 3. public.search_deals ranks on the plain tables and builds cards only for the deals it returns.
-- 4. A wider query: words corrected when nothing in the record starts with them (private.search_vocab, refreshed each
--    night), nation adjectives read as the nation (Kenyan, Indonesian), plurals, British and American spellings, and
--    the names the same thing goes by (private.search_synonyms: outcome bond, impact bond, pay for success; ADB, Asian
--    Development Bank; préstamo, loan ...). Other names count only as whole phrases, so the results stay close.
-- 5. Latest news: a phrase anywhere, then all the words in the headline, instrument, place, nations, parties or
--    arrangers; and when fewer than six deals answer that way, all the words anywhere, ranked after them (not for a
--    named idea such as outcome bond, which must stay a phrase).
-- 6. public.search_register (Every deal) reads the same wider query, and 'nosource:wire' leaves the wire's own deals out
--    when Latest news shows Every deal's results below its own.
-- 8. private.nice_date reads a date given as a year alone ('2010-00', 96 register deals), which stopped Every deal.
-- 7. public.search_terms(q) gives the app the same names, for the landmark deals. public.log_search keeps the words of
--    searches and how many deals they found (no member, no time of day beyond the date, 90 days), so the searches that
--    find little can be studied and the search improved.

-- 1 ------------------------------------------------------------------------------------------------------------------
create or replace function public.is_trusted_url(u text)
returns boolean
language plpgsql
stable security definer
set search_path to ''
as $function$
-- 19 Dec 2026: same answers as before (the host or a parent domain listed), looked up through the primary keys.
declare
  h text := public.url_host(u);
  parts text[];
  sfx text[];
begin
  if h is null then return false; end if;
  parts := string_to_array(h, '.');
  sfx := array(select array_to_string(parts[i:], '.') from generate_subscripts(parts, 1) i);
  if exists (select 1 from public.blocked_domains b where b.domain = any(sfx)) then return false; end if;
  if exists (select 1 from private.domain_checks c where c.domain = h
             and (c.list_hits <> '[]'::jsonb or coalesce(c.vt_malicious, 0) > 0)) then return false; end if;
  return exists (select 1 from public.trusted_domains t where t.domain = any(sfx))
    or (parts && array['gov', 'gob', 'gouv'] and parts[cardinality(parts)] <> all (array['ir', 'kp', 'ru', 'by']));
end $function$;

-- 2 ------------------------------------------------------------------------------------------------------------------
create or replace view public.wire_cards with (security_invoker = on) as
 select c.id,
    c.published_on,
    c.deal_type,
    c.title,
    c.place,
    c.nations,
    c.region,
    c.capital,
    c.standard,
    c.arrangers,
        case
            when public.is_trusted_url(c.arrangers_source) then c.arrangers_source
            else null::text
        end as arrangers_source,
    c.sovereign,
    c."position",
        case
            when tr.ok then c.source
            else null::text
        end as source,
        case
            when tr.ok then c.url
            else null::text
        end as url,
        case
            when tr.ok then c.parties
            else null::text[]
        end as parties,
        case
            when tr.ok then c.agency
            else null::text
        end as agency,
    a.sheet -> 'terms'::text as terms,
    a.sheet -> 'unstated'::text as unstated,
    a.sheet ->> 'figure'::text as figure,
    public.wire_verified(c.id) as verified
   from public.capital_wire c
     cross join lateral ( select public.is_trusted_url(c.url) as ok offset 0) tr
     cross join lateral ( select public.auto_terms(c.title, c.deal_type, c.nations, c.place, c.region, c.capital, c.standard,
            c.sovereign, c.arrangers, c.published_on) as sheet offset 0) a;

-- 4 ------------------------------------------------------------------------------------------------------------------
-- Letters without accents, for comparing words (the record keeps its accents; see private.search_alts).
create or replace function private.fold(t text)
returns text
language sql
immutable parallel safe
set search_path to ''
as $function$
  select translate(lower(coalesce(t, '')),
    'áàâäãåāăąçćčďéèêëēęěíìîïīñńňóòôöõøōőřšśşťúùûüūůűýÿžźżł',
    'aaaaaaaaacccdeeeeeeeiiiiinnnoooooooorssstuuuuuuuyyzzzl')
$function$;

-- Every word in the record, for correcting a word nothing starts with.
create table if not exists private.search_vocab (word text primary key, n integer not null);
create index if not exists search_vocab_prefix on private.search_vocab (word text_pattern_ops);
create index if not exists search_vocab_trgm on private.search_vocab using gin (word extensions.gin_trgm_ops);

create or replace function private.refresh_search_vocab()
returns integer
language sql
set search_path to ''
as $function$
  with v as (
    select w as word, count(*)::int as n from (
      select regexp_split_to_table(private.fold(doc), '[^a-z0-9]+') w from public.register_search
      union all select regexp_split_to_table(private.fold(doc), '[^a-z0-9]+') from public.deal_search
      union all select regexp_split_to_table(private.fold(name), '[^a-z0-9]+') from public.nations
    ) x where length(w) between 3 and 30 group by w
  ), gone as (
    delete from private.search_vocab s where not exists (select 1 from v where v.word = s.word)
  ), up as (
    insert into private.search_vocab as s (word, n) select word, n from v
    on conflict (word) do update set n = excluded.n where s.n <> excluded.n
  )
  select count(*)::int from v
$function$;

-- The names the same thing goes by. A search for a term also finds each of its alts, as a whole phrase.
-- Terms and alts: lower case, letters and numbers, single spaces (alts may keep accents, as the record writes them).
create table if not exists private.search_synonyms (term text primary key, alts text[] not null, note text);

insert into private.search_synonyms (term, alts, note) values
  -- instruments
  ('outcome bond', array['outcome based bond', 'outcome linked bond', 'impact bond', 'social impact bond', 'development impact bond', 'environmental impact bond', 'humanitarian impact bond', 'pay for success', 'outcomes fund', 'outcome based financing'], 'World Bank outcome bonds and impact bonds both pay for results'),
  ('outcome based bond', array['outcome bond', 'impact bond', 'pay for success'], null),
  ('impact bond', array['outcome bond', 'social impact bond', 'development impact bond', 'environmental impact bond', 'humanitarian impact bond', 'pay for success'], null),
  ('social impact bond', array['sib', 'impact bond', 'pay for success'], null),
  ('sib', array['social impact bond'], null),
  ('development impact bond', array['dib', 'impact bond', 'outcome bond'], null),
  ('dib', array['development impact bond'], null),
  ('pay for success', array['impact bond', 'outcome bond', 'outcome based'], null),
  ('results based financing', array['results based finance', 'results based lending', 'results based loan', 'program for results', 'programme for results', 'pforr', 'output based aid', 'payment by results'], null),
  ('results based finance', array['results based financing', 'results based lending', 'program for results', 'programme for results', 'pforr', 'output based aid'], null),
  ('program for results', array['pforr', 'programme for results', 'results based financing'], null),
  ('pforr', array['program for results', 'programme for results'], null),
  ('green bond', array['climate bond', 'green sukuk', 'bono verde', 'obligation verte', 'green note'], null),
  ('social bond', array['bono social', 'obligation sociale', 'vaccine bond'], null),
  ('sustainability bond', array['sustainable development bond', 'sdg bond', 'bono sostenible', 'obligation durable'], null),
  ('sustainable development bond', array['sustainability bond', 'sdg bond'], null),
  ('sustainability linked bond', array['slb', 'kpi linked bond', 'sdg linked bond'], null),
  ('slb', array['sustainability linked bond'], null),
  ('sustainability linked loan', array['sll'], null),
  ('sll', array['sustainability linked loan'], null),
  ('gss', array['green bond', 'social bond', 'sustainability bond', 'sustainability linked bond', 'blue bond'], 'green, social and sustainability bonds'),
  ('gss bond', array['green bond', 'social bond', 'sustainability bond', 'sustainability linked bond', 'blue bond'], null),
  ('blue bond', array['ocean bond', 'blue economy bond', 'blue loan'], null),
  ('orange bond', array['gender bond', 'gender lens'], null),
  ('gender bond', array['orange bond', 'gender lens'], null),
  ('catastrophe bond', array['cat bond', 'parametric insurance'], null),
  ('cat bond', array['catastrophe bond'], null),
  ('debt swap', array['debt for nature', 'debt for climate', 'debt for education', 'debt for development', 'debt for health', 'debt conversion', 'debt exchange', 'nature swap'], null),
  ('debt for nature', array['debt for nature swap', 'nature swap', 'debt conversion'], null),
  ('blended finance', array['blended capital', 'catalytic capital', 'first loss', 'concessional finance', 'blended'], null),
  ('first loss', array['first loss guarantee', 'junior tranche', 'catalytic capital'], null),
  ('guarantee', array['guaranty', 'garantía', 'garantie', 'credit enhancement'], null),
  ('loan', array['préstamo', 'prestamo', 'prêt', 'empréstimo', 'financiamiento', 'crédito'], null),
  ('prestamo', array['loan', 'préstamo'], null),
  ('bond', array['bono', 'bonos', 'obligation'], null),
  ('bono', array['bond', 'bonos'], null),
  ('sukuk', array['islamic bond', 'islamic finance'], null),
  ('islamic finance', array['sukuk', 'islamic bond', 'sharia'], null),
  ('diaspora bond', array['diaspora'], null),
  ('impact investing', array['impact investment', 'impact investor', 'impact fund', 'impact capital'], null),
  ('impact investment', array['impact investing', 'impact fund'], null),
  ('microfinance', array['microcredit', 'micro finance', 'microloan', 'mfi', 'microlending'], null),
  ('microcredit', array['microfinance', 'microloan'], null),
  ('sme', array['msme', 'small and medium enterprise', 'small business', 'small businesses'], null),
  ('msme', array['sme', 'small and medium enterprise', 'micro small and medium'], null),
  ('ppp', array['public private partnership'], null),
  ('public private partnership', array['ppp'], null),
  ('carbon credit', array['carbon market', 'carbon offset', 'emission reduction', 'emissions reduction', 'redd'], null),
  ('carbon market', array['carbon credit', 'carbon offset', 'emission reduction'], null),
  ('redd', array['reducing emissions from deforestation', 'forest carbon'], null),
  ('token', array['tokenized', 'tokenised', 'tokenization', 'tokenisation', 'blockchain', 'digital bond', 'digital asset'], null),
  ('blockchain', array['token', 'tokenized', 'tokenised', 'digital bond', 'distributed ledger'], null),
  ('digital bond', array['token', 'tokenized', 'blockchain', 'm akiba'], null),
  ('m akiba', array['makiba'], null),
  ('makiba', array['m akiba'], null),
  ('currency hedge', array['fx hedge', 'local currency', 'tcx', 'currency risk'], null),
  ('local currency', array['currency hedge', 'tcx'], null),
  ('clean cooking', array['cookstove', 'clean cookstove', 'cooking'], null),
  ('cookstove', array['clean cooking'], null),
  ('renewable energy', array['renewables', 'solar', 'wind', 'geothermal', 'hydropower', 'clean energy'], null),
  ('clean energy', array['renewable energy', 'renewables', 'solar', 'wind'], null),
  ('solar', array['photovoltaic', 'solar power'], null),
  ('mini grid', array['minigrid', 'mesh grid', 'off grid'], null),
  ('off grid', array['mini grid', 'minigrid', 'mesh grid'], null),
  ('vaccine', array['immunization', 'immunisation', 'vaccination'], null),
  ('immunization', array['vaccine', 'immunisation', 'vaccination'], null),
  ('housing', array['shelter', 'affordable housing', 'vivienda', 'logement'], null),
  ('shelter', array['housing', 'affordable housing'], null),
  ('job', array['jobs', 'employment', 'job creation'], null),
  ('pension', array['pensions', 'retirement'], null),
  ('disaster risk', array['catastrophe bond', 'cat bond', 'parametric insurance', 'cat ddo', 'disaster resilience'], null),
  -- institutions
  ('world bank', array['ibrd', 'ida', 'international bank for reconstruction and development', 'international development association', 'banque mondiale', 'banco mundial'], null),
  ('world bank group', array['world bank', 'ifc', 'miga', 'ibrd', 'ida'], null),
  ('ibrd', array['world bank', 'international bank for reconstruction and development'], null),
  ('ida', array['international development association', 'world bank'], null),
  ('ifc', array['international finance corporation'], null),
  ('international finance corporation', array['ifc'], null),
  ('miga', array['multilateral investment guarantee agency'], null),
  ('adb', array['asian development bank', 'basd'], null),
  ('asian development bank', array['adb'], null),
  ('afdb', array['african development bank', 'banque africaine de développement'], null),
  ('african development bank', array['afdb'], null),
  ('idb', array['inter american development bank', 'iadb', 'idb invest', 'banco interamericano de desarrollo'], null),
  ('iadb', array['inter american development bank', 'idb'], null),
  ('inter american development bank', array['idb', 'iadb', 'banco interamericano de desarrollo'], null),
  ('isdb', array['islamic development bank'], null),
  ('islamic development bank', array['isdb'], null),
  ('eib', array['european investment bank'], null),
  ('european investment bank', array['eib'], null),
  ('ebrd', array['european bank for reconstruction and development'], null),
  ('aiib', array['asian infrastructure investment bank'], null),
  ('ndb', array['new development bank'], null),
  ('caf', array['development bank of latin america', 'corporación andina de fomento'], null),
  ('imf', array['international monetary fund', 'fmi'], null),
  ('international monetary fund', array['imf'], null),
  ('dfc', array['development finance corporation', 'us international development finance corporation'], null),
  ('kfw', array['kreditanstalt für wiederaufbau'], null),
  ('afd', array['agence française de développement', 'french development agency'], null),
  ('jica', array['japan international cooperation agency'], null),
  ('bii', array['british international investment', 'cdc group'], null),
  ('fmo', array['dutch entrepreneurial development bank'], null),
  ('gavi', array['vaccine alliance'], null),
  ('iffim', array['international finance facility for immunisation', 'international finance facility for immunization'], null),
  ('iffed', array['international finance facility for education'], null),
  ('gcf', array['green climate fund'], null),
  ('green climate fund', array['gcf'], null),
  ('gef', array['global environment facility'], null),
  ('cif', array['climate investment funds'], null),
  ('tcx', array['currency exchange fund'], null),
  ('mdb', array['multilateral development bank', 'development bank'], null),
  ('dfi', array['development finance institution'], null),
  -- nations by other names
  ('usa', array['united states'], null),
  ('us', array['united states'], null),
  ('america', array['united states'], null),
  ('american', array['united states'], null),
  ('uk', array['united kingdom'], null),
  ('britain', array['united kingdom'], null),
  ('british', array['united kingdom'], null),
  ('uae', array['united arab emirates'], null),
  ('emirati', array['united arab emirates'], null),
  ('drc', array['dr congo', 'democratic republic of the congo'], null),
  ('ivory coast', array['cote d ivoire', 'côte d’ivoire', 'côte d''ivoire'], null),
  ('ivorian', array['cote d ivoire', 'côte d’ivoire', 'côte d''ivoire'], null),
  ('cote d ivoire', array['côte d’ivoire', 'côte d''ivoire', 'ivory coast'], null),
  ('turkey', array['türkiye', 'turkiye'], null),
  ('turkish', array['türkiye', 'turkiye'], null),
  ('turkiye', array['türkiye', 'turkey'], null),
  ('viet nam', array['vietnam'], null),
  ('burma', array['myanmar'], null),
  ('swaziland', array['eswatini'], null),
  ('cape verde', array['cabo verde'], null),
  ('east timor', array['timor leste'], null),
  ('czech republic', array['czechia'], null),
  ('holland', array['netherlands'], null),
  ('dutch', array['netherlands'], null),
  ('filipino', array['philippines'], null),
  ('chinese', array['china'], null),
  ('swiss', array['switzerland'], null),
  ('thai', array['thailand'], null),
  ('lao', array['laos'], null),
  ('moroccan', array['morocco'], null),
  ('mozambican', array['mozambique'], null),
  ('malagasy', array['madagascar'], null),
  ('togolese', array['togo'], null),
  ('mexican', array['mexico'], null),
  ('argentine', array['argentina'], null),
  ('argentinian', array['argentina'], null),
  ('salvadoran', array['el salvador'], null),
  ('panamanian', array['panama'], null),
  ('sri lankan', array['sri lanka'], null),
  ('ukrainian', array['ukraine'], null),
  ('polish', array['poland'], null),
  ('bosnian', array['bosnia and herzegovina'], null),
  ('greek', array['greece'], null),
  ('congolese', array['congo'], null),
  ('south african', array['south africa'], null),
  ('saudi', array['saudi arabia'], null),
  ('peruvian', array['peru'], null),
  ('canadian', array['canada'], null),
  ('german', array['germany'], null),
  ('french', array['france'], null),
  ('italian', array['italy'], null),
  ('spanish', array['spain'], null),
  ('norwegian', array['norway'], null),
  ('swedish', array['sweden'], null),
  ('danish', array['denmark'], null),
  ('finnish', array['finland'], null),
  ('irish', array['ireland'], null),
  ('portuguese', array['portugal'], null),
  ('belgian', array['belgium'], null)
on conflict (term) do update set alts = excluded.alts, note = excluded.note;

-- The query as Perfect Nations reads it: the words typed (corrected, singular, nation adjectives read as the nation)
-- first, then the other names of what was asked for. The first entry may match word by word; the others only as
-- whole phrases.
create or replace function private.search_alts(q text)
returns text[]
language plpgsql
stable
set search_path to 'extensions', 'pg_temp'
as $function$
declare
  ws text[];
  w text;
  outw text[] := '{}';
  best text;
  sim real;
  nm text;
  base text;
  raw text;
  alts text[];
  used text[] := '{}';
  r record;
  a text;
  u text;
  noise text[] := array['deal', 'deals', 'show', 'find', 'please', 'search', 'list'];
begin
  ws := array(select t from regexp_split_to_table(private.fold(left(coalesce(q, ''), 200)), '[^a-z0-9]+') t where t <> '' limit 8);
  if cardinality(ws) = 0 then return '{}'; end if;
  if exists (select 1 from unnest(ws) t where t <> all (noise)) then
    ws := array(select t from unnest(ws) with ordinality x(t, o) where t <> all (noise) order by o);
  end if;
  foreach w in array ws loop
    -- singular: bonds, swaps, loans (not gss, business, us)
    if length(w) > 3 and w ~ '[^s]s$' and w !~ '(us|is|ss)$' then w := left(w, -1); end if;
    -- a nation adjective reads as the nation: kenyan, indonesian, ghanaian, nepalese, pakistani
    select n into nm from (select private.fold(name) n from public.nations) x
      where x.n !~ ' ' and length(x.n) >= 4 and w <> x.n
        and w ~ ('^' || x.n || '(n|an|ian|nian|ese|i|ean|ien|ienne|ois|ns|ans|ians)$')
      order by length(x.n) desc limit 1;
    if nm is not null then w := nm; nm := null;
    -- a word nothing in the record starts with: the nearest word that is there
    elsif length(w) >= 4 and w !~ '^[0-9]+$'
          and not exists (select 1 from private.search_vocab v where v.word like w || '%') then
      select v.word, similarity(v.word, w) into best, sim from private.search_vocab v
        where v.word % w order by similarity(v.word, w) desc, v.n desc limit 1;
      if best is not null and sim >= 0.45 then w := best; end if;
      best := null;
    end if;
    outw := outw || w;
  end loop;
  base := array_to_string(outw, ' ');
  alts := array[base];
  -- British and American spellings
  if base ~ 'is(e|ed|es|ing|ation|ations)\M' then alts := alts || regexp_replace(base, 'is(e|ed|es|ing|ation|ations)\M', 'iz\1', 'g'); end if;
  if base ~ 'iz(e|ed|es|ing|ation|ations)\M' then alts := alts || regexp_replace(base, 'iz(e|ed|es|ing|ation|ations)\M', 'is\1', 'g'); end if;
  -- the other names, longest term first; a term inside a longer one already used is skipped
  for r in select s.term, s.alts from private.search_synonyms s
           where (' ' || base || ' ') like ('% ' || s.term || ' %') order by length(s.term) desc loop
    if exists (select 1 from unnest(used) x where (' ' || x || ' ') like ('% ' || r.term || ' %')) then continue; end if;
    used := used || r.term;
    foreach u in array r.alts loop
      foreach a in array alts loop
        if (' ' || a || ' ') like ('% ' || r.term || ' %') then
          alts := alts || btrim(replace(' ' || a || ' ', ' ' || r.term || ' ', ' ' || u || ' '));
        end if;
        exit when cardinality(alts) >= 24;
      end loop;
    end loop;
  end loop;
  -- the words as typed, accents kept (the record writes préstamo, Côte d'Ivoire)
  raw := btrim(regexp_replace(lower(left(coalesce(q, ''), 200)), '[^[:alnum:]]+', ' ', 'g'));
  if raw <> '' and raw <> base then alts := alts || raw; end if;
  return array(select x from unnest(alts) with ordinality t(x, o) where x <> '' group by x order by min(o) limit 24);
end $function$;

-- A tsquery for the first alternative word by word (every word, in any order), and for the others as phrases.
create or replace function private.alts_tsquery(alts text[], phrase boolean)
returns tsquery
language plpgsql
immutable
set search_path to ''
as $function$
declare
  i int;
  t tsquery;
  r tsquery;
begin
  for i in 1 .. coalesce(cardinality(alts), 0) loop
    t := case when phrase or i > 1 then coalesce(private.phrase_tsquery(alts[i]), private.prefix_tsquery(alts[i]))
              else private.prefix_tsquery(alts[i]) end;
    if t is not null then r := case when r is null then t else r || t end; end if;
  end loop;
  return r;
end $function$;

-- 3 and 5 -----------------------------------------------------------------------------------------------------------
create or replace function public.search_deals(q text default ''::text, standards text[] default '{}'::text[], regions text[] default '{}'::text[], types text[] default '{}'::text[], capital text default null::text, nation_led boolean default false, q_embedding vector default null::vector, lim integer default 60)
returns table(deal jsonb, score real, how text)
language plpgsql
stable security definer
set search_path to 'extensions', 'pg_temp'
as $function$
-- 19 Dec 2026: ranks on the plain tables and builds the cards (public.wire_cards) only for the deals it returns.
declare
  alts text[] := private.search_alts(q);
  tq tsquery := private.alts_tsquery(alts, false);
  pq tsquery := private.alts_tsquery(alts, true);
  -- a named idea (outcome bond, debt swap) is matched as a phrase only; plain words may also match one by one
  first_alt text := alts[1];
  loose_ok boolean := not exists (select 1 from private.search_synonyms s
    where s.term ~ ' ' and (' ' || first_alt || ' ') like ('% ' || s.term || ' %'));
  top_sim real;
  ids text[];
  scs real[];
  hws text[];
begin
  lim := least(greatest(coalesce(lim, 60), 1), 200);
  if tq is null and q_embedding is null then
    return query select to_jsonb(w), 0::real, 'topics'::text from public.wire_cards w
      where (cardinality(standards) = 0 or w.standard = any(standards)) and (cardinality(regions) = 0 or w.region = any(regions))
        and (cardinality(types) = 0 or w.deal_type = any(types)) and (search_deals.capital is null or w.capital = search_deals.capital)
        and (not nation_led or w.sovereign is true)
      order by w.published_on desc nulls last, w.position limit lim;
    return;
  end if;
  if q_embedding is not null then
    select max(1 - (s.embedding <=> q_embedding)) into top_sim from public.deal_search s where s.embedding is not null;
  end if;
  with base as (
    select c.id, c.published_on, c.position,
      to_tsvector('english', concat_ws(' ', c.title, c.deal_type, c.place, array_to_string(c.nations, ' '),
        array_to_string(c.arrangers, ' '), case when public.is_trusted_url(c.url) then array_to_string(c.parties, ' ') end)) as keys
    from public.capital_wire c
    where (cardinality(standards) = 0 or c.standard = any(standards)) and (cardinality(regions) = 0 or c.region = any(regions))
      and (cardinality(types) = 0 or c.deal_type = any(types)) and (search_deals.capital is null or c.capital = search_deals.capital)
      and (not nation_led or c.sovereign is true)
  ), m as (
    select b.id, b.published_on,
      case when pq is not null and s.fts @@ pq then 3 when b.keys @@ tq then 2 else 1 end as tier,
      ts_rank_cd(s.fts, coalesce(pq, tq)) as r
    from base b join public.deal_search s on s.wire_id = b.id
    where tq is not null and (s.fts @@ tq or b.keys @@ tq)
  ), kw as (
    select m.id, row_number() over (order by m.tier desc, m.r desc, m.published_on desc) as rk
    from m where m.tier >= 2 or (loose_ok and (select count(*) from m m2 where m2.tier >= 2) < 6)
  ), sem_all as (
    select b.id, (1 - (s.embedding <=> q_embedding))::real as sim
    from base b join public.deal_search s on s.wire_id = b.id
    where q_embedding is not null and s.embedding is not null
  ), sem as (
    select x.id, x.sim, row_number() over (order by x.sim desc) as rk from sem_all x
    where x.sim >= greatest(0.85, coalesce(top_sim, 1) - case when exists (select 1 from kw) then 0.015 else 0.03 end)
  ), fused as (
    select coalesce(kw.id, sem.id) as id,
      case when kw.id is not null then (1 + 1.0 / (10 + kw.rk) + coalesce(1.0 / (10 + sem.rk), 0))::real else sem.sim end as sc,
      case when kw.id is not null and sem.id is not null then 'words and meaning' when kw.id is not null then 'words' else 'meaning' end as hw,
      kw.id is null and sem.rk > 12 as drop_it
    from kw full join sem on sem.id = kw.id
  ), top as (
    select f.id, f.sc, f.hw from fused f join base b on b.id = f.id
    where not coalesce(f.drop_it, false)
    order by f.sc desc, b.published_on desc limit lim
  )
  select array_agg(top.id order by top.sc desc), array_agg(top.sc order by top.sc desc), array_agg(top.hw order by top.sc desc)
    into ids, scs, hws from top;
  if ids is null then return; end if;
  return query
    select c.j, x.sc, x.hw
    from unnest(ids, scs, hws) with ordinality as x(id, sc, hw, o)
    cross join lateral (select to_jsonb(w) as j from public.wire_cards w where w.id = x.id limit 1) c
    order by x.o;
end $function$;

-- 6 ------------------------------------------------------------------------------------------------------------------
create or replace function public.search_register(q text default ''::text, standards text[] default '{}'::text[], regions text[] default '{}'::text[], nation text default null::text, q_embedding vector default null::vector, lim integer default 30, off integer default 0)
returns table(deal jsonb, score real, how text, total bigint)
language plpgsql
stable security definer
set search_path to 'extensions', 'pg_temp'
as $function$
-- 19 Dec 2026: every deal carries its term sheet ("sheet"); "url" only when the source is trusted ("url_held" when a news
-- report is held on file instead). The wider query of private.search_alts; 'nosource:x' leaves a source out; the page of
-- deals is chosen first and only its rows are built.
declare
  alts text[] := private.search_alts(q);
  tq tsquery := private.alts_tsquery(alts, false);
  pq tsquery := private.alts_tsquery(alts, true);
  -- ranked on the words typed; the other names only widen what is found (ranking on every phrase took seconds)
  tq1 tsquery := private.prefix_tsquery(alts[1]);
  pq1 tsquery := private.phrase_tsquery(alts[1]);
  top_sim real; full_access boolean := private.sees_register();
  rg text[] := array(select r from unnest(coalesce(search_register.regions, '{}')) r where position(':' in r) = 0);
  caps text[] := array(select substr(r, 9) from unnest(coalesce(search_register.regions, '{}')) r where r like 'capital:%');
  srcs text[] := array(select substr(r, 8) from unnest(coalesce(search_register.regions, '{}')) r where r like 'source:%');
  nosrcs text[] := array(select substr(r, 10) from unnest(coalesce(search_register.regions, '{}')) r where r like 'nosource:%');
  scopes text[] := array(select substr(r, 7) from unnest(coalesce(search_register.regions, '{}')) r where r like 'scope:%');
begin
  lim := least(greatest(coalesce(lim, 30), 1), 100); off := greatest(coalesce(off, 0), 0);
  if tq is null and q_embedding is null then
    return query select (to_jsonb(d) - 'search') || jsonb_build_object('nation', coalesce(nt.name, private.scope_label(d.scope, d.region)), 'region', coalesce(nt.region, d.region),
        'url', case when public.is_trusted_url(d.url) then d.url end, 'url_held', d.url is not null and not public.is_trusted_url(d.url),
        'sheet', public.register_terms(d, coalesce(nt.name, private.scope_label(d.scope, d.region)))), 0::real, 'list'::text, count(*) over ()
    from public.deals d left join public.nations nt on nt.slug = d.nation_slug
    where d.same_as is null and (full_access or d.is_preview)
      and (cardinality(search_register.standards) = 0 or d.standards && search_register.standards)
      and (cardinality(rg) = 0 or coalesce(nt.region, d.region) = any(rg))
      and (cardinality(caps) = 0 or private.deal_capital(d) = any(caps))
      and (cardinality(srcs) = 0 or d.source = any(srcs)) and (cardinality(nosrcs) = 0 or d.source <> all(nosrcs))
      and (cardinality(scopes) = 0 or d.scope = any(scopes))
      and (search_register.nation is null or d.nation_slug = search_register.nation or d.scope = search_register.nation)
    order by d.year desc nulls last, d.month desc nulls last, d.register_position limit lim offset off;
    return;
  end if;
  if q_embedding is not null then select max(1 - (s.embedding <=> q_embedding)) into top_sim from public.register_search s where s.embedding is not null; end if;
  return query with base as (
    select d.id, d.year, d.month, coalesce(nt.name, private.scope_label(d.scope, d.region)) as nation_name, coalesce(nt.region, d.region) as nation_region from public.deals d left join public.nations nt on nt.slug = d.nation_slug
    where d.same_as is null and (full_access or d.is_preview)
      and (cardinality(search_register.standards) = 0 or d.standards && search_register.standards)
      and (cardinality(rg) = 0 or coalesce(nt.region, d.region) = any(rg))
      and (cardinality(caps) = 0 or private.deal_capital(d) = any(caps))
      and (cardinality(srcs) = 0 or d.source = any(srcs)) and (cardinality(nosrcs) = 0 or d.source <> all(nosrcs))
      and (cardinality(scopes) = 0 or d.scope = any(scopes))
      and (search_register.nation is null or d.nation_slug = search_register.nation or d.scope = search_register.nation)
  ), kw as (
    select b.id, row_number() over (order by (pq1 is not null and s.fts @@ pq1) desc, (tq1 is not null and s.fts @@ tq1) desc, coalesce(ts_rank(s.fts, tq1), 0) desc, b.year desc nulls last, b.month desc nulls last) rk
    from base b join public.register_search s on s.deal_id = b.id where tq is not null and s.fts @@ tq
  ), sem_all as (
    select b.id, (1 - (s.embedding <=> q_embedding))::real sim from base b join public.register_search s on s.deal_id = b.id where q_embedding is not null and s.embedding is not null
  ), sem as (
    select x.id, x.sim, row_number() over (order by x.sim desc) rk from sem_all x
    where x.sim >= greatest(0.85, coalesce(top_sim, 1) - case when exists (select 1 from kw) then 0.015 else 0.03 end)
  ), fused as (
    select coalesce(kw.id, sem.id) id,
      case when kw.id is not null then (1 + 1.0 / (10 + kw.rk) + coalesce(1.0 / (10 + sem.rk), 0))::real else sem.sim end sc,
      case when kw.id is not null and sem.id is not null then 'words and meaning' when kw.id is not null then 'words' else 'meaning' end hw,
      kw.id is null and sem.rk > 12 drop_it
    from kw full join sem on sem.id = kw.id
  ), kept as (select * from fused where not coalesce(drop_it, false)
  ), page as (
    select f.id, f.sc, f.hw, count(*) over () as n, b.year, b.month, b.nation_name, b.nation_region
    from kept f join base b on b.id = f.id
    order by f.sc desc, b.year desc nulls last, b.month desc nulls last limit lim offset off
  )
  select (to_jsonb(d) - 'search') || jsonb_build_object('nation', p.nation_name, 'region', p.nation_region,
      'url', case when public.is_trusted_url(d.url) then d.url end, 'url_held', d.url is not null and not public.is_trusted_url(d.url),
      'sheet', public.register_terms(d, p.nation_name)), p.sc, p.hw, p.n
  from page p join public.deals d on d.id = p.id
  order by p.sc desc, p.year desc nulls last, p.month desc nulls last;
end $function$;

-- 8 ------------------------------------------------------------------------------------------------------------------
-- 96 register deals are dated by year alone, written '2010-00'. private.nice_date turned that into the date 2010-00-01,
-- which does not exist, and the error stopped the whole Every deal search whenever one of them was on the page.
create or replace function private.nice_date(t text)
returns text
language plpgsql
immutable
set search_path to ''
as $function$
begin
  if t is null or btrim(t) = '' then return null; end if;
  if t ~ '^\d{4}-00(-00)?$' then return left(t, 4); end if;
  if t ~ '^\d{4}-\d{2}-00$' then t := left(t, 7); end if;
  begin
    if t ~ '^\d{4}-\d{2}-\d{2}$' then return to_char(t::date, 'FMDD FMMonth YYYY'); end if;
    if t ~ '^\d{4}-\d{2}$' then return to_char((t || '-01')::date, 'FMMonth YYYY'); end if;
  exception when others then return t;
  end;
  return t;
end $function$;

-- 7 ------------------------------------------------------------------------------------------------------------------
create or replace function public.search_terms(q text)
returns text[]
language sql
stable security definer
set search_path to ''
as $function$
  select private.search_alts(q)
$function$;
grant execute on function public.search_terms(text) to anon, authenticated;

create table if not exists private.search_log (
  q text not null,
  lang text,
  n_news integer,
  n_all integer,
  on_day date not null default current_date
);
create index if not exists search_log_day on private.search_log (on_day);

create or replace function public.log_search(q text, lang text default 'en', n_news integer default null, n_all integer default null)
returns void
language sql
volatile security definer
set search_path to ''
as $function$
  delete from private.search_log where on_day < current_date - 90;
  insert into private.search_log (q, lang, n_news, n_all)
  select left(btrim(q), 120), left(coalesce(lang, 'en'), 5), greatest(n_news, 0), greatest(n_all, 0)
  where length(btrim(coalesce(q, ''))) between 3 and 120
    and (select count(*) from private.search_log l where l.on_day = current_date) < 5000;
$function$;
revoke all on function public.log_search(text, text, integer, integer) from public;
grant execute on function public.log_search(text, text, integer, integer) to anon, authenticated;

-- 9 ------------------------------------------------------------------------------------------------------------------
-- Each deal once (her words in a second chat, 8.30 pm: "So all search results, it should say found 111 deals"). A news
-- item the copy from GitHub attached to a register or FinDev deal (the DQD loan, the Absa cocoa facility in Ghana) is
-- both a Latest news deal and a row of Every deal, so the search showed it twice and counted it twice (Findev 112). This
-- returns the Every deal rows, under the same filters and the same wider query as public.search_register, that are the
-- news deals shown; the app leaves them out of the Every deal part and out of the count. Replaces the two-argument
-- version applied earlier the same evening (file 20261219_30_pn_register_overlap.sql), which nothing calls.
drop function if exists public.register_overlap(text, text[]);
create or replace function public.register_overlap(q text, wire_ids text[], standards text[] default '{}'::text[], regions text[] default '{}'::text[], nation text default null::text)
returns text[]
language plpgsql
stable security definer
set search_path to 'extensions', 'pg_temp'
as $function$
declare
  tq tsquery := private.alts_tsquery(private.search_alts(q), false);
  full_access boolean := private.sees_register();
  rg text[] := array(select r from unnest(coalesce(register_overlap.regions, '{}')) r where position(':' in r) = 0);
  caps text[] := array(select substr(r, 9) from unnest(coalesce(register_overlap.regions, '{}')) r where r like 'capital:%');
  srcs text[] := array(select substr(r, 8) from unnest(coalesce(register_overlap.regions, '{}')) r where r like 'source:%');
  nosrcs text[] := array(select substr(r, 10) from unnest(coalesce(register_overlap.regions, '{}')) r where r like 'nosource:%');
  scopes text[] := array(select substr(r, 7) from unnest(coalesce(register_overlap.regions, '{}')) r where r like 'scope:%');
  ids text[] := array(select distinct w from unnest(coalesce(wire_ids, '{}'::text[])) w where w is not null limit 500);
begin
  if tq is null or cardinality(ids) = 0 then return '{}'::text[]; end if;
  return coalesce((
    select array_agg(distinct d.id)
    from public.deals x
    join public.deals d on d.id = coalesce(x.same_as, x.id)
    left join public.nations nt on nt.slug = d.nation_slug
    join public.register_search s on s.deal_id = d.id
    where (x.id = any(array(select 'wire:' || i from unnest(ids) i)) or (x.wire->>'id') = any(ids))
      and d.same_as is null and (full_access or d.is_preview)
      and (cardinality(register_overlap.standards) = 0 or d.standards && register_overlap.standards)
      and (cardinality(rg) = 0 or coalesce(nt.region, d.region) = any(rg))
      and (cardinality(caps) = 0 or private.deal_capital(d) = any(caps))
      and (cardinality(srcs) = 0 or d.source = any(srcs)) and (cardinality(nosrcs) = 0 or d.source <> all(nosrcs))
      and (cardinality(scopes) = 0 or d.scope = any(scopes))
      and (register_overlap.nation is null or d.nation_slug = register_overlap.nation or d.scope = register_overlap.nation)
      and s.fts @@ tq
  ), '{}'::text[]);
end $function$;
revoke all on function public.register_overlap(text, text[], text[], text[], text) from public;
grant execute on function public.register_overlap(text, text[], text[], text[], text) to anon, authenticated;

-- the record's words, now and each night
select private.refresh_search_vocab();
select cron.schedule('pn-search-vocab', '47 8 * * *', 'select private.refresh_search_vocab()');
