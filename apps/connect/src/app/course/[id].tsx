// A course: what it teaches, for whom, its lessons, its price, and the member's place in it.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import {
  AI_NOTE, COURSE_TERMS, PROGRAMME, cancelPlaceRequest, checkCode, claimInvites, fetchCourse, myInstitution, offLabel, requestPlace, usd,
  type CodeCheck, type Course, type Lesson, type Place,
} from '../../lib/courses';
import { ProgressBar, TeacherCard } from '../../components/CourseBits';
import { STORE_APP, buyCourse, storePrices } from '../../lib/store';
import { Btn, Empty, Loading } from '../../components/ui';

function say(title: string, line: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${line}`);
  else Alert.alert(title, line);
}

export default function CoursePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [data, setData] = useState<{ course: Course | null; lessons: Lesson[]; place: Place | null; done: Set<string> } | null>(null);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  // In the store apps: the course's price in the store, once its product exists in Play Console (else no sale here).
  const [storePrice, setStorePrice] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  // A discount code, typed under Request a place (web app only), and the institution that gave the member a place.
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [codeCheck, setCodeCheck] = useState<CodeCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [inst, setInst] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (session) await claimInvites();
    const d = await fetchCourse(String(id), session?.user.id);
    setData(d);
    setInst(d.place?.status === 'active' && d.place.institution_id ? await myInstitution(String(id)) : null);
  }, [id, session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const productId = data?.course?.store_product_id ?? null;
  useEffect(() => {
    if (!STORE_APP || !productId) return;
    let live = true;
    storePrices([productId]).then((m) => { if (live) setStorePrice(m.get(productId) ?? null); });
    return () => { live = false; };
  }, [productId]);

  if (!data) return <Loading />;
  const { course: c, lessons, place, done } = data;
  if (!c) return <Empty title="Course not found" action={<Btn label="All courses" onPress={() => router.navigate('/courses')} />} />;
  const open = c.status === 'open';
  const mine = place?.status === 'active';
  const waiting = place?.status === 'requested';
  const next = lessons.find((l) => !done.has(l.id)) ?? lessons[0];
  const minutes = lessons.reduce((a, l) => a + (l.minutes ?? 0), 0);

  const applied = codeCheck?.ok ? codeCheck : null;
  const free = applied?.price === 0;
  const closeAsk = () => { setAsking(false); setCodeOpen(false); setCode(''); setCodeCheck(null); };

  const tryCode = async () => {
    if (!code.trim()) return;
    setChecking(true);
    try { setCodeCheck(await checkCode(c.id, code)); } finally { setChecking(false); }
  };

  const send = async () => {
    setBusy(true);
    try {
      const r = await requestPlace(c.id, note, applied?.code);
      if (r === 'invalid_code') {
        setCodeCheck({ ok: false, message: 'This code no longer works. Please check it, or send your request without it.' });
        return;
      }
      const price = applied ? usd(applied.price) : usd(c.price_usd);
      closeAsk();
      setNote('');
      await load();
      if (r === 'active') {
        say('Welcome to the course', open ? 'Your place is confirmed. Every lesson is now open to you.' : 'Your place is confirmed. You will be told as soon as the lessons open.');
      } else {
        say('Place requested', open
          ? `Thank you. Perfect Nations will confirm your place and send you the payment details for ${price}. Every lesson opens as soon as your place is confirmed.`
          : `Thank you. Your place is reserved. Perfect Nations will send you the payment details for ${price}, and you will be told as soon as the lessons open.`);
      }
    } catch (e) {
      say('Something went wrong', (e as Error).message);
    } finally { setBusy(false); }
  };

  const buy = async () => {
    if (!session || !productId) return;
    setBuying(true);
    try {
      const r = await buyCourse(productId, session.user.id);
      if (r.result === 'ok') { await load(); say('Welcome to the course', 'Your place is confirmed. Every lesson is now open.'); }
      else if (r.result !== 'cancelled') say(r.result === 'pending' ? 'Payment pending' : 'Not completed', r.message ?? '');
    } finally { setBuying(false); }
  };

  // The store apps sell only through the store (Google Play Billing, and the App Store later): no web price, no request
  // form there. Without a store product the course page teaches only (Google Play and Apple payment rules).
  const storeSale = STORE_APP && open && !!storePrice && !mine && !waiting;
  const showCta = !STORE_APP || !session || mine || waiting || storeSale;

  const cta = () => {
    if (!session) return router.push('/sign-in');
    if (storeSale) return buy();
    if (mine && open && next) return router.push(`/lesson/${next.id}`);
    if (!place || place.status === 'declined' || place.status === 'cancelled') setAsking(true);
  };
  const ctaLabel = buying ? 'Opening the store…' : storeSale ? `Unlock this course · ${storePrice}`
    : !session ? (STORE_APP ? 'Join Perfect Nations, free' : 'Join free to request a place')
    : mine ? (open ? (done.size ? 'Continue the course' : 'Start the course') : 'Place confirmed')
    : waiting ? 'Place requested' : open ? `Request a place · ${usd(c.price_usd)}` : `Reserve a place · ${usd(c.price_usd)}`;

  return (
    <>
      <Stack.Screen options={{ title: 'Course' }} />
      <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={st.hero}>
          <Text style={st.kick}>{PROGRAMME}  ·  {(c.level ?? '').toUpperCase()}</Text>
          <Text style={st.h1}>{c.title}</Text>
          {c.subtitle ? <Text style={st.sub}>{c.subtitle}</Text> : null}
          <View style={st.meta}>
            <Meta icon="layers" text={`${lessons.length} lessons`} />
            {minutes ? <Meta icon="time" text={`${minutes} minutes`} /> : null}
            <Meta icon="videocam" text="Video, transcript, materials, quiz" />
          </View>
          <View style={st.priceRow}>
            {!STORE_APP ? <Text style={st.price}>{usd(c.price_usd)}</Text> : storeSale ? <Text style={st.price}>{storePrice}</Text> : null}
            {!open ? <Text style={st.soon}>Lessons being recorded</Text> : null}
          </View>
          {mine && open ? <View style={{ marginBottom: 10 }}><ProgressBar done={done.size} total={lessons.length} dark /></View> : null}
          {showCta ? <Btn label={ctaLabel} onPress={cta} disabled={buying || waiting || (mine && !open)} /> : null}
          {showCta ? <Text style={st.terms}>{COURSE_TERMS}</Text> : null}
          {mine && inst ? <Text style={st.inst}>Your place is from {inst}. {inst} sees your progress in this course.</Text> : null}
          {waiting && place?.code && place.amount_usd != null ? <Text style={st.inst}>Code {place.code} · {usd(place.amount_usd)} in place of {usd(place.list_price_usd ?? c.price_usd)}</Text> : null}
          {waiting ? (
            <Pressable onPress={async () => { await cancelPlaceRequest(c.id); load(); }} hitSlop={8} style={{ marginTop: 10, alignSelf: 'center' }}>
              <Text style={st.cancel}>Cancel my request</Text>
            </Pressable>
          ) : null}
          {!mine && open && lessons[0] ? (
            <Pressable onPress={() => router.push(session ? `/lesson/${lessons[0].id}` : '/sign-in')} style={st.preview}>
              <Ionicons name="play-circle" size={20} color={C.gold} />
              <Text style={st.previewT}>Watch the first lesson free</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={st.pad}>
          {c.summary ? <Text style={st.summary}>{c.summary}</Text> : null}
          {c.audience?.length ? (
            <>
              <Text style={st.h2}>Who it is for</Text>
              <View style={st.chips}>{c.audience.map((a) => <View key={a} style={st.chip}><Text style={st.chipT}>{a}</Text></View>)}</View>
            </>
          ) : null}
          {c.outcomes?.length ? (
            <>
              <Text style={st.h2}>What you will be able to do</Text>
              {c.outcomes.map((o) => (
                <View key={o} style={st.out}><Ionicons name="checkmark-circle" size={18} color={C.goldDeep} style={{ marginTop: 2 }} /><Text style={st.outT}>{o}</Text></View>
              ))}
            </>
          ) : null}

          <Text style={st.h2}>The lessons</Text>
          <View style={st.lessons}>
            {lessons.map((l) => {
              const canOpen = open && (mine || l.is_preview);
              const isDone = done.has(l.id);
              return (
                <Pressable key={l.id} disabled={!canOpen} onPress={() => router.push(session ? `/lesson/${l.id}` : '/sign-in')}
                  style={({ pressed }) => [st.lesson, pressed && { backgroundColor: 'rgba(227,194,88,0.12)' }]}>
                  <View style={[st.num, isDone && { backgroundColor: C.gold, borderColor: C.gold }]}>
                    {isDone ? <Ionicons name="checkmark" size={16} color={C.depth} /> : <Text style={st.numT}>{l.position}</Text>}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.lT}>{l.title}</Text>
                    {l.summary ? <Text style={st.lS}>{l.summary}</Text> : null}
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 3 }}>
                      {l.minutes ? <Text style={st.lM}>{l.minutes} min</Text> : null}
                      {l.is_preview && open && !mine ? <Text style={[st.lM, { color: C.goldDeep }]}>FREE PREVIEW</Text> : null}
                    </View>
                  </View>
                  <Ionicons name={canOpen ? 'play' : open ? 'lock-closed' : 'time-outline'} size={18} color={canOpen ? C.earth : C.muted} style={{ marginTop: 4 }} />
                </Pressable>
              );
            })}
          </View>

          <View style={{ marginTop: 18 }}><TeacherCard full /></View>

          {!STORE_APP ? (
            <View style={st.live}>
              <Text style={st.liveH}>Teach this course live for your institution</Text>
              <Text style={st.liveL}>For a university class, a foundation’s board and team, or a bank preparing an issue: online or on site, with a price quoted for your institution.</Text>
              <Btn small kind="gline" label="Ask for a live course" onPress={() => router.push(session ? `/courses-live?course=${c.id}` : '/sign-in')} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
            </View>
          ) : null}
          <Text style={st.ai}>{AI_NOTE}</Text>
        </View>
      </ScrollView>

      <Modal visible={asking} transparent animationType="fade" onRequestClose={closeAsk}>
        <Pressable style={st.scrim} onPress={closeAsk}>
          <Pressable style={st.sheet} onPress={() => {}}>
            <Text style={st.sheetK}>{open ? 'Request a place' : 'Reserve a place'}</Text>
            <Text style={st.sheetH}>{c.title}</Text>
            {applied ? (
              <View style={st.codeRow}>
                <Text style={st.was}>{usd(applied.list)}</Text>
                <Text style={st.sheetP}>{free ? 'Free' : usd(applied.price)}</Text>
              </View>
            ) : <Text style={st.sheetP}>{usd(c.price_usd)}</Text>}
            {!STORE_APP ? (
              applied ? (
                <View style={st.codeOk}>
                  <Ionicons name="pricetag" size={16} color={C.goldDeep} />
                  <Text style={st.codeOkT}>Code {applied.code} · {offLabel(applied)}</Text>
                  <Pressable onPress={() => { setCodeCheck(null); setCode(''); }} hitSlop={8}><Text style={st.codeLink}>Remove</Text></Pressable>
                </View>
              ) : codeOpen ? (
                <View style={{ gap: 4, marginBottom: 4 }}>
                  <View style={st.codeRow}>
                    <TextInput value={code} onChangeText={(t) => { setCode(t.toUpperCase()); if (codeCheck) setCodeCheck(null); }} placeholder="Your code"
                      placeholderTextColor={C.muted} autoCapitalize="characters" autoCorrect={false} maxLength={30} onSubmitEditing={tryCode}
                      style={[st.input, st.codeIn]} />
                    <Btn small label={checking ? 'Checking…' : 'Apply'} onPress={tryCode} disabled={checking || !code.trim()} />
                  </View>
                  {codeCheck && !codeCheck.ok ? <Text style={st.codeBad}>{codeCheck.message}</Text> : null}
                </View>
              ) : (
                <Pressable onPress={() => setCodeOpen(true)} hitSlop={8} style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
                  <Text style={st.codeLink}>Have a code?</Text>
                </Pressable>
              )
            ) : null}
            <Text style={st.sheetL}>
              {free
                ? (open ? 'Your code gives you a free place. Every lesson opens as soon as you take it.' : 'Your code gives you a free place. You will be told as soon as the course opens.')
                : open
                ? 'Perfect Nations will confirm your place and send you the payment details. Every lesson opens as soon as your place is confirmed.'
                : 'The lessons are being recorded. Perfect Nations will send you the payment details, and tell you as soon as the course opens.'}
            </Text>
            <TextInput value={note} onChangeText={setNote} placeholder="Your institution or a note (optional)" placeholderTextColor={C.muted}
              style={st.input} multiline maxLength={1000} />
            <Btn label={busy ? 'Sending…' : free ? 'Take my free place' : 'Send my request'} onPress={send} disabled={busy} />
            <Btn label="Not now" kind="line" onPress={closeAsk} style={{ marginTop: 8 }} />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function Meta({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }) {
  return <View style={st.metaI}><Ionicons name={icon} size={14} color={C.gold} /><Text style={st.metaT}>{text}</Text></View>;
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, padding: 18, paddingTop: 20, borderBottomWidth: 3, borderColor: C.gold },
  kick: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.8, textTransform: 'uppercase', color: C.gold },
  h1: { fontFamily: F.head, fontSize: 34, lineHeight: 35, color: C.ivory, marginTop: 6 },
  sub: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 22, color: 'rgba(244,236,216,0.88)', marginTop: 4 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  metaI: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaT: { fontFamily: F.bodySemi, fontSize: 14, color: 'rgba(244,236,216,0.9)' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 12, marginBottom: 12 },
  price: { fontFamily: F.head, fontSize: 32, color: C.gold },
  soon: { fontFamily: F.head, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: 'rgba(244,236,216,0.75)' },
  cancel: { fontFamily: F.bodySemi, fontSize: 14, color: 'rgba(244,236,216,0.8)', textDecorationLine: 'underline' },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 12 },
  previewT: { fontFamily: F.head, fontSize: 15, letterSpacing: 0.8, textTransform: 'uppercase', color: C.gold },
  pad: { paddingHorizontal: 14, paddingTop: 14 },
  summary: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 24, color: C.ink },
  h2: { fontFamily: F.head, fontSize: 22, color: C.earth, marginTop: 18, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  chipT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  out: { flexDirection: 'row', gap: 8, marginBottom: 7 },
  outT: { flex: 1, fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  lessons: { backgroundColor: C.paper, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  lesson: { flexDirection: 'row', gap: 12, padding: 13, borderBottomWidth: 1, borderColor: C.line },
  num: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: C.earth, alignItems: 'center', justifyContent: 'center' },
  numT: { fontFamily: F.head, fontSize: 15, color: C.earth },
  lT: { fontFamily: F.head, fontSize: 18, lineHeight: 20, color: C.earth },
  lS: { fontFamily: F.body, fontSize: 14.5, lineHeight: 19, color: C.muted, marginTop: 2 },
  lM: { fontFamily: F.head, fontSize: 12, letterSpacing: 1, color: C.terracotta },
  live: { marginTop: 18, padding: 15, borderRadius: 16, backgroundColor: C.depth, gap: 4 },
  liveH: { fontFamily: F.head, fontSize: 21, color: C.ivory },
  liveL: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: 'rgba(244,236,216,0.9)' },
  ai: { fontFamily: F.body, fontSize: 13, color: C.muted, lineHeight: 18, marginTop: 14, textAlign: 'center' },
  scrim: { flex: 1, backgroundColor: 'rgba(8,42,48,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.ivory, padding: 18, paddingBottom: 30, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 3, borderColor: C.gold, gap: 6, maxWidth: 640, width: '100%', alignSelf: 'center' },
  sheetK: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase', color: C.terracotta },
  sheetH: { fontFamily: F.head, fontSize: 24, color: C.earth },
  sheetP: { fontFamily: F.head, fontSize: 24, color: C.goldDeep },
  sheetL: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink, marginBottom: 4 },
  terms: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: 'rgba(244,236,216,0.78)', marginTop: 10, textAlign: 'center' },
  inst: { fontFamily: F.bodySemi, fontSize: 14, lineHeight: 19, color: 'rgba(244,236,216,0.88)', marginTop: 10, textAlign: 'center' },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  was: { fontFamily: F.head, fontSize: 20, color: C.muted, textDecorationLine: 'line-through' },
  codeIn: { flex: 1, minHeight: 0, marginBottom: 0, paddingVertical: 8, letterSpacing: 1 },
  codeOk: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: 'rgba(227,194,88,0.18)' },
  codeOkT: { flex: 1, fontFamily: F.bodySemi, fontSize: 15, color: C.goldDeep },
  codeLink: { fontFamily: F.bodySemi, fontSize: 15, color: C.goldDeep, textDecorationLine: 'underline' },
  codeBad: { fontFamily: F.body, fontSize: 14, color: C.danger },
  input: { minHeight: 70, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.paper, padding: 10, fontFamily: F.body, fontSize: 16, color: C.ink, textAlignVertical: 'top', marginBottom: 8 },
});
