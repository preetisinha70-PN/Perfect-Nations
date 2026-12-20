// One deal from Every deal (the capital instruments registers): the deal, open, then the comments under the deal (her
// decision, 20 Dec 2026, replacing posts in the Community feed) and every deal of its nation. ?c=read or ?c=write
// brings the comments into view.
import type { ScrollViewInstance } from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { nations, scopeLabel } from '../../lib/data';
import type { RegDeal } from '../../lib/data';
import { useNationName, useT } from '../../lib/lang';
import { DealComments } from '../../components/DealComments';
import { RegisterCard } from '../../components/RegisterCard';
import { GoldLine } from '../../components/GoldLine';
import { Btn, Empty, Loading } from '../../components/ui';

const COLS = 'id, nation_slug, scope, region, deal, detail, amount, status, funder_type, date_text, year, month, standards, enabler, funders, named_parties, url, note, summary, is_preview, verified_by, verified_on';

export default function RegDealScreen() {
  const { id, c } = useLocalSearchParams<{ id: string; c?: string }>();
  const scroll = useRef<ScrollViewInstance>(null);
  const { session } = useAuth();
  const t = useT();
  const nn = useNationName();
  const [d, setD] = useState<RegDeal | null | undefined>(undefined);
  const [iso2, setIso2] = useState<string | undefined>();
  useEffect(() => {
    (async () => {
      const [{ data }, n] = await Promise.all([supabase.from('deals').select(COLS).eq('id', id).maybeSingle(), nations()]);
      if (!data) return setD(null);
      const row = data as unknown as RegDeal;
      const nat = row.nation_slug ? n.bySlug.get(row.nation_slug) : undefined;
      setIso2(row.nation_slug ? n.lang.get(row.nation_slug)?.iso2 ?? undefined : undefined);
      setD({ ...row, nation: nat?.name ?? (scopeLabel(row.scope, row.region) || null), region: nat?.region ?? row.region ?? null });
    })();
  }, [id]);
  if (d === undefined) return <Loading />;
  if (d === null) {
    return session
      ? <Empty title={t('This deal is no longer in the register')} line={t('It may have been updated by a Steward. Search Every deal to find it.')} action={<Btn label={t('Every deal')} onPress={() => router.replace('/register')} />} />
      : <Empty title={t('Join to see every deal')} line={t('Join Perfect Nations, free, to see every deal of {n} nations.', { n: 195 })} action={<Btn label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} />} />;
  }
  const name = nn(d.nation ?? d.nation_slug ?? '', iso2);
  return (
    <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <RegisterCard d={d} iso2={iso2} startOpen noWrite />
      <View style={{ paddingHorizontal: 12, marginTop: 14 }}>
        <DealComments deal={d.id} focus={c === 'write' || c === 'read' ? c : null} scroll={scroll} />
      </View>
      <GoldLine style={{ marginTop: 22, marginBottom: -11, zIndex: 2 }} />
      {d.nation_slug ? (
        <Pressable style={st.more} onPress={() => router.push({ pathname: '/register', params: { nation: d.nation_slug!, name } })}>
          <Ionicons name="albums-outline" size={20} color={C.gold} />
          <Text style={st.moreT}>{t('Every deal in {x}', { x: name })}</Text>
          <Ionicons name="chevron-forward" size={18} color={C.gold} style={{ marginLeft: 'auto' }} />
        </Pressable>
      ) : (
        <Pressable style={st.more} onPress={() => router.push('/register')}>
          <Ionicons name="albums-outline" size={20} color={C.gold} />
          <Text style={st.moreT}>{t('Every deal')}</Text>
          <Ionicons name="chevron-forward" size={18} color={C.gold} style={{ marginLeft: 'auto' }} />
        </Pressable>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  more: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14, backgroundColor: C.earth },
  moreT: { fontFamily: F.head, fontSize: 18, color: C.ivory },
});
