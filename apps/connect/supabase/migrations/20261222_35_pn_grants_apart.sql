-- 22 Dec 2026: grants apart from the deals, in their own Grants tab.
-- Preeti Sinha, President and CEO, 20 Dec 2026: "I am not listing grants as instruments", then "Yes. Ok let's create a
-- separate grants tab"; 22 Dec 2026: "yes for grants".
-- 1. A grant inside a loan or credit package is a loan (private.instrument_of read the word grant before the word loan).
-- 2. public.deals.grant_kind: 'catalytic' (results-based, first loss, viability gap, recoverable, blended, de-risking,
--    challenge and innovation funds) or 'plain' (every other grant). The 15-minute standardizer keeps it filled.
-- 3. public.deals.counted: not a repeat of another deal and not a plain grant. Every count and list of deals reads it.
-- 4. The Grants tab: search_register and export_register with 'grants:only' in the regions list; register_count gives
--    the number as 'grants'. The block stops if a line it must change is not found.
set local lock_timeout = '20s';
alter table public.deals add column if not exists grant_kind text check (grant_kind is null or grant_kind in ('plain', 'catalytic'));
alter table public.deals add column if not exists counted boolean generated always as (same_as is null and grant_kind is distinct from 'plain') stored;

create or replace function private.grant_kind_of(p_instrument_std text, p_text text) returns text
 language sql immutable set search_path to ''
as $f$
  select case when p_instrument_std is distinct from 'Grant' then null
    when p_text ~* ('results?[- ]based|\moutcomes? (fund|bond|payment|based)|pay(ment)?s? (for|by) results|performance[- ]based'
      || '|output[- ]based|\mOBA\M|\mRBF\M|first[- ]loss|viability[- ]gap|\mVGF\M|blended|recoverable|matching grant'
      || '|catalytic|de-?risk|crowd(ing)?[- ]in|mobili[sz](e|ed|es|ing|ation)? (private|commercial|more|over|of|\$|us)'
      || '|\mleverag(e|es|ed)\M|impact bond|risk[- ]shar|interest (rate )?subsid|buy[- ]?down|challenge fund|innovation fund'
      || '|test and transition|venture') then 'catalytic'
    else 'plain' end
$f$;

create or replace function public.register_count() returns jsonb
 language sql stable security definer set search_path to ''
as $f$
  select jsonb_build_object('deals', count(distinct coalesce(deal_group, id)) filter (where counted),
    'nations', count(distinct nation_slug) filter (where counted), 'preview', count(*) filter (where is_preview and counted),
    'grants', count(*) filter (where grant_kind = 'plain'), 'full', private.sees_register())
  from public.deals where same_as is null;
$f$;

do $mig$
declare src text; r record; n int;
begin
  for r in select * from (values
    (1, 'private.instrument_of', $q$when p_text ~* '\mgrants?\M|donation|\mgifts?\M' then 'Grant'$q$,
      $q$when p_text ~* '\mgrants?\M' and p_text ~* '\mloans?\M|\mIDA credits?\M|\mgrant and (IDA )?credit|\mcredit and grant' and p_text !~* '\mno loans?\M' then 'Loan'
    when p_text ~* '\mgrants?\M|donation|\mgifts?\M' then 'Grant'$q$),
    (2, 'private.standardize_deals', 'date_std = x.dt, capital_std = x.c', 'date_std = x.dt, capital_std = x.c, grant_kind = private.grant_kind_of(x.i, x.t)'),
    (3, 'private.standardize_deals', 'from (select id,', $q$from (select id, coalesce(deal, '') || ' . ' || coalesce(detail, '') || ' . ' || coalesce(note, '') as t,$q$),
    (4, 'private.standardize_deals', 'or d.capital_std is distinct from x.c)', 'or d.capital_std is distinct from x.c or d.grant_kind is distinct from private.grant_kind_of(x.i, x.t))'),
    (5, 'public.search_register', 'where d.same_as is null and (full_access or d.is_preview)',
      $q$where (case when 'grants:only' = any(coalesce(search_register.regions, '{}')) then d.same_as is null and d.grant_kind = 'plain' else d.counted end) and (full_access or d.is_preview)$q$),
    (6, 'public.register_overlap', 'and d.same_as is null and (full_access or d.is_preview)', 'and d.counted and (full_access or d.is_preview)'),
    (7, 'public.export_register', 'where d.same_as is null and (cardinality(export_register.standards)',
      $q$where (case when 'grants:only' = any(coalesce(export_register.regions, '{}')) then d.same_as is null and d.grant_kind = 'plain' else d.counted end) and (cardinality(export_register.standards)$q$),
    (8, 'public.register_sources', 'same_as is null', 'counted'),
    (9, 'public.site_snapshot', 'where dl.same_as is null and', 'where dl.counted and'),
    (10, 'public.nation_pulse', 'd.same_as is null', 'd.counted'),
    (11, 'public.data_room', $q$d.nation_slug = p_slug and d.source = 'register'),$q$, $q$d.nation_slug = p_slug and d.source = 'register' and d.counted),$q$),
    (12, 'private.build_pipeline', 'q.same_as is null', 'q.counted'),
    (13, 'private.build_deals', 'from public.deal_institutions di join public.deals d on d.id = di.deal_id', 'from public.deal_institutions di join public.deals d on d.id = di.deal_id and d.counted'),
    (14, 'private.build_deals', 'where id in (select id from public.deals order by position limit 12)', 'where id in (select id from public.deals where counted order by position limit 12)'),
    (15, 'private.build_deals', 'from public.deals d, unnest(d.standards) s) q', 'from public.deals d, unnest(d.standards) s where d.counted) q')
  ) as v(i, fn, a, b) order by i loop
    select count(*), max(pg_get_functiondef(p.oid)) into n, src from pg_proc p join pg_namespace s on s.oid = p.pronamespace
      where s.nspname || '.' || p.proname = r.fn;
    if n <> 1 then raise exception '% versions of %', n, r.fn; end if;
    if position(r.b in src) > 0 then continue; end if;
    if position(r.a in src) = 0 then raise exception 'line not found in %: %', r.fn, r.a; end if;
    execute replace(src, r.a, r.b);
  end loop;
end $mig$;

select private.standardize_deals();
update public.institutions i
set deals_count = coalesce(c.deals, 0), nations_count = coalesce(c.nations, 0), latest_deal = c.latest, synced_at = now()
from public.institutions i2
left join (select di.institution_id, count(*) as deals, count(distinct d.nation_slug) as nations,
                  max(make_date(d.year, coalesce(d.month, 1), 1)) as latest
           from public.deal_institutions di join public.deals d on d.id = di.deal_id and d.counted group by 1) c on c.institution_id = i2.id
where i.id = i2.id;
update public.deals set is_preview = false where is_preview and not counted;
