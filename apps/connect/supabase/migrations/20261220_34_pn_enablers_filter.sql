-- 20 Dec 2026: the Enablers beside the seven BASE standards in the app's deal search.
-- Preeti Sinha, President and CEO: "are you adding the tab enablers in addition to base for the deals found on the app?"
--
-- 1. Every deal, Latest news and the Co-Designers' download accept 'Enablers' in the standards filter:
--    Every deal matches deals tagged with an Enabler kind (transport, digital, climate and resilience, trade and
--    business finance, governance, other); Latest news matches news deals with no BASE standard.
-- 2. private.retag_imports keeps an Enabler kind already set on an imported deal (for example 'climate' on a
--    climate-insurance fund) instead of writing 'other' over it every fifteen minutes.
-- The functions are changed in place (only the filter line), and the block stops if a line is not found.

do $mig$
declare
  src text;
  fn text;
  n int;
begin
  -- Every deal and its companions: d.standards && <fn>.standards
  foreach fn in array array['search_register', 'register_overlap', 'export_register'] loop
    select pg_get_functiondef(p.oid) into src from pg_proc p join pg_namespace s on s.oid = p.pronamespace
      where s.nspname = 'public' and p.proname = fn;
    n := (length(src) - length(replace(src, 'or d.standards && ' || fn || '.standards)', ''))) / length('or d.standards && ' || fn || '.standards)');
    if n = 0 then raise exception 'standards filter not found in public.%', fn; end if;
    src := replace(src, 'or d.standards && ' || fn || '.standards)',
      'or d.standards && ' || fn || '.standards or (''Enablers'' = any(' || fn || '.standards) and d.enabler is not null))');
    execute src;
  end loop;

  -- Latest news: a news deal with no BASE standard counts as an Enabler.
  select pg_get_functiondef('public.search_deals'::regproc) into src;
  if position('(cardinality(standards) = 0 or w.standard = any(standards))' in src) = 0
     or position('(cardinality(standards) = 0 or c.standard = any(standards))' in src) = 0 then
    raise exception 'standards filter not found in public.search_deals';
  end if;
  src := replace(src, '(cardinality(standards) = 0 or w.standard = any(standards))',
    '(cardinality(standards) = 0 or w.standard = any(standards) or (''Enablers'' = any(standards) and w.standard is null))');
  src := replace(src, '(cardinality(standards) = 0 or c.standard = any(standards))',
    '(cardinality(standards) = 0 or c.standard = any(standards) or (''Enablers'' = any(standards) and c.standard is null))');
  execute src;
end
$mig$;

create or replace function private.retag_imports()
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare std jsonb; n int; s int;
begin
  select value into std from private.rules where key = 'standards';
  if std is null then return jsonb_build_object('error', 'standard rules not loaded'); end if;
  update public.deals set standards_sector = coalesce(standards, '{}') where source <> 'register' and standards_sector is null;
  get diagnostics s = row_count;
  with x as (
    select d.id,
           coalesce(d.deal, '') || ' . ' || replace(coalesce(d.detail, ''), ' · ' || split_part(coalesce(d.detail, ''), ' · ', 2) || ' · ', ' · ') || ' . ' || coalesce(d.summary, '') || ' . ' || coalesce(d.note, '') || ' . ' || coalesce(d.company, '') as t,
           coalesce(d.detail, '') as d, d.deal, d.standards_sector as sector, d.enabler as en_old
    from public.deals d where d.source <> 'register'
  ), y as (
    select x.id, x.t, x.d, x.sector, x.en_old, private.standards_of(x.t, x.deal, std) as words from x
  ), z as (
    select y.id,
      case
        when cardinality(y.words) > 0 then y.words
        when y.sector = array['Livelihood'] and y.d ~* '· (Financial Markets|Funds|Finance and Insurance) ·'
             and not (y.t ~* '\msmall|\mSMEs?\M|MSMEs?|\mmicro|women|\mfemale|housing|mortgage|farmer|agri|inclusive|entrepreneur')
          then '{}'::text[]
        else y.sector end as st,
      case
        when cardinality(y.words) > 0 then null
        when y.sector = array['Livelihood'] and y.d ~* '· (Financial Markets|Funds|Finance and Insurance) ·'
             and not (y.t ~* '\msmall|\mSMEs?\M|MSMEs?|\mmicro|women|\mfemale|housing|mortgage|farmer|agri|inclusive|entrepreneur')
          then 'trade'
        -- 20 Dec 2026: keep an Enabler kind already set (transport, digital, climate, trade, governance).
        when cardinality(y.sector) = 0 then coalesce(nullif(y.en_old, 'other'), 'other')
        else null end as en
    from y
  )
  update public.deals d set standards = z.st, enabler = z.en
  from z where d.id = z.id and (d.standards is distinct from z.st or d.enabler is distinct from z.en);
  get diagnostics n = row_count;
  return jsonb_build_object('sector_kept', s, 'retagged', n);
end
$function$;
