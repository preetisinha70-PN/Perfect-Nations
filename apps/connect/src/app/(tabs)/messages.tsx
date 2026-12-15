// Messages: private conversations with connections, one to one or in groups.
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { C, F, ago } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import type { MemberLite } from '../../lib/types';
import { Avatar, Btn, Empty, Loading } from '../../components/ui';

type Conv = { id: string; is_group: boolean; title: string | null; last_message_at: string; conversation_members: { member_id: string; last_read_at: string; member: MemberLite | null }[] };

export default function Messages() {
  const { session } = useAuth();
  const [rows, setRows] = useState<Conv[] | null>(null);
  useFocusEffect(useCallback(() => {
    if (!session) { setRows([]); return; }
    supabase.from('conversations')
      .select('id, is_group, title, last_message_at, conversation_members(member_id, last_read_at, member:members(id, handle, display_name, headline, institution, avatar_path, is_co_designer))')
      .order('last_message_at', { ascending: false }).limit(100)
      .then(({ data }) => setRows((data as unknown as Conv[]) ?? []));
  }, [session]));

  if (!session) return <Empty title="Messages" line="Sign in to talk privately with the people you are connected to." action={<Btn label="Sign in" onPress={() => router.push('/sign-in')} />} />;
  if (!rows) return <Loading />;
  return (
    <FlatList
      data={rows}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={<View style={{ padding: 12 }}><Btn label="New message" onPress={() => router.push('/new-message')} /></View>}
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
});
