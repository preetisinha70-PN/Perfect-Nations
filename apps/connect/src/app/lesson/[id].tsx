// A lesson: Preeti Sinha's video, then the lesson in four parts: the key points, the full transcript, the materials
// (figures with their sources, readings and files), and a short quiz. Finishing the quiz marks the lesson done.
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { TEACHER, completeLesson, fetchLesson, openMaterial, type Course, type Lesson, type LessonContent, type QuizItem } from '../../lib/courses';
import { Btn, Empty, Loading } from '../../components/ui';

type Data = NonNullable<Awaited<ReturnType<typeof fetchLesson>>>;
const PARTS = ['Lesson', 'Transcript', 'Materials', 'Quiz'] as const;
type Part = (typeof PARTS)[number];

export default function LessonPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [d, setD] = useState<Data | null | undefined>(undefined);
  const [part, setPart] = useState<Part>('Lesson');
  const [done, setDone] = useState(false);
  const load = useCallback(async () => { setD(await fetchLesson(String(id))); }, [id]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { setPart('Lesson'); setDone(false); }, [id]);

  if (d === undefined) return <Loading />;
  if (d === null) return <Empty title="Lesson not found" action={<Btn label="All courses" onPress={() => router.navigate('/courses')} />} />;
  const { lesson, course, siblings, content, video } = d;
  const idx = siblings.findIndex((s) => s.id === lesson.id);
  const next = siblings[idx + 1];

  const finish = async (score?: number, total?: number) => {
    if (!session) return;
    try { await completeLesson(lesson.id, session.user.id, score, total); setDone(true); } catch { /* the lesson stays open */ }
  };

  return (
    <>
      <Stack.Screen options={{ title: `Lesson ${lesson.position}` }} />
      <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={{ paddingBottom: 40 }}>
        {video ? <LessonVideo uri={video} /> : <StudioCard lesson={lesson} course={course} content={content} />}

        <View style={st.head}>
          <Pressable onPress={() => router.push(`/course/${course.id}`)} hitSlop={6}><Text style={st.kick}>{course.title}  ·  Lesson {lesson.position} of {siblings.length}</Text></Pressable>
          <Text style={st.h1}>{lesson.title}</Text>
          {lesson.summary ? <Text style={st.sub}>{lesson.summary}</Text> : null}
        </View>

        {!content ? (
          <Locked course={course} signedIn={!!session} />
        ) : (
          <>
            <View style={st.tabs}>
              {PARTS.map((p) => (
                <Pressable key={p} onPress={() => setPart(p)} style={[st.tab, part === p && st.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: part === p }}>
                  <Text style={[st.tabT, part === p && { color: C.depth }]}>{p}</Text>
                </Pressable>
              ))}
            </View>
            <View style={st.pad}>
              {part === 'Lesson' ? <Overview c={content} /> : null}
              {part === 'Transcript' ? <Transcript text={content.transcript} /> : null}
              {part === 'Materials' ? <Materials c={content} /> : null}
              {part === 'Quiz' ? <Quiz items={content.quiz} onDone={(s, t) => finish(s, t)} /> : null}

              <View style={st.end}>
                {done ? <Text style={st.doneT}><Ionicons name="checkmark-circle" size={16} color={C.goldDeep} /> Lesson done</Text>
                  : <Btn kind="line" label="Mark this lesson done" onPress={() => finish()} />}
                {next ? <Btn label={`Next: Lesson ${next.position}`} onPress={() => router.replace(`/lesson/${next.id}`)} />
                  : <Btn label="Back to the course" onPress={() => router.push(`/course/${course.id}`)} />}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}

function LessonVideo({ uri }: { uri: string }) {
  const { width } = useWindowDimensions();
  const player = useVideoPlayer(uri, (p) => { p.loop = false; });
  const w = Math.min(width, 960);
  return (
    <View style={{ backgroundColor: '#000', alignItems: 'center' }}>
      <VideoView player={player} style={{ width: w, height: (w * 9) / 16 }} nativeControls allowsPictureInPicture contentFit="contain" />
    </View>
  );
}

// Until a lesson's video is uploaded, the top of the page is a title card with the lesson's headline figure.
function StudioCard({ lesson, course, content }: { lesson: Lesson; course: Course; content: LessonContent | null }) {
  const fig = content?.figures?.[0];
  return (
    <View style={st.studio}>
      <Text style={st.sKick}>{TEACHER.name}  ·  Lesson {lesson.position}</Text>
      {fig ? (
        <>
          <Text style={st.sFig}>{fig.value}</Text>
          <Text style={st.sFigL}>{fig.label}</Text>
        </>
      ) : <Text style={st.sFig}>{course.title}</Text>}
      <View style={st.sRule} />
      <Text style={st.sNote}>{content ? 'The video of this lesson is being recorded. The full lesson is below: key points, transcript, materials and quiz.' : 'Video lesson'}</Text>
    </View>
  );
}

function Locked({ course, signedIn }: { course: Course; signedIn: boolean }) {
  return (
    <View style={[st.pad, { alignItems: 'center', gap: 8, paddingTop: 22 }]}>
      <Ionicons name="lock-closed" size={28} color={C.goldDeep} />
      <Text style={st.lockH}>{signedIn ? 'This lesson opens with a place in the course' : 'Join Perfect Nations, free, to watch the first lesson'}</Text>
      <Btn label={signedIn ? 'See the course' : 'Join or sign in'} onPress={() => router.push(signedIn ? `/course/${course.id}` : '/sign-in')} />
    </View>
  );
}

function Overview({ c }: { c: LessonContent }) {
  return (
    <View style={{ gap: 14 }}>
      {c.takeaways?.length ? (
        <View>
          <Text style={st.h2}>Key points</Text>
          {c.takeaways.map((t, i) => (
            <View key={i} style={st.pt}><View style={st.dot} /><Text style={st.ptT}>{t}</Text></View>
          ))}
        </View>
      ) : null}
      {c.figures?.length ? (
        <View>
          <Text style={st.h2}>The figures</Text>
          <View style={st.figs}>
            {c.figures.map((f, i) => (
              <View key={i} style={st.fig}>
                <Text style={st.figV}>{f.value}</Text>
                <Text style={st.figL}>{f.label}</Text>
                {f.source ? <Text style={st.figS}>{f.source}</Text> : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Transcript({ text }: { text: string | null }) {
  if (!text) return <Text style={st.p}>The transcript will appear here.</Text>;
  return (
    <View>
      <Text style={st.h2}>Transcript</Text>
      {text.split(/\n{2,}/).map((p, i) => <Text key={i} style={st.p}>{p}</Text>)}
    </View>
  );
}

function Materials({ c }: { c: LessonContent }) {
  return (
    <View style={{ gap: 14 }}>
      {c.materials?.length ? (
        <View>
          <Text style={st.h2}>Files</Text>
          {c.materials.map((m) => (
            <Pressable key={m.path} style={st.link} onPress={async () => { const u = await openMaterial(m.path); if (u) Linking.openURL(u); }}>
              <Ionicons name="document-text" size={18} color={C.earth} /><Text style={st.linkT}>{m.title}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {c.readings?.length ? (
        <View>
          <Text style={st.h2}>Read the sources</Text>
          {c.readings.map((r) => (
            <Pressable key={r.url} style={st.link} onPress={() => Linking.openURL(r.url)}>
              <Ionicons name="open-outline" size={18} color={C.earth} /><Text style={st.linkT}>{r.title}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {c.figures?.length ? (
        <View>
          <Text style={st.h2}>Where each figure comes from</Text>
          {c.figures.filter((f) => f.source).map((f, i) => <Text key={i} style={st.src}><Text style={{ fontFamily: F.bodySemi }}>{f.value}</Text>, {f.label}: {f.source}</Text>)}
        </View>
      ) : null}
    </View>
  );
}

function Quiz({ items, onDone }: { items: QuizItem[]; onDone: (score: number, total: number) => void }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [saved, setSaved] = useState(false);
  const answered = Object.keys(picked).length;
  const score = items.reduce((a, q, i) => a + (picked[i] === q.answer ? 1 : 0), 0);
  useEffect(() => {
    if (!saved && items.length && answered === items.length) { setSaved(true); onDone(score, items.length); }
  }, [answered, items.length, saved, score, onDone]);
  if (!items?.length) return <Text style={st.p}>There is no quiz for this lesson.</Text>;
  return (
    <View style={{ gap: 16 }}>
      <Text style={st.h2}>Check what you learned</Text>
      {items.map((q, i) => {
        const p = picked[i];
        return (
          <View key={i} style={st.q}>
            <Text style={st.qT}>{i + 1}. {q.q}</Text>
            {q.options.map((o, j) => {
              const chosen = p === j;
              const right = p !== undefined && j === q.answer;
              return (
                <Pressable key={j} disabled={p !== undefined} onPress={() => setPicked((x) => ({ ...x, [i]: j }))}
                  style={[st.opt, right && st.optRight, chosen && j !== q.answer && st.optWrong]}>
                  <Ionicons name={right ? 'checkmark-circle' : chosen ? 'close-circle' : 'ellipse-outline'} size={18} color={right ? '#1E7A4B' : chosen ? C.danger : C.muted} />
                  <Text style={st.optT}>{o}</Text>
                </Pressable>
              );
            })}
            {p !== undefined && q.why ? <Text style={st.why}><Text style={{ fontFamily: F.bodySemi }}>{p === q.answer ? 'Right. ' : 'Not quite. '}</Text>{q.why}</Text> : null}
          </View>
        );
      })}
      {answered === items.length ? (
        <View style={st.score}><Text style={st.scoreT}>{score} of {items.length} right</Text><Text style={st.scoreL}>Your result is saved, and the lesson is marked done.</Text></View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  studio: { backgroundColor: C.depth, paddingHorizontal: 20, paddingVertical: 26, minHeight: 210, justifyContent: 'center', borderBottomWidth: 3, borderColor: C.gold },
  sKick: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 2, textTransform: 'uppercase', color: C.gold },
  sFig: { fontFamily: F.head, fontSize: 52, lineHeight: 54, color: C.ivory, marginTop: 8 },
  sFigL: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 22, color: 'rgba(244,236,216,0.9)' },
  sRule: { width: 56, height: 3, backgroundColor: C.gold, marginVertical: 12 },
  sNote: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: 'rgba(244,236,216,0.75)' },
  head: { paddingHorizontal: 14, paddingTop: 14 },
  kick: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.terracotta },
  h1: { fontFamily: F.head, fontSize: 30, lineHeight: 31, color: C.earth, marginTop: 4 },
  sub: { fontFamily: F.bodyMed, fontSize: 16, lineHeight: 21, color: C.muted, marginTop: 4 },
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, marginTop: 14 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, alignItems: 'center' },
  tabOn: { backgroundColor: C.gold, borderColor: C.gold },
  tabT: { fontFamily: F.head, fontSize: 14, letterSpacing: 0.6, textTransform: 'uppercase', color: C.earth },
  pad: { paddingHorizontal: 14, paddingTop: 14 },
  h2: { fontFamily: F.head, fontSize: 21, color: C.earth, marginBottom: 8 },
  pt: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  dot: { width: 7, height: 7, backgroundColor: C.gold, transform: [{ rotate: '45deg' }], marginTop: 8 },
  ptT: { flex: 1, fontFamily: F.body, fontSize: 16.5, lineHeight: 23, color: C.ink },
  figs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  fig: { flexGrow: 1, flexBasis: 150, padding: 12, borderRadius: 14, backgroundColor: C.earth },
  figV: { fontFamily: F.head, fontSize: 26, color: C.gold },
  figL: { fontFamily: F.body, fontSize: 14, lineHeight: 18, color: 'rgba(244,236,216,0.92)' },
  figS: { fontFamily: F.bodySemi, fontSize: 11.5, letterSpacing: 0.4, color: 'rgba(227,194,88,0.85)', marginTop: 5, textTransform: 'uppercase' },
  p: { fontFamily: F.body, fontSize: 17, lineHeight: 25, color: C.ink, marginBottom: 12 },
  link: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line },
  linkT: { flex: 1, fontFamily: F.bodySemi, fontSize: 15.5, lineHeight: 20, color: C.earth, textDecorationLine: 'underline' },
  src: { fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.muted, marginBottom: 5 },
  q: { backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, gap: 6 },
  qT: { fontFamily: F.bodySemi, fontSize: 16.5, lineHeight: 22, color: C.earth, marginBottom: 2 },
  opt: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 9, borderRadius: 10, borderWidth: 1, borderColor: C.line },
  optRight: { borderColor: '#1E7A4B', backgroundColor: 'rgba(30,122,75,0.08)' },
  optWrong: { borderColor: C.danger, backgroundColor: 'rgba(155,44,44,0.06)' },
  optT: { flex: 1, fontFamily: F.body, fontSize: 15.5, lineHeight: 20, color: C.ink },
  why: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.ink, marginTop: 4 },
  score: { backgroundColor: C.earth, borderRadius: 14, padding: 14 },
  scoreT: { fontFamily: F.head, fontSize: 26, color: C.gold },
  scoreL: { fontFamily: F.body, fontSize: 15, color: 'rgba(244,236,216,0.9)' },
  end: { gap: 10, marginTop: 22 },
  doneT: { fontFamily: F.head, fontSize: 16, letterSpacing: 0.8, textTransform: 'uppercase', color: C.goldDeep, textAlign: 'center' },
  lockH: { fontFamily: F.head, fontSize: 22, color: C.earth, textAlign: 'center' },
});
