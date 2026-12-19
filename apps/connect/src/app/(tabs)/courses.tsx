// Courses: "Making Capital Do Good", Preeti Sinha's courses in impact investing and innovative development finance,
// for universities, foundations moving into impact investing, and banks launching new instruments.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { AI_NOTE, COURSE_TERMS, PROGRAMME, TRACKS, claimInvites, fetchCatalogue, type CourseCard } from '../../lib/courses';
import { CourseCardView } from '../../components/CourseBits';
import { STORE_APP, recoverPurchases } from '../../lib/store';
import { GoldLine } from '../../components/GoldLine';
import { Btn, Loading } from '../../components/ui';

const FIGURES = [
  { v: 'US$11.3bn+', l: 'raised by IFFIm’s vaccine bonds since 2006' },
  { v: '4 to 1', l: 'lending on each dollar of IFFEd guarantee at ADB' },
  { v: '2.5x', l: 'more learning, Quality Education India impact bond' },
  { v: 'US$13.76m', l: 'the most the Rhino Bond’s investors can earn' },
];

export default function Courses() {
  const { session, me } = useAuth();
  const [rows, setRows] = useState<CourseCard[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);
  const load = useCallback(async () => {
    const n = ++latest.current;
    try {
      // A place an institution gave to this member's address opens first (19 Dec 2026).
      if (session) await claimInvites();
      const r = await fetchCatalogue(session?.user.id);
      if (n === latest.current) { setRows(r); setFailed(false); }
    } catch {
      if (n === latest.current) setFailed(true);
    }
  }, [session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  // Store apps: a purchase interrupted before the server recorded it (app closed, no signal) is recorded now.
  const uid = session?.user.id;
  useEffect(() => {
    if (!STORE_APP || !uid) return;
    recoverPurchases(uid).then((n) => { if (n) load(); });
  }, [uid, load]);

  const flagship = rows?.find((c) => c.id === 'innovative-instruments');
  const mine = (rows ?? []).filter((c) => c.place === 'active' || c.place === 'requested');
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={{ paddingBottom: 36 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.earth} />}>
      <View style={st.hero}>
        <Text style={st.kick}>Perfect Nations Courses</Text>
        <Text style={st.h1}>{PROGRAMME.toUpperCase()}</Text>
        <View style={st.rule} />
        <Text style={st.lede}>Impact investing and innovative development finance, taught from real term sheets: vaccine bonds, education guarantees, impact bonds and outcome bonds.</Text>
        <Text style={st.for}>For universities · foundations moving into impact investing · banks launching new instruments</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {FIGURES.map((f) => (
            <View key={f.v} style={st.fig}>
              <Text style={st.figV}>{f.v}</Text>
              <Text style={st.figL}>{f.l}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      {!rows && !failed ? <Loading /> : null}
      {failed ? (
        <View style={st.pad}>
          <Text style={st.note}>The courses could not be loaded just now.</Text>
          <Btn small kind="line" label="Try again" onPress={load} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
        </View>
      ) : null}

      {rows ? (
        <View style={st.pad}>
          {me?.is_admin ? (
            <Pressable onPress={() => router.push('/courses-admin')} style={st.admin}>
              <Ionicons name="shield-checkmark" size={18} color={C.paper} />
              <Text style={st.adminT}>Places, requests and lesson videos (admin)</Text>
              <Ionicons name="chevron-forward" size={18} color={C.paper} />
            </Pressable>
          ) : null}

          {mine.length ? (
            <>
              <Text style={st.h2}>Your courses</Text>
              <View style={{ gap: 10 }}>{mine.map((c) => <CourseCardView key={'m' + c.id} c={c} />)}</View>
              <GoldLine style={{ marginVertical: 16 }} />
            </>
          ) : null}

          {flagship ? <CourseCardView c={flagship} flagship /> : null}

          {TRACKS.map((t) => {
            const list = rows.filter((c) => c.track === t.id && c.id !== flagship?.id);
            if (!list.length) return null;
            return (
              <View key={t.id} style={{ marginTop: 22 }}>
                <Text style={st.h2}>{t.name}</Text>
                <Text style={st.trackL}>{t.line}</Text>
                <View style={{ gap: 10, marginTop: 10 }}>{list.map((c) => <CourseCardView key={c.id} c={c} />)}</View>
              </View>
            );
          })}

          {/* Live teaching is arranged on the web app (store payment rules). */}
          {!STORE_APP ? (
            <View style={st.live}>
              <Ionicons name="business" size={26} color={C.gold} />
              <Text style={st.liveH}>Teach it live, for your institution</Text>
              <Text style={st.liveL}>Every course can be taught live by Preeti Sinha for your university, foundation or bank, online or on site, or shaped around an instrument you plan to launch.</Text>
              <Btn label="Ask for a live course" onPress={() => router.push(session ? '/courses-live' : '/sign-in')} style={{ alignSelf: 'flex-start', marginTop: 10 }} />
            </View>
          ) : null}
          <Text style={st.ai}>{COURSE_TERMS}</Text>
          <Text style={[st.ai, { marginTop: 6 }]}>{AI_NOTE}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 20, borderBottomWidth: 3, borderColor: C.gold },
  kick: { fontFamily: F.head, fontSize: 13, letterSpacing: 2.4, textTransform: 'uppercase', color: C.gold },
  h1: { fontFamily: F.head, fontSize: 46, lineHeight: 44, color: C.ivory, letterSpacing: 0.5, marginTop: 6 },
  rule: { width: 64, height: 3, backgroundColor: C.gold, marginTop: 10, marginBottom: 10 },
  lede: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 23, color: 'rgba(244,236,216,0.94)' },
  for: { fontFamily: F.head, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: C.gold, marginTop: 10, marginBottom: 14, lineHeight: 17 },
  fig: { width: 170, padding: 12, borderRadius: 14, backgroundColor: 'rgba(227,194,88,0.12)', borderWidth: 1, borderColor: 'rgba(227,194,88,0.5)' },
  figV: { fontFamily: F.head, fontSize: 27, color: C.gold },
  figL: { fontFamily: F.body, fontSize: 13.5, lineHeight: 17, color: 'rgba(244,236,216,0.88)', marginTop: 2 },
  pad: { paddingHorizontal: 14, paddingTop: 16 },
  admin: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.terracotta, padding: 12, borderRadius: 12, marginBottom: 14 },
  adminT: { flex: 1, fontFamily: F.bodySemi, fontSize: 15, color: C.paper },
  h2: { fontFamily: F.head, fontSize: 24, color: C.earth, marginBottom: 2 },
  trackL: { fontFamily: F.body, fontSize: 15, color: C.muted, lineHeight: 20 },
  live: { marginTop: 26, padding: 16, borderRadius: 16, backgroundColor: C.depth, gap: 6 },
  liveH: { fontFamily: F.head, fontSize: 24, color: C.ivory },
  liveL: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: 'rgba(244,236,216,0.9)' },
  note: { fontFamily: F.body, fontSize: 15, color: C.muted },
  ai: { fontFamily: F.body, fontSize: 13, color: C.muted, lineHeight: 18, marginTop: 14, textAlign: 'center' },
});
