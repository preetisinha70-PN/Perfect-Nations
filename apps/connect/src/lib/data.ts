// Reading and writing the Perfect Nations record and the community.
import { supabase } from './supabase';
import type { DealNote, Nation, NationLanguage, NoteLite, Post, Wire, WireActivity } from './types';

export const MEMBER_LITE = 'id, handle, display_name, headline, institution, avatar_path, is_co_designer';
export const POST_SELECT = `*, author:members!posts_author_id_fkey(${MEMBER_LITE}), likes:post_likes(count), comments:post_comments(count)`;

export const flagUrl = (iso2?: string | null, w = 80) => (iso2 ? `https://flagcdn.com/w${w}/${iso2.toLowerCase()}.png` : undefined);

export async function fetchWire(from = 0, size = 20, nationName?: string, standard?: string): Promise<Wire[]> {
  let q = supabase.from('capital_wire').select('*').order('published_on', { ascending: false }).order('position').range(from, from + size - 1);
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

export async function fetchPosts(opts: { before?: string; nation?: string; wire?: string; author?: string; size?: number } = {}): Promise<Post[]> {
  let q = supabase.from('posts').select(POST_SELECT).eq('is_hidden', false).order('created_at', { ascending: false }).limit(opts.size ?? 20);
  if (opts.before) q = q.lt('created_at', opts.before);
  if (opts.nation) q = q.eq('nation_slug', opts.nation);
  if (opts.wire) q = q.eq('wire_id', opts.wire);
  if (opts.author) q = q.eq('author_id', opts.author);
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
  const { data } = await supabase.from('deal_notes').select('no, wire_id, title, figure, caption, kicker').in('wire_id', ids).order('no');
  const out: Record<string, NoteLite> = {};
  ((data as NoteLite[]) ?? []).forEach((n) => { out[n.wire_id] = n; });
  return out;
}
export async function fetchNote(wireId: string): Promise<DealNote | null> {
  const { data } = await supabase.from('deal_notes').select('*').eq('wire_id', wireId).order('no', { ascending: false }).limit(1).maybeSingle();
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
