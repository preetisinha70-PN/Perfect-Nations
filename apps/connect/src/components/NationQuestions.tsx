// Tell me about my nation's asset, on the nation's own page: each question with its three choices, then its comments and
// a box to comment. It is the same post as in the Community, never a copy, so a comment or an answer in one place counts
// in the other. The Question of the Day, which asks about the reader's own nation, stays in the Community (Preeti Sinha,
// President and CEO, 22 Dec 2026: "It seems a bit awkward to send a question where people will talk about other nations to
// a nations page").
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, ago } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { MEMBER_LITE, REASON_WORDS } from '../lib/data';
import { notice } from '../lib/actions';
import type { Nation, Post, Said as SaidT } from '../lib/types';
import { PostCard } from './PostCard';
import type { QuizLang } from './Quiz';
import { Said } from './Said';
import { Avatar } from './ui';

const SEL = `id, author_id, body, lang, body_en, is_hidden, hidden_reason, created_at, author:members!post_comments_author_id_fkey(${MEMBER_LITE})`;
const SHOWN = 5;

export const isQuizAbout = (p: Post, slug: string) => p.featured === 'asset_quiz' && p.nation_slug === slug;

export function NationQuestion({ p, bySlug, onGone, local }: { p: Post; bySlug?: Map<string, Nation>; onGone: () => void; local?: QuizLang }) {
  const { session, me } = useAuth();
  const [cs, setCs] = useState<SaidT[]>([]);
  const [total, setTotal] = useState(p.comments?.[0]?.count ?? 0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const t = (x: string) => local?.t(x) ?? x;

  // The newest comments, read again each time the page comes back into view.
  const load = useCallback(async () => {
    const { data, count } = await supabase.from('post_comments').select(SEL, { count: 'exact' }).eq('post_id', p.id).eq('is_hidden', false)
      .order('created_at', { ascending: false }).limit(SHOWN);
    if (!data) return;
    setCs((data as unknown as SaidT[]).reverse());
    setTotal(count ?? data.length);
  }, [p.id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const send = async () => {
    if (!session || !text.trim() || busy) return;
    setBusy(true);
    const { data, error } = await supabase.from('post_comments').insert({ post_id: p.id, author_id: session.user.id, body: text.trim() }).select(SEL).single();
    setBusy(false);
    if (error) return notice('Not sent', /row-level security/i.test(error.message) ? 'Posting is paused for this account, or the Community Rules have not been accepted yet.' : error.message);
    setText('');
    const r = data as unknown as SaidT;
    if (r.is_hidden) return notice('Not published', `This comment was not published because ${REASON_WORDS[r.hidden_reason ?? ''] ?? 'it broke the Community Rules'}. It counts as a strike.`);
    load();
  };

  return (
    <View>
      <PostCard p={{ ...p, comments: [{ count: total }] }} meId={session?.user.id} isAdmin={me?.is_admin} bySlug={bySlug} onGone={onGone} local={local} />
      <View style={st.box}>
        {total > cs.length && cs.length ? (
          <Pressable onPress={() => router.push(`/post/${p.id}`)} hitSlop={8}><Text style={st.all}>View all {total} comments</Text></Pressable>
        ) : null}
        {cs.map((c) => (
          <View key={c.id} style={st.c}>
            <Pressable onPress={() => c.author && router.push(`/member/${c.author.id}`)}><Avatar m={c.author} size={32} /></Pressable>
            <View style={st.cb}>
              <Text style={st.cw}>{c.author?.display_name ?? 'Co-Designer'} <Text style={st.ct}>{ago(c.created_at)}</Text></Text>
              <Said body={c.body} body_en={c.body_en} lang={c.lang} style={{ fontSize: 15.5, lineHeight: 21 }} />
            </View>
          </View>
        ))}
        {session ? (
          <View style={st.bar}>
            <TextInput value={text} onChangeText={setText} placeholder={t(cs.length ? 'Add a comment' : 'Tell us more about this asset')} placeholderTextColor={C.muted} style={st.input} multiline maxLength={1500} />
            <Pressable onPress={send} disabled={!text.trim() || busy} accessibilityLabel="Send your comment" style={[st.send, (!text.trim() || busy) && { opacity: 0.4 }]}>
              <Ionicons name="arrow-up" size={20} color={C.depth} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: { marginHorizontal: 12, paddingTop: 8, gap: 8 },
  all: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep },
  c: { flexDirection: 'row', gap: 8 },
  cb: { flex: 1, backgroundColor: C.paper, borderRadius: 14, padding: 10, borderWidth: 1, borderColor: C.line },
  cw: { fontFamily: F.head, fontSize: 15, color: C.earth, marginBottom: 2 },
  ct: { fontFamily: F.body, fontSize: 12, color: C.muted },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, minHeight: 42, maxHeight: 120, borderRadius: 21, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, fontFamily: F.body, fontSize: 16, color: C.ink },
  send: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
});
