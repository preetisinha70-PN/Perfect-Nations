-- 16 Dec 2026. Applied to the live database as pn_posts_on_every_deal, pn_saved_topics_limit_without_recursion and
-- pn_photos_stories_limits_without_recursion.

-- 1. Posts about any of the deals in the capital instruments registers (Every deal), not only the Capital Wire.
-- A register deal's id is a hash of its nation, name, source and amount, so it can change when a Steward edits the
-- deal: the post keeps the deal's name (filled by the database, never by the member) and its nation, and no foreign
-- key, so a post is never lost or unlinked by a resync.
alter table public.posts add column if not exists deal_id text;
alter table public.posts add column if not exists deal_title text;
create index if not exists posts_deal_id_idx on public.posts (deal_id) where deal_id is not null;

create or replace function private.post_deal_fill()
returns trigger language plpgsql security definer set search_path = '' as $$
declare d record;
begin
  if new.deal_id is null then new.deal_title := null; return new; end if;
  if tg_op = 'UPDATE' and new.deal_id is not distinct from old.deal_id then new.deal_title := old.deal_title; return new; end if;
  select deal, nation_slug into d from public.deals where id = new.deal_id;
  if not found then raise exception 'This deal is no longer in the register' using errcode = 'P0001'; end if;
  new.deal_title := left(d.deal, 300);
  if new.nation_slug is null then new.nation_slug := d.nation_slug; end if;
  return new;
end $$;
revoke all on function private.post_deal_fill() from public;
drop trigger if exists posts_deal_fill on public.posts;
create trigger posts_deal_fill before insert or update of deal_id on public.posts
  for each row execute function private.post_deal_fill();

-- 2. Saving a topic, adding a story and adding photos failed with "infinite recursion detected in policy": each
-- insert rule counted rows of its own table from inside the rule. The counts now run in private functions; the
-- limits are unchanged (20 topics a member, 10 photos a post, 20 stories a member in 24 hours).
create or replace function private.my_topic_count()
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from public.saved_topics where member_id = (select auth.uid());
$$;
create or replace function private.photo_count(p_post uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from public.post_photos where post_id = p_post;
$$;
create or replace function private.my_story_count_24h()
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from public.stories where author_id = (select auth.uid()) and created_at > now() - interval '24 hours';
$$;
revoke all on function private.my_topic_count() from public;
revoke all on function private.photo_count(uuid) from public;
revoke all on function private.my_story_count_24h() from public;
grant execute on function private.my_topic_count() to authenticated;
grant execute on function private.photo_count(uuid) to authenticated;
grant execute on function private.my_story_count_24h() to authenticated;

drop policy if exists saved_topics_own_insert on public.saved_topics;
create policy saved_topics_own_insert on public.saved_topics for insert to authenticated
  with check (member_id = (select auth.uid()) and private.my_topic_count() < 20);

drop policy if exists "Members add photos to their own posts" on public.post_photos;
create policy "Members add photos to their own posts" on public.post_photos for insert to authenticated
  with check (
    author_id = (select auth.uid()) and private.can_post()
    and path like ((select auth.uid())::text || '/' || post_id::text || '/%')
    and exists (select 1 from public.posts p where p.id = post_photos.post_id and p.author_id = (select auth.uid()))
    and private.photo_count(post_id) < 10);

drop policy if exists "Members add their own stories" on public.stories;
create policy "Members add their own stories" on public.stories for insert to authenticated
  with check (
    author_id = (select auth.uid()) and private.can_post()
    and path like ((select auth.uid())::text || '/stories/%')
    and private.my_story_count_24h() < 20);
