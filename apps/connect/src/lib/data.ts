// Reading and writing the Perfect Nations record and the community.
import { supabase } from './supabase';
import type { DealNote, DealTalk, Nation, NationLanguage, NoteLite, Photo, PollResult, Post, QuizResult, Story, Wire, WireActivity } from './types';

export const MEMBER_LITE = 'id, handle, display_name, headline, institution, avatar_path, is_principal, is_chief, is_founding, is_verified_official';
export const POST_SELECT = `*, author:members!posts_author_id_fkey(${MEMBER_LITE}), likes:post_likes(count), comments:post_comments(count), photos:post_photos(id, path, width, height, position, ai_status, is_hidden)`;

// The address of a photo in the post-photos bucket. A picture of a nation's asset already has its full address.
export const photoUrl = (path: string) => path.startsWith('https://perfectnations.com/') ? path : supabase.storage.from('post-photos').getPublicUrl(path).data.publicUrl;

// A member's photos for the grid on their profile (only photos that passed the check, unless they are yours).
export async function fetchMemberPhotos(memberId: string, mine = false) {
  let q = supabase.from('post_photos').select('id, post_id, path, width, height, position, ai_status, is_hidden').eq('author_id', memberId).order('created_at', { ascending: false }).limit(60);
  if (!mine) q = q.eq('ai_status', 'ok');
  const { data } = await q;
  return (data as Photo[]) ?? [];
}

export const flagUrl = (iso2?: string | null, w = 80) => (iso2 ? `https://flagcdn.com/w${w}/${iso2.toLowerCase()}.png` : undefined);

export const WIRE = 'wire_cards';
export async function fetchWire(from = 0, size = 20, nationName?: string, standard?: string): Promise<Wire[]> {
  // 19 Dec 2026: the wire is read from public.wire_cards (trusted sources only, a term sheet for every deal).
  let q = supabase.from(WIRE).select('*').order('published_on', { ascending: false }).order('position').range(from, from + size - 1);
  if (nationName) q = q.contains('nations', [nationName]);
  if (standard) q = q.eq('standard', standard);
  const { data } = await q;
  return (data as Wire[]) ?? [];
}

export async function fetchActivity(ids: string[]): Promise<Record<string, WireActivity>> {
  if (!ids.length) return {};
  const { data } = await supabase.from('wire_activity').select('*').in('wire_id', ids);
  const out: Record<string, WireActivity> = {};
  (data as WireActivity[] | null)?.forEach((a) => { out[a.wire_id] = a; });
  return out;
}

// The newest two comments under each deal, for the deal cards (20 Dec 2026). Hidden comments and blocked members are
// left out by the database's read rule.
export async function fetchDealTalk(ids: string[]): Promise<Record<string, DealTalk[]>> {
  if (!ids.length) return {};
  const { data } = await supabase.from('posts').select('id, wire_id, body, body_en, lang, author:members!posts_author_id_fkey(display_name)')
    .in('wire_id', ids).eq('is_hidden', false).order('created_at', { ascending: false }).limit(200);
  const out: Record<string, DealTalk[]> = {};
  ((data ?? []) as unknown as { id: string; wire_id: string; body: string; body_en: string | null; lang: string | null; author: { display_name: string } | null }[]).forEach((r) => {
    const l = (out[r.wire_id] ??= []);
    if (l.length < 2) l.unshift({ id: r.id, name: r.author?.display_name ?? 'Co-Designer', body: r.lang && r.lang !== 'en' && r.body_en ? r.body_en : r.body });
  });
  return out;
}

export async function fetchMyWireLikes(memberId: string, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const { data } = await supabase.from('wire_likes').select('wire_id').eq('member_id', memberId).in('wire_id', ids);
  return new Set((data ?? []).map((r: { wire_id: string }) => r.wire_id));
}

export async function fetchMyPostLikes(memberId: string, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const { data } = await supabase.from('post_likes').select('post_id').eq('member_id', memberId).in('post_id', ids);
  return new Set((data ?? []).map((r: { post_id: string }) => r.post_id));
}

export async function fetchPosts(opts: { before?: string; nation?: string; wire?: string; deal?: string; author?: string; authors?: string[]; size?: number; audience?: 'all' | 'co_designers'; tag?: string; ids?: string[]; kind?: 'question' | 'poll' } = {}): Promise<Post[]> {
  // Everyone's posts by default; the Co-Designers' room (audience co_designers) only when asked for, and only for Co-Designers.
  let q = supabase.from('posts').select(POST_SELECT).eq('is_hidden', false).eq('audience', opts.audience ?? 'all').order('created_at', { ascending: false }).limit(opts.size ?? 20);
  if (opts.before) q = q.lt('created_at', opts.before);
  // A nation's posts: written about it, or naming it (17 Dec 2026).
  if (opts.nation) q = /^[a-z0-9-]+$/.test(opts.nation) ? q.or(`nation_slug.eq.${opts.nation},nations.cs.{${opts.nation}}`) : q.eq('nation_slug', opts.nation);
  if (opts.tag) q = q.contains('hashtags', [opts.tag.toLowerCase()]);
  if (opts.ids) q = q.in('id', opts.ids.length ? opts.ids : ['00000000-0000-0000-0000-000000000000']);
  if (opts.kind) q = q.eq('kind', opts.kind);
  if (opts.wire) q = q.eq('wire_id', opts.wire);
  if (opts.deal) q = q.eq('deal_id', opts.deal);
  // Comments on deals stay under their deals (her decision, 20 Dec 2026): the Community feed, nation pages, profiles and
  // #hashtag pages show only the other posts. Saved posts (ids) still open whatever was saved.
  if (!opts.wire && !opts.deal && !opts.ids) q = q.is('wire_id', null).is('deal_id', null);
  if (opts.author) q = q.eq('author_id', opts.author);
  if (opts.authors) q = q.in('author_id', opts.authors.length ? opts.authors : ['00000000-0000-0000-0000-000000000000']);
  const { data } = await q;
  return withExtras((data as unknown as Post[]) ?? []);
}

let nationsCache: { list: Nation[]; byName: Map<string, Nation>; bySlug: Map<string, Nation>; lang: Map<string, NationLanguage> } | null = null;
export async function nations() {
  if (nationsCache) return nationsCache;
  const [{ data: n }, { data: l }] = await Promise.all([
    supabase.from('nations').select('slug, name, region, url, weakest_standard, gap, gap_text, population').order('name'),
    supabase.from('nation_languages').select('*'),
  ]);
  const list = (n as Nation[]) ?? [];
  nationsCache = {
    list,
    byName: new Map(list.map((x) => [x.name, x])),
    bySlug: new Map(list.map((x) => [x.slug, x])),
    lang: new Map(((l as NationLanguage[]) ?? []).map((x) => [x.nation_slug, x])),
  };
  return nationsCache;
}

// The languages of a nation's page besides English: the one it opens in, then its other national languages, most widely
// used first (24 Dec 2026). label is what a button reads: "Vlaams (Flemish)".
export type PageLang = { lang: string; en: string; native: string; label: string };
export function pageLangs(l?: NationLanguage | null): PageLang[] {
  if (!l) return [];
  const one = (lang: string, en: string, native: string): PageLang => ({ lang, en, native, label: native === en ? en : `${native} (${en})` });
  return [one(l.lang, l.label_en ?? l.lang_en, l.label_native ?? l.lang_native), ...(l.more_langs ?? []).map((x) => one(x.lang, x.label ?? x.en, x.native))]
    .filter((x) => x.lang !== 'en');
}

// The translator takes 80 texts at a time. context: the question that short texts (a quiz's choices) belong to.
export async function translateTexts(lang: string, texts: string[], context?: string): Promise<{ out: string[]; available: boolean }> {
  if (lang === 'en' || !texts.length) return { out: texts, available: true };
  if (texts.length > 80) {
    const parts = await Promise.all(Array.from({ length: Math.ceil(texts.length / 80) }, (_, i) => translateTexts(lang, texts.slice(i * 80, (i + 1) * 80), context)));
    return { out: parts.flatMap((p) => p.out), available: parts.every((p) => p.available) };
  }
  const { data, error } = await supabase.functions.invoke('pn-translate', { body: { lang, texts, context } });
  if (error || !data?.translations) return { out: texts, available: false };
  return { out: data.translations as string[], available: !!data.available };
}

export const REASON_WORDS: Record<string, string> = {
  empty: 'it was empty', unreadable: 'it could not be read', gibberish: 'it looked like gibberish', spam: 'it looked like spam',
  severe: 'it contained a threat or hate', threat: 'it contained a threat', hate: 'it contained hate', harassment: 'it looked like harassment',
  sexual: 'it contained sexual content', scam: 'it looked like a scam', 'self-harm': 'it encouraged harm', reported: 'several Co-Designers reported it',
  harmful: 'it broke the Community Rules',
};
export const LANG_NAMES: Record<string, string> = {
  en: 'English', fr: 'French', es: 'Spanish', pt: 'Portuguese', ar: 'Arabic', zh: 'Chinese', ru: 'Russian', de: 'German', it: 'Italian',
  hi: 'Hindi', sw: 'Swahili', id: 'Indonesian', tr: 'Turkish', ja: 'Japanese', ko: 'Korean', bn: 'Bangla', ur: 'Urdu', fa: 'Persian',
  am: 'Amharic', ha: 'Hausa', yo: 'Yoruba', vi: 'Vietnamese', th: 'Thai', nl: 'Dutch', pl: 'Polish', uk: 'Ukrainian',
};

// The term sheets: a light version for cards, the whole sheet for a deal page.
export async function fetchNotes(ids: string[]): Promise<Record<string, NoteLite>> {
  if (!ids.length) return {};
  const { data } = await supabase.from('deal_notes_cards').select('no, wire_id, title, figure, caption, kicker, terms, unstated, standards').in('wire_id', ids).order('no');
  const out: Record<string, NoteLite> = {};
  ((data as NoteLite[]) ?? []).forEach((n) => { out[n.wire_id] = n; });
  return out;
}
export async function fetchNote(wireId: string): Promise<DealNote | null> {
  const { data } = await supabase.from('deal_notes_cards').select('*').eq('wire_id', wireId).order('no', { ascending: false }).limit(1).maybeSingle();
  return (data as DealNote) ?? null;
}

// A nation's blueprint, read from the same public file the website reads.
const bpCache = new Map<string, any>();
export async function fetchBlueprint(slug: string): Promise<any | null> {
  if (bpCache.has(slug)) return bpCache.get(slug);
  for (const base of ['https://raw.githubusercontent.com/preetisinha70-PN/perfect-nations/main/data/', 'https://cdn.jsdelivr.net/gh/preetisinha70-PN/perfect-nations@main/data/']) {
    try {
      const r = await fetch(`${base}${encodeURIComponent(slug)}.json`, { cache: 'no-cache' } as RequestInit);
      if (r.ok) { const j = await r.json(); bpCache.set(slug, j); return j; }
    } catch { /* try the next copy */ }
  }
  return null;
}

// Search: words, meaning and topic buttons. Words and topics answer at once from the database; meaning comes from
// the pn-search Edge Function, which adds deals that say the same thing in other words.
export type SearchParams = { q: string; standards: string[]; regions: string[]; types: string[]; capital: 'public' | 'private' | null; nation_led: boolean };
export const EMPTY_SEARCH: SearchParams = { q: '', standards: [], regions: [], types: [], capital: null, nation_led: false };
export type Found = { w: Wire; how: string };
export const searchActive = (p: SearchParams) =>
  !!(p.q.trim() || p.standards.length || p.regions.length || p.types.length || p.capital || p.nation_led);

// 19 Dec 2026: up to 200 deals, so the number found is the true number (Latest news holds about 330 deals).
export async function searchDeals(p: SearchParams, meaning: boolean, lim = 200): Promise<{ found: Found[]; meaning: boolean }> {
  const args = { q: p.q.trim(), standards: p.standards, regions: p.regions, types: p.types, capital: p.capital, nation_led: p.nation_led };
  if (meaning && args.q.length >= 3) {
    const { data, error } = await supabase.functions.invoke('pn-search', { body: { mode: 'search', ...args, lim } });
    if (!error && Array.isArray(data?.results)) {
      return { found: (data.results as { deal: Wire; how: string }[]).map((r) => ({ w: r.deal, how: r.how })), meaning: !!data.meaning };
    }
  }
  const { data } = await supabase.rpc('search_deals', { ...args, q_embedding: null, lim });
  return { found: (((data as { deal: Wire; how: string }[]) ?? [])).map((r) => ({ w: r.deal, how: r.how })), meaning: false };
}

// The search as the database reads it (19 Dec 2026): the words typed, corrected and made singular, then the other
// names of the same thing (outcome bond: impact bond, pay for success ...). Used to find the landmark deals too.
export async function searchTerms(q: string): Promise<string[]> {
  if (q.trim().length < 2) return [];
  const { data, error } = await supabase.rpc('search_terms', { q: q.trim() });
  return !error && Array.isArray(data) ? (data as string[]) : [];
}

// The words of a search and how many deals it found, kept 90 days without the member's name, so the searches that
// find little can be studied and the search improved (her words, 19 Dec 2026: "keep trying to improve the search").
export function logSearch(q: string, lang: string, nNews: number, nAll: number) {
  if (q.trim().length < 3) return;
  supabase.rpc('log_search', { q: q.trim(), lang, n_news: nNews, n_all: nAll }).then(() => {}, () => {});
}

// Latest news shows Every deal's matches below its own (19 Dec 2026): the same topic buttons, in Every deal's terms.
// Instruments and Nation-led have no match in Every deal, so with either of them on, only Latest news answers.
const REG_OF_REGION: Record<string, string[]> = {
  Africa: ['africa'], Americas: ['americas'], 'Asia-Pacific': ['asia', 'oceania'], Europe: ['europe'], 'Middle East': ['middle-east'],
};
export function regParamsOf(p: SearchParams): RegParams | null {
  if (p.types.length || p.nation_led) return null;
  return {
    q: p.q.trim(), standards: p.standards, nation: null, capital: p.capital,
    // the wire's own deals are already in Latest news
    regions: [...p.regions.flatMap((r) => REG_OF_REGION[r] ?? []), 'nosource:wire'], sources: [],
  };
}

export type Topic = SearchParams & { id: string; name: string; alerts: boolean; created_at: string };
const TOPIC_COLS = 'id, name, q, standards, regions, types, capital, nation_led, alerts, created_at';
export async function fetchTopics(): Promise<Topic[]> {
  const { data } = await supabase.from('saved_topics').select(TOPIC_COLS).order('created_at');
  return (data as Topic[]) ?? [];
}
export async function saveTopic(name: string, p: SearchParams, alerts: boolean): Promise<{ topic?: Topic; error?: string }> {
  const { data, error } = await supabase.from('saved_topics')
    .insert({ name: name.trim().slice(0, 80), q: p.q.trim().slice(0, 200), standards: p.standards, regions: p.regions, types: p.types, capital: p.capital, nation_led: p.nation_led, alerts })
    .select(TOPIC_COLS).single();
  if (error) return { error: /row-level security/i.test(error.message) ? 'You can keep up to 20 topics. Delete one to save another.' : error.message };
  supabase.functions.invoke('pn-search', { body: { mode: 'topic', id: (data as Topic).id } }).catch(() => {});
  return { topic: data as Topic };
}
export async function deleteTopic(id: string) { await supabase.from('saved_topics').delete().eq('id', id); }
export async function setTopicAlerts(id: string, alerts: boolean) { await supabase.from('saved_topics').update({ alerts }).eq('id', id); }

export function topicName(p: SearchParams): string {
  const parts = [p.q.trim(), ...p.standards, ...p.regions, ...p.types,
    p.capital ? (p.capital === 'public' ? 'Public capital' : 'Private capital') : '', p.nation_led ? 'Nation-led' : ''].filter(Boolean);
  return parts.join(' · ').slice(0, 80) || 'All deals';
}

let typesCache: string[] | null = null;
export async function dealTypes(): Promise<string[]> {
  if (typesCache) return typesCache;
  const { data } = await supabase.from(WIRE).select('deal_type');
  const n = new Map<string, number>();
  ((data as { deal_type: string | null }[]) ?? []).forEach((r) => { if (r.deal_type) n.set(r.deal_type, (n.get(r.deal_type) ?? 0) + 1); });
  typesCache = [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([t]) => t);
  return typesCache;
}
export const REGIONS = ['Africa', 'Americas', 'Asia-Pacific', 'Europe', 'Middle East'];

// Reactions, the reader's own reaction, reposts and the posts being reposted, added to a list of posts.
export async function withExtras(posts: Post[]): Promise<Post[]> {
  if (!posts.length) return posts;
  const me = (await supabase.auth.getSession()).data.session?.user.id;
  const ids = posts.map((p) => p.id);
  const origIds = [...new Set(posts.map((p) => p.repost_of).filter((x): x is string => !!x))];
  const pollIds = posts.filter((p) => p.kind === 'poll' && p.poll_style !== 'quiz').map((p) => p.id);
  const quizIds = posts.filter((p) => p.poll_style === 'quiz').map((p) => p.id);
  const [counts, mine, origs, reps, polls, saved, quizzes] = await Promise.all([
    supabase.from('post_reaction_counts').select('post_id, reaction, n').in('post_id', ids),
    me ? supabase.from('post_likes').select('post_id, reaction').eq('member_id', me).in('post_id', ids) : Promise.resolve({ data: [] as { post_id: string; reaction: string }[] }),
    origIds.length ? supabase.from('posts').select(POST_SELECT).in('id', origIds) : Promise.resolve({ data: [] }),
    supabase.from('posts').select('repost_of').in('repost_of', ids),
    pollIds.length && me ? supabase.rpc('poll_results', { ids: pollIds }) : Promise.resolve({ data: [] as PollResult[] }),
    me ? supabase.from('saved_posts').select('post_id').in('post_id', ids) : Promise.resolve({ data: [] as { post_id: string }[] }),
    quizIds.length && me ? supabase.rpc('quiz_results', { ids: quizIds }) : Promise.resolve({ data: [] as QuizResult[] }),
  ]);
  const qz = new Map(((quizzes.data as QuizResult[] | null) ?? []).map((x) => [x.post_id, x]));
  const pr = new Map(((polls.data as PollResult[] | null) ?? []).map((x) => [x.post_id, x]));
  const sv = new Set(((saved.data as { post_id: string }[] | null) ?? []).map((x) => x.post_id));
  const rc: Record<string, Record<string, number>> = {};
  ((counts.data as { post_id: string; reaction: string; n: number }[]) ?? []).forEach((r) => { (rc[r.post_id] ??= {})[r.reaction] = r.n; });
  const my: Record<string, string> = {};
  ((mine.data as { post_id: string; reaction: string }[]) ?? []).forEach((r) => { my[r.post_id] = r.reaction; });
  const og = new Map(((origs.data as unknown as Post[]) ?? []).map((o) => [o.id, o]));
  const rp: Record<string, number> = {};
  ((reps.data as { repost_of: string }[]) ?? []).forEach((r) => { rp[r.repost_of] = (rp[r.repost_of] ?? 0) + 1; });
  return posts.map((p) => ({ ...p, reactions: rc[p.id] ?? {}, my_reaction: my[p.id] ?? null, original: p.repost_of ? og.get(p.repost_of) ?? null : undefined, repost_count: rp[p.id] ?? 0,
    poll: p.kind === 'poll' ? pr.get(p.id) ?? null : undefined, quiz: p.poll_style === 'quiz' ? qz.get(p.id) ?? null : undefined, saved: sv.has(p.id) }));
}

// The Question of the Day: the newest one the Steward-General has chosen, while it is fresh (36 hours).
export async function fetchQuestionOfDay(): Promise<Post | null> {
  const { data } = await supabase.from('posts').select(POST_SELECT).eq('featured', 'question_of_day').eq('is_hidden', false)
    .order('featured_on', { ascending: false }).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  const p = data as unknown as Post;
  if (Date.now() - new Date(p.created_at).getTime() > 36 * 3600 * 1000) return null;
  return (await withExtras([p]))[0];
}

// Save a post for later, or take it off the list.
export async function setSaved(postId: string, on: boolean) {
  if (on) return supabase.from('saved_posts').insert({ post_id: postId });
  return supabase.from('saved_posts').delete().eq('post_id', postId);
}
export async function fetchSaved(before?: string): Promise<Post[]> {
  let q = supabase.from('saved_posts').select('post_id, created_at').order('created_at', { ascending: false }).limit(30);
  if (before) q = q.lt('created_at', before);
  const { data } = await q;
  const rows = (data as { post_id: string; created_at: string }[] | null) ?? [];
  if (!rows.length) return [];
  const ps = await fetchPosts({ ids: rows.map((r) => r.post_id), size: 30 });
  const order = new Map(rows.map((r, i) => [r.post_id, i]));
  return ps.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

// Members whose name or handle begins with some letters, for @mentions as a member writes.
export async function findMembers(q: string, lim = 5) {
  const w = q.replace(/[%_,()]/g, '').trim();
  if (!w) return [];
  const { data } = await supabase.from('members').select(MEMBER_LITE).or(`handle.ilike.${w}%,display_name.ilike.${w}%,display_name.ilike.% ${w}%`).limit(lim);
  return (data as unknown as import('./types').MemberLite[] | null) ?? [];
}

export async function setReaction(postId: string, now: string | null, before: string | null) {
  const me = (await supabase.auth.getSession()).data.session?.user.id;
  if (!me) return;
  if (!now) await supabase.from('post_likes').delete().eq('post_id', postId).eq('member_id', me);
  else if (!before) await supabase.from('post_likes').insert({ post_id: postId, member_id: me, reaction: now });
  else await supabase.from('post_likes').update({ reaction: now }).eq('post_id', postId).eq('member_id', me);
}

// Stories from the last 24 hours, grouped by member (yours first), with what you have already seen.
export type StoryGroup = { author: Story['author']; author_id: string; stories: Story[]; seen: boolean };
export async function fetchStories(meId: string): Promise<StoryGroup[]> {
  const { data } = await supabase.from('stories')
    .select(`id, author_id, path, width, height, caption, ai_status, is_hidden, created_at, expires_at, author:members!stories_author_id_fkey(${MEMBER_LITE})`)
    .gt('expires_at', new Date().toISOString()).order('created_at');
  const list = (data as unknown as Story[]) ?? [];
  const ids = list.map((s) => s.id);
  const { data: v } = ids.length ? await supabase.from('story_views').select('story_id').eq('viewer_id', meId).in('story_id', ids) : { data: [] };
  const seen = new Set(((v as { story_id: string }[]) ?? []).map((x) => x.story_id));
  const groups = new Map<string, StoryGroup>();
  list.forEach((s) => {
    const g = groups.get(s.author_id) ?? { author: s.author, author_id: s.author_id, stories: [], seen: true };
    g.stories.push(s);
    if (!seen.has(s.id) && s.author_id !== meId) g.seen = false;
    groups.set(s.author_id, g);
  });
  const all = [...groups.values()];
  return [...all.filter((g) => g.author_id === meId), ...all.filter((g) => g.author_id !== meId && !g.seen), ...all.filter((g) => g.author_id !== meId && g.seen)];
}
export async function markStorySeen(storyId: string) {
  await supabase.from('story_views').upsert({ story_id: storyId }, { onConflict: 'story_id,viewer_id', ignoreDuplicates: true });
}

// A deal's headline, instrument and term sheet in the chosen language (English: only headlines published in another
// language). Missing while a new deal waits for its translation: the original shows meanwhile.
export type DealText = { wire_id: string; title: string | null; deal_type?: string | null; note?: Partial<DealNote> | null };
export async function fetchDealText(ids: string[], lang: string): Promise<Record<string, DealText>> {
  if (!ids.length) return {};
  // French and Spanish come with the English headline, shown while a translation is still on its way.
  // 19 Dec 2026: read through public.deal_texts, which keeps the full Perfect Nations view for Co-Designers
  const { data } = await supabase.rpc('deal_texts', { p_ids: ids, p_langs: lang === 'en' ? ['en'] : [lang, 'en'] });
  const rows = (data as unknown as (DealText & { lang: string })[]) ?? [];
  const en: Record<string, string | null> = {};
  rows.forEach((d) => { if (d.lang === 'en') en[d.wire_id] = d.title; });
  const out: Record<string, DealText> = {};
  rows.forEach((d) => { if (d.lang === lang) out[d.wire_id] = { ...d, title: d.title ?? en[d.wire_id] ?? null }; });
  if (lang !== 'en') Object.keys(en).forEach((id) => { if (!out[id] && en[id]) out[id] = { wire_id: id, title: en[id] } as DealText; });
  return out;
}

// Every deal: the capital instruments registers of 195 nations, with the deal database beside them (16 Dec 2026: IFC
// investments since 2006, DFC's active transactions and every impact bond in the INDIGO dataset of the Government
// Outcomes Lab, imported from open data by the pn-deal-import Edge Functions).
// Signed-in members see every deal; visitors see the preview lines (public.search_register decides). Words answer at
// once from the database; meaning comes from the pn-search Edge Function. The Capital and Source filters travel in the
// regions list as 'capital:private' and 'source:ifc' (see regFilters).
export type RegDeal = {
  id: string; nation_slug: string | null; scope?: 'nation' | 'regional' | 'global' | null; nation: string | null; region: string | null; deal: string; detail: string | null;
  amount: string | null; status: string | null; funder_type: string | null; date_text: string | null; year: number | null;
  month: number | null; standards: string[] | null; enabler: string | null; funders: string[] | null; named_parties: string[] | null;
  url: string | null; note: string | null; summary: string | null; is_preview: boolean;
  source?: string | null; capital?: string | null; instrument?: string | null; company?: string | null;
  verified_by?: string | null; verified_on?: string | null;
  // 19 Dec 2026: the term sheet written from the deal's facts (public.register_terms); url only when the source is
  // trusted, url_held when a news report is held on file instead.
  sheet?: { terms: [string, string][]; unstated: string[]; official?: boolean } | null;
  url_held?: boolean;
};
export type RegParams = { q: string; standards: string[]; regions: string[]; nation: string | null; capital: 'private' | 'public' | null; sources: string[];
  // 22 Dec 2026: the Grants tab lists plain grants, which are never counted as deals ('grants:only' in the regions list)
  grants?: boolean };
export const EMPTY_REG: RegParams = { q: '', standards: [], regions: [], nation: null, capital: null, sources: [] };
// 20 Dec 2026: Impact funds (Symbiotics, BlueOrchard, responsAbility, Triodos and other private impact and blended
// finance managers, from their own releases) and SIFEM (the Swiss development finance institution under SECO, its
// whole portfolio), with FinDev Canada and the World Bank, which were in the database but not yet in this row.
export const REG_SOURCES: [string, string][] = [['register', 'Registers'], ['wire', 'The Wire'], ['research', 'Research'], ['impact', 'Impact funds'], ['sifem', 'SIFEM (SECO)'], ['indigo', 'Impact bonds'], ['ifc', 'IFC'], ['dfc', 'U.S. DFC'], ['findev', 'FinDev Canada'], ['wb', 'World Bank']];
// Deals of a region with no single nation, and deals of no single region (17 Dec 2026, Preeti Sinha: "a category called
// regional or global in addition to the nations"). They travel in the regions list as 'scope:regional' and 'scope:global'.
export const REG_SCOPES: [string, string][] = [['scope:regional', 'Regional'], ['scope:global', 'Global']];
// The label of a deal with no single nation: "Regional · Africa" or "Global" (public.search_register gives the same).
export const scopeLabel = (scope?: string | null, region?: string | null) =>
  scope === 'global' ? 'Global' : scope === 'regional' ? 'Regional' + (region ? ' · ' + region.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '') : '';
export const regFilters = (p: RegParams) => [...p.regions, ...(p.capital ? [`capital:${p.capital}`] : []), ...(p.sources ?? []).map((x) => `source:${x}`), ...(p.grants ? ['grants:only'] : [])];
export const REG_REGIONS: [string, string][] = [['africa', 'Africa'], ['americas', 'Americas'], ['asia', 'Asia'], ['europe', 'Europe'], ['middle-east', 'Middle East'], ['oceania', 'Oceania']];
export type RegFound = { d: RegDeal; how: string };

// The rows of Every deal, under the same filters, that are the news deals shown (a news item attached to a register or
// FinDev deal), so a search across both shows and counts each deal once (public.register_overlap, 19 Dec 2026).
export async function registerOverlap(p: RegParams, wireIds: string[]): Promise<string[]> {
  if (!wireIds.length || p.q.trim().length < 2) return [];
  const { data, error } = await supabase.rpc('register_overlap', { q: p.q.trim(), wire_ids: wireIds, standards: p.standards, regions: regFilters(p), nation: p.nation });
  return !error && Array.isArray(data) ? (data as string[]) : [];
}

export async function searchRegister(p: RegParams, off: number, meaning: boolean, lim = 30): Promise<{ rows: RegFound[]; total: number; meaning: boolean }> {
  const args = { q: p.q.trim(), standards: p.standards, regions: regFilters(p), nation: p.nation };
  const shape = (data: unknown) => {
    const rs = (data as { deal: RegDeal; how: string; total: number }[] | null) ?? [];
    return { rows: rs.map((r) => ({ d: r.deal, how: r.how })), total: rs.length ? Number(rs[0].total) : 0 };
  };
  if (meaning && args.q.length >= 3) {
    const { data, error } = await supabase.functions.invoke('pn-search', { body: { mode: 'register', ...args, lim, off } });
    if (!error && Array.isArray(data?.results)) return { ...shape(data.results), meaning: !!data.meaning };
  }
  const { data } = await supabase.rpc('search_register', { ...args, q_embedding: null, lim, off });
  return { ...shape(data), meaning: false };
}

export async function registerCount(): Promise<{ deals: number; nations: number; preview: number; full: boolean; grants?: number }> {
  const { data } = await supabase.rpc('register_count');
  return (data as { deals: number; nations: number; preview: number; full: boolean; grants?: number }) ?? { deals: 0, nations: 0, preview: 0, full: false };
}

// How many deals each filter holds: by source (register, ifc, dfc) and by private or public capital.
export type RegSources = { sources: Record<string, number>; private: number; public: number };
export async function registerSources(): Promise<RegSources | null> {
  const { data } = await supabase.rpc('register_sources');
  return (data as RegSources | null) ?? null;
}

// People you may know (right-hand column on laptops): mutual connections, shared nations, same field and country.
export type Suggestion = { id: string; display_name: string; headline: string | null; institution: string | null; role_kind: string | null;
  country: string | null; avatar_path: string | null; is_principal?: boolean; reason: string; score: number };
export async function suggestPeople(lim = 6): Promise<Suggestion[]> {
  const { data } = await supabase.rpc('suggest_people', { lim });
  return (data as Suggestion[] | null) ?? [];
}
