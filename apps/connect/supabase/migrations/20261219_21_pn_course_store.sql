-- Perfect Nations app: courses in the Google Play and App Store apps (19 Dec 2026).
-- Preeti Sinha, President and CEO, 19 Dec 2026, 9.14 am New York, choosing all three ways to continue after the free
-- lesson: "I would like options 1 2 and 3":
--   1. one email after a member finishes a course's free lesson, with the price and the link to request a place on
--      app.perfectnations.com (outside the app, which both stores allow);
--   2. places for institutions, as before (decide_course_place);
--   3. buying a course inside the store apps through Google Play Billing (and Apple in-app purchase later): the server
--      checks each purchase with the store (function pn-store-purchase) and opens the course at once.
-- The store apps show no web prices and no web request buttons (Google Play and Apple payment rules); the web app is
-- unchanged.

-- 1. Each course's product code in the stores (Google Play product ID and App Store product ID). Null = not sold
--    in the stores. Google allows lower-case letters, numbers, underscores and full stops.
alter table public.courses add column if not exists store_product_id text unique
  check (store_product_id ~ '^[a-z0-9][a-z0-9_.]{0,138}$');
update public.courses set store_product_id = 'course_' || replace(id, '-', '_') where store_product_id is null;
comment on column public.courses.store_product_id is
  'The one-time product of this course in Google Play and the App Store (same code in both). Null = not sold in the stores.';

-- 2. Places bought in a store.
alter table public.course_enrolments drop constraint if exists course_enrolments_source_check;
alter table public.course_enrolments add constraint course_enrolments_source_check
  check (source in ('request', 'admin', 'stripe', 'gift', 'play', 'app_store'));

-- 3. Every store purchase, checked with the store by pn-store-purchase (service role only). The record is kept when a
--    member deletes the account (member_id becomes null): it is the order record the law requires.
create table if not exists public.store_purchases (
  id uuid primary key default gen_random_uuid(),
  store text not null check (store in ('play', 'app_store')),
  product_id text not null,
  purchase_token text not null unique,
  order_id text,
  course_id text references public.courses (id) on delete set null,
  member_id uuid references public.members (id) on delete set null,
  state text not null default 'purchased' check (state in ('purchased', 'pending', 'refunded', 'voided')),
  amount_usd integer,
  region text,
  purchased_at timestamptz,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists store_purchases_member_idx on public.store_purchases (member_id);
alter table public.store_purchases enable row level security;
revoke all on public.store_purchases from anon, authenticated;
comment on table public.store_purchases is
  'Course purchases made in the Google Play and App Store apps, checked with the store. Written only by pn-store-purchase.';

-- 4. The email after the free lesson. It is a notification of kind course_offer that is only emailed: members never
--    see it in the app (the store apps must not point to buying elsewhere), so the bell and the list leave it out.
alter table public.notifications add column if not exists course_id text references public.courses (id) on delete cascade;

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
    union select 'course_offer') s;
  if array_length(ks, 1) < 10 then raise exception 'notification kinds could not be read: %', def; end if;
  alter table public.notifications drop constraint if exists notifications_kind_check;
  execute format('alter table public.notifications add constraint notifications_kind_check check (kind = any (%L::text[]))', ks);
end;
$$;

drop policy if exists "Members read their notifications" on public.notifications;
create policy "Members read their notifications" on public.notifications for select to authenticated
  using (member_id = (select auth.uid()) and kind <> 'course_offer');

create or replace function private.offer_course_place() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  c record;
begin
  select co.id, co.title, co.price_usd, co.status into c
  from public.course_lessons l join public.courses co on co.id = l.course_id
  where l.id = new.lesson_id and l.is_preview;
  if c.id is null or c.status <> 'open' then return new; end if;
  -- Not for members who already have or asked for a place, and only once per member and course.
  if exists (select 1 from public.course_enrolments e where e.course_id = c.id and e.member_id = new.member_id
             and e.status in ('active', 'requested')) then return new; end if;
  if exists (select 1 from public.notifications n where n.member_id = new.member_id and n.kind = 'course_offer'
             and n.course_id = c.id) then return new; end if;
  insert into public.notifications (member_id, kind, course_id, body, read_at)
  values (new.member_id, 'course_offer', c.id,
    'You finished the free lesson of "' || c.title || '". A place in the full course is US$ ' || c.price_usd ||
    '. Request it on app.perfectnations.com, and every lesson opens on your phone and on the web as soon as your place is confirmed.',
    now());
  return new;
end;
$$;
revoke all on function private.offer_course_place() from public, anon, authenticated;
drop trigger if exists course_progress_offer on public.course_progress;
create trigger course_progress_offer after insert on public.course_progress
  for each row execute function private.offer_course_place();
