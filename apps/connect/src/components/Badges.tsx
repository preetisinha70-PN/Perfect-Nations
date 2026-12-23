// The titles of Perfect Nations (Preeti Sinha, 23 Dec 2026): the Chief Designer; Principal Designers, whose badge carries
// the logo's trophy; 100 Founding Co-Designers, by invitation; and everyone is a Co-Designer. Verified official is a
// badge of its own.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useT } from '../lib/lang';

const LOGO = require('../../assets/logo-512.png');

type B = { is_chief?: boolean | null; is_principal?: boolean | null; is_founding?: boolean | null; is_verified_official?: boolean | null } | null | undefined;

export function Badges({ m, size = 'sm', dark = false }: { m: B; size?: 'sm' | 'md'; dark?: boolean }) {
  const t = useT();
  if (!m) return null;
  const big = size === 'md';
  // Everyone is a Co-Designer: the plain word shows on a profile, not beside every name in a list.
  const top = m.is_chief ? 'Chief Designer' : m.is_principal ? 'Principal Designer' : null;
  const plain = !m.is_chief && m.is_founding && (big || !top) ? 'Founding Co-Designer' : !top && big ? 'Co-Designer' : null;
  if (!top && !plain && !m.is_verified_official) return null;
  return (
    <View style={[st.row, big && { justifyContent: 'center', marginTop: 6 }]}>
      {top ? (
        <View style={[st.top, big && st.topBig]}>
          <Image source={LOGO} style={{ width: big ? 26 : 16, height: big ? 26 : 16 }} contentFit="contain" />
          <Text style={[st.topT, big && st.bigT]}>{t(top)}</Text>
        </View>
      ) : null}
      {plain ? (
        <View style={[st.off, big && st.big, { borderColor: C.gold }]}>
          <Ionicons name="color-wand-outline" size={big ? 14 : 11} color={dark ? C.gold : C.goldDeep} />
          <Text style={[st.offT, big && st.bigT, dark && { color: C.ivory }]}>{t(plain)}</Text>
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
  top: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.depth, borderWidth: 1, borderColor: C.gold, borderRadius: 11, paddingLeft: 3, paddingRight: 8, paddingVertical: 1 },
  topBig: { gap: 6, borderRadius: 18, paddingLeft: 6, paddingRight: 13, paddingVertical: 3 },
  topT: { fontFamily: F.bodySemi, fontSize: 11, color: C.gold, letterSpacing: 0.2 },
  off: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderColor: C.earth, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  offT: { fontFamily: F.bodySemi, fontSize: 11, color: C.earth },
  big: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, gap: 5 },
  bigT: { fontSize: 13.5 },
});
