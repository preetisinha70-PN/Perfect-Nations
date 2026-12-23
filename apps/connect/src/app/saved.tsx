// Saved posts: the posts, questions and polls a member kept for later (Save this post, in each post's menu).
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { C } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { fetchSaved, nations } from '../lib/data';
import type { Nation, Post } from '../lib/types';
import { PostCard } from '../components/PostCard';
import { Btn, Empty, Loading } from '../components/ui';

export default function Saved() {
  const { session, me } = useAuth();
  const [rows, setRows] = useState<Post[] | null>(null);
  const [bySlug, setBySlug] = useState<Map<string, Nation> | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    if (!session) { router.replace('/sign-in'); return; }
    const [ps, n] = await Promise.all([fetchSaved(), nations()]);
    setBySlug(n.bySlug);
    setRows(ps);
  }, [session]);
  useEffect(() => { load(); }, [load]);
  if (!rows) return <Loading />;
  return (
    <FlatList
      data={rows}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.earth} />}
      ListEmptyComponent={<Empty title="Nothing saved yet" line="Tap the three dots on any post, question or poll, then Save this post, to keep it here." action={<Btn label="Open the Design Studio" onPress={() => router.navigate('/community')} />} />}
      renderItem={({ item }) => (
        <PostCard p={item} meId={session?.user.id} isAdmin={me?.is_admin} bySlug={bySlug} onGone={() => setRows((o) => (o ?? []).filter((x) => x.id !== item.id))} />
      )}
    />
  );
}
