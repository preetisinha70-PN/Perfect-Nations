-- Perfect Nations app: every deal in English, French and Spanish (15 Dec 2026).
-- deal_text keeps, for each deal on the wire, its headline in English (for headlines published in another language),
-- and its headline, instrument and term sheet in French and Spanish. pn-deal-lang fills it, newest deals first,
-- woken every minute while anything waits; a deal whose text changes is translated again.

create table if not exists public.deal_text (
  wire_id text not null,
  lang text not null check (lang in ('en', 'fr', 'es')),
  src_hash text not null,
  title text,
  deal_type text,
  note jsonb,
  updated_at timestamptz not null default now(),
  primary key (wire_id, lang)
);
alter table public.deal_text enable row level security;
create policy "Anyone reads deal translations" on public.deal_text for select to anon, authenticated using (true);
revoke all on public.deal_text from anon, authenticated;
grant select on public.deal_text to anon, authenticated;

-- What still needs translating: English headlines first, then the newest deals.
create or replace function public.deal_text_todo(lim integer default 20)
returns table (wire_id text, lang text, src_hash text, src jsonb)
language sql
stable
security definer
set search_path to ''
as $function$
  with src as (
    select w.id, w.published_on,
           jsonb_build_object('title', w.title, 'deal_type', w.deal_type,
             'note', case when n.no is not null then jsonb_build_object('title', n.title, 'kicker', n.kicker, 'standfirst', n.standfirst,
               'caption', n.caption, 'terms', n.terms, 'unstated', to_jsonb(n.unstated), 'view', n.view) end) as j
    from public.capital_wire w
    left join lateral (select * from public.deal_notes d where d.wire_id = w.id order by d.no desc limit 1) n on true
  ), want as (
    select s.id, s.published_on, l.lang,
           md5(case when l.lang = 'en' then coalesce(s.j ->> 'title', '') else s.j::text end) as h,
           case when l.lang = 'en' then jsonb_build_object('title', s.j ->> 'title') else s.j end as j
    from src s cross join (values ('en'), ('fr'), ('es')) l(lang)
  )
  select w.id, w.lang, w.h, w.j
  from want w
  left join public.deal_text t on t.wire_id = w.id and t.lang = w.lang
  where t.src_hash is distinct from w.h
  order by (w.lang = 'en') desc, w.published_on desc nulls last, w.id
  limit greatest(1, least(coalesce(lim, 20), 200));
$function$;
revoke all on function public.deal_text_todo(integer) from public, anon, authenticated;
grant execute on function public.deal_text_todo(integer) to service_role;

create or replace function private.lang_kick()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare resp record;
begin
  if not exists (select 1 from public.deal_text_todo(1)) then return; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '58');
  select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-deal-lang', '{"mode":"index"}', 'application/json');
  insert into private.app_state (key, value, updated_at)
       values ('deal_lang', jsonb_build_object('status', resp.status, 'body', left(resp.content, 300), 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
exception when others then
  insert into private.app_state (key, value, updated_at) values ('deal_lang', jsonb_build_object('error', sqlerrm, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $function$;

select cron.schedule('pn-deal-lang', '* * * * *', 'select private.lang_kick();');

-- French and Spanish are translated from the English headline, and a deal whose translation failed waits at the back
-- of the queue (so one hard deal never holds up the others). French and Spanish are translated from the English headline (so a headline first published in French or Spanish is
-- still put into the other languages).
create or replace function public.deal_text_todo(lim integer default 20)
returns table (wire_id text, lang text, src_hash text, src jsonb)
language sql
stable
security definer
set search_path to ''
as $function$
  with src as (
    select w.id, w.published_on, w.title as original,
           jsonb_build_object('title', coalesce((select e.title from public.deal_text e where e.wire_id = w.id and e.lang = 'en'), w.title),
             'deal_type', w.deal_type,
             'note', case when n.no is not null then jsonb_build_object('title', n.title, 'kicker', n.kicker, 'standfirst', n.standfirst,
               'caption', n.caption, 'terms', n.terms, 'unstated', to_jsonb(n.unstated), 'view', n.view) end) as j
    from public.capital_wire w
    left join lateral (select * from public.deal_notes d where d.wire_id = w.id order by d.no desc limit 1) n on true
  ), want as (
    select s.id, s.published_on, l.lang,
           md5(case when l.lang = 'en' then coalesce(s.original, '') else s.j::text end) as h,
           case when l.lang = 'en' then jsonb_build_object('title', s.original) else s.j end as j
    from src s cross join (values ('en'), ('fr'), ('es')) l(lang)
  )
  select w.id, w.lang, w.h, w.j
  from want w
  left join public.deal_text t on t.wire_id = w.id and t.lang = w.lang
  where t.src_hash is distinct from w.h
  order by (w.lang = 'en') desc, coalesce(t.src_hash = 'failed', false), w.published_on desc nulls last, w.id
  limit greatest(1, least(coalesce(lim, 20), 200));
$function$;
