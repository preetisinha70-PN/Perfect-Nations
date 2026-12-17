// A hashtag: every Community post, question and poll that carries it, newest first.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { fetchPosts, nations } from '../../lib/data';
import type { Nation, Post } from '../../lib/types';
import { PostCard } from '../../components/PostCard';
import { Btn, Empty, Loading } from '../../components/ui';

export default function Tag() {
  const { tag } = useLocalSearchParams<{ tag: string }>();
  const word = String(tag ?? '').toLowerCase();
  const { session, me } = useAuth();
  const [rows, setRows] = useState<Post[] | null>(null);
  const [bySlug, setBySlug] = useState<Map<string, Nation> | undefined>();
  const [end, setEnd] = useState(false);
  const load = useCallback(async () => {
    if (!session) { router.replace('/sign-in'); return; }
    const [ps, n] = await Promise.all([fetchPosts({ tag: word, size: 30 }), nations()]);
    setBySlug(n.bySlug);
    setRows(ps);
    setEnd(ps.length < 30);
  }, [session, word]);
  useEffect(() => { load(); }, [load]);
  const more = async () => {
    if (!rows?.length || end) return;
    const ps = await fetchPosts({ tag: word, size: 30, before: rows[rows.length - 1].created_at });
    if (ps.length < 30) setEnd(true);
    setRows((o) => [...(o ?? []), ...ps.filter((p) => !(o ?? []).some((x) => x.id === p.id))]);
  };
  return (
    <>
      <Stack.Screen options={{ title: `#${word}` }} />
      {!rows ? <Loading /> : (
        <FlatList
          data={rows}
          keyExtractor={(p) => p.id}
          onEndReached={more}
          onEndReachedThreshold={0.6}
          contentContainerStyle={{ paddingBottom: 28 }}
          ListHeaderComponent={
            <View style={st.head}>
              <Text style={st.h}>#{word}</Text>
              <Text style={st.l}>{rows.length ? `${rows.length}${end ? '' : '+'} ${rows.length === 1 ? 'post' : 'posts'} with this hashtag` : ''}</Text>
              <Btn small label={`Write a post with #${word}`} onPress={() => router.push('/compose')} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
            </View>
          }
          ListEmptyComponent={<Empty title="No posts yet" line={`Be the first to write about #${word}.`} />}
          renderItem={({ item }) => <PostCard p={item} meId={session?.user.id} isAdmin={me?.is_admin} bySlug={bySlug} onGone={() => setRows((o) => (o ?? []).filter((x) => x.id !== item.id))} />}
        />
      )}
    </>
  );
}

const st = StyleSheet.create({
  head: { padding: 16, paddingBottom: 4, backgroundColor: C.ivory },
  h: { fontFamily: F.head, fontSize: 32, color: C.earth },
  l: { fontFamily: F.body, fontSize: 14.5, color: C.muted },
});
