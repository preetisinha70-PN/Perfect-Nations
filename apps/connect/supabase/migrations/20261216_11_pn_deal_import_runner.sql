-- The deal database (16 Dec 2026): runs one open-data import (Edge Function pn-deal-import) and logs it in
-- private.import_runs. pg_cron: IFC every Sunday at 07:23 UTC, DFC on the first of each month at 07:41 UTC.
create or replace function private.run_deal_import(p_source text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare resp record; run_id bigint; body jsonb;
begin
  insert into private.import_runs (source) values (p_source) returning id into run_id;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '140');
  select * into resp from extensions.http_post(
    'https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-deal-import',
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
end $$;
revoke all on function private.run_deal_import(text) from public, anon, authenticated;

select cron.schedule('pn-deal-import-ifc', '23 7 * * 0', $c$select private.run_deal_import('ifc')$c$);
select cron.schedule('pn-deal-import-dfc', '41 7 1 * *', $c$select private.run_deal_import('dfc')$c$);
