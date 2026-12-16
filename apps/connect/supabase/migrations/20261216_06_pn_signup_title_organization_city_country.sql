-- 16 Dec 2026, applied to the live database as pn_signup_title_organization_city_country.
-- The sign-up asks for the title and organization (optional) and the city and country (required) (the
-- Steward-General, 16 Dec 2026). They travel with the sign-up and are copied to the new member's profile: the title
-- to headline, the organization to institution, plus city and country.
alter table public.members add column if not exists city text;
grant update (city) on public.members to authenticated;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare base text; h text; n int := 0; nm text; md jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  nm := nullif(btrim(coalesce(md ->> 'display_name', md ->> 'full_name', '')), '');
  base := lower(regexp_replace(coalesce(nm, 'member'), '[^A-Za-z0-9]+', '', 'g'));
  if char_length(base) < 3 then base := 'member' || base; end if;
  base := left(base, 24);
  h := base;
  while exists (select 1 from public.members m where m.handle = h) loop
    n := n + 1;
    h := base || (floor(random() * 9000) + 1000)::int::text;
    exit when n > 20;
  end loop;
  insert into public.members (id, handle, display_name, headline, institution, city, country)
  values (new.id, h, coalesce(left(nm, 80), 'New member'),
          nullif(left(btrim(coalesce(md ->> 'title', '')), 120), ''),
          nullif(left(btrim(coalesce(md ->> 'organization', '')), 120), ''),
          nullif(left(btrim(coalesce(md ->> 'city', '')), 80), ''),
          nullif(left(btrim(coalesce(md ->> 'country', '')), 80), ''))
  on conflict (id) do nothing;
  return new;
end $$;
