-- Deals reach the app within minutes, day and night (Preeti Sinha, 16 Dec 2026, "Yes" to a five-minute check).
-- Every five minutes the database reads the latest commit on main (the public commit feed, no key) and copies from
-- GitHub only when a Steward has changed something. The three-hourly copy stays as a backstop. One copy at a time.
create or replace function private.sync_if_changed(force boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare resp record; sha text; last text;
begin
  if not pg_try_advisory_xact_lock(hashtext('pn-sync-from-github')) then return 'busy'; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '20');
  select * into resp from extensions.http_get('https://github.com/preetisinha70-PN/perfect-nations/commits/main.atom');
  if resp.status = 200 then sha := substring(resp.content from 'Grit::Commit/([0-9a-f]{40})'); end if;
  select value->>'sha' into last from private.app_state where key = 'github_main';
  if not force and (sha is null or sha = last) then
    return coalesce('unchanged ' || left(sha, 8), 'feed ' || resp.status);
  end if;
  perform private.sync_all();
  if sha is not null then
    insert into private.app_state (key, value, updated_at) values ('github_main', jsonb_build_object('sha', sha, 'synced_at', now()), now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  end if;
  return 'synced ' || coalesce(left(sha, 8), '(forced)');
end $$;

select cron.schedule('pn-sync-when-changed', '*/5 * * * *', $c$set statement_timeout = '10min'; select private.sync_if_changed();$c$);
select cron.schedule('pn-sync-from-github', '17 */3 * * *', $c$set statement_timeout = '10min'; select private.sync_if_changed(true);$c$);
