-- Applied 19 Dec 2026 (migration nice_date_year_only), approved by Preeti Sinha.
-- 96 register deals in 55 nations carry a year-only date written as 'YYYY-00'. private.nice_date cast it to a date, the
-- cast failed, and public.register_terms (called by public.search_register for every row) stopped the whole search: Every
-- deal searches and nation pages that reached one of those deals returned nothing (Montenegro, for one). A month or day of
-- 00 now shows as the year (or month and year), and any other unreadable date shows as written.
create or replace function private.nice_date(t text)
returns text
language plpgsql
immutable
set search_path to ''
as $function$
begin
  if t ~ '^\d{4}-\d{2}-\d{2}$' then
    if substr(t, 6, 2) = '00' then return left(t, 4); end if;
    if substr(t, 9, 2) = '00' then return to_char((left(t, 7) || '-01')::date, 'FMMonth YYYY'); end if;
    return to_char(t::date, 'FMDD FMMonth YYYY');
  elsif t ~ '^\d{4}-\d{2}$' then
    if substr(t, 6, 2) = '00' then return left(t, 4); end if;
    return to_char((t || '-01')::date, 'FMMonth YYYY');
  end if;
  return nullif(t, '');
exception when others then
  return nullif(t, '');
end
$function$;
