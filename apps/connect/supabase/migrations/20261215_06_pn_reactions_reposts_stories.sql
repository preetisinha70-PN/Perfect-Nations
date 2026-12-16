-- Perfect Nations app: reactions, reposts and 24-hour stories (15 Dec 2026).

-- Reactions: a like can be Like, Celebrate, Insightful or Support. A member has one reaction per post and may change it.
alter table public.post_likes add column if not exists reaction text not null default 'like'
  check (reaction in ('like', 'celebrate', 'insightful', 'support'));
create policy "Members change their reaction" on public.post_likes for update to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()));
revoke update on public.post_likes from authenticated;
grant update (reaction) on public.post_likes to authenticated;
create or replace view public.post_reaction_counts with (security_invoker = on) as
  select post_id, reaction, count(*)::int as n from public.post_likes group by post_id, reaction;
grant select on public.post_reaction_counts to authenticated;

-- Reposts: a post may carry another post, with or without the member's own words.
alter table public.posts add column if not exists repost_of uuid references public.posts(id) on delete set null;
create index if not exists posts_repost_of_idx on public.posts (repost_of) where repost_of is not null;
grant insert (repost_of) on public.posts to authenticated;

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind = any (array['like', 'comment', 'connect_request', 'connect_accept', 'room_reply', 'moderation', 'topic', 'repost']));

create or replace function private.notify_repost()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare a uuid;
begin
  if new.repost_of is null or new.is_hidden then return new; end if;
  select author_id into a from public.posts where id = new.repost_of;
  if a is not null and a <> new.author_id then
    insert into public.notifications (member_id, kind, actor_id, post_id) values (a, 'repost', new.author_id, new.id);
  end if;
  return new;
end $function$;
drop trigger if exists posts_notify_repost on public.posts;
create trigger posts_notify_repost after insert on public.posts for each row execute function private.notify_repost();

-- Stories: one photo and a short caption, seen by members for 24 hours, checked by AI before others see it.
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.members(id) on delete cascade,
  path text not null unique check (path ~ '^[0-9a-f-]{36}/stories/[A-Za-z0-9._-]{1,80}$'),
  width integer check (width between 1 and 20000),
  height integer check (height between 1 and 20000),
  caption text not null default '' check (char_length(caption) <= 200),
  ai_status text not null default 'pending' check (ai_status in ('pending', 'ok', 'hidden')),
  is_hidden boolean not null default true,
  hidden_reason text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index if not exists stories_live_idx on public.stories (expires_at);
create index if not exists stories_author_idx on public.stories (author_id, created_at);
create index if not exists stories_pending_idx on public.stories (created_at) where ai_status = 'pending';
alter table public.stories enable row level security;
create policy "Members see live stories" on public.stories for select to authenticated
  using ((not is_hidden and expires_at > now() and not private.is_blocked(author_id))
         or author_id = (select auth.uid()) or private.me_is_admin());
create policy "Members add their own stories" on public.stories for insert to authenticated
  with check (author_id = (select auth.uid()) and private.can_post()
              and path like ((select auth.uid())::text || '/stories/%')
              and (select count(*) from public.stories s where s.author_id = (select auth.uid()) and s.created_at > now() - interval '24 hours') < 20);
create policy "Authors and admins remove stories" on public.stories for delete to authenticated
  using (author_id = (select auth.uid()) or private.me_is_admin());
revoke all on public.stories from anon, authenticated;
grant select on public.stories to authenticated;
grant insert (path, width, height, caption) on public.stories to authenticated;
grant delete on public.stories to authenticated;

create table if not exists public.story_views (
  story_id uuid not null references public.stories(id) on delete cascade,
  viewer_id uuid not null default auth.uid() references public.members(id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);
alter table public.story_views enable row level security;
create policy "Members record what they saw" on public.story_views for insert to authenticated
  with check (viewer_id = (select auth.uid()) and exists (select 1 from public.stories s where s.id = story_id));
create policy "Viewers and authors read views" on public.story_views for select to authenticated
  using (viewer_id = (select auth.uid())
         or exists (select 1 from public.stories s where s.id = story_id and s.author_id = (select auth.uid())));
revoke all on public.story_views from anon, authenticated;
grant select on public.story_views to authenticated;
grant insert (story_id) on public.story_views to authenticated;

create or replace function private.kind_words(kind text)
returns text
language sql
immutable
set search_path to ''
as $function$
  select case kind when 'post' then 'post' when 'comment' then 'comment' when 'room_message' then 'message in a deal room'
                   when 'message' then 'message' when 'photo' then 'photo' when 'story' then 'story' else 'item' end;
$function$;

create or replace function public.ai_story_verdict(p_id uuid, p_verdict text, p_reason text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare a uuid; pth text; hide boolean := p_verdict = 'hide';
begin
  update public.stories
     set ai_status = case when hide then 'hidden' else 'ok' end,
         is_hidden = hide,
         hidden_reason = case when hide then coalesce(nullif(p_reason, ''), 'harmful') end
   where id = p_id and ai_status = 'pending'
   returning author_id, path into a, pth;
  if a is null then return null; end if;
  if hide then
    perform private.add_strike(a, 'story', p_id::text, coalesce(nullif(p_reason, ''), 'harmful'), 'ai');
    return pth;
  end if;
  return null;
end $function$;
revoke all on function public.ai_story_verdict(uuid, text, text) from public, anon, authenticated;
grant execute on function public.ai_story_verdict(uuid, text, text) to service_role;

-- Reports can name a story or a photo; three reports from different members hide it.
alter table public.reports drop constraint if exists reports_target_kind_check;
alter table public.reports add constraint reports_target_kind_check
  check (target_kind = any (array['post', 'comment', 'room_message', 'message', 'member', 'story', 'photo']));
create or replace function private.reports_autohide()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare n int;
begin
  select count(distinct reporter) into n from public.reports r where r.target_kind = new.target_kind and r.target_id = new.target_id and r.status = 'open';
  if n >= 3 then
    if new.target_kind = 'post' then update public.posts set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'comment' then update public.post_comments set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'room_message' then update public.room_messages set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'message' then update public.messages set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'story' then update public.stories set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'photo' then update public.post_photos set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    end if;
  end if;
  return new;
end $function$;

-- The reviewer wakes for stories too, and clears stories an hour after they end.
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

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'stories') then
    alter publication supabase_realtime add table public.stories;
  end if;
end $$;
