-- 25 Dec 2026: the messages the database shows say private group, as the app's screens do (pull request #933).
-- Preeti Sinha, Chief Designer, 25 Dec 2026: "make it clear to every codesigner that they can create private group".
-- Words only: each quoted message below is replaced inside its function; no rule, table or person's data changes.
-- The block stops, and changes nothing, if a message is not found exactly once.
set local lock_timeout = '20s';
do $do$
declare r record; d text; q text := chr(39);
begin
  for r in select * from (values
    ('private', 'add_room_invites',    'A private room holds at most 50 Co-Designers', 'A private group holds at most 50 Co-Designers'),
    ('public',  'create_private_room', 'Name the room, in 3 letters or more', 'Name the group, in 3 letters or more'),
    ('public',  'create_private_room', 'Please choose other words for the room', 'Please choose other words for the group'),
    ('public',  'create_private_room', 'You can open 10 private rooms a day', 'You can create 10 private groups a day'),
    ('public',  'invite_to_room',      'Only the person who runs the room can invite', 'Only the person who runs the group can invite'),
    ('public',  'remove_from_room',    'Only the person who runs the room can remove someone', 'Only the person who runs the group can remove someone'),
    ('public',  'remove_from_room',    'Leave the room instead', 'Leave the group instead')
  ) v(sch, fn, was, now_says)
  loop
    select pg_get_functiondef(p.oid) into strict d
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where p.proname = r.fn and n.nspname = r.sch;
    if (length(d) - length(replace(d, q || r.was || q, ''))) / length(q || r.was || q) <> 1 then
      raise exception 'Not found exactly once in %: %', r.fn, r.was;
    end if;
    execute replace(d, q || r.was || q, q || r.now_says || q);
  end loop;
end $do$;
