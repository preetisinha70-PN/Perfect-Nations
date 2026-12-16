-- Perfect Nations app: people you may know (16 Dec 2026), for the right-hand column on laptops.
-- The way LinkedIn, Facebook and Instagram start: people your connections know, people who follow the same nations,
-- people in the same field and the same country, and new members. Never someone already connected or asked,
-- someone blocked either way, or oneself. Profiles are for signed-in members only, so visitors get nothing.
create or replace function public.suggest_people(lim integer default 6)
returns table (id uuid, display_name text, headline text, institution text, role_kind text, country text, avatar_path text,
               is_co_designer boolean, reason text, score real)
language sql stable security definer set search_path = '' as $$
  with me as (
    select m.id, m.role_kind, m.country from public.members m where m.id = (select auth.uid())
  ), mine as (
    select case when c.requester = me.id then c.addressee else c.requester end as other, c.status
    from public.connections c, me where me.id in (c.requester, c.addressee)
  ), cand as (
    select m.* from public.members m
    where exists (select 1 from me) and m.id <> (select id from me) and not private.is_blocked(m.id)
      and not exists (select 1 from mine where mine.other = m.id)
      and not exists (select 1 from public.blocks b, me where (b.blocker = me.id and b.blocked = m.id) or (b.blocker = m.id and b.blocked = me.id))
  ), scored as (
    select c.*,
      (select count(*) from mine f join public.connections c2 on c2.status = 'accepted'
         and ((c2.requester = f.other and c2.addressee = c.id) or (c2.addressee = f.other and c2.requester = c.id))
       where f.status = 'accepted')::int as mutual,
      (select count(*) from public.nation_follows a join public.nation_follows b on a.nation_slug = b.nation_slug, me
       where a.member_id = me.id and b.member_id = c.id)::int as shared,
      (select n.name from public.nation_follows a join public.nation_follows b on a.nation_slug = b.nation_slug
         join public.nations n on n.slug = a.nation_slug, me
       where a.member_id = me.id and b.member_id = c.id limit 1) as shared_name,
      coalesce(c.role_kind is not null and c.role_kind = (select role_kind from me), false) as same_role,
      coalesce(c.country is not null and c.country = (select country from me), false) as same_country
    from cand c
  )
  select s.id, s.display_name, s.headline, s.institution, s.role_kind, s.country, s.avatar_path, s.is_co_designer,
    case when s.mutual > 1 then s.mutual || ' mutual connections'
         when s.mutual = 1 then '1 mutual connection'
         when s.shared > 1 then 'Follows ' || s.shared_name || ' and ' || (s.shared - 1) || ' more of your nations'
         when s.shared = 1 then 'Also follows ' || s.shared_name
         when s.same_role then 'Also in ' || s.role_kind
         when s.same_country then 'Also in ' || s.country
         when s.created_at > now() - interval '30 days' then 'New member'
         else 'Perfect Nations member' end,
    (3 * s.mutual + 2 * least(s.shared, 5) + case when s.same_role then 1.5 else 0 end + case when s.same_country then 1 else 0 end
     + case when s.created_at > now() - interval '30 days' then 0.5 else 0 end + case when s.is_co_designer then 0.5 else 0 end)::real
  from scored s
  order by 10 desc, s.created_at desc
  limit least(greatest(coalesce(lim, 6), 1), 20);
$$;
revoke execute on function public.suggest_people(integer) from public, anon;
grant execute on function public.suggest_people(integer) to authenticated;
