-- The deal database (16 Dec 2026): every impact bond from the INDIGO Impact Bond Dataset (Government Outcomes Lab,
-- University of Oxford, CC BY 4.0) through the Edge Function pn-deal-import-indigo. A source with its own Edge Function
-- is reached as pn-deal-import-<source>; IFC and DFC stay in pn-deal-import. INDIGO refreshes every Sunday 07:53 UTC.
create or replace function private.run_deal_import(p_source text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare resp record; run_id bigint; body jsonb;
  fn text := case when p_source in ('ifc', 'dfc') then 'pn-deal-import' else 'pn-deal-import-' || p_source end;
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
end $$;
revoke all on function private.run_deal_import(text) from public, anon, authenticated;
select cron.schedule('pn-deal-import-indigo', '53 7 * * 0', $c$select private.run_deal_import('indigo')$c$);
