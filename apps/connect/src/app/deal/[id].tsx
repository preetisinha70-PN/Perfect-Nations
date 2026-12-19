// A deal: the deal on top, the full term sheet and facts, where the nation stands, more deals there,
// then the live discussion of everyone following it.
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { fetchActivity, fetchMyWireLikes, fetchNote, fetchNotes, fetchWire, nations } from '../../lib/data';
import { needSignIn, toggleWireLike } from '../../lib/actions';
import type { DealNote, Nation, NationLanguage, NoteLite, Wire, WireActivity } from '../../lib/types';
import { DealCard } from '../../components/DealCard';
import { DealSheet } from '../../components/DealSheet';
import { Room } from '../../components/Room';
import { Btn, Kicker, Loading } from '../../components/ui';

export default function DealRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [w, setW] = useState<Wire | null>(null);
  const [note, setNote] = useState<DealNote | null>(null);
  const [noteChecked, setNoteChecked] = useState(false);
  const [more, setMore] = useState<Wire[]>([]);
  const [moreNotes, setMoreNotes] = useState<Record<string, NoteLite>>({});
  const [act, setAct] = useState<WireActivity | undefined>();
  const [liked, setLiked] = useState(false);
  const [maps, setMaps] = useState<{ byName: Map<string, Nation>; lang: Map<string, NationLanguage> } | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ data }, n, dn] = await Promise.all([supabase.from('wire_cards').select('*').eq('id', id).maybeSingle(), nations(), fetchNote(id)]);
      if (!alive) return;
      const wire = data as Wire | null;
      setW(wire);
      setMaps(n);
      setNote(dn);
      setNoteChecked(true);
      const first = wire?.nations?.[0];
      if (first) {
        const ws = (await fetchWire(0, 4, first)).filter((x) => x.id !== id).slice(0, 3);
        if (!alive) return;
        setMore(ws);
        setMoreNotes(await fetchNotes(ws.map((x) => x.id)));
      }
    })();
    return () => { alive = false; };
  }, [id]);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    (async () => {
      const a = (await fetchActivity([id]))[id];
      const l = (await fetchMyWireLikes(session.user.id, [id])).has(id);
      if (alive) { setAct(a); setLiked(l); }
    })();
    return () => { alive = false; };
  }, [id, session]);

  if (!w) return <Loading />;
  const header = (
    <View>
      <DealCard w={w} act={act} liked={liked} byName={maps?.byName} lang={maps?.lang} note={note ?? undefined} open
        onLike={async () => {
          if (needSignIn(!!session)) return;
          setLiked(!liked);
          setAct((a) => ({ ...(a ?? { wire_id: id, likes: 0, room_messages: 0, posts: 0 }), likes: Math.max(0, (a?.likes ?? 0) + (liked ? -1 : 1)) }));
          await toggleWireLike(session!.user.id, id, liked);
        }} />
      <DealSheet w={w} note={note} noteChecked={noteChecked} byName={maps?.byName} lang={maps?.lang}
        moreDeals={more.length ? (
          <View>
            <Text style={st.h}>More deals in {w.nations?.[0]}</Text>
            {more.map((x) => <DealCard key={x.id} w={x} compact note={moreNotes[x.id]} byName={maps?.byName} lang={maps?.lang} />)}
          </View>
        ) : null} />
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
  h: { fontFamily: F.head, fontSize: 22, color: C.earth, marginHorizontal: 14, marginTop: 20 },
  roomHead: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 6, marginTop: 14, borderTopWidth: 1, borderColor: C.line },
  roomL: { fontFamily: F.body, fontSize: 14.5, color: C.muted, marginTop: 4, lineHeight: 20 },
});
