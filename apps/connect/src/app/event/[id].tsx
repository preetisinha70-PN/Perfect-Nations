// An event: when, who speaks, what it is about, and the member's place in it. With a place, the video link opens
// here (Join the call), with Add to calendar; afterwards the report and the recording. Admins see the places taken,
// the questions sent to the speakers, and decide requests for events by invitation.
import React, { useCallback, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, ago } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { nations } from '../../lib/data';
import {
  AUDIENCE_WORDS, FORMAT_WORDS, ROLE_WORDS, decidePlace, downloadIcs, durationWords, fetchEvent, fetchRegistrations, givePlaceUp,
  googleCalendarUrl, kindIcon, kindName, openUrl, outlookCalendarUrl, phase, shareEvent, takePlace, when,
  type EventCardData, type Links, type Registration,
} from '../../lib/events';
import { PLACE_WORDS, PhaseTag } from '../../components/EventBits';
import { Avatar, Btn, Empty, Flag, Loading, Sheet, type SheetItem } from '../../components/ui';

function say(title: string, line: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${line}`);
  else Alert.alert(title, line);
}
function confirm(title: string, line: string, yes: string, go: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n\n${line}`)) go(); return; }
  Alert.alert(title, line, [{ text: 'Not now', style: 'cancel' }, { text: yes, style: 'destructive', onPress: go }]);
}

export default function EventPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, me } = useAuth();
  const [data, setData] = useState<{ event: EventCardData; question: string | null; links: Links } | null | undefined>(undefined);
  const [maps, setMaps] = useState<Awaited<ReturnType<typeof nations>> | null>(null);
  const [regs, setRegs] = useState<Registration[] | null>(null);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [cal, setCal] = useState(false);

  const load = useCallback(async () => {
    try {
      const [d, m] = await Promise.all([fetchEvent(String(id), session?.user.id), nations()]);
      setData(d);
      setMaps(m);
      if (d && me?.is_admin) setRegs(await fetchRegistrations(d.event.id));
    } catch { setData(null); }
  }, [id, session, me?.is_admin]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (data === undefined) return <Loading />;
  if (!data) return <Empty title="Event not found" line="It may have been moved or taken down." action={<Btn label="All events" onPress={() => router.navigate('/events')} />} />;
  const { event: e, links } = data;
  const w = when(e);
  const p = phase(e);
  const n = e.nation_slug ? maps?.bySlug.get(e.nation_slug) : null;
  const iso2 = e.nation_slug ? maps?.lang.get(e.nation_slug)?.iso2 : null;
  const has = e.mine === 'registered' || e.mine === 'attended';
  const waiting = e.mine === 'waitlist' || e.mine === 'requested';
  const full = !!(e.capacity && e.seats && e.seats.registered >= e.capacity);
  const closedToMe = e.audience === 'co_designers' && !(me?.is_co_designer || me?.is_admin);
  const open = e.status === 'published' && p !== 'past';

  const send = async () => {
    setBusy(true);
    try {
      const st = await takePlace(e.id, question);
      setAsking(false);
      setQuestion('');
      await load();
      if (st === 'registered') say('Your place is confirmed', `${w.date}, ${w.time}. ${e.format === 'video' ? 'The video link is on this page. ' : ''}You will be reminded a day and an hour before, in the app and by email.`);
      else if (st === 'waitlist') say('You are on the waiting list', 'This event is full. If a place opens, it is yours, and you will be told at once.');
      else if (st === 'requested') say('Request sent', 'This event is by invitation. Perfect Nations will confirm your place, and you will be told in the app and by email.');
    } catch (err) {
      say('Something went wrong', (err as Error).message);
    } finally { setBusy(false); }
  };
  const leave = () => confirm(e.mine === 'requested' ? 'Withdraw your request?' : 'Give up your place?', 'Your place goes to the next member on the waiting list.', 'Yes', async () => {
    try { await givePlaceUp(e.id); await load(); } catch (err) { say('Something went wrong', (err as Error).message); }
  });

  const calItems: SheetItem[] = [
    { label: 'Google Calendar', onPress: () => openUrl(googleCalendarUrl(e)) },
    { label: 'Outlook (work or school)', onPress: () => openUrl(outlookCalendarUrl(e, true)) },
    { label: 'Outlook.com', onPress: () => openUrl(outlookCalendarUrl(e)) },
    ...(Platform.OS === 'web' ? [{ label: 'Apple Calendar or another (.ics file)', onPress: () => { downloadIcs(e); } }] : []),
  ];

  // The main button.
  let cta: { label: string; go?: () => void; kind?: 'gold' | 'gline' } | null = null;
  if (e.status === 'draft') cta = { label: 'Edit the draft', go: () => router.push(`/event-edit?id=${e.id}`) };
  else if (e.status === 'cancelled') cta = null;
  else if (p === 'past') cta = links.recording_url ? { label: 'Watch the recording', go: () => openUrl(links.recording_url!) } : null;
  else if (!session) cta = { label: 'Join Perfect Nations, free, to take a place', go: () => router.push('/sign-in') };
  else if (has && e.format === 'video') cta = links.join_url ? { label: p === 'live' || p === 'soon' ? 'Join the call now' : 'Join the call', go: () => openUrl(links.join_url!) } : { label: 'The video link is added before the start' };
  else if (has && e.format === 'written') cta = e.post_id ? { label: p === 'live' ? 'Join the discussion now' : 'Open the discussion', go: () => router.push(`/post/${e.post_id}`) } : { label: 'The discussion opens here at the start' };
  else if (has) cta = { label: 'You have a place' };
  else if (waiting) cta = { label: PLACE_WORDS[e.mine!] };
  else if (e.mine === 'declined') cta = { label: 'Not approved this time' };
  else if (closedToMe) cta = { label: 'Ask to become a Co-Designer', go: () => router.push('/co-designer') };
  else cta = { label: e.audience === 'invited' ? 'Ask to join' : full ? 'Join the waiting list' : 'Take a place · free', go: () => setAsking(true) };
  const ctaLive = !!cta?.go;

  const speakers = [...e.speakers].sort((a, b) => order(a.role) - order(b.role));
  return (
    <>
      <Stack.Screen options={{ title: 'Event' }} />
      <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={st.hero}>
          <View style={st.kRow}>
            <Ionicons name={kindIcon(e.kind) as never} size={16} color={C.gold} />
            <Text style={st.kick}>{kindName(e.kind)}</Text>
            <PhaseTag e={e} />
          </View>
          <Text style={[st.h1, e.status === 'cancelled' && { textDecorationLine: 'line-through', opacity: 0.7 }]}>{e.title}</Text>
          {e.subtitle ? <Text style={st.sub}>{e.subtitle}</Text> : null}
          <View style={st.whenBox}>
            <Ionicons name="calendar" size={18} color={C.gold} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={st.whenD}>{w.date}</Text>
              <Text style={st.whenT}>{w.time}</Text>
              {w.mine ? <Text style={st.whenM}>{w.mine}</Text> : null}
            </View>
          </View>
          {n || e.co_host ? (
            <View style={st.natRow}>
              {n ? <Flag iso2={iso2} size={22} /> : null}
              <Text style={st.nat}>{[n?.name, e.co_host ? `Co-hosted with ${e.co_host}` : null].filter(Boolean).join(' · ')}</Text>
            </View>
          ) : null}
          {e.status === 'cancelled' ? <Text style={st.cancelled}>This event is cancelled.</Text> : null}
          {cta ? <Btn label={cta.label} onPress={cta.go} disabled={!ctaLive} style={{ marginTop: 14 }} /> : null}
          {has && links.join_note && open ? <Text style={st.joinNote}>{links.join_note}</Text> : null}
          {(has || waiting) && open ? (
            <View style={st.row2}>
              {has ? <Small icon="calendar-outline" label="Add to calendar" onPress={() => setCal(true)} /> : null}
              <Small icon="share-outline" label="Share" onPress={() => shareEvent(e).then((r) => { if (r === 'copied') say('Link copied', 'The link to this event is copied.'); })} />
              <Small icon="close-circle-outline" label={e.mine === 'requested' ? 'Withdraw' : 'Give up my place'} onPress={leave} />
            </View>
          ) : open ? (
            <View style={st.row2}>
              <Small icon="share-outline" label="Share" onPress={() => shareEvent(e).then((r) => { if (r === 'copied') say('Link copied', 'The link to this event is copied.'); })} />
            </View>
          ) : null}
          {has && e.mine && open ? <Text style={st.youHave}><Ionicons name="checkmark-circle" size={14} color={C.gold} /> {PLACE_WORDS[e.mine]}. Reminders come a day and an hour before.</Text> : null}
        </View>

        <View style={st.pad}>
          {e.report && p === 'past' ? (
            <View style={st.report}>
              <Text style={st.reportK}>The report</Text>
              <Text style={st.reportT}>{e.report}</Text>
            </View>
          ) : null}
          {e.summary ? <Text style={st.summary}>{e.summary}</Text> : null}

          {speakers.length ? (
            <>
              <Text style={st.h2}>{p === 'past' ? 'Who spoke' : 'Who speaks'}</Text>
              <View style={st.list}>
                {speakers.map((s, i) => (
                  <Pressable key={s.name + i} disabled={!s.member_id} onPress={() => s.member_id && router.push(`/member/${s.member_id}`)} style={st.sp}>
                    <Avatar m={{ display_name: s.name, is_co_designer: false }} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text style={st.spN}>{s.name}</Text>
                      {s.title || s.organisation ? <Text style={st.spT}>{[s.title, s.organisation].filter(Boolean).join(', ')}</Text> : null}
                    </View>
                    {s.role && s.role !== 'speaker' ? <Text style={st.spR}>{ROLE_WORDS[s.role]}</Text> : null}
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          <Text style={st.h2}>The details</Text>
          <View style={st.list}>
            <Detail icon="time-outline" k="How long" v={durationWords(e.minutes)} />
            <Detail icon={e.format === 'video' ? 'videocam-outline' : e.format === 'written' ? 'chatbubbles-outline' : 'location-outline'} k="Where" v={e.format === 'in_person' && e.place ? e.place : FORMAT_WORDS[e.format]} />
            <Detail icon="people-outline" k="Who may join" v={AUDIENCE_WORDS[e.audience] + (e.capacity ? `, ${e.capacity} places` : '')} />
            {e.co_host ? <Detail icon="business-outline" k="Co-host" v={e.co_host} /> : null}
            {e.sponsor ? <Detail icon="ribbon-outline" k="With the support of" v={e.sponsor} /> : null}
          </View>

          <View style={st.links}>
            {e.wire_id ? <Btn small kind="line" label="The deal" onPress={() => router.push(`/deal/${e.wire_id}`)} /> : null}
            {n ? <Btn small kind="line" label={`${n.name} in the app`} onPress={() => router.push(`/nation/${n.slug}`)} /> : null}
            <Btn small kind="line" label="All events" onPress={() => router.navigate('/events')} />
          </View>

          {me?.is_admin ? <AdminPanel e={e} regs={regs} reload={load} /> : null}
        </View>
      </ScrollView>

      <Sheet open={cal} onClose={() => setCal(false)} title="Add to your calendar" items={calItems} />

      <Modal visible={asking} transparent animationType="fade" onRequestClose={() => setAsking(false)}>
        <Pressable style={st.scrim} onPress={() => setAsking(false)}>
          <Pressable style={st.sheet} onPress={() => {}}>
            <Text style={st.sheetK}>{e.audience === 'invited' ? 'Ask to join' : full ? 'Join the waiting list' : 'Take a place'}</Text>
            <Text style={st.sheetH}>{e.title}</Text>
            <Text style={st.sheetL}>{w.date}, {w.time}</Text>
            <Text style={st.sheetP}>A question for the speakers (optional)</Text>
            <TextInput value={question} onChangeText={setQuestion} placeholder="What would you like them to answer?" placeholderTextColor={C.muted}
              style={st.input} multiline maxLength={1000} />
            <Btn label={busy ? 'Sending…' : e.audience === 'invited' ? 'Send my request' : 'Confirm my place'} onPress={send} disabled={busy} />
            <Btn label="Not now" kind="line" onPress={() => setAsking(false)} style={{ marginTop: 8 }} />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const order = (r?: string) => (r === 'co_chair' ? 0 : r === 'guest' ? 1 : r === 'moderator' ? 3 : 2);

function Small({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={st.small}>
      <Ionicons name={icon} size={17} color={C.gold} />
      <Text style={st.smallT}>{label}</Text>
    </Pressable>
  );
}

function Detail({ icon, k, v }: { icon: React.ComponentProps<typeof Ionicons>['name']; k: string; v: string }) {
  return (
    <View style={st.det}>
      <Ionicons name={icon} size={18} color={C.goldDeep} />
      <Text style={st.detK}>{k}</Text>
      <Text style={st.detV}>{v}</Text>
    </View>
  );
}

// Admins: who has a place, their questions, and the requests to decide.
function AdminPanel({ e, regs, reload }: { e: EventCardData; regs: Registration[] | null; reload: () => void }) {
  const active = (regs ?? []).filter((r) => r.status !== 'cancelled');
  const count = (s: string) => active.filter((r) => r.status === s).length;
  const decide = async (r: Registration, ok: boolean) => {
    try { await decidePlace(e.id, r.member_id, ok); reload(); } catch (err) { say('Something went wrong', (err as Error).message); }
  };
  return (
    <View style={st.admin}>
      <View style={st.adminHead}>
        <Ionicons name="shield-checkmark" size={18} color={C.terracotta} />
        <Text style={st.adminK}>Admin</Text>
        <Btn small kind="line" label="Edit event" onPress={() => router.push(`/event-edit?id=${e.id}`)} style={{ marginLeft: 'auto' }} />
      </View>
      <Text style={st.adminL}>{count('registered') + count('attended')} with a place{e.capacity ? ` of ${e.capacity}` : ''} · {count('waitlist')} waiting · {count('requested')} to decide</Text>
      {regs === null ? <Loading /> : active.length ? active.map((r) => (
        <View key={r.member_id} style={st.reg}>
          <Pressable onPress={() => router.push(`/member/${r.member_id}`)}><Avatar m={r.member} size={36} /></Pressable>
          <View style={{ flex: 1 }}>
            <Text style={st.regN}>{r.member?.display_name ?? 'A member'}</Text>
            {r.member?.headline || r.member?.institution ? <Text style={st.regL} numberOfLines={1}>{r.member?.headline || r.member?.institution}</Text> : null}
            <Text style={st.regS}>{PLACE_WORDS[r.status]} · {ago(r.created_at)}</Text>
            {r.question ? <Text style={st.regQ}>“{r.question}”</Text> : null}
            {r.status === 'requested' || r.status === 'waitlist' ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <Btn small label="Give a place" onPress={() => decide(r, true)} />
                {r.status === 'requested' ? <Btn small kind="line" label="Decline" onPress={() => decide(r, false)} /> : null}
              </View>
            ) : null}
          </View>
        </View>
      )) : <Text style={st.adminL}>No one yet.</Text>}
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, padding: 18, paddingTop: 20, borderBottomWidth: 3, borderColor: C.gold },
  kRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kick: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.8, textTransform: 'uppercase', color: C.gold },
  h1: { fontFamily: F.head, fontSize: 34, lineHeight: 35, color: C.ivory, marginTop: 8 },
  sub: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 22, color: 'rgba(244,236,216,0.88)', marginTop: 4 },
  whenBox: { flexDirection: 'row', gap: 10, marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: 'rgba(227,194,88,0.10)', borderWidth: 1, borderColor: 'rgba(227,194,88,0.45)' },
  whenD: { fontFamily: F.head, fontSize: 21, color: C.ivory },
  whenT: { fontFamily: F.bodySemi, fontSize: 15.5, color: 'rgba(244,236,216,0.92)' },
  whenM: { fontFamily: F.body, fontSize: 14, color: C.gold, marginTop: 2 },
  natRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  nat: { flex: 1, fontFamily: F.bodySemi, fontSize: 15, color: 'rgba(244,236,216,0.9)' },
  cancelled: { fontFamily: F.head, fontSize: 18, color: C.gold, marginTop: 12 },
  joinNote: { fontFamily: F.bodyMed, fontSize: 14.5, color: 'rgba(244,236,216,0.9)', marginTop: 8, textAlign: 'center' },
  row2: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18, marginTop: 12 },
  small: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  smallT: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.gold },
  youHave: { fontFamily: F.body, fontSize: 13.5, color: 'rgba(244,236,216,0.78)', marginTop: 10, textAlign: 'center' },
  pad: { paddingHorizontal: 14, paddingTop: 14 },
  report: { padding: 14, borderRadius: 16, backgroundColor: C.paper, borderLeftWidth: 4, borderLeftColor: C.gold, marginBottom: 14 },
  reportK: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase', color: C.terracotta, marginBottom: 6 },
  reportT: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink },
  summary: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 24, color: C.ink },
  h2: { fontFamily: F.head, fontSize: 22, color: C.earth, marginTop: 18, marginBottom: 8 },
  list: { backgroundColor: C.paper, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  sp: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderColor: C.line },
  spN: { fontFamily: F.head, fontSize: 18, color: C.earth },
  spT: { fontFamily: F.body, fontSize: 14.5, lineHeight: 19, color: C.muted },
  spR: { fontFamily: F.head, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase', color: C.goldDeep },
  det: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1, borderColor: C.line },
  detK: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.muted, width: 118 },
  detV: { flex: 1, fontFamily: F.bodyMed, fontSize: 15, color: C.ink },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  admin: { marginTop: 22, padding: 14, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.terracotta, backgroundColor: C.paper, gap: 6 },
  adminHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  adminK: { fontFamily: F.head, fontSize: 14, letterSpacing: 1.4, textTransform: 'uppercase', color: C.terracotta },
  adminL: { fontFamily: F.bodyMed, fontSize: 14.5, color: C.ink },
  reg: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
  regN: { fontFamily: F.bodySemi, fontSize: 15.5, color: C.earth },
  regL: { fontFamily: F.body, fontSize: 13.5, color: C.ink },
  regS: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  regQ: { fontFamily: F.bodyMed, fontSize: 14.5, lineHeight: 20, color: C.ink, marginTop: 4, fontStyle: 'italic' },
  scrim: { flex: 1, backgroundColor: 'rgba(8,42,48,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.ivory, padding: 18, paddingBottom: 30, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 3, borderColor: C.gold, gap: 6, maxWidth: 640, width: '100%', alignSelf: 'center' },
  sheetK: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase', color: C.terracotta },
  sheetH: { fontFamily: F.head, fontSize: 24, color: C.earth },
  sheetL: { fontFamily: F.bodySemi, fontSize: 15, color: C.ink, marginBottom: 6 },
  sheetP: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.muted },
  input: { minHeight: 80, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.paper, padding: 10, fontFamily: F.body, fontSize: 16, color: C.ink, textAlignVertical: 'top', marginBottom: 8 },
});
