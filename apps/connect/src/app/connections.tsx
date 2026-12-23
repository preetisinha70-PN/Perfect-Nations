// Connections and requests.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { myConnections, Conn } from '../lib/people';
import { Avatar, Btn, Empty, Kicker, Loading } from '../components/ui';

export default function Connections() {
  const { session } = useAuth();
  const [rows, setRows] = useState<Conn[] | null>(null);
  const load = useCallback(() => { if (session) myConnections(session.user.id).then(setRows); }, [session]);
  useEffect(load, [load]);
  if (!rows || !session) return <Loading />;
  const incoming = rows.filter((c) => c.status === 'pending' && c.addressee === session.user.id);
  const sent = rows.filter((c) => c.status === 'pending' && c.requester === session.user.id);
  const accepted = rows.filter((c) => c.status === 'accepted');
  const data = [
    ...(incoming.length ? [{ h: 'Asking to connect' }, ...incoming.map((c) => ({ c, k: 'in' }))] : []),
    ...(accepted.length ? [{ h: `Connections (${accepted.length})` }, ...accepted.map((c) => ({ c, k: 'ok' }))] : []),
    ...(sent.length ? [{ h: 'Requests sent' }, ...sent.map((c) => ({ c, k: 'sent' }))] : []),
  ] as ({ h: string } | { c: Conn; k: string })[];
  return (
    <FlatList
      data={data}
      keyExtractor={(x, i) => ('h' in x ? 'h' + i : x.c.other.id)}
      ListEmptyComponent={<Empty title="No connections yet" line="Find Co-Designers by name, institution or country, and tap Connect." action={<Btn label="Find Co-Designers" onPress={() => router.push('/people')} />} />}
      renderItem={({ item }) => {
        if ('h' in item) return <Kicker style={{ paddingHorizontal: 14, paddingTop: 18, paddingBottom: 6 }}>{item.h}</Kicker>;
        const { c, k } = item;
        return (
          <Pressable style={st.row} onPress={() => router.push(`/member/${c.other.id}`)}>
            <Avatar m={c.other} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{c.other.display_name}</Text>
              <Text style={st.sub} numberOfLines={1}>{[c.other.headline, c.other.institution].filter(Boolean).join(' · ')}</Text>
            </View>
            {k === 'in' ? (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Btn small label="Accept" onPress={async () => { await supabase.from('connections').update({ status: 'accepted', responded_at: new Date().toISOString() }).eq('requester', c.requester).eq('addressee', session.user.id); load(); }} />
                <Btn small kind="line" label="Ignore" onPress={async () => { await supabase.from('connections').delete().eq('requester', c.requester).eq('addressee', session.user.id); load(); }} />
              </View>
            ) : null}
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderColor: C.line },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth },
  sub: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
