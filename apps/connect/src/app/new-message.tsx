// Start a conversation with one connection. Several people talk in a private room (22 Dec 2026).
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { myConnections, Conn } from '../lib/people';
import { notice } from '../lib/actions';
import { chatNames } from '../lib/rooms';
import { Avatar, Btn, Empty, Loading } from '../components/ui';

export default function NewMessage() {
  const { session } = useAuth();
  const [list, setList] = useState<Conn[] | null>(null);
  useEffect(() => { if (session) myConnections(session.user.id).then((c) => setList(c.filter((x) => x.status === 'accepted'))); }, [session]);

  const start = async (ids: string[], name: string) => {
    const { data, error } = await supabase.rpc('start_conversation', { member_ids: ids, title: null });
    if (error) return notice('Could not start the conversation', error.message);
    chatNames.set(String(data), name);
    router.replace(`/chat/${data}`);
  };
  if (!list) return <Loading />;
  if (!list.length) return <Empty title="No connections yet" line="Messages are open between connected Co-Designers. Find people in the Design Studio and on nation pages, then tap Connect." />;
  return (
    <FlatList
      data={list}
      keyExtractor={(c) => c.other.id}
      ListHeaderComponent={
        <View style={{ padding: 14, gap: 10 }}>
          <Pressable style={st.room} onPress={() => router.replace('/new-room')}>
            <Ionicons name="lock-closed" size={18} color={C.gold} />
            <Text style={st.roomT}>Several people? Create a private group</Text>
            <Ionicons name="chevron-forward" size={18} color={C.gold} />
          </Pressable>
          <Text style={st.tip}>Tap a name to message.</Text>
        </View>
      }
      renderItem={({ item }) => {
        return (
          <Pressable style={st.row} onPress={() => start([item.other.id], item.other.display_name)}>
            <Avatar m={item.other} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{item.other.display_name}</Text>
              <Text style={st.sub} numberOfLines={1}>{item.other.headline ?? ''}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  tip: { fontFamily: F.body, fontSize: 14, color: C.muted },
  room: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.earth },
  roomT: { flex: 1, fontFamily: F.bodySemi, fontSize: 15.5, color: C.ivory },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1, borderColor: C.line },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth },
  sub: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
