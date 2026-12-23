// What a member can do to an item: like, report, block, delete.
import { Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from './supabase';

// The legal pages the App Store and Google Play require, kept on the app's own web address.
export const LEGAL = {
  privacy: 'https://app.perfectnations.com/privacy/',
  terms: 'https://app.perfectnations.com/terms/',
  deleteAccount: 'https://app.perfectnations.com/delete-account/',
} as const;

export function openLegal(page: keyof typeof LEGAL) {
  if (Platform.OS === 'web') { (globalThis as { open?: (u: string, t: string) => void }).open?.(LEGAL[page], '_blank'); return; }
  WebBrowser.openBrowserAsync(LEGAL[page]);
}

// Before an account is deleted, its photo and story files go too (the database cannot delete storage files itself).
export async function removeMyFiles(uid: string) {
  const bucket = supabase.storage.from('post-photos');
  const paths = new Set<string>();
  const [ph, sto] = await Promise.all([
    supabase.from('post_photos').select('path').eq('author_id', uid),
    supabase.from('stories').select('path').eq('author_id', uid),
  ]);
  for (const r of [...(ph.data ?? []), ...(sto.data ?? [])] as { path: string }[]) paths.add(r.path);
  const { data: top } = await bucket.list(uid, { limit: 1000 });
  for (const f of top ?? []) {
    if (f.id) { paths.add(`${uid}/${f.name}`); continue; }
    const { data: inner } = await bucket.list(`${uid}/${f.name}`, { limit: 1000 });
    for (const g of inner ?? []) if (g.id) paths.add(`${uid}/${f.name}/${g.name}`);
  }
  const all = [...paths];
  for (let i = 0; i < all.length; i += 100) await bucket.remove(all.slice(i, i + 100));
}

export function notice(title: string, line?: string) {
  if (Platform.OS === 'web') { (globalThis as { alert?: (m: string) => void }).alert?.(line ? `${title}\n\n${line}` : title); return; }
  Alert.alert(title, line);
}

export function needSignIn(signedIn: boolean): boolean {
  if (signedIn) return false;
  router.push('/sign-in');
  return true;
}

export async function report(kind: 'post' | 'comment' | 'room_message' | 'message' | 'member' | 'story' | 'photo', id: string, reason = 'harmful') {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return router.push('/sign-in');
  const { error } = await supabase.from('reports').insert({ reporter: u.user.id, target_kind: kind, target_id: id, reason });
  if (error && !/duplicate/i.test(error.message)) return notice('The report could not be sent', error.message);
  notice('Thank you', 'Perfect Nations will review it. Three reports from different Co-Designers hide an item at once.');
}

export async function block(memberId: string, name: string) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return router.push('/sign-in');
  const { error } = await supabase.from('blocks').insert({ blocker: u.user.id, blocked: memberId });
  if (error && !/duplicate/i.test(error.message)) return notice('Could not block', error.message);
  notice(`${name} is blocked`, 'You will no longer see each other’s posts, comments or messages. You can unblock in You > Blocked Co-Designers.');
}

export async function toggleWireLike(memberId: string, wireId: string, liked: boolean) {
  if (liked) await supabase.from('wire_likes').delete().eq('wire_id', wireId).eq('member_id', memberId);
  else await supabase.from('wire_likes').insert({ wire_id: wireId, member_id: memberId });
}

export async function togglePostLike(memberId: string, postId: string, liked: boolean) {
  if (liked) await supabase.from('post_likes').delete().eq('post_id', postId).eq('member_id', memberId);
  else await supabase.from('post_likes').insert({ post_id: postId, member_id: memberId });
}
