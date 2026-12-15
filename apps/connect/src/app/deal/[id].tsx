// A deal room: the deal on top, then the live discussion of everyone following it.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { fetchActivity, fetchMyWireLikes, nations } from '../../lib/data';
import { needSignIn, toggleWireLike } from '../../lib/actions';
import type { Nation, NationLanguage, Wire, WireActivity } from '../../lib/types';
import { DealCard } from '../../components/DealCard';
import { Room } from '../../components/Room';
import { Btn, Kicker, Loading } from '../../components/ui';

export default function DealRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [w, setW] = useState<Wire | null>(null);
  const [act, setAct] = useState<WireActivity | undefined>();
  const [liked, setLiked] = useState(false);
  const [maps, setMaps] = useState<{ byName: Map<string, Nation>; lang: Map<string, NationLanguage> } | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data }, n] = await Promise.all([supabase.from('capital_wire').select('*').eq('id', id).maybeSingle(), nations()]);
      setW(data as Wire);
      setMaps(n);
      if (session) {
        setAct((await fetchActivity([id]))[id]);
        setLiked((await fetchMyWireLikes(session.user.id, [id])).has(id));
      }
    })();
  }, [id, session]);

  if (!w) return <Loading />;
  const header = (
    <View>
      <DealCard w={w} act={act} liked={liked} byName={maps?.byName} lang={maps?.lang}
        onLike={async () => {
          if (needSignIn(!!session)) return;
          setLiked(!liked);
          setAct((a) => ({ ...(a ?? { wire_id: id, likes: 0, room_messages: 0, posts: 0 }), likes: Math.max(0, (a?.likes ?? 0) + (liked ? -1 : 1)) }));
          await toggleWireLike(session!.user.id, id, liked);
        }} />
      {w.arrangers?.length ? (
        <View style={st.box}><Kicker>Arranged by</Kicker><Text style={st.line}>{w.arrangers.join(', ')}</Text></View>
      ) : null}
      <View style={st.roomHead}>
        <Kicker style={{ color: C.goldDeep }}>The deal room</Kicker>
        <Text style={st.roomL}>Ask who arranged it, what it finances and what comes next. Every message is checked and shown in English.</Text>
        {session ? <Btn small kind="line" label="Write a post about this deal" onPress={() => router.push(`/compose?wire=${id}`)} style={{ alignSelf: 'flex-start', marginTop: 10 }} /> : null}
      </View>
    </View>
  );
  return <Room table="room_messages" field="wire_id" value={id} header={header} emptyLine="No one has spoken yet. Open the discussion." />;
}

const st = StyleSheet.create({
  box: { marginHorizontal: 12, marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, gap: 4 },
  line: { fontFamily: F.bodyMed, fontSize: 15, color: C.ink },
  roomHead: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6 },
  roomL: { fontFamily: F.body, fontSize: 14.5, color: C.muted, marginTop: 4, lineHeight: 20 },
});
