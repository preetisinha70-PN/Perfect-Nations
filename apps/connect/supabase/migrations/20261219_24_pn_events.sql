-- Perfect Nations app and website: Events (19 Dec 2026).
-- Preeti Sinha, President and CEO, 19 Dec 2026, after Horasis invited her to speak at its Asia Meeting in Dili:
-- "Start building events feature in app and also on website". Perfect Nations convenes online, from New York:
--   roundtable   Perfect Nations Roundtable: one nation, one deal, four to six speakers, one hour on video,
--                co-hosted by the nation (its UN mission or embassy).
--   nation_week  Nation Week: a written discussion in the Community over about 48 hours, with a featured guest.
--   circle       Co-Designer Circle: a small private video meeting for Co-Designers.
--   briefing     Any other Perfect Nations event.
-- Members register in the app (free). The video link is shown only to members with a place. Reminders come a day and
-- an hour before, in the app and by email. Afterwards the recording opens to members and the report to everyone. The
-- website's Events page (perfectnations.com/events/) reads published events with the publishable key.
-- Admins create and edit events with public.save_event (date and time typed in New York time).

-- 1. Events. Everything here is public once published: title, time, speakers, co-host, report.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'roundtable' check (kind in ('roundtable', 'nation_week', 'circle', 'briefing')),
  format text not null default 'video' check (format in ('video', 'written', 'in_person')),
  audience text not null default 'members' check (audience in ('members', 'co_designers', 'invited')),
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  title text not null check (char_length(title) between 3 and 160),
  subtitle text check (char_length(subtitle) <= 240),
  summary text check (char_length(summary) <= 3000),
  starts_at timestamptz not null,
  minutes integer not null default 60 check (minutes between 15 and 20160),
  ends_at timestamptz,
  nation_slug text references public.nations (slug) on update cascade on delete set null,
  wire_id text,
  post_id uuid references public.posts (id) on delete set null,
  co_host text check (char_length(co_host) <= 200),
  sponsor text check (char_length(sponsor) <= 200),
  place text check (char_length(place) <= 200),
  capacity integer check (capacity between 1 and 100000),
  speakers jsonb not null default '[]' check (jsonb_typeof(speakers) = 'array' and jsonb_array_length(speakers) <= 30),
  announce boolean not null default false,
  report text check (char_length(report) <= 20000),
  report_at timestamptz,
  published_at timestamptz,
  after_notified_at timestamptz,
  created_by uuid default auth.uid() references public.members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.events is 'Perfect Nations events: Roundtables, Nation Weeks, Co-Designer Circles and briefings. draft = admins only; published and cancelled = shown in the app and on perfectnations.com/events/.';
comment on column public.events.speakers is 'A list of {name, title, organisation, role, member_id?}; role is co_chair, moderator, speaker or guest.';
create index if not exists events_starts_idx on public.events (starts_at) where status <> 'draft';
create index if not exists events_nation_idx on public.events (nation_slug) where status <> 'draft';

create or replace function private.event_times() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.ends_at := new.starts_at + make_interval(mins => new.minutes);
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  if tg_op = 'INSERT' then
    if new.report is not null then new.report_at := now(); end if;
  elsif new.report is distinct from old.report and new.report is not null then
    new.report_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists events_times on public.events;
create trigger events_times before insert or update on public.events for each row execute function private.event_times();

-- 2. What only members with a place see: the video link and its note (passcode, dial-in), and the recording.
create table if not exists public.event_access (
  event_id uuid primary key references public.events (id) on delete cascade,
  join_url text check (join_url is null or (join_url ~ '^https://\S{4,}$' and char_length(join_url) <= 500)),
  join_note text check (char_length(join_note) <= 500),
  recording_url text check (recording_url is null or (recording_url ~ '^https://\S{4,}$' and char_length(recording_url) <= 500)),
  updated_at timestamptz not null default now()
);

-- 3. Places.
create table if not exists public.event_registrations (
  event_id uuid not null references public.events (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  status text not null default 'registered'
    check (status in ('registered', 'waitlist', 'requested', 'declined', 'cancelled', 'attended')),
  question text check (char_length(question) <= 1000),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  reminded_day timestamptz,
  reminded_hour timestamptz,
  primary key (event_id, member_id)
);
create index if not exists event_registrations_member_idx on public.event_registrations (member_id);
create index if not exists event_registrations_open_idx on public.event_registrations (event_id, created_at) where status in ('registered', 'waitlist', 'requested');

-- 4. Who may do what. Security definer, so that no policy reads its own table.
create or replace function private.can_join_event(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select case ev.audience
      when 'co_designers' then private.me_is_co_designer()
      when 'invited' then false
      else (select auth.uid()) is not null end
    from public.events ev where ev.id = e), false);
$$;

create or replace function private.has_event_place(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.event_registrations r
                 where r.event_id = e and r.member_id = (select auth.uid()) and r.status in ('registered', 'attended'));
$$;
revoke all on function private.can_join_event(uuid), private.has_event_place(uuid) from public, anon;
grant execute on function private.can_join_event(uuid), private.has_event_place(uuid) to authenticated;

alter table public.events enable row level security;
alter table public.event_access enable row level security;
alter table public.event_registrations enable row level security;

-- Visitors (the website, signed-out app) have no right to call private.me_is_admin(), so they get their own rule.
drop policy if exists "Anyone sees published events" on public.events;
drop policy if exists "Visitors see published events" on public.events;
create policy "Visitors see published events" on public.events for select to anon
  using (status in ('published', 'cancelled'));
drop policy if exists "Members see published events" on public.events;
create policy "Members see published events" on public.events for select to authenticated
  using (status in ('published', 'cancelled') or (select private.me_is_admin()));
drop policy if exists "Admins edit events" on public.events;
create policy "Admins edit events" on public.events for all to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));

drop policy if exists "Admins keep event links" on public.event_access;
create policy "Admins keep event links" on public.event_access for all to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));

drop policy if exists "Members see their own places" on public.event_registrations;
create policy "Members see their own places" on public.event_registrations for select to authenticated
  using (member_id = (select auth.uid()) or (select private.me_is_admin()));

revoke all on public.events, public.event_access, public.event_registrations from anon, authenticated;
grant select on public.events to anon;
grant select, insert, update, delete on public.events, public.event_access to authenticated;
grant select on public.event_registrations to authenticated;

-- The links a member may open: the video link with a place (or as an admin), from the day it is published to the end;
-- the recording once it exists, to every member who could have taken part.
create or replace function public.event_links(e uuid)
returns table (join_url text, join_note text, recording_url text)
language sql stable security definer set search_path = '' as $$
  select case when private.me_is_admin() or (private.has_event_place(e) and ev.status = 'published' and ev.ends_at > now())
              then a.join_url end,
         case when private.me_is_admin() or (private.has_event_place(e) and ev.status = 'published' and ev.ends_at > now())
              then a.join_note end,
         case when private.me_is_admin() or private.has_event_place(e) or private.can_join_event(e)
              then a.recording_url end
  from public.events ev left join public.event_access a on a.event_id = ev.id
  where ev.id = e and (select auth.uid()) is not null and (ev.status <> 'draft' or private.me_is_admin());
$$;

-- How many places are taken (a number only, no names): for "Full, join the waiting list" and the admin's counts.
create or replace function public.event_seats(ids uuid[])
returns table (event_id uuid, registered integer, waitlist integer, requested integer)
language sql stable security definer set search_path = '' as $$
  select ev.id,
         count(r.*) filter (where r.status in ('registered', 'attended'))::int,
         count(r.*) filter (where r.status = 'waitlist')::int,
         count(r.*) filter (where r.status = 'requested')::int
  from public.events ev left join public.event_registrations r on r.event_id = ev.id
  where ev.id = any (ids) and (ev.status <> 'draft' or private.me_is_admin())
  group by ev.id;
$$;

-- 5. Taking a place, giving it up, and deciding (invited events).
create or replace function public.register_for_event(e uuid, question text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  ev public.events;
  st text;
  taken int;
  q text := left(nullif(trim(question), ''), 1000);
  bad text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  select * into ev from public.events x where x.id = e;
  if ev.id is null or ev.status <> 'published' then raise exception 'This event is not open.'; end if;
  if ev.ends_at <= now() then raise exception 'This event has ended.'; end if;
  if ev.audience = 'co_designers' and not private.me_is_co_designer() then
    raise exception 'This event is for Co-Designers.';
  end if;
  if q is not null then
    bad := private.text_problem(q);
    if bad is not null then raise exception 'Your question could not be sent: please rewrite it.'; end if;
  end if;
  select r.status into st from public.event_registrations r where r.event_id = e and r.member_id = me;
  if st in ('registered', 'attended', 'waitlist', 'requested') then
    if q is not null then update public.event_registrations set question = q where event_id = e and member_id = me; end if;
    return st;
  end if;
  if st = 'declined' then return st; end if;
  if ev.audience = 'invited' then
    st := 'requested';
  else
    select count(*) into taken from public.event_registrations r where r.event_id = e and r.status in ('registered', 'attended');
    st := case when ev.capacity is not null and taken >= ev.capacity then 'waitlist' else 'registered' end;
  end if;
  insert into public.event_registrations (event_id, member_id, status, question)
  values (e, me, st, q)
  on conflict (event_id, member_id) do update
    set status = excluded.status, question = coalesce(excluded.question, public.event_registrations.question),
        created_at = now(), decided_at = null, reminded_day = null, reminded_hour = null;
  return st;
end;
$$;

create or replace function public.cancel_event_registration(e uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  was text;
  ev public.events;
  nxt uuid;
begin
  update public.event_registrations r set status = 'cancelled', decided_at = now()
  from (select status from public.event_registrations where event_id = e and member_id = (select auth.uid())) o
  where r.event_id = e and r.member_id = (select auth.uid()) and r.status in ('registered', 'waitlist', 'requested')
  returning o.status into was;
  -- A place given up goes to the first member on the waiting list.
  if was = 'registered' then
    select * into ev from public.events x where x.id = e;
    if ev.status = 'published' and ev.ends_at > now() then
      select r.member_id into nxt from public.event_registrations r
      where r.event_id = e and r.status = 'waitlist' order by r.created_at limit 1;
      if nxt is not null then
        update public.event_registrations set status = 'registered', decided_at = now() where event_id = e and member_id = nxt;
      end if;
    end if;
  end if;
end;
$$;

create or replace function public.decide_event_place(e uuid, member uuid, approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.me_is_admin() then raise exception 'Only an admin can decide.'; end if;
  insert into public.event_registrations (event_id, member_id, status, decided_at)
  values (e, member, case when approve then 'registered' else 'declined' end, now())
  on conflict (event_id, member_id) do update
    set status = case when approve then 'registered' else 'declined' end, decided_at = now();
end;
$$;

-- 6. Saving an event (admins). Date and time are typed in New York time ("2027-01-14 11:00"); the database turns
-- them into a moment. Speakers are checked one by one. The links go into event_access.
create or replace function public.save_event(ev jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  eid uuid := nullif(ev ->> 'id', '')::uuid;
  starts timestamptz;
  sp jsonb := '[]'::jsonb;
  s jsonb;
  nslug text := nullif(trim(ev ->> 'nation_slug'), '');
begin
  if not private.me_is_admin() then raise exception 'Only an admin can save an event.'; end if;
  begin
    starts := (trim(ev ->> 'starts_local'))::timestamp at time zone 'America/New_York';
  exception when others then
    raise exception 'Please write the date and time as 2027-01-14 11:00 (New York time).';
  end;
  if starts is null then raise exception 'Please give the date and time.'; end if;
  if nslug is not null and not exists (select 1 from public.nations n where n.slug = nslug) then
    raise exception 'Unknown nation: %', nslug;
  end if;
  for s in select * from jsonb_array_elements(coalesce(ev -> 'speakers', '[]'::jsonb)) loop
    if char_length(trim(coalesce(s ->> 'name', ''))) < 2 then continue; end if;
    sp := sp || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'name', left(trim(s ->> 'name'), 120),
      'title', left(nullif(trim(s ->> 'title'), ''), 160),
      'organisation', left(nullif(trim(s ->> 'organisation'), ''), 160),
      'role', case when s ->> 'role' in ('co_chair', 'moderator', 'speaker', 'guest') then s ->> 'role' else 'speaker' end,
      'member_id', case when (s ->> 'member_id') ~ '^[0-9a-f-]{36}$' then s ->> 'member_id' end)));
  end loop;

  if eid is null then
    insert into public.events (kind, format, audience, status, title, subtitle, summary, starts_at, minutes, nation_slug,
      wire_id, post_id, co_host, sponsor, place, capacity, speakers, announce, report)
    values (coalesce(ev ->> 'kind', 'roundtable'), coalesce(ev ->> 'format', 'video'), coalesce(ev ->> 'audience', 'members'),
      coalesce(ev ->> 'status', 'draft'), trim(ev ->> 'title'), nullif(trim(ev ->> 'subtitle'), ''), nullif(trim(ev ->> 'summary'), ''),
      starts, coalesce((ev ->> 'minutes')::int, 60), nslug, nullif(trim(ev ->> 'wire_id'), ''),
      nullif(ev ->> 'post_id', '')::uuid, nullif(trim(ev ->> 'co_host'), ''), nullif(trim(ev ->> 'sponsor'), ''),
      nullif(trim(ev ->> 'place'), ''), nullif(ev ->> 'capacity', '')::int, sp, coalesce((ev ->> 'announce')::boolean, false),
      nullif(trim(ev ->> 'report'), ''))
    returning id into eid;
  else
    update public.events set
      kind = coalesce(ev ->> 'kind', kind), format = coalesce(ev ->> 'format', format),
      audience = coalesce(ev ->> 'audience', audience), status = coalesce(ev ->> 'status', status),
      title = trim(ev ->> 'title'), subtitle = nullif(trim(ev ->> 'subtitle'), ''), summary = nullif(trim(ev ->> 'summary'), ''),
      starts_at = starts, minutes = coalesce((ev ->> 'minutes')::int, minutes), nation_slug = nslug,
      wire_id = nullif(trim(ev ->> 'wire_id'), ''), post_id = nullif(ev ->> 'post_id', '')::uuid,
      co_host = nullif(trim(ev ->> 'co_host'), ''), sponsor = nullif(trim(ev ->> 'sponsor'), ''),
      place = nullif(trim(ev ->> 'place'), ''), capacity = nullif(ev ->> 'capacity', '')::int, speakers = sp,
      announce = coalesce((ev ->> 'announce')::boolean, announce), report = nullif(trim(ev ->> 'report'), '')
    where id = eid;
    if not found then raise exception 'Event not found.'; end if;
  end if;

  insert into public.event_access (event_id, join_url, join_note, recording_url, updated_at)
  values (eid, nullif(trim(ev ->> 'join_url'), ''), nullif(trim(ev ->> 'join_note'), ''), nullif(trim(ev ->> 'recording_url'), ''), now())
  on conflict (event_id) do update
    set join_url = excluded.join_url, join_note = excluded.join_note, recording_url = excluded.recording_url, updated_at = now();
  return eid;
end;
$$;

revoke all on function public.event_links(uuid), public.event_seats(uuid[]), public.register_for_event(uuid, text),
  public.cancel_event_registration(uuid), public.decide_event_place(uuid, uuid, boolean), public.save_event(jsonb) from public, anon;
grant execute on function public.event_links(uuid), public.register_for_event(uuid, text), public.cancel_event_registration(uuid),
  public.decide_event_place(uuid, uuid, boolean), public.save_event(jsonb) to authenticated;
grant execute on function public.event_seats(uuid[]) to anon, authenticated;

-- 7. Notes in the bell and by email.
alter table public.notifications add column if not exists event_id uuid references public.events (id) on delete cascade;
do $$
declare
  def text;
  ks text[];
begin
  select pg_get_constraintdef(oid) into def from pg_constraint where conname = 'notifications_kind_check';
  -- The check is stored either as ARRAY['a'::text, ...] or as '{a,b,...}'::text[]: read both, keep every kind.
  select array_agg(distinct k order by k) into ks from (
    select trim(x) as k from unnest(string_to_array(substring(def from '\{([^}]*)\}'), ',')) as x where def like '%{%'
    union select m[1] from regexp_matches(coalesce(def, ''), '''([a-z_]+)''', 'g') as m where def not like '%{%'
    union select unnest(array['event_new', 'event_request', 'event_place', 'event_reminder', 'event_after', 'event_cancelled'])) s;
  if array_length(ks, 1) < 15 then raise exception 'notification kinds could not be read: %', def; end if;
  alter table public.notifications drop constraint if exists notifications_kind_check;
  execute format('alter table public.notifications add constraint notifications_kind_check check (kind = any (%L::text[]))', ks);
end;
$$;

-- "Thu 14 Jan 2027, 11.00 am New York time"
create or replace function private.event_when(t timestamptz) returns text
language sql stable set search_path = '' as $$
  select to_char(t at time zone 'America/New_York', 'FMDy FMDD Mon YYYY, FMHH12.MI am') || ' New York time';
$$;

-- Published: the followers of its nation are told; with "announce", every member; a Circle, every Co-Designer.
-- Cancelled: everyone with a place, on the list or waiting for a decision.
create or replace function private.notify_event_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status = 'draft') and new.ends_at > now() then
    insert into public.notifications (member_id, kind, event_id, body)
    select distinct m.id, 'event_new', new.id,
      'New event: "' || new.title || '", ' || private.event_when(new.starts_at) || '.'
    from public.members m
    where m.id <> coalesce(new.created_by, '00000000-0000-0000-0000-000000000000'::uuid)
      and (new.audience <> 'co_designers' or m.is_co_designer or m.is_admin)
      and (new.announce
           or (new.kind = 'circle' and (m.is_co_designer or m.is_admin))
           or exists (select 1 from public.nation_follows f where f.member_id = m.id and f.nation_slug = new.nation_slug));
  elsif tg_op = 'UPDATE' and new.status = 'cancelled' and old.status = 'published' then
    insert into public.notifications (member_id, kind, event_id, body)
    select r.member_id, 'event_cancelled', new.id, '"' || new.title || '", planned for ' || private.event_when(new.starts_at) || ', is cancelled.'
    from public.event_registrations r where r.event_id = new.id and r.status in ('registered', 'waitlist', 'requested');
  end if;
  if tg_op = 'UPDATE' and new.report is not null and old.report is null and new.ends_at < now() + interval '1 hour' then
    perform private.notify_event_after(new.id);
  end if;
  return new;
end;
$$;

-- After the event: one note to everyone who had a place, when the report or the recording is first added.
create or replace function private.notify_event_after(e uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t text;
begin
  update public.events set after_notified_at = now() where id = e and after_notified_at is null and status = 'published'
  returning title into t;
  if t is null then return; end if;
  insert into public.notifications (member_id, kind, event_id, body)
  select r.member_id, 'event_after', e, '"' || t || '" is over. What was said is now on the event page.'
  from public.event_registrations r where r.event_id = e and r.status in ('registered', 'attended');
end;
$$;

drop trigger if exists events_notify on public.events;
create trigger events_notify after insert or update of status, report on public.events
  for each row execute function private.notify_event_status();

create or replace function private.notify_event_recording() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.recording_url is not null and (tg_op = 'INSERT' or old.recording_url is null) then
    if exists (select 1 from public.events ev where ev.id = new.event_id and ev.ends_at < now() + interval '1 hour') then
      perform private.notify_event_after(new.event_id);
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists event_access_notify on public.event_access;
create trigger event_access_notify after insert or update of recording_url on public.event_access
  for each row execute function private.notify_event_recording();

-- A place taken or asked for reaches the admins; a place confirmed, put on the waiting list or declined reaches the member.
create or replace function private.notify_event_place() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ev public.events;
  was text;
begin
  if tg_op = 'UPDATE' then was := old.status; end if;
  if was is not distinct from new.status then return new; end if;
  select * into ev from public.events x where x.id = new.event_id;
  if new.status in ('registered', 'requested', 'waitlist') and new.decided_at is null then
    insert into public.notifications (member_id, kind, actor_id, event_id, body)
    select m.id, 'event_request', new.member_id, new.event_id,
      case new.status when 'requested' then 'asked to join "' when 'waitlist' then 'joined the waiting list for "' else 'registered for "' end
      || ev.title || '"'
    from public.members m where m.is_admin and m.id <> new.member_id;
  end if;
  if new.status = 'registered' then
    insert into public.notifications (member_id, kind, event_id, body)
    values (new.member_id, 'event_place', new.event_id,
      'Your place at "' || ev.title || '" is confirmed: ' || private.event_when(ev.starts_at) || '. '
      || case ev.format when 'video' then 'The video link is on the event page.' when 'written' then 'The discussion opens in the Community.' else 'The details are on the event page.' end);
  elsif new.status = 'waitlist' then
    insert into public.notifications (member_id, kind, event_id, body)
    values (new.member_id, 'event_place', new.event_id, '"' || ev.title || '" is full. You are on the waiting list, and will be told if a place opens.');
  elsif new.status = 'declined' then
    insert into public.notifications (member_id, kind, event_id, body)
    values (new.member_id, 'event_place', new.event_id, 'Your request to join "' || ev.title || '" was not approved this time.');
  end if;
  return new;
end;
$$;
drop trigger if exists event_registrations_notify on public.event_registrations;
create trigger event_registrations_notify after insert or update of status on public.event_registrations
  for each row execute function private.notify_event_place();

-- 8. Reminders: a day before and about an hour before, to members with a place (run every five minutes). A member who
-- took a place inside the window has just had the confirmation, so is not reminded twice.
create or replace function private.event_reminders() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n1 int;
  n2 int;
begin
  with due as (
    update public.event_registrations r set reminded_day = now()
    from public.events ev
    where ev.id = r.event_id and ev.status = 'published' and r.status = 'registered' and r.reminded_day is null
      and ev.starts_at > now() + interval '2 hours' and ev.starts_at <= now() + interval '24 hours'
      and r.created_at < ev.starts_at - interval '24 hours'
    returning r.member_id, ev.id, ev.title, ev.starts_at)
  insert into public.notifications (member_id, kind, event_id, body)
  select member_id, 'event_reminder', id, 'Coming up: "' || title || '", ' || private.event_when(starts_at) || '.' from due;
  get diagnostics n1 = row_count;

  with due as (
    update public.event_registrations r set reminded_hour = now()
    from public.events ev
    where ev.id = r.event_id and ev.status = 'published' and r.status = 'registered' and r.reminded_hour is null
      and ev.starts_at > now() and ev.starts_at <= now() + interval '65 minutes'
      and r.created_at < ev.starts_at - interval '65 minutes'
    returning r.member_id, ev.id, ev.title, ev.format)
  insert into public.notifications (member_id, kind, event_id, body)
  select member_id, 'event_reminder', id,
    'Starting in about an hour: "' || title || '". '
    || case format when 'video' then 'The video link is on the event page.' when 'written' then 'The discussion opens in the Community.' else 'The details are on the event page.' end
  from due;
  get diagnostics n2 = row_count;
  return n1 + n2;
end;
$$;
revoke all on function private.event_reminders(), private.notify_event_after(uuid), private.event_when(timestamptz) from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'pn-event-reminders';
select cron.schedule('pn-event-reminders', '*/5 * * * *', 'select private.event_reminders();');
