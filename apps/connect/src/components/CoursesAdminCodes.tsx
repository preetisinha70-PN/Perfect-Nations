// Courses (admin) > Codes: discount codes the Steward-General gives to someone (19 Dec 2026). Her words: "I would like
// a code section in the payments so that I can give a discount to someone". A code takes a percentage or a dollar
// amount off (100% = a free place), for one course or every course, with an optional number of uses, last day and
// the one email address it is for. It is typed under Request a place on app.perfectnations.com; the store apps sell
// only at the store's price, so codes do not work there.
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F } from '../lib/theme';
import { deleteCode, offLabel, priceAfter, saveCode, setCodeActive, usd, type Course, type DiscountCode } from '../lib/courses';
import { Btn } from './ui';

const APP = 'https://app.perfectnations.com';
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function say(t: string, l = '') { if (Platform.OS === 'web') window.alert(l ? `${t}\n\n${l}` : t); else Alert.alert(t, l); }
export function confirmThen(t: string, l: string, yes: string, act: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${t}\n\n${l}`)) act(); return; }
  Alert.alert(t, l, [{ text: 'Cancel', style: 'cancel' }, { text: yes, style: 'destructive', onPress: act }]);
}
export const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function makeCode() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'PN-';
  for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}

export function CourseChips({ courses, value, onChange, all }: { courses: Course[]; value: string | null; onChange: (id: string | null) => void; all?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
      {all ? <Chip on={value === null} label="All courses" onPress={() => onChange(null)} /> : null}
      {courses.map((c) => <Chip key={c.id} on={value === c.id} label={c.title} onPress={() => onChange(c.id)} />)}
    </ScrollView>
  );
}

export function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, on && st.chipOn]}>
      <Text style={[st.chipT, on && { color: C.depth }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={{ gap: 4, marginTop: 8 }}><Text style={st.lab}>{label}</Text>{children}</View>;
}

export function CodesPanel({ codes, courses, reload }: { codes: DiscountCode[]; courses: Course[]; reload: () => Promise<void> }) {
  const [code, setCode] = useState('');
  const [kind, setKind] = useState<'percent' | 'dollars'>('percent');
  const [value, setValue] = useState('20');
  const [course, setCourse] = useState<string | null>(null);
  const [uses, setUses] = useState('');
  const [until, setUntil] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const title = (id: string | null) => (id ? courses.find((c) => c.id === id)?.title ?? id : 'All courses');

  const n = Number(value);
  const off = kind === 'percent' ? { percent_off: n, amount_off_usd: null } : { percent_off: null, amount_off_usd: n };
  const sample = courses.find((c) => c.id === course) ?? courses.find((c) => c.id === 'innovative-instruments') ?? courses[0];

  const create = async () => {
    const k = code.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{2,29}$/.test(k)) return say('Please choose a code', 'From 3 to 30 letters, numbers or hyphens, for example DARTMOUTH93.');
    if (!Number.isInteger(n) || n < 1 || (kind === 'percent' && n > 100)) return say('Please set the discount', kind === 'percent' ? 'A whole percentage from 1 to 100.' : 'A whole number of dollars.');
    if (uses && !(Number.isInteger(Number(uses)) && Number(uses) > 0)) return say('Number of uses', 'Leave it empty for no limit, or type a whole number.');
    if (until && !DAY.test(until.trim())) return say('Last day', 'Type the date as YYYY-MM-DD, for example 2027-01-31, or leave it empty.');
    if (email && !MAIL.test(email.trim())) return say('Email address', 'Type one full email address, or leave it empty.');
    setBusy(true);
    try {
      await saveCode({
        code: k, ...off, course_id: course, max_uses: uses ? Number(uses) : null, expires_on: until.trim() || null,
        for_email: email.trim().toLowerCase() || null, note: note.trim() || null,
      });
      setCode(''); setUses(''); setUntil(''); setEmail(''); setNote('');
      await reload();
      say('Code created', `${k}: ${offLabel(off)}, ${title(course)}.`);
    } catch (e) { say('Could not save', (e as Error).message); } finally { setBusy(false); }
  };

  const share = (k: DiscountCode) => {
    const where = k.course_id ? `${APP}/course/${k.course_id}` : `${APP}/courses`;
    const message = `Your Perfect Nations course code: ${k.code} (${offLabel(k).toLowerCase()}). Open ${where}, tap Request a place, then Have a code? and type ${k.code}.`;
    if (Platform.OS === 'web' && !(navigator as Navigator & { share?: unknown }).share) {
      if (!navigator.clipboard) { say('The message to send', message); return; }
      navigator.clipboard.writeText(message).then(() => say('Copied', message), () => say('The message to send', message));
      return;
    }
    Share.share({ message }).catch(() => say('The message to send', message));
  };

  return (
    <>
      <Text style={st.h2}>Discount codes</Text>
      <Text style={st.l}>Give a code to someone. They type it under Request a place on app.perfectnations.com, and the price falls at once. A free place (100%) opens the course straight away. Codes do not work in the Google Play app, where Google sets the price.</Text>

      <View style={st.card}>
        <Text style={st.what}>New code</Text>
        <Field label="Code">
          <View style={st.row}>
            <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9-]/g, ''))} placeholder="DARTMOUTH93" placeholderTextColor={C.muted}
              autoCapitalize="characters" autoCorrect={false} maxLength={30} style={[st.in, { flex: 1, letterSpacing: 1 }]} />
            <Btn small kind="line" label="Make one" onPress={() => setCode(makeCode())} />
          </View>
        </Field>
        <Field label="Discount">
          <View style={st.row}>
            <Chip on={kind === 'percent'} label="Percent" onPress={() => setKind('percent')} />
            <Chip on={kind === 'dollars'} label="US dollars" onPress={() => setKind('dollars')} />
            <TextInput value={value} onChangeText={(t) => setValue(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={6} style={[st.in, { width: 80 }]} />
            <Text style={st.meta}>{kind === 'percent' ? '%' : 'US$'}</Text>
          </View>
          {kind === 'percent' ? (
            <View style={st.row}>{['10', '20', '50', '100'].map((v) => <Chip key={v} on={value === v} label={v === '100' ? 'Free place' : `${v}%`} onPress={() => setValue(v)} />)}</View>
          ) : null}
        </Field>
        <Field label="For which course"><CourseChips courses={courses} value={course} onChange={setCourse} all /></Field>
        <Field label="How many times it can be used"><TextInput value={uses} onChangeText={(t) => setUses(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="No limit" placeholderTextColor={C.muted} style={st.in} /></Field>
        <Field label="Last day it works (YYYY-MM-DD)"><TextInput value={until} onChangeText={setUntil} placeholder="No end date" placeholderTextColor={C.muted} autoCapitalize="none" style={st.in} /></Field>
        <Field label="Only for this email address"><TextInput value={email} onChangeText={setEmail} placeholder="Anyone with the code" placeholderTextColor={C.muted} autoCapitalize="none" keyboardType="email-address" style={st.in} /></Field>
        <Field label="Who it is for (only admins see this)"><TextInput value={note} onChangeText={setNote} placeholder="For example: Dartmouth alumni" placeholderTextColor={C.muted} maxLength={300} style={st.in} /></Field>
        {sample && Number.isInteger(n) && n > 0 ? (
          <Text style={[st.meta, { marginTop: 8 }]}>{sample.title}: {usd(sample.price_usd)} becomes <Text style={{ fontFamily: F.bodySemi, color: C.goldDeep }}>{usd(priceAfter(sample.price_usd, off))}</Text></Text>
        ) : null}
        <View style={st.row}><Btn small label={busy ? 'Saving…' : 'Create the code'} onPress={create} disabled={busy} /></View>
      </View>

      <Text style={[st.h2, { marginTop: 16 }]}>Your codes ({codes.length})</Text>
      {!codes.length ? <Text style={st.none}>No codes yet.</Text> : null}
      {codes.map((k) => {
        const expired = !!k.expires_on && k.expires_on < new Date().toISOString().slice(0, 10);
        const usedUp = k.max_uses != null && k.uses >= k.max_uses;
        const state = !k.active ? 'Paused' : expired ? 'Expired' : usedUp ? 'Used up' : 'Active';
        return (
          <View key={k.code} style={[st.card, state !== 'Active' && { opacity: 0.75 }]}>
            <View style={[st.row, { marginTop: 0, alignItems: 'center' }]}>
              <Text style={st.code}>{k.code}</Text>
              <Text style={[st.badge, state === 'Active' ? st.badgeOn : null]}>{state}</Text>
            </View>
            <Text style={st.what}>{offLabel(k)} · {title(k.course_id)}</Text>
            <Text style={st.meta}>
              {k.uses}{k.max_uses != null ? ` of ${k.max_uses}` : ''} used{k.expires_on ? ` · until ${longDate(k.expires_on)}` : ''}{k.for_email ? ` · only for ${k.for_email}` : ''}
            </Text>
            {k.note ? <Text style={st.note}>{k.note}</Text> : null}
            <View style={st.row}>
              <Btn small label="Share" onPress={() => share(k)} />
              <Btn small kind="line" label={k.active ? 'Pause' : 'Turn back on'} onPress={async () => { try { await setCodeActive(k.code, !k.active); await reload(); } catch (e) { say('Could not save', (e as Error).message); } }} />
              {k.uses === 0 ? (
                <Btn small kind="line" label="Delete" onPress={() => confirmThen(`Delete ${k.code}?`, 'Nobody has used it. It cannot be brought back.', 'Delete', async () => {
                  try { await deleteCode(k.code); await reload(); } catch (e) { say('Could not delete', (e as Error).message); }
                })} />
              ) : null}
            </View>
          </View>
        );
      })}
    </>
  );
}

export const st = StyleSheet.create({
  h2: { fontFamily: F.head, fontSize: 22, color: C.earth, marginBottom: 4 },
  l: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.muted, marginBottom: 10 },
  none: { fontFamily: F.body, fontSize: 15, color: C.muted, marginVertical: 8 },
  card: { backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, gap: 3, marginBottom: 10 },
  what: { fontFamily: F.head, fontSize: 17, color: C.goldDeep },
  meta: { fontFamily: F.body, fontSize: 14, color: C.muted },
  note: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.ink, fontStyle: 'italic' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 6 },
  lab: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1, textTransform: 'uppercase', color: C.earth },
  in: { borderWidth: 1, borderColor: C.line, borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 8, fontFamily: F.body, fontSize: 15.5, color: C.ink },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFFFF', maxWidth: 260 },
  chipOn: { backgroundColor: C.gold, borderColor: C.gold },
  chipT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  code: { fontFamily: F.head, fontSize: 24, letterSpacing: 1.5, color: C.earth },
  badge: { fontFamily: F.head, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: C.muted, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  badgeOn: { color: C.depth, backgroundColor: C.gold, borderColor: C.gold },
});
