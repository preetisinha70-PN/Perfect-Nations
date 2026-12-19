-- Perfect Nations app: discount codes and institution places for the courses (19 Dec 2026).
-- Preeti Sinha, President and CEO, 19 Dec 2026, 1.43 pm New York: "In the courses, how do we manage if an institution
-- signs up and asks for 10 places?", then 1.45 pm: "Also, I would like a code section in the payments so that I can
-- give a discount to someone", and "Yes" to building both.
--
-- 1. Discount codes. An admin makes a code on Courses (admin) > Codes: a percentage or a dollar amount off (100% = a
--    free place), for one course or all, with an optional number of uses, expiry date and the one email address it is
--    for. A member types it under Request a place on the web app (never in the store apps, whose prices only the store
--    sets). The request carries the code and the lower price; a 100% code opens the course at once. Ten wrong codes in
--    an hour and the member must wait (no guessing).
-- 2. Institution places. An admin records an order on Courses (admin) > Institutions: the institution, the course, the
--    number of places, the agreed price, the invoice, the lead's name and email, and a date by which places must be
--    taken. The admin enters the email addresses; each person is emailed an invitation, and the course opens as soon
--    as they sign in with that address (at once for an existing member). The order never gives more places than
--    agreed, and an unused place can be moved to someone else. The lead can be emailed a progress report (lessons
--    finished and quiz results), which each person is told about in the invitation and when the place opens.

-- 1. Codes ------------------------------------------------------------------------------------------------------------
create table if not exists public.course_codes (
  code text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{2,29}$'),
  percent_off smallint check (percent_off between 1 and 100),
  amount_off_usd integer check (amount_off_usd between 1 and 100000),
  course_id text references public.courses (id) on delete cascade,
  max_uses integer check (max_uses between 1 and 100000),
  for_email text check (for_email is null or (for_email = lower(for_email) and for_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  expires_on date,
  active boolean not null default true,
  note text check (char_length(note) <= 300),
  created_by uuid default auth.uid() references public.members (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint course_codes_one_discount check ((percent_off is null) <> (amount_off_usd is null))
);
comment on table public.course_codes is 'Discount codes for course places. course_id null = every course; max_uses null = no limit; expires_on = last day it works (New York time); for_email = only this member.';

-- Wrong codes tried, to stop guessing (kept an hour is enough; old rows are harmless).
create table if not exists private.course_code_misses (
  member_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists course_code_misses_idx on private.course_code_misses (member_id, at);

-- 2. Institutions -----------------------------------------------------------------------------------------------------
create table if not exists public.course_institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  course_id text not null references public.courses (id) on delete restrict,
  places integer not null check (places between 1 and 5000),
  price_usd integer check (price_usd >= 0),
  code text references public.course_codes (code) on update cascade on delete set null,
  lead_name text check (char_length(lead_name) <= 120),
  lead_email text check (lead_email is null or (lead_email = lower(lead_email) and lead_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  invoice text not null default 'not_sent' check (invoice in ('not_sent', 'sent', 'paid')),
  join_by date,
  note text check (char_length(note) <= 1000),
  report_requested_at timestamptz,
  report_sent_at timestamptz,
  created_by uuid default auth.uid() references public.members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.course_institutions is 'Places in a course bought by an institution (one invoice). join_by = last day an invited person can take the place.';

create table if not exists public.course_institution_invites (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.course_institutions (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  member_id uuid references public.members (id) on delete set null,
  status text not null default 'invited' check (status in ('invited', 'joined', 'removed')),
  invited_at timestamptz not null default now(),
  emailed_at timestamptz,
  joined_at timestamptz,
  unique (institution_id, email)
);
create index if not exists course_institution_invites_email_idx on public.course_institution_invites (email) where status = 'invited';
create index if not exists course_institution_invites_todo_idx on public.course_institution_invites (invited_at)
  where status = 'invited' and member_id is null and emailed_at is null;

create or replace function private.touch_course_institution() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists course_institutions_touch on public.course_institutions;
create trigger course_institutions_touch before update on public.course_institutions
  for each row execute function private.touch_course_institution();

-- 3. A place remembers its code, its list price and its institution ---------------------------------------------------
alter table public.course_enrolments add column if not exists code text
  references public.course_codes (code) on update cascade on delete set null;
alter table public.course_enrolments add column if not exists list_price_usd integer;
alter table public.course_enrolments add column if not exists institution_id uuid
  references public.course_institutions (id) on delete set null;
alter table public.course_enrolments drop constraint if exists course_enrolments_source_check;
alter table public.course_enrolments add constraint course_enrolments_source_check
  check (source in ('request', 'admin', 'stripe', 'gift', 'play', 'app_store', 'code', 'institution'));

-- 4. Row-level security: codes and institutions are for admins; members reach them only through the functions below.
alter table public.course_codes enable row level security;
alter table public.course_institutions enable row level security;
alter table public.course_institution_invites enable row level security;

drop policy if exists "Admins manage course codes" on public.course_codes;
create policy "Admins manage course codes" on public.course_codes for all to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));
drop policy if exists "Admins manage course institutions" on public.course_institutions;
create policy "Admins manage course institutions" on public.course_institutions for all to authenticated
  using ((select private.me_is_admin())) with check ((select private.me_is_admin()));
drop policy if exists "Admins see course invitations" on public.course_institution_invites;
create policy "Admins see course invitations" on public.course_institution_invites for select to authenticated
  using ((select private.me_is_admin()));

revoke all on public.course_codes, public.course_institutions, public.course_institution_invites from anon, authenticated;
grant select, insert, update, delete on public.course_codes, public.course_institutions to authenticated;
grant select on public.course_institution_invites to authenticated;
revoke all on private.course_code_misses from public, anon, authenticated;

-- 5. Codes: what a code takes off, whether it can be used, and the check a member runs before asking for a place ------
create or replace function private.code_uses(k text) returns integer
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.course_enrolments e where e.code = k and e.status in ('requested', 'active'))::integer
       + (select count(*) from public.course_institutions i where i.code = k)::integer;
$$;

create or replace function private.code_price(k public.course_codes, list integer) returns integer
language sql immutable set search_path = '' as $$
  select greatest(0, case when k.percent_off is not null then round(list * (100 - k.percent_off) / 100.0)::integer
                          else list - k.amount_off_usd end);
$$;

-- Null when the code can be used by this member for this course; otherwise the reason, in words for the member.
create or replace function private.code_problem(k public.course_codes, c text, me uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  mail text;
  mine integer;
begin
  if k.code is null then return 'This code is not valid. Please check it and try again.'; end if;
  if not k.active then return 'This code is no longer active.'; end if;
  if k.expires_on is not null and k.expires_on < (now() at time zone 'America/New_York')::date then
    return 'This code has expired.';
  end if;
  if k.course_id is not null and k.course_id <> c then return 'This code is for another course.'; end if;
  if k.for_email is not null then
    select lower(u.email) into mail from auth.users u where u.id = me;
    if mail is distinct from k.for_email then return 'This code was made for another member.'; end if;
  end if;
  if k.max_uses is not null then
    select count(*) into mine from public.course_enrolments e
    where e.code = k.code and e.member_id = me and e.course_id = c and e.status in ('requested', 'active');
    if private.code_uses(k.code) - mine >= k.max_uses then return 'This code has already been used as many times as it allows.'; end if;
  end if;
  return null;
end;
$$;

create or replace function private.code_misses_now(me uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from private.course_code_misses m where m.member_id = me and m.at > now() - interval '1 hour';
$$;

-- The member's check: the new price, or the reason the code does not work.
create or replace function public.check_course_code(c text, promo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  k public.course_codes;
  list integer;
  why text;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  if private.code_misses_now(me) >= 10 then
    return jsonb_build_object('ok', false, 'message', 'Too many codes tried. Please try again in an hour.');
  end if;
  select x.price_usd into list from public.courses x where x.id = c and x.status <> 'hidden';
  if list is null then raise exception 'This course is not available.'; end if;
  select * into k from public.course_codes x where x.code = upper(trim(coalesce(promo, '')));
  why := private.code_problem(k, c, me);
  if why is not null then
    insert into private.course_code_misses (member_id) values (me);
    return jsonb_build_object('ok', false, 'message', why);
  end if;
  return jsonb_build_object('ok', true, 'code', k.code, 'list', list, 'price', private.code_price(k, list),
    'percent_off', k.percent_off, 'amount_off_usd', k.amount_off_usd);
end;
$$;

-- Asking for a place, now with an optional code. Returns 'requested', 'active' (a 100% code, or a place already
-- open) or 'invalid_code' (the code does not work: nothing is saved, and the try counts against guessing).
drop function if exists public.request_course_place(text, text);
create or replace function public.request_course_place(c text, note text default null, promo text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  st text;
  list integer;
  k public.course_codes;
  pay integer;
  free boolean := false;
begin
  if me is null then raise exception 'Please sign in first.'; end if;
  select x.price_usd into list from public.courses x where x.id = c and x.status <> 'hidden';
  if list is null then raise exception 'This course is not available.'; end if;
  select e.status into st from public.course_enrolments e where e.course_id = c and e.member_id = me;
  if st in ('active', 'requested') then return st; end if;
  pay := list;
  if nullif(trim(coalesce(promo, '')), '') is not null then
    if private.code_misses_now(me) >= 10 then raise exception 'Too many codes tried. Please try again in an hour.'; end if;
    -- The row lock keeps two members from taking a code's last use at the same moment.
    select * into k from public.course_codes x where x.code = upper(trim(promo)) for update;
    if private.code_problem(k, c, me) is not null then
      insert into private.course_code_misses (member_id) values (me);
      return 'invalid_code';
    end if;
    pay := private.code_price(k, list);
    free := pay = 0;
  end if;
  insert into public.course_enrolments (course_id, member_id, status, source, note, code, list_price_usd, amount_usd, decided_at)
  values (c, me, case when free then 'active' else 'requested' end, case when k.code is not null then 'code' else 'request' end,
          left(nullif(trim(note), ''), 1000), k.code, list, pay, case when free then now() end)
  on conflict (course_id, member_id) do update
    set status = excluded.status, source = excluded.source, note = excluded.note, code = excluded.code,
        list_price_usd = excluded.list_price_usd, amount_usd = excluded.amount_usd, requested_at = now(),
        decided_at = excluded.decided_at, decided_by = null, institution_id = null;
  return case when free then 'active' else 'requested' end;
end;
$$;

-- Admin: every code with the number of times it has been used.
create or replace function public.course_codes_with_uses()
returns table (code text, percent_off smallint, amount_off_usd integer, course_id text, max_uses integer, for_email text,
               expires_on date, active boolean, note text, created_at timestamptz, uses integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.me_is_admin() then raise exception 'For admins only.'; end if;
  return query
    select k.code, k.percent_off, k.amount_off_usd, k.course_id, k.max_uses, k.for_email, k.expires_on, k.active, k.note,
           k.created_at, private.code_uses(k.code)
    from public.course_codes k order by k.created_at desc;
end;
$$;

-- 6. Institutions: taking an invited place, inviting, moving a place, and the progress report -------------------------
-- Opens every waiting invitation for this member's confirmed email address. Never fails a sign-in.
create or replace function private.claim_invites_for(mem uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  mail text;
  r record;
  n integer := 0;
begin
  select lower(u.email) into mail from auth.users u where u.id = mem and u.email_confirmed_at is not null;
  if mail is null or not exists (select 1 from public.members m where m.id = mem) then return 0; end if;
  for r in
    select v.id, i.id as inst, i.course_id
    from public.course_institution_invites v join public.course_institutions i on i.id = v.institution_id
    where v.email = mail and v.status = 'invited'
      and (i.join_by is null or i.join_by >= (now() at time zone 'America/New_York')::date)
    for update of v
  loop
    update public.course_institution_invites set member_id = mem, status = 'joined', joined_at = now() where id = r.id;
    insert into public.course_enrolments (course_id, member_id, status, source, institution_id, decided_at)
    values (r.course_id, mem, 'active', 'institution', r.inst, now())
    on conflict (course_id, member_id) do update
      set status = 'active', source = 'institution', institution_id = r.inst, decided_at = now(), decided_by = null,
          code = null, list_price_usd = null, amount_usd = null -- a waiting request with a code gives its use back
      where public.course_enrolments.status <> 'active';
    -- A member who already had the place keeps it as it was; the institution still sees the progress.
    update public.course_enrolments set institution_id = r.inst
    where course_id = r.course_id and member_id = mem and institution_id is null;
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.claim_course_invites() returns integer
language sql security definer set search_path = '' as $$
  select case when (select auth.uid()) is null then 0 else private.claim_invites_for((select auth.uid())) end;
$$;

-- A new member whose confirmed address was invited gets the place at once; so does a member who confirms it later.
create or replace function private.claim_invites_on_join() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform private.claim_invites_for(new.id);
  exception when others then
    null; -- never block a sign-up or a confirmation; the app claims again when Courses opens
  end;
  return new;
end;
$$;
drop trigger if exists members_claim_course_invites on public.members;
create trigger members_claim_course_invites after insert on public.members
  for each row execute function private.claim_invites_on_join();
drop trigger if exists pn_claim_course_invites on auth.users;
create trigger pn_claim_course_invites after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function private.claim_invites_on_join();

-- Admin: invite a list of addresses. Never more people than the places agreed; existing members get the place at once.
create or replace function public.invite_to_course_institution(inst uuid, emails text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  i public.course_institutions;
  e text;
  used integer;
  uid uuid;
  added integer := 0;
  already integer := 0;
  no_room integer := 0;
  opened integer := 0;
  bad text[] := '{}';
begin
  if not private.me_is_admin() then raise exception 'Only an admin can invite.'; end if;
  select * into i from public.course_institutions x where x.id = inst for update;
  if i.id is null then raise exception 'Institution not found.'; end if;
  foreach e in array coalesce(emails, '{}') loop
    e := lower(trim(e));
    if e = '' then continue; end if;
    if char_length(e) > 254 or e !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then bad := bad || e; continue; end if;
    if exists (select 1 from public.course_institution_invites v where v.institution_id = inst and v.email = e and v.status <> 'removed') then
      already := already + 1; continue;
    end if;
    select count(*) into used from public.course_institution_invites v where v.institution_id = inst and v.status <> 'removed';
    if used >= i.places then no_room := no_room + 1; continue; end if;
    insert into public.course_institution_invites (institution_id, email) values (inst, e)
    on conflict (institution_id, email) do update
      set status = 'invited', member_id = null, joined_at = null, emailed_at = null, invited_at = now();
    added := added + 1;
    select u.id into uid from auth.users u where lower(u.email) = e and u.email_confirmed_at is not null limit 1;
    if uid is not null then opened := opened + private.claim_invites_for(uid); end if;
  end loop;
  return jsonb_build_object('added', added, 'already', already, 'full', no_room, 'opened', opened, 'bad', to_jsonb(bad));
end;
$$;

-- Admin: free a place nobody has taken yet, so it can go to someone else.
create or replace function public.remove_course_invite(invite uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.me_is_admin() then raise exception 'Only an admin can change invitations.'; end if;
  update public.course_institution_invites set status = 'removed' where id = invite and status = 'invited';
  if not found then raise exception 'Only a place that has not been taken yet can be moved.'; end if;
end;
$$;

-- Admin (and the email sender): each invited person, their place and their progress in the course.
create or replace function public.course_institution_report(inst uuid)
returns table (email text, name text, status text, joined_at timestamptz, done integer, total integer,
               score integer, out_of integer, last_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.me_is_admin() or coalesce((select auth.role()), '') = 'service_role') then
    raise exception 'For admins only.';
  end if;
  return query
    select v.email, m.display_name, v.status, v.joined_at, coalesce(p.done, 0), t.total, p.score, p.out_of, p.last_at
    from public.course_institution_invites v
    join public.course_institutions i on i.id = v.institution_id
    left join public.members m on m.id = v.member_id
    cross join lateral (select count(*)::integer as total from public.course_lessons l where l.course_id = i.course_id) t
    left join lateral (
      select count(*)::integer as done, sum(cp.quiz_score)::integer as score, sum(cp.quiz_total)::integer as out_of,
             max(cp.completed_at) as last_at
      from public.course_progress cp join public.course_lessons l on l.id = cp.lesson_id
      where cp.member_id = v.member_id and l.course_id = i.course_id) p on true
    where v.institution_id = inst and v.status <> 'removed'
    order by (v.status = 'joined') desc, coalesce(p.done, 0) desc, m.display_name nulls last, v.email;
end;
$$;

-- A member: the institution that gave them their place in a course, if any.
create or replace function public.my_course_institution(c text) returns text
language sql stable security definer set search_path = '' as $$
  select i.name from public.course_enrolments e join public.course_institutions i on i.id = e.institution_id
  where e.course_id = c and e.member_id = (select auth.uid()) and e.status = 'active';
$$;

revoke all on function private.code_uses(text), private.code_price(public.course_codes, integer),
  private.code_problem(public.course_codes, text, uuid), private.code_misses_now(uuid), private.claim_invites_for(uuid),
  private.claim_invites_on_join(), private.touch_course_institution() from public, anon, authenticated;
revoke all on function public.check_course_code(text, text), public.request_course_place(text, text, text),
  public.course_codes_with_uses(), public.claim_course_invites(), public.invite_to_course_institution(uuid, text[]),
  public.remove_course_invite(uuid), public.course_institution_report(uuid), public.my_course_institution(text)
  from public, anon;
grant execute on function public.check_course_code(text, text), public.request_course_place(text, text, text),
  public.course_codes_with_uses(), public.claim_course_invites(), public.invite_to_course_institution(uuid, text[]),
  public.remove_course_invite(uuid), public.course_institution_report(uuid), public.my_course_institution(text)
  to authenticated;
grant execute on function public.course_institution_report(uuid) to service_role;

-- 7. Notices: a request shows its code and price; a free place by code tells the admins; a place from an institution
--    tells the member who gave it and that the institution sees their progress.
create or replace function private.notify_course_place() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t text;
  was text;
  inst text;
  extra text := '';
begin
  if tg_op = 'UPDATE' then was := old.status; end if;
  if was is not distinct from new.status then return new; end if;
  select c.title into t from public.courses c where c.id = new.course_id;
  if new.institution_id is not null then
    select i.name into inst from public.course_institutions i where i.id = new.institution_id;
  end if;
  if was = 'requested' then
    delete from public.notifications n
    where n.kind = 'course_request' and n.actor_id = new.member_id
      and (n.course_id = new.course_id or (n.course_id is null and n.body like 'asked for a place in "' || t || '"%'));
  end if;
  if new.status = 'requested' then
    if new.code is not null then
      extra := ' with code ' || new.code || ' (US$ ' || coalesce(new.amount_usd, 0) || ' in place of US$ '
               || coalesce(new.list_price_usd, 0) || ')';
    end if;
    insert into public.notifications (member_id, kind, actor_id, body, course_id)
    select m.id, 'course_request', new.member_id, 'asked for a place in "' || t || '"' || extra, new.course_id
    from public.members m where m.is_admin and m.id <> new.member_id;
  elsif new.status in ('active', 'declined') then
    insert into public.notifications (member_id, kind, body)
    values (new.member_id, 'course_place', case
      when new.status = 'active' and inst is not null then
        'Your place in "' || t || '", from ' || inst || ', is confirmed. Every lesson is now open to you. ' || inst ||
        ' sees your progress in this course: the lessons you finish and your quiz results.'
      when new.status = 'active' then 'Your place in "' || t || '" is confirmed. Every lesson is now open to you.'
      else 'Your request for a place in "' || t || '" was not approved this time.' end);
    if new.status = 'active' and new.source = 'code' and new.decided_by is null then
      insert into public.notifications (member_id, kind, actor_id, body, course_id, read_at)
      select m.id, 'course_request', new.member_id, 'took a free place in "' || t || '" with code ' || new.code,
             new.course_id, null
      from public.members m where m.is_admin and m.id <> new.member_id;
    end if;
  end if;
  return new;
end;
$$;

-- 8. The email sender also wakes for invitations to send and progress reports asked for.
create or replace function private.email_kick()
returns void language plpgsql security definer set search_path = '' as $$
declare resp record;
begin
  if not exists (select 1 from public.notifications where emailed_at is null and created_at > now() - interval '2 days')
     and not exists (select 1 from public.course_institution_invites v
                     where v.status = 'invited' and v.member_id is null and v.emailed_at is null)
     and not exists (select 1 from public.course_institutions i
                     where i.report_requested_at is not null and i.lead_email is not null
                       and (i.report_sent_at is null or i.report_sent_at < i.report_requested_at)) then
    return;
  end if;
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
