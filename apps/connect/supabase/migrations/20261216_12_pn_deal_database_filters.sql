-- The deal database (16 Dec 2026): Every deal gains two filters, carried in the regions list so that the signatures
-- (and the pn-search Edge Function) stay as they are: 'capital:private' or 'capital:public', and 'source:register',
-- 'source:ifc', 'source:dfc'. A register deal counts as private capital when its funder type is private or impact.
create or replace function private.deal_capital(d public.deals)
returns text language sql immutable set search_path to '' as $$
  select coalesce(d.capital, case when d.funder_type in ('private', 'impact') then 'private' else 'public' end)
$$;

create or replace function public.search_register(q text DEFAULT ''::text, standards text[] DEFAULT '{}'::text[], regions text[] DEFAULT '{}'::text[], nation text DEFAULT NULL::text, q_embedding vector DEFAULT NULL::vector, lim integer DEFAULT 30, off integer DEFAULT 0)
 RETURNS TABLE(deal jsonb, score real, how text, total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'extensions', 'pg_temp'
AS $function$
declare tq tsquery := private.prefix_tsquery(q); pq tsquery := private.phrase_tsquery(q); top_sim real; full_access boolean := private.sees_register();
  rg text[] := array(select r from unnest(coalesce(search_register.regions, '{}')) r where position(':' in r) = 0);
  caps text[] := array(select substr(r, 9) from unnest(coalesce(search_register.regions, '{}')) r where r like 'capital:%');
  srcs text[] := array(select substr(r, 8) from unnest(coalesce(search_register.regions, '{}')) r where r like 'source:%');
begin
  lim := least(greatest(coalesce(lim, 30), 1), 100); off := greatest(coalesce(off, 0), 0);
  if tq is null and q_embedding is null then
    return query select (to_jsonb(d) - 'search') || jsonb_build_object('nation', nt.name, 'region', nt.region), 0::real, 'list'::text, count(*) over ()
    from public.deals d left join public.nations nt on nt.slug = d.nation_slug
    where (full_access or d.is_preview)
      and (cardinality(search_register.standards) = 0 or d.standards && search_register.standards)
      and (cardinality(rg) = 0 or nt.region = any(rg))
      and (cardinality(caps) = 0 or private.deal_capital(d) = any(caps))
      and (cardinality(srcs) = 0 or d.source = any(srcs))
      and (search_register.nation is null or d.nation_slug = search_register.nation)
    order by d.year desc nulls last, d.month desc nulls last, d.register_position limit lim offset off;
    return;
  end if;
  if q_embedding is not null then select max(1 - (s.embedding <=> q_embedding)) into top_sim from public.register_search s where s.embedding is not null; end if;
  return query with base as (
    select d.*, nt.name as nation_name, nt.region as nation_region from public.deals d left join public.nations nt on nt.slug = d.nation_slug
    where (full_access or d.is_preview)
      and (cardinality(search_register.standards) = 0 or d.standards && search_register.standards)
      and (cardinality(rg) = 0 or nt.region = any(rg))
      and (cardinality(caps) = 0 or private.deal_capital(d) = any(caps))
      and (cardinality(srcs) = 0 or d.source = any(srcs))
      and (search_register.nation is null or d.nation_slug = search_register.nation)
  ), kw as (
    select b.id, row_number() over (order by (pq is not null and s.fts @@ pq) desc, ts_rank(s.fts, tq) desc, b.year desc nulls last, b.month desc nulls last) rk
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
  ), kept as (select * from fused where not coalesce(drop_it, false))
  select (to_jsonb(b) - 'search' - 'nation_name' - 'nation_region') || jsonb_build_object('nation', b.nation_name, 'region', b.nation_region), f.sc, f.hw, count(*) over ()
  from kept f join base b on b.id = f.id order by f.sc desc, b.year desc nulls last, b.month desc nulls last limit lim offset off;
end $function$;

create or replace function public.export_register(q text DEFAULT ''::text, standards text[] DEFAULT '{}'::text[], regions text[] DEFAULT '{}'::text[], nation text DEFAULT NULL::text)
 RETURNS TABLE(nation_name text, deal text, amount text, status text, date_text text, funders text, standards_list text, detail text, url text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare tq tsquery := private.prefix_tsquery(q);
  rg text[] := array(select r from unnest(coalesce(export_register.regions, '{}')) r where position(':' in r) = 0);
  caps text[] := array(select substr(r, 9) from unnest(coalesce(export_register.regions, '{}')) r where r like 'capital:%');
  srcs text[] := array(select substr(r, 8) from unnest(coalesce(export_register.regions, '{}')) r where r like 'source:%');
begin
  if not private.me_is_co_designer() then raise exception 'Downloads are for Co-Designers'; end if;
  return query
  select nt.name, d.deal, d.amount, d.status, d.date_text, array_to_string(d.funders, '; '), array_to_string(d.standards, '; '), d.detail, d.url
  from public.deals d
  left join public.nations nt on nt.slug = d.nation_slug
  left join public.register_search s on s.deal_id = d.id
  where (cardinality(export_register.standards) = 0 or d.standards && export_register.standards)
    and (cardinality(rg) = 0 or nt.region = any(rg))
    and (cardinality(caps) = 0 or private.deal_capital(d) = any(caps))
    and (cardinality(srcs) = 0 or d.source = any(srcs))
    and (export_register.nation is null or d.nation_slug = export_register.nation)
    and (tq is null or s.fts @@ tq)
  order by d.year desc nulls last, d.month desc nulls last, nt.name, d.register_position
  limit 5000;
end $function$;

-- Counts for the Every deal filters.
create or replace function public.register_sources()
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'sources', (select jsonb_object_agg(source, n) from (select source, count(*) n from public.deals group by source) s),
    'private', (select count(*) from public.deals d where private.deal_capital(d) = 'private'),
    'public', (select count(*) from public.deals d where private.deal_capital(d) = 'public'))
$$;
grant execute on function public.register_sources() to anon, authenticated;
