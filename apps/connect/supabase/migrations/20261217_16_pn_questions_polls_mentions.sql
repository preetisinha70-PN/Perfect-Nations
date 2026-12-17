-- 17 Dec 2026. The Community, more like Mighty Networks: questions, polls, @mentions, #hashtags, the nations a post
-- names (each opens its flag-edition Nation Portrait in the app), saved posts and the Question of the Day.
-- Preeti Sinha, President and CEO, 17 Dec 2026, 4.22 pm New York: "bring all the features that Mighty Networks offers
-- its community into the Perfect Nations app. That included like asking questions to the community, having the ability
-- to do a poll ... when we mention a country, perhaps the flag edition of the nation portrait could pop up". At 4.28 pm,
-- on the first group (questions, three kinds of poll, the Question of the Day, nation pop-ups, @mentions and #hashtags,
-- saved posts): "Yes, please go ahead and build it."

-- 1. Three kinds of post: a post, a question, a poll (choice, hot or cold, percentage).
alter table public.posts add column if not exists kind text not null default 'post';
alter table public.posts add column if not exists poll_style text;
alter table public.posts add column if not exists nations text[] not null default '{}';
alter table public.posts add column if not exists hashtags text[] not null default '{}';
alter table public.posts add column if not exists mentions uuid[] not null default '{}';
alter table public.posts add column if not exists featured text;
alter table public.posts add column if not exists featured_on date;
alter table public.posts drop constraint if exists posts_kind_check;
alter table public.posts add constraint posts_kind_check check (kind in ('post', 'question', 'poll'));
alter table public.posts drop constraint if exists posts_poll_style_check;
alter table public.posts add constraint posts_poll_style_check
  check ((kind = 'poll') = (poll_style is not null) and (poll_style is null or poll_style in ('choice', 'hotcold', 'percent')));
alter table public.posts drop constraint if exists posts_ask_length_check;
alter table public.posts add constraint posts_ask_length_check check (kind = 'post' or char_length(body) between 3 and 300);
alter table public.posts drop constraint if exists posts_featured_check;
alter table public.posts add constraint posts_featured_check
  check (featured is null or (featured = 'question_of_day' and featured_on is not null and kind = 'question'));
create index if not exists posts_nations_gin on public.posts using gin (nations);
create index if not exists posts_hashtags_gin on public.posts using gin (hashtags);
create index if not exists posts_featured_idx on public.posts (featured_on desc, created_at desc) where featured is not null;

-- 2. The nations a post names, by any of their names (DRC, Ivory Coast, UK ...), longest name first, so that
-- "Equatorial Guinea" is not also read as Guinea. Names match as written (capital letters), which keeps "chad" or
-- "turkey" in lower case from tagging a nation. The same other names are in the app (src/lib/nationTerms.ts).
create table if not exists private.nation_terms (term text primary key, slug text not null, len int not null);
revoke all on private.nation_terms from public, anon, authenticated;
truncate private.nation_terms;
insert into private.nation_terms (term, slug, len) select n.name, n.slug, char_length(n.name) from public.nations n on conflict do nothing;
insert into private.nation_terms (term, slug, len) values
('Côte d''Ivoire', 'cote-divoire', 13),
('Cote d''Ivoire', 'cote-divoire', 13),
('Cote d’Ivoire', 'cote-divoire', 13),
('Ivory Coast', 'cote-divoire', 11),
('DRC', 'dr-congo', 3),
('Democratic Republic of the Congo', 'dr-congo', 32),
('Democratic Republic of Congo', 'dr-congo', 28),
('Congo-Kinshasa', 'dr-congo', 14),
('Republic of Congo', 'republic-of-congo', 17),
('Congo-Brazzaville', 'republic-of-congo', 17),
('Congo Republic', 'republic-of-congo', 14),
('USA', 'united-states', 3),
('U.S.A.', 'united-states', 6),
('United States of America', 'united-states', 24),
('UK', 'united-kingdom', 2),
('Britain', 'united-kingdom', 7),
('Great Britain', 'united-kingdom', 13),
('UAE', 'united-arab-emirates', 3),
('Turkey', 'turkiye', 6),
('Turkiye', 'turkiye', 7),
('Czech Republic', 'czechia', 14),
('Swaziland', 'eswatini', 9),
('Burma', 'myanmar', 5),
('Cape Verde', 'cabo-verde', 10),
('East Timor', 'timor-leste', 10),
('Timor Leste', 'timor-leste', 11),
('Lao PDR', 'laos', 7),
('Vatican', 'holy-see', 7),
('Vatican City', 'holy-see', 12),
('Macedonia', 'north-macedonia', 9),
('Viet Nam', 'vietnam', 8),
('Sao Tome and Principe', 'sao-tome-and-principe', 21),
('São Tomé', 'sao-tome-and-principe', 8),
('Sao Tome', 'sao-tome-and-principe', 8),
('The Gambia', 'gambia', 10),
('Brunei Darussalam', 'brunei', 17),
('Kyrgyz Republic', 'kyrgyzstan', 15),
('Russian Federation', 'russia', 18),
('Syrian Arab Republic', 'syria', 20),
('Republic of Korea', 'south-korea', 17),
('DPRK', 'north-korea', 4),
('St Lucia', 'saint-lucia', 8),
('St. Lucia', 'saint-lucia', 9),
('St Kitts and Nevis', 'saint-kitts-and-nevis', 18),
('St. Kitts and Nevis', 'saint-kitts-and-nevis', 19),
('St Kitts', 'saint-kitts-and-nevis', 8),
('St. Kitts', 'saint-kitts-and-nevis', 9),
('St Vincent and the Grenadines', 'saint-vincent-and-the-grenadines', 29),
('St. Vincent and the Grenadines', 'saint-vincent-and-the-grenadines', 30),
('St Vincent', 'saint-vincent-and-the-grenadines', 10),
('St. Vincent', 'saint-vincent-and-the-grenadines', 11),
('Federated States of Micronesia', 'micronesia', 30),
('Trinidad', 'trinidad-and-tobago', 8),
('Antigua', 'antigua-and-barbuda', 7),
('Bosnia', 'bosnia-and-herzegovina', 6),
('PNG', 'papua-new-guinea', 3)
on conflict do nothing;

create or replace function private.nations_in(t text) returns text[]
language plpgsql stable security definer set search_path = '' as $$
declare
  w text := coalesce(t, '');
  r record;
  pat text;
  found jsonb := '[]'::jsonb;
  pos int;
begin
  if w = '' then return '{}'; end if;
  for r in select term, slug from private.nation_terms order by len desc, term loop
    if strpos(w, r.term) = 0 then continue; end if;
    pat := '(?<![[:alnum:]])' || regexp_replace(r.term, '([^[:alnum:][:space:]])', '\\\1', 'g') || '(?![[:alnum:]])';
    pos := regexp_instr(w, pat);
    if pos > 0 then
      found := found || jsonb_build_array(jsonb_build_object('s', r.slug, 'p', pos));
      w := regexp_replace(w, pat, repeat(' ', char_length(r.term)), 'g');
    end if;
  end loop;
  return coalesce((select array_agg(x.s order by x.p) from (select distinct on (s) s, p from jsonb_to_recordset(found) as y(s text, p int) order by s, p) x), '{}')::text[];
end $$;

-- @handle (members' handles are 3 to 30 letters, digits or _), never inside an email address.
create or replace function private.handles_in(t text) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct lower(m[1])), '{}')
  from regexp_matches(coalesce(t, ''), '(?<![[:alnum:]_.@])@([A-Za-z0-9_]{3,30})(?![A-Za-z0-9_])', 'g') as m;
$$;

-- #hashtag: a letter, then letters, digits or _; up to ten a post, kept in lower case.
create or replace function private.hashtags_in(t text) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce((select array_agg(h) from (select distinct lower(m[1]) as h
    from regexp_matches(coalesce(t, ''), '(?<![[:alnum:]_&#/])#([[:alpha:]][[:alnum:]_]{1,39})', 'g') as m limit 10) x), '{}');
$$;

-- Read the nations, hashtags and mentions of a post as it is written (after the screen has trimmed it), and keep the
-- Question of the Day and polls to their own doors: only the Steward-General features a question, and a poll is
-- started through public.create_poll (so it always has its answers).
create or replace function private.post_tags() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.featured is not null and not private.me_is_admin() then
      raise exception 'Only the Steward-General chooses the Question of the Day' using errcode = 'P0001';
    end if;
    if new.kind = 'poll' and coalesce(current_setting('pn.creating_poll', true), '') <> 'on' then
      raise exception 'Start a poll from the app' using errcode = 'P0001';
    end if;
  end if;
  new.nations := private.nations_in(coalesce(new.body, '') || E'\n' || coalesce(new.body_en, ''));
  new.hashtags := private.hashtags_in(new.body);
  new.mentions := coalesce((select array_agg(m.id) from public.members m where m.handle = any (private.handles_in(new.body))), '{}');
  return new;
end $$;
drop trigger if exists posts_tags on public.posts;
create trigger posts_tags before insert or update of body, body_en on public.posts for each row execute function private.post_tags();

-- 3. Mentions reach the member: in the bell and by email (pn-email-notes), never across a block, and in the
-- Co-Designers' room only to Co-Designers.
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind = any (array['like', 'comment', 'connect_request',
  'connect_accept', 'room_reply', 'moderation', 'topic', 'repost', 'co_designer_request', 'co_designer', 'mention', 'daily_question']));

create or replace function private.notify_mentions() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  hs text[];
  aud text := 'all';
  pid uuid;
begin
  if new.is_hidden then return new; end if;
  hs := private.handles_in(new.body);
  if cardinality(hs) = 0 then return new; end if;
  if tg_table_name = 'posts' then
    pid := new.id; aud := new.audience;
  else
    pid := new.post_id;
    select p.audience into aud from public.posts p where p.id = new.post_id;
  end if;
  insert into public.notifications (member_id, kind, actor_id, post_id)
  select m.id, 'mention', new.author_id, pid
  from public.members m
  where m.handle = any (hs[1:10]) and m.id <> new.author_id
    and (coalesce(aud, 'all') = 'all' or m.is_co_designer or m.is_admin)
    and not exists (select 1 from public.blocks b where (b.blocker = m.id and b.blocked = new.author_id) or (b.blocker = new.author_id and b.blocked = m.id));
  return new;
end $$;
drop trigger if exists posts_notify_mentions on public.posts;
create trigger posts_notify_mentions after insert on public.posts for each row execute function private.notify_mentions();
drop trigger if exists post_comments_notify_mentions on public.post_comments;
create trigger post_comments_notify_mentions after insert on public.post_comments for each row execute function private.notify_mentions();

-- 4. Polls. Answers of a multiple-choice poll; each member votes once and may change the vote. Only totals are ever
-- shown (public.poll_results), so how one member voted stays private.
create table if not exists public.poll_options (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  position smallint not null check (position between 0 and 5),
  label text not null check (char_length(label) between 1 and 80),
  unique (post_id, position)
);
alter table public.poll_options enable row level security;
drop policy if exists "Members read the answers of polls they can see" on public.poll_options;
create policy "Members read the answers of polls they can see" on public.poll_options for select to authenticated
  using (exists (select 1 from public.posts p where p.id = poll_options.post_id));
revoke all on public.poll_options from anon, authenticated;
grant select on public.poll_options to authenticated;

create table if not exists public.poll_votes (
  post_id uuid not null references public.posts (id) on delete cascade,
  member_id uuid not null default auth.uid() references public.members (id) on delete cascade,
  option_id uuid references public.poll_options (id) on delete cascade,
  value smallint check (value between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (post_id, member_id)
);
create index if not exists poll_votes_option on public.poll_votes (option_id) where option_id is not null;
alter table public.poll_votes enable row level security;
drop policy if exists "Members see their own votes" on public.poll_votes;
create policy "Members see their own votes" on public.poll_votes for select to authenticated using (member_id = (select auth.uid()));
drop policy if exists "Members vote on polls they can see" on public.poll_votes;
create policy "Members vote on polls they can see" on public.poll_votes for insert to authenticated
  with check (member_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = poll_votes.post_id and p.kind = 'poll' and not p.is_hidden));
drop policy if exists "Members change their vote" on public.poll_votes;
create policy "Members change their vote" on public.poll_votes for update to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()));
drop policy if exists "Members take back their vote" on public.poll_votes;
create policy "Members take back their vote" on public.poll_votes for delete to authenticated using (member_id = (select auth.uid()));
revoke all on public.poll_votes from anon, authenticated;
grant select, insert, update, delete on public.poll_votes to authenticated;

create or replace function private.poll_vote_check() returns trigger
language plpgsql security definer set search_path = '' as $$
declare st text;
begin
  select p.poll_style into st from public.posts p where p.id = new.post_id;
  if st is null then raise exception 'This post is not a poll' using errcode = 'P0001'; end if;
  if st = 'choice' then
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
end $$;
drop trigger if exists poll_votes_check on public.poll_votes;
create trigger poll_votes_check before insert or update on public.poll_votes for each row execute function private.poll_vote_check();

-- Start a poll: the question and, for a multiple-choice poll, its 2 to 6 answers, in one step. Each answer passes the
-- same screen as every post.
create or replace function public.create_poll(p_body text, p_style text, p_options text[] default '{}', p_audience text default 'all', p_nation text default null)
returns table (id uuid, is_hidden boolean, hidden_reason text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  pid uuid;
  opts text[];
  i int;
  pr text;
begin
  if me is null then raise exception 'Sign in to start a poll' using errcode = 'P0001'; end if;
  if not private.can_post() then
    raise exception 'Posting is paused for this account, or the Community Rules have not been accepted yet.' using errcode = 'P0001';
  end if;
  if p_style is null or p_style not in ('choice', 'hotcold', 'percent') then raise exception 'Choose a kind of poll' using errcode = 'P0001'; end if;
  if p_style = 'choice' then
    select array_agg(btrim(x) order by o) into opts from unnest(coalesce(p_options, '{}')) with ordinality as u(x, o) where btrim(x) <> '';
    if coalesce(cardinality(opts), 0) < 2 or cardinality(opts) > 6 then raise exception 'A poll needs 2 to 6 answers' using errcode = 'P0001'; end if;
    if (select count(distinct lower(x)) from unnest(opts) as x) < cardinality(opts) then raise exception 'Two answers are the same' using errcode = 'P0001'; end if;
    for i in 1 .. cardinality(opts) loop
      if char_length(opts[i]) > 80 then raise exception 'Keep each answer to 80 characters' using errcode = 'P0001'; end if;
      pr := private.text_problem(opts[i], true);
      if pr is not null then raise exception 'Answer % cannot be used (%)', i, pr using errcode = 'P0001'; end if;
    end loop;
  end if;
  perform set_config('pn.creating_poll', 'on', true);
  insert into public.posts (author_id, body, kind, poll_style, audience, nation_slug)
  values (me, coalesce(p_body, ''), 'poll', p_style, coalesce(p_audience, 'all'), p_nation)
  returning posts.id into pid;
  perform set_config('pn.creating_poll', 'off', true);
  if p_style = 'choice' then
    insert into public.poll_options (post_id, position, label) select pid, (o - 1)::smallint, x from unnest(opts) with ordinality as u(x, o);
  end if;
  return query select p.id, p.is_hidden, p.hidden_reason from public.posts p where p.id = pid;
end $$;
revoke all on function public.create_poll(text, text, text[], text, text) from public, anon;
grant execute on function public.create_poll(text, text, text[], text, text) to authenticated;

-- The totals of the polls a member can see: votes for each answer, or the average and five bands of a scale.
create or replace function public.poll_results(ids uuid[])
returns table (post_id uuid, style text, total int, options jsonb, average numeric, bands int[], my_option uuid, my_value smallint)
language sql stable security definer set search_path = '' as $$
  with vis as (
    select p.id, p.poll_style from public.posts p
    where p.id = any (ids) and p.kind = 'poll'
      and ((not p.is_hidden and not private.is_blocked(p.author_id) and (p.audience = 'all' or private.me_is_co_designer()))
           or p.author_id = (select auth.uid()) or private.me_is_admin())
  )
  select v.id, v.poll_style,
    (select count(*)::int from public.poll_votes pv where pv.post_id = v.id),
    case when v.poll_style = 'choice' then (
      select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label, 'position', o.position,
        'votes', (select count(*) from public.poll_votes pv where pv.option_id = o.id)) order by o.position), '[]'::jsonb)
      from public.poll_options o where o.post_id = v.id) else '[]'::jsonb end,
    (select round(avg(pv.value)::numeric, 0) from public.poll_votes pv where pv.post_id = v.id and pv.value is not null),
    (select array[count(*) filter (where pv.value < 20), count(*) filter (where pv.value >= 20 and pv.value < 40),
                  count(*) filter (where pv.value >= 40 and pv.value < 60), count(*) filter (where pv.value >= 60 and pv.value < 80),
                  count(*) filter (where pv.value >= 80)]::int[]
       from public.poll_votes pv where pv.post_id = v.id and pv.value is not null),
    (select pv.option_id from public.poll_votes pv where pv.post_id = v.id and pv.member_id = (select auth.uid())),
    (select pv.value from public.poll_votes pv where pv.post_id = v.id and pv.member_id = (select auth.uid()))
  from vis v;
$$;
revoke all on function public.poll_results(uuid[]) from public, anon;
grant execute on function public.poll_results(uuid[]) to authenticated;

-- 5. Saved posts: each member's own list.
create table if not exists public.saved_posts (
  member_id uuid not null default auth.uid() references public.members (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (member_id, post_id)
);
create index if not exists saved_posts_recent on public.saved_posts (member_id, created_at desc);
alter table public.saved_posts enable row level security;
drop policy if exists "Members see what they saved" on public.saved_posts;
create policy "Members see what they saved" on public.saved_posts for select to authenticated using (member_id = (select auth.uid()));
drop policy if exists "Members save posts" on public.saved_posts;
create policy "Members save posts" on public.saved_posts for insert to authenticated with check (member_id = (select auth.uid()));
drop policy if exists "Members unsave posts" on public.saved_posts;
create policy "Members unsave posts" on public.saved_posts for delete to authenticated using (member_id = (select auth.uid()));
revoke all on public.saved_posts from anon, authenticated;
grant select, insert, delete on public.saved_posts to authenticated;

-- 6. A nation at a glance, for the card that opens when a member taps a nation in a post: its deals in the deal
-- database, its followers, whether the reader follows it, the Community posts about it and its latest deal.
create or replace function public.nation_pulse(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'deals', (select count(*) from public.deals d where d.nation_slug = p_slug and d.same_as is null),
    'followers', (select count(*) from public.nation_follows f where f.nation_slug = p_slug),
    'following', exists (select 1 from public.nation_follows f where f.nation_slug = p_slug and f.member_id = (select auth.uid())),
    'posts', (select count(*) from public.posts p where not p.is_hidden and p.audience = 'all' and (p.nation_slug = p_slug or p_slug = any (p.nations))),
    'latest', (select jsonb_build_object('id', d.id, 'deal', d.deal, 'amount', d.amount, 'year', d.year)
               from public.deals d where d.nation_slug = p_slug and d.same_as is null
               order by d.year desc nulls last, d.month desc nulls last, d.id limit 1));
$$;
revoke all on function public.nation_pulse(text) from public, anon;
grant execute on function public.nation_pulse(text) to authenticated;

-- 7. The Question of the Day. Each morning pn-daily-question drafts three questions from the Capital Wire; the
-- Steward-General posts one (as written or edited) or writes her own; it leads the Community tab for the day.
create table if not exists public.daily_question_drafts (
  id bigserial primary key,
  day date not null,
  body text not null check (char_length(body) between 3 and 300),
  why text,
  wire_id text,
  status text not null default 'draft' check (status in ('draft', 'posted', 'dismissed')),
  post_id uuid references public.posts (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists daily_question_drafts_day on public.daily_question_drafts (day desc, id);
alter table public.daily_question_drafts enable row level security;
drop policy if exists "The Steward-General reads the drafts" on public.daily_question_drafts;
create policy "The Steward-General reads the drafts" on public.daily_question_drafts for select to authenticated using (private.me_is_admin());
revoke all on public.daily_question_drafts from anon, authenticated;
grant select on public.daily_question_drafts to authenticated;

create or replace function public.post_question_of_day(p_draft bigint default null, p_body text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid;
  d date := (now() at time zone 'America/New_York')::date;
  txt text := btrim(coalesce(p_body, ''));
  dday date;
begin
  if not private.me_is_admin() then raise exception 'Only the Steward-General chooses the Question of the Day' using errcode = 'P0001'; end if;
  if p_draft is not null then
    select q.day, case when txt = '' then q.body else txt end into dday, txt from public.daily_question_drafts q where q.id = p_draft;
  end if;
  if char_length(txt) not between 3 and 300 then raise exception 'Keep the question between 3 and 300 characters' using errcode = 'P0001'; end if;
  insert into public.posts (author_id, body, kind, featured, featured_on) values ((select auth.uid()), txt, 'question', 'question_of_day', d)
  returning posts.id into pid;
  if p_draft is not null then
    update public.daily_question_drafts set status = 'posted', post_id = pid where id = p_draft;
    update public.daily_question_drafts set status = 'dismissed' where day = dday and status = 'draft';
  end if;
  return pid;
end $$;
revoke all on function public.post_question_of_day(bigint, text) from public, anon;
grant execute on function public.post_question_of_day(bigint, text) to authenticated;

create or replace function public.dismiss_question_draft(p_draft bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.me_is_admin() then raise exception 'Only the Steward-General chooses the Question of the Day' using errcode = 'P0001'; end if;
  update public.daily_question_drafts set status = 'dismissed' where id = p_draft and status = 'draft';
end $$;
revoke all on function public.dismiss_question_draft(bigint) from public, anon;
grant execute on function public.dismiss_question_draft(bigint) to authenticated;

-- Wake pn-daily-question each morning (11.20 UTC: 6.20 am in New York in winter, 7.20 am in summer).
create or replace function private.daily_question_kick() returns void
language plpgsql security definer set search_path = '' as $$
declare resp record;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '58');
  select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-daily-question', '{}', 'application/json');
  insert into private.app_state (key, value, updated_at)
  values ('daily_question', jsonb_build_object('status', resp.status, 'body', left(resp.content, 300), 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
exception when others then
  insert into private.app_state (key, value, updated_at)
  values ('daily_question', jsonb_build_object('error', sqlerrm, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;
select cron.unschedule('pn-daily-question') where exists (select 1 from cron.job where jobname = 'pn-daily-question');
select cron.schedule('pn-daily-question', '20 11 * * *', 'select private.daily_question_kick();');

-- 8. Tag the posts already written (without passing them through the screen again).
update public.posts set nations = private.nations_in(coalesce(body, '') || E'\n' || coalesce(body_en, '')),
  hashtags = private.hashtags_in(body),
  mentions = coalesce((select array_agg(m.id) from public.members m where m.handle = any (private.handles_in(body))), '{}');
