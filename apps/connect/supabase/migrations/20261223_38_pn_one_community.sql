-- One open Design Studio (Preeti Sinha, President and CEO, 22 Dec 2026: "LinkedIn fb and insta do not have separate
-- communities so shld I decide not to have separate official rooms or restricted data", then "Yes please").
-- 1. Every member sees every nation's Data Room, the full Perfect Nations view and downloads (2,000 deals a day).
-- 2. The PN Pipeline is for the administrator alone, with its alerts.
-- 3. Everyone who joins is a Co-Designer. The Chief Designer names Principal Designers, and 100 Founding Co-Designers
--    by invitation; titles open nothing. Requests and members' invitations stop.
-- 4. Private rooms: any member opens one and invites their connections, who accept or decline. Unlisted.
-- 5. Messages and room invitations alert the member, in the app and by email, never with the words or the room's name.
-- 6. Sign-up takes the field a member works in (a student is recorded as one).
-- Nothing is deleted: the Co-Designers' Circle and the nation rooms stay in the database, hidden by the app.

-- ---------------------------------------------------------------- small helpers
create or replace function private.me_is_member() returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.members m where m.id = (select auth.uid()));
$$;
revoke all on function private.me_is_member() from public;
grant execute on function private.me_is_member() to anon, authenticated, service_role;

-- Changes words inside a live function, and stops if they are not there exactly once.
create or replace function private.patch_fn(fn regprocedure, was text, becomes text) returns void
language plpgsql set search_path to '' as $$
declare d text := pg_catalog.pg_get_functiondef(fn); n int;
begin
  n := (char_length(d) - char_length(replace(d, was, ''))) / char_length(was);
  if n <> 1 then raise exception 'patch_fn: % holds the words % times', fn, n; end if;
  execute replace(d, was, becomes);
end $$;
revoke all on function private.patch_fn(regprocedure, text, text) from public;

-- ---------------------------------------------------------------- 1 and 2. open data, private Pipeline
select private.patch_fn('public.data_room(text)',
  'full_access boolean := coalesce(private.me_is_co_designer(), false) or coalesce(private.me_is_admin(), false);',
  'full_access boolean := private.me_is_member();
  sees_pipeline boolean := private.me_is_admin(); -- 22 Dec 2026: the PN Pipeline is for the administrator alone');
select private.patch_fn('public.data_room(text)', '''pipeline_locked'', not full_access', '''pipeline_locked'', not sees_pipeline');
select private.patch_fn('public.data_room(text)', 'where p.nation_slug = p_slug and full_access)', 'where p.nation_slug = p_slug and sees_pipeline)');
select private.patch_fn('public.data_room(text)', '(select count(*) from public.pipeline p where p.nation_slug = p_slug))',
  'case when sees_pipeline then (select count(*) from public.pipeline p where p.nation_slug = p_slug) else 0 end)');
select private.patch_fn('public.note_private(integer)', 'full_access boolean := coalesce(private.me_is_co_designer(), false)', 'full_access boolean := private.me_is_member()');
select private.patch_fn('public.deal_texts(text[],text[])', 'coalesce(private.me_is_co_designer(), false)', 'private.me_is_member()');

alter policy "Co-Designers see the Pipeline" on public.pipeline using ((select private.me_is_admin()));
alter policy "Co-Designers see the Pipeline" on public.pipeline rename to "The administrator sees the Pipeline";
alter policy "Co-Designers read deal translations" on public.deal_text using ((select private.me_is_member()));
alter policy "Co-Designers read deal translations" on public.deal_text rename to "Members read deal translations";
select private.patch_fn('private.pipeline_track()',
  'join public.nation_follows f on f.nation_slug = x.nation_slug;',
  'join public.nation_follows f on f.nation_slug = x.nation_slug
    join public.members adm on adm.id = f.member_id and adm.is_admin;');

-- Downloads for every member, 2,000 deals a day each (New York days), so that nobody copies the database at once.
create table if not exists private.download_log (
  member_id uuid not null references public.members(id) on delete cascade,
  day date not null,
  deals int not null default 0,
  primary key (member_id, day)
);
create or replace function public.export_register(q text default ''::text, standards text[] default '{}'::text[], regions text[] default '{}'::text[], nation text default null::text)
returns table(nation_name text, deal text, amount text, status text, date_text text, funders text, standards_list text, detail text, url text)
language plpgsql volatile security definer set search_path to '' as $function$
declare tq tsquery := private.prefix_tsquery(q);
  rg text[] := array(select r from unnest(coalesce(export_register.regions, '{}')) r where position(':' in r) = 0);
  caps text[] := array(select substr(r, 9) from unnest(coalesce(export_register.regions, '{}')) r where r like 'capital:%');
  srcs text[] := array(select substr(r, 8) from unnest(coalesce(export_register.regions, '{}')) r where r like 'source:%');
  scopes text[] := array(select substr(r, 7) from unnest(coalesce(export_register.regions, '{}')) r where r like 'scope:%');
  me uuid := (select auth.uid());
  today date := (now() at time zone 'America/New_York')::date;
  most constant int := 2000;
  room int; got int;
begin
  if not private.me_is_member() then raise exception 'Join Perfect Nations to download deals'; end if;
  if private.me_is_admin() then
    room := 100000;
  else
    insert into private.download_log (member_id, day) values (me, today) on conflict do nothing;
    -- the row is locked, so two downloads at once cannot both spend the same allowance
    select most - l.deals into room from private.download_log l where l.member_id = me and l.day = today for update;
    if room <= 0 then raise exception 'You have downloaded 2,000 deals today, the most in one day. Please come back tomorrow.'; end if;
  end if;
  return query
  select coalesce(nt.name, private.scope_label(d.scope, d.region)), d.deal, d.amount, d.status, d.date_text, array_to_string(d.funders, '; '), array_to_string(d.standards, '; '), d.detail,
         case when public.is_trusted_url(d.url) then d.url end
  from public.deals d
  left join public.nations nt on nt.slug = d.nation_slug
  left join public.register_search s on s.deal_id = d.id
  where (case when 'grants:only' = any(coalesce(export_register.regions, '{}')) then d.same_as is null and d.grant_kind = 'plain' else d.counted end) and (cardinality(export_register.standards) = 0 or d.standards && export_register.standards or ('Enablers' = any(export_register.standards) and d.enabler is not null))
    and (cardinality(rg) = 0 or coalesce(nt.region, d.region) = any(rg))
    and (cardinality(caps) = 0 or private.deal_capital(d) = any(caps))
    and (cardinality(srcs) = 0 or d.source = any(srcs)) and (cardinality(scopes) = 0 or d.scope = any(scopes))
    and (export_register.nation is null or d.nation_slug = export_register.nation or d.scope = export_register.nation)
    and (tq is null or s.fts @@ tq)
  order by d.year desc nulls last, d.month desc nulls last, nt.name, d.register_position
  limit room;
  get diagnostics got = row_count;
  if room <= most then
    update private.download_log l set deals = l.deals + got where l.member_id = me and l.day = today;
  end if;
end $function$;

-- ---------------------------------------------------------------- 3. the titles of the Design Studio
-- Preeti Sinha, 23 Dec 2026: "we'll make 100 founding co-designers, - by invitation, I will be chief designer, then
-- principal designers with a badge that looks like the logo trophy and everyone is a co-designer". Titles open nothing.
-- members.is_co_designer stays as it was: it only guards the hidden Circle and rooms.
alter table public.members add column if not exists is_principal boolean not null default false;
alter table public.members add column if not exists is_chief boolean not null default false;
create unique index if not exists members_one_chief on public.members (is_chief) where is_chief;
do $chief$ begin
  if (select count(*) from public.members where is_admin) <> 1 then raise exception 'Expected one administrator to be Chief Designer'; end if;
  update public.members set is_chief = true where is_admin;
end $chief$;
alter policy "Members create their own profile" on public.members
  with check (id = (select auth.uid()) and not is_admin and not is_co_designer and not is_principal and not is_chief and not is_founding and not is_verified_official and posting_blocked_until is null);

create or replace function public.set_designer_title(member uuid, title text, award boolean) returns boolean
language plpgsql security definer set search_path to '' as $$
declare changed boolean;
begin
  if not private.me_is_admin() then raise exception 'Perfect Nations awards the titles of the Design Studio'; end if;
  if title = 'principal' then
    update public.members set is_principal = award where id = member and is_principal <> award;
    changed := found;
  elsif title = 'founding' then
    if award then
      perform pg_advisory_xact_lock(hashtext('pn-founding'));
      if (select count(*) from public.members where is_founding and id <> member) >= 100 then raise exception 'All 100 Founding Co-Designers have been named'; end if;
    end if;
    update public.members set is_founding = award where id = member and is_founding <> award;
    changed := found;
  else raise exception 'Unknown title'; end if;
  if changed and award then
    insert into public.notifications (member_id, kind, actor_id, body) values (member, 'co_designer', (select auth.uid()), case title
      when 'principal' then 'Perfect Nations has named you a Principal Designer, for what you bring to the Design Studio. The title and its trophy badge now show on your profile.'
      else 'Perfect Nations has invited you to be one of its 100 Founding Co-Designers. The title now shows on your profile.' end);
  end if;
  return changed;
end $$;
revoke all on function public.set_designer_title(uuid, text, boolean) from public, anon;
grant execute on function public.set_designer_title(uuid, text, boolean) to authenticated, service_role;

select private.patch_fn('public.invite_co_designer(uuid,text)',
  'if not private.me_is_co_designer() then raise exception ''Only Co-Designers can invite''; end if;',
  'if me is not null then raise exception ''Everyone in the Design Studio is now a Co-Designer''; end if;');
select private.patch_fn('public.request_co_designer(text)',
  'if me is null or not exists',
  'if me is not null then raise exception ''You are already a Co-Designer: everyone in the Design Studio is''; end if;
  if me is null or not exists');

-- ---------------------------------------------------------------- 6. sign-up
select private.patch_fn('private.handle_new_user()',
  'insert into public.members (id, handle, display_name, headline, institution, city, country)',
  'insert into public.members (id, handle, display_name, role_kind, headline, institution, city, country)');
select private.patch_fn('private.handle_new_user()',
  'coalesce(left(nm, 80), ''New member''),',
  'coalesce(left(nm, 80), ''New member''),
          case when md ->> ''role_kind'' = ''student'' then ''student'' end,');

-- ---------------------------------------------------------------- 4. private rooms
alter table public.conversations drop constraint conversations_kind_check;
alter table public.conversations add constraint conversations_kind_check check (kind is null or kind in ('co_designers', 'private_room'));
alter table public.conversations add column if not exists nation_slug text references public.nations(slug) on delete set null;
alter table public.conversations add column if not exists purpose text check (char_length(purpose) <= 160);

create table public.room_invites (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  invited_by uuid references public.members(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  primary key (conversation_id, member_id)
);
create index room_invites_member on public.room_invites (member_id) where status = 'pending';
alter table public.room_invites enable row level security;
revoke all on public.room_invites from anon, authenticated;
grant select on public.room_invites to authenticated;

create or replace function private.runs_room(cid uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.conversations c join public.conversation_members cm on cm.conversation_id = c.id and cm.member_id = c.created_by
                 where c.id = cid and c.kind = 'private_room' and c.created_by = (select auth.uid()));
$$;
revoke all on function private.runs_room(uuid) from public;
grant execute on function private.runs_room(uuid) to authenticated, service_role;
create policy "Members read their invitations, and a room's creator those of the room" on public.room_invites
  for select to authenticated using (member_id = (select auth.uid()) or (select private.runs_room(conversation_id)));

alter table public.notifications add column if not exists conversation_id uuid references public.conversations(id) on delete cascade;
create index if not exists notifications_conversation on public.notifications (conversation_id) where conversation_id is not null;
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind = any (array['co_designer','co_designer_request','comment','connect_accept',
  'connect_request','course_offer','course_place','course_request','daily_question','event_after','event_cancelled','event_new','event_place','event_reminder',
  'event_request','like','mention','message','moderation','pipeline','repost','room_invite','room_reply','topic']));

create or replace function private.add_room_invites(cid uuid, ids uuid[]) returns int
language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid()); o uuid; n int := 0; st text; at timestamptz;
begin
  foreach o in array coalesce(ids, '{}') loop
    continue when o is null or o = me or exists (select 1 from public.conversation_members x where x.conversation_id = cid and x.member_id = o);
    if not exists (select 1 from public.members m where m.id = o) then raise exception 'Unknown member'; end if;
    if private.is_blocked(o) then raise exception 'You cannot invite this member'; end if;
    if not private.me_is_admin() and not private.are_connected(me, o) then raise exception 'Connect with each member first'; end if;
    select i.status, i.decided_at into st, at from public.room_invites i where i.conversation_id = cid and i.member_id = o;
    if found then
      continue when st = 'pending';
      if st = 'declined' and at > now() - interval '30 days' then raise exception 'A member who declined can be invited again after 30 days'; end if;
      update public.room_invites set status = 'pending', invited_by = me, created_at = now(), decided_at = null where conversation_id = cid and member_id = o;
    else
      insert into public.room_invites (conversation_id, member_id, invited_by) values (cid, o, me);
    end if;
    insert into public.notifications (member_id, kind, actor_id, conversation_id) values (o, 'room_invite', me, cid);
    n := n + 1;
  end loop;
  if (select count(*) from public.conversation_members x where x.conversation_id = cid)
     + (select count(*) from public.room_invites i where i.conversation_id = cid and i.status = 'pending') > 50 then
    raise exception 'A private room holds at most 50 members';
  end if;
  return n;
end $$;
revoke all on function private.add_room_invites(uuid, uuid[]) from public;

create or replace function public.create_private_room(room_name text, member_ids uuid[], room_purpose text default null, nation text default null) returns uuid
language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid()); cid uuid; nm text := left(btrim(coalesce(room_name, '')), 80); pu text := nullif(left(btrim(coalesce(room_purpose, '')), 160), '');
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not private.can_post() then raise exception 'Posting is paused for this account'; end if;
  if char_length(nm) < 3 then raise exception 'Name the room, in 3 letters or more'; end if;
  if private.text_problem(nm) is not null or (pu is not null and private.text_problem(pu) is not null) then raise exception 'Please choose other words for the room'; end if;
  if nation is not null and not exists (select 1 from public.nations x where x.slug = nation) then raise exception 'No such nation'; end if;
  if (select count(*) from public.conversations c where c.created_by = me and c.kind = 'private_room' and c.created_at > now() - interval '1 day') >= 10 then
    raise exception 'You can open 10 private rooms a day';
  end if;
  insert into public.conversations (is_group, kind, title, purpose, nation_slug, created_by) values (true, 'private_room', nm, pu, nation, me) returning id into cid;
  insert into public.conversation_members (conversation_id, member_id) values (cid, me);
  if private.add_room_invites(cid, member_ids) = 0 then raise exception 'Choose someone to invite'; end if;
  return cid;
end $$;

create or replace function public.invite_to_room(room uuid, member_ids uuid[]) returns int
language plpgsql security definer set search_path to '' as $$
begin
  if not private.runs_room(room) then raise exception 'Only the person who runs the room can invite'; end if;
  if not private.can_post() then raise exception 'Posting is paused for this account'; end if;
  return private.add_room_invites(room, member_ids);
end $$;

create or replace function public.answer_room_invite(room uuid, accept boolean) returns text
language plpgsql security definer set search_path to '' as $$
declare me uuid := (select auth.uid());
begin
  update public.room_invites set status = case when accept then 'accepted' else 'declined' end, decided_at = now()
  where conversation_id = room and member_id = me and status = 'pending';
  if not found then return 'gone'; end if;
  update public.notifications set read_at = coalesce(read_at, now()) where member_id = me and kind = 'room_invite' and conversation_id = room;
  if accept then insert into public.conversation_members (conversation_id, member_id) values (room, me) on conflict do nothing; return 'accepted'; end if;
  return 'declined';
end $$;

-- Takes a member out of the room, or withdraws an invitation not yet answered.
create or replace function public.remove_from_room(room uuid, member uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if not private.runs_room(room) then raise exception 'Only the person who runs the room can remove someone'; end if;
  if member = (select auth.uid()) then raise exception 'Leave the room instead'; end if;
  delete from public.conversation_members where conversation_id = room and member_id = member;
  delete from public.room_invites where conversation_id = room and member_id = member;
  delete from public.notifications where conversation_id = room and member_id = member;
end $$;

create or replace function public.my_room_invites()
returns table(conversation_id uuid, title text, purpose text, nation_slug text, invited_by uuid, inviter text, members int, created_at timestamptz)
language sql stable security definer set search_path to '' as $$
  select i.conversation_id, c.title, c.purpose, c.nation_slug, i.invited_by, m.display_name,
         (select count(*)::int from public.conversation_members x where x.conversation_id = c.id), i.created_at
  from public.room_invites i join public.conversations c on c.id = i.conversation_id left join public.members m on m.id = i.invited_by
  where i.member_id = (select auth.uid()) and i.status = 'pending' and not private.is_blocked(coalesce(i.invited_by, i.member_id))
  order by i.created_at desc;
$$;

revoke all on function public.create_private_room(text, uuid[], text, text), public.invite_to_room(uuid, uuid[]), public.answer_room_invite(uuid, boolean),
  public.remove_from_room(uuid, uuid), public.my_room_invites() from public, anon;
grant execute on function public.create_private_room(text, uuid[], text, text), public.invite_to_room(uuid, uuid[]), public.answer_room_invite(uuid, boolean),
  public.remove_from_room(uuid, uuid), public.my_room_invites() to authenticated, service_role;

-- When the person who runs a room leaves, the member who has been there longest runs it; an empty room closes.
create or replace function private.room_after_leave() returns trigger
language plpgsql security definer set search_path to '' as $$
declare c record; heir uuid;
begin
  select id, created_by into c from public.conversations where id = old.conversation_id and kind = 'private_room';
  if not found then return null; end if;
  delete from public.room_invites where conversation_id = c.id and member_id = old.member_id;
  if c.created_by is null or c.created_by = old.member_id then
    select x.member_id into heir from public.conversation_members x where x.conversation_id = c.id order by x.joined_at, x.member_id limit 1;
    if heir is null then delete from public.conversations where id = c.id;
    else update public.conversations set created_by = heir where id = c.id; end if;
  end if;
  return null;
end $$;
create trigger conversation_members_room_after_leave after delete on public.conversation_members for each row execute function private.room_after_leave();

-- ---------------------------------------------------------------- 5. alerts for messages
-- One unread alert a conversation, however many messages arrive; opening the conversation marks it read.
create or replace function private.notify_message() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if new.is_hidden then return null; end if;
  insert into public.notifications (member_id, kind, actor_id, conversation_id)
  select cm.member_id, 'message', new.author_id, new.conversation_id
  from public.conversation_members cm join public.conversations c on c.id = cm.conversation_id
  where cm.conversation_id = new.conversation_id and cm.member_id <> new.author_id and c.kind is distinct from 'co_designers'
    and not exists (select 1 from public.notifications n where n.member_id = cm.member_id and n.kind = 'message' and n.conversation_id = new.conversation_id and n.read_at is null)
    and not exists (select 1 from public.blocks b where (b.blocker = cm.member_id and b.blocked = new.author_id) or (b.blocker = new.author_id and b.blocked = cm.member_id));
  return null;
end $$;
create trigger messages_notify after insert on public.messages for each row execute function private.notify_message();

drop function private.patch_fn(regprocedure, text, text);
