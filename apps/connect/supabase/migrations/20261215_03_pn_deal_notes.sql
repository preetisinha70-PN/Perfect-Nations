-- The Perfect Nations term sheets (Deal Notes) from data/state-of-nations.json, so a deal page can show the full deal.
-- Public, like the State of Nations page that already shows them. Refreshed with the wire every 3 hours.
create table if not exists public.deal_notes (
  no integer primary key,
  kind text,
  slug text,
  title text,
  kicker text,
  published_on date,
  nation text,
  standards text[] not null default '{}',
  standfirst text,
  figure text,
  caption text,
  terms jsonb not null default '[]',
  unstated text[] not null default '{}',
  view text,
  wire_url text,
  wire_id text,
  sources jsonb not null default '[]',
  challenge text,
  advises text,
  body jsonb,
  figures jsonb,
  kick text,
  synced_at timestamptz not null default now()
);
create index if not exists deal_notes_wire_id_idx on public.deal_notes (wire_id);
alter table public.deal_notes enable row level security;
drop policy if exists deal_notes_read on public.deal_notes;
create policy deal_notes_read on public.deal_notes for select to anon, authenticated using (true);
revoke all on public.deal_notes from anon, authenticated;
grant select on public.deal_notes to anon, authenticated;

create or replace function private.sync_deal_notes(j jsonb)
returns jsonb
language plpgsql
set search_path to ''
as $function$
begin
  delete from public.deal_notes;
  insert into public.deal_notes (no, kind, slug, title, kicker, published_on, nation, standards, standfirst, figure, caption,
    terms, unstated, view, wire_url, wire_id, sources, challenge, advises, body, figures, kick)
  select (x->>'no')::int, x->>'kind', x->>'slug', x->>'title', x->>'kicker', private.try_date(x->>'date'), x->>'nation',
         array(select jsonb_array_elements_text(case when jsonb_typeof(x->'standards') = 'array' then x->'standards' else '[]' end)),
         x->>'standfirst', x->>'figure', x->>'caption',
         case when jsonb_typeof(x->'terms') = 'array' then x->'terms' else '[]' end,
         array(select jsonb_array_elements_text(case when jsonb_typeof(x->'unstated') = 'array' then x->'unstated' else '[]' end)),
         x->>'view', nullif(x->>'wire', ''),
         (select w.id from public.capital_wire w
           where w.url = x->>'wire'
              or w.url in (select s->>'url' from jsonb_array_elements(case when jsonb_typeof(x->'sources') = 'array' then x->'sources' else '[]' end) s)
           order by (w.url = coalesce(x->>'wire', '')) desc, w.position limit 1),
         case when jsonb_typeof(x->'sources') = 'array' then x->'sources' else '[]' end,
         x->>'challenge', x->>'advises', x->'body', x->'figures', x->>'kick'
  from jsonb_array_elements(coalesce(j->'deals', '[]')) t(x)
  where x ? 'no'
  on conflict (no) do nothing;
  return jsonb_build_object('deal_notes', (select count(*) from public.deal_notes),
                            'linked_to_wire', (select count(*) from public.deal_notes where wire_id is not null));
end $function$;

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
  return jsonb_build_object('wire', (select count(*) from public.capital_wire)) || private.sync_deal_notes(j);
end $function$;
