// The three tiers of Perfect Nations, one line each: visitors, members and Co-Designers.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useT } from '../lib/lang';
import { TIERS } from '../lib/tiers';

export function TierLines({ dark = false }: { dark?: boolean }) {
  const t = useT();
  return (
    <View style={{ gap: 8 }}>
      {TIERS.map(([icon, h, line]) => (
        <View key={h} style={tl.tier}>
          <Ionicons name={icon as 'eye-outline'} size={18} color={dark ? C.gold : C.goldDeep} style={{ marginTop: 1 }} />
          <Text style={[tl.tierT, dark && { color: C.ivory }]}><Text style={[tl.tierH, dark && { color: C.gold }]}>{t(h)}. </Text>{t(line)}</Text>
        </View>
      ))}
    </View>
  );
}


const tl = StyleSheet.create({
  tier: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  tierT: { flex: 1, fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.ink },
  tierH: { fontFamily: F.bodySemi, color: C.earth },
});
