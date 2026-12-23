// Members: everyone in the Community. Search by name, institution or country, filter by field, and connect.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, NO_OUTLINE } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/lang';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { acceptFrom, askToConnect, connStates, FIELDS, isNew, listMembers } from '../lib/members';
import type { ConnState, MemberRow } from '../lib/members';
import { PeopleStrip } from '../components/PeopleStrip';
import { Avatar, Btn, Empty, Loading } from '../components/ui';

const PAGE = 30;

export default function People() {
  const t = useT();
  const { session, me, ready } = useAuth();
  const [q, setQ] = useState('');
  const [field, setField] = useState(0);
  const [rows, setRows] = useState<MemberRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [states, setStates] = useState<Map<string, ConnState> | null>(null);
  const more = useRef({ busy: false, end: false });
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!session) return;
    const n = ++seq.current;
    const r = await listMembers(session.user.id, q, FIELDS[field][1], 0, PAGE);
    if (n !== seq.current) return;
    more.current = { busy: false, end: r.rows.length < PAGE };
    setRows(r.rows); setTotal(r.total);
  }, [session, q, field]);
  useEffect(() => { const h = setTimeout(load, q ? 300 : 0); return () => clearTimeout(h); }, [load, q]);
  // The buttons wait for your connections, so a member you are connected to never flashes Connect before Message
  // (19 Dec 2026, her words: "for a moment flashes ... and then becomes okay").
  useFocusEffect(useCallback(() => { if (session) connStates(session.user.id).then(setStates).catch(() => setStates(new Map())); }, [session]));

  const loadMore = async () => {
    if (!session || !rows || more.current.busy || more.current.end) return;
    more.current.busy = true;
    const r = await listMembers(session.user.id, q, FIELDS[field][1], rows.length, PAGE);
    more.current = { busy: false, end: r.rows.length < PAGE };
    setRows((o) => [...(o ?? []), ...r.rows]);
  };

  if (!ready) return <Loading />; // sign-in still being read: no Join screen flash for members
  if (!session) {
    return <Empty title={t('Meet the Co-Designers')} line={t('Join Perfect Nations, free, to connect with officials, bankers and students in 195 nations.')}
      action={<Btn label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} />} />;
  }
  const set = (id: string, s: ConnState) => setStates((o) => new Map(o ?? []).set(id, s));
  const message = async (id: string) => {
    const { data, error } = await supabase.rpc('start_conversation', { member_ids: [id] });
    if (error) return notice('Could not open a conversation', error.message);
    router.push(`/chat/${data}`);
  };
  const action = (m: MemberRow) => {
    if (!states) return null;
    const s = states.get(m.id);
    if (s === 'accepted') return <Btn small kind="line" label={t('Message')} onPress={() => message(m.id)} />;
    if (s === 'sent') return <Text style={st.asked}>{t('Asked')}</Text>;
    if (s === 'in') return <Btn small label={t('Accept')} onPress={async () => { set(m.id, 'accepted'); await acceptFrom(session.user.id, m.id); }} />;
    return <Btn small kind="line" label={t('Connect')} onPress={async () => { set(m.id, 'sent'); const { error } = await askToConnect(session.user.id, m.id); if (error) notice('Could not send the request', error.message); }} />;
  };
  const browsing = !q && field === 0;
  const thin = me && !me.role_kind && !me.headline && !me.institution;

  return (
    <FlatList
      data={rows ?? []}
      keyExtractor={(m) => m.id}
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 28 }}
      ListHeaderComponent={
        <View>
          <View style={st.search}>
            <Ionicons name="search" size={18} color={C.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder={t('Search Co-Designers: a name, an institution, a city, a country')} placeholderTextColor={C.muted}
              style={[st.input, NO_OUTLINE]} autoCorrect={false} returnKeyType="search" />
            {q ? <Pressable onPress={() => setQ('')} hitSlop={8}><Ionicons name="close-circle" size={18} color={C.muted} /></Pressable> : null}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips} keyboardShouldPersistTaps="handled">
            {FIELDS.map(([label], i) => (
              <Pressable key={label} onPress={() => setField(i)} style={[st.chip, field === i && st.chipOn]}>
                <Text style={[st.chipT, field === i && st.chipTOn]}>{t(label)}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {thin ? (
            <Pressable style={st.nudge} onPress={() => router.push('/edit-profile')}>
              <Ionicons name="id-card-outline" size={22} color={C.goldDeep} />
              <View style={{ flex: 1 }}>
                <Text style={st.nudgeH}>{t('Tell Co-Designers what you do')}</Text>
                <Text style={st.nudgeL}>{t('Add your field, institution and country, so Co-Designers can find you.')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.goldDeep} />
            </Pressable>
          ) : null}
          {browsing ? <PeopleStrip seeAll={false} /> : null}
          <Text style={st.count}>{rows === null ? ' ' : browsing ? t('All Co-Designers · {n}', { n: total }) : t('{n} found', { n: total })}</Text>
        </View>
      }
      ListEmptyComponent={rows === null ? <Loading /> : (
        <Empty title={browsing ? t('You are the first Co-Designer here') : t('No Co-Designers match')}
          line={browsing ? t('Invite colleagues to join the Design Studio.') : t('Try another name, institution or country, or another field.')} />
      )}
      renderItem={({ item: m }) => (
        <View style={st.row}>
          <Pressable style={st.rowL} onPress={() => router.push(`/member/${m.id}`)}>
            <Avatar m={m} size={48} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={st.name} numberOfLines={1}>{m.display_name}</Text>
                {isNew(m.created_at) ? <Text style={st.new}>{t('New Co-Designer')}</Text> : null}
              </View>
              {m.headline || m.institution ? <Text style={st.sub} numberOfLines={1}>{[m.headline, m.institution].filter(Boolean).join(' · ')}</Text> : null}
              {m.city || m.country || m.role_kind ? <Text style={st.meta} numberOfLines={1}>{[[m.city, m.country].filter(Boolean).join(', ') || null, m.role_kind ? t(m.role_kind.charAt(0).toUpperCase() + m.role_kind.slice(1)) : null].filter(Boolean).join(' · ')}</Text> : null}
            </View>
          </Pressable>
          {action(m)}
        </View>
      )}
    />
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, marginBottom: 8, paddingHorizontal: 12, height: 46, borderRadius: 23, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  input: { flex: 1, fontFamily: F.body, fontSize: 16, color: C.earth, paddingVertical: 0 },
  chips: { gap: 8, paddingHorizontal: 12, paddingBottom: 10 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  chipOn: { backgroundColor: C.earth, borderColor: C.earth },
  chipT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  chipTOn: { color: C.ivory },
  nudge: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, marginBottom: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.gold, backgroundColor: '#FBF3DC' },
  nudgeH: { fontFamily: F.head, fontSize: 16.5, color: C.earth },
  nudgeL: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
  count: { fontFamily: F.headSemi, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: '#8A3A22', paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderColor: C.line },
  rowL: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth, flexShrink: 1 },
  new: { fontFamily: F.bodySemi, fontSize: 11.5, color: C.goldDeep, backgroundColor: '#FBF3DC', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8, overflow: 'hidden' },
  sub: { fontFamily: F.body, fontSize: 14, color: C.earth, marginTop: 1 },
  meta: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 1 },
  asked: { fontFamily: F.bodySemi, fontSize: 14, color: C.muted, paddingHorizontal: 8 },
});
