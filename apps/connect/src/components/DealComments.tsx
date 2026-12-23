// Comments under a deal, like the comments under an Instagram post.
// 20 Dec 2026, Preeti Sinha, President and CEO: "in the deals, the comments for the deals should come under the deal.
// And we will leave the community for other posts and discussions. Deal-related comments should come under the deal."
// (This replaces her 15 Dec 2026 choice to send deal talk to the Community feed as posts.)
// A comment is a post linked to the deal (posts.wire_id for a deal in Latest news, posts.deal_id for a deal in Every
// deal), so the filter, the AI check, the English translation, reports, strikes, likes and replies all work as before.
// The Community feed, nation pages, profiles and #hashtag pages leave these out (fetchPosts in src/lib/data.ts).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { HostInstance, ScrollViewInstance, TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, NO_OUTLINE, ago } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { POST_SELECT, REASON_WORDS, fetchPosts, withExtras } from '../lib/data';
import { block, notice, report, togglePostLike } from '../lib/actions';
import { useT } from '../lib/lang';
import type { Post } from '../lib/types';
import { PostPhotos, visiblePhotos } from './Photos';
import { Said } from './Said';
import { Avatar, Btn, Sheet, SheetItem } from './ui';

type Props = {
  wire?: string; // a deal in Latest news
  deal?: string; // a deal in Every deal
  focus?: 'read' | 'write' | null; // opened from the comment button: scroll here, and open the keyboard for write
  scroll?: React.RefObject<ScrollViewInstance | null>;
};

const likesOf = (p: Post) => Object.values(p.reactions ?? {}).reduce((a, b) => a + b, 0) || (p.likes?.[0]?.count ?? 0);

export function DealComments({ wire, deal, focus, scroll }: Props) {
  const t = useT();
  const { session, me } = useAuth();
  const [list, setList] = useState<Post[] | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [menu, setMenu] = useState<Post | null>(null);
  const box = useRef<HostInstance>(null);
  const input = useRef<TextInputInstance>(null);
  const moved = useRef(false);

  const load = useCallback(async () => {
    if (!session) { setList([]); return; }
    const ps = await fetchPosts({ wire, deal, size: 100 });
    setList([...ps].reverse()); // oldest first, so the talk reads down to the newest, just above the box
  }, [session, wire, deal]);
  useEffect(() => { load(); }, [load]);

  // Opened from a deal card's comment button: bring the comments into view (and the keyboard, to write).
  useEffect(() => {
    if (!focus || list === null || moved.current) return;
    moved.current = true;
    const go = () => {
      const node = box.current;
      const web = node as unknown as { scrollIntoView?: (o: object) => void } | null;
      if (Platform.OS === 'web' && web?.scrollIntoView) web.scrollIntoView({ block: 'start', behavior: 'smooth' });
      else if (node && scroll?.current) {
        try {
          const inner = scroll.current.getInnerViewRef?.() ?? (scroll.current as unknown as HostInstance);
          node.measureLayout(inner as HostInstance, (_x: number, y: number) => scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true }), () => {});
        } catch { /* the page stays where it is */ }
      }
      if (focus === 'write' && session) setTimeout(() => input.current?.focus(), 350);
    };
    setTimeout(go, 250);
  }, [focus, list, scroll, session]);

  const send = async () => {
    if (!session || !text.trim() || sending) return;
    setSending(true);
    const { data, error } = await supabase.from('posts')
      .insert({ author_id: session.user.id, body: text.trim(), kind: 'post', wire_id: wire ?? null, deal_id: deal ?? null, audience: 'all' })
      .select(POST_SELECT).single();
    setSending(false);
    if (error) return notice(t('Not sent'), /row-level security/i.test(error.message) ? 'Posting is paused for this account, or the Community Rules have not been accepted yet.' : error.message);
    setText('');
    const p = (await withExtras([data as unknown as Post]))[0];
    setList((o) => [...(o ?? []), p]);
    if (p.is_hidden) notice('Not published', `This comment was not published because ${REASON_WORDS[p.hidden_reason ?? ''] ?? 'it broke the Community Rules'}. It counts as a strike.`);
  };

  const like = async (p: Post) => {
    if (!session) return router.push('/sign-in');
    const was = !!p.my_reaction;
    const n = likesOf(p) + (was ? -1 : 1);
    setList((o) => (o ?? []).map((x) => (x.id === p.id ? { ...x, my_reaction: was ? null : 'like', reactions: { like: Math.max(0, n) }, likes: [{ count: Math.max(0, n) }] } : x)));
    await togglePostLike(session.user.id, p.id, was);
  };

  const items: SheetItem[] = [];
  if (menu) {
    if (menu.author_id === session?.user.id) {
      items.push({ label: t('Delete'), danger: true, onPress: async () => { await supabase.from('posts').delete().eq('id', menu.id); setList((o) => (o ?? []).filter((x) => x.id !== menu.id)); } });
    } else {
      items.push({ label: t('Report'), onPress: () => report('post', menu.id) });
      if (menu.author) items.push({ label: t('Block {x}', { x: menu.author.display_name }), danger: true, onPress: () => block(menu.author!.id, menu.author!.display_name) });
      if (me?.is_admin) items.push({ label: 'Hide (admin)', danger: true, onPress: async () => { await supabase.rpc('moderate', { target_kind: 'post', target_id: menu.id, hide: true, reason: 'harmful' }); setList((o) => (o ?? []).filter((x) => x.id !== menu.id)); } });
    }
  }

  const n = (list ?? []).filter((p) => !p.is_hidden).length;
  return (
    <View ref={box} style={st.wrap} collapsable={false}>
      <View style={st.head}>
        <Ionicons name="chatbubble-outline" size={20} color={C.earth} />
        <Text style={st.headT}>{t('Comments')}</Text>
        {n ? <Text style={st.headN}>{n}</Text> : null}
      </View>

      {!session ? (
        <View style={st.join}>
          <Text style={st.joinT}>{t('Co-Designers comment on every deal: bankers, officials and students. Join free to read the comments and add yours.')}</Text>
          <Btn small label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} style={{ alignSelf: 'flex-start', marginTop: 10 }} />
        </View>
      ) : list === null ? (
        <Text style={st.empty}>{t('Loading comments…')}</Text>
      ) : !list.length ? (
        <Text style={st.empty}>{t('No comments yet. Be the first to comment on this deal.')}</Text>
      ) : (
        list.map((p) => {
          const replies = p.comments?.[0]?.count ?? 0;
          const likes = likesOf(p);
          const photos = visiblePhotos(p.photos, p.author_id === session.user.id);
          return (
            <View key={p.id} style={st.c}>
              <Pressable onPress={() => p.author && router.push(`/member/${p.author.id}`)} hitSlop={4}><Avatar m={p.author} size={34} /></Pressable>
              <View style={{ flex: 1 }}>
                <Text style={st.cw}>
                  {p.author?.display_name ?? t('Co-Designer')}
                  {p.author?.headline ? <Text style={st.ch}>{`  ${p.author.headline}`}</Text> : null}
                </Text>
                {p.is_hidden
                  ? <Text style={st.hid}>{`Not published: ${REASON_WORDS[p.hidden_reason ?? ''] ?? 'it broke the Community Rules'}.`}</Text>
                  : <Said body={p.body} body_en={p.body_en} lang={p.lang} style={{ fontSize: 15.5, lineHeight: 21 }} />}
                {photos.length ? <PostPhotos photos={photos} /> : null}
                <View style={st.cActs}>
                  <Text style={st.cTime}>{ago(p.created_at)}</Text>
                  {likes ? <Text style={st.cAct}>{t(likes === 1 ? '1 like' : '{n} likes', { n: likes })}</Text> : null}
                  <Pressable onPress={() => router.push(`/post/${p.id}`)} hitSlop={6}><Text style={st.cAct}>{t('Reply')}</Text></Pressable>
                </View>
                {replies ? (
                  <Pressable onPress={() => router.push(`/post/${p.id}`)} hitSlop={6} style={st.rep}>
                    <View style={st.repLine} />
                    <Text style={st.repT}>{t(replies === 1 ? 'View 1 reply' : 'View {n} replies', { n: replies })}</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={st.side}>
                <Pressable onPress={() => setMenu(p)} hitSlop={8} accessibilityLabel={t('More')}><Ionicons name="ellipsis-horizontal" size={16} color={C.muted} /></Pressable>
                <Pressable onPress={() => like(p)} hitSlop={8} accessibilityLabel={t(p.my_reaction ? 'Unlike' : 'Like')} style={{ marginTop: 8 }}>
                  <Ionicons name={p.my_reaction ? 'heart' : 'heart-outline'} size={17} color={p.my_reaction ? C.terracotta : C.muted} />
                </Pressable>
              </View>
            </View>
          );
        })
      )}

      {session ? (
        <View style={st.bar}>
          <Avatar m={me} size={34} />
          <TextInput ref={input} value={text} onChangeText={setText} placeholder={t('Add a comment in any language')} placeholderTextColor={C.muted}
            style={[st.input, NO_OUTLINE]} multiline maxLength={1500} {...(Platform.OS === 'web' ? { rows: 1 } : {})} />
          <Pressable onPress={send} disabled={!text.trim() || sending} style={[st.send, (!text.trim() || sending) && { opacity: 0.4 }]} accessibilityLabel={t('Post')}>
            <Ionicons name="arrow-up" size={21} color={C.depth} />
          </Pressable>
        </View>
      ) : null}
      <Sheet open={!!menu} onClose={() => setMenu(null)} title={t('This comment')} items={items} />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { alignSelf: 'stretch', backgroundColor: C.paper, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingBottom: 4, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 },
  headT: { fontFamily: F.head, fontSize: 20, letterSpacing: 0.3, color: C.earth },
  headN: { fontFamily: F.head, fontSize: 15, color: C.depth, backgroundColor: C.gold, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1, overflow: 'hidden' },
  join: { paddingHorizontal: 14, paddingBottom: 12 },
  joinT: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.ink },
  empty: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.muted, paddingHorizontal: 14, paddingVertical: 8 },
  c: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4 },
  cw: { fontFamily: F.bodySemi, fontSize: 15, color: C.ink, marginBottom: 1 },
  ch: { fontFamily: F.body, fontSize: 13, color: C.muted },
  hid: { fontFamily: F.bodyMed, fontStyle: 'italic', fontSize: 14, color: C.danger },
  cActs: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  cTime: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  cAct: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.muted },
  rep: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  repLine: { width: 22, height: 1, backgroundColor: C.muted },
  repT: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.muted },
  side: { alignItems: 'center', paddingTop: 2 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingTop: 10, paddingBottom: 8, marginTop: 8, borderTopWidth: 1, borderColor: C.line },
  input: { flex: 1, minHeight: 40, maxHeight: 120, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory, paddingHorizontal: 14, paddingTop: 9, paddingBottom: 9, fontFamily: F.body, fontSize: 16, color: C.ink },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
});
