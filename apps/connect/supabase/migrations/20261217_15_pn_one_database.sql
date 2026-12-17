-- One deal database, step 2 (17 Dec 2026). Preeti Sinha, President and CEO: "I want only one database from which
-- even the state of nations pulls ... a category called regional or global in addition to the nations".
-- Applied to the Supabase project as six migrations (one_database_*). The sync_wire and the counts below are the
-- first versions; the changes after them are described at the end (the live functions hold all of them).

-- 20261217210258 one_database_scope_and_wire_columns
alter table public.deals
  add column if not exists scope text not null default 'nation',
  add column if not exists region text,
  add column if not exists wire jsonb,
  add column if not exists wire_on date;
alter table public.deals alter column nation_slug drop not null;
alter table public.deals drop constraint if exists deals_scope_check;
alter table public.deals add constraint deals_scope_check check (scope in ('nation', 'regional', 'global'));
alter table public.deals drop constraint if exists deals_scope_nation_check;
alter table public.deals add constraint deals_scope_nation_check check ((scope = 'nation') = (nation_slug is not null));
alter table public.deals drop constraint if exists deals_region_check;
alter table public.deals add constraint deals_region_check
  check (region is null or region in ('africa', 'americas', 'asia', 'europe', 'middle-east', 'oceania'));
create index if not exists deals_wire_idx on public.deals (wire_on desc) where wire is not null;
create index if not exists deals_scope_idx on public.deals (scope) where scope <> 'nation';

create table if not exists private.nation_aliases (alias text primary key, slug text not null references public.nations(slug) on update cascade);
insert into private.nation_aliases (alias, slug) values
  ('Cote d Ivoire', 'cote-divoire'), ('Ivory Coast', 'cote-divoire'), ('The Bahamas', 'bahamas'),
  ('Kyrgyz Republic', 'kyrgyzstan'), ('The Gambia', 'gambia'), ('Democratic Republic of the Congo', 'dr-congo'),
  ('Republic of Korea', 'south-korea'), ('Korea', 'south-korea')
on conflict (alias) do nothing;

create or replace function private.name_key(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(lower(translate(coalesce(t, ''),
    'ÀÁÂÃÄÅàáâãäåÇçÈÉÊËèéêëÌÍÎÏìíîïÑñÒÓÔÕÖòóôõöÙÚÛÜùúûüÝýÿ’''',
    'AAAAAAaaaaaaCcEEEEeeeeIIIIiiiiNnOOOOOoooooUUUUuuuuYyy  ')), '^the ', ''), '[^a-z]', '', 'g')
$$;
create or replace function private.nation_slug_of(nm text) returns text language sql stable set search_path = '' as $$
  select coalesce(
    (select n.slug from public.nations n where n.name = nm limit 1),
    (select a.slug from private.nation_aliases a where a.alias = nm),
    (select n.slug from public.nations n where private.name_key(n.name) = private.name_key(nm) limit 1))
$$;
create or replace function private.region_key(r text) returns text language sql immutable set search_path = '' as $$
  select case lower(coalesce(r, ''))
    when 'africa' then 'africa' when 'americas' then 'americas' when 'asia-pacific' then 'asia' when 'asia' then 'asia'
    when 'europe' then 'europe' when 'middle east' then 'middle-east' when 'middle-east' then 'middle-east'
    when 'oceania' then 'oceania' end
$$;
create or replace function private.scope_label(scope text, region text) returns text language sql immutable set search_path = '' as $$
  select case scope when 'regional' then 'Regional' || coalesce(' · ' || initcap(replace(region, '-', ' ')), '')
                    when 'global' then 'Global' end
$$;
create or replace function private.url_key(u text) returns text language sql immutable set search_path = '' as $$
  select nullif(lower(regexp_replace(regexp_replace(split_part(coalesce(u, ''), '?', 1), '^https?://(www\.)?', ''), '/+$', '')), '')
$$;
create or replace function private.wire_funder_type(src text, title text, cap text, sov boolean) returns text
language sql immutable set search_path = '' as $$
  select case
    when coalesce(sov, false) then 'govt'
    when concat_ws(' ', src, title) ~* '\m(IMF|International Monetary Fund|World Bank|IBRD|IDA|ADB|Asian Development Bank|AfDB|African Development Bank|IDB|Inter-American|BID|EIB|European Investment Bank|EBRD|AIIB|IsDB|Islamic Development Bank|New Development Bank|CAF|Green Climate Fund|GCF|IFC|MIGA|Nordic Development Fund|NDF|CEB|Afreximbank|TDB)\M' then 'multi'
    when concat_ws(' ', src, title) ~* '\m(FMO|Proparco|AFD|BII|British International Investment|DFC|KfW|DEG|JICA|JBIC|Norfund|Swedfund|Finnfund|IFU|Impact Fund Denmark|OeEB|FinDev Canada|BIO|Sida|USAID|FCDO)\M' then 'bilat'
    when cap = 'private' then 'private'
    else 'govt' end
$$;

-- 20261217210519 one_database_wire_on_deals
-- The Perfect Nations Wire is now a mark on deals in public.deals (one database). The file
-- data/state-of-nations.json stays the Correspondent's input, like the registers are the Nation Stewards' input:
-- each wire entry is matched to the deal already in the database (same address, or same nation, year and month
-- with a closely similar description) and marked on it; an entry with no match becomes a deal of its own (source
-- 'wire'). public.capital_wire is then rebuilt from the marked deals, for the app.
create or replace function private.sync_wire() returns jsonb
language plpgsql set search_path to '' as $function$
declare j jsonb; n_match int; n_new int; n_gone int; n_unmark int;
begin
  j := private.fetch_json('data/state-of-nations.json');
  if j is null or jsonb_typeof(j->'wire') is distinct from 'array' or jsonb_array_length(j->'wire') < 50 then
    return jsonb_build_object('wire', 'skipped: data/state-of-nations.json was not read whole');
  end if;
  drop table if exists pg_temp.pn_w;
  create temp table pn_w on commit drop as
  select md5(concat_ws('|', x->>'url', x->>'title')) as wid, x as entry, o::int as pos,
         private.try_date(x->>'date') as d,
         array(select jsonb_array_elements_text(case when jsonb_typeof(x->'nations') = 'array' then x->'nations' else '[]' end)) as nations,
         private.region_key(x->>'region') as region,
         null::text as slug, null::text as scope, null::text as match
  from jsonb_array_elements(j->'wire') with ordinality t(x, o)
  where coalesce(x->>'title', '') <> '' and coalesce(x->>'url', '') <> '';
  delete from pn_w a using pn_w b where a.wid = b.wid and a.pos > b.pos;

  update pn_w set slug = private.nation_slug_of(nations[1]) where cardinality(nations) = 1;
  -- several nations, or none: one region when the entry gives it, or when every nation named is in the same region
  update pn_w w set region = coalesce(w.region, (
      select min(n.region) from public.nations n
      where n.slug in (select private.nation_slug_of(x) from unnest(w.nations) x)
      having count(distinct n.region) = 1))
  where w.slug is null;
  update pn_w set scope = case when slug is not null then 'nation' when region is not null then 'regional' else 'global' end;

  -- 1. the same address
  update pn_w w set match = (
    select d.id from public.deals d
    where d.source <> 'wire' and d.same_as is null and private.url_key(d.url) = private.url_key(w.entry->>'url')
      and (w.slug is null or d.nation_slug = w.slug)
    order by (d.source = 'register') desc, d.position nulls last limit 1);
  -- 2. the same nation, year and month (within two), and a closely similar description
  update pn_w w set match = (
    select d.id from public.deals d
    where d.source <> 'wire' and d.same_as is null and d.nation_slug = w.slug and w.d is not null
      and d.year = extract(year from w.d)::int
      and abs(coalesce(d.month, extract(month from w.d)::int) - extract(month from w.d)::int) <= 2
      and extensions.similarity(lower(w.entry->>'title'), lower(coalesce(d.deal, '') || ' ' || coalesce(d.detail, ''))) >= 0.3
    order by extensions.similarity(lower(w.entry->>'title'), lower(coalesce(d.deal, '') || ' ' || coalesce(d.detail, ''))) desc
    limit 1)
  where w.match is null and w.slug is not null;
  -- a deal carries one wire entry: the first one in the file keeps the match
  update pn_w a set match = null from pn_w b where a.match = b.match and a.pos > b.pos;

  update public.deals d set wire = null, wire_on = null
  where d.wire is not null and d.source <> 'wire' and not exists (select 1 from pn_w w where w.match = d.id);
  get diagnostics n_unmark = row_count;
  update public.deals d set wire = w.entry || jsonb_build_object('id', w.wid, 'pos', w.pos), wire_on = w.d
  from pn_w w where w.match = d.id
    and (d.wire is distinct from w.entry || jsonb_build_object('id', w.wid, 'pos', w.pos) or d.wire_on is distinct from w.d);
  select count(*) into n_match from pn_w where match is not null;

  delete from public.deals d where d.source = 'wire'
    and not exists (select 1 from pn_w w where w.match is null and d.id = 'wire:' || w.wid);
  get diagnostics n_gone = row_count;
  insert into public.deals as t (id, nation_slug, scope, region, deal, detail, has_amount, funder_type, date_text, year, month,
    standards, standards_sector, funders, named_parties, url, position, is_preview, source, source_id, capital, instrument,
    wire, wire_on, first_seen, synced_at)
  select 'wire:' || w.wid, w.slug, w.scope, case when w.scope = 'nation' then null else w.region end,
    w.entry->>'title',
    concat_ws(' · ', nullif(w.entry->>'type', ''), nullif(w.entry->>'where', ''), nullif(w.entry->>'source', '')),
    false,
    private.wire_funder_type(w.entry->>'source', w.entry->>'title', w.entry->>'capital', (w.entry->>'sovereign')::boolean),
    w.entry->>'date', extract(year from w.d)::int, extract(month from w.d)::int,
    case when coalesce(w.entry->>'standard', '') <> '' then array[w.entry->>'standard'] else '{}' end,
    case when coalesce(w.entry->>'standard', '') <> '' then array[w.entry->>'standard'] else '{}' end,
    '{}',
    array(select jsonb_array_elements_text(case when jsonb_typeof(w.entry->'arrangers') = 'array' then w.entry->'arrangers' else '[]' end)),
    w.entry->>'url', 900000 + w.pos, false, 'wire', w.wid,
    case when w.entry->>'capital' in ('public', 'private') then w.entry->>'capital' end,
    nullif(w.entry->>'type', ''),
    w.entry || jsonb_build_object('id', w.wid, 'pos', w.pos), w.d, now(), now()
  from pn_w w where w.match is null
  on conflict (id) do update set
    nation_slug = excluded.nation_slug, scope = excluded.scope, region = excluded.region, deal = excluded.deal,
    detail = excluded.detail, funder_type = excluded.funder_type, date_text = excluded.date_text, year = excluded.year,
    month = excluded.month, standards_sector = excluded.standards_sector, named_parties = excluded.named_parties,
    url = excluded.url, position = excluded.position, capital = excluded.capital, instrument = excluded.instrument,
    wire = excluded.wire, wire_on = excluded.wire_on, synced_at = now()
  where t.wire is distinct from excluded.wire or t.nation_slug is distinct from excluded.nation_slug
     or t.scope is distinct from excluded.scope or t.region is distinct from excluded.region;
  select count(*) into n_new from pn_w where match is null;

  -- the app's wire, rebuilt from the database
  delete from public.capital_wire;
  insert into public.capital_wire (id, published_on, source, deal_type, title, url, parties, agency, place, nations, region,
    capital, standard, arrangers, arrangers_source, sovereign, position)
  select x->>'id', private.try_date(x->>'date'), x->>'source', x->>'type', x->>'title', x->>'url',
         array(select jsonb_array_elements_text(case when jsonb_typeof(x->'by') = 'array' then x->'by' else '[]' end)),
         nullif(x->>'agency', ''), x->>'where',
         array(select jsonb_array_elements_text(case when jsonb_typeof(x->'nations') = 'array' then x->'nations' else '[]' end)),
         nullif(x->>'region', ''), x->>'capital', nullif(x->>'standard', ''),
         array(select jsonb_array_elements_text(case when jsonb_typeof(x->'arrangers') = 'array' then x->'arrangers' else '[]' end)),
         nullif(x->>'arrangers_source', ''), (x->>'sovereign')::boolean, (x->>'pos')::int
  from (select d.wire as x from public.deals d where d.wire is not null) q
  on conflict do nothing;

  perform private.refresh_register_search(true);
  return jsonb_build_object('wire', (select count(*) from public.capital_wire), 'wire_on_existing_deals', n_match,
           'wire_own_deals', n_new, 'wire_removed', n_gone, 'wire_unmarked', n_unmark)
         || private.sync_deal_notes(j) || private.refresh_deal_search();
end $function$;

-- The website's copy of the wire (public by design: every entry is on State of Nations), from the one database.
create or replace function public.site_wire() returns jsonb
language sql stable security definer set search_path to '' as $function$
  select jsonb_build_object(
    'asof', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'wire', coalesce(jsonb_agg((d.wire - 'pos') || jsonb_build_object('deal', d.id, 'scope', d.scope)
                               order by d.wire->>'date' desc, (d.wire->>'pos')::int), '[]'::jsonb))
  from public.deals d where d.wire is not null
$function$;
revoke all on function public.site_wire() from public;
grant execute on function public.site_wire() to anon, authenticated, service_role;

-- 20261217210535 one_database_regional_global_in_counts_and_search
-- Regional and Global deals in the counts, the members' list, search and the download (one database, 17 Dec 2026).
create or replace function pg_temp.swap(s text, a text, b text, n int) returns text language plpgsql as $f$
declare c int := (length(s) - length(replace(s, a, ''))) / greatest(length(a), 1);
begin
  if c <> n then raise exception 'expected % of [%], found %', n, left(a, 80), c; end if;
  return replace(s, a, b);
end $f$;

do $do$
declare s text; o oid;
begin
  select p.oid into o from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'search_register';
  s := pg_get_functiondef(o);
  s := pg_temp.swap(s, $x$jsonb_build_object('nation', nt.name, 'region', nt.region)$x$,
                       $x$jsonb_build_object('nation', coalesce(nt.name, private.scope_label(d.scope, d.region)), 'region', coalesce(nt.region, d.region))$x$, 1);
  s := pg_temp.swap(s, 'nt.region = any(rg)', 'coalesce(nt.region, d.region) = any(rg)', 2);
  s := pg_temp.swap(s, 'd.nation_slug = search_register.nation)', 'd.nation_slug = search_register.nation or d.scope = search_register.nation)', 2);
  s := pg_temp.swap(s, 'nt.name as nation_name, nt.region as nation_region',
                       'coalesce(nt.name, private.scope_label(d.scope, d.region)) as nation_name, coalesce(nt.region, d.region) as nation_region', 1);
  execute s;

  select p.oid into o from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'export_register';
  s := pg_get_functiondef(o);
  s := pg_temp.swap(s, 'select nt.name, d.deal', 'select coalesce(nt.name, private.scope_label(d.scope, d.region)), d.deal', 1);
  s := pg_temp.swap(s, 'nt.region = any(rg)', 'coalesce(nt.region, d.region) = any(rg)', 1);
  s := pg_temp.swap(s, 'd.nation_slug = export_register.nation)', 'd.nation_slug = export_register.nation or d.scope = export_register.nation)', 1);
  execute s;

  select p.oid into o from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' and p.proname = 'refresh_register_search';
  s := pg_get_functiondef(o);
  s := pg_temp.swap(s, $x$concat_ws(' . ', d.deal, nt.name, nt.region,$x$,
                       $x$concat_ws(' . ', d.deal, coalesce(nt.name, private.scope_label(d.scope, d.region)), coalesce(nt.region, d.region),$x$, 1);
  execute s;

  select p.oid into o from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'site_snapshot';
  s := pg_get_functiondef(o);
  s := pg_temp.swap(s, 'select dl.id, dl.source, dl.nation_slug, n.name as nation_name, n.url as nation_url, n.region,',
                       'select dl.id, dl.source, dl.scope, dl.nation_slug, n.name as nation_name, n.url as nation_url, coalesce(n.region, dl.region) as region,', 1);
  s := pg_temp.swap(s, E'from public.deals dl join public.nations n on n.slug = dl.nation_slug\n  where dl.same_as is null',
                       E'from public.deals dl left join public.nations n on n.slug = dl.nation_slug\n  where dl.same_as is null and (n.slug is not null or dl.scope <> \'nation\')', 1);
  s := pg_temp.swap(s, $x$and f.b <> 'Government of ' || d.nation_name and f.b <> d.nation_name$x$,
                       $x$and f.b <> 'Government of ' || coalesce(d.nation_name, '-') and f.b <> coalesce(d.nation_name, '-')$x$, 1);
  s := pg_temp.swap(s, 'from dfr group by g, nation_slug) q', 'from dfr where nation_slug is not null group by g, nation_slug) q', 1);
  s := pg_temp.swap(s, E'from d group by d.nation_slug\n), natf', E'from d where d.nation_slug is not null group by d.nation_slug\n), natf', 1);
  s := pg_temp.swap(s, 'select nation_slug, count(distinct g) as funders from dfr group by nation_slug',
                       'select nation_slug, count(distinct g) as funders from dfr where nation_slug is not null group by nation_slug', 1);
  s := pg_temp.swap(s, '(select distinct d.nation_slug, s from d, unnest(d.standards) s)',
                       '(select distinct d.nation_slug, s from d, unnest(d.standards) s where d.nation_slug is not null)', 1);
  s := pg_temp.swap(s, $x$    'nations', (select count(distinct nation_slug) from d),$x$,
                       $x$    'nations', (select count(distinct nation_slug) from d),
    'scope', jsonb_build_object('regional', (select count(distinct k) from d where scope = 'regional'),
                                'global', (select count(distinct k) from d where scope = 'global')),
    'wire', (select count(*) from public.deals w where w.wire is not null),$x$, 1);
  execute s;
end $do$;

-- 20261217210808 one_database_reviewed_wire_matches (the 50 matches checked by hand are data in private.wire_same,
-- not code; see the Supabase migration history for them)
create table if not exists private.wire_same (
  wire_key text primary key,
  deal_id text not null references public.deals(id) on delete cascade,
  decided_on date not null default current_date,
  decided_by text not null default 'Claude, checked by hand',
  note text);
-- private.sync_wire then: (0) takes the matches in private.wire_same first; (1) the same address and (2) the
-- similar description only where no match is set; a second wire entry for the same deal becomes a deal of its own
-- with same_as set (kept on the wire, counted once). private.link_same_deals no longer clears same_as on wire rows.
-- 20261217211036 one_database_scope_filter: search_register and export_register read 'scope:regional' and
-- 'scope:global' from the regions list (scopes), next to 'capital:' and 'source:'.
-- 20261217211054 one_database_wire_region_from_nations: a wire entry naming several nations is Regional when they
-- share one region and Global when they do not.
