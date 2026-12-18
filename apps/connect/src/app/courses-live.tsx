// Ask for a course to be taught live, by Preeti Sinha, for a university, foundation or bank. The request reaches
// the admins in the bell and by email.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { askToTeachLive, type LiveRequest } from '../lib/courses';
import { Btn } from '../components/ui';

const FORMATS: { id: LiveRequest['format']; label: string }[] = [
  { id: 'online', label: 'Online' }, { id: 'on_site', label: 'On site' }, { id: 'either', label: 'Either' },
];

export default function CoursesLive() {
  const { course } = useLocalSearchParams<{ course?: string }>();
  const { session, me } = useAuth();
  const [list, setList] = useState<{ id: string; title: string }[]>([]);
  const [courseId, setCourseId] = useState<string | null>(course ? String(course) : null);
  const [org, setOrg] = useState(me?.institution ?? '');
  const [role, setRole] = useState(me?.headline ?? '');
  const [format, setFormat] = useState<LiveRequest['format']>('either');
  const [size, setSize] = useState('');
  const [timing, setTiming] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (!session) router.replace('/sign-in'); }, [session]);
  useEffect(() => {
    supabase.from('courses').select('id, title').neq('status', 'hidden').order('position').then(({ data }) => setList((data ?? []) as { id: string; title: string }[]));
  }, []);

  const send = async () => {
    if (org.trim().length < 2) { setErr('Please name your university, foundation or bank.'); return; }
    setBusy(true); setErr('');
    try {
      await askToTeachLive({
        course_id: courseId, kind: courseId ? 'live' : 'custom', organisation: org.trim(), role: role.trim() || null, format,
        group_size: Number(size) > 0 ? Math.round(Number(size)) : null, timing: timing.trim() || null, message: message.trim() || null,
      });
      setSent(true);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <View style={[st.wrap, { alignItems: 'center', justifyContent: 'center', flex: 1 }]}>
        <Ionicons name="checkmark-circle" size={44} color={C.goldDeep} />
        <Text style={st.h1}>Thank you</Text>
        <Text style={[st.l, { textAlign: 'center' }]}>Preeti Sinha’s office will reply to you here in the app to agree the dates, the format and the price.</Text>
        <Btn label="Back to the courses" onPress={() => router.navigate('/courses')} style={{ marginTop: 10 }} />
      </View>
    );
  }
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={st.wrap} keyboardShouldPersistTaps="handled">
      <Text style={st.kick}>Making Capital Do Good, live</Text>
      <Text style={st.h1}>Bring a course to your institution</Text>
      <Text style={st.l}>Preeti Sinha teaches each course live, online or on site, for a university class, a foundation’s board and team, or a bank preparing a new instrument.</Text>

      <Text style={st.lab}>Which course</Text>
      <View style={st.chips}>
        <Pick on={courseId === null} label="A course shaped for us" onPress={() => setCourseId(null)} />
        {list.map((c) => <Pick key={c.id} on={courseId === c.id} label={c.title} onPress={() => setCourseId(c.id)} />)}
      </View>

      <Text style={st.lab}>Your university, foundation or bank</Text>
      <TextInput value={org} onChangeText={setOrg} style={st.in} placeholder="For example, Yale School of Management" placeholderTextColor={C.muted} maxLength={160} />
      <Text style={st.lab}>Your role</Text>
      <TextInput value={role} onChangeText={setRole} style={st.in} placeholder="For example, Professor of Finance" placeholderTextColor={C.muted} maxLength={120} />
      <Text style={st.lab}>Format</Text>
      <View style={st.chips}>{FORMATS.map((f) => <Pick key={f.id} on={format === f.id} label={f.label} onPress={() => setFormat(f.id)} />)}</View>
      <Text style={st.lab}>How many people</Text>
      <TextInput value={size} onChangeText={(t) => setSize(t.replace(/[^0-9]/g, ''))} style={st.in} placeholder="For example, 40" placeholderTextColor={C.muted} keyboardType="number-pad" maxLength={6} />
      <Text style={st.lab}>When</Text>
      <TextInput value={timing} onChangeText={setTiming} style={st.in} placeholder="For example, spring term 2027" placeholderTextColor={C.muted} maxLength={200} />
      <Text style={st.lab}>Anything else</Text>
      <TextInput value={message} onChangeText={setMessage} style={[st.in, { minHeight: 90, textAlignVertical: 'top' }]} multiline placeholder="What you hope your group will be able to do afterwards" placeholderTextColor={C.muted} maxLength={2000} />
      {err ? <Text style={st.err}>{err}</Text> : null}
      <Btn label={busy ? 'Sending…' : 'Send the request'} onPress={send} disabled={busy} style={{ marginTop: 14 }} />
    </ScrollView>
  );
}

function Pick({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, on && st.chipOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
      <Text style={[st.chipT, on && { color: C.depth }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40, gap: 4 },
  kick: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.8, textTransform: 'uppercase', color: C.terracotta },
  h1: { fontFamily: F.head, fontSize: 30, lineHeight: 31, color: C.earth },
  l: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  lab: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: C.earth, marginTop: 12, marginBottom: 4 },
  in: { borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.paper, paddingHorizontal: 12, paddingVertical: 10, fontFamily: F.body, fontSize: 16, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  chipOn: { backgroundColor: C.gold, borderColor: C.gold },
  chipT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  err: { fontFamily: F.bodySemi, fontSize: 14, color: C.danger, marginTop: 8 },
});
