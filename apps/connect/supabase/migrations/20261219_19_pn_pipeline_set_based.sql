-- The deal copy from GitHub crashed the database every time it ran, from 17 Dec 2026, 21:18 UTC (238 restarts on
-- 18 Dec). The crash was in private.build_pipeline: it called the PL/pgSQL function private.pipeline_product once or
-- more for every deal, passing the whole Pipeline rules (15 KB of JSON) each time, and the memory those calls used was
-- only released at the end of the statement, so the database ran out of memory and was restarted.
-- Now each deal's product is found in one set-based statement, with the rules read once into a small table. Tested on
-- 19 Dec 2026 before this change: the same product for 2,500 of 2,500 deals compared, and 3 seconds for all 9,253
-- deals with a nation (the old statement was still running after 45 seconds). Nothing else in the function changes.
create or replace function private.build_pipeline() returns jsonb
language plpgsql set search_path = '' as $function$
declare r jsonb; coming text[]; cs text; aps text; wf int; wt int; skip text[]; minm numeric; shortre text; notdue text; excl text;
begin
  select value into r from private.rules where key = 'pipeline';
  if r is null then raise exception 'The Pipeline rules are not loaded: run private.sync_standards() first'; end if;
  coming := array(select jsonb_array_elements_text(r->'coming'));
  cs := r->>'coming_since'; aps := r->>'approved_since';
  wf := (r->>'wall_from')::int; wt := (r->>'wall_to')::int;
  skip := array(select jsonb_array_elements_text(coalesce(r->'wall_skip_status', '[]')));
  minm := (r->>'min_usd_m')::numeric;
  shortre := private.py_re(r->>'short_term'); notdue := private.py_re(r->>'not_due');
  excl := private.py_re(r->>'exclude');

  -- The products, in their order, with their patterns ready to use.
  drop table if exists pg_temp.pn_prodrule;
  create temp table pn_prodrule on commit drop as
  select o::int as ord, p->>'key' as key, p->>'label' as label, private.py_re(p->>'match') as re
  from jsonb_array_elements(r->'products') with ordinality t(p, o);

  -- Each deal's product, exactly as private.pipeline_product finds it: none if the deal's name matches the exclusions;
  -- otherwise the first product whose pattern matches the name, then the first that matches the name and the detail.
  drop table if exists pg_temp.pn_prod;
  create temp table pn_prod on commit drop as
  select d.id,
         case when coalesce(d.deal, '') ~* excl then null
              else coalesce(
                (select x.key from pg_temp.pn_prodrule x where coalesce(d.deal, '') ~* x.re order by x.ord limit 1),
                (select x.key from pg_temp.pn_prodrule x
                  where coalesce(d.deal, '') || ' ' || coalesce(d.detail, '') ~* x.re order by x.ord limit 1))
         end as product
  from public.deals d join public.nations n on n.slug = d.nation_slug;

  drop table if exists pg_temp.pn_pc;
  create temp table pn_pc on commit drop as
  select q.*,
         case when q.status = any(coming) and q.date_text collate "C" >= cs collate "C" then 'coming'
              when q.status = 'Approved' and q.date_text collate "C" >= aps collate "C" then 'approved'
              when q.status = any(coming) then null
              else 'closed' end as stage,
         (select x.label from pg_temp.pn_prodrule x where x.key = q.product order by x.ord limit 1) as product_label,
         array_to_string((array_remove(q.named_parties, ''))[1:3], ' · ')
           || case when cardinality(array_remove(q.named_parties, '')) > 3
                   then ' +' || (cardinality(array_remove(q.named_parties, '')) - 3) else '' end as parties
  from (select d.*, n.name as nation_name, pp.product
        from public.deals d join public.nations n on n.slug = d.nation_slug
        join pg_temp.pn_prod pp on pp.id = d.id) q
  where q.product is not null and not coalesce(private.usd_m(q.amount) < minm, false);

  delete from public.pipeline;

  insert into public.pipeline (id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail,
    amount, has_amount, status, parties, announced_by, due_year, deal_id, position, is_preview)
  select 'c-' || z.id, 'coming', z.nation_slug, z.nation_name, z.product, z.product_label, private.when_label(z.date_text),
         z.deal, z.url, z.detail, z.amount, z.has_amount, z.status, z.parties,
         case when z.funder_type = 'govt' then 'sovereign' else 'other' end, null, z.id, z.rn, z.rn <= 12
  from (select c.*, row_number() over (order by c.date_text collate "C" desc, (c.stage <> 'coming'), c.position) as rn
        from pg_temp.pn_pc c where c.stage in ('coming', 'approved')) z;

  insert into public.pipeline (id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail,
    amount, has_amount, status, parties, announced_by, due_year, deal_id, position, is_preview)
  select 'x-' || z.id, 'comparable', z.nation_slug, z.nation_name, z.product, z.product_label, private.when_label(z.date_text),
         z.deal, z.url, z.detail, z.amount, z.has_amount, z.status, z.parties,
         case when z.funder_type = 'govt' then 'sovereign' else 'other' end, null, z.id, z.rn, z.rn <= 12
  from (select c.*, row_number() over (order by c.date_text collate "C" desc, c.position) as rn
        from pg_temp.pn_pc c where c.stage = 'closed') z;

  insert into public.pipeline (id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail,
    amount, has_amount, status, parties, announced_by, due_year, deal_id, position, is_preview)
  select 'w-' || z.id || '-' || z.due, 'falling_due', z.nation_slug, z.nation_name, z.product, z.product_label,
         private.when_label(z.date_text), z.deal, z.url, z.detail, z.amount, z.has_amount, z.status, z.parties,
         null, z.due, z.id, z.rn, z.rn <= 12
  from (select c.*, y.due, row_number() over (order by y.due, c.nation_name collate "C", c.deal collate "C") as rn
        from pg_temp.pn_pc c,
             unnest(private.due_years(c.deal || ' · ' || coalesce(c.detail, ''), wf, wt, shortre, notdue)) as y(due)
        where c.stage = 'closed' and c.product in ('bonds', 'labelled', 'lm') and not (c.status = any(skip))) z;

  return (select jsonb_object_agg(list, c) from (select list, count(*) as c from public.pipeline group by list) s)
         || jsonb_build_object('coming_announced_by_sovereign',
                               (select count(*) from public.pipeline where list = 'coming' and announced_by = 'sovereign'));
end $function$;
