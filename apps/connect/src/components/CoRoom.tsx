// A nation's Co-Designers' room: the Co-Designers who follow the nation, and posts written for Co-Designers only, where
// officials, bankers and designers speak in private. Members see what the room is and how to join it; visitors see Join.
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/lang';
import { fetchPosts } from '../lib/data';
import type { Nation, Post } from '../lib/types';
import { nationCoDesigners } from '../lib/tiers';
import type { NationCoDesigner } from '../lib/tiers';
import { PostCard } from './PostCard';
import { Badges } from './Badges';
import { Avatar, Btn } from './ui';

export function CoRoom({ slug, name, bySlug }: { slug: string; name: string; bySlug?: Map<string, Nation> }) {
  const t = useT();
  const { session, me } = useAuth();
  const inside = !!(me?.is_co_designer || me?.is_admin);
  const [people, setPeople] = useState<NationCoDesigner[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  useFocusEffect(useCallback(() => {
    if (!session) return;
    nationCoDesigners(slug).then(setPeople);
    if (inside) fetchPosts({ nation: slug, audience: 'co_designers', size: 10 }).then(setPosts);
  }, [session, slug, inside]));

  return (
    <View style={st.wrap}>
      <View style={st.head}>
        <Ionicons name="ribbon" size={20} color={C.gold} />
        <Text style={st.h}>{t('The Co-Designers’ room of Perfect {x}', { x: name })}</Text>
      </View>
      <Text style={st.lead}>{t('Officials, bankers and designers of Perfect {x}, in private.', { x: name })}</Text>

      {people.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 4 }}>
          {people.map((p) => (
            <Pressable key={p.id} onPress={() => router.push(`/member/${p.id}`)} style={st.person}>
              <Avatar m={{ display_name: p.display_name, is_co_designer: true, avatar_path: p.avatar_path }} size={48} />
              <Text style={st.pName} numberOfLines={2}>{p.display_name}</Text>
              <Badges m={{ is_co_designer: false, is_verified_official: p.is_verified_official }} />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {!session ? (
        <Btn small label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} style={{ alignSelf: 'flex-start' }} />
      ) : !inside ? (
        <Pressable style={st.lock} onPress={() => router.push('/co-designer')}>
          <Ionicons name="lock-closed" size={18} color={C.gold} />
          <Text style={st.lockT}>{t('For Co-Designers. Ask to become one ›')}</Text>
        </Pressable>
      ) : (
        <View style={{ gap: 8 }}>
          <Btn small kind="gold" label={t('Write to the Co-Designers of Perfect {x}', { x: name })}
            onPress={() => router.push(`/compose?nation=${slug}&audience=co_designers`)} style={{ alignSelf: 'flex-start' }} />
          {posts.length ? posts.map((p) => (
            <PostCard key={p.id} p={p} meId={session.user.id} isAdmin={me?.is_admin} bySlug={bySlug} onGone={() => setPosts((o) => o.filter((x) => x.id !== p.id))} />
          )) : <Text style={st.none}>{t('The room is quiet. Open the conversation for Perfect {x}.', { x: name })}</Text>}
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { marginTop: 22, padding: 14, gap: 10, backgroundColor: C.earth },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  h: { flex: 1, fontFamily: F.head, fontSize: 22, color: C.gold },
  lead: { fontFamily: F.body, fontSize: 14.5, color: 'rgba(244,236,216,0.88)' },
  person: { width: 84, alignItems: 'center', gap: 4 },
  pName: { fontFamily: F.bodySemi, fontSize: 12.5, lineHeight: 15, color: C.ivory, textAlign: 'center' },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(227,194,88,0.6)' },
  lockT: { fontFamily: F.bodySemi, fontSize: 15, color: C.gold, flex: 1 },
  none: { fontFamily: F.body, fontSize: 14.5, color: 'rgba(244,236,216,0.8)' },
});
