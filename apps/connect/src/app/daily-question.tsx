// The Question of the Day, for the Steward-General: each morning pn-daily-question drafts three questions about
// the assets of three nations, with their pictures (since 22 Dec 2026; deals are discussed under each deal) (she is told in the app and by email). She posts one as written, edits it first, or writes her own.
// Nothing is posted until she chooses. Preeti Sinha, President and CEO, 17 Dec 2026: "Yes, please go ahead and
// build it" (posted only after she approves it).
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { C, F, dayText } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { fetchQuestionOfDay } from '../lib/data';
import type { AssetPicture, Post } from '../lib/types';
import { assetPhotos, PostPhotos } from '../components/Photos';
import { QUIZ_NAME } from '../components/Quiz';
import { Btn, Empty, Kicker, Loading } from '../components/ui';

type Draft = { id: number; day: string; body: string; why: string | null; status: string; qtype: 'day' | 'quiz'; choices: string[] | null; answer: number | null; pictures: AssetPicture[] | null; source_url: string | null };
const MAX = 300;

export default function DailyQuestion() {
  const { me } = useAuth();
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [text, setText] = useState<Record<number, string>>({});
  const [picks, setPicks] = useState<Record<number, string[]>>({});
  const [own, setOwn] = useState('');
  const [today, setToday] = useState<Post | null>(null);
  const [tab, setTab] = useState<'quiz' | 'day'>('quiz');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data }, q] = await Promise.all([
      supabase.from('daily_question_drafts').select('id, day, body, why, status, pictures, source_url, qtype, choices, answer').eq('status', 'draft').order('day', { ascending: false }).order('id').limit(40),
      fetchQuestionOfDay(),
    ]);
    const ds = (data as Draft[]) ?? [];
    setDrafts(ds);
    setText(Object.fromEntries(ds.map((d) => [d.id, d.body])));
    setPicks(Object.fromEntries(ds.filter((d) => d.choices).map((d) => [d.id, d.choices!])));
    setToday(q);
  }, []);
  useEffect(() => { if (me?.is_admin) load(); }, [me, load]);

  const post = async (draft: number | null, body: string) => {
    if (body.trim().length < 3) return notice('Write the question first');
    setBusy(true);
    const { data, error } = await supabase.rpc('post_question_of_day', { p_draft: draft, p_body: body.trim() });
    setBusy(false);
    if (error) return notice('Not posted', error.message);
    router.replace(`/post/${data as string}`);
  };
  const postQuiz = async (d: Draft) => {
    setBusy(true);
    const { data, error } = await supabase.rpc('post_asset_quiz', { p_draft: d.id, p_body: (text[d.id] ?? d.body).trim(), p_choices: picks[d.id] ?? d.choices });
    setBusy(false);
    if (error) return notice('Not posted', error.message);
    router.replace(`/post/${data as string}`);
  };
  const dismiss = async (id: number) => {
    await supabase.rpc('dismiss_question_draft', { p_draft: id });
    setDrafts((o) => (o ?? []).filter((d) => d.id !== id));
  };

  if (!me?.is_admin) return <Empty title="For the Steward-General" line="The Question of the Day is chosen by the Steward-General." />;
  if (!drafts) return <Loading />;
  const day = drafts.filter((d) => d.qtype !== 'quiz');
  const quiz = drafts.filter((d) => d.qtype === 'quiz');
  const card = (d: Draft) => {
    const t = text[d.id] ?? d.body;
    const isQuiz = d.qtype === 'quiz';
    return (
      <View key={d.id} style={st.card}>
        <Kicker>{[d.pictures?.[0]?.nation, `Draft · ${dayText(d.day)}`].filter(Boolean).join(' · ')}</Kicker>
        {d.pictures?.length ? <PostPhotos photos={assetPhotos(d.pictures)} /> : null}
        <QuestionBox value={t} onChange={(v) => setText((o) => ({ ...o, [d.id]: v }))} />
        {isQuiz ? (picks[d.id] ?? d.choices ?? []).map((c, i) => (
          <View key={i} style={[st.choice, i === d.answer && st.choiceOn]}>
            <Text style={st.letter}>{'ABC'[i]}</Text>
            <TextInput value={c} maxLength={80} style={st.choiceT} accessibilityLabel={`Answer ${'ABC'[i]}`}
              onChangeText={(v) => setPicks((o) => ({ ...o, [d.id]: (o[d.id] ?? d.choices ?? []).map((x, k) => (k === i ? v : x)) }))} />
            {i === d.answer ? <Text style={st.rightT}>Right answer</Text> : null}
          </View>
        )) : null}
        {d.why ? <Text style={st.why}>The fact: {d.why}</Text> : null}
        {d.source_url ? <Text style={[st.why, { color: C.earth, textDecorationLine: 'underline' }]} accessibilityRole="link" onPress={() => Linking.openURL(d.source_url!)}>Check the source</Text> : null}
        <View style={st.row}>
          <Btn small label="Post this question" onPress={() => (isQuiz ? postQuiz(d) : post(d.id, t))} disabled={busy} style={{ flex: 1 }} />
          <Btn small kind="line" label="Dismiss" onPress={() => dismiss(d.id)} disabled={busy} />
        </View>
      </View>
    );
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={st.tabs}>
        {([['quiz', QUIZ_NAME, quiz.length], ['day', 'Question of the Day', day.length]] as const).map(([k, label, count]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[st.tab, tab === k && st.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
            <Text style={[st.tabT, tab === k && { color: C.gold }]}>{label} ({count})</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'quiz' ? (
        <>
          <Text style={st.l}>One asset of one nation, three choices, one right answer. It shows in the Design Studio and stays on the nation’s page. Three drafts arrive each morning.</Text>
          {quiz.length ? quiz.map(card) : <Text style={st.l}>No drafts waiting. The next three arrive tomorrow morning.</Text>}
        </>
      ) : (<>
      <Text style={st.l}>An open question for everyone, shown in the Design Studio only. Three drafts arrive each morning. Post one as it is, edit it first, or write your own. It leads the Design Studio tab for the day, and every answer is a comment.</Text>
      {today ? (
        <View style={st.today}>
          <Kicker style={{ color: C.gold }}>Posted · {dayText(today.featured_on)}</Kicker>
          <Text style={st.todayT}>{today.body}</Text>
          <Btn small kind="gold" label="Open it" onPress={() => router.push(`/post/${today.id}`)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
        </View>
      ) : null}
      {day.length ? day.map(card) : <Text style={st.l}>No drafts waiting. The next three arrive tomorrow morning.</Text>}
      <View style={st.card}>
        <Kicker>Or write your own</Kicker>
        <QuestionBox value={own} onChange={setOwn} placeholder="Your question for the community" />
        <Text style={st.count}>{own.length} / {MAX}</Text>
        <Btn small label="Post my question" onPress={() => post(null, own)} disabled={busy || own.trim().length < 3} style={{ alignSelf: 'flex-start' }} />
      </View>
      </>)}
    </ScrollView>
  );
}

// The question, ready to edit, in a box that always fits its words with the same space above and below. A hidden copy of
// the words sets the height, so the box never cuts or scrolls them (Preeti Sinha, 22 Dec 2026: "The words are not
// centered in the boxes").
function QuestionBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <View style={st.box}>
      <Text style={[st.words, { opacity: 0 }]} aria-hidden importantForAccessibility="no-hide-descendants">{(value || placeholder || ' ') + (value.endsWith('\n') ? ' ' : '')}</Text>
      <TextInput value={value} onChangeText={onChange} multiline scrollEnabled={false} maxLength={MAX} placeholder={placeholder} placeholderTextColor={C.muted}
        accessibilityLabel="The question" style={[st.words, st.typing]} />
    </View>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.head, fontSize: 30, color: C.earth },
  l: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink },
  today: { padding: 14, borderRadius: 18, backgroundColor: C.earth, borderWidth: 2, borderColor: C.gold },
  todayT: { fontFamily: F.head, fontSize: 22, lineHeight: 26, color: C.ivory, marginTop: 6 },
  card: { padding: 14, borderRadius: 18, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold, gap: 8 },
  box: { borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory, overflow: 'hidden' },
  words: { paddingHorizontal: 12, paddingTop: 13, paddingBottom: 13, fontFamily: F.headSemi, fontSize: 19, lineHeight: 24, color: C.earth, includeFontPadding: false },
  typing: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, margin: 0, borderWidth: 0, textAlignVertical: 'top' },
  why: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, minHeight: 50, borderRadius: 16, borderWidth: 1.5, borderColor: C.gold, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 6 },
  tabOn: { backgroundColor: C.earth },
  tabT: { fontFamily: F.head, fontSize: 15.5, lineHeight: 18, color: C.earth, textAlign: 'center' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 12, minHeight: 44 },
  choiceOn: { borderColor: C.verified },
  letter: { fontFamily: F.head, fontSize: 16, color: C.goldDeep },
  choiceT: { flex: 1, minWidth: 0, fontFamily: F.bodyMed, fontSize: 16, color: C.ink, paddingVertical: 8 },
  rightT: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.verified },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  count: { fontFamily: F.body, fontSize: 12.5, color: C.muted, alignSelf: 'flex-end' },
});
