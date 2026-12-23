// Start a conversation with one connection, or a group with several.
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { myConnections, Conn } from '../lib/people';
import { notice } from '../lib/actions';
import { Avatar, Btn, Empty, Loading } from '../components/ui';

export default function NewMessage() {
  const { session } = useAuth();
  const [list, setList] = useState<Conn[] | null>(null);
  const [pick, setPick] = useState<Set<string>>(new Set());
  const [title, setTitle] = useState('');
  useEffect(() => { if (session) myConnections(session.user.id).then((c) => setList(c.filter((x) => x.status === 'accepted'))); }, [session]);

  const start = async (ids: string[]) => {
    const { data, error } = await supabase.rpc('start_conversation', { member_ids: ids, title: ids.length > 1 ? title : null });
    if (error) return notice('Could not start the conversation', error.message);
    router.replace(`/chat/${data}`);
  };
  if (!list) return <Loading />;
  if (!list.length) return <Empty title="No connections yet" line="Messages are open between connected members. Find people in the Design Studio and on nation pages, then tap Connect." />;
  return (
    <FlatList
      data={list}
      keyExtractor={(c) => c.other.id}
      ListHeaderComponent={pick.size > 1 ? (
        <View style={{ padding: 12, gap: 8 }}>
          <TextInput value={title} onChangeText={setTitle} placeholder="Name the group (optional)" placeholderTextColor={C.muted} style={st.input} maxLength={80} />
          <Btn label={`Start a group of ${pick.size + 1}`} onPress={() => start([...pick])} />
        </View>
      ) : <Text style={st.tip}>Tap a name to message. Tick several to start a group.</Text>}
      renderItem={({ item }) => {
        const on = pick.has(item.other.id);
        return (
          <Pressable style={st.row} onPress={() => (pick.size ? null : start([item.other.id]))}>
            <Avatar m={item.other} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{item.other.display_name}</Text>
              <Text style={st.sub} numberOfLines={1}>{item.other.headline ?? ''}</Text>
            </View>
            <Pressable hitSlop={10} onPress={() => setPick((o) => { const n = new Set(o); on ? n.delete(item.other.id) : n.add(item.other.id); return n; })}>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? C.goldDeep : C.muted} />
            </Pressable>
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  tip: { fontFamily: F.body, fontSize: 14, color: C.muted, padding: 14 },
  input: { minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 16, fontFamily: F.body, fontSize: 16, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1, borderColor: C.line },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth },
  sub: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
