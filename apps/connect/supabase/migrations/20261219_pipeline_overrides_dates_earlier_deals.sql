-- 19 Dec 2026, Preeti Sinha: "fix the sukuk line and the MLA - Bond label"; "for the IFC deals approved before 2017
-- keep with their approval year shown under an \"Earlier deals\" heading. My goal is to maximize innovative financing
-- for development structures, so the age of the deals doesn't matter to me."
--
-- 1. private.pipeline_overrides: a product and label set by hand for one deal, read before the patterns.
-- 2. private.build_pipeline: every source's date is read (IFC writes "26 Jul 2010", DFC "FY2006"), so IFC lines show
--    their Board approval month and the lists sort by real date; overrides applied; sukuk can fall due.
-- 3. public.data_room: each Pipeline line carries "earlier" (a comparable deal dated before 2017), and those lines come
--    last, under the app's "Earlier deals" heading.

create table if not exists private.pipeline_overrides (
  deal_id text primary key,
  product text not null,
  product_label text not null,
  reason text not null,
  set_by text not null,
  set_on date not null default current_date
);
alter table private.pipeline_overrides enable row level security;
comment on table private.pipeline_overrides is
  'A Pipeline product and label set by hand for one deal (public.deals.id), read by private.build_pipeline before the patterns.';

insert into private.pipeline_overrides (deal_id, product, product_label, reason, set_by) values
  ('ifc-29372', 'guarantees', 'Guarantees and risk-sharing',
   'IFC''s own record gives the instrument as Guarantee (an IFC guarantee of a Maghreb Leasing Algérie bond); the word Bond in its name had filed it under Development bank bonds.',
   'Preeti Sinha, 19 Dec 2026'),
  ('4512a1dc5548c74be43a0f518e9cfd27', 'sukuk', 'Sovereign sukuk',
   'Algeria''s first sovereign sukuk is a Public Treasury issue (Ijara usufruct), not a development bank bond.',
   'Preeti Sinha, 19 Dec 2026')
on conflict (deal_id) do update set product = excluded.product, product_label = excluded.product_label,
  reason = excluded.reason, set_by = excluded.set_by, set_on = current_date;

CREATE OR REPLACE FUNCTION private.build_pipeline()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
  select d.id, o.product_label as override_label,
         case when o.product is not null then o.product
              when coalesce(d.deal, '') ~* excl then null
              else coalesce(
                (select x.key from pg_temp.pn_prodrule x where coalesce(d.deal, '') ~* x.re order by x.ord limit 1),
                (select x.key from pg_temp.pn_prodrule x
                  where coalesce(d.deal, '') || ' ' || coalesce(d.detail, '') ~* x.re order by x.ord limit 1))
         end as product
  from public.deals d join public.nations n on n.slug = d.nation_slug
  left join private.pipeline_overrides o on o.deal_id = d.id;

  drop table if exists pg_temp.pn_pc;
  create temp table pn_pc on commit drop as
  select q.*,
         case when q.status = any(coming) and q.sk collate "C" >= cs collate "C" then 'coming'
              when q.status = 'Approved' and q.sk collate "C" >= aps collate "C" then 'approved'
              when q.status = any(coming) then null
              else 'closed' end as stage,
         coalesce(q.override_label,
                  (select x.label from pg_temp.pn_prodrule x where x.key = q.product order by x.ord limit 1)) as product_label,
         case when q.date_text ~ '^FY[0-9]{4}$' then q.date_text else private.when_label(q.sk) end as when_text,
         array_to_string((array_remove(q.named_parties, ''))[1:3], ' · ')
           || case when cardinality(array_remove(q.named_parties, '')) > 3
                   then ' +' || (cardinality(array_remove(q.named_parties, '')) - 3) else '' end as parties
  from (select d.*, n.name as nation_name, pp.product, pp.override_label,
               case when d.date_text ~ '^[0-9]{4}' then d.date_text else coalesce(d.date_std, '') end as sk
        from public.deals d join public.nations n on n.slug = d.nation_slug
        join pg_temp.pn_prod pp on pp.id = d.id) q
  where q.product is not null and not coalesce(private.usd_m(q.amount) < minm, false);

  delete from public.pipeline;

  insert into public.pipeline (id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail,
    amount, has_amount, status, parties, announced_by, due_year, deal_id, position, is_preview)
  select 'c-' || z.id, 'coming', z.nation_slug, z.nation_name, z.product, z.product_label, z.when_text,
         z.deal, z.url, z.detail, z.amount, z.has_amount, z.status, z.parties,
         case when z.funder_type = 'govt' then 'sovereign' else 'other' end, null, z.id, z.rn, z.rn <= 12
  from (select c.*, row_number() over (order by c.sk collate "C" desc, (c.stage <> 'coming'), c.position) as rn
        from pg_temp.pn_pc c where c.stage in ('coming', 'approved')) z;

  insert into public.pipeline (id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail,
    amount, has_amount, status, parties, announced_by, due_year, deal_id, position, is_preview)
  select 'x-' || z.id, 'comparable', z.nation_slug, z.nation_name, z.product, z.product_label, z.when_text,
         z.deal, z.url, z.detail, z.amount, z.has_amount, z.status, z.parties,
         case when z.funder_type = 'govt' then 'sovereign' else 'other' end, null, z.id, z.rn, z.rn <= 12
  from (select c.*, row_number() over (order by c.sk collate "C" desc, c.position) as rn
        from pg_temp.pn_pc c where c.stage = 'closed') z;

  insert into public.pipeline (id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail,
    amount, has_amount, status, parties, announced_by, due_year, deal_id, position, is_preview)
  select 'w-' || z.id || '-' || z.due, 'falling_due', z.nation_slug, z.nation_name, z.product, z.product_label,
         z.when_text, z.deal, z.url, z.detail, z.amount, z.has_amount, z.status, z.parties,
         null, z.due, z.id, z.rn, z.rn <= 12
  from (select c.*, y.due, row_number() over (order by y.due, c.nation_name collate "C", c.deal collate "C") as rn
        from pg_temp.pn_pc c,
             unnest(private.due_years(c.deal || ' · ' || coalesce(c.detail, ''), wf, wt, shortre, notdue)) as y(due)
        where c.stage = 'closed' and c.product in ('bonds', 'labelled', 'lm', 'sukuk') and not (c.status = any(skip))) z;

  return (select jsonb_object_agg(list, c) from (select list, count(*) as c from public.pipeline group by list) s)
         || jsonb_build_object('coming_announced_by_sovereign',
                               (select count(*) from public.pipeline where list = 'coming' and announced_by = 'sovereign'));
end $function$
;

CREATE OR REPLACE FUNCTION public.data_room(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  full_access boolean := coalesce(private.me_is_co_designer(), false) or coalesce(private.me_is_admin(), false);
  signed_in boolean := (select auth.uid()) is not null;
  n record; i jsonb; lim int;
begin
  select slug, name, region into n from public.nations where slug = p_slug;
  if not found then return null; end if;
  select input into i from data_rooms.inputs where slug = p_slug;
  lim := case when full_access then 100000 else 3 end;
  return jsonb_build_object(
    'slug', n.slug, 'nation', n.name, 'region', n.region,
    'full', full_access, 'signed_in', signed_in, 'ready', i is not null,
    'surveyed', i->>'surveyed', 'priced', i->'living_line'->>'priced',
    'counts', jsonb_build_object(
      'cap', (select count(*) from public.deals d where d.nation_slug = p_slug and d.source = 'register'),
      'll', (select count(*) from public.nation_standards s where s.nation_slug = p_slug),
      'al', coalesce(jsonb_array_length(i->'ledger'), 0),
      'al_classes', (select count(distinct r->>0) from jsonb_array_elements(coalesce(i->'ledger', '[]')) r),
      'pl', (select count(*) from public.pipeline p where p.nation_slug = p_slug)),
    'cap', (select coalesce(jsonb_agg(x), '[]') from (
        select d.id, d.deal, d.amount, d.status, d.date_text, d.funders, d.standards,
               case when public.is_trusted_url(d.url) then d.url end as url
        from public.deals d where d.nation_slug = p_slug and d.source = 'register'
        order by d.year desc nulls last, d.month desc nulls last, d.register_position limit lim) x),
    'standards', (select coalesce(jsonb_agg(jsonb_build_object('standard', s.standard, 'value', s.value, 'display', s.display,
        'note', s.note, 'source', s.source, 'url', s.url) order by s.position), '[]')
        from public.nation_standards s where s.nation_slug = p_slug),
    'living_line', case when full_access and i is not null then
        jsonb_build_object('rows', i->'living_line'->'rows', 'perfect_capita', i->'living_line'->'perfect_capita',
          'price', i->'living_line'->'price', 'gap', i->'living_line'->'gap', 'gap_share', i->'living_line'->'gap_share',
          'population', i->'living_line'->'population', 'currency', i->'living_line'->'currency',
          'notes', i->'living_line'->'notes', 'method', i->'living_line'->'method') end,
    'ledger', (select coalesce(jsonb_agg(r order by o), '[]') from jsonb_array_elements(coalesce(i->'ledger', '[]')) with ordinality e(r, o) where o <= lim),
    'uncounted', case when full_access then i->'uncounted' end,
    'open', case when full_access then i->'open' end,
    'gaps', case when full_access then i->'gaps' end,
    'pipeline_locked', not full_access,
    'pipeline', (select coalesce(jsonb_agg(to_jsonb(x) - 'pos' order by x.earlier, x.pos), '[]') from (
        select p.list, p.product_label, p.when_label, p.deal, p.amount, p.status,
               case when public.is_trusted_url(p.url) then p.url end as url, p.announced_by,
               (p.list = 'comparable' and coalesce(d.year, 9999) < 2017) as earlier, p.position as pos
        from public.pipeline p left join public.deals d on d.id = p.deal_id
        where p.nation_slug = p_slug and full_access) x));
end $function$
;
