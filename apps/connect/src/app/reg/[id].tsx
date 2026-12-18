// One deal from Every deal (the capital instruments registers): the deal, open, then Write a post (posts go to the
// Community feed, linked to the deal) and every deal of its nation. Reached from a post about the deal.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { nations, scopeLabel } from '../../lib/data';
import type { RegDeal } from '../../lib/data';
import { useNationName, useT } from '../../lib/lang';
import { needSignIn } from '../../lib/actions';
import { RegisterCard } from '../../components/RegisterCard';
import { GoldLine } from '../../components/GoldLine';
import { Btn, Empty, Loading } from '../../components/ui';

const COLS = 'id, nation_slug, scope, region, deal, detail, amount, status, funder_type, date_text, year, month, standards, enabler, funders, named_parties, url, note, summary, is_preview, verified_by, verified_on';

export default function RegDealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
  const write = () => { if (needSignIn(!!session)) return; router.push(`/compose?deal=${encodeURIComponent(d.id)}`); };
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <RegisterCard d={d} iso2={iso2} startOpen noWrite />
      <View style={{ paddingHorizontal: 12, marginTop: 14 }}>
        <Pressable onPress={write} style={({ pressed }) => [st.post, pressed && { opacity: 0.85 }]}>
          <Ionicons name="create-outline" size={24} color={C.depth} />
          <View style={{ flex: 1 }}>
            <Text style={st.postT}>{t('Write a post about this deal')}</Text>
            <Text style={st.postL}>{t('Your post appears in the Community feed, linked to this deal.')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.depth} />
        </Pressable>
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
  post: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch', backgroundColor: C.gold, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16 },
  postT: { fontFamily: F.head, fontSize: 19, letterSpacing: 0.4, color: C.depth },
  postL: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.depth, marginTop: 1 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14, backgroundColor: C.earth },
  moreT: { fontFamily: F.head, fontSize: 18, color: C.ivory },
});
