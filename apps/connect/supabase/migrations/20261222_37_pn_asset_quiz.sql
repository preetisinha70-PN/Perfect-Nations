-- Two types of question. Preeti Sinha, President and CEO, 22 Dec 2026, 9.52 pm: "we need to differentiate between the
-- types of the questions. One can be the question of the day ... And one should be, tell me about my nation's asset.
-- And it should be just a question about a country's assets with 3 multiple choice answers. And it is this one that
-- should go into the nation pages." At 9.54 pm, "Yes please" to a quiz with one right answer.
-- A quiz is a poll of the style 'quiz': its three choices are poll_options, its answers poll_votes. The right choice,
-- the fact and its source stay in private.quiz_answers and reach a member only after they have answered.

alter table public.posts drop constraint if exists posts_poll_style_check;
alter table public.posts add constraint posts_poll_style_check
  check ((kind = 'poll') = (poll_style is not null) and (poll_style is null or poll_style in ('choice', 'hotcold', 'percent', 'quiz')));
alter table public.posts drop constraint if exists posts_featured_check;
alter table public.posts add constraint posts_featured_check
  check (featured is null or (featured_on is not null and ((featured = 'question_of_day' and kind = 'question')
    or (featured = 'asset_quiz' and kind = 'poll' and poll_style = 'quiz' and nation_slug is not null))));
alter table public.posts drop constraint if exists posts_quiz_check;
alter table public.posts add constraint posts_quiz_check check ((poll_style is not distinct from 'quiz') = (featured is not distinct from 'asset_quiz'));
alter table public.posts drop constraint if exists posts_pictures_check;
alter table public.posts add constraint posts_pictures_check
  check (pictures is null or (coalesce(featured, '') in ('question_of_day', 'asset_quiz') and private.asset_pictures_ok(pictures)));

create table if not exists private.quiz_answers (
  post_id uuid primary key references public.posts (id) on delete cascade,
  option_id uuid not null references public.poll_options (id) on delete cascade,
  fact text,
  source_url text check (source_url is null or source_url ~ '^https://')
);
alter table private.quiz_answers enable row level security;
revoke all on private.quiz_answers from public, anon, authenticated;

alter table public.daily_question_drafts
  add column if not exists qtype text not null default 'day' check (qtype in ('day', 'quiz')),
  add column if not exists choices text[],
  add column if not exists answer smallint;
alter table public.daily_question_drafts drop constraint if exists daily_question_drafts_quiz_check;
alter table public.daily_question_drafts add constraint daily_question_drafts_quiz_check
  check ((qtype = 'quiz') = (choices is not null and answer is not null)
    and (qtype = 'day' or (cardinality(choices) = 3 and answer between 0 and 2 and nation_slug is not null)));

-- An answer to a quiz is final, because the right one shows straight after it.
create or replace function private.poll_vote_check() returns trigger language plpgsql security definer set search_path to '' as $function$
declare st text;
begin
  select p.poll_style into st from public.posts p where p.id = new.post_id;
  if st is null then raise exception 'This post is not a poll' using errcode = 'P0001'; end if;
  if st = 'quiz' and tg_op = 'UPDATE' then raise exception 'You have already answered this question' using errcode = 'P0001'; end if;
  if st in ('choice', 'quiz') then
    if new.option_id is null or not exists (select 1 from public.poll_options o where o.id = new.option_id and o.post_id = new.post_id) then
      raise exception 'Choose one of the answers' using errcode = 'P0001';
    end if;
    new.value := null;
  else
    if new.value is null then raise exception 'Choose a point on the scale' using errcode = 'P0001'; end if;
    new.option_id := null;
  end if;
  new.updated_at := now();
  return new;
end $function$;
drop policy if exists "Members take back their vote" on public.poll_votes;
create policy "Members take back their vote" on public.poll_votes for delete to authenticated
  using (member_id = (select auth.uid()) and not exists (select 1 from public.posts p where p.id = poll_votes.post_id and p.poll_style = 'quiz'));

-- The quizzes a member can see. Votes for each choice, the right one, the fact and its source only once they answered.
create or replace function public.quiz_results(ids uuid[])
returns table (post_id uuid, total integer, options jsonb, my_option uuid, right_option uuid, fact text, source_url text)
language sql stable security definer set search_path to '' as $function$
  with vis as (
    select p.id, (select pv.option_id from public.poll_votes pv where pv.post_id = p.id and pv.member_id = (select auth.uid())) mine
    from public.posts p
    where p.id = any (ids) and p.kind = 'poll' and p.poll_style = 'quiz'
      and ((not p.is_hidden and not private.is_blocked(p.author_id) and (p.audience = 'all' or private.me_is_co_designer()))
           or p.author_id = (select auth.uid()) or private.me_is_admin())
  )
  select v.id, (select count(*)::int from public.poll_votes pv where pv.post_id = v.id),
    (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label, 'position', o.position,
        'votes', case when v.mine is null then 0 else (select count(*) from public.poll_votes pv where pv.option_id = o.id) end) order by o.position), '[]'::jsonb)
      from public.poll_options o where o.post_id = v.id),
    v.mine,
    case when v.mine is not null then a.option_id end, case when v.mine is not null then a.fact end, case when v.mine is not null then a.source_url end
  from vis v left join private.quiz_answers a on a.post_id = v.id;
$function$;
revoke all on function public.quiz_results(uuid[]) from public, anon;
grant execute on function public.quiz_results(uuid[]) to authenticated;

-- The Steward-General posts a quiz from its draft, with her own wording if she changed it.
create or replace function public.post_asset_quiz(p_draft bigint, p_body text default null, p_choices text[] default null)
returns uuid language plpgsql security definer set search_path to '' as $function$
declare
  q public.daily_question_drafts;
  pid uuid;
  txt text;
  ch text[];
  i int;
begin
  if not private.me_is_admin() then raise exception 'Only the Steward-General posts these questions' using errcode = 'P0001'; end if;
  select * into q from public.daily_question_drafts d where d.id = p_draft and d.qtype = 'quiz' and d.status = 'draft' for update;
  if not found then raise exception 'This draft is no longer waiting' using errcode = 'P0001'; end if;
  txt := coalesce(nullif(btrim(coalesce(p_body, '')), ''), q.body);
  if char_length(txt) not between 3 and 300 then raise exception 'Keep the question between 3 and 300 characters' using errcode = 'P0001'; end if;
  select array_agg(btrim(x) order by o) into ch from unnest(coalesce(p_choices, q.choices)) with ordinality as u(x, o);
  if coalesce(cardinality(ch), 0) <> 3 or (select count(distinct lower(x)) from unnest(ch) as x where x <> '') < 3 then
    raise exception 'The question needs three different answers' using errcode = 'P0001';
  end if;
  for i in 1 .. 3 loop
    if char_length(ch[i]) > 80 then raise exception 'Keep each answer to 80 characters' using errcode = 'P0001'; end if;
  end loop;
  perform set_config('pn.creating_poll', 'on', true);
  insert into public.posts (author_id, body, kind, poll_style, featured, featured_on, nation_slug, pictures)
  values ((select auth.uid()), txt, 'poll', 'quiz', 'asset_quiz', (now() at time zone 'America/New_York')::date, q.nation_slug, q.pictures)
  returning posts.id into pid;
  perform set_config('pn.creating_poll', 'off', true);
  insert into public.poll_options (post_id, position, label) select pid, (o - 1)::smallint, x from unnest(ch) with ordinality as u(x, o);
  insert into private.quiz_answers (post_id, option_id, fact, source_url)
  select pid, o.id, q.why, q.source_url from public.poll_options o where o.post_id = pid and o.position = q.answer;
  update public.daily_question_drafts set status = 'posted', post_id = pid where id = p_draft;
  return pid;
end $function$;
revoke all on function public.post_asset_quiz(bigint, text, text[]) from public, anon;
grant execute on function public.post_asset_quiz(bigint, text, text[]) to authenticated;
