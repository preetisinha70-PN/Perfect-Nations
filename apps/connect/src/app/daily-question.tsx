// The Question of the Day, for the Steward-General: each morning pn-daily-question drafts three questions about
// the assets of three nations, with their pictures (since 22 Dec 2026; deals are discussed under each deal) (she is told in the app and by email). She posts one as written, edits it first, or writes her own.
// Nothing is posted until she chooses. Preeti Sinha, President and CEO, 17 Dec 2026: "Yes, please go ahead and
// build it" (posted only after she approves it).
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { C, F, dayText } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { fetchQuestionOfDay } from '../lib/data';
import type { AssetPicture, Post } from '../lib/types';
import { assetPhotos, PostPhotos } from '../components/Photos';
import { Btn, Empty, Kicker, Loading } from '../components/ui';

type Draft = { id: number; day: string; body: string; why: string | null; status: string; pictures: AssetPicture[] | null; source_url: string | null };
const MAX = 300;

export default function DailyQuestion() {
  const { me } = useAuth();
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [text, setText] = useState<Record<number, string>>({});
  const [own, setOwn] = useState('');
  const [today, setToday] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data }, q] = await Promise.all([
      supabase.from('daily_question_drafts').select('id, day, body, why, status, pictures, source_url').eq('status', 'draft').order('day', { ascending: false }).order('id').limit(9),
      fetchQuestionOfDay(),
    ]);
    const ds = (data as Draft[]) ?? [];
    setDrafts(ds);
    setText(Object.fromEntries(ds.map((d) => [d.id, d.body])));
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
  const dismiss = async (id: number) => {
    await supabase.rpc('dismiss_question_draft', { p_draft: id });
    setDrafts((o) => (o ?? []).filter((d) => d.id !== id));
  };

  if (!me?.is_admin) return <Empty title="For the Steward-General" line="The Question of the Day is chosen by the Steward-General." />;
  if (!drafts) return <Loading />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={st.h}>Question of the Day</Text>
      <Text style={st.l}>Three drafts arrive each morning, each about the assets of a different nation, with pictures. Post one as it is, edit it first, or write your own. It leads the Community tab for the day, and every answer is a comment.</Text>
      {today ? (
        <View style={st.today}>
          <Kicker style={{ color: C.gold }}>Posted · {dayText(today.featured_on)}</Kicker>
          <Text style={st.todayT}>{today.body}</Text>
          <Btn small kind="gold" label="Open it" onPress={() => router.push(`/post/${today.id}`)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
        </View>
      ) : null}
      {drafts.length ? drafts.map((d) => {
        const t = text[d.id] ?? d.body;
        return (
          <View key={d.id} style={st.card}>
            <Kicker>Draft · {dayText(d.day)}</Kicker>
            {d.pictures?.length ? <PostPhotos photos={assetPhotos(d.pictures)} /> : null}
            <TextInput value={t} onChangeText={(v) => setText((o) => ({ ...o, [d.id]: v }))} multiline maxLength={MAX} style={st.input} />
            {d.why ? <Text style={st.why}>The fact: {d.why}</Text> : null}
            {d.source_url ? <Text style={[st.why, { color: C.earth, textDecorationLine: 'underline' }]} accessibilityRole="link" onPress={() => Linking.openURL(d.source_url!)}>Check the source</Text> : null}
            <View style={st.row}>
              <Btn small label="Post this question" onPress={() => post(d.id, t)} disabled={busy} style={{ flex: 1 }} />
              <Btn small kind="line" label="Dismiss" onPress={() => dismiss(d.id)} disabled={busy} />
            </View>
          </View>
        );
      }) : <Text style={st.l}>No drafts waiting. The next three arrive tomorrow morning.</Text>}
      <View style={st.card}>
        <Kicker>Or write your own</Kicker>
        <TextInput value={own} onChangeText={setOwn} multiline maxLength={MAX} placeholder="Your question for the community" placeholderTextColor={C.muted} style={st.input} />
        <Text style={st.count}>{own.length} / {MAX}</Text>
        <Btn small label="Post my question" onPress={() => post(null, own)} disabled={busy || own.trim().length < 3} style={{ alignSelf: 'flex-start' }} />
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.head, fontSize: 30, color: C.earth },
  l: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink },
  today: { padding: 14, borderRadius: 18, backgroundColor: C.earth, borderWidth: 2, borderColor: C.gold },
  todayT: { fontFamily: F.head, fontSize: 22, lineHeight: 26, color: C.ivory, marginTop: 6 },
  card: { padding: 14, borderRadius: 18, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold, gap: 8 },
  input: { minHeight: 152, textAlignVertical: 'top', borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory, padding: 12, fontFamily: F.headSemi, fontSize: 19, lineHeight: 24, color: C.earth },
  why: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  count: { fontFamily: F.body, fontSize: 12.5, color: C.muted, alignSelf: 'flex-end' },
});
