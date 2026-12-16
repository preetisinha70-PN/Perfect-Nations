-- Perfect Nations app: every deal of the capital instruments registers (3,290 in 195 nations on 16 Dec 2026).
-- Preeti Sinha, 15 Dec 2026, 11.52 pm: "Make all the 3279+ deals available on the app", for signed-in members
-- (her choice). Visitors keep the preview lines; the PN Pipeline, downloads and alerts stay in the Deal Maker Portal.

-- 1. Who sees every deal: Deal Makers and admins (as before), and now every signed-in Community member.
create policy "Community members see every deal" on public.deals for select to authenticated
  using (exists (select 1 from public.members m where m.id = (select auth.uid())));

create or replace function private.sees_register()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_deal_maker() or exists (select 1 from public.members m where m.id = (select auth.uid()));
$$;

-- How many deals there are (a count, never the deals), so a visitor can see what joining opens.
create or replace function public.register_count()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('deals', count(*), 'nations', count(distinct nation_slug), 'preview', count(*) filter (where is_preview),
                            'full', private.sees_register())
  from public.deals;
$$;
grant execute on function public.register_count() to anon, authenticated;

-- 2. Words and meaning for every deal: the deal, nation, region, amount, status, funders, standards, summary, detail
-- and note in one text; its meaning vector is filled by the pn-search Edge Function ("index"), a few deals a call.
create table if not exists public.register_search (
  deal_id text primary key,
  doc text not null,
  doc_hash text not null,
  fts tsvector generated always as (to_tsvector('english', doc)) stored,
  embedding extensions.vector(384),
  embedded_hash text,
  needs_embedding boolean generated always as (embedded_hash is distinct from doc_hash) stored,
  updated_at timestamptz not null default now()
);
alter table public.register_search enable row level security; -- no policies: read through search_register only
create index if not exists register_search_fts on public.register_search using gin (fts);
create index if not exists register_search_todo on public.register_search (deal_id) where needs_embedding;

create or replace function private.refresh_register_search(force boolean default false)
returns integer language plpgsql security definer set search_path = '' as $$
declare cur timestamptz; last timestamptz; n int;
begin
  select max(synced_at) into cur from public.deals;
  select (value->>'synced_at')::timestamptz into last from private.app_state where key = 'register_search';
  if not force and last is not null and cur is not null and cur <= last then return 0; end if;
  with docs as (
    select d.id, concat_ws(' . ', d.deal, nt.name, nt.region, d.amount, d.status, array_to_string(d.funders, ', '),
             array_to_string(d.named_parties, ', '), d.enabler, array_to_string(d.standards, ', '), d.summary, d.detail, d.note) as doc
    from public.deals d left join public.nations nt on nt.slug = d.nation_slug
  ), up as (
    insert into public.register_search as s (deal_id, doc, doc_hash)
    select id, doc, md5(doc) from docs
    on conflict (deal_id) do update set doc = excluded.doc, doc_hash = excluded.doc_hash, updated_at = now()
      where s.doc_hash is distinct from excluded.doc_hash
    returning 1
  ) select count(*) into n from up;
  delete from public.register_search s where not exists (select 1 from public.deals d where d.id = s.deal_id);
  insert into private.app_state (key, value, updated_at) values ('register_search', jsonb_build_object('synced_at', cur, 'changed', n), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return n;
end $$;

-- 3. The search. Members see every deal; visitors see the preview lines. Words and meaning are fused by rank, as in
-- search_deals; with no words, the newest deals first. total is the number of deals that match.
create or replace function public.search_register(q text default '', standards text[] default '{}', regions text[] default '{}',
  nation text default null, q_embedding extensions.vector default null, lim integer default 30, off integer default 0)
returns table (deal jsonb, score real, how text, total bigint)
language plpgsql stable security definer set search_path = extensions, pg_temp as $$
declare tq tsquery := private.prefix_tsquery(q); top_sim real; full_access boolean := private.sees_register();
begin
  lim := least(greatest(coalesce(lim, 30), 1), 100);
  off := greatest(coalesce(off, 0), 0);
  if tq is null and q_embedding is null then
    return query
      select (to_jsonb(d) - 'search') || jsonb_build_object('nation', nt.name, 'region', nt.region), 0::real, 'list'::text, count(*) over ()
      from public.deals d left join public.nations nt on nt.slug = d.nation_slug
      where (full_access or d.is_preview)
        and (cardinality(search_register.standards) = 0 or d.standards && search_register.standards)
        and (cardinality(search_register.regions) = 0 or nt.region = any(search_register.regions))
        and (search_register.nation is null or d.nation_slug = search_register.nation)
      order by d.year desc nulls last, d.month desc nulls last, d.register_position
      limit lim offset off;
    return;
  end if;
  if q_embedding is not null then
    select max(1 - (s.embedding <=> q_embedding)) into top_sim from public.register_search s where s.embedding is not null;
  end if;
  return query
    with base as (
      select d.*, nt.name as nation_name, nt.region as nation_region
      from public.deals d left join public.nations nt on nt.slug = d.nation_slug
      where (full_access or d.is_preview)
        and (cardinality(search_register.standards) = 0 or d.standards && search_register.standards)
        and (cardinality(search_register.regions) = 0 or nt.region = any(search_register.regions))
        and (search_register.nation is null or d.nation_slug = search_register.nation)
    ), kw as (
      select b.id, row_number() over (order by ts_rank(s.fts, tq) desc, b.year desc nulls last, b.month desc nulls last) rk
      from base b join public.register_search s on s.deal_id = b.id
      where tq is not null and s.fts @@ tq
    ), sem as (
      select b.id, row_number() over (order by s.embedding <=> q_embedding) rk
      from base b join public.register_search s on s.deal_id = b.id
      where q_embedding is not null and s.embedding is not null
        and 1 - (s.embedding <=> q_embedding) >= greatest(0.80, coalesce(top_sim, 1) - 0.05)
    ), fused as (
      select coalesce(kw.id, sem.id) id,
             (coalesce(1.0 / (10 + kw.rk), 0) + coalesce(1.0 / (10 + sem.rk), 0))::real sc,
             case when kw.id is not null and sem.id is not null then 'words and meaning'
                  when kw.id is not null then 'words' else 'meaning' end hw
      from kw full join sem on sem.id = kw.id
    )
    select (to_jsonb(b) - 'search' - 'nation_name' - 'nation_region') || jsonb_build_object('nation', b.nation_name, 'region', b.nation_region),
           f.sc, f.hw, count(*) over ()
    from fused f join base b on b.id = f.id
    order by f.sc desc, b.year desc nulls last, b.month desc nulls last
    limit lim offset off;
end $$;
grant execute on function public.search_register(text, text[], text[], text, extensions.vector, integer, integer) to anon, authenticated;

-- 4. The minute job also keeps the register's words current and its meaning vectors filled.
create or replace function private.search_kick()
returns void language plpgsql security definer set search_path = '' as $$
declare resp record; i int := 0; fails int := 0; t0 timestamptz := clock_timestamp();
begin
  perform private.refresh_register_search();
  loop
    exit when i >= 6 or fails >= 3 or clock_timestamp() - t0 > interval '40 seconds';
    exit when not exists (select 1 from public.deal_search where needs_embedding or (alerted_at is null and embedding is not null))
          and not exists (select 1 from public.register_search where needs_embedding);
    i := i + 1;
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '30');
    select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-search', '{"mode":"index"}', 'application/json');
    if resp.status <> 200 then fails := fails + 1; end if;
    insert into private.app_state (key, value, updated_at)
         values ('search_index', jsonb_build_object('status', resp.status, 'body', left(resp.content, 300), 'calls', i, 'fails', fails, 'checked', now()), now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  end loop;
exception when others then
  insert into private.app_state (key, value, updated_at) values ('search_index', jsonb_build_object('error', sqlerrm, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;
