// The badges of Perfect Nations: the gold Co-Designer badge (Founding Co-Designer for the first 100) and Verified official.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useT } from '../lib/lang';

type B = { is_co_designer?: boolean | null; is_founding?: boolean | null; is_verified_official?: boolean | null } | null | undefined;

export function Badges({ m, size = 'sm', dark = false }: { m: B; size?: 'sm' | 'md'; dark?: boolean }) {
  const t = useT();
  if (!m || (!m.is_co_designer && !m.is_verified_official)) return null;
  const big = size === 'md';
  return (
    <View style={[st.row, big && { justifyContent: 'center', marginTop: 6 }]}>
      {m.is_co_designer ? (
        <View style={[st.co, big && st.big]}>
          <Ionicons name="ribbon" size={big ? 14 : 11} color={C.depth} />
          <Text style={[st.coT, big && st.bigT]}>{t(m.is_founding ? 'Founding Co-Designer' : 'Co-Designer')}</Text>
        </View>
      ) : null}
      {m.is_verified_official ? (
        <View style={[st.off, big && st.big, dark && { borderColor: 'rgba(244,236,216,0.6)' }]}>
          <Ionicons name="shield-checkmark" size={big ? 14 : 11} color={dark ? C.ivory : C.earth} />
          <Text style={[st.offT, big && st.bigT, dark && { color: C.ivory }]}>{t('Verified official')}</Text>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center' },
  co: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.gold, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1.5 },
  coT: { fontFamily: F.bodySemi, fontSize: 11, color: C.depth, letterSpacing: 0.2 },
  off: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderColor: C.earth, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  offT: { fontFamily: F.bodySemi, fontSize: 11, color: C.earth },
  big: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, gap: 5 },
  bigT: { fontSize: 13.5 },
});
