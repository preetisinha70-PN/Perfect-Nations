// Events: what Perfect Nations convenes. Your places first, then what is coming up, then past events with their
// reports. Admins also see drafts and start a new event here.
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { nations } from '../lib/data';
import { KINDS, fetchEvents, openUrl, phase, type EventCardData } from '../lib/events';
import { EventCard } from '../components/EventBits';
import { GoldLine } from '../components/GoldLine';
import { Btn, Loading } from '../components/ui';

export default function Events() {
  const { session, me } = useAuth();
  const [rows, setRows] = useState<EventCardData[] | null>(null);
  const [maps, setMaps] = useState<Awaited<ReturnType<typeof nations>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);
  const load = useCallback(async () => {
    const n = ++latest.current;
    try {
      const [r, m] = await Promise.all([fetchEvents(session?.user.id), nations()]);
      if (n === latest.current) { setRows(r); setMaps(m); setFailed(false); }
    } catch {
      if (n === latest.current) setFailed(true);
    }
  }, [session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const all = rows ?? [];
  const drafts = all.filter((e) => e.status === 'draft');
  const live = all.filter((e) => e.status !== 'draft' && phase(e) !== 'past');
  const mine = live.filter((e) => e.mine && e.mine !== 'cancelled' && e.mine !== 'declined');
  const coming = live.filter((e) => !mine.includes(e));
  const past = all.filter((e) => e.status === 'published' && phase(e) === 'past').reverse();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={{ paddingBottom: 36 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.earth} />}>
      <View style={st.hero}>
        <Text style={st.kick}>Perfect Nations Events</Text>
        <Text style={st.h1}>WHERE NATIONS MEET CAPITAL</Text>
        <View style={st.rule} />
        <Text style={st.lede}>Online roundtables where a nation, its bankers and its investors talk through one deal at a time. Free for Co-Designers, from wherever you are.</Text>
        <View style={{ gap: 8, marginTop: 14 }}>
          {KINDS.filter((k) => k.id !== 'briefing' && k.id !== 'circle').map((k) => (
            <View key={k.id} style={st.fmt}>
              <Ionicons name={k.icon as never} size={20} color={C.gold} style={{ marginTop: 1 }} />
              <View style={{ flex: 1 }}>
                <Text style={st.fmtH}>{k.name}</Text>
                <Text style={st.fmtL}>{k.line}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {!rows && !failed ? <Loading /> : null}
      {failed ? (
        <View style={st.pad}>
          <Text style={st.note}>The events could not be loaded just now.</Text>
          <Btn small kind="line" label="Try again" onPress={load} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
        </View>
      ) : null}

      {rows ? (
        <View style={st.pad}>
          {me?.is_admin ? (
            <Pressable onPress={() => router.push('/event-edit')} style={st.admin}>
              <Ionicons name="add-circle" size={20} color={C.paper} />
              <Text style={st.adminT}>New event (admin)</Text>
              <Ionicons name="chevron-forward" size={18} color={C.paper} />
            </Pressable>
          ) : null}
          {drafts.length ? (
            <Section title="Drafts" line="Only admins see these until they are published.">
              {drafts.map((e) => <EventCard key={e.id} e={e} maps={maps} />)}
            </Section>
          ) : null}
          {mine.length ? (
            <Section title="Your places">
              {mine.map((e) => <EventCard key={e.id} e={e} maps={maps} />)}
            </Section>
          ) : null}
          <Section title="Coming up">
            {coming.length ? coming.map((e) => <EventCard key={e.id} e={e} maps={maps} />) : (
              <View style={st.empty}>
                <Text style={st.emptyH}>The next Roundtable is being prepared.</Text>
                <Text style={st.emptyL}>Follow the nations you work on: when Perfect Nations convenes about one of them, you hear first, in the app and by email.</Text>
                <Btn small kind="line" label="Follow nations" onPress={() => router.navigate('/nations')} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
              </View>
            )}
          </Section>
          {past.length ? (
            <>
              <GoldLine style={{ marginTop: 20 }} />
              <Section title="Past events" line="The reports are open to everyone; the recordings to Co-Designers.">
                {past.map((e) => <EventCard key={e.id} e={e} maps={maps} />)}
              </Section>
            </>
          ) : null}

          <View style={st.host}>
            <Ionicons name="business" size={24} color={C.gold} />
            <Text style={st.hostH}>Co-host a Roundtable</Text>
            <Text style={st.hostL}>Ministries of finance, missions to the United Nations, development banks and investors co-host Roundtables on a deal they are preparing. Write to Perfect Nations to propose one.</Text>
            <Btn small kind="gline" label="Propose a Roundtable" onPress={() => openUrl('mailto:contact@perfectnations.com?subject=' + encodeURIComponent('Proposing a Perfect Nations Roundtable'))} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

function Section({ title, line, children }: { title: string; line?: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={st.h2}>{title}</Text>
      {line ? <Text style={st.h2L}>{line}</Text> : null}
      <View style={{ gap: 10, marginTop: 8 }}>{children}</View>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 20, borderBottomWidth: 3, borderColor: C.gold },
  kick: { fontFamily: F.head, fontSize: 13, letterSpacing: 2.4, textTransform: 'uppercase', color: C.gold },
  h1: { fontFamily: F.head, fontSize: 40, lineHeight: 40, color: C.ivory, letterSpacing: 0.5, marginTop: 6 },
  rule: { width: 64, height: 3, backgroundColor: C.gold, marginTop: 10, marginBottom: 10 },
  lede: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 23, color: 'rgba(244,236,216,0.94)' },
  fmt: { flexDirection: 'row', gap: 10, padding: 11, borderRadius: 14, backgroundColor: 'rgba(227,194,88,0.10)', borderWidth: 1, borderColor: 'rgba(227,194,88,0.4)' },
  fmtH: { fontFamily: F.head, fontSize: 17, color: C.gold },
  fmtL: { fontFamily: F.body, fontSize: 14, lineHeight: 18, color: 'rgba(244,236,216,0.88)' },
  pad: { paddingHorizontal: 14, paddingTop: 6 },
  admin: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.terracotta, padding: 12, borderRadius: 12, marginTop: 12 },
  adminT: { flex: 1, fontFamily: F.bodySemi, fontSize: 15, color: C.paper },
  h2: { fontFamily: F.head, fontSize: 24, color: C.earth },
  h2L: { fontFamily: F.body, fontSize: 14.5, color: C.muted, lineHeight: 19 },
  empty: { padding: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, backgroundColor: C.paper, gap: 4 },
  emptyH: { fontFamily: F.head, fontSize: 19, color: C.earth },
  emptyL: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.muted },
  host: { marginTop: 24, padding: 16, borderRadius: 16, backgroundColor: C.depth, gap: 4 },
  hostH: { fontFamily: F.head, fontSize: 22, color: C.ivory },
  hostL: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: 'rgba(244,236,216,0.9)' },
  note: { fontFamily: F.body, fontSize: 15, color: C.muted, marginTop: 12 },
});
