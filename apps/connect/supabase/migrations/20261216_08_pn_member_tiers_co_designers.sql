-- Three tiers (the Steward-General, 16 Dec 2026: "Choose Option B and number 2"): visitors read the news, the term
-- sheets and sample deals; members (anyone who joins Perfect Nations, free) see every deal, search, alerts, post and
-- connect; Co-Designers (by invitation or by asking, each approved by the Steward-General) carry the gold badge, write
-- in the private Co-Designers' rooms of each nation, and download. The first 100 Co-Designers are Founding
-- Co-Designers. Verified official is a second badge, set by an administrator.

-- 1. Members: Co-Designer details (set only through the functions below; not in the members' own update grants).
alter table public.members add column if not exists co_designer_since timestamptz;
alter table public.members add column if not exists is_founding boolean not null default false;
alter table public.members add column if not exists is_verified_official boolean not null default false;

create or replace function private.me_is_co_designer()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select m.is_co_designer or m.is_admin from public.members m where m.id = (select auth.uid())), false);
$$;
revoke all on function private.me_is_co_designer() from public;
grant execute on function private.me_is_co_designer() to authenticated, anon;

-- 2. Requests: a member asks, or a Co-Designer invites a member; the Steward-General decides each one.
create table if not exists public.co_designer_requests (
  id bigserial primary key,
  member_id uuid not null references public.members(id) on delete cascade,
  invited_by uuid references public.members(id) on delete set null,
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.members(id) on delete set null
);
create unique index if not exists co_designer_requests_one_pending on public.co_designer_requests (member_id) where status = 'pending';
alter table public.co_designer_requests enable row level security;
drop policy if exists "Members see their own requests; admins see all" on public.co_designer_requests;
create policy "Members see their own requests; admins see all" on public.co_designer_requests for select to authenticated
  using (member_id = (select auth.uid()) or invited_by = (select auth.uid()) or private.me_is_admin());
grant select on public.co_designer_requests to authenticated;

create or replace function private.make_co_designer(p_member uuid, p_by uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  select count(*) into n from public.members where is_co_designer;
  update public.members set is_co_designer = true, co_designer_since = coalesce(co_designer_since, now()),
         is_founding = (is_founding or n < 100)
  where id = p_member and not is_co_designer;
  update public.co_designer_requests set status = 'approved', decided_at = now(), decided_by = p_by
  where member_id = p_member and status = 'pending';
  insert into public.notifications (member_id, kind, actor_id, body)
  values (p_member, 'co_designer', p_by, 'You are now a Co-Designer of Perfect Nations: the gold badge, the Co-Designers'' rooms of every nation and downloads are open to you.');
end $$;
revoke all on function private.make_co_designer(uuid, uuid) from public;

create or replace function public.request_co_designer(note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); rid bigint; a record;
begin
  if me is null or not exists (select 1 from public.members where id = me) then raise exception 'Join Perfect Nations first'; end if;
  if exists (select 1 from public.members where id = me and is_co_designer) then return 'already'; end if;
  if exists (select 1 from public.co_designer_requests where member_id = me and status = 'pending') then return 'pending'; end if;
  insert into public.co_designer_requests (member_id, note) values (me, nullif(left(btrim(coalesce(note, '')), 500), '')) returning id into rid;
  for a in select id from public.members where is_admin loop
    insert into public.notifications (member_id, kind, actor_id, body) values (a.id, 'co_designer_request', me, 'asked to become a Co-Designer');
  end loop;
  return 'pending';
end $$;

create or replace function public.invite_co_designer(member uuid, note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); a record;
begin
  if not private.me_is_co_designer() then raise exception 'Only Co-Designers can invite'; end if;
  if not exists (select 1 from public.members where id = member) then raise exception 'No such member'; end if;
  if exists (select 1 from public.members where id = member and is_co_designer) then return 'already'; end if;
  if private.me_is_admin() then perform private.make_co_designer(member, me); return 'approved'; end if;
  if exists (select 1 from public.co_designer_requests where member_id = member and status = 'pending') then return 'pending'; end if;
  insert into public.co_designer_requests (member_id, invited_by, note) values (member, me, nullif(left(btrim(coalesce(note, '')), 500), ''));
  for a in select id from public.members where is_admin loop
    insert into public.notifications (member_id, kind, actor_id, body) values (a.id, 'co_designer_request', member, 'was invited to become a Co-Designer');
  end loop;
  return 'pending';
end $$;

create or replace function public.decide_co_designer(request bigint, approve boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); r record;
begin
  if not private.me_is_admin() then raise exception 'Only the Steward-General decides'; end if;
  select * into r from public.co_designer_requests where id = request and status = 'pending';
  if not found then return 'gone'; end if;
  if approve then perform private.make_co_designer(r.member_id, me); return 'approved'; end if;
  update public.co_designer_requests set status = 'declined', decided_at = now(), decided_by = me where id = request;
  return 'declined';
end $$;

create or replace function public.set_verified_official(member uuid, verified boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.me_is_admin() then raise exception 'Only the Steward-General verifies'; end if;
  update public.members set is_verified_official = verified where id = member;
end $$;

revoke all on function public.request_co_designer(text), public.invite_co_designer(uuid, text),
  public.decide_co_designer(bigint, boolean), public.set_verified_official(uuid, boolean) from public, anon;
grant execute on function public.request_co_designer(text), public.invite_co_designer(uuid, text),
  public.decide_co_designer(bigint, boolean), public.set_verified_official(uuid, boolean) to authenticated;

-- 3. Posts for Co-Designers only: the Co-Designers' room of each nation, and the Co-Designers tab of the feed.
alter table public.posts add column if not exists audience text not null default 'all';
do $$ begin
  alter table public.posts add constraint posts_audience_check check (audience in ('all', 'co_designers'));
exception when duplicate_object then null; end $$;
grant insert (audience) on public.posts to authenticated;

create or replace function private.post_audience_check()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.audience = 'co_designers' and not private.me_is_co_designer() and (select auth.uid()) is not null then
    raise exception 'Only Co-Designers can write in the Co-Designers'' room' using errcode = 'P0001';
  end if;
  if new.repost_of is not null and exists (select 1 from public.posts p where p.id = new.repost_of and p.audience = 'co_designers') then
    raise exception 'A post from the Co-Designers'' room cannot be reposted' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function private.post_audience_check() from public;
drop trigger if exists posts_audience_check on public.posts;
create trigger posts_audience_check before insert on public.posts for each row execute function private.post_audience_check();

drop policy if exists "Members read visible posts" on public.posts;
create policy "Members read visible posts" on public.posts for select to authenticated
  using (((not is_hidden) and (not private.is_blocked(author_id)) and (audience = 'all' or private.me_is_co_designer()))
         or author_id = (select auth.uid()) or private.me_is_admin());

-- Comments follow their post: a comment on a Co-Designers' post is seen only by those who see the post.
drop policy if exists "Members read visible comments" on public.post_comments;
create policy "Members read visible comments" on public.post_comments for select to authenticated
  using ((((not is_hidden) and (not private.is_blocked(author_id))) or author_id = (select auth.uid()) or private.me_is_admin())
         and exists (select 1 from public.posts p where p.id = post_comments.post_id));

-- 4. Downloads for Co-Designers: every deal of the registers that match a search, as rows for a spreadsheet.
create or replace function public.export_register(q text default '', standards text[] default '{}', regions text[] default '{}', nation text default null)
returns table(nation_name text, deal text, amount text, status text, date_text text, funders text, standards_list text, detail text, url text)
language plpgsql stable security definer set search_path = '' as $$
declare tq tsquery := private.prefix_tsquery(q);
begin
  if not private.me_is_co_designer() then raise exception 'Downloads are for Co-Designers'; end if;
  return query
  select nt.name, d.deal, d.amount, d.status, d.date_text, array_to_string(d.funders, '; '), array_to_string(d.standards, '; '), d.detail, d.url
  from public.deals d
  left join public.nations nt on nt.slug = d.nation_slug
  left join public.register_search s on s.deal_id = d.id
  where (cardinality(export_register.standards) = 0 or d.standards && export_register.standards)
    and (cardinality(export_register.regions) = 0 or nt.region = any(export_register.regions))
    and (export_register.nation is null or d.nation_slug = export_register.nation)
    and (tq is null or s.fts @@ tq)
  order by d.year desc nulls last, d.month desc nulls last, nt.name, d.register_position
  limit 5000;
end $$;
revoke all on function public.export_register(text, text[], text[], text) from public, anon;
grant execute on function public.export_register(text, text[], text[], text) to authenticated;

-- 5. A nation's Co-Designers: the Co-Designers who follow it, shown on its page in the app (members only).
create or replace function public.nation_co_designers(nation text, lim integer default 24)
returns table(id uuid, display_name text, handle text, headline text, institution text, avatar_path text, is_founding boolean, is_verified_official boolean)
language sql stable security definer set search_path = '' as $$
  select m.id, m.display_name, m.handle, m.headline, m.institution, m.avatar_path, m.is_founding, m.is_verified_official
  from public.nation_follows f join public.members m on m.id = f.member_id
  where f.nation_slug = nation_co_designers.nation and m.is_co_designer and (select auth.uid()) is not null
    and not private.is_blocked(m.id)
  order by m.is_verified_official desc, m.co_designer_since
  limit least(greatest(coalesce(lim, 24), 1), 100);
$$;
revoke all on function public.nation_co_designers(text, integer) from public, anon;
grant execute on function public.nation_co_designers(text, integer) to authenticated;

-- 6. The Steward-General is the first Co-Designer.
update public.members set is_co_designer = true, co_designer_since = now(), is_founding = true where is_admin and not is_co_designer;
