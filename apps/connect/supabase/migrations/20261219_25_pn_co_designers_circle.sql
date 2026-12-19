-- The Co-Designers' Circle: one private group chat for every Co-Designer, away from the Community feed.
-- Her words, 19 Dec 2026: "can the messaging be created for the co-designers, which is a private space away from the
-- community feed? ... How can it be protected and not available to all members and visitors?", then "Yes" to a
-- locked Co-Designers section in Messages.
-- Who is in it is decided by the database alone: every Co-Designer and every admin, added the moment they become one
-- and removed the moment they stop. Members and visitors can never be added, and the existing rules on messages
-- (only people in a conversation read or write it) then keep it private.

alter table public.conversations add column if not exists kind text;
do $$ begin
  alter table public.conversations add constraint conversations_kind_check check (kind is null or kind = 'co_designers');
exception when duplicate_object then null; end $$;
create unique index if not exists conversations_one_circle on public.conversations (kind) where kind = 'co_designers';

insert into public.conversations (is_group, title, created_by, kind)
select true, 'Co-Designers'' Circle', (select m.id from public.members m where m.is_admin order by m.id limit 1), 'co_designers'
where not exists (select 1 from public.conversations c where c.kind = 'co_designers');

-- Only a Co-Designer or an admin can ever be put in the Circle.
create or replace function private.circle_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.conversations c where c.id = new.conversation_id and c.kind = 'co_designers')
     and not exists (select 1 from public.members m where m.id = new.member_id and (m.is_co_designer or m.is_admin)) then
    raise exception 'The Co-Designers'' Circle is for Co-Designers only' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists conversation_members_circle_guard on public.conversation_members;
create trigger conversation_members_circle_guard before insert on public.conversation_members
  for each row execute function private.circle_guard();

-- Becoming a Co-Designer (or admin) adds the member; ceasing to be one removes them at once.
create or replace function private.circle_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  select c.id into cid from public.conversations c where c.kind = 'co_designers';
  if cid is null then return new; end if;
  if (new.is_co_designer or new.is_admin) and not (coalesce(old.is_co_designer, false) or coalesce(old.is_admin, false)) then
    insert into public.conversation_members (conversation_id, member_id) values (cid, new.id) on conflict do nothing;
  elsif not (new.is_co_designer or new.is_admin) and (coalesce(old.is_co_designer, false) or coalesce(old.is_admin, false)) then
    delete from public.conversation_members where conversation_id = cid and member_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists members_circle_sync on public.members;
create trigger members_circle_sync after update of is_co_designer, is_admin on public.members
  for each row execute function private.circle_sync();

-- Everyone who is a Co-Designer or an admin today
insert into public.conversation_members (conversation_id, member_id)
select c.id, m.id from public.conversations c cross join public.members m
where c.kind = 'co_designers' and (m.is_co_designer or m.is_admin)
on conflict do nothing;

-- The app asks for the Circle here: a Co-Designer gets its id (and is put back in if they left); anyone else gets null.
create or replace function public.co_designer_circle() returns uuid
language plpgsql security definer set search_path = '' as $$
declare cid uuid; me uuid := (select auth.uid());
begin
  if me is null or not exists (select 1 from public.members m where m.id = me and (m.is_co_designer or m.is_admin)) then
    return null;
  end if;
  select c.id into cid from public.conversations c where c.kind = 'co_designers';
  if cid is not null then
    insert into public.conversation_members (conversation_id, member_id) values (cid, me) on conflict do nothing;
  end if;
  return cid;
end $$;

revoke all on function private.circle_guard(), private.circle_sync() from public;
revoke all on function public.co_designer_circle() from public, anon;
grant execute on function public.co_designer_circle() to authenticated;
