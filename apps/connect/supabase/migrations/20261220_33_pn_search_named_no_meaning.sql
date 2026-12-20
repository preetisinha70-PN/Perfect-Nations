-- A named instrument brings no deal found by meaning alone (20 Dec 2026, about 12 am New York).
-- Preeti Sinha, President and CEO, 19 Dec 2026, 10.56 pm: "Yrs" to tightening the meaning search for instrument names,
-- after "Development impact bond" in Latest news showed its three landmark deals and then four news deals found by meaning
-- that are not impact bonds (Outrigger Impact Fund, an ADB biodiversity bond, a Sri Lanka SME loan, India's UPLIFT guarantee).
-- A search is a named idea when it holds a phrase of private.search_synonyms (search_deals already calls the opposite
-- loose_ok). For a named idea, only the deals its words or other names find are kept; deals found by both words and
-- meaning keep their rank. Plain searches (a nation, a word, an idea not on the list) are unchanged.

CREATE OR REPLACE FUNCTION public.search_deals(q text DEFAULT ''::text, standards text[] DEFAULT '{}'::text[], regions text[] DEFAULT '{}'::text[], types text[] DEFAULT '{}'::text[], capital text DEFAULT NULL::text, nation_led boolean DEFAULT false, q_embedding vector DEFAULT NULL::vector, lim integer DEFAULT 60)
 RETURNS TABLE(deal jsonb, score real, how text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'extensions', 'pg_temp'
AS $function$
-- 19 Dec 2026: ranks on the plain tables and builds the cards (public.wire_cards) only for the deals it returns.
-- 20 Dec 2026: a named idea (development impact bond, outcome bond) brings no deal found by meaning alone; its words
-- and other names decide (Preeti Sinha, President and CEO, 19 Dec 2026, after a review of the bond types).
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
      kw.id is null and (sem.rk > 12 or not loose_ok) as drop_it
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

CREATE OR REPLACE FUNCTION public.search_register(q text DEFAULT ''::text, standards text[] DEFAULT '{}'::text[], regions text[] DEFAULT '{}'::text[], nation text DEFAULT NULL::text, q_embedding vector DEFAULT NULL::vector, lim integer DEFAULT 30, off integer DEFAULT 0)
 RETURNS TABLE(deal jsonb, score real, how text, total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'extensions', 'pg_temp'
AS $function$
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
  -- 20 Dec 2026: a named idea (a search holding a phrase of private.search_synonyms, such as development impact bond)
  -- brings no deal found by meaning alone, as in public.search_deals
  first_alt text := alts[1];
  named boolean := exists (select 1 from private.search_synonyms s
    where s.term ~ ' ' and (' ' || first_alt || ' ') like ('% ' || s.term || ' %'));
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
      kw.id is null and (sem.rk > 12 or named) drop_it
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
