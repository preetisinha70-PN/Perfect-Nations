// Events: the card in a list, the date tile, and the next event on the Community tab.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, tint } from '../lib/theme';
import { AUDIENCE_WORDS, kindIcon, kindName, phase, when, type EventCardData, type PlaceStatus } from '../lib/events';
import type { Nation, NationLanguage } from '../lib/types';
import { Flag } from './ui';

export const PLACE_WORDS: Record<PlaceStatus, string> = {
  registered: 'You have a place', attended: 'You took part', waitlist: 'On the waiting list', requested: 'Request sent',
  declined: 'Not approved', cancelled: 'Place given up',
};

export function DateTile({ e, dark }: { e: EventCardData; dark?: boolean }) {
  const w = when(e);
  return (
    <View style={[st.tile, dark && { backgroundColor: 'rgba(227,194,88,0.14)', borderColor: C.gold }]}>
      <Text style={[st.tileDow, dark && { color: C.gold }]}>{w.dow}</Text>
      <Text style={[st.tileDay, dark && { color: C.ivory }]}>{w.day}</Text>
      <Text style={[st.tileMon, dark && { color: C.gold }]}>{w.mon}</Text>
    </View>
  );
}

export function PhaseTag({ e }: { e: EventCardData }) {
  const p = phase(e);
  if (p === 'live') return <View style={[st.tag, { backgroundColor: C.terracotta }]}><View style={st.dot} /><Text style={[st.tagT, { color: C.paper }]}>Live now</Text></View>;
  if (p === 'soon') return <View style={[st.tag, { backgroundColor: C.gold }]}><Text style={[st.tagT, { color: C.depth }]}>Starting soon</Text></View>;
  if (p === 'cancelled') return <View style={[st.tag, { backgroundColor: C.line }]}><Text style={[st.tagT, { color: C.muted }]}>Cancelled</Text></View>;
  if (p === 'draft') return <View style={[st.tag, { borderWidth: 1, borderStyle: 'dashed', borderColor: C.terracotta }]}><Text style={[st.tagT, { color: C.terracotta }]}>Draft</Text></View>;
  return null;
}

type Maps = { bySlug: Map<string, Nation>; lang: Map<string, NationLanguage> } | null;

export function EventCard({ e, maps }: { e: EventCardData; maps?: Maps }) {
  const w = when(e);
  const n = e.nation_slug ? maps?.bySlug.get(e.nation_slug) : null;
  const iso2 = e.nation_slug ? maps?.lang.get(e.nation_slug)?.iso2 : null;
  const past = phase(e) === 'past';
  const full = !!(e.capacity && e.seats && e.seats.registered >= e.capacity);
  const named = e.speakers.filter((s) => !/^to be (confirmed|announced)$/i.test(s.name.trim()));
  const who = named.filter((s) => s.role === 'co_chair' || s.role === 'guest').concat(named.filter((s) => s.role !== 'co_chair' && s.role !== 'guest')).slice(0, 2);
  return (
    <Pressable onPress={() => router.push(`/event/${e.id}`)} style={({ pressed }) => [st.card, pressed && { opacity: 0.9 }, past && { backgroundColor: C.ivory }]}
      accessibilityRole="button" accessibilityLabel={`${e.title}, ${w.date}`}>
      <DateTile e={e} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={st.kindRow}>
          <Ionicons name={kindIcon(e.kind) as never} size={14} color={C.terracotta} />
          <Text style={st.kind} numberOfLines={1}>{kindName(e.kind)}</Text>
          <PhaseTag e={e} />
        </View>
        <Text style={st.title} numberOfLines={3}>{e.title}</Text>
        <Text style={st.time}>{past ? w.date : w.short}</Text>
        {n || e.co_host ? (
          <View style={st.natRow}>
            {n ? <Flag iso2={iso2} size={16} /> : null}
            <Text style={st.nat} numberOfLines={1}>{[n?.name, e.co_host ? `with ${e.co_host}` : null].filter(Boolean).join(' · ')}</Text>
          </View>
        ) : null}
        {who.length ? <Text style={st.who} numberOfLines={1}>{who.map((s) => s.name).join(', ')}{named.length > who.length ? ` and ${named.length - who.length} more` : ''}</Text> : null}
        <View style={st.foot}>
          {e.mine && e.mine !== 'cancelled' ? (
            <View style={[st.mine, e.mine === 'registered' && { backgroundColor: C.gold, borderColor: C.gold }]}>
              {e.mine === 'registered' ? <Ionicons name="checkmark" size={13} color={C.depth} /> : null}
              <Text style={[st.mineT, e.mine === 'registered' && { color: C.depth }]}>{PLACE_WORDS[e.mine]}</Text>
            </View>
          ) : past ? (
            e.report ? <Text style={st.after}>Read the report ›</Text> : null
          ) : e.status === 'published' ? (
            <Text style={st.aud}>{full ? 'Full · waiting list open' : AUDIENCE_WORDS[e.audience]}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

// The Community tab: the next event, with one tap to its page; All events beside it.
export function NextEvent({ e }: { e: EventCardData }) {
  const w = when(e);
  const p = phase(e);
  const cta = e.mine === 'registered' ? (p === 'live' || p === 'soon' ? 'Join now' : 'You have a place') : e.audience === 'invited' ? 'Ask to join' : 'Take a place';
  return (
    <View style={st.next}>
      <Pressable onPress={() => router.push(`/event/${e.id}`)} style={st.nextMain} accessibilityRole="button">
        <DateTile e={e} dark />
        <View style={{ flex: 1 }}>
          <View style={st.kindRow}>
            <Text style={st.nextK}>{p === 'live' ? 'Live now' : 'Next event'} · {kindName(e.kind)}</Text>
          </View>
          <Text style={st.nextT} numberOfLines={2}>{e.title}</Text>
          <Text style={st.nextW}>{w.short}</Text>
        </View>
      </Pressable>
      <View style={st.nextFoot}>
        <Pressable onPress={() => router.push('/events')} hitSlop={8}><Text style={st.nextAll}>All events ›</Text></Pressable>
        <Pressable onPress={() => router.push(`/event/${e.id}`)} style={st.nextBtn}><Text style={st.nextBtnT}>{cta}</Text></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  tile: { width: 58, alignSelf: 'flex-start', paddingVertical: 7, borderRadius: 12, borderWidth: 1.5, borderColor: C.earth, alignItems: 'center', backgroundColor: C.paper },
  tileDow: { fontFamily: F.head, fontSize: 11.5, letterSpacing: 1.2, color: C.terracotta },
  tileDay: { fontFamily: F.head, fontSize: 28, lineHeight: 30, color: C.earth },
  tileMon: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, color: C.earth },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, height: 20, borderRadius: 10, marginLeft: 'auto' },
  tagT: { fontFamily: F.head, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.paper },
  card: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  kindRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  kind: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: C.terracotta, flexShrink: 1 },
  title: { fontFamily: F.head, fontSize: 20, lineHeight: 22, color: C.earth },
  time: { fontFamily: F.bodySemi, fontSize: 14, color: C.ink },
  natRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nat: { fontFamily: F.body, fontSize: 14, color: C.muted, flexShrink: 1 },
  who: { fontFamily: F.bodyMed, fontSize: 14, color: C.earth },
  foot: { flexDirection: 'row', marginTop: 4 },
  mine: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, height: 26, borderRadius: 13, borderWidth: 1, borderColor: C.earth },
  mineT: { fontFamily: F.bodySemi, fontSize: 13, color: C.earth },
  aud: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.goldDeep },
  after: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep },
  next: { margin: 12, marginBottom: 0, padding: 14, borderRadius: 20, backgroundColor: C.earth, borderWidth: 1, borderColor: tint(C.gold, 0.7), gap: 10 },
  nextMain: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  nextK: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', color: C.gold },
  nextT: { fontFamily: F.head, fontSize: 21, lineHeight: 23, color: C.ivory, marginTop: 2 },
  nextW: { fontFamily: F.bodyMed, fontSize: 14, color: 'rgba(244,236,216,0.85)', marginTop: 2 },
  nextFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nextAll: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.gold },
  nextBtn: { paddingHorizontal: 18, minHeight: 36, borderRadius: 18, backgroundColor: C.gold, justifyContent: 'center' },
  nextBtnT: { fontFamily: F.head, fontSize: 15, letterSpacing: 0.6, textTransform: 'uppercase', color: C.depth },
});
