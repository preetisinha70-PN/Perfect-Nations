// A deal: the deal on top, the full term sheet and facts, the comments under the deal (her decision, 20 Dec 2026:
// "Deal-related comments should come under the deal", replacing posts in the Community feed), the nation's blueprint
// and follow buttons, then more deals in the same nation. ?c=read or ?c=write (the deal card's comment button)
// brings the comments into view, and for write opens the keyboard.
import type { ScrollViewInstance } from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { fetchActivity, fetchDealText, fetchMyWireLikes, fetchNote, fetchNotes, fetchWire, nations } from '../../lib/data';
import type { DealText } from '../../lib/data';
import { useLang, useNationName, useT } from '../../lib/lang';
import { useNavigation } from 'expo-router';
import { needSignIn, toggleWireLike } from '../../lib/actions';
import { DealComments } from '../../components/DealComments';
import type { DealNote, Nation, NationLanguage, NoteLite, Wire, WireActivity } from '../../lib/types';
import { DealCard } from '../../components/DealCard';
import { DealSheet } from '../../components/DealSheet';
import { GoldLine } from '../../components/GoldLine';
import { Loading } from '../../components/ui';

export default function DealRoom() {
  const { id, c } = useLocalSearchParams<{ id: string; c?: string }>();
  const { session } = useAuth();
  const scroll = useRef<ScrollViewInstance>(null);
  const { lang } = useLang();
  const t = useT();
  const nn = useNationName();
  const nav = useNavigation();
  const [text, setText] = useState<DealText | undefined>();
  const [moreTexts, setMoreTexts] = useState<Record<string, DealText>>({});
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
        setMoreTexts(await fetchDealText(ws.map((x) => x.id), lang));
      }
    })();
    return () => { alive = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    nav.setOptions({ title: t('The deal') });
    let alive = true;
    fetchDealText([id], lang).then((m) => { if (alive) setText(m[id]); });
    return () => { alive = false; };
  }, [id, lang]); // eslint-disable-line react-hooks/exhaustive-deps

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
  return (
    <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <DealCard w={w} note={note ?? undefined} text={text} act={act} liked={liked} byName={maps?.byName} lang={maps?.lang} open
        onLike={async () => {
          if (needSignIn(!!session)) return;
          setLiked(!liked);
          setAct((a) => ({ ...(a ?? { wire_id: id, likes: 0, room_messages: 0, posts: 0 }), likes: Math.max(0, (a?.likes ?? 0) + (liked ? -1 : 1)) }));
          await toggleWireLike(session!.user.id, id, liked);
        }} />
      <DealSheet w={w} note={note} text={text} noteChecked={noteChecked} byName={maps?.byName} lang={maps?.lang}
        post={<DealComments wire={id} focus={c === 'write' || c === 'read' ? c : null} scroll={scroll} />}
        moreDeals={more.length ? (
          <View>
            <GoldLine style={{ marginTop: 22, marginBottom: -11, zIndex: 2 }} />
            <View style={st.divider}>
              <Ionicons name="pulse-outline" size={22} color={C.gold} />
              <Text style={st.dividerT}>{t('More deals in {x}', { x: nn(w.nations?.[0] ?? '', (() => { const f = maps?.byName.get(w.nations?.[0] ?? ''); return f ? maps?.lang.get(f.slug)?.iso2 : undefined; })()) })}</Text>
            </View>
            {more.map((x) => <DealCard key={x.id} w={x} compact note={moreNotes[x.id]} text={moreTexts[x.id]} byName={maps?.byName} lang={maps?.lang} />)}
          </View>
        ) : null} />
      <Text style={st.disclaim}>{t('Term sheets are set out by Perfect Nations from the facts of each deal. Sources are linked only when they are trusted: development banks, governments, the UN family and major news agencies. Not investment advice.')}</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  disclaim: { fontFamily: F.body, fontSize: 12, lineHeight: 16, color: C.muted, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 24 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14, backgroundColor: C.earth },
  dividerT: { flex: 1, fontFamily: F.head, fontSize: 22, color: C.ivory },
});
