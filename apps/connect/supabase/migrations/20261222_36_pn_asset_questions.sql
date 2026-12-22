-- Questions about the assets of nations, with pictures. Preeti Sinha, President and CEO, 22 Dec 2026: "I don't want
-- questions about the deals, as the deals can be commented in the comments under the deals ... the questions should
-- focus on picking assets, very interesting assets of the country ... And then I would also like photos of the assets
-- in the same question to make the feed more colorful."

-- One to six pictures, each from the Perfect Nations media library, each with its asset, nation and description.
create or replace function private.asset_pictures_ok(p jsonb) returns boolean
language sql immutable set search_path to '' as $$
  select case when p is null then true when jsonb_typeof(p) <> 'array' then false
    else jsonb_array_length(p) between 1 and 6 and not exists (
      select 1 from jsonb_array_elements(p) e
      where coalesce(e->>'url', '') !~ '^https://perfectnations\.com/wp-content/uploads/[A-Za-z0-9/._%-]+\.(png|jpe?g|webp)$'
         or coalesce(e->>'name', '') = '' or coalesce(e->>'nation', '') = '' or e->>'alt' is null) end $$;
grant usage on schema private to authenticated, service_role;
grant execute on function private.asset_pictures_ok(jsonb) to authenticated, service_role;

alter table public.daily_question_drafts
  add column if not exists nation_slug text,
  add column if not exists asset text,
  add column if not exists source_url text check (source_url is null or source_url ~ '^https://'),
  add column if not exists pictures jsonb check (private.asset_pictures_ok(pictures));

-- Only a Question of the Day carries asset pictures, and only the Steward-General can post one (trigger posts_tags).
alter table public.posts add column if not exists pictures jsonb;
alter table public.posts drop constraint if exists posts_pictures_check;
alter table public.posts add constraint posts_pictures_check
  check (pictures is null or (featured is not distinct from 'question_of_day' and private.asset_pictures_ok(pictures)));
grant select (pictures) on public.posts to authenticated;

-- Posting a draft now carries its pictures. The other drafts stay waiting: they are about other nations and do not date.
create or replace function public.post_question_of_day(p_draft bigint default null, p_body text default null)
returns uuid language plpgsql security definer set search_path to '' as $function$
declare
  pid uuid;
  d date := (now() at time zone 'America/New_York')::date;
  txt text := btrim(coalesce(p_body, ''));
  pics jsonb;
begin
  if not private.me_is_admin() then raise exception 'Only the Steward-General chooses the Question of the Day' using errcode = 'P0001'; end if;
  if p_draft is not null then
    select case when txt = '' then q.body else txt end, q.pictures into txt, pics from public.daily_question_drafts q where q.id = p_draft;
  end if;
  if txt is null or char_length(txt) not between 3 and 300 then raise exception 'Keep the question between 3 and 300 characters' using errcode = 'P0001'; end if;
  insert into public.posts (author_id, body, kind, featured, featured_on, pictures)
  values ((select auth.uid()), txt, 'question', 'question_of_day', d, pics)
  returning posts.id into pid;
  if p_draft is not null then
    update public.daily_question_drafts set status = 'posted', post_id = pid where id = p_draft;
  end if;
  return pid;
end $function$;

-- The drafts about deals leave the list.
update public.daily_question_drafts set status = 'dismissed' where status = 'draft' and nation_slug is null;
