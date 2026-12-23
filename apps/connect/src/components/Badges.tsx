// The titles of Perfect Nations (23 Dec 2026): everyone is a Co-Designer, the first 100 Founding Co-Designers; Principal
// Designer, in gold, is awarded by Perfect Nations. Verified official is a badge of its own.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useT } from '../lib/lang';

type B = { is_principal?: boolean | null; is_founding?: boolean | null; is_verified_official?: boolean | null } | null | undefined;

export function Badges({ m, size = 'sm', dark = false }: { m: B; size?: 'sm' | 'md'; dark?: boolean }) {
  const t = useT();
  if (!m) return null;
  const big = size === 'md';
  // Everyone is a Co-Designer: the plain word shows on a profile, not beside every name in a list.
  const title = m.is_principal ? 'Principal Designer' : m.is_founding ? 'Founding Co-Designer' : big ? 'Co-Designer' : null;
  if (!title && !m.is_verified_official) return null;
  const gold = !!m.is_principal;
  return (
    <View style={[st.row, big && { justifyContent: 'center', marginTop: 6 }]}>
      {title ? (
        <View style={[gold ? st.co : st.off, big && st.big, !gold && { borderColor: C.gold }]}>
          <Ionicons name={gold ? 'ribbon' : 'color-wand-outline'} size={big ? 14 : 11} color={gold ? C.depth : dark ? C.gold : C.goldDeep} />
          <Text style={[st.coT, !gold && { color: dark ? C.ivory : C.earth }, big && st.bigT]}>{t(title)}</Text>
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
