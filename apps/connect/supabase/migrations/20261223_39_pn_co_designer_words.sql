-- 23 Dec 2026: the messages the database shows call members Co-Designers.
-- Preeti Sinha, Chief Designer, 23 Dec 2026: "members should say co-designers".
-- Words only: each quoted message below is replaced inside its function; no rule, table or person's data changes.
-- The block stops, and changes nothing, if a message is not found exactly once.
set local lock_timeout = '20s';
do $do$
declare r record; d text; q text := chr(39);
begin
  for r in select * from (values
    ('public',  'start_conversation', 'A group holds at most 50 members', 'A group holds at most 50 Co-Designers'),
    ('public',  'start_conversation', 'Unknown member', 'Unknown Co-Designer'),
    ('public',  'start_conversation', 'You cannot message this member', 'You cannot message this Co-Designer'),
    ('public',  'start_conversation', 'Connect with each member first', 'Connect with each Co-Designer first'),
    ('private', 'add_room_invites',   'Unknown member', 'Unknown Co-Designer'),
    ('private', 'add_room_invites',   'You cannot invite this member', 'You cannot invite this Co-Designer'),
    ('private', 'add_room_invites',   'Connect with each member first', 'Connect with each Co-Designer first'),
    ('private', 'add_room_invites',   'A member who declined can be invited again after 30 days', 'A Co-Designer who declined can be invited again after 30 days'),
    ('private', 'add_room_invites',   'A private room holds at most 50 members', 'A private room holds at most 50 Co-Designers'),
    ('private', 'reason_words',       'several members reported it', 'several Co-Designers reported it'),
    (null,      'code_problem',       'This code was made for another member.', 'This code was made for another Co-Designer.'),
    (null,      'suggest_people',     'New member', 'New Co-Designer'),
    (null,      'suggest_people',     'Perfect Nations member', 'Perfect Nations Co-Designer'),
    (null,      'handle_new_user',    'New member', 'New Co-Designer')
  ) v(sch, fn, was, now_says)
  loop
    select pg_get_functiondef(p.oid) into strict d
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where p.proname = r.fn and n.nspname in ('public', 'private') and (r.sch is null or n.nspname = r.sch);
    if (length(d) - length(replace(d, q || r.was || q, ''))) / length(q || r.was || q) <> 1 then
      raise exception 'Not found exactly once in %: %', r.fn, r.was;
    end if;
    execute replace(d, q || r.was || q, q || r.now_says || q);
  end loop;
end $do$;
