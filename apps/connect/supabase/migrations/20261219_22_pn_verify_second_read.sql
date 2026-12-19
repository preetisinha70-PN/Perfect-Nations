-- The Perfect Nations Auditor's second read (19 Dec 2026).
-- Preeti Sinha, President and CEO, 19 Dec 2026, 9.55 am New York: "Too many deals to check. Can you run the
-- verification engine". Her list held 710 exceptions (28 mismatch, 17 not found, 665 partial).
-- The second read (Edge Function pn-verify-second-read) takes each exception the first read left on her list and
-- decides, from the record and what the first read found on the source, what it means:
--   no_error     the record stands (fuller than the source, a later stage, a share of a package, a currency
--                equivalent, the World Bank and IDA, and so on): taken off her list;
--   add_details  nothing is wrong, but the source gives a value the record lacks: filed for the Stewards;
--   correct      the record is wrong on a fact the source states, or the source is not about the deal: filed for
--                the Stewards;
--   her_call     a judgement only she can make: stays on her list, with the second read's reason shown first.
-- The same rules as Claude's triage of 18 Dec 2026 (claude/deal-triage-2026-12-18.md). No deal receives the Verified
-- mark from the second read. A later first read of the same deal (a new checked_at) is read again.

alter table private.deal_checks add column if not exists second_read jsonb;

create or replace function public.second_read_claim(n integer default 10)
returns setof jsonb
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then raise exception 'not allowed'; end if;
  return query
  with q as (
    select c.deal_id
    from private.deal_checks c join public.deals d on d.id = c.deal_id
    where c.verdict in ('mismatch', 'not_found', 'partial') and c.reviewed_at is null
      and coalesce(d.verified_by, '') in ('', 'Perfect Nations Auditor')
      and (c.second_read is null
           or (c.second_read ->> 'for') is distinct from c.checked_at::text
           or ((c.second_read ->> 'decision') is null and (c.second_read ->> 'claimed')::timestamptz < now() - interval '10 minutes'))
    order by case c.verdict when 'mismatch' then 0 when 'not_found' then 1 else 2 end, c.checked_at
    limit greatest(1, least(coalesce(n, 10), 25))
    for update of c skip locked
  ), u as (
    update private.deal_checks c set second_read = jsonb_build_object('claimed', now(), 'for', c.checked_at::text)
    from q where c.deal_id = q.deal_id
    returning c.*
  )
  select jsonb_build_object('id', d.id, 'for', u.checked_at::text, 'verdict', u.verdict, 'issues', u.issues, 'found', u.found,
           'note', u.note, 'deal', d.deal, 'detail', d.detail, 'amount', d.amount, 'date', d.date_text, 'status', d.status,
           'instrument', d.instrument, 'funders', d.funders, 'parties', d.named_parties,
           'nation', coalesce(nt.name, private.scope_label(d.scope, d.region)), 'url', d.url, 'source', d.source)
  from u join public.deals d on d.id = u.deal_id left join public.nations nt on nt.slug = d.nation_slug;
end $function$;
revoke all on function public.second_read_claim(integer) from public, anon, authenticated;
grant execute on function public.second_read_claim(integer) to service_role;

create or replace function public.second_read_apply(p_id text, p_for text, p_decision text, p_reason text, p_fix text, p_model text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare c private.deal_checks; who text := 'Perfect Nations Auditor, second read ' || to_char(now() at time zone 'America/New_York', 'DD Mon YYYY');
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then raise exception 'not allowed'; end if;
  if p_decision not in ('no_error', 'add_details', 'correct', 'her_call') then raise exception 'unknown decision'; end if;
  select * into c from private.deal_checks where deal_id = p_id for update;
  if not found or c.reviewed_at is not null or c.checked_at::text is distinct from p_for then return 'skipped'; end if;
  update private.deal_checks
     set second_read = jsonb_build_object('for', p_for, 'decision', p_decision, 'reason', left(coalesce(p_reason, ''), 300),
                                          'fix', left(coalesce(p_fix, ''), 600), 'model', p_model, 'at', now()),
         reviewed_by = case when p_decision = 'her_call' then null
                            else who || ': ' || case p_decision when 'no_error' then 'no error' when 'add_details' then 'details to add' else 'to correct' end end,
         reviewed_at = case when p_decision = 'her_call' then null else now() end
   where deal_id = p_id;
  if p_decision in ('add_details', 'correct') then
    -- A request she or an earlier triage already filed stands as it is.
    insert into private.deal_fix_requests (deal_id, note, asked_by)
    values (p_id, left((case p_decision when 'correct' then 'To correct: ' else 'Details to add: ' end) || coalesce(nullif(p_fix, ''), p_reason), 600), who)
    on conflict (deal_id) do nothing;
  end if;
  return p_decision;
end $function$;
revoke all on function public.second_read_apply(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.second_read_apply(text, text, text, text, text, text) to service_role;

-- Woken every minute while exceptions wait; paused with private.app_state 'verify' paused, like the first read.
create or replace function private.second_read_kick()
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare st jsonb; resp record; waiting boolean;
begin
  select value into st from private.app_state where key = 'verify';
  if st is not null and (st ->> 'paused') = 'true' then return; end if;
  select exists (select 1 from private.deal_checks c
                 where c.verdict in ('mismatch', 'not_found', 'partial') and c.reviewed_at is null
                   and (c.second_read is null or (c.second_read ->> 'for') is distinct from c.checked_at::text
                        or ((c.second_read ->> 'decision') is null and (c.second_read ->> 'claimed')::timestamptz < now() - interval '10 minutes')))
    into waiting;
  if not waiting then return; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '55');
  select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-verify-second-read', '{"n":15}', 'application/json');
  insert into private.app_state (key, value, updated_at)
  values ('second_read', jsonb_build_object('status', resp.status, 'body', left(resp.content, 300), 'kicked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
exception when others then
  insert into private.app_state (key, value, updated_at)
  values ('second_read', jsonb_build_object('kick_note', left(sqlerrm, 200), 'kicked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $function$;

-- Her list shows the second read's reason first, for the questions it leaves to her.
create or replace function public.verify_review(lim integer default 100)
returns table(deal jsonb, verdict text, issues text[], found jsonb, note text, checked_at timestamp with time zone)
language plpgsql
stable security definer
set search_path to ''
as $function$
begin
  if not exists (select 1 from public.members m where m.id = auth.uid() and m.is_admin) then raise exception 'For the Steward-General'; end if;
  return query
  select jsonb_build_object('id', d.id, 'deal', d.deal, 'amount', d.amount, 'date', d.date_text, 'url', d.url, 'source', d.source,
           'nation', coalesce(nt.name, private.scope_label(d.scope, d.region))), c.verdict, c.issues, c.found,
         case when (c.second_read ->> 'decision') = 'her_call' and (c.second_read ->> 'for') = c.checked_at::text
              then 'Your call: ' || (c.second_read ->> 'reason') || ' ' || coalesce(c.note, '')
              else c.note end,
         c.checked_at
  from private.deal_checks c join public.deals d on d.id = c.deal_id left join public.nations nt on nt.slug = d.nation_slug
  where c.verdict in ('mismatch', 'not_found', 'partial') and c.reviewed_at is null
    and coalesce(d.verified_by, '') in ('', 'Perfect Nations Auditor')
  order by case c.verdict when 'mismatch' then 0 when 'not_found' then 1 else 2 end, c.checked_at desc
  limit greatest(1, least(coalesce(lim, 100), 500));
end $function$;

-- Every minute; it returns at once when nothing waits.
select cron.schedule('pn-verify-second-read', '* * * * *', 'select private.second_read_kick();');
