-- 16 Dec 2026, applied to the live database as pn_search_stricter_words_and_meaning and pn_search_meaning_floor_085.
-- Search gave loose results (the Steward-General: "when I search for outcome bonds ... The search results are not
-- really about outcome bonds"). Two causes: (1) a deal matched when "outcome" and "bond" appeared anywhere in its long
-- term sheet, far apart; (2) deals "close in meaning" were added down to a low similarity, filling 60 places.
-- Now, for a search of two words or more on Latest news, a deal matches by words only when the words stand together,
-- in order (the phrase), anywhere, or all appear in its headline, instrument, place or parties. Deals found by meaning
-- must score at least 0.85 and be within 0.03 of the best (0.015 when deals match by words), and at most 12 are added.
-- Measured: truly close deals score 0.85 to 0.87; loose ones about 0.84. Every deal ranks the phrase first and uses
-- the same meaning rule. The full function bodies are in the live database (pg_get_functiondef).
create or replace function private.phrase_tsquery(q text)
returns tsquery language plpgsql immutable set search_path = '' as $$
declare words text[]; tq tsquery;
begin
  words := array(select t from regexp_split_to_table(lower(coalesce(q, '')), '[^[:alnum:]]+') t where t <> '' limit 8);
  if cardinality(words) < 2 then return null; end if;
  tq := to_tsquery('english', array_to_string(array(select w || ':*' from unnest(words) w), ' <-> '));
  if tq::text = '' then return null; end if;
  return tq;
end $$;
