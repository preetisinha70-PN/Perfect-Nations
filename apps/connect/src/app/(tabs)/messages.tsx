// Messages: private conversations with connections, one to one or in groups. At the top, the Co-Designers' Circle:
// one private group chat for every Co-Designer (19 Dec 2026), locked for members and absent for visitors.
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { C, F, ago } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import type { MemberLite } from '../../lib/types';
import { Avatar, Btn, Empty, Loading } from '../../components/ui';
import { circleId } from '../../lib/tiers';

type Conv = { id: string; is_group: boolean; title: string | null; kind?: string | null; last_message_at: string; conversation_members: { member_id: string; last_read_at: string; member: MemberLite | null }[] };

export default function Messages() {
  const { session, me } = useAuth();
  const [rows, setRows] = useState<Conv[] | null>(null);
  const [circle, setCircle] = useState<string | null>(null);
  const inner = !!(me?.is_co_designer || me?.is_admin);
  useFocusEffect(useCallback(() => {
    if (session && inner) circleId().then(setCircle); else setCircle(null);
  }, [session, inner]));
  useFocusEffect(useCallback(() => {
    if (!session) { setRows([]); return; }
    supabase.from('conversations')
      .select('id, is_group, title, kind, last_message_at, conversation_members(member_id, last_read_at, member:members(id, handle, display_name, headline, institution, avatar_path, is_co_designer))')
      .order('last_message_at', { ascending: false }).limit(100)
      .then(({ data }) => setRows((data as unknown as Conv[]) ?? []));
  }, [session]));

  if (!session) return <Empty title="Messages" line="Sign in to talk privately with the people you are connected to." action={<Btn label="Sign in" onPress={() => router.push('/sign-in')} />} />;
  if (!rows) return <Loading />;
  const circleRow = rows.find((c) => c.kind === 'co_designers' || c.id === circle);
  const mineC = circleRow?.conversation_members.find((m) => m.member_id === session.user.id);
  const circleUnread = !!(circleRow && mineC && new Date(circleRow.last_message_at) > new Date(mineC.last_read_at));
  const head = (
    <View style={{ padding: 12, gap: 10 }}>
      {inner ? (
        circle ? (
          <Pressable style={st.circle} onPress={() => router.push(`/chat/${circle}`)} accessibilityLabel="Co-Designers' Circle">
            <View style={st.lockGold}><Ionicons name="lock-closed" size={18} color={C.depth} /></View>
            <View style={{ flex: 1 }}>
              <Text style={st.cK}>Private to Co-Designers</Text>
              <Text style={st.cH}>Co-Designers{'\u2019'} Circle</Text>
              <Text style={st.cL} numberOfLines={2}>{circleRow ? `${circleRow.conversation_members.length} members \u00b7 ` : ''}Talk across nations. Each nation{'\u2019'}s own room is on its page.</Text>
            </View>
            {circleUnread ? <View style={st.dot} /> : <Ionicons name="chevron-forward" size={18} color={C.gold} />}
          </Pressable>
        ) : null
      ) : (
        <Pressable style={st.locked} onPress={() => router.push('/co-designer')} accessibilityLabel="Co-Designers' Circle, for Co-Designers">
          <Ionicons name="lock-closed-outline" size={18} color={C.muted} />
          <Text style={st.lockedT}>Co-Designers{'\u2019'} Circle {'\u00b7'} for Co-Designers. Ask to become one {'\u203a'}</Text>
        </Pressable>
      )}
      <Btn label="New message" onPress={() => router.push('/new-message')} />
    </View>
  );
  return (
    <FlatList
      data={rows.filter((c) => c !== circleRow)}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={head}
      ListEmptyComponent={<Empty title="No conversations yet" line="Connect with members, then message them here. Every message is checked and shown in English." />}
      renderItem={({ item }) => {
        const others = item.conversation_members.filter((m) => m.member_id !== session.user.id).map((m) => m.member).filter(Boolean) as MemberLite[];
        const mine = item.conversation_members.find((m) => m.member_id === session.user.id);
        const unread = mine && new Date(item.last_message_at) > new Date(mine.last_read_at);
        const name = item.title || others.map((o) => o.display_name).join(', ') || 'Conversation';
        return (
          <Pressable style={st.row} onPress={() => router.push(`/chat/${item.id}`)}>
            <Avatar m={others[0]} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={[st.name, unread && { color: C.terracotta }]} numberOfLines={1}>{name}</Text>
              <Text style={st.sub} numberOfLines={1}>{item.is_group ? `${others.length + 1} members` : others[0]?.headline ?? ''}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={st.time}>{ago(item.last_message_at)}</Text>
              {unread ? <View style={st.dot} /> : null}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth },
  sub: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
  time: { fontFamily: F.body, fontSize: 12, color: C.muted },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.gold },
  circle: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: C.earth, borderWidth: 1.5, borderColor: C.gold },
  lockGold: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  cK: { fontFamily: F.head, fontSize: 11.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.gold },
  cH: { fontFamily: F.head, fontSize: 20, color: C.ivory },
  cL: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: 'rgba(244,236,216,0.82)' },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  lockedT: { fontFamily: F.bodyMed, fontSize: 14, color: C.muted, flex: 1 },
});
