// Pieces shared by the Courses screens: the teacher card, a course card, the price tag and the progress bar.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { TEACHER, usd, type CourseCard, type PlaceStatus } from '../lib/courses';
import { STORE_APP } from '../lib/store';

export function TeacherCard({ dark, full }: { dark?: boolean; full?: boolean }) {
  const [broken, setBroken] = useState(false);
  const fg = dark ? C.ivory : C.earth;
  return (
    <View style={[st.teacher, dark ? st.teacherDark : st.teacherLight]}>
      <View style={st.photoRing}>
        {broken ? (
          <View style={[st.photo, { backgroundColor: C.earth, alignItems: 'center', justifyContent: 'center' }]}><Text style={st.mono}>PS</Text></View>
        ) : (
          <Image source={{ uri: TEACHER.photo }} style={st.photo} contentFit="cover" onError={() => setBroken(true)} accessibilityLabel={TEACHER.name} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[st.tKick, { color: dark ? C.gold : C.terracotta }]}>Your teacher</Text>
        <Text style={[st.tName, { color: fg }]}>{TEACHER.name}</Text>
        <Text style={[st.tTitle, { color: dark ? 'rgba(244,236,216,0.82)' : C.muted }]}>{TEACHER.title}</Text>
        {full ? <Text style={[st.tBio, { color: dark ? 'rgba(244,236,216,0.9)' : C.ink }]}>{TEACHER.bio}</Text> : null}
      </View>
    </View>
  );
}

export function placeLabel(p: PlaceStatus | null, open: boolean) {
  if (p === 'active') return open ? 'Your course' : 'Place confirmed';
  if (p === 'requested') return 'Place requested';
  return open ? 'Open now' : STORE_APP ? 'Being recorded' : 'Reserve a place';
}

export function ProgressBar({ done, total, dark }: { done: number; total: number; dark?: boolean }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <View style={{ gap: 4 }}>
      <View style={[st.barBg, dark && { backgroundColor: 'rgba(244,236,216,0.18)' }]}><View style={[st.barFg, { width: `${pct}%` }]} /></View>
      <Text style={[st.barT, dark && { color: 'rgba(244,236,216,0.8)' }]}>{done} of {total} lessons done</Text>
    </View>
  );
}

export function CourseCardView({ c, flagship }: { c: CourseCard; flagship?: boolean }) {
  const open = c.status === 'open';
  const label = placeLabel(c.place, open);
  return (
    <Pressable onPress={() => router.push(`/course/${c.id}`)} style={({ pressed }) => [st.card, flagship && st.flag, pressed && { opacity: 0.88 }]}
      accessibilityRole="button" accessibilityLabel={STORE_APP ? c.title : `${c.title}, ${usd(c.price_usd)}`}>
      {flagship ? (
        <View style={st.flagTop}>
          <Ionicons name="star" size={12} color={C.depth} />
          <Text style={st.flagTopT}>Flagship course</Text>
        </View>
      ) : null}
      <View style={st.row}>
        <Text style={[st.level, flagship && { color: C.gold }]}>{`${c.level ?? ''}${c.lessons ? `  ·  ${c.lessons} lessons` : ''}${c.minutes ? `  ·  ${c.minutes} min` : ''}`.toUpperCase()}</Text>
        <View style={[st.badge, open ? st.badgeOpen : st.badgeSoon, c.place === 'active' && st.badgeMine]}>
          <Text style={[st.badgeT, (open || c.place === 'active') && { color: C.depth }]}>{label}</Text>
        </View>
      </View>
      <Text style={[st.title, flagship && { color: C.ivory, fontSize: 30, lineHeight: 31 }]}>{c.title}</Text>
      {c.subtitle ? <Text style={[st.sub, flagship && { color: 'rgba(244,236,216,0.86)' }]}>{c.subtitle}</Text> : null}
      {flagship && c.summary ? <Text style={st.sum}>{c.summary}</Text> : null}
      {c.place === 'active' && c.lessons ? <View style={{ marginTop: 8 }}><ProgressBar done={c.done} total={c.lessons} dark={flagship} /></View> : null}
      <View style={[st.row, { marginTop: 10 }]}>
        {/* No web prices in the store apps (store payment rules); the course page shows the store price. */}
        <Text style={[st.price, flagship && { color: C.gold }]}>{STORE_APP ? '' : usd(c.price_usd)}</Text>
        <View style={st.go}><Text style={[st.goT, flagship && { color: C.gold }]}>{open ? 'See the lessons' : 'See the outline'}</Text><Ionicons name="arrow-forward" size={15} color={flagship ? C.gold : C.earth} /></View>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  teacher: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 14, borderRadius: 16 },
  teacherDark: { backgroundColor: 'rgba(8,42,48,0.55)', borderWidth: 1, borderColor: 'rgba(227,194,88,0.45)' },
  teacherLight: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  photoRing: { padding: 2, borderRadius: 40, borderWidth: 2, borderColor: C.gold, alignSelf: 'flex-start' },
  photo: { width: 64, height: 64, borderRadius: 32 },
  mono: { fontFamily: F.head, color: C.gold, fontSize: 24 },
  tKick: { fontFamily: F.head, fontSize: 11.5, letterSpacing: 1.6, textTransform: 'uppercase' },
  tName: { fontFamily: F.head, fontSize: 23, lineHeight: 25 },
  tTitle: { fontFamily: F.bodySemi, fontSize: 14 },
  tBio: { fontFamily: F.body, fontSize: 15, lineHeight: 21, marginTop: 6 },
  card: { backgroundColor: C.paper, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line, gap: 3 },
  flag: { backgroundColor: C.earth, borderColor: C.gold, borderWidth: 1.5, padding: 16 },
  flagTop: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: C.gold, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, marginBottom: 6 },
  flagTopT: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', color: C.depth },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  level: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.3, color: C.terracotta, flexShrink: 1 },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, borderWidth: 1 },
  badgeOpen: { backgroundColor: C.gold, borderColor: C.gold },
  badgeSoon: { borderColor: 'rgba(126,90,12,0.45)', backgroundColor: 'rgba(227,194,88,0.14)' },
  badgeMine: { backgroundColor: '#9FD3B5', borderColor: '#9FD3B5' },
  badgeT: { fontFamily: F.head, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase', color: C.goldDeep },
  title: { fontFamily: F.head, fontSize: 22, lineHeight: 24, color: C.earth, marginTop: 2 },
  sub: { fontFamily: F.bodyMed, fontSize: 15, color: C.muted, lineHeight: 20 },
  sum: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: 'rgba(244,236,216,0.92)', marginTop: 6 },
  price: { fontFamily: F.head, fontSize: 19, color: C.goldDeep },
  go: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  goT: { fontFamily: F.head, fontSize: 14, letterSpacing: 0.8, textTransform: 'uppercase', color: C.earth },
  barBg: { height: 6, borderRadius: 3, backgroundColor: 'rgba(11,61,69,0.12)', overflow: 'hidden' },
  barFg: { height: 6, borderRadius: 3, backgroundColor: C.gold },
  barT: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.muted },
});
