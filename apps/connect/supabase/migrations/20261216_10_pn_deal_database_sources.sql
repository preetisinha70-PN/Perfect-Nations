-- The deal database (the Steward-General, 16 Dec 2026): public.deals also holds deals imported from open data
-- (source 'ifc', 'dfc', ...), beside the capital instruments register deals (source 'register'). The register sync
-- (private.build_deals) now deletes only register rows, so imported deals survive it. Runs are logged.
alter table public.deals add column if not exists source text not null default 'register';
alter table public.deals add column if not exists source_id text;
alter table public.deals add column if not exists capital text check (capital is null or capital in ('public', 'private'));
alter table public.deals add column if not exists instrument text;
alter table public.deals add column if not exists company text;
alter table public.deals add column if not exists imported_at timestamptz;
create unique index if not exists deals_source_source_id on public.deals (source, source_id) where source <> 'register';
create index if not exists deals_source on public.deals (source);

do $$
declare def text := pg_get_functiondef('private.build_deals'::regproc);
begin
  if position('t.source = ''register''' in def) = 0 then
    def := replace(def, 'delete from public.deals t where not exists', 'delete from public.deals t where t.source = ''register'' and not exists');
    execute def;
  end if;
end $$;

create table if not exists private.import_runs (
  id bigserial primary key, source text not null, started_at timestamptz not null default now(), finished_at timestamptz,
  fetched integer, upserted integer, skipped integer, note text);
alter table private.import_runs enable row level security;
