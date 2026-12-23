// The three circles of the Perfect Nations community, drawn as rings one inside the other (Preeti Sinha, President and
// CEO, 19 Dec 2026: "Can we explain that diagrammaticly on the join sign in page", then "Yes please"). Visitors read,
// Members join free, Co-Designers sit at the centre. Tap a ring to see what it opens.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, tint } from '../lib/theme';
import { useT } from '../lib/lang';

type Ring = 'visitor' | 'member' | 'co';

const OPENS: Record<Ring, string[]> = {
  visitor: ['The latest deals and their term sheets', 'Deal Notes and the first lines of the Perfect Nations view', 'Nation pages and sample deals of Every deal'],
  member: ['Every deal of 195 nations, and search', 'The Design Studio: posts, comments, stories and messages', 'Alerts on topics and nations you follow'],
  co: ['Each nation’s private room and Data Room', 'The PN Pipeline: deals coming to market and debts falling due', 'The full Perfect Nations view and advice on every deal', 'Data downloads', 'Live Deal Drops with Perfect Nations', 'The gold badge; the first 100 are Founding Co-Designers'],
};

export function TierRings({ onCo }: { onCo?: () => void }) {
  const t = useT();
  const [open, setOpen] = useState<Ring>('co');
  const head = (r: Ring, title: string, line: string, icon: string, dark = false) => (
    <Pressable onPress={() => setOpen(r)} style={st.head} accessibilityRole="button" accessibilityState={{ expanded: open === r }}>
      <Ionicons name={icon as 'eye-outline'} size={18} color={dark ? C.gold : C.goldDeep} />
      <View style={{ flex: 1 }}>
        <Text style={[st.title, dark && { color: C.gold }]}>{t(title)}</Text>
        <Text style={[st.line, dark && { color: tint(C.ivory, 0.85) }]}>{t(line)}</Text>
      </View>
      <Ionicons name={open === r ? 'chevron-up' : 'chevron-down'} size={16} color={dark ? C.gold : C.muted} />
    </Pressable>
  );
  const list = (r: Ring, dark = false) =>
    open === r ? (
      <View style={st.list}>
        {OPENS[r].map((x) => (
          <View key={x} style={st.item}>
            <Ionicons name={r === 'co' ? 'lock-open-outline' : 'checkmark'} size={15} color={dark ? C.gold : C.goldDeep} style={{ marginTop: 2 }} />
            <Text style={[st.itemT, dark && { color: C.ivory }]}>{t(x)}</Text>
          </View>
        ))}
      </View>
    ) : null;
  return (
    <View style={st.outer} accessibilityLabel={t('The three circles of the Perfect Nations community')}>
      {head('visitor', 'Visitors', 'Read the deals and term sheets', 'eye-outline')}
      {list('visitor')}
      <View style={st.middle}>
        {head('member', 'Members, free', 'Every deal, the Design Studio, alerts', 'people-outline')}
        {list('member')}
        <View style={st.inner}>
          {head('co', 'Co-Designers', 'By invitation or approval', 'ribbon-outline', true)}
          {list('co', true)}
          {onCo ? (
            <Pressable onPress={onCo} style={st.cta}>
              <Text style={st.ctaT}>{t('Ask to become a Co-Designer')}</Text>
              <Ionicons name="arrow-forward" size={16} color={C.depth} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

// for screens that only need to open the request (signed in) or the join form (signed out)
export const goCoDesigner = (signedIn: boolean) => router.push(signedIn ? '/co-designer' : '/sign-in?as=co');

const st = StyleSheet.create({
  outer: { padding: 10, borderRadius: 30, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  middle: { marginTop: 6, padding: 10, borderRadius: 24, borderWidth: 1, borderColor: tint(C.lagoon, 0.35), backgroundColor: tint(C.lagoon, 0.07) },
  inner: { marginTop: 6, padding: 12, borderRadius: 18, backgroundColor: C.earth },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, paddingHorizontal: 4 },
  title: { fontFamily: F.head, fontSize: 18, color: C.earth },
  line: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted },
  list: { gap: 6, paddingHorizontal: 6, paddingTop: 6, paddingBottom: 4 },
  item: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  itemT: { flex: 1, fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.ink },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10, minHeight: 42, borderRadius: 21, backgroundColor: C.gold },
  ctaT: { fontFamily: F.head, fontSize: 15, letterSpacing: 1, textTransform: 'uppercase', color: C.depth },
});
