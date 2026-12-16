// A member's post, with likes, comments and the menu to report, block or delete.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, ago } from '../lib/theme';
import type { Nation, Post } from '../lib/types';
import { Avatar, Chip, Sheet, SheetItem } from './ui';
import { Said } from './Said';
import { block, report } from '../lib/actions';
import { supabase } from '../lib/supabase';
import { PostPhotos, visiblePhotos } from './Photos';

type Props = { p: Post; meId?: string; isAdmin?: boolean; liked?: boolean; onLike?: () => void; bySlug?: Map<string, Nation>; onGone?: () => void; full?: boolean };

export function PostCard({ p, meId, isAdmin, liked, onLike, bySlug, onGone, full }: Props) {
  const [menu, setMenu] = useState(false);
  const a = p.author;
  const likes = p.likes?.[0]?.count ?? 0;
  const comments = p.comments?.[0]?.count ?? 0;
  const mine = meId === p.author_id;
  const photos = visiblePhotos(p.photos, mine);
  const items: SheetItem[] = [];
  if (mine) items.push({ label: 'Delete this post', danger: true, onPress: async () => {
    const files = (p.photos ?? []).map((x) => x.path);
    if (files.length) await supabase.storage.from('post-photos').remove(files);
    await supabase.from('posts').delete().eq('id', p.id);
    onGone?.();
  } });
  if (!mine) {
    items.push({ label: 'Report this post', onPress: () => report('post', p.id) });
    if (a) items.push({ label: `Block ${a.display_name}`, danger: true, onPress: () => block(a.id, a.display_name) });
  }
  if (isAdmin && !mine) items.push({ label: 'Hide this post (admin)', danger: true, onPress: async () => { await supabase.rpc('moderate', { target_kind: 'post', target_id: p.id, hide: true, reason: 'harmful' }); onGone?.(); } });
  const nation = p.nation_slug ? bySlug?.get(p.nation_slug) : undefined;
  return (
    <View style={st.card}>
      <View style={st.head}>
        <Pressable onPress={() => a && router.push(`/member/${a.id}`)} style={st.who}>
          <Avatar m={a} size={42} />
          <View style={{ flex: 1 }}>
            <Text style={st.name} numberOfLines={1}>{a?.display_name ?? 'Member'}{a?.is_co_designer ? '  ✦' : ''}</Text>
            <Text style={st.line} numberOfLines={1}>{[a?.headline, a?.institution].filter(Boolean).join(' · ') || `@${a?.handle ?? ''}`} {'·'} {ago(p.created_at)}</Text>
          </View>
        </Pressable>
        <Pressable onPress={() => setMenu(true)} hitSlop={10}><Ionicons name="ellipsis-horizontal" size={20} color={C.muted} /></Pressable>
      </View>
      <Pressable onPress={() => !full && router.push(`/post/${p.id}`)} disabled={full}>
        {p.body ? <Said body={p.body} body_en={p.body_en} lang={p.lang} lines={full ? undefined : 8} style={{ paddingHorizontal: 14, paddingTop: 10 }} /> : null}
      </Pressable>
      <PostPhotos photos={photos} />
      {nation || p.wire_id ? (
        <View style={st.tags}>
          {nation ? <Chip label={nation.name} onPress={() => router.push(`/nation/${nation.slug}`)} /> : null}
          {p.wire_id ? <Chip label="On a deal" tone="gold" onPress={() => router.push(`/deal/${p.wire_id}`)} /> : null}
        </View>
      ) : null}
      <View style={st.bar}>
        <Pressable style={st.act} onPress={onLike} hitSlop={8}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={21} color={liked ? C.terracotta : C.earth} />
          <Text style={st.actT}>{likes || 'Like'}</Text>
        </Pressable>
        <Pressable style={st.act} onPress={() => router.push(`/post/${p.id}`)} hitSlop={8}>
          <Ionicons name="chatbubble-outline" size={19} color={C.earth} />
          <Text style={st.actT}>{comments || 'Comment'}</Text>
        </Pressable>
      </View>
      <Sheet open={menu} onClose={() => setMenu(false)} title="This post" items={items} />
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: 18, marginHorizontal: 12, marginTop: 12, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 12 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth },
  line: { fontFamily: F.body, fontSize: 13, color: C.muted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingTop: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 14, paddingVertical: 11, marginTop: 10, borderTopWidth: 1, borderColor: C.line },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
});
