-- Perfect Nations app: the filter, strikes, translation and the language of each nation (15 Dec 2026).
-- Preeti Sinha, Founder and Chief Designer: "Add a filter that any unreadable comments, gibberish, harmful content will be
-- blocked and user, observer, co-designer will be blocked ... And everything translated in to English on comments and
-- everything on nations pages also translated to nation language".
-- Two checks: (1) this database refuses gibberish, unreadable text, link spam, repeats and listed phrases before an item
-- appears; (2) the Edge Function pn-ai-review reads every new item in any language within about a minute, hides harmful
-- content, records the language and an English translation. Each refused or hidden item is a strike: three in 30 days
-- pause posting for 30 days; one severe item (threat or hate) pauses posting until an admin lifts it. Admins are never paused.

create table private.mod_terms (
  term text primary key check (term ~ '^[[:alpha:][:space:]''-]{2,60}$'),
  severity text not null check (severity in ('severe','harmful')),
  added_at timestamptz not null default now()
);
alter table private.mod_terms enable row level security;
insert into private.mod_terms (term, severity) values
('i will kill you','severe'),
('i am going to kill you','severe'),
('kill yourself','severe'),
('kys','severe'),
('you deserve to die','severe'),
('i will find you','severe'),
('i will hurt you','severe'),
('shoot you','severe'),
('behead','severe'),
('heil hitler','severe'),
('white power','severe'),
('je vais te tuer','severe'),
('suicide-toi','severe'),
('te voy a matar','severe'),
('vou te matar','severe'),
('ich bringe dich um','severe'),
('guaranteed returns','harmful'),
('double your money','harmful'),
('send me your bank','harmful'),
('crypto giveaway','harmful'),
('investment opportunity dm','harmful'),
('gift card','harmful'),
('wire me','harmful'),
('nudes','harmful'),
('sex chat','harmful'),
('porn','harmful'),
('onlyfans','harmful'),
('escort service','harmful'),
('you idiot','harmful'),
('you are stupid','harmful'),
('shut up','harmful'),
('go to hell','harmful'),
('piece of shit','harmful'),
('fuck you','harmful'),
('motherfucker','harmful'),
('asshole','harmful'),
('bitch','harmful'),
('bastard','harmful');

create table private.moderation_events (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  target_kind text not null,
  target_id text not null,
  reason text not null,
  severity text not null check (severity in ('strike','severe','none')),
  source text not null check (source in ('filter','ai','admin','reports')),
  created_at timestamptz not null default now()
);
create index moderation_events_member on private.moderation_events (member_id, created_at desc);
alter table private.moderation_events enable row level security;

create table private.app_state (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table private.app_state enable row level security;

-- what is wrong with a text, or null. allow_symbols lets a short reaction with no letters through (a chat or a comment).
create or replace function private.text_problem(t text, allow_symbols boolean default false) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  s text := btrim(coalesce(t, ''));
  l text := lower(btrim(coalesce(t, '')));
  latin int;
  novowel int;
  r record;
begin
  if s = '' then return 'empty'; end if;
  if s !~ '[[:alpha:]]' then
    if allow_symbols and char_length(s) <= 12 and s !~ '[0-9]{4,}' then return null; end if;
    return 'unreadable';
  end if;
  if s ~ '(.)\1{5,}' then return 'gibberish'; end if;
  if exists (select 1 from regexp_split_to_table(s, '\s+') w where char_length(w) > 45 and w !~* '^https?://') then return 'gibberish'; end if;
  if l ~ '(asdfg|sdfgh|dfghj|fghjk|ghjkl|qwert|zxcvb|xcvbn|cvbnm|poiuy|lkjhg|mnbvc)' then return 'gibberish'; end if;
  select count(*) filter (where w ~ '^[a-z]{5,}$'), count(*) filter (where w ~ '^[a-z]{5,}$' and w !~ '[aeiouy]')
    into latin, novowel from regexp_split_to_table(l, '[^a-z]+') w;
  if novowel >= 2 and novowel * 10 >= latin * 4 then return 'gibberish'; end if;
  if (select count(*) from regexp_matches(l, 'https?://', 'g')) > 3 then return 'spam'; end if;
  for r in select term, severity from private.mod_terms loop
    if l ~ ('\m' || regexp_replace(r.term, '([-''])', '\\\1', 'g') || '\M') then
      return case when r.severity = 'severe' then 'severe' else 'harmful' end;
    end if;
  end loop;
  return null;
end $$;

create or replace function private.reason_words(reason text) returns text language sql immutable set search_path = '' as $$
  select case reason
    when 'empty' then 'it was empty'
    when 'unreadable' then 'it could not be read'
    when 'gibberish' then 'it looked like gibberish'
    when 'spam' then 'it looked like spam'
    when 'severe' then 'it contained a threat or hate'
    when 'threat' then 'it contained a threat'
    when 'hate' then 'it contained hate'
    when 'harassment' then 'it looked like harassment'
    when 'sexual' then 'it contained sexual content'
    when 'scam' then 'it looked like a scam'
    when 'self-harm' then 'it encouraged harm'
    when 'reported' then 'several members reported it'
    else 'it broke the Community Rules' end;
$$;

create or replace function private.kind_words(kind text) returns text language sql immutable set search_path = '' as $$
  select case kind when 'post' then 'post' when 'comment' then 'comment' when 'room_message' then 'message in a deal room'
                   when 'message' then 'message' else 'item' end;
$$;

-- a strike, and the pause that follows
create or replace function private.add_strike(m uuid, kind text, tid text, reason text, src text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sev text := case when reason in ('severe','threat','hate') then 'severe' else 'strike' end;
  n int;
  adm boolean;
begin
  select is_admin into adm from public.members where id = m;
  if adm is null then return; end if;
  insert into private.moderation_events (member_id, target_kind, target_id, reason, severity, source) values (m, kind, tid, reason, sev, src);
  if adm then return; end if;
  if sev = 'severe' then
    update public.members set posting_blocked_until = 'infinity', blocked_reason = reason, updated_at = now() where id = m;
    insert into public.notifications (member_id, kind, body) values (m, 'moderation',
      'Your ' || private.kind_words(kind) || ' was removed because ' || private.reason_words(reason) || '. Posting is paused for this account. To appeal, write to contact@perfectnations.com.');
    return;
  end if;
  select count(*) into n from private.moderation_events e where e.member_id = m and e.severity <> 'none' and e.created_at > now() - interval '30 days';
  if n >= 3 then
    update public.members set posting_blocked_until = greatest(coalesce(posting_blocked_until, now()), now() + interval '30 days'),
                              blocked_reason = 'three strikes in 30 days', updated_at = now()
     where id = m and (posting_blocked_until is null or posting_blocked_until <> 'infinity');
    insert into public.notifications (member_id, kind, body) values (m, 'moderation',
      'Your ' || private.kind_words(kind) || ' was not published because ' || private.reason_words(reason) || '. This is the third in 30 days, so posting is paused for 30 days.');
  else
    insert into public.notifications (member_id, kind, body) values (m, 'moderation',
      'Your ' || private.kind_words(kind) || ' was not published because ' || private.reason_words(reason) || '. This is strike ' || n || ' of 3 in 30 days.');
  end if;
end $$;

-- every new item is screened before it is stored; the client cannot set the moderation fields
create or replace function private.screen_text() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p text;
  dup boolean := false;
  kind text := case tg_table_name when 'posts' then 'post' when 'post_comments' then 'comment' when 'room_messages' then 'room_message' else 'message' end;
begin
  if tg_op = 'UPDATE' and new.body is not distinct from old.body then return new; end if;
  new.body := btrim(new.body);
  new.is_hidden := false; new.ai_status := 'pending'; new.lang := null; new.body_en := null; new.hidden_reason := null;
  p := private.text_problem(new.body, kind <> 'post');
  if p is null and tg_op = 'INSERT' and kind in ('post','comment') then
    execute format('select exists (select 1 from public.%I x where x.author_id = $1 and x.body = $2 and x.created_at > now() - interval ''10 minutes'')', tg_table_name)
      into dup using new.author_id, new.body;
    if dup then p := 'spam'; end if;
  end if;
  if p is not null then
    new.is_hidden := true; new.ai_status := 'hidden'; new.hidden_reason := p;
  end if;
  return new;
end $$;

create or replace function private.strike_after_screen() returns trigger language plpgsql security definer set search_path = '' as $$
declare kind text := case tg_table_name when 'posts' then 'post' when 'post_comments' then 'comment' when 'room_messages' then 'room_message' else 'message' end;
begin
  if new.is_hidden and new.ai_status = 'hidden' and (tg_op = 'INSERT' or old.is_hidden is distinct from new.is_hidden) then
    perform private.add_strike(new.author_id, kind, new.id::text, new.hidden_reason, 'filter');
  end if;
  return new;
end $$;

create trigger posts_screen before insert or update of body on public.posts for each row execute function private.screen_text();
create trigger post_comments_screen before insert on public.post_comments for each row execute function private.screen_text();
create trigger room_messages_screen before insert on public.room_messages for each row execute function private.screen_text();
create trigger messages_screen before insert on public.messages for each row execute function private.screen_text();
create trigger posts_strike after insert or update of body on public.posts for each row execute function private.strike_after_screen();
create trigger post_comments_strike after insert on public.post_comments for each row execute function private.strike_after_screen();
create trigger room_messages_strike after insert on public.room_messages for each row execute function private.strike_after_screen();
create trigger messages_strike after insert on public.messages for each row execute function private.strike_after_screen();

-- three reports from different members hide an item until an admin decides (no strike until then)
create or replace function private.reports_autohide() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  select count(distinct reporter) into n from public.reports r where r.target_kind = new.target_kind and r.target_id = new.target_id and r.status = 'open';
  if n >= 3 then
    if new.target_kind = 'post' then update public.posts set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'comment' then update public.post_comments set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'room_message' then update public.room_messages set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    elsif new.target_kind = 'message' then update public.messages set is_hidden = true, hidden_reason = 'reported' where id::text = new.target_id and not is_hidden;
    end if;
  end if;
  return new;
end $$;
create trigger reports_autohide after insert on public.reports for each row execute function private.reports_autohide();

-- admins: hide or restore an item (hiding counts as a strike), and pause or lift a member
create or replace function public.moderate(target_kind text, target_id text, hide boolean, reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare a uuid;
begin
  if not private.me_is_admin() then raise exception 'Admins only'; end if;
  if target_kind = 'post' then update public.posts set is_hidden = hide, hidden_reason = case when hide then coalesce(reason, 'harmful') end where id::text = target_id returning author_id into a;
  elsif target_kind = 'comment' then update public.post_comments set is_hidden = hide, hidden_reason = case when hide then coalesce(reason, 'harmful') end where id::text = target_id returning author_id into a;
  elsif target_kind = 'room_message' then update public.room_messages set is_hidden = hide, hidden_reason = case when hide then coalesce(reason, 'harmful') end where id::text = target_id returning author_id into a;
  elsif target_kind = 'message' then update public.messages set is_hidden = hide, hidden_reason = case when hide then coalesce(reason, 'harmful') end where id::text = target_id returning author_id into a;
  else raise exception 'Unknown kind'; end if;
  if hide and a is not null then perform private.add_strike(a, target_kind, target_id, coalesce(reason, 'harmful'), 'admin'); end if;
  update public.reports r set status = case when hide then 'actioned' else 'dismissed' end
   where r.target_kind = moderate.target_kind and r.target_id = moderate.target_id and r.status = 'open';
end $$;

create or replace function public.set_member_block(member uuid, until timestamptz, reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.me_is_admin() then raise exception 'Admins only'; end if;
  update public.members set posting_blocked_until = until, blocked_reason = case when until is null then null else reason end, updated_at = now() where id = member;
end $$;

-- the AI reviewer's verdict (called only by the Edge Function, with the service role)
create or replace function public.ai_apply_verdict(p_kind text, p_id text, p_lang text, p_body_en text, p_verdict text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  a uuid;
  hide boolean := p_verdict = 'hide';
  en text := nullif(btrim(coalesce(p_body_en, '')), '');
  lg text := case when p_lang ~ '^[a-z]{2,3}$' then p_lang end;
begin
  if p_kind = 'post' then
    update public.posts set lang = lg, body_en = en, ai_status = case when hide then 'hidden' else 'ok' end,
           is_hidden = is_hidden or hide, hidden_reason = case when hide then coalesce(p_reason, 'harmful') else hidden_reason end
     where id::text = p_id and ai_status = 'pending' returning author_id into a;
  elsif p_kind = 'comment' then
    update public.post_comments set lang = lg, body_en = en, ai_status = case when hide then 'hidden' else 'ok' end,
           is_hidden = is_hidden or hide, hidden_reason = case when hide then coalesce(p_reason, 'harmful') else hidden_reason end
     where id::text = p_id and ai_status = 'pending' returning author_id into a;
  elsif p_kind = 'room_message' then
    update public.room_messages set lang = lg, body_en = en, ai_status = case when hide then 'hidden' else 'ok' end,
           is_hidden = is_hidden or hide, hidden_reason = case when hide then coalesce(p_reason, 'harmful') else hidden_reason end
     where id::text = p_id and ai_status = 'pending' returning author_id into a;
  elsif p_kind = 'message' then
    update public.messages set lang = lg, body_en = en, ai_status = case when hide then 'hidden' else 'ok' end,
           is_hidden = is_hidden or hide, hidden_reason = case when hide then coalesce(p_reason, 'harmful') else hidden_reason end
     where id::text = p_id and ai_status = 'pending' returning author_id into a;
  else raise exception 'Unknown kind'; end if;
  if hide and a is not null then perform private.add_strike(a, p_kind, p_id, coalesce(p_reason, 'harmful'), 'ai'); end if;
end $$;

revoke execute on function public.moderate(text, text, boolean, text), public.set_member_block(uuid, timestamptz, text) from public, anon;
grant execute on function public.moderate(text, text, boolean, text), public.set_member_block(uuid, timestamptz, text) to authenticated;
revoke execute on function public.ai_apply_verdict(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.ai_apply_verdict(text, text, text, text, text, text) to service_role;
revoke execute on function private.text_problem(text, boolean), private.add_strike(uuid, text, text, text, text) from public, anon, authenticated;

-- a member's own standing (for the app: strikes in 30 days and any pause)
create or replace function public.my_standing() returns table (strikes int, posting_blocked_until timestamptz, blocked_reason text)
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int from private.moderation_events e where e.member_id = (select auth.uid()) and e.severity <> 'none' and e.created_at > now() - interval '30 days'),
         m.posting_blocked_until, m.blocked_reason
    from public.members m where m.id = (select auth.uid());
$$;
revoke execute on function public.my_standing() from public, anon;
grant execute on function public.my_standing() to authenticated;

-- ---------- the language of each nation (the most widely used official language, CLDR via Babel; a few set by hand) ----------
create table public.nation_languages (
  nation_slug text primary key check (nation_slug ~ '^[a-z0-9-]{2,60}$'),
  iso2 text not null check (iso2 ~ '^[A-Z]{2}$'),
  lang text not null check (lang ~ '^[a-z]{2,3}$'),
  lang_en text not null,
  lang_native text not null
);
comment on table public.nation_languages is 'The language each nation page of the app opens in. Source: Unicode CLDR territory data (official languages by population) through Babel; set by hand to French for Senegal, Chad, Comoros and the Central African Republic, Spanish for Paraguay, Portuguese for Timor-Leste, Kazakh for Kazakhstan, and English for Uganda, Zimbabwe, Malawi, Lesotho, Palau, Tuvalu, Seychelles and Mauritius.';
alter table public.nation_languages enable row level security;
create policy "Anyone reads nation languages" on public.nation_languages for select to anon, authenticated using (true);
insert into public.nation_languages (nation_slug, iso2, lang, lang_en, lang_native) values
('afghanistan','AF','fa','Persian','فارسی'),
('albania','AL','sq','Albanian','Shqip'),
('algeria','DZ','ar','Arabic','العربية'),
('andorra','AD','ca','Catalan','Català'),
('angola','AO','pt','Portuguese','Português'),
('antigua-and-barbuda','AG','en','English','English'),
('argentina','AR','es','Spanish','Español'),
('armenia','AM','hy','Armenian','Հայերեն'),
('australia','AU','en','English','English'),
('austria','AT','de','German','Deutsch'),
('azerbaijan','AZ','az','Azerbaijani','Azərbaycan'),
('bahamas','BS','en','English','English'),
('bahrain','BH','ar','Arabic','العربية'),
('bangladesh','BD','bn','Bangla','বাংলা'),
('barbados','BB','en','English','English'),
('belarus','BY','be','Belarusian','Беларуская'),
('belgium','BE','nl','Dutch','Nederlands'),
('belize','BZ','en','English','English'),
('benin','BJ','fr','French','Français'),
('bhutan','BT','dz','Dzongkha','རྫོང་ཁ'),
('bolivia','BO','es','Spanish','Español'),
('bosnia-and-herzegovina','BA','bs','Bosnian','Bosanski'),
('botswana','BW','en','English','English'),
('brazil','BR','pt','Portuguese','Português'),
('brunei','BN','ms','Malay','Melayu'),
('bulgaria','BG','bg','Bulgarian','Български'),
('burkina-faso','BF','fr','French','Français'),
('burundi','BI','rn','Rundi','Ikirundi'),
('cabo-verde','CV','pt','Portuguese','Português'),
('cambodia','KH','km','Khmer','ខ្មែរ'),
('cameroon','CM','fr','French','Français'),
('canada','CA','en','English','English'),
('central-african-republic','CF','fr','French','Français'),
('chad','TD','fr','French','Français'),
('chile','CL','es','Spanish','Español'),
('china','CN','zh','Chinese','中文'),
('colombia','CO','es','Spanish','Español'),
('comoros','KM','fr','French','Français'),
('costa-rica','CR','es','Spanish','Español'),
('cote-divoire','CI','fr','French','Français'),
('croatia','HR','hr','Croatian','Hrvatski'),
('cuba','CU','es','Spanish','Español'),
('cyprus','CY','el','Greek','Ελληνικά'),
('czechia','CZ','cs','Czech','Čeština'),
('denmark','DK','da','Danish','Dansk'),
('djibouti','DJ','fr','French','Français'),
('dominica','DM','en','English','English'),
('dominican-republic','DO','es','Spanish','Español'),
('dr-congo','CD','fr','French','Français'),
('ecuador','EC','es','Spanish','Español'),
('egypt','EG','ar','Arabic','العربية'),
('el-salvador','SV','es','Spanish','Español'),
('equatorial-guinea','GQ','es','Spanish','Español'),
('eritrea','ER','ti','Tigrinya','ትግርኛ'),
('estonia','EE','et','Estonian','Eesti'),
('eswatini','SZ','en','English','English'),
('ethiopia','ET','am','Amharic','አማርኛ'),
('fiji','FJ','en','English','English'),
('finland','FI','fi','Finnish','Suomi'),
('france','FR','fr','French','Français'),
('gabon','GA','fr','French','Français'),
('gambia','GM','en','English','English'),
('georgia','GE','ka','Georgian','ქართული'),
('germany','DE','de','German','Deutsch'),
('ghana','GH','en','English','English'),
('greece','GR','el','Greek','Ελληνικά'),
('grenada','GD','en','English','English'),
('guatemala','GT','es','Spanish','Español'),
('guinea','GN','fr','French','Français'),
('guinea-bissau','GW','pt','Portuguese','Português'),
('guyana','GY','en','English','English'),
('haiti','HT','ht','Haitian Creole','Kreyòl Ayisyen'),
('holy-see','VA','it','Italian','Italiano'),
('honduras','HN','es','Spanish','Español'),
('hungary','HU','hu','Hungarian','Magyar'),
('iceland','IS','is','Icelandic','Íslenska'),
('india','IN','hi','Hindi','हिन्दी'),
('indonesia','ID','id','Indonesian','Indonesia'),
('iran','IR','fa','Persian','فارسی'),
('iraq','IQ','ar','Arabic','العربية'),
('ireland','IE','en','English','English'),
('israel','IL','he','Hebrew','עברית'),
('italy','IT','it','Italian','Italiano'),
('jamaica','JM','en','English','English'),
('japan','JP','ja','Japanese','日本語'),
('jordan','JO','ar','Arabic','العربية'),
('kazakhstan','KZ','kk','Kazakh','Қазақ тілі'),
('kenya','KE','sw','Swahili','Kiswahili'),
('kiribati','KI','en','English','English'),
('kuwait','KW','ar','Arabic','العربية'),
('kyrgyzstan','KG','ky','Kyrgyz','Кыргызча'),
('laos','LA','lo','Lao','ລາວ'),
('latvia','LV','lv','Latvian','Latviešu'),
('lebanon','LB','ar','Arabic','العربية'),
('lesotho','LS','en','English','English'),
('liberia','LR','en','English','English'),
('libya','LY','ar','Arabic','العربية'),
('liechtenstein','LI','de','German','Deutsch'),
('lithuania','LT','lt','Lithuanian','Lietuvių'),
('luxembourg','LU','fr','French','Français'),
('madagascar','MG','mg','Malagasy','Malagasy'),
('malawi','MW','en','English','English'),
('malaysia','MY','ms','Malay','Melayu'),
('maldives','MV','dv','Divehi','ދިވެހިބަސް'),
('mali','ML','fr','French','Français'),
('malta','MT','mt','Maltese','Malti'),
('marshall-islands','MH','en','English','English'),
('mauritania','MR','ar','Arabic','العربية'),
('mauritius','MU','en','English','English'),
('mexico','MX','es','Spanish','Español'),
('micronesia','FM','en','English','English'),
('moldova','MD','ro','Romanian','Română'),
('monaco','MC','fr','French','Français'),
('mongolia','MN','mn','Mongolian','Монгол'),
('montenegro','ME','sr','Serbian','Српски'),
('morocco','MA','ar','Arabic','العربية'),
('mozambique','MZ','pt','Portuguese','Português'),
('myanmar','MM','my','Burmese','မြန်မာ'),
('namibia','NA','en','English','English'),
('nauru','NR','en','English','English'),
('nepal','NP','ne','Nepali','नेपाली'),
('netherlands','NL','nl','Dutch','Nederlands'),
('new-zealand','NZ','en','English','English'),
('nicaragua','NI','es','Spanish','Español'),
('niger','NE','fr','French','Français'),
('nigeria','NG','en','English','English'),
('north-korea','KP','ko','Korean','한국어'),
('north-macedonia','MK','mk','Macedonian','Македонски'),
('norway','NO','no','Norwegian','Norsk'),
('oman','OM','ar','Arabic','العربية'),
('pakistan','PK','ur','Urdu','اردو'),
('palau','PW','en','English','English'),
('palestine','PS','ar','Arabic','العربية'),
('panama','PA','es','Spanish','Español'),
('papua-new-guinea','PG','tpi','Tok Pisin','Tok Pisin'),
('paraguay','PY','es','Spanish','Español'),
('peru','PE','es','Spanish','Español'),
('philippines','PH','en','English','English'),
('poland','PL','pl','Polish','Polski'),
('portugal','PT','pt','Portuguese','Português'),
('qatar','QA','ar','Arabic','العربية'),
('republic-of-congo','CG','fr','French','Français'),
('romania','RO','ro','Romanian','Română'),
('russia','RU','ru','Russian','Русский'),
('rwanda','RW','rw','Kinyarwanda','Ikinyarwanda'),
('saint-kitts-and-nevis','KN','en','English','English'),
('saint-lucia','LC','en','English','English'),
('saint-vincent-and-the-grenadines','VC','en','English','English'),
('samoa','WS','sm','Samoan','Gagana Sāmoa'),
('san-marino','SM','it','Italian','Italiano'),
('sao-tome-and-principe','ST','pt','Portuguese','Português'),
('saudi-arabia','SA','ar','Arabic','العربية'),
('senegal','SN','fr','French','Français'),
('serbia','RS','sr','Serbian','Српски'),
('seychelles','SC','en','English','English'),
('sierra-leone','SL','en','English','English'),
('singapore','SG','en','English','English'),
('slovakia','SK','sk','Slovak','Slovenčina'),
('slovenia','SI','sl','Slovenian','Slovenščina'),
('solomon-islands','SB','en','English','English'),
('somalia','SO','so','Somali','Soomaali'),
('south-africa','ZA','en','English','English'),
('south-korea','KR','ko','Korean','한국어'),
('south-sudan','SS','en','English','English'),
('spain','ES','es','Spanish','Español'),
('sri-lanka','LK','si','Sinhala','සිංහල'),
('sudan','SD','en','English','English'),
('suriname','SR','nl','Dutch','Nederlands'),
('sweden','SE','sv','Swedish','Svenska'),
('switzerland','CH','de','German','Deutsch'),
('syria','SY','ar','Arabic','العربية'),
('tajikistan','TJ','tg','Tajik','Тоҷикӣ'),
('tanzania','TZ','sw','Swahili','Kiswahili'),
('thailand','TH','th','Thai','ไทย'),
('timor-leste','TL','pt','Portuguese','Português'),
('togo','TG','fr','French','Français'),
('tonga','TO','to','Tongan','Lea fakatonga'),
('trinidad-and-tobago','TT','en','English','English'),
('tunisia','TN','ar','Arabic','العربية'),
('turkiye','TR','tr','Turkish','Türkçe'),
('turkmenistan','TM','tk','Turkmen','Türkmen dili'),
('tuvalu','TV','en','English','English'),
('uganda','UG','en','English','English'),
('ukraine','UA','uk','Ukrainian','Українська'),
('united-arab-emirates','AE','ar','Arabic','العربية'),
('united-kingdom','GB','en','English','English'),
('united-states','US','en','English','English'),
('uruguay','UY','es','Spanish','Español'),
('uzbekistan','UZ','uz','Uzbek','O‘zbek'),
('vanuatu','VU','bi','Bislama','Bislama'),
('venezuela','VE','es','Spanish','Español'),
('vietnam','VN','vi','Vietnamese','Tiếng Việt'),
('yemen','YE','ar','Arabic','العربية'),
('zambia','ZM','en','English','English'),
('zimbabwe','ZW','en','English','English');

-- ---------- the translation memory (read and written only by the Edge Functions) ----------
create table public.translation_cache (
  key text primary key,
  lang text not null,
  source text not null,
  translated text not null,
  created_at timestamptz not null default now()
);
alter table public.translation_cache enable row level security;
revoke all on public.translation_cache from anon, authenticated;

-- ---------- every minute, wake the AI reviewer if anything is waiting ----------
create or replace function private.ai_kick() returns void language plpgsql security definer set search_path = '' as $$
declare
  waiting boolean;
  st jsonb;
  resp record;
begin
  select value into st from private.app_state where key = 'ai_review';
  if st is not null and (st ->> 'enabled') = 'false' and (st ->> 'checked')::timestamptz > now() - interval '30 minutes' then return; end if;
  select exists (select 1 from public.posts where ai_status = 'pending')
      or exists (select 1 from public.post_comments where ai_status = 'pending')
      or exists (select 1 from public.room_messages where ai_status = 'pending')
      or exists (select 1 from public.messages where ai_status = 'pending') into waiting;
  if not waiting then return; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '55');
  select * into resp from extensions.http_post('https://jaehxbsqmodbbanaulbl.supabase.co/functions/v1/pn-ai-review', '{}', 'application/json');
  insert into private.app_state (key, value, updated_at)
       values ('ai_review', jsonb_build_object('enabled', coalesce((resp.content::jsonb ->> 'enabled'), 'unknown'), 'status', resp.status, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
exception when others then
  insert into private.app_state (key, value, updated_at) values ('ai_review', jsonb_build_object('error', sqlerrm, 'checked', now()), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;
select cron.schedule('pn-ai-review', '* * * * *', 'select private.ai_kick();');
