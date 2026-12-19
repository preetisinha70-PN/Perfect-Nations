// Reading and writing the Perfect Nations record and the community.
import { supabase } from './supabase';
import type { DealNote, Nation, NationLanguage, NoteLite, Photo, Post, Wire, WireActivity } from './types';

export const MEMBER_LITE = 'id, handle, display_name, headline, institution, avatar_path, is_co_designer';
export const POST_SELECT = `*, author:members!posts_author_id_fkey(${MEMBER_LITE}), likes:post_likes(count), comments:post_comments(count), photos:post_photos(id, path, width, height, position, ai_status, is_hidden)`;

// The address of a photo in the post-photos bucket.
export const photoUrl = (path: string) => supabase.storage.from('post-photos').getPublicUrl(path).data.publicUrl;

// A member's photos for the grid on their profile (only photos that passed the check, unless they are yours).
export async function fetchMemberPhotos(memberId: string, mine = false) {
  let q = supabase.from('post_photos').select('id, post_id, path, width, height, position, ai_status, is_hidden').eq('author_id', memberId).order('created_at', { ascending: false }).limit(60);
  if (!mine) q = q.eq('ai_status', 'ok');
  const { data } = await q;
  return (data as Photo[]) ?? [];
}

export const flagUrl = (iso2?: string | null, w = 80) => (iso2 ? `https://flagcdn.com/w${w}/${iso2.toLowerCase()}.png` : undefined);

// 19 Dec 2026: the wire is read from public.wire_cards (trusted sources only, a term sheet for every deal).
export const WIRE = 'wire_cards';
export async function fetchWire(from = 0, size = 20, nationName?: string, standard?: string): Promise<Wire[]> {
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

export async function fetchPosts(opts: { before?: string; nation?: string; wire?: string; author?: string; authors?: string[]; size?: number } = {}): Promise<Post[]> {
  let q = supabase.from('posts').select(POST_SELECT).eq('is_hidden', false).order('created_at', { ascending: false }).limit(opts.size ?? 20);
  if (opts.before) q = q.lt('created_at', opts.before);
  if (opts.nation) q = q.eq('nation_slug', opts.nation);
  if (opts.wire) q = q.eq('wire_id', opts.wire);
  if (opts.author) q = q.eq('author_id', opts.author);
  if (opts.authors) q = q.in('author_id', opts.authors.length ? opts.authors : ['00000000-0000-0000-0000-000000000000']);
  const { data } = await q;
  return (data as unknown as Post[]) ?? [];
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

export async function translateTexts(lang: string, texts: string[]): Promise<{ out: string[]; available: boolean }> {
  if (lang === 'en' || !texts.length) return { out: texts, available: true };
  const { data, error } = await supabase.functions.invoke('pn-translate', { body: { lang, texts } });
  if (error || !data?.translations) return { out: texts, available: false };
  return { out: data.translations as string[], available: !!data.available };
}

export const REASON_WORDS: Record<string, string> = {
  empty: 'it was empty', unreadable: 'it could not be read', gibberish: 'it looked like gibberish', spam: 'it looked like spam',
  severe: 'it contained a threat or hate', threat: 'it contained a threat', hate: 'it contained hate', harassment: 'it looked like harassment',
  sexual: 'it contained sexual content', scam: 'it looked like a scam', 'self-harm': 'it encouraged harm', reported: 'several members reported it',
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
  const { data } = await supabase.from('deal_notes_cards').select('no, wire_id, title, figure, caption, kicker, terms, unstated').in('wire_id', ids).order('no');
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

export async function searchDeals(p: SearchParams, meaning: boolean): Promise<{ found: Found[]; meaning: boolean }> {
  const args = { q: p.q.trim(), standards: p.standards, regions: p.regions, types: p.types, capital: p.capital, nation_led: p.nation_led };
  if (meaning && args.q.length >= 3) {
    const { data, error } = await supabase.functions.invoke('pn-search', { body: { mode: 'search', ...args } });
    if (!error && Array.isArray(data?.results)) {
      return { found: (data.results as { deal: Wire; how: string }[]).map((r) => ({ w: r.deal, how: r.how })), meaning: !!data.meaning };
    }
  }
  const { data } = await supabase.rpc('search_deals', { ...args, q_embedding: null, lim: 60 });
  return { found: (((data as { deal: Wire; how: string }[]) ?? [])).map((r) => ({ w: r.deal, how: r.how })), meaning: false };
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
