// A post and its comments.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, ago } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { withExtras, fetchMyPostLikes, MEMBER_LITE, nations, POST_SELECT, REASON_WORDS } from '../../lib/data';
import { block, needSignIn, notice, report, togglePostLike } from '../../lib/actions';
import type { Nation, Post, Said as SaidT } from '../../lib/types';
import { PostCard } from '../../components/PostCard';
import { Said } from '../../components/Said';
import { Avatar, Loading, Sheet, SheetItem } from '../../components/ui';

export default function PostPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, me } = useAuth();
  const [p, setP] = useState<Post | null>(null);
  const [liked, setLiked] = useState(false);
  const [cs, setCs] = useState<SaidT[]>([]);
  const [text, setText] = useState('');
  const [menu, setMenu] = useState<SaidT | null>(null);
  const [bySlug, setBySlug] = useState<Map<string, Nation>>(new Map());
  const sel = `id, author_id, body, lang, body_en, is_hidden, hidden_reason, created_at, author:members!post_comments_author_id_fkey(${MEMBER_LITE})`;

  const load = useCallback(async () => {
    if (!session) { router.replace('/sign-in'); return; }
    const [{ data }, { data: c }, n] = await Promise.all([
      supabase.from('posts').select(POST_SELECT).eq('id', id).maybeSingle(),
      supabase.from('post_comments').select(sel).eq('post_id', id).order('created_at'),
      nations(),
    ]);
    setP(data ? (await withExtras([data as unknown as Post]))[0] : null);
    setCs((c as unknown as SaidT[]) ?? []);
    setBySlug(n.bySlug);
    setLiked((await fetchMyPostLikes(session.user.id, [id])).has(id));
  }, [id, session]);
  useEffect(() => { load(); }, [load]);

  const send = async () => {
    if (!session || !text.trim()) return;
    const { data, error } = await supabase.from('post_comments').insert({ post_id: id, author_id: session.user.id, body: text.trim() }).select(sel).single();
    if (error) return notice('Not sent', /row-level security/i.test(error.message) ? 'Posting is paused for this account, or the Community Rules have not been accepted yet.' : error.message);
    setText('');
    const r = data as unknown as SaidT;
    setCs((o) => [...o, r]);
    if (r.is_hidden) notice('Not published', `This comment was not published because ${REASON_WORDS[r.hidden_reason ?? ''] ?? 'it broke the Community Rules'}. It counts as a strike.`);
  };

  if (!p) return <Loading />;
  const items: SheetItem[] = [];
  if (menu) {
    if (menu.author_id === session?.user.id) items.push({ label: 'Delete', danger: true, onPress: async () => { await supabase.from('post_comments').delete().eq('id', menu.id); setCs((o) => o.filter((x) => x.id !== menu.id)); } });
    else {
      items.push({ label: 'Report', onPress: () => report('comment', String(menu.id)) });
      if (menu.author) items.push({ label: `Block ${menu.author.display_name}`, danger: true, onPress: () => block(menu.author!.id, menu.author!.display_name) });
      if (me?.is_admin) items.push({ label: 'Hide (admin)', danger: true, onPress: async () => { await supabase.rpc('moderate', { target_kind: 'comment', target_id: String(menu.id), hide: true, reason: 'harmful' }); setCs((o) => o.filter((x) => x.id !== menu.id)); } });
    }
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <FlatList
        data={cs}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ paddingBottom: 16 }}
        ListHeaderComponent={
          <PostCard p={p} full meId={session?.user.id} isAdmin={me?.is_admin} liked={liked} bySlug={bySlug} onGone={() => router.back()}
            onLike={async () => {
              if (needSignIn(!!session)) return;
              setLiked(!liked);
              setP({ ...p, likes: [{ count: Math.max(0, (p.likes?.[0]?.count ?? 0) + (liked ? -1 : 1)) }] });
              await togglePostLike(session!.user.id, p.id, liked);
            }} />
        }
        ListEmptyComponent={<Text style={st.empty}>No comments yet.</Text>}
        renderItem={({ item }) => (
          <View style={st.c}>
            <Pressable onPress={() => item.author && router.push(`/member/${item.author.id}`)}><Avatar m={item.author} size={34} /></Pressable>
            <View style={st.cb}>
              <Text style={st.cw}>{item.author?.display_name ?? 'Co-Designer'} <Text style={st.ct}>{ago(item.created_at)}</Text></Text>
              {item.is_hidden ? <Text style={st.hid}>Not published: {REASON_WORDS[item.hidden_reason ?? ''] ?? 'it broke the Community Rules'}.</Text>
                : <Said body={item.body} body_en={item.body_en} lang={item.lang} style={{ fontSize: 15.5, lineHeight: 21 }} />}
            </View>
            <Pressable onPress={() => setMenu(item)} hitSlop={8}><Ionicons name="ellipsis-vertical" size={15} color={C.muted} /></Pressable>
          </View>
        )}
      />
      <View style={st.bar}>
        <TextInput value={text} onChangeText={setText} placeholder="Add a comment in any language" placeholderTextColor={C.muted} style={st.input} multiline maxLength={1500} />
        <Pressable onPress={send} disabled={!text.trim()} style={[st.send, !text.trim() && { opacity: 0.4 }]}><Ionicons name="arrow-up" size={22} color={C.depth} /></Pressable>
      </View>
      <Sheet open={!!menu} onClose={() => setMenu(null)} title="This comment" items={items} />
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  empty: { fontFamily: F.body, fontSize: 15, color: C.muted, textAlign: 'center', padding: 20 },
  c: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingTop: 14 },
  cb: { flex: 1, backgroundColor: C.paper, borderRadius: 14, padding: 10, borderWidth: 1, borderColor: C.line },
  cw: { fontFamily: F.head, fontSize: 15, color: C.earth, marginBottom: 2 },
  ct: { fontFamily: F.body, fontSize: 12, color: C.muted },
  hid: { fontFamily: F.bodyMed, fontStyle: 'italic', fontSize: 14, color: C.danger },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10, borderTopWidth: 1, borderColor: C.line },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontFamily: F.body, fontSize: 16, color: C.ink },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
});
