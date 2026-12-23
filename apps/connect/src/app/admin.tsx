// Moderation, for admins: open reports, with hide or dismiss.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { C, F, ago } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Btn, Empty, Kicker, Loading } from '../components/ui';

type Rep = { id: number; target_kind: string; target_id: string; reason: string; details: string | null; created_at: string; status: string };
const TABLE: Record<string, string> = { post: 'posts', comment: 'post_comments', room_message: 'room_messages', message: 'messages' };

export default function Admin() {
  const { me } = useAuth();
  const [rows, setRows] = useState<(Rep & { text?: string })[] | null>(null);
  const load = useCallback(async () => {
    const { data } = await supabase.from('reports').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(100);
    const reps = (data as Rep[]) ?? [];
    const withText = await Promise.all(reps.map(async (r) => {
      const t = TABLE[r.target_kind];
      if (!t) return r;
      const { data: x } = await supabase.from(t).select('body').eq('id', r.target_id).maybeSingle();
      return { ...r, text: (x as { body: string } | null)?.body };
    }));
    setRows(withText);
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!me?.is_admin) return <Empty title="Admins only" />;
  if (!rows) return <Loading />;
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => String(r.id)}
      ListEmptyComponent={<Empty title="No open reports" line="Reported items appear here. Items with three reports are already hidden." />}
      renderItem={({ item: r }) => (
        <View style={st.card}>
          <Kicker>{r.target_kind.replace('_', ' ')} {'·'} {r.reason} {'·'} {ago(r.created_at)}</Kicker>
          {r.text ? <Text style={st.t}>{r.text}</Text> : <Text style={st.muted}>Co-Designer report or item removed.</Text>}
          {r.details ? <Text style={st.muted}>{r.details}</Text> : null}
          {TABLE[r.target_kind] ? (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Btn small kind="danger" label="Hide and strike" onPress={async () => { await supabase.rpc('moderate', { target_kind: r.target_kind, target_id: r.target_id, hide: true, reason: r.reason }); load(); }} />
              <Btn small kind="line" label="Keep it" onPress={async () => { await supabase.rpc('moderate', { target_kind: r.target_kind, target_id: r.target_id, hide: false }); load(); }} />
            </View>
          ) : null}
        </View>
      )}
    />
  );
}

const st = StyleSheet.create({
  card: { margin: 12, marginBottom: 0, padding: 14, borderRadius: 14, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, gap: 6 },
  t: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink },
  muted: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
