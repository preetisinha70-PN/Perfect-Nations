// Admin: create or edit an event. The date and time are typed in New York time; the database turns them into a
// moment, and every member sees the event in New York time and in their own. Save as a draft first to see it as
// members will; publish when ready (the followers of its nation are told, or every member with "Tell every member").
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { nations } from '../lib/data';
import type { Nation } from '../lib/types';
import {
  AUDIENCE_WORDS, FORMAT_WORDS, KINDS, ROLE_WORDS, deleteEvent, fetchDraft, saveEvent,
  type EventAudience, type EventDraft, type EventFormat, type EventKind, type EventStatus, type Speaker, type SpeakerRole,
} from '../lib/events';
import { Btn, Empty, Loading } from '../components/ui';

const BLANK: EventDraft = {
  kind: 'roundtable', format: 'video', audience: 'members', status: 'draft', title: '', subtitle: '', summary: '',
  starts_local: '', minutes: 60, nation_slug: '', wire_id: '', post_id: '', co_host: '', sponsor: '', place: '', capacity: '',
  speakers: [], announce: false, report: '', join_url: '', join_note: '', recording_url: '',
};
const LENGTHS: [number, string][] = [[45, '45 min'], [60, '1 hour'], [90, '90 min'], [120, '2 hours'], [1440, '1 day'], [2880, '2 days']];

function say(title: string, line: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${line}`);
  else Alert.alert(title, line);
}

export default function EventEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { me } = useAuth();
  const [d, setD] = useState<EventDraft | null>(id ? null : BLANK);
  const [list, setList] = useState<Nation[]>([]);
  const [find, setFind] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { nations().then((n) => setList(n.list)); }, []);
  useEffect(() => { if (id) fetchDraft(String(id)).then((x) => setD(x ?? BLANK)); }, [id]);
  const set = <K extends keyof EventDraft>(k: K, v: EventDraft[K]) => setD((o) => (o ? { ...o, [k]: v } : o));
  const nationName = useMemo(() => list.find((n) => n.slug === d?.nation_slug)?.name ?? '', [list, d?.nation_slug]);
  const matches = useMemo(() => {
    const q = find.trim().toLowerCase();
    if (q.length < 2) return [];
    return list.filter((n) => n.name.toLowerCase().includes(q)).slice(0, 6);
  }, [find, list]);

  if (!me?.is_admin) return <Empty title="For admins" line="Only Perfect Nations admins create events." />;
  if (!d) return <Loading />;

  const save = async (status?: EventStatus) => {
    const next = { ...d, status: status ?? d.status };
    if (next.title.trim().length < 3) return say('A title, please', 'Give the event a title of at least three letters.');
    if (!/^\d{4}-\d{2}-\d{2} \d{1,2}:\d{2}$/.test(next.starts_local.trim())) return say('The date and time', 'Write them as 2027-01-14 11:00, in New York time.');
    setBusy(true);
    try {
      const eid = await saveEvent(next);
      router.replace(`/event/${eid}`);
    } catch (e) {
      say('Not saved', (e as Error).message);
    } finally { setBusy(false); }
  };
  const remove = () => {
    const go = async () => { try { await deleteEvent(d.id!); router.replace('/events'); } catch (e) { say('Not deleted', (e as Error).message); } };
    if (Platform.OS === 'web') { if (window.confirm('Delete this draft for good?')) go(); return; }
    Alert.alert('Delete this draft?', 'It is deleted for good.', [{ text: 'Not now', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: go }]);
  };
  const setSpeaker = (i: number, s: Partial<Speaker>) => set('speakers', d.speakers.map((x, j) => (j === i ? { ...x, ...s } : x)));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: d.id ? 'Edit event' : 'New event' }} />
      <ScrollView style={{ flex: 1, backgroundColor: C.ivory }} contentContainerStyle={{ padding: 14, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Label t="What kind of event" />
        <Chips<EventKind> value={d.kind} options={KINDS.filter((k) => k.id !== 'circle' || d.kind === 'circle').map((k) => [k.id, k.name])} onPick={(v) => {
          set('kind', v);
          if (v === 'nation_week') { set('format', 'written'); set('minutes', 2880); }
        }} />
        <Label t="Format" />
        <Chips<EventFormat> value={d.format} options={Object.entries(FORMAT_WORDS) as [EventFormat, string][]} onPick={(v) => set('format', v)} />
        <Label t="Who may join" />
        <Chips<EventAudience> value={d.audience} options={(Object.entries(AUDIENCE_WORDS) as [EventAudience, string][]).filter(([k]) => k !== 'co_designers' || d.audience === 'co_designers')} onPick={(v) => set('audience', v)} />

        <Label t="Title" />
        <Field value={d.title} onChange={(v) => set('title', v)} placeholder="Peru: a diversified opportunity fund" max={160} />
        <Label t="One line under the title (optional)" />
        <Field value={d.subtitle} onChange={(v) => set('subtitle', v)} placeholder="A diversified opportunity fund: first loss, guarantee and bond" max={240} />
        <Label t="What it is about" />
        <Field value={d.summary} onChange={(v) => set('summary', v)} placeholder="Two or three sentences for the event page and the website." max={3000} multi />

        <Label t="Date and time, New York time" />
        <Field value={d.starts_local} onChange={(v) => set('starts_local', v)} placeholder="2027-01-14 11:00" max={16} />
        <Label t="How long" />
        <Chips<string> value={String(d.minutes)} options={LENGTHS.map(([m, l]) => [String(m), l])} onPick={(v) => set('minutes', Number(v))} />

        <Label t="Nation (optional)" />
        {d.nation_slug ? (
          <View style={st.picked}>
            <Text style={st.pickedT}>{nationName || d.nation_slug}</Text>
            <Pressable onPress={() => set('nation_slug', '')} hitSlop={8}><Ionicons name="close-circle" size={20} color={C.muted} /></Pressable>
          </View>
        ) : (
          <>
            <Field value={find} onChange={setFind} placeholder="Type a nation" max={60} />
            {matches.map((n) => (
              <Pressable key={n.slug} onPress={() => { set('nation_slug', n.slug); setFind(''); }} style={st.match}><Text style={st.matchT}>{n.name}</Text></Pressable>
            ))}
          </>
        )}
        <Label t="Co-host (optional)" />
        <Field value={d.co_host} onChange={(v) => set('co_host', v)} placeholder="Permanent Mission of Peru to the United Nations" max={200} />
        <Label t="With the support of (sponsor, optional)" />
        <Field value={d.sponsor} onChange={(v) => set('sponsor', v)} placeholder="A Founding Partner bank" max={200} />
        {d.format === 'in_person' ? (
          <>
            <Label t="Place" />
            <Field value={d.place} onChange={(v) => set('place', v)} placeholder="Venue, city" max={200} />
          </>
        ) : null}
        <Label t="Number of places (optional; a waiting list opens when full)" />
        <Field value={d.capacity} onChange={(v) => set('capacity', v.replace(/\D/g, ''))} placeholder="40" max={6} />

        <Label t="Speakers" />
        {d.speakers.map((s, i) => (
          <View key={i} style={st.sp}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={st.spK}>Speaker {i + 1}</Text>
              <Pressable onPress={() => set('speakers', d.speakers.filter((_, j) => j !== i))} hitSlop={8} style={{ marginLeft: 'auto' }}>
                <Ionicons name="trash-outline" size={18} color={C.danger} />
              </Pressable>
            </View>
            <Field value={s.name} onChange={(v) => setSpeaker(i, { name: v })} placeholder="Name" max={120} />
            <Field value={s.title ?? ''} onChange={(v) => setSpeaker(i, { title: v })} placeholder="Title (Ambassador, Head of Sustainable Finance)" max={160} />
            <Field value={s.organisation ?? ''} onChange={(v) => setSpeaker(i, { organisation: v })} placeholder="Organisation" max={160} />
            <Chips<SpeakerRole> value={s.role ?? 'speaker'} options={Object.entries(ROLE_WORDS) as [SpeakerRole, string][]} onPick={(v) => setSpeaker(i, { role: v })} />
          </View>
        ))}
        <Btn small kind="line" label="Add a speaker" onPress={() => set('speakers', [...d.speakers, { name: '', role: d.speakers.length ? 'speaker' : 'co_chair' }])} style={{ alignSelf: 'flex-start' }} />

        {d.format === 'video' ? (
          <>
            <Label t="Video link (Zoom, Google Meet or Teams): shown only to Co-Designers with a place" />
            <Field value={d.join_url} onChange={(v) => set('join_url', v.trim())} placeholder="https://zoom.us/j/..." max={500} />
            <Label t="Passcode or dial-in (optional, shown with the link)" />
            <Field value={d.join_note} onChange={(v) => set('join_note', v)} placeholder="Passcode 123456" max={500} />
          </>
        ) : null}
        {d.format === 'written' ? (
          <>
            <Label t="The discussion post in the Design Studio (paste its link once posted)" />
            <Field value={d.post_id} onChange={(v) => set('post_id', v.trim())} placeholder="https://app.perfectnations.com/post/..." max={200} />
          </>
        ) : null}
        <Label t="The deal it discusses (optional: paste the deal's link)" />
        <Field value={d.wire_id} onChange={(v) => set('wire_id', v.trim())} placeholder="https://app.perfectnations.com/deal/..." max={200} />

        <Pressable onPress={() => set('announce', !d.announce)} style={st.toggle}>
          <Ionicons name={d.announce ? 'checkbox' : 'square-outline'} size={22} color={C.earth} />
          <View style={{ flex: 1 }}>
            <Text style={st.toggleT}>Tell every Co-Designer when it is published</Text>
            <Text style={st.toggleL}>Otherwise only the followers of its nation are told.</Text>
          </View>
        </Pressable>

        <View style={st.after}>
          <Text style={st.afterK}>After the event</Text>
          <Label t="The report (shown to everyone, here and on perfectnations.com/events/)" />
          <Field value={d.report} onChange={(v) => set('report', v)} placeholder="What was said, in a few paragraphs." max={20000} multi />
          <Label t="Recording link (shown to Co-Designers)" />
          <Field value={d.recording_url} onChange={(v) => set('recording_url', v.trim())} placeholder="https://..." max={500} />
        </View>

        <View style={{ gap: 10, marginTop: 20 }}>
          {d.status === 'draft' ? (
            <>
              <Btn label={busy ? 'Saving…' : 'Publish'} onPress={() => save('published')} disabled={busy} />
              <Btn kind="line" label="Save as a draft" onPress={() => save('draft')} disabled={busy} />
            </>
          ) : (
            <>
              <Btn label={busy ? 'Saving…' : 'Save'} onPress={() => save()} disabled={busy} />
              {d.status === 'published' ? <Btn kind="danger" label="Cancel the event" onPress={() => save('cancelled')} disabled={busy} /> : null}
              {d.status === 'cancelled' ? <Btn kind="line" label="Publish again" onPress={() => save('published')} disabled={busy} /> : null}
            </>
          )}
          {d.id && d.status === 'draft' ? <Btn kind="line" label="Delete the draft" onPress={remove} /> : null}
        </View>
        <Text style={st.note}>Co-Designers with a place get a reminder a day and an hour before, in the app and by email. Cancelling tells them at once.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Label({ t }: { t: string }) { return <Text style={st.label}>{t}</Text>; }

function Field({ value, onChange, placeholder, max, multi }: { value: string; onChange: (v: string) => void; placeholder?: string; max: number; multi?: boolean }) {
  return <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.muted} maxLength={max} multiline={multi}
    style={[st.input, multi && { minHeight: 96, textAlignVertical: 'top' }]} autoCapitalize={/https|2027/.test(placeholder ?? '') ? 'none' : 'sentences'} />;
}

function Chips<T extends string>({ value, options, onPick }: { value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <View style={st.chips}>
      {options.map(([v, l]) => (
        <Pressable key={v} onPress={() => onPick(v)} style={[st.chip, value === v && st.chipOn]}>
          <Text style={[st.chipT, value === v && { color: C.gold }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.earth, marginTop: 14, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.paper, paddingHorizontal: 12, paddingVertical: 10, fontFamily: F.body, fontSize: 16, color: C.ink, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, minHeight: 34, borderRadius: 17, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, justifyContent: 'center' },
  chipOn: { backgroundColor: C.earth, borderColor: C.earth },
  chipT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  picked: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold },
  pickedT: { flex: 1, fontFamily: F.bodySemi, fontSize: 16, color: C.earth },
  match: { paddingVertical: 9, paddingHorizontal: 12, borderBottomWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  matchT: { fontFamily: F.bodyMed, fontSize: 15.5, color: C.earth },
  sp: { padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: '#FBF6E8', marginBottom: 10, gap: 2 },
  spK: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: C.terracotta, marginBottom: 6 },
  toggle: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 18, padding: 12, borderRadius: 14, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  toggleT: { fontFamily: F.bodySemi, fontSize: 15.5, color: C.earth },
  toggleL: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted },
  after: { marginTop: 20, padding: 12, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: C.earth },
  afterK: { fontFamily: F.head, fontSize: 14, letterSpacing: 1.4, textTransform: 'uppercase', color: C.earth },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted, marginTop: 14, textAlign: 'center' },
});
