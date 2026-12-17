// A new development finance deal from the Capital Wire, as a card in the feed.
// Coloured by the standard it moves; its money figures in gold; the term sheet's headline figure when there is one.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, dayText, stdColor, tint } from '../lib/theme';
import type { Nation, NationLanguage, NoteLite, Wire, WireActivity } from '../lib/types';
import type { DealText } from '../lib/data';
import { useDealType, useLang, useNationName, useT } from '../lib/lang';
import { Chip, Flag, MoneyText, StdChip } from './ui';

type Props = {
  w: Wire;
  act?: WireActivity;
  liked?: boolean;
  onLike?: () => void;
  byName?: Map<string, Nation>;
  lang?: Map<string, NationLanguage>;
  title?: string;
  compact?: boolean;
  note?: NoteLite;
  open?: boolean;
  tag?: string;
  text?: DealText;
};

export function DealCard({ w, act, liked, onLike, byName, lang, title, compact, note, open, tag, text }: Props) {
  const t = useT();
  const { lang: ui } = useLang();
  const dt = useDealType();
  const nn = useNationName();
  const head = title ?? text?.title ?? w.title;
  const translated = !title && !!text?.title && text.title !== w.title;
  const caption = (text?.note?.caption as string | undefined) ?? note?.caption;
  const nations = (w.nations ?? []).slice(0, compact ? 3 : 6);
  const more = (w.nations?.length ?? 0) - nations.length;
  const col = stdColor(w.standard);
  const kick = w.standard ? stdColor(w.standard) : C.terracotta;
  return (
    <Pressable onPress={open ? undefined : () => router.push(`/deal/${w.id}`)} disabled={open} style={({ pressed }) => [st.card, pressed && { opacity: 0.92 }]}>
      <View style={[st.band, { backgroundColor: col }]} />
      <View style={[st.head, { backgroundColor: tint(col, 0.07) }]}>
        <View style={st.top}>
          <Text style={[st.type, { color: kick }]} numberOfLines={1}>{dt(w.deal_type, text?.deal_type)}</Text>
          {w.sovereign ? <Chip label={t('Nation-led')} tone="gold" /> : null}
          {tag ? <Text style={st.tag}>{t(tag)}</Text> : translated ? <Text style={st.tag}>{t('Translated')}</Text> : null}
        </View>
        <MoneyText text={head} style={[st.title, compact ? { fontSize: 19, lineHeight: 22 } : {}]} numberOfLines={compact ? 3 : open ? undefined : 5} />
        {note?.figure ? (
          <View style={[st.fig, { borderColor: C.gold }]}>
            <Text style={st.figV}>{note.figure}</Text>
            {caption ? <Text style={st.figC} numberOfLines={open ? undefined : 2}>{caption}</Text> : null}
          </View>
        ) : null}
      </View>
      <Text style={st.src} numberOfLines={2}>
        {w.source}{w.published_on ? <Text style={st.srcDate}>{` · ${dayText(w.published_on, ui)}`}</Text> : null}{w.region ? ` · ${t(w.region)}` : ''}
        {w.capital ? <Text style={{ color: w.capital === 'private' ? C.lagoon : C.terracotta }}>{` · ${t(w.capital === 'private' ? 'Private capital' : 'Public capital')}`}</Text> : null}
      </Text>
      <View style={st.chips}>
        {w.standard ? <StdChip s={w.standard} /> : null}
        {nations.map((n) => {
          const nat = byName?.get(n);
          const iso2 = nat ? lang?.get(nat.slug)?.iso2 : undefined;
          return (
            <Chip key={n} label={nn(n, iso2)} left={<Flag iso2={iso2} size={16} />}
              onPress={nat ? () => router.push(`/nation/${nat.slug}`) : undefined} />
          );
        })}
        {more > 0 ? <Chip label={`+${more}`} /> : null}
      </View>
      <View style={st.bar}>
        <Pressable style={st.act} onPress={onLike} hitSlop={8}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={21} color={liked ? C.terracotta : C.earth} />
          <Text style={st.actT}>{act?.likes ? act.likes : t('Like')}</Text>
        </Pressable>
        {open ? null : (
          <Pressable style={st.act} onPress={() => router.push(`/deal/${w.id}`)} hitSlop={8}>
            <Ionicons name="document-text-outline" size={20} color={C.earth} />
            <Text style={st.actT}>{act?.posts ? t(act.posts === 1 ? 'Full deal · 1 post' : 'Full deal · {n} posts', { n: act.posts }) : t('Full deal')}</Text>
          </Pressable>
        )}
        <Pressable style={[st.act, { marginLeft: 'auto' }]} onPress={() => WebBrowser.openBrowserAsync(w.url)} hitSlop={8}>
          <Ionicons name="open-outline" size={19} color={C.earth} />
          <Text style={st.actT}>{t('Source')}</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: 18, marginHorizontal: 12, marginTop: 12, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  band: { height: 6 },
  head: { paddingBottom: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12 },
  type: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', flexShrink: 1 },
  tag: { fontFamily: F.bodySemi, fontSize: 11.5, color: C.lagoon, backgroundColor: 'rgba(15,76,92,0.10)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  date: { marginLeft: 'auto', fontFamily: F.bodyMed, fontSize: 13, color: C.muted },
  title: { fontFamily: F.head, fontSize: 23, lineHeight: 26, color: C.earth, paddingHorizontal: 14, paddingTop: 6 },
  fig: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 14, marginTop: 10, marginBottom: 6, paddingLeft: 10, borderLeftWidth: 3 },
  figV: { fontFamily: F.head, fontSize: 26, color: C.goldDeep },
  figC: { flex: 1, fontFamily: F.bodyMed, fontSize: 13.5, lineHeight: 17, color: C.ink },
  src: { fontFamily: F.bodyMed, fontSize: 13.5, color: C.muted, paddingHorizontal: 14, paddingTop: 8 },
  srcDate: { fontFamily: F.bodySemi, color: C.depth },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingTop: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 14, paddingVertical: 12, marginTop: 10, borderTopWidth: 1, borderColor: C.line },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
});
