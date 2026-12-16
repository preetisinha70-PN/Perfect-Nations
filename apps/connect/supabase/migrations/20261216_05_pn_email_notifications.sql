-- 16 Dec 2026, applied to the live database as pn_email_notifications.
-- Notifications and topic alerts also go to members' email (the Steward-General, 16 Dec 2026), from
-- contact@perfectnations.com, through the Edge Function pn-email-notes. Each member chooses: as they happen (bundled,
-- at most one email every five minutes), once a day (8 am New York time) or never. Message content never travels by
-- email. The mailbox password is the Edge Function secret PN_SMTP_PASSWORD, added by the Steward-General.
alter table public.members add column if not exists email_notes text not null default 'instant';
do $$ begin
  alter table public.members add constraint members_email_notes_check check (email_notes in ('instant', 'daily', 'off'));
exception when duplicate_object then null; end $$;
grant update (email_notes) on public.members to authenticated;

alter table public.notifications add column if not exists emailed_at timestamptz;
create index if not exists notifications_email_todo on public.notifications (created_at) where emailed_at is null;

create or replace function private.email_kick()
returns void language plpgsql security definer set search_path = '' as $$
declare resp record;
begin
  if not exists (select 1 from public.notifications where emailed_at is null and created_at > now() - interval '2 days') then return; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '58');
  select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-email-notes', '{}', 'application/json');
  insert into private.app_state (key, value, updated_at)
  values ('email_notes', jsonb_build_object('status', resp.status, 'body', left(resp.content, 300), 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
exception when others then
  insert into private.app_state (key, value, updated_at)
  values ('email_notes', jsonb_build_object('error', sqlerrm, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;
revoke all on function private.email_kick() from public;

select cron.schedule('pn-email-notes', '*/5 * * * *', 'select private.email_kick();');
