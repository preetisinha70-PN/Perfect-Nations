-- 19 Dec 2026, Preeti Sinha: "Can we make the pipeline across all nations more vibrant and current?", then "Yes all 1 to 6".
-- Strategy 2: the database reads deals as the website does (detail patterns; a development programme needs a development
--   institution named); an official record's own instrument (IFC, DFC) decides when its name names no structure; a deal
--   already on a register (same_as) is listed once.
-- Strategy 4: World Bank projects (source 'wb', pn-deal-import v9): the pipeline with planned Board dates and approvals
--   since July 2025, daily; a project already on a register is matched by its P number.
-- Strategy 5: private.pipeline_seen keeps each line's status, so the app can show New and Moved, and the members who
--   follow a nation are told when one of its deals is new or moves (notifications kind 'pipeline').

alter table public.notifications add column if not exists nation_slug text;
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind = any (array['co_designer', 'co_designer_request',
  'comment', 'connect_accept', 'connect_request', 'course_offer', 'course_place', 'course_request', 'daily_question',
  'event_after', 'event_cancelled', 'event_new', 'event_place', 'event_reminder', 'event_request', 'like', 'mention',
  'moderation', 'pipeline', 'repost', 'room_reply', 'topic']));

create table if not exists private.pipeline_seen (
  deal_id text primary key,
  nation_slug text not null,
  list text not null,
  status text,
  prev_status text,
  moved_at timestamptz,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table private.pipeline_seen enable row level security;
comment on table private.pipeline_seen is
  'Each PN Pipeline line as last built (coming or comparable), with the time its status last changed: New and Moved in the app, and alerts to the members who follow the nation.';

create or replace function private.pipeline_track()
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare seeded boolean := exists (select 1 from private.pipeline_seen); n_new int := 0; n_moved int := 0; n_notes int := 0;
begin
  drop table if exists pg_temp.pn_cur;
  create temp table pn_cur on commit drop as
  select distinct on (p.deal_id) p.deal_id, p.nation_slug, p.nation_name, p.list, p.status, p.deal
  from public.pipeline p where p.list in ('coming', 'comparable')
  order by p.deal_id, (p.list = 'coming') desc;

  -- Moves: the status changed since the last build (a rule change that only moves a line between lists is not a move).
  drop table if exists pg_temp.pn_moved;
  create temp table pn_moved on commit drop as
  select c.*, s.status as old_status, s.list as old_list
  from pg_temp.pn_cur c join private.pipeline_seen s on s.deal_id = c.deal_id
  where s.status is distinct from c.status;
  update private.pipeline_seen s set prev_status = s.status, status = m.status, list = m.list, moved_at = now(), last_seen = now()
  from pg_temp.pn_moved m where s.deal_id = m.deal_id;
  get diagnostics n_moved = row_count;

  -- Arrivals. Lines that leave the Pipeline stay here, so a return is not counted as new.
  drop table if exists pg_temp.pn_new;
  create temp table pn_new on commit drop as
  select c.* from pg_temp.pn_cur c where not exists (select 1 from private.pipeline_seen s where s.deal_id = c.deal_id);
  insert into private.pipeline_seen (deal_id, nation_slug, list, status) select deal_id, nation_slug, list, status from pg_temp.pn_new;
  get diagnostics n_new = row_count;
  update private.pipeline_seen s set list = c.list, last_seen = now()
  from pg_temp.pn_cur c where s.deal_id = c.deal_id and s.list is distinct from c.list;

  -- One alert per nation and build to each member who follows it: deals new to the database (not a source's first
  -- import) coming to market, and deals that moved while coming to market. Nothing on the first fill.
  if seeded then
    drop table if exists pg_temp.pn_first;
    create temp table pn_first on commit drop as select source, min(first_seen) as first_import from public.deals group by source;
    insert into public.notifications (member_id, kind, body, nation_slug)
    select f.member_id, 'pipeline', x.body, x.nation_slug
    from (select e.nation_slug,
                 left(e.nation_name || ', PN Pipeline: ' || string_agg(e.line, '; ' order by e.line), 280) as body
          from (select m.nation_slug, m.nation_name, m.deal || ' is now ' || coalesce(m.status, 'closed') as line
                from pg_temp.pn_moved m where m.list = 'coming' or m.old_list = 'coming'
                union all
                select n.nation_slug, n.nation_name, 'new: ' || n.deal
                from pg_temp.pn_new n join public.deals d on d.id = n.deal_id join pg_temp.pn_first fi on fi.source = d.source
                where n.list = 'coming' and d.first_seen > now() - interval '2 days' and d.first_seen > fi.first_import + interval '1 day') e
          group by e.nation_slug, e.nation_name) x
    join public.nation_follows f on f.nation_slug = x.nation_slug;
    get diagnostics n_notes = row_count;
  end if;
  return jsonb_build_object('new', n_new, 'moved', n_moved, 'alerts', n_notes, 'first_fill', not seeded);
end $function$;

CREATE OR REPLACE FUNCTION private.build_pipeline()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r jsonb; coming text[]; cs text; aps text; wf int; wt int; skip text[]; minm numeric; shortre text; notdue text; excl text;
  dev text; today text := to_char(now() at time zone 'America/New_York', 'YYYY-MM-DD'); tracked jsonb;
begin
  select value into r from private.rules where key = 'pipeline';
  if r is null then raise exception 'The Pipeline rules are not loaded: run private.sync_standards() first'; end if;
  coming := array(select jsonb_array_elements_text(r->'coming'));
  cs := r->>'coming_since'; aps := r->>'approved_since';
  wf := (r->>'wall_from')::int; wt := (r->>'wall_to')::int;
  skip := array(select jsonb_array_elements_text(coalesce(r->'wall_skip_status', '[]')));
  minm := (r->>'min_usd_m')::numeric;
  shortre := private.py_re(r->>'short_term'); notdue := private.py_re(r->>'not_due');
  excl := private.py_re(r->>'exclude'); dev := private.py_re(r->>'development');

  -- The products, in their order, with their patterns ready to use.
  drop table if exists pg_temp.pn_prodrule;
  create temp table pn_prodrule on commit drop as
  select o::int as ord, p->>'key' as key, p->>'label' as label, private.py_re(p->>'match') as re,
         private.py_re(coalesce(p->>'detail_match', p->>'match')) as dre
  from jsonb_array_elements(r->'products') with ordinality t(p, o);

  -- Each deal's product, as tools/build_pn_pipeline.py finds it (19 Dec 2026): a product set by hand first; none if the
  -- name matches the exclusions; an official record's own instrument (IFC, DFC) unless its name names a structure; then
  -- the first product whose pattern matches the name; then the first whose detail pattern (detail_match, else match)
  -- matches the name and the detail. A development programme needs a development institution named in the deal or
  -- among its parties and funders, as the website's rule has it; an official record is one by definition.
  drop table if exists pg_temp.pn_prod;
  create temp table pn_prod on commit drop as
  select d.id, o.product_label as override_label,
         case when o.product is not null then o.product
              when coalesce(d.deal, '') ~* excl then null
              when d.source in ('ifc', 'dfc') and ip.p is not null and (nm.k is null or (nm.k = 'bonds' and ip.p in ('guarantees', 'equity'))) then ip.p
              when nm.k is not null then nm.k
              else (select x.key from pg_temp.pn_prodrule x
                    where coalesce(d.deal, '') || ' ' || coalesce(d.detail, '') ~* x.dre
                      and (x.key <> 'projects' or d.source in ('ifc', 'dfc', 'indigo', 'wb')
                           or (coalesce(d.deal, '') || ' · ' || array_to_string(d.named_parties, ' · ') || ' · '
                               || array_to_string(d.funders, ' · ')) ~ dev)
                    order by x.ord limit 1)
         end as product
  from public.deals d join public.nations n on n.slug = d.nation_slug
  left join private.pipeline_overrides o on o.deal_id = d.id
  cross join lateral (select (select x.key from pg_temp.pn_prodrule x where coalesce(d.deal, '') ~* x.re order by x.ord limit 1) as k) nm
  cross join lateral (select case when d.instrument ~* '^equity' then 'equity'
                                  when d.instrument ~* '^loan' then 'loans'
                                  when d.instrument ~* 'guarant' then 'guarantees' end as p) ip;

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
  where q.product is not null and q.same_as is null and not coalesce(private.usd_m(q.amount) < minm, false);

  delete from public.pipeline;

  insert into public.pipeline (id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail,
    amount, has_amount, status, parties, announced_by, due_year, deal_id, position, is_preview)
  select 'c-' || z.id, 'coming', z.nation_slug, z.nation_name, z.product, z.product_label, z.when_text,
         z.deal, z.url, z.detail, z.amount, z.has_amount, z.status, z.parties,
         case when z.funder_type = 'govt' then 'sovereign' else 'other' end, null, z.id, z.rn, z.rn <= 12
  from (select c.*, row_number() over (order by (c.sk collate "C" > today) desc,
                                                   case when c.sk collate "C" > today then c.sk end collate "C" asc,
                                                   c.sk collate "C" desc, (c.stage <> 'coming'), c.position) as rn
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

  tracked := private.pipeline_track();
  return (select jsonb_object_agg(list, c) from (select list, count(*) as c from public.pipeline group by list) s)
         || jsonb_build_object('tracked', tracked)
         || jsonb_build_object('coming_announced_by_sovereign',
                               (select count(*) from public.pipeline where list = 'coming' and announced_by = 'sovereign'));
end $function$
;

CREATE OR REPLACE FUNCTION private.link_same_deals()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a int; b int; c int; e int; v int;
begin
  -- 1. an IFC project already on a nation's register (its link to IFC's disclosure page, or "IFC project N", or
  --    "project N" in a line that names IFC) is the same deal: the register line stays, the IFC row is kept but not counted
  create temp table if not exists pn_same (ifc_id text primary key, reg_id text) on commit drop;
  truncate pn_same;
  insert into pn_same
  select distinct on (i.id) i.id, r.id
  from (select d.id, d.nation_slug,
               coalesce(substring(d.url from 'disclosures\.ifc\.org/project-detail/SII/([0-9]+)'),
                        substring(d.detail from '(?i)IFC project ([0-9]{4,6})'),
                        case when d.detail ~* '\mIFC\M' or 'IFC' = any(d.named_parties) then substring(d.detail from '(?i)\mproject ([0-9]{5})\M') end) as pid
        from public.deals d where d.source = 'register') r
  join public.deals i on i.source = 'ifc' and i.source_id = r.pid and i.nation_slug = r.nation_slug
  where r.pid is not null
  order by i.id, r.id;
  -- 1b. (19 Dec 2026) a World Bank project already on a nation's register (its P number in the link or the line)
  insert into pn_same
  select distinct on (i.id) i.id, r.id
  from (select d.id, d.nation_slug,
               coalesce(substring(d.url from '\m(P[0-9]{6})\M'), substring(d.detail from '\m(P[0-9]{6})\M')) as pid
        from public.deals d where d.source = 'register') r
  join public.deals i on i.source = 'wb' and i.source_id = r.pid and i.nation_slug = r.nation_slug
  where r.pid is not null
  order by i.id, r.id
  on conflict (ifc_id) do nothing;
  update public.deals d set same_as = s.reg_id from pn_same s where d.id = s.ifc_id and d.same_as is distinct from s.reg_id;
  get diagnostics a = row_count;
  update public.deals d set same_as = null where d.same_as is not null and d.source <> 'wire' and not exists (select 1 from pn_same s where s.ifc_id = d.id);
  get diagnostics b = row_count;

  -- 2. one regional deal listed under several nations (the same link and amount): one key, counted once in totals
  update public.deals d set deal_group = g.k
  from (select url, amount, 'g' || left(md5(url || '|' || coalesce(amount, '')), 15) as k
        from public.deals where source = 'register' and url is not null
          and url not in (select x.url from private.deal_group_exceptions x)
        group by url, amount having count(distinct nation_slug) > 1) g
  where d.source = 'register' and d.url = g.url and d.amount is not distinct from g.amount and d.deal_group is distinct from g.k;
  get diagnostics c = row_count;
  update public.deals d set deal_group = null
  where d.deal_group is not null and (d.url in (select x.url from private.deal_group_exceptions x) or not exists (
    select 1 from public.deals x where x.source = 'register' and x.url = d.url and x.amount is not distinct from d.amount and x.nation_slug <> d.nation_slug));
  get diagnostics e = row_count;

  -- 3. the Verified mark, from the verifications kept apart (a register line changed since its check loses the mark)
  update public.deals d set verified_on = v.verified_on, verified_by = v.verified_by, verified_note = v.note
  from private.deal_verifications v
  where v.deal_key = case when d.source = 'register' then left(d.id, 32) else d.source || ':' || d.source_id end
    and (d.verified_on is distinct from v.verified_on or d.verified_by is distinct from v.verified_by or d.verified_note is distinct from v.note);
  get diagnostics v = row_count;
  update public.deals d set verified_on = null, verified_by = null, verified_note = null
  where d.verified_on is not null and not exists (select 1 from private.deal_verifications v
    where v.deal_key = case when d.source = 'register' then left(d.id, 32) else d.source || ':' || d.source_id end);

  return jsonb_build_object('same_as_set', a, 'same_as_cleared', b, 'grouped', c, 'ungrouped', e, 'verified_marked', v,
    'same_as', (select count(*) from public.deals where same_as is not null),
    'grouped_rows', (select count(*) from public.deals where deal_group is not null),
    'verified', (select count(*) from public.deals where verified_on is not null));
end
$function$
;

CREATE OR REPLACE FUNCTION private.run_deal_import(p_source text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare resp record; run_id bigint; body jsonb;
  fn text := case when p_source in ('ifc', 'dfc', 'wb') then 'pn-deal-import' else 'pn-deal-import-' || p_source end;
begin
  if p_source !~ '^[a-z0-9]+$' then raise exception 'Unknown source %', p_source; end if;
  insert into private.import_runs (source) values (p_source) returning id into run_id;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '140');
  select * into resp from extensions.http_post(
    'https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/' || fn,
    jsonb_build_object('source', p_source)::text, 'application/json');
  begin body := resp.content::jsonb; exception when others then body := jsonb_build_object('raw', left(resp.content, 500)); end;
  update private.import_runs set finished_at = clock_timestamp(),
    fetched = (body->>'fetched')::int, upserted = (body->>'upserted')::int,
    skipped = (select coalesce(sum(value::int), 0) from jsonb_each_text(coalesce(body->'skipped', '{}'))),
    note = case when resp.status = 200 then (body->'skipped')::text || ' standards ' || (body->'standards')::text
                else 'error ' || resp.status || ': ' || coalesce(body->>'error', left(resp.content, 400)) end
  where id = run_id;
  return jsonb_build_object('run', run_id, 'status', resp.status) || coalesce(body, '{}');
exception when others then
  update private.import_runs set finished_at = clock_timestamp(), note = 'error: ' || sqlerrm where id = run_id;
  return jsonb_build_object('run', run_id, 'error', sqlerrm);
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
               (p.list = 'comparable' and coalesce(d.year, 9999) < 2017) as earlier, p.position as pos,
               -- 19 Dec 2026: Moved (its status changed in the last seven days), New (in the deal database for under
               -- seven days, not from a source's first import), and a World Bank Board date still to come
               case when s.moved_at > now() - interval '7 days' then 'moved'
                    when d.first_seen > now() - interval '7 days'
                         and d.first_seen > (select min(z.first_seen) from public.deals z where z.source = d.source) + interval '1 day'
                    then 'new' end as tag,
               case when d.source = 'wb' and d.status = 'Pipeline' and d.date_text >= to_char(now(), 'YYYY-MM-DD')
                    then left(d.date_text, 10) end as board_date
        from public.pipeline p left join public.deals d on d.id = p.deal_id
        left join private.pipeline_seen s on s.deal_id = p.deal_id
        where p.nation_slug = p_slug and full_access) x));
end $function$
;

select cron.schedule('pn-deal-import-wb', '37 6 * * *', $$select private.run_deal_import('wb')$$);
