-- Perfect Nations app: Courses, "Making Capital Do Good" (18 Dec 2026).
-- Preeti Sinha, President and CEO, teaches courses in impact investing and innovative development finance.
-- Every course has a price. The outline of every course is open to all; a lesson's video, transcript, materials and
-- quiz open only to members enrolled in the course (the first lesson of each course is a free preview).
-- Until card payments are set up, a member asks for a place and an admin approves it ("Request a place").
-- Members can also ask for a course to be taught live for their university, foundation or bank.
-- Lesson videos, slides and other files live in the private bucket course-media, under <course id>/<lesson id>/.

-- 1. The catalogue.
create table if not exists public.courses (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  position smallint not null default 0,
  track text not null check (track in ('foundations', 'instruments', 'institutions')),
  title text not null check (char_length(title) between 3 and 140),
  subtitle text,
  level text,
  price_usd integer not null check (price_usd > 0),
  status text not null default 'preparing' check (status in ('open', 'preparing', 'hidden')),
  summary text,
  audience text[] not null default '{}',
  outcomes text[] not null default '{}',
  updated_at timestamptz not null default now()
);
comment on table public.courses is 'Making Capital Do Good: the Perfect Nations courses taught by Preeti Sinha. open = lessons ready; preparing = outline and price shown, places can be reserved; hidden = not shown.';

create table if not exists public.course_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id text not null references public.courses (id) on delete cascade,
  position smallint not null check (position between 1 and 60),
  title text not null,
  summary text,
  minutes smallint check (minutes between 1 and 240),
  is_preview boolean not null default false,
  unique (course_id, position)
);
create index if not exists course_lessons_course_idx on public.course_lessons (course_id, position);

-- What only enrolled members see.
create table if not exists public.course_lesson_content (
  lesson_id uuid primary key references public.course_lessons (id) on delete cascade,
  transcript text,
  takeaways jsonb not null default '[]',
  figures jsonb not null default '[]',
  readings jsonb not null default '[]',
  materials jsonb not null default '[]',
  quiz jsonb not null default '[]',
  video_path text check (video_path is null or video_path ~ '^[a-z0-9-]{3,60}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,100}$'),
  video_url text check (video_url is null or video_url ~ '^https://'),
  captions_path text,
  updated_at timestamptz not null default now()
);

-- 2. Places, progress and requests.
create table if not exists public.course_enrolments (
  course_id text not null references public.courses (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'active', 'declined', 'cancelled')),
  source text not null default 'request' check (source in ('request', 'admin', 'stripe', 'gift')),
  note text check (char_length(note) <= 1000),
  amount_usd integer,
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.members (id) on delete set null,
  primary key (course_id, member_id)
);
create index if not exists course_enrolments_member_idx on public.course_enrolments (member_id);
create index if not exists course_enrolments_requested_idx on public.course_enrolments (requested_at) where status = 'requested';

create table if not exists public.course_progress (
  lesson_id uuid not null references public.course_lessons (id) on delete cascade,
  member_id uuid not null default auth.uid() references public.members (id) on delete cascade,
  completed_at timestamptz not null default now(),
  quiz_score smallint check (quiz_score >= 0),
  quiz_total smallint check (quiz_total >= 0),
  primary key (lesson_id, member_id)
);
create index if not exists course_progress_member_idx on public.course_progress (member_id);

create table if not exists public.course_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references public.members (id) on delete cascade,
  course_id text references public.courses (id) on delete set null,
  kind text not null default 'live' check (kind in ('live', 'custom')),
  organisation text not null check (char_length(organisation) between 2 and 160),
  role text check (char_length(role) <= 120),
  format text not null default 'either' check (format in ('online', 'on_site', 'either')),
  group_size integer check (group_size between 1 and 100000),
  timing text check (char_length(timing) <= 200),
  message text check (char_length(message) <= 2000),
  status text not null default 'new' check (status in ('new', 'replied', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists course_requests_new_idx on public.course_requests (created_at desc) where status = 'new';
create index if not exists course_requests_member_idx on public.course_requests (member_id);

-- 3. Who may open what. Security definer, so that no policy reads its own table.
create or replace function private.is_enrolled(c text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.course_enrolments e
                 where e.course_id = c and e.member_id = (select auth.uid()) and e.status = 'active');
$$;

create or replace function private.can_open_lesson(l uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.me_is_admin() or exists (
    select 1 from public.course_lessons x join public.courses c on c.id = x.course_id
    where x.id = l and c.status <> 'hidden' and (x.is_preview or private.is_enrolled(x.course_id)));
$$;

-- A file in course-media is <course id>/<lesson id>/<name>; it opens to whoever can open that lesson.
create or replace function private.can_open_course_file(path text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := string_to_array(path, '/');
  lid uuid;
begin
  if private.me_is_admin() then return true; end if;
  if cardinality(parts) <> 3 or parts[2] !~ '^[0-9a-f-]{36}$' then return false; end if;
  lid := parts[2]::uuid;
  return exists (select 1 from public.course_lessons x where x.id = lid and x.course_id = parts[1])
     and private.can_open_lesson(lid);
end;
$$;
revoke all on function private.is_enrolled(text), private.can_open_lesson(uuid), private.can_open_course_file(text) from public, anon;
grant execute on function private.is_enrolled(text), private.can_open_lesson(uuid), private.can_open_course_file(text) to authenticated;

-- 4. Row-level security.
alter table public.courses enable row level security;
alter table public.course_lessons enable row level security;
alter table public.course_lesson_content enable row level security;
alter table public.course_enrolments enable row level security;
alter table public.course_progress enable row level security;
alter table public.course_requests enable row level security;

drop policy if exists "Anyone sees the course catalogue" on public.courses;
create policy "Anyone sees the course catalogue" on public.courses for select to anon, authenticated
  using (status <> 'hidden');
drop policy if exists "Admins edit courses" on public.courses;
create policy "Admins edit courses" on public.courses for all to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));

drop policy if exists "Anyone sees course outlines" on public.course_lessons;
create policy "Anyone sees course outlines" on public.course_lessons for select to anon, authenticated using (true);
drop policy if exists "Admins edit course outlines" on public.course_lessons;
create policy "Admins edit course outlines" on public.course_lessons for all to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));

drop policy if exists "Enrolled members open lessons" on public.course_lesson_content;
create policy "Enrolled members open lessons" on public.course_lesson_content for select to authenticated
  using (private.can_open_lesson(lesson_id));
drop policy if exists "Admins edit lessons" on public.course_lesson_content;
create policy "Admins edit lessons" on public.course_lesson_content for all to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));

drop policy if exists "Members see their own places" on public.course_enrolments;
create policy "Members see their own places" on public.course_enrolments for select to authenticated
  using (member_id = (select auth.uid()) or (select private.me_is_admin()));

drop policy if exists "Members see their own progress" on public.course_progress;
create policy "Members see their own progress" on public.course_progress for select to authenticated
  using (member_id = (select auth.uid()));
drop policy if exists "Members record their own progress" on public.course_progress;
create policy "Members record their own progress" on public.course_progress for insert to authenticated
  with check (member_id = (select auth.uid()) and private.can_open_lesson(lesson_id));
drop policy if exists "Members update their own progress" on public.course_progress;
create policy "Members update their own progress" on public.course_progress for update to authenticated
  using (member_id = (select auth.uid())) with check (member_id = (select auth.uid()) and private.can_open_lesson(lesson_id));
drop policy if exists "Members clear their own progress" on public.course_progress;
create policy "Members clear their own progress" on public.course_progress for delete to authenticated
  using (member_id = (select auth.uid()));

drop policy if exists "Members see their own course requests" on public.course_requests;
create policy "Members see their own course requests" on public.course_requests for select to authenticated
  using (member_id = (select auth.uid()) or (select private.me_is_admin()));
drop policy if exists "Members ask for a course" on public.course_requests;
create policy "Members ask for a course" on public.course_requests for insert to authenticated
  with check (member_id = (select auth.uid()) and status = 'new');
drop policy if exists "Admins answer course requests" on public.course_requests;
create policy "Admins answer course requests" on public.course_requests for update to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));

revoke all on public.courses, public.course_lessons, public.course_lesson_content, public.course_enrolments,
  public.course_progress, public.course_requests from anon, authenticated;
grant select on public.courses, public.course_lessons to anon;
grant select, insert, update, delete on public.courses, public.course_lessons, public.course_lesson_content to authenticated;
grant select on public.course_enrolments to authenticated;
grant select, insert, update, delete on public.course_progress to authenticated;
grant select, insert on public.course_requests to authenticated;
grant update (status) on public.course_requests to authenticated;

-- 5. Asking for a place, and deciding.
create or replace function public.request_course_place(c text, note text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  st text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if not exists (select 1 from public.courses x where x.id = c and x.status <> 'hidden') then
    raise exception 'This course is not available.';
  end if;
  select e.status into st from public.course_enrolments e where e.course_id = c and e.member_id = me;
  if st in ('active', 'requested') then return st; end if;
  insert into public.course_enrolments (course_id, member_id, status, source, note)
  values (c, me, 'requested', 'request', left(nullif(trim(note), ''), 1000))
  on conflict (course_id, member_id) do update
    set status = 'requested', note = excluded.note, requested_at = now(), decided_at = null, decided_by = null;
  return 'requested';
end;
$$;

create or replace function public.cancel_course_request(c text) returns void
language sql security definer set search_path = '' as $$
  update public.course_enrolments set status = 'cancelled', decided_at = now()
  where course_id = c and member_id = (select auth.uid()) and status = 'requested';
$$;

create or replace function public.decide_course_place(c text, member uuid, approve boolean, amount integer default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.me_is_admin() then raise exception 'Only an admin can decide.'; end if;
  insert into public.course_enrolments (course_id, member_id, status, source, amount_usd, decided_at, decided_by)
  values (c, member, case when approve then 'active' else 'declined' end, 'admin', amount, now(), (select auth.uid()))
  on conflict (course_id, member_id) do update
    set status = case when approve then 'active' else 'declined' end,
        amount_usd = coalesce(excluded.amount_usd, public.course_enrolments.amount_usd),
        decided_at = now(), decided_by = (select auth.uid());
end;
$$;

revoke all on function public.request_course_place(text, text), public.cancel_course_request(text),
  public.decide_course_place(text, uuid, boolean, integer) from public, anon;
grant execute on function public.request_course_place(text, text), public.cancel_course_request(text),
  public.decide_course_place(text, uuid, boolean, integer) to authenticated;

-- 6. Notes in the bell (and by email): requests reach the admins; a decision reaches the member.
do $$
declare
  def text;
  ks text[];
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conname = 'notifications_kind_check';
  select array_agg(distinct k order by k) into ks from (
    select m[1] as k from regexp_matches(coalesce(def, ''), '''([a-z_]+)''', 'g') as m
    union select unnest(array['course_request', 'course_place'])) s;
  alter table public.notifications drop constraint if exists notifications_kind_check;
  execute format('alter table public.notifications add constraint notifications_kind_check check (kind = any (%L::text[]))', ks);
end;
$$;

create or replace function private.notify_course_place() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t text;
  was text;
begin
  if tg_op = 'UPDATE' then was := old.status; end if;
  if was is not distinct from new.status then return new; end if;
  select c.title into t from public.courses c where c.id = new.course_id;
  if new.status = 'requested' then
    insert into public.notifications (member_id, kind, actor_id, body)
    select m.id, 'course_request', new.member_id, 'asked for a place in "' || t || '"'
    from public.members m where m.is_admin and m.id <> new.member_id;
  elsif new.status in ('active', 'declined') then
    insert into public.notifications (member_id, kind, body)
    values (new.member_id, 'course_place', case when new.status = 'active'
      then 'Your place in "' || t || '" is confirmed. Every lesson is now open to you.'
      else 'Your request for a place in "' || t || '" was not approved this time.' end);
  end if;
  return new;
end;
$$;
drop trigger if exists course_enrolments_notify on public.course_enrolments;
create trigger course_enrolments_notify after insert or update of status on public.course_enrolments
  for each row execute function private.notify_course_place();

create or replace function private.notify_course_request() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t text;
begin
  select c.title into t from public.courses c where c.id = new.course_id;
  insert into public.notifications (member_id, kind, actor_id, body)
  select m.id, 'course_request', new.member_id,
    'asked for ' || coalesce('"' || t || '"', 'a course') || ' to be taught live for ' || new.organisation
  from public.members m where m.is_admin and m.id <> new.member_id;
  return new;
end;
$$;
drop trigger if exists course_requests_notify on public.course_requests;
create trigger course_requests_notify after insert on public.course_requests
  for each row execute function private.notify_course_request();

-- 7. Files: private, opened by signed link to those who can open the lesson; only admins upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('course-media', 'course-media', false, 524288000,
  array['video/mp4', 'video/quicktime', 'video/webm', 'audio/mpeg', 'audio/mp4', 'text/vtt', 'application/pdf',
        'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Course files open to enrolled members" on storage.objects;
create policy "Course files open to enrolled members" on storage.objects for select to authenticated
  using (bucket_id = 'course-media' and private.can_open_course_file(name));
drop policy if exists "Admins upload course files" on storage.objects;
create policy "Admins upload course files" on storage.objects for insert to authenticated
  with check (bucket_id = 'course-media' and (select private.me_is_admin()));
drop policy if exists "Admins replace course files" on storage.objects;
create policy "Admins replace course files" on storage.objects for update to authenticated
  using (bucket_id = 'course-media' and (select private.me_is_admin()))
  with check (bucket_id = 'course-media' and (select private.me_is_admin()));
drop policy if exists "Admins delete course files" on storage.objects;
create policy "Admins delete course files" on storage.objects for delete to authenticated
  using (bucket_id = 'course-media' and (select private.me_is_admin()));
