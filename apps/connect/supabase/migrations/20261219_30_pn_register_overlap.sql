-- Applied 19 Dec 2026 (migration register_overlap_for_search), approved by Preeti Sinha.
-- Her words: "So all search results, it should say found 111 deals. You should not have the line 0 deals found in the
-- latest news." A search in Latest news now shows the Latest news deals it finds and, below them, every deal in Every deal
-- that names the words, with one count for both. This returns the Every deal rows that are the same deals as the Latest
-- news deals shown (their wire row, or the deal a wire item was attached to) and that the words also find, so the app shows
-- each deal once and counts it once. Visitors are held to the preview, as in public.search_register.
create or replace function public.register_overlap(q text, wire_ids text[])
returns text[]
language sql
stable
security definer
set search_path to ''
as $function$
  with w as (select unnest(coalesce(wire_ids, '{}'::text[])) wid),
  d as (
    select x.id, x.same_as from public.deals x
    where x.id = any(array(select 'wire:' || w.wid from w)) or (x.wire->>'id') = any(array(select w.wid from w))
  )
  select coalesce(array_agg(distinct r.id), '{}'::text[])
  from d
  join public.deals r on r.id = coalesce(d.same_as, d.id)
  join public.register_search s on s.deal_id = r.id
  where r.same_as is null
    and (private.sees_register() or r.is_preview)
    and s.fts @@ private.prefix_tsquery(q)
$function$;
revoke all on function public.register_overlap(text, text[]) from public;
grant execute on function public.register_overlap(text, text[]) to anon, authenticated;
