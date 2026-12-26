// A new private room, or (with ?room=) more people for one you run. Only your connections can be invited, and each one
// accepts or declines.
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/lang';
import { supabase } from '../lib/supabase';
import { nations } from '../lib/data';
import { myConnections, Conn } from '../lib/people';
import { createRoom, inviteToRoom, pendingInvites } from '../lib/rooms';
import { notice } from '../lib/actions';
import { Avatar, Btn, Empty, Loading } from '../components/ui';

export default function NewRoom() {
  const { room } = useLocalSearchParams<{ room?: string }>();
  const t = useT();
  const nav = useNavigation();
  const { ready, session } = useAuth();
  const [list, setList] = useState<Conn[] | null>(null);
  const [pick, setPick] = useState<Set<string>>(new Set());
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [nation, setNation] = useState('');
  const [all, setAll] = useState<{ slug: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (room) nav.setOptions({ title: t('Invite to the group') }); else nations().then((n) => setAll(n.list.map((x) => ({ slug: x.slug, name: x.name })))); }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!session) return;
    (async () => {
      const mine = (await myConnections(session.user.id)).filter((x) => x.status === 'accepted');
      if (!room) return setList(mine);
      const [{ data }, wait] = await Promise.all([supabase.from('conversation_members').select('member_id').eq('conversation_id', room), pendingInvites(room)]);
      const there = new Set([...((data as { member_id: string }[] | null) ?? []), ...wait].map((x) => x.member_id));
      setList(mine.filter((x) => !there.has(x.other.id)));
    })();
  }, [session, room]);
  const q = nation.trim().toLowerCase();
  const exact = useMemo(() => all.find((n) => n.name.toLowerCase() === q), [all, q]);
  const hints = q && !exact ? all.filter((n) => n.name.toLowerCase().includes(q)).slice(0, 5) : [];

  if (ready && !session) return <Empty title={t('Private groups')} line={t('Join Perfect Nations to open a private group.')} action={<Btn label={t('Join Perfect Nations')} onPress={() => router.replace('/sign-in')} />} />;
  if (!list) return <Loading />;
  const go = async () => {
    setBusy(true);
    const { data, error } = room ? await inviteToRoom(room, [...pick]) : await createRoom(name.trim(), [...pick], purpose.trim(), exact?.slug ?? null);
    setBusy(false);
    if (error) return notice(t(room ? 'Not sent' : 'The group did not open'), error.message);
    if (room) router.back(); else router.replace(`/chat/${data}`);
  };
  const ok = pick.size > 0 && (!!room || (name.trim().length >= 3 && (!q || !!exact)));
  return (
    <FlatList
      data={list}
      keyExtractor={(c) => c.other.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 30 }}
      ListHeaderComponent={
        <View style={{ padding: 14, gap: 10 }}>
          {!room ? (
            <>
              <Text style={st.lead}>{t('Only the people you invite can see this group or know that it exists. Each one accepts or declines.')}</Text>
              <TextInput value={name} onChangeText={setName} placeholder={t('Name the group')} placeholderTextColor={C.muted} style={st.input} maxLength={80} />
              <TextInput value={purpose} onChangeText={setPurpose} placeholder={t('What it is for (optional)')} placeholderTextColor={C.muted} style={st.input} maxLength={160} />
              <TextInput value={nation} onChangeText={setNation} placeholder={t('Nation (optional)')} placeholderTextColor={C.muted} style={[st.input, exact && { borderColor: C.gold }]} maxLength={60} />
              {hints.length ? <View style={st.hints}>{hints.map((h) => <Pressable key={h.slug} onPress={() => setNation(h.name)} style={st.hint}><Text style={st.hintT}>{h.name}</Text></Pressable>)}</View>
                : q && !exact ? <Text style={st.tip}>{t('Choose the nation from the list as it appears.')}</Text> : null}
            </>
          ) : <Text style={st.lead}>{t('People who join can read what was written before.')}</Text>}
          <Text style={st.label}>{t('Invite your connections')}{pick.size ? ` · ${pick.size}` : ''}</Text>
        </View>
      }
      ListEmptyComponent={<Empty title={t(room ? 'No one left to invite' : 'No connections yet')} line={t('Find people in the Design Studio, tap Connect, then invite them here.')} action={<Btn label={t('Find Co-Designers')} onPress={() => router.replace('/people')} />} />}
      ListFooterComponent={list.length ? <Btn label={busy ? t('One moment…') : t(room ? 'Send the invitations' : 'Create the group')} onPress={go} disabled={!ok || busy} style={{ margin: 14 }} /> : undefined}
      renderItem={({ item }) => {
        const on = pick.has(item.other.id);
        return (
          <Pressable style={st.row} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={item.other.display_name}
            onPress={() => setPick((o) => { const n = new Set(o); if (on) n.delete(item.other.id); else n.add(item.other.id); return n; })}>
            <Avatar m={item.other} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{item.other.display_name}</Text>
              <Text style={st.sub} numberOfLines={1}>{[item.other.headline, item.other.institution].filter(Boolean).join(' · ')}</Text>
            </View>
            <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? C.goldDeep : C.muted} />
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  lead: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink },
  label: { fontFamily: F.head, fontSize: 18, color: C.earth, marginTop: 4 },
  tip: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
  input: { minHeight: 46, borderRadius: 23, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 16, fontFamily: F.body, fontSize: 16, color: C.ink },
  hints: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hint: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: C.earth, backgroundColor: C.paper },
  hintT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: 1, borderColor: C.line },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth },
  sub: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
