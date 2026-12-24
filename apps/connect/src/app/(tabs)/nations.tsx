// Nations: every nation with a blueprint, as a page to follow.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { C, F, NO_OUTLINE } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { nations, pageLangs } from '../../lib/data';
import { needSignIn } from '../../lib/actions';
import type { Nation, NationLanguage } from '../../lib/types';
import { Btn, Flag, Loading } from '../../components/ui';
import { Image } from 'expo-image';
import { GoldLine } from '../../components/GoldLine';

const PLANET = require('../../../assets/planet-512.png');

export default function Nations() {
  const { session } = useAuth();
  const [list, setList] = useState<Nation[]>([]);
  const [lang, setLang] = useState<Map<string, NationLanguage>>(new Map());
  const [follows, setFollows] = useState<Set<string>>(new Set());
  // The order of the list: the nations followed when the tab was opened come first. It is kept as it is while the
  // member follows and unfollows, so a nation never jumps to the top under their finger and the next tap never lands
  // on the nation that slid into its place (21 Dec 2026: one tap was following a run of nations).
  const [pinned, setPinned] = useState<Set<string>>(new Set());
  const followsRef = useRef(follows);
  followsRef.current = follows;
  const busy = useRef(new Set<string>());
  const [q, setQ] = useState('');
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const n = await nations();
    setList(n.list);
    setLang(n.lang);
    if (session) {
      const { data } = await supabase.from('nation_follows').select('nation_slug').eq('member_id', session.user.id);
      const mine = new Set((data ?? []).map((r: { nation_slug: string }) => r.nation_slug));
      setFollows(mine);
      setPinned(new Set(mine));
    }
    setReady(true);
  }, [session]);
  useEffect(() => { load(); }, [load]);
  // Coming back to the tab puts the nations followed since then at the top.
  useFocusEffect(useCallback(() => { setPinned(new Set(followsRef.current)); }, []));

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const f = list.filter((n) => !s || n.name.toLowerCase().includes(s) || (n.region ?? '').toLowerCase().includes(s));
    return [...f.filter((n) => pinned.has(n.slug)), ...f.filter((n) => !pinned.has(n.slug))];
  }, [list, q, pinned]);

  const toggle = async (slug: string) => {
    if (needSignIn(!!session)) return;
    if (busy.current.has(slug)) return; // a second press before the first is saved does nothing
    busy.current.add(slug);
    const on = followsRef.current.has(slug);
    const flip = (o: Set<string>) => { const n = new Set(o); on ? n.delete(slug) : n.add(slug); return n; };
    setFollows(flip);
    const { error } = on
      ? await supabase.from('nation_follows').delete().eq('member_id', session!.user.id).eq('nation_slug', slug)
      : await supabase.from('nation_follows').insert({ member_id: session!.user.id, nation_slug: slug });
    // Not saved (23505: it was already followed, which is what the member wanted): show it as it was.
    if (error && error.code !== '23505') setFollows((o) => { const n = new Set(o); on ? n.add(slug) : n.delete(slug); return n; });
    busy.current.delete(slug);
  };

  if (!ready) return <Loading />;
  return (
    <FlatList
      data={shown}
      keyExtractor={(n) => n.slug}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 24 }}
      ListHeaderComponent={
        <View>
        <View style={st.hero}>
          <View style={st.glow} />
          <Image source={PLANET} style={st.planet} contentFit="contain" accessibilityLabel="The golden planet of Perfect Nations" />
          <View style={{ flex: 1 }}>
            <Text style={st.eyebrow}>The nations</Text>
            <Text style={st.heroH}>{list.length} nations, one page each</Text>
            <Text style={st.heroL}>Follow the nations you work on: their deals and posts come first.</Text>
          </View>
        </View>
        <GoldLine bg={C.earth} style={{ marginTop: -11, marginBottom: -11, zIndex: 2 }} />
        <View style={{ padding: 12, paddingTop: 16, gap: 8 }}>
          <TextInput value={q} onChangeText={setQ} placeholder="Find a nation or a region" placeholderTextColor={C.muted} style={[st.search, NO_OUTLINE]} />
          {follows.size ? <Text style={st.note}>Following {follows.size}. Their deals and posts come first.</Text> : null}
        </View>
        </View>
      }
      renderItem={({ item: n }) => {
        const l = lang.get(n.slug);
        const on = follows.has(n.slug);
        return (
          <Pressable style={st.row} onPress={() => router.push(`/nation/${n.slug}`)}>
            <Flag iso2={l?.iso2} size={38} />
            <View style={{ flex: 1 }}>
              <Text style={st.name}>{n.name}</Text>
              <Text style={st.sub} numberOfLines={1}>{[n.region ? n.region[0].toUpperCase() + n.region.slice(1) : null, pageLangs(l).slice(0, 4).map((x) => x.native).join(', ') || null].filter(Boolean).join(' · ')}</Text>
            </View>
            <Btn small kind={on ? 'earth' : 'line'} label={on ? 'Following' : 'Follow'} onPress={() => toggle(n.slug)} />
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingTop: 16, paddingBottom: 22, backgroundColor: C.earth, overflow: 'hidden' },
  glow: { position: 'absolute', left: -10, top: 0, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(227,194,88,0.10)' },
  planet: { width: 128, height: 128 },
  eyebrow: { fontFamily: F.headSemi, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.gold },
  heroH: { fontFamily: F.head, fontSize: 25, lineHeight: 27, color: C.ivory, marginTop: 2 },
  heroL: { fontFamily: F.body, fontSize: 14.5, lineHeight: 19, color: 'rgba(244,236,216,0.86)', marginTop: 4 },
  search: { minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 16, fontFamily: F.body, fontSize: 16, color: C.ink },
  note: { fontFamily: F.bodyMed, fontSize: 13.5, color: C.goldDeep },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  name: { fontFamily: F.head, fontSize: 19, color: C.earth },
  sub: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
