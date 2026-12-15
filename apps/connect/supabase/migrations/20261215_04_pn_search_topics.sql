-- Perfect Nations app: deal search (words and meaning) and saved topics with alerts (15 Dec 2026).
-- deal_search keeps one row per deal ever seen on the wire, across the 3-hourly refresh (wire ids are stable):
-- the text that is searched (the deal, its facts and its term sheet), a word index, and a meaning vector made by
-- the gte-small model inside the pn-search Edge Function. saved_topics are a member's searches; when a new deal
-- matches one, the member gets a notification.

create extension if not exists vector with schema extensions;

create table if not exists public.deal_search (
  wire_id text primary key,
  doc text not null,
  doc_hash text not null,
  fts tsvector generated always as (to_tsvector('english', doc)) stored,
  embedding extensions.vector(384),
  embedded_hash text,
  needs_embedding boolean generated always as (embedded_hash is distinct from doc_hash) stored,
  first_seen_at timestamptz not null default now(),
  alerted_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists deal_search_fts_idx on public.deal_search using gin (fts);
create index if not exists deal_search_needs_idx on public.deal_search (needs_embedding) where needs_embedding;
alter table public.deal_search enable row level security;
revoke all on public.deal_search from anon, authenticated;

-- Words typed so far, each matched as the start of a word ("gree bon" finds "green bonds").
create or replace function private.prefix_tsquery(q text)
returns tsquery
language plpgsql
immutable
set search_path to ''
as $function$
declare words text[]; tq tsquery;
begin
  words := array(select t from regexp_split_to_table(lower(coalesce(q, '')), '[^[:alnum:]]+') t where t <> '' limit 8);
  if cardinality(words) = 0 then return null; end if;
  tq := to_tsquery('english', array_to_string(array(select w || ':*' from unnest(words) w), ' & '));
  if tq::text = '' then return null; end if;
  return tq;
end $function$;

-- The searchable text of every deal on the wire, with its term sheet when there is one.
create or replace function private.refresh_deal_search()
returns jsonb
language plpgsql
set search_path to ''
as $function$
declare n_new int; n_changed int;
begin
  with docs as (
    select w.id,
      concat_ws(' . ', w.title, w.deal_type, w.source, w.agency, w.place, array_to_string(w.nations, ', '), w.region,
        w.standard, case when w.standard is not null then w.standard || ' BASE standard' end,
        case w.capital when 'private' then 'private capital' when 'public' then 'public capital' end,
        case when w.sovereign then 'nation-led sovereign deal' end,
        array_to_string(w.arrangers, ', '),
        n.title, n.kicker, n.standfirst, n.caption,
        (select string_agg((t ->> 0) || ': ' || (t ->> 1), ' . ') from jsonb_array_elements(coalesce(n.terms, '[]')) t),
        n.challenge, n.advises, n.view) as doc
    from public.capital_wire w
    left join lateral (select * from public.deal_notes d where d.wire_id = w.id order by d.no desc limit 1) n on true
  ), up as (
    insert into public.deal_search as s (wire_id, doc, doc_hash)
    select id, doc, md5(doc) from docs
    on conflict (wire_id) do update set doc = excluded.doc, doc_hash = excluded.doc_hash, updated_at = now()
      where s.doc_hash is distinct from excluded.doc_hash
    returning (xmax = 0) as inserted
  )
  select count(*) filter (where inserted), count(*) filter (where not inserted) into n_new, n_changed from up;
  return jsonb_build_object('search_new', n_new, 'search_changed', n_changed);
end $function$;

-- Search: topic buttons narrow the wire; words and meaning rank what is left. Without words, newest first.
create or replace function public.search_deals(
  q text default '',
  standards text[] default '{}',
  regions text[] default '{}',
  types text[] default '{}',
  capital text default null,
  nation_led boolean default false,
  q_embedding extensions.vector(384) default null,
  lim integer default 60
)
returns table (deal jsonb, score real, how text)
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare tq tsquery := private.prefix_tsquery(q); top_sim real;
begin
  lim := least(greatest(coalesce(lim, 60), 1), 200);
  if tq is null and q_embedding is null then
    return query
      select to_jsonb(w), 0::real, 'topics'::text
      from public.capital_wire w
      where (cardinality(standards) = 0 or w.standard = any(standards))
        and (cardinality(regions) = 0 or w.region = any(regions))
        and (cardinality(types) = 0 or w.deal_type = any(types))
        and (search_deals.capital is null or w.capital = search_deals.capital)
        and (not nation_led or w.sovereign is true)
      order by w.published_on desc nulls last, w.position
      limit lim;
    return;
  end if;
  if q_embedding is not null then
    select max(1 - (s.embedding <=> q_embedding)) into top_sim from public.deal_search s where s.embedding is not null;
  end if;
  return query
    with base as (
      select w.* from public.capital_wire w
      where (cardinality(standards) = 0 or w.standard = any(standards))
        and (cardinality(regions) = 0 or w.region = any(regions))
        and (cardinality(types) = 0 or w.deal_type = any(types))
        and (search_deals.capital is null or w.capital = search_deals.capital)
        and (not nation_led or w.sovereign is true)
    ), kw as (
      select b.id, row_number() over (order by ts_rank(s.fts, tq) desc, b.published_on desc) rk
      from base b join public.deal_search s on s.wire_id = b.id
      where tq is not null and s.fts @@ tq
    ), sem as (
      select b.id, 1 - (s.embedding <=> q_embedding) sim, row_number() over (order by s.embedding <=> q_embedding) rk
      from base b join public.deal_search s on s.wire_id = b.id
      where q_embedding is not null and s.embedding is not null
        and 1 - (s.embedding <=> q_embedding) >= greatest(0.80, coalesce(top_sim, 1) - 0.06)
    ), fused as (
      select coalesce(kw.id, sem.id) id,
             (coalesce(1.0 / (10 + kw.rk), 0) + coalesce(1.0 / (10 + sem.rk), 0))::real sc,
             case when kw.id is not null and sem.id is not null then 'words and meaning'
                  when kw.id is not null then 'words' else 'meaning' end hw
      from kw full join sem on sem.id = kw.id
    )
    select to_jsonb(b), f.sc, f.hw
    from fused f join base b on b.id = f.id
    order by f.sc desc, b.published_on desc
    limit lim;
end $function$;
revoke all on function public.search_deals(text, text[], text[], text[], text, boolean, extensions.vector, integer) from public;
grant execute on function public.search_deals(text, text[], text[], text[], text, boolean, extensions.vector, integer) to anon, authenticated, service_role;

-- A member's saved topics.
create table if not exists public.saved_topics (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references public.members(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  q text not null default '' check (char_length(q) <= 200),
  standards text[] not null default '{}',
  regions text[] not null default '{}',
  types text[] not null default '{}',
  capital text check (capital in ('public', 'private')),
  nation_led boolean not null default false,
  alerts boolean not null default true,
  embedding extensions.vector(384),
  created_at timestamptz not null default now()
);
create index if not exists saved_topics_member_idx on public.saved_topics (member_id);
alter table public.saved_topics enable row level security;
drop policy if exists saved_topics_own_read on public.saved_topics;
create policy saved_topics_own_read on public.saved_topics for select to authenticated using (member_id = (select auth.uid()));
drop policy if exists saved_topics_own_insert on public.saved_topics;
create policy saved_topics_own_insert on public.saved_topics for insert to authenticated
  with check (member_id = (select auth.uid()) and (select count(*) from public.saved_topics t where t.member_id = (select auth.uid())) < 20);
drop policy if exists saved_topics_own_update on public.saved_topics;
create policy saved_topics_own_update on public.saved_topics for update to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()));
drop policy if exists saved_topics_own_delete on public.saved_topics;
create policy saved_topics_own_delete on public.saved_topics for delete to authenticated using (member_id = (select auth.uid()));
revoke all on public.saved_topics from anon, authenticated;
grant select (id, member_id, name, q, standards, regions, types, capital, nation_led, alerts, created_at) on public.saved_topics to authenticated;
grant insert (name, q, standards, regions, types, capital, nation_led, alerts) on public.saved_topics to authenticated;
grant update (name, alerts) on public.saved_topics to authenticated;
grant delete on public.saved_topics to authenticated;

-- Notifications learn a new kind: a new deal for one of your topics.
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind = any (array['like', 'comment', 'connect_request', 'connect_accept', 'room_reply', 'moderation', 'topic']));

-- Alerts: each new deal (once it has its meaning vector) is checked against every topic with alerts on.
create or replace function public.run_topic_alerts()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare sent int := 0; n int; t record;
begin
  for t in select * from public.saved_topics where alerts loop
    insert into public.notifications (member_id, kind, wire_id, body)
    select t.member_id, 'topic', w.id, 'New deal for your topic “' || t.name || '”: ' || left(w.title, 160)
    from public.deal_search s
    join public.capital_wire w on w.id = s.wire_id
    where s.alerted_at is null and s.embedding is not null and s.first_seen_at > t.created_at
      and (cardinality(t.standards) = 0 or w.standard = any(t.standards))
      and (cardinality(t.regions) = 0 or w.region = any(t.regions))
      and (cardinality(t.types) = 0 or w.deal_type = any(t.types))
      and (t.capital is null or w.capital = t.capital)
      and (not t.nation_led or w.sovereign is true)
      and (t.q = ''
           or s.fts @@ private.prefix_tsquery(t.q)
           or (t.embedding is not null and 1 - (s.embedding <=> t.embedding) >= 0.85))
    order by w.published_on desc
    limit 5;
    get diagnostics n = row_count;
    sent := sent + n;
  end loop;
  update public.deal_search set alerted_at = now() where alerted_at is null and embedding is not null;
  return jsonb_build_object('alerts', sent);
end $function$;
revoke all on function public.run_topic_alerts() from public, anon, authenticated;
grant execute on function public.run_topic_alerts() to service_role;

-- The wire refresh also refreshes the search text.
create or replace function private.sync_wire()
returns jsonb
language plpgsql
set search_path to ''
as $function$
declare j jsonb;
begin
  j := private.fetch_json('data/state-of-nations.json');
  delete from public.capital_wire;
  insert into public.capital_wire (id, published_on, source, deal_type, title, url, parties, agency, place, nations, region,
    capital, standard, arrangers, arrangers_source, sovereign, position)
  select md5(concat_ws('|', x->>'url', x->>'title')), private.try_date(x->>'date'), x->>'source', x->>'type', x->>'title',
         x->>'url', array(select jsonb_array_elements_text(coalesce(x->'by', '[]'))), nullif(x->>'agency', ''), x->>'where',
         array(select jsonb_array_elements_text(coalesce(x->'nations', '[]'))), x->>'region', x->>'capital', x->>'standard',
         array(select jsonb_array_elements_text(coalesce(x->'arrangers', '[]'))), nullif(x->>'arrangers_source', ''),
         (x->>'sovereign')::boolean, o::int
  from jsonb_array_elements(coalesce(j->'wire', '[]')) with ordinality t(x, o)
  on conflict do nothing;
  return jsonb_build_object('wire', (select count(*) from public.capital_wire)) || private.sync_deal_notes(j)
         || private.refresh_deal_search();
end $function$;

-- Wake pn-search when deals wait for their meaning vector (every minute; does nothing when none wait).
create or replace function private.search_kick()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare resp record;
begin
  if not exists (select 1 from public.deal_search where needs_embedding or (alerted_at is null and embedding is not null)) then
    return;
  end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '55');
  select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-search', '{"mode":"index"}', 'application/json');
  insert into private.app_state (key, value, updated_at)
       values ('search_index', jsonb_build_object('status', resp.status, 'body', left(resp.content, 300), 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
exception when others then
  insert into private.app_state (key, value, updated_at) values ('search_index', jsonb_build_object('error', sqlerrm, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $function$;

select private.refresh_deal_search();
-- The deals already on the wire do not send alerts; only deals that arrive from now on do.
update public.deal_search set alerted_at = now() where alerted_at is null;

select cron.unschedule('pn-search-index') where exists (select 1 from cron.job where jobname = 'pn-search-index');
select cron.schedule('pn-search-index', '* * * * *', 'select private.search_kick();');
