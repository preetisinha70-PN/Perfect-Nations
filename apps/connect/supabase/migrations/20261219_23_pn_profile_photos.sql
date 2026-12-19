-- Perfect Nations app: profile photos (19 Dec 2026).
-- Preeti Sinha, President and CEO, 19 Dec 2026, 9.54 am New York: "I need to be able to upload my profile photo.
-- Please add feature".
-- Like every photo in the Community (her rule of 15 Dec 2026), a profile photo is checked by the AI reviewer before
-- others see it. The member sees the new photo at once, marked while it waits; everyone else keeps seeing the old
-- photo (or the initials) until the check passes. members.avatar_path only ever holds a checked photo, so it is set by
-- the reviewer alone. Files: the public bucket post-photos, under <member id>/profile/.

-- 1. Members can no longer write avatar_path themselves.
revoke update (avatar_path) on public.members from authenticated;

-- 2. Uploads to the member's own profile folder: any signed-in member whose posting is not paused (a new member may
--    add a photo before accepting the Community Rules).
drop policy if exists "Members upload their own profile photo" on storage.objects;
create policy "Members upload their own profile photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'post-photos'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and (storage.foldername(name))[2] = 'profile'
              and exists (select 1 from public.members m where m.id = (select auth.uid())
                          and (m.posting_blocked_until is null or m.posting_blocked_until < now())));

-- 3. Each photo waiting for, or after, its check.
create table if not exists public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references public.members(id) on delete cascade,
  path text not null unique check (path ~ '^[0-9a-f-]{36}/profile/[A-Za-z0-9._-]{1,80}$'),
  width integer check (width between 1 and 20000),
  height integer check (height between 1 and 20000),
  ai_status text not null default 'pending' check (ai_status in ('pending', 'ok', 'hidden')),
  hidden_reason text,
  created_at timestamptz not null default now()
);
create index if not exists profile_photos_member_idx on public.profile_photos (member_id, created_at desc);
create index if not exists profile_photos_pending_idx on public.profile_photos (created_at) where ai_status = 'pending';
alter table public.profile_photos enable row level security;
drop policy if exists "Members see their own profile photos" on public.profile_photos;
create policy "Members see their own profile photos" on public.profile_photos for select to authenticated
  using (member_id = (select auth.uid()) or private.me_is_admin());
revoke all on public.profile_photos from anon, authenticated;
grant select on public.profile_photos to authenticated;

-- 4. A new photo: checks the path, keeps at most ten new photos a day, and drops any photo still waiting (its file
--    path is returned so the app removes it). Returns the new row's id and the paths to remove.
create or replace function public.add_profile_photo(p_path text, p_width integer, p_height integer)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare uid uuid := auth.uid(); gone text[]; new_id uuid;
begin
  if uid is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from public.members m where m.id = uid and (m.posting_blocked_until is null or m.posting_blocked_until < now())) then
    raise exception 'Posting is paused for this account';
  end if;
  if p_path is null or p_path not like uid::text || '/profile/%' then raise exception 'Wrong folder'; end if;
  if (select count(*) from public.profile_photos where member_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Ten new profile photos a day at most';
  end if;
  with d as (delete from public.profile_photos where member_id = uid and ai_status = 'pending' returning path)
  select coalesce(array_agg(path), '{}') into gone from d;
  insert into public.profile_photos (member_id, path, width, height) values (uid, p_path, p_width, p_height) returning id into new_id;
  return jsonb_build_object('id', new_id, 'remove', to_jsonb(gone));
end $function$;
revoke all on function public.add_profile_photo(text, integer, integer) from public, anon;
grant execute on function public.add_profile_photo(text, integer, integer) to authenticated;

-- 5. Remove the photo: avatar_path is cleared and any waiting photo dropped. Returns the paths whose files the app
--    removes (members may delete files in their own folder).
create or replace function public.remove_profile_photo()
returns text[]
language plpgsql
security definer
set search_path to ''
as $function$
declare uid uuid := auth.uid(); old text; gone text[];
begin
  if uid is null then raise exception 'Sign in first'; end if;
  select avatar_path into old from public.members where id = uid;
  update public.members set avatar_path = null, updated_at = now() where id = uid;
  with d as (delete from public.profile_photos where member_id = uid returning path)
  select coalesce(array_agg(path), '{}') into gone from d;
  if old is not null and not (old = any(gone)) then gone := gone || old; end if;
  return gone;
end $function$;
revoke all on function public.remove_profile_photo() from public, anon;
grant execute on function public.remove_profile_photo() to authenticated;

-- 6. The reviewer's verdict. A passed photo becomes the member's photo (the old file's path is returned for removal);
--    a refused photo counts as a strike, like a photo in a post (its path is returned for removal).
create or replace function public.ai_profile_photo_verdict(p_id uuid, p_verdict text, p_reason text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare who uuid; pth text; old text; hide boolean := p_verdict = 'hide';
begin
  update public.profile_photos
     set ai_status = case when hide then 'hidden' else 'ok' end,
         hidden_reason = case when hide then coalesce(nullif(p_reason, ''), 'harmful') end
   where id = p_id and ai_status = 'pending'
   returning member_id, path into who, pth;
  if who is null then return null; end if;
  if hide then
    perform private.add_strike(who, 'photo', p_id::text, coalesce(nullif(p_reason, ''), 'harmful'), 'ai');
    delete from public.profile_photos where id = p_id;
    return pth;
  end if;
  select avatar_path into old from public.members where id = who;
  update public.members set avatar_path = pth, updated_at = now() where id = who;
  delete from public.profile_photos where member_id = who and ai_status = 'ok' and id <> p_id;
  return case when old is distinct from pth then old end;
end $function$;
revoke all on function public.ai_profile_photo_verdict(uuid, text, text) from public, anon, authenticated;
grant execute on function public.ai_profile_photo_verdict(uuid, text, text) to service_role;

-- 7. The reviewer also wakes for profile photos.
create or replace function private.ai_kick()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  waiting boolean;
  st jsonb;
  resp record;
begin
  select value into st from private.app_state where key = 'ai_review';
  if st is not null and (st ->> 'enabled') = 'false' and (st ->> 'checked')::timestamptz > now() - interval '30 minutes' then return; end if;
  select exists (select 1 from public.posts where ai_status = 'pending')
      or exists (select 1 from public.post_comments where ai_status = 'pending')
      or exists (select 1 from public.room_messages where ai_status = 'pending')
      or exists (select 1 from public.messages where ai_status = 'pending')
      or exists (select 1 from public.post_photos where ai_status = 'pending')
      or exists (select 1 from public.profile_photos where ai_status = 'pending')
      or exists (select 1 from public.stories where ai_status = 'pending')
      or exists (select 1 from public.stories where expires_at < now() - interval '1 hour') into waiting;
  if not waiting then return; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '55');
  select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-ai-review', '{}', 'application/json');
  insert into private.app_state (key, value, updated_at)
       values ('ai_review', jsonb_build_object('enabled', coalesce((resp.content::jsonb ->> 'enabled'), 'unknown'), 'status', resp.status, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
exception when others then
  insert into private.app_state (key, value, updated_at) values ('ai_review', jsonb_build_object('error', sqlerrm, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $function$;
