// Nations: every nation with a blueprint, as a page to follow.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { nations } from '../../lib/data';
import { needSignIn } from '../../lib/actions';
import type { Nation, NationLanguage } from '../../lib/types';
import { Btn, Flag, Kicker, Loading } from '../../components/ui';

export default function Nations() {
  const { session } = useAuth();
  const [list, setList] = useState<Nation[]>([]);
  const [lang, setLang] = useState<Map<string, NationLanguage>>(new Map());
  const [follows, setFollows] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const n = await nations();
    setList(n.list);
    setLang(n.lang);
    if (session) {
      const { data } = await supabase.from('nation_follows').select('nation_slug').eq('member_id', session.user.id);
      setFollows(new Set((data ?? []).map((r: { nation_slug: string }) => r.nation_slug)));
    }
    setReady(true);
  }, [session]);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const f = list.filter((n) => !s || n.name.toLowerCase().includes(s) || (n.region ?? '').toLowerCase().includes(s));
    return [...f.filter((n) => follows.has(n.slug)), ...f.filter((n) => !follows.has(n.slug))];
  }, [list, q, follows]);

  const toggle = async (slug: string) => {
    if (needSignIn(!!session)) return;
    const on = follows.has(slug);
    setFollows((o) => { const n = new Set(o); on ? n.delete(slug) : n.add(slug); return n; });
    if (on) await supabase.from('nation_follows').delete().eq('member_id', session!.user.id).eq('nation_slug', slug);
    else await supabase.from('nation_follows').insert({ member_id: session!.user.id, nation_slug: slug });
  };

  if (!ready) return <Loading />;
  return (
    <FlatList
      data={shown}
      keyExtractor={(n) => n.slug}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 24 }}
      ListHeaderComponent={
        <View style={{ padding: 12, gap: 8 }}>
          <Kicker>{list.length} nations, one page each</Kicker>
          <TextInput value={q} onChangeText={setQ} placeholder="Find a nation or a region" placeholderTextColor={C.muted} style={st.search} />
          {follows.size ? <Text style={st.note}>Following {follows.size}. Their deals and posts come first.</Text> : null}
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
              <Text style={st.sub} numberOfLines={1}>{[n.region ? n.region[0].toUpperCase() + n.region.slice(1) : null, l && l.lang !== 'en' ? l.lang_native : null].filter(Boolean).join(' · ')}</Text>
            </View>
            <Btn small kind={on ? 'earth' : 'line'} label={on ? 'Following' : 'Follow'} onPress={() => toggle(n.slug)} />
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  search: { minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 16, fontFamily: F.body, fontSize: 16, color: C.ink },
  note: { fontFamily: F.bodyMed, fontSize: 13.5, color: C.goldDeep },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line },
  name: { fontFamily: F.head, fontSize: 19, color: C.earth },
  sub: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
