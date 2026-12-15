-- Perfect Nations app: photos in posts, checked by AI before anyone else sees them (15 Dec 2026).
-- Also records the two search fixes made on 15 Dec (the vector operator path, and the indexing kick in batches).

-- The search fixes.
alter function public.search_deals(text, text[], text[], text[], text, boolean, extensions.vector, integer) set search_path = extensions, pg_temp;
alter function public.run_topic_alerts() set search_path = extensions, pg_temp;

-- Photos live in a public bucket under <member id>/<post id>/; a photo's address is only shown once the photo has
-- passed the check. A photo that fails is deleted by the reviewer.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-photos', 'post-photos', true, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Members upload their own post photos" on storage.objects;
create policy "Members upload their own post photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'post-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and private.can_post());
drop policy if exists "Members delete their own post photos" on storage.objects;
create policy "Members delete their own post photos" on storage.objects for delete to authenticated
  using (bucket_id = 'post-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create table if not exists public.post_photos (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.members(id) on delete cascade,
  path text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$'),
  width integer check (width between 1 and 20000),
  height integer check (height between 1 and 20000),
  position smallint not null default 0 check (position between 0 and 9),
  ai_status text not null default 'pending' check (ai_status in ('pending', 'ok', 'hidden')),
  is_hidden boolean not null default true,
  hidden_reason text,
  created_at timestamptz not null default now()
);
create index if not exists post_photos_post_idx on public.post_photos (post_id, position);
create index if not exists post_photos_author_idx on public.post_photos (author_id, created_at desc);
create index if not exists post_photos_pending_idx on public.post_photos (created_at) where ai_status = 'pending';
alter table public.post_photos enable row level security;

drop policy if exists "Members see checked photos" on public.post_photos;
create policy "Members see checked photos" on public.post_photos for select to authenticated
  using ((not is_hidden and not private.is_blocked(author_id) and exists (select 1 from public.posts p where p.id = post_id))
         or author_id = (select auth.uid()) or private.me_is_admin());
drop policy if exists "Members add photos to their own posts" on public.post_photos;
create policy "Members add photos to their own posts" on public.post_photos for insert to authenticated
  with check (author_id = (select auth.uid()) and private.can_post()
              and path like ((select auth.uid())::text || '/' || post_id::text || '/%')
              and exists (select 1 from public.posts p where p.id = post_id and p.author_id = (select auth.uid()))
              and (select count(*) from public.post_photos x where x.post_id = post_photos.post_id) < 10);
drop policy if exists "Authors and admins remove photos" on public.post_photos;
create policy "Authors and admins remove photos" on public.post_photos for delete to authenticated
  using (author_id = (select auth.uid()) or private.me_is_admin());
revoke all on public.post_photos from anon, authenticated;
grant select on public.post_photos to authenticated;
grant insert (post_id, path, width, height, position) on public.post_photos to authenticated;
grant delete on public.post_photos to authenticated;

-- A post may be photos alone, with no words.
alter table public.posts drop constraint if exists posts_body_check;
alter table public.posts add constraint posts_body_check check (char_length(body) <= 3000);

create or replace function private.screen_text()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  p text;
  dup boolean := false;
  kind text := case tg_table_name when 'posts' then 'post' when 'post_comments' then 'comment' when 'room_messages' then 'room_message' else 'message' end;
begin
  if tg_op = 'UPDATE' and new.body is not distinct from old.body then return new; end if;
  new.body := btrim(new.body);
  new.is_hidden := false; new.ai_status := 'pending'; new.lang := null; new.body_en := null; new.hidden_reason := null;
  if kind = 'post' and new.body = '' then
    new.ai_status := 'skipped';
    return new;
  end if;
  p := private.text_problem(new.body, kind <> 'post');
  if p is null and tg_op = 'INSERT' and kind in ('post','comment') then
    execute format('select exists (select 1 from public.%I x where x.author_id = $1 and x.body = $2 and x.created_at > now() - interval ''10 minutes'')', tg_table_name)
      into dup using new.author_id, new.body;
    if dup then p := 'spam'; end if;
  end if;
  if p is not null then
    new.is_hidden := true; new.ai_status := 'hidden'; new.hidden_reason := p;
  end if;
  return new;
end $function$;

create or replace function private.kind_words(kind text)
returns text
language sql
immutable
set search_path to ''
as $function$
  select case kind when 'post' then 'post' when 'comment' then 'comment' when 'room_message' then 'message in a deal room'
                   when 'message' then 'message' when 'photo' then 'photo' else 'item' end;
$function$;

-- The reviewer's verdict on a photo. Returns the photo's path when it must be deleted from storage.
create or replace function public.ai_photo_verdict(p_id uuid, p_verdict text, p_reason text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare a uuid; pth text; hide boolean := p_verdict = 'hide';
begin
  update public.post_photos
     set ai_status = case when hide then 'hidden' else 'ok' end,
         is_hidden = hide,
         hidden_reason = case when hide then coalesce(nullif(p_reason, ''), 'harmful') end
   where id = p_id and ai_status = 'pending'
   returning author_id, path into a, pth;
  if a is null then return null; end if;
  if hide then
    perform private.add_strike(a, 'photo', p_id::text, coalesce(nullif(p_reason, ''), 'harmful'), 'ai');
    return pth;
  end if;
  return null;
end $function$;
revoke all on function public.ai_photo_verdict(uuid, text, text) from public, anon, authenticated;
grant execute on function public.ai_photo_verdict(uuid, text, text) to service_role;

-- The reviewer also wakes for photos.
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
      or exists (select 1 from public.post_photos where ai_status = 'pending') into waiting;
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

-- New photos appear on the feed as soon as they pass.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'post_photos') then
    alter publication supabase_realtime add table public.post_photos;
  end if;
end $$;
