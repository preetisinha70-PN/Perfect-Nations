-- A request for a course place leaves the admins' bell once it is no longer waiting: when the member cancels it,
-- or when it is approved, declined or bought in the store app. Her words, 19 Dec 2026: "So I shouldn't get these
-- messages waiting for a place in the course", then "Ok" to removing the notice once the member cancels.
-- New notices also carry course_id, so the right one is found.
create or replace function private.notify_course_place() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t text;
  was text;
begin
  if tg_op = 'UPDATE' then was := old.status; end if;
  if was is not distinct from new.status then return new; end if;
  select c.title into t from public.courses c where c.id = new.course_id;
  if was = 'requested' then
    delete from public.notifications n
    where n.kind = 'course_request' and n.actor_id = new.member_id
      and (n.course_id = new.course_id or (n.course_id is null and n.body = 'asked for a place in "' || t || '"'));
  end if;
  if new.status = 'requested' then
    insert into public.notifications (member_id, kind, actor_id, body, course_id)
    select m.id, 'course_request', new.member_id, 'asked for a place in "' || t || '"', new.course_id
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

-- Notices already in the bell for requests that are no longer waiting
delete from public.notifications n
using public.course_enrolments e, public.courses c
where n.kind = 'course_request' and e.member_id = n.actor_id and c.id = e.course_id
  and e.status <> 'requested'
  and (n.course_id = e.course_id or (n.course_id is null and n.body = 'asked for a place in "' || c.title || '"'));
