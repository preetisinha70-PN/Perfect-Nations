// A new development finance deal from the Capital Wire, as a card in the feed.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, ago } from '../lib/theme';
import type { Nation, NationLanguage, Wire, WireActivity } from '../lib/types';
import { Chip, Flag } from './ui';

type Props = {
  w: Wire;
  act?: WireActivity;
  liked?: boolean;
  onLike?: () => void;
  byName?: Map<string, Nation>;
  lang?: Map<string, NationLanguage>;
  title?: string;
  compact?: boolean;
};

export function DealCard({ w, act, liked, onLike, byName, lang, title, compact }: Props) {
  const nations = (w.nations ?? []).slice(0, compact ? 3 : 6);
  const more = (w.nations?.length ?? 0) - nations.length;
  return (
    <Pressable onPress={() => router.push(`/deal/${w.id}`)} style={({ pressed }) => [st.card, pressed && { opacity: 0.92 }]}>
      <View style={st.band} />
      <View style={st.top}>
        <Text style={st.type} numberOfLines={1}>{w.deal_type}</Text>
        {w.sovereign ? <Chip label="Nation-led" tone="gold" /> : null}
        <Text style={st.date}>{ago(w.published_on)}</Text>
      </View>
      <Text style={[st.title, compact && { fontSize: 19 }]} numberOfLines={compact ? 3 : 5}>{title ?? w.title}</Text>
      <Text style={st.src} numberOfLines={1}>{w.source}{w.region ? ` · ${w.region}` : ''}{w.capital ? ` · ${w.capital === 'private' ? 'Private capital' : 'Public capital'}` : ''}</Text>
      <View style={st.chips}>
        {nations.map((n) => {
          const nat = byName?.get(n);
          return (
            <Chip key={n} label={n} left={<Flag iso2={nat ? lang?.get(nat.slug)?.iso2 : undefined} size={16} />}
              onPress={nat ? () => router.push(`/nation/${nat.slug}`) : undefined} />
          );
        })}
        {more > 0 ? <Chip label={`+${more}`} /> : null}
        {w.standard ? <Chip label={w.standard} tone="earth" /> : null}
      </View>
      <View style={st.bar}>
        <Pressable style={st.act} onPress={onLike} hitSlop={8}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={21} color={liked ? C.terracotta : C.earth} />
          <Text style={st.actT}>{act?.likes ? act.likes : 'Like'}</Text>
        </Pressable>
        <Pressable style={st.act} onPress={() => router.push(`/deal/${w.id}`)} hitSlop={8}>
          <Ionicons name="chatbubbles-outline" size={20} color={C.earth} />
          <Text style={st.actT}>{act?.room_messages ? `${act.room_messages} in the deal room` : 'Deal room'}</Text>
        </Pressable>
        <Pressable style={[st.act, { marginLeft: 'auto' }]} onPress={() => WebBrowser.openBrowserAsync(w.url)} hitSlop={8}>
          <Ionicons name="open-outline" size={19} color={C.earth} />
          <Text style={st.actT}>Source</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: 18, marginHorizontal: 12, marginTop: 12, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  band: { height: 4, backgroundColor: C.gold },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12 },
  type: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.terracotta, flexShrink: 1 },
  date: { marginLeft: 'auto', fontFamily: F.bodyMed, fontSize: 13, color: C.muted },
  title: { fontFamily: F.head, fontSize: 23, lineHeight: 26, color: C.earth, paddingHorizontal: 14, paddingTop: 6 },
  src: { fontFamily: F.bodyMed, fontSize: 13.5, color: C.muted, paddingHorizontal: 14, paddingTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingTop: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 14, paddingVertical: 12, marginTop: 10, borderTopWidth: 1, borderColor: C.line },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
});
