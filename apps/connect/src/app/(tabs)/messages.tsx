// Messages: private conversations with connections, and private rooms any member can open (22 Dec 2026), with the
// invitations waiting for an answer at the top. The Co-Designers' Circle of 19 Dec 2026 is hidden, not deleted.
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { C, F, ago } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import type { MemberLite } from '../../lib/types';
import { Avatar, Btn, Empty, Loading } from '../../components/ui';
import { useT } from '../../lib/lang';
import { notice } from '../../lib/actions';
import { answerInvite, chatNames, myRoomInvites } from '../../lib/rooms';
import type { RoomInvite } from '../../lib/rooms';

type Conv = { id: string; is_group: boolean; title: string | null; kind?: string | null; last_message_at: string; conversation_members: { member_id: string; last_read_at: string; member: MemberLite | null }[] };

export default function Messages() {
  const t = useT();
  const { session } = useAuth();
  const [rows, setRows] = useState<Conv[] | null>(null);
  const [asks, setAsks] = useState<RoomInvite[]>([]);
  useFocusEffect(useCallback(() => {
    if (session) myRoomInvites().then(setAsks); else setAsks([]);
  }, [session]));
  useFocusEffect(useCallback(() => {
    if (!session) { setRows([]); return; }
    supabase.from('conversations')
      .select('id, is_group, title, kind, last_message_at, conversation_members(member_id, last_read_at, member:members(id, handle, display_name, headline, institution, avatar_path, is_principal))')
      .order('last_message_at', { ascending: false }).limit(100)
      .then(({ data }) => setRows((data as unknown as Conv[]) ?? []));
  }, [session]));

  if (!session) return <Empty title="Messages" line="Sign in to talk privately with the people you are connected to." action={<Btn label="Sign in" onPress={() => router.push('/sign-in')} />} />;
  if (!rows) return <Loading />;
  const answer = async (i: RoomInvite, yes: boolean) => {
    setAsks((o) => o.filter((x) => x.conversation_id !== i.conversation_id));
    const { data, error } = await answerInvite(i.conversation_id, yes);
    if (error) { notice(t('Not saved'), error.message); myRoomInvites().then(setAsks); return; }
    if (yes && data === 'accepted') router.push(`/chat/${i.conversation_id}`);
    else if (yes) notice(t('This invitation is no longer open'));
  };
  const head = (
    <View style={{ padding: 12, gap: 10 }}>
      {asks.map((i) => (
        <View key={i.conversation_id} style={st.ask}>
          <Text style={st.aK}>{t('Invitation to a private room')}</Text>
          <Text style={st.aH}>{i.title}</Text>
          <Text style={st.aL}>{t('From {x}', { x: i.inviter ?? t('A Co-Designer') })} · {i.members === 1 ? t('1 Co-Designer') : t('{n} Co-Designers', { n: i.members })}</Text>
          {i.purpose ? <Text style={st.aL}>{i.purpose}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <Btn small label={t('Accept')} onPress={() => answer(i, true)} />
            <Btn small kind="gline" label={t('Decline')} onPress={() => answer(i, false)} />
          </View>
        </View>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Btn label={t('New private room')} onPress={() => router.push('/new-room')} style={{ flexGrow: 1 }} />
        <Btn kind="line" label={t('New message')} onPress={() => router.push('/new-message')} style={{ flexGrow: 1 }} />
      </View>
    </View>
  );
  return (
    <FlatList
      data={rows.filter((c) => c.kind !== 'co_designers')}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={head}
      ListEmptyComponent={<Empty title={t('No conversations yet')} line={t('Connect with Co-Designers, then message them here or invite them to a private room.')} />}
      renderItem={({ item }) => {
        const others = item.conversation_members.filter((m) => m.member_id !== session.user.id).map((m) => m.member).filter(Boolean) as MemberLite[];
        const mine = item.conversation_members.find((m) => m.member_id === session.user.id);
        const unread = mine && new Date(item.last_message_at) > new Date(mine.last_read_at);
        const name = item.title || others.map((o) => o.display_name).join(', ') || 'Conversation';
        return (
          <Pressable style={st.row} onPress={() => { chatNames.set(item.id, name); router.push(`/chat/${item.id}`); }}>
            {item.kind === 'private_room' ? <View style={st.lock}><Ionicons name="lock-closed" size={20} color={C.gold} /></View> : <Avatar m={others[0]} size={46} />}
            <View style={{ flex: 1 }}>
              <Text style={[st.name, unread && { color: C.terracotta }]} numberOfLines={1}>{name}</Text>
              <Text style={st.sub} numberOfLines={1}>{item.kind === 'private_room' ? `${t('Private room')} · ${others.length ? t('{n} Co-Designers', { n: others.length + 1 }) : t('1 Co-Designer')}` : item.is_group ? t('{n} Co-Designers', { n: others.length + 1 }) : others[0]?.headline ?? ''}</Text>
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
  lock: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.earth, alignItems: 'center', justifyContent: 'center' },
  ask: { padding: 14, borderRadius: 16, backgroundColor: C.earth, borderWidth: 1.5, borderColor: C.gold },
  aK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.2, textTransform: 'uppercase', color: C.gold },
  aH: { fontFamily: F.head, fontSize: 21, lineHeight: 25, color: C.ivory, marginTop: 2 },
  aL: { fontFamily: F.body, fontSize: 14.5, lineHeight: 19, color: 'rgba(244,236,216,0.88)', marginTop: 2 },
});
