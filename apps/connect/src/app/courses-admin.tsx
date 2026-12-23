// Courses, for admins: confirm or decline places, answer requests to teach live, and put each lesson's video in place
// (an MP4 made with HeyGen or Higgsfield, uploaded to the private bucket, or a link to a video hosted elsewhere).
// 19 Dec 2026: Codes (discount codes) and Institutions (places an institution buys for its people).
import React, { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { C, F, ago } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import {
  decidePlace, fetchCodes, fetchInstitutions, fetchLiveRequests, fetchPlaces, setLessonVideoLink, setLiveRequestStatus, uploadLessonVideo, usd,
  type Course, type DiscountCode, type Institution, type Lesson, type LiveRequest, type PlaceRow,
} from '../lib/courses';
import { Btn, Empty, Loading } from '../components/ui';
import { CodesPanel } from '../components/CoursesAdminCodes';
import { InstitutionsPanel } from '../components/CoursesAdminInstitutions';

type VideoRow = Lesson & { course: { title: string; status: string } | null; content: { video_path: string | null; video_url: string | null } | null };
const PARTS = ['Places', 'Institutions', 'Codes', 'Live requests', 'Videos'] as const;

function say(t: string, l = '') { if (Platform.OS === 'web') window.alert(l ? `${t}\n\n${l}` : t); else Alert.alert(t, l); }

export default function CoursesAdmin() {
  const { me } = useAuth();
  const [part, setPart] = useState<(typeof PARTS)[number]>('Places');
  const [places, setPlaces] = useState<PlaceRow[] | null>(null);
  const [live, setLive] = useState<LiveRequest[]>([]);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [insts, setInsts] = useState<Institution[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!me?.is_admin) return;
    const [p, l, v, k, i, c] = await Promise.all([
      fetchPlaces().catch(() => []),
      fetchLiveRequests().catch(() => []),
      supabase.from('course_lessons').select('*, course:courses(title, status), content:course_lesson_content(video_path, video_url)').order('course_id').order('position'),
      fetchCodes().catch(() => []),
      fetchInstitutions().catch(() => []),
      supabase.from('courses').select('*').neq('status', 'hidden').order('position'),
    ]);
    setPlaces(p); setLive(l); setCodes(k); setInsts(i); setCourses((c.data ?? []) as Course[]);
    setVideos(((v.data ?? []) as unknown as VideoRow[]).filter((r) => r.course?.status === 'open'));
  }, [me]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!me?.is_admin) return <Empty title="For admins only" />;
  if (!places) return <Loading />;
  const waiting = places.filter((p) => p.status === 'requested');
  const active = places.filter((p) => p.status === 'active');
  const newLive = live.filter((r) => r.status === 'new').length;

  const decide = async (p: PlaceRow, ok: boolean) => {
    setBusy(p.course_id + p.member_id);
    try { await decidePlace(p.course_id, p.member_id, ok, ok ? p.amount_usd ?? p.course?.price_usd : undefined); await load(); }
    catch (e) { say('Could not save', (e as Error).message); } finally { setBusy(null); }
  };

  const upload = async (l: VideoRow) => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['video/mp4', 'video/quicktime', 'video/webm'], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    setBusy(l.id);
    try {
      const body: Blob | ArrayBuffer = (a as unknown as { file?: File }).file ?? await (await fetch(a.uri)).arrayBuffer();
      await uploadLessonVideo(l, body, a.name ?? 'lesson.mp4', a.mimeType ?? 'video/mp4');
      await load();
      say('Video in place', `Lesson ${l.position} of “${l.course?.title}” now plays its video.`);
    } catch (e) {
      say('The upload did not finish', `${(e as Error).message}\n\nIf the file is large, export it at 720p and try again.`);
    } finally { setBusy(null); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.earth} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -14 }} contentContainerStyle={st.tabs}>
        {PARTS.map((p) => {
          const n = p === 'Places' ? waiting.length : p === 'Live requests' ? newLive : 0;
          return (
            <Pressable key={p} onPress={() => setPart(p)} style={[st.tab, part === p && st.tabOn]}>
              <Text style={[st.tabT, part === p && { color: C.depth }]}>{p}{n ? ` (${n})` : ''}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {part === 'Places' ? (
        <>
          <Text style={st.h2}>Waiting for a decision</Text>
          <Text style={st.l}>Confirm a place once payment is agreed; every lesson then opens to the Co-Designer, who is told in the app and by email.</Text>
          {!waiting.length ? <Text style={st.none}>No requests waiting.</Text> : null}
          {waiting.map((p) => (
            <View key={p.course_id + p.member_id} style={st.card}>
              <Pressable onPress={() => router.push(`/member/${p.member_id}`)}><Text style={st.who}>{p.member?.display_name ?? 'A Co-Designer'}</Text></Pressable>
              {p.member?.headline || p.member?.institution ? <Text style={st.meta}>{[p.member?.headline, p.member?.institution].filter(Boolean).join(' · ')}</Text> : null}
              <Text style={st.what}>{p.course?.title}  ·  {p.code && p.amount_usd != null ? `${usd(p.amount_usd)} with code ${p.code} (in place of ${usd(p.list_price_usd ?? p.course?.price_usd ?? 0)})` : p.course ? usd(p.course.price_usd) : ''}</Text>
              {p.note ? <Text style={st.note}>“{p.note}”</Text> : null}
              <Text style={st.meta}>Asked {ago(p.requested_at)}</Text>
              <View style={st.row}>
                <Btn small label="Confirm the place" onPress={() => decide(p, true)} disabled={busy === p.course_id + p.member_id} />
                <Btn small kind="line" label="Decline" onPress={() => decide(p, false)} disabled={busy === p.course_id + p.member_id} />
              </View>
            </View>
          ))}
          <Text style={[st.h2, { marginTop: 18 }]}>Co-Designers with a place ({active.length})</Text>
          {active.map((p) => (
            <View key={'a' + p.course_id + p.member_id} style={st.line}>
              <Text style={st.lineT}><Text style={{ fontFamily: F.bodySemi }}>{p.member?.display_name ?? 'A Co-Designer'}</Text>  ·  {p.course?.title}{p.institution ? `  ·  from ${p.institution.name}` : p.code ? `  ·  code ${p.code}${p.amount_usd === 0 ? ', free' : ''}` : p.source === 'play' ? '  ·  Google Play' : ''}</Text>
            </View>
          ))}
        </>
      ) : null}

      {part === 'Codes' ? <CodesPanel codes={codes} courses={courses} reload={load} /> : null}
      {part === 'Institutions' ? <InstitutionsPanel rows={insts} courses={courses} codes={codes} reload={load} /> : null}

      {part === 'Live requests' ? (
        <>
          <Text style={st.h2}>Requests to teach live</Text>
          {!live.length ? <Text style={st.none}>No requests yet.</Text> : null}
          {live.map((r) => (
            <View key={r.id} style={[st.card, r.status !== 'new' && { opacity: 0.7 }]}>
              <Text style={st.what}>{r.organisation}</Text>
              <Pressable onPress={() => router.push(`/member/${r.member_id}`)}><Text style={st.who}>{r.member?.display_name ?? 'A Co-Designer'}{r.role ? `, ${r.role}` : ''}</Text></Pressable>
              <Text style={st.meta}>{r.course?.title ?? 'A course shaped for them'}  ·  {r.format === 'on_site' ? 'On site' : r.format === 'online' ? 'Online' : 'Online or on site'}{r.group_size ? `  ·  ${r.group_size} people` : ''}{r.timing ? `  ·  ${r.timing}` : ''}</Text>
              {r.message ? <Text style={st.note}>“{r.message}”</Text> : null}
              <Text style={st.meta}>{r.status === 'new' ? 'New' : r.status === 'replied' ? 'Replied' : 'Closed'}  ·  {ago(r.created_at)}</Text>
              <View style={st.row}>
                <Btn small label="Open profile" onPress={() => router.push(`/member/${r.member_id}`)} />
                {r.status === 'new' ? <Btn small kind="line" label="Mark replied" onPress={async () => { await setLiveRequestStatus(r.id, 'replied'); load(); }} /> : null}
                {r.status !== 'closed' ? <Btn small kind="line" label="Close" onPress={async () => { await setLiveRequestStatus(r.id, 'closed'); load(); }} /> : null}
              </View>
            </View>
          ))}
        </>
      ) : null}

      {part === 'Videos' ? (
        <>
          <Text style={st.h2}>Lesson videos</Text>
          <Text style={st.l}>Upload the MP4 of each lesson (made with HeyGen or Higgsfield from the lesson’s transcript), or paste a link to a video hosted elsewhere. Co-Designers with a place see it at once.</Text>
          {videos.map((v) => {
            const has = v.content?.video_path || v.content?.video_url;
            return (
              <View key={v.id} style={st.vid}>
                <Ionicons name={has ? 'checkmark-circle' : 'videocam-outline'} size={20} color={has ? '#1E7A4B' : C.muted} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={st.vidT}>{v.course?.title}: {v.position}. {v.title}</Text>
                  <Text style={st.meta}>{has ? (v.content?.video_path ? 'Video uploaded' : 'Video link set') : 'No video yet'}</Text>
                  {link?.id === v.id ? (
                    <View style={{ gap: 6 }}>
                      <TextInput value={link.url} onChangeText={(url) => setLink({ id: v.id, url })} placeholder="https://…" placeholderTextColor={C.muted} style={st.in} autoCapitalize="none" />
                      <View style={st.row}>
                        <Btn small label="Save the link" onPress={async () => {
                          if (!/^https:\/\//.test(link.url.trim())) { say('Please paste a link that starts with https://'); return; }
                          await setLessonVideoLink(v.id, link.url.trim()); setLink(null); load();
                        }} />
                        <Btn small kind="line" label="Cancel" onPress={() => setLink(null)} />
                      </View>
                    </View>
                  ) : (
                    <View style={st.row}>
                      <Btn small label={busy === v.id ? 'Uploading…' : has ? 'Replace the video' : 'Upload a video'} onPress={() => upload(v)} disabled={busy === v.id} />
                      <Btn small kind="line" label="Use a link" onPress={() => setLink({ id: v.id, url: v.content?.video_url ?? '' })} />
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </>
      ) : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, marginBottom: 12 },
  tab: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, alignItems: 'center' },
  tabOn: { backgroundColor: C.gold, borderColor: C.gold },
  tabT: { fontFamily: F.head, fontSize: 13.5, letterSpacing: 0.5, textTransform: 'uppercase', color: C.earth },
  h2: { fontFamily: F.head, fontSize: 22, color: C.earth, marginBottom: 4 },
  l: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.muted, marginBottom: 10 },
  none: { fontFamily: F.body, fontSize: 15, color: C.muted, marginVertical: 8 },
  card: { backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, gap: 3, marginBottom: 10 },
  who: { fontFamily: F.head, fontSize: 19, color: C.earth },
  what: { fontFamily: F.head, fontSize: 17, color: C.goldDeep },
  meta: { fontFamily: F.body, fontSize: 14, color: C.muted },
  note: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.ink, fontStyle: 'italic' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  line: { paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line },
  lineT: { fontFamily: F.body, fontSize: 15, color: C.ink },
  vid: { flexDirection: 'row', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderColor: C.line },
  vidT: { fontFamily: F.bodySemi, fontSize: 15.5, lineHeight: 20, color: C.earth },
  in: { borderWidth: 1, borderColor: C.line, borderRadius: 10, backgroundColor: C.paper, paddingHorizontal: 10, paddingVertical: 8, fontFamily: F.body, fontSize: 15, color: C.ink },
});
