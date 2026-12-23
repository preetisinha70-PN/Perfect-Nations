// Courses (admin) > Institutions: places a university, foundation or bank buys for its people (19 Dec 2026). Her words:
// "In the courses, how do we manage if an institution signs up and asks for 10 places?" One order, one invoice: the
// admin enters the participants' email addresses; each is emailed an invitation, and the course opens as soon as they
// sign in with that address (at once for an existing member). Never more people than the places agreed; a place nobody
// has taken can be moved to someone else. The lead can be emailed a progress report: lessons finished and quiz results.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import {
  deleteInstitution, institutionReport, inviteToInstitution, priceAfter, removeInvite, saveInstitution, setInstitution, splitEmails, usd,
  type Course, type DiscountCode, type Institution, type InstitutionDraft, type ReportLine,
} from '../lib/courses';
import { Btn } from './ui';
import { Chip, CourseChips, Field, confirmThen, longDate, say, st as cst } from './CoursesAdminCodes';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const INVOICE: Record<Institution['invoice'], string> = { not_sent: 'Invoice not sent', sent: 'Invoice sent', paid: 'Paid' };
const NEXT: Record<Institution['invoice'], Institution['invoice']> = { not_sent: 'sent', sent: 'paid', paid: 'not_sent' };
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'America/New_York' });

type Draft = { name: string; course: string | null; places: string; code: string; price: string; lead: string; leadEmail: string; joinBy: string; invoice: Institution['invoice']; note: string };
const EMPTY: Draft = { name: '', course: null, places: '10', code: '', price: '', lead: '', leadEmail: '', joinBy: '', invoice: 'not_sent', note: '' };

export function InstitutionsPanel({ rows, courses, codes, reload }: { rows: Institution[]; courses: Course[]; codes: DiscountCode[]; reload: () => Promise<void> }) {
  const [form, setForm] = useState<Draft | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const startNew = () => { setEditing(null); setForm({ ...EMPTY, course: courses.find((c) => c.status === 'open')?.id ?? courses[0]?.id ?? null }); };
  const startEdit = (i: Institution) => {
    setEditing(i.id);
    setForm({ name: i.name, course: i.course_id, places: String(i.places), code: i.code ?? '', price: i.price_usd != null ? String(i.price_usd) : '',
      lead: i.lead_name ?? '', leadEmail: i.lead_email ?? '', joinBy: i.join_by ?? '', invoice: i.invoice, note: i.note ?? '' });
  };

  const f = form;
  const course = f ? courses.find((c) => c.id === f.course) : undefined;
  const k = f?.code ? codes.find((x) => x.code === f.code.trim().toUpperCase()) ?? null : null;
  const places = Number(f?.places) || 0;
  const list = course ? course.price_usd * places : 0;
  const withCode = course && k ? priceAfter(course.price_usd, k) * places : null;

  const save = async () => {
    if (!f) return;
    if (f.name.trim().length < 2) return say('Institution', 'Type the name of the university, foundation or bank.');
    if (!f.course) return say('Course', 'Choose the course.');
    if (!(Number.isInteger(places) && places >= 1)) return say('Places', 'Type the number of places agreed.');
    if (f.code.trim() && !k) return say('Code', `There is no code ${f.code.trim().toUpperCase()}. Create it on Codes first, or leave it empty.`);
    if (f.price && !Number.isInteger(Number(f.price))) return say('Price', 'Type the agreed price in whole US dollars, or leave it empty.');
    if (f.leadEmail.trim() && !MAIL.test(f.leadEmail.trim())) return say('Lead', 'Type one full email address for the lead, or leave it empty.');
    if (f.joinBy.trim() && !DAY.test(f.joinBy.trim())) return say('Places can be taken until', 'Type the date as YYYY-MM-DD, or leave it empty.');
    if (editing) {
      const used = rows.find((r) => r.id === editing)?.invites.filter((v) => v.status !== 'removed').length ?? 0;
      if (places < used) return say('Places', `${used} people are already on the list. Move a place before lowering the number.`);
    }
    const d: InstitutionDraft = {
      name: f.name.trim(), course_id: f.course, places, code: k?.code ?? null,
      price_usd: f.price ? Number(f.price) : withCode ?? list, lead_name: f.lead.trim() || null, lead_email: f.leadEmail.trim().toLowerCase() || null,
      join_by: f.joinBy.trim() || null, invoice: f.invoice, note: f.note.trim() || null,
    };
    setBusy(true);
    try {
      await saveInstitution(d, editing ?? undefined);
      setForm(null); setEditing(null);
      await reload();
    } catch (e) { say('Could not save', (e as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
      <Text style={cst.h2}>Institutions</Text>
      <Text style={cst.l}>Record the order once, then enter the participants’ email addresses. Each person is emailed an invitation, and the course opens as soon as they sign in with that address; Co-Designers who already have an account get it at once. Never more people than the places agreed.</Text>
      {!f ? <View style={[cst.row, { marginTop: 0, marginBottom: 10 }]}><Btn small label="New institution" onPress={startNew} /></View> : null}

      {f ? (
        <View style={cst.card}>
          <Text style={cst.what}>{editing ? 'Edit the order' : 'New institution'}</Text>
          <Field label="Institution"><TextInput value={f.name} onChangeText={(t) => setForm({ ...f, name: t })} placeholder="For example: Yale School of Management" placeholderTextColor={C.muted} maxLength={160} style={cst.in} /></Field>
          <Field label="Course"><CourseChips courses={courses} value={f.course} onChange={(id) => setForm({ ...f, course: id })} /></Field>
          <Field label="Places">
            <View style={cst.row}>
              <TextInput value={f.places} onChangeText={(t) => setForm({ ...f, places: t.replace(/[^0-9]/g, '') })} keyboardType="number-pad" maxLength={4} style={[cst.in, { width: 90 }]} />
              {['5', '10', '20', '30'].map((v) => <Chip key={v} on={f.places === v} label={v} onPress={() => setForm({ ...f, places: v })} />)}
            </View>
          </Field>
          <Field label="Discount code (optional)"><TextInput value={f.code} onChangeText={(t) => setForm({ ...f, code: t.toUpperCase() })} placeholder="A code from Codes, for the group rate" placeholderTextColor={C.muted} autoCapitalize="characters" style={cst.in} /></Field>
          {course && places ? (
            <Text style={[cst.meta, { marginTop: 6 }]}>
              {places} × {usd(course.price_usd)} = {usd(list)}{withCode != null ? <Text style={{ fontFamily: F.bodySemi, color: C.goldDeep }}>{`  ·  with ${k?.code}: ${usd(withCode)}`}</Text> : null}
            </Text>
          ) : null}
          <Field label="Agreed price for the order, US$"><TextInput value={f.price} onChangeText={(t) => setForm({ ...f, price: t.replace(/[^0-9]/g, '') })} keyboardType="number-pad" placeholder={course && places ? String(withCode ?? list) : 'Total for all places'} placeholderTextColor={C.muted} style={cst.in} /></Field>
          <Field label="Invoice"><View style={cst.row}>{(['not_sent', 'sent', 'paid'] as const).map((v) => <Chip key={v} on={f.invoice === v} label={INVOICE[v]} onPress={() => setForm({ ...f, invoice: v })} />)}</View></Field>
          <Field label="Lead at the institution"><TextInput value={f.lead} onChangeText={(t) => setForm({ ...f, lead: t })} placeholder="Name" placeholderTextColor={C.muted} maxLength={120} style={cst.in} /></Field>
          <TextInput value={f.leadEmail} onChangeText={(t) => setForm({ ...f, leadEmail: t })} placeholder="Email, for the progress reports" placeholderTextColor={C.muted} autoCapitalize="none" keyboardType="email-address" style={[cst.in, { marginTop: 6 }]} />
          <Field label="Places can be taken until (YYYY-MM-DD)"><TextInput value={f.joinBy} onChangeText={(t) => setForm({ ...f, joinBy: t })} placeholder="No end date" placeholderTextColor={C.muted} autoCapitalize="none" style={cst.in} /></Field>
          <Field label="Note (only admins see this)"><TextInput value={f.note} onChangeText={(t) => setForm({ ...f, note: t })} placeholder="For example: spring term, MBA elective" placeholderTextColor={C.muted} maxLength={1000} style={cst.in} /></Field>
          <View style={cst.row}>
            <Btn small label={busy ? 'Saving…' : editing ? 'Save the changes' : 'Save the order'} onPress={save} disabled={busy} />
            <Btn small kind="line" label="Cancel" onPress={() => { setForm(null); setEditing(null); }} />
          </View>
        </View>
      ) : null}

      {!rows.length && !f ? <Text style={cst.none}>No institutions yet.</Text> : null}
      {rows.map((i) => <InstitutionCard key={i.id} i={i} open={open === i.id} onToggle={() => setOpen(open === i.id ? null : i.id)} onEdit={() => startEdit(i)} reload={reload} />)}
    </>
  );
}

function InstitutionCard({ i, open, onToggle, onEdit, reload }: { i: Institution; open: boolean; onToggle: () => void; onEdit: () => void; reload: () => Promise<void> }) {
  const [emails, setEmails] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ReportLine[] | null>(null);
  const people = i.invites.filter((v) => v.status !== 'removed');
  const joined = people.filter((v) => v.status === 'joined').length;
  const free = i.places - people.length;
  const sending = !!i.report_requested_at && (!i.report_sent_at || Date.parse(i.report_sent_at) < Date.parse(i.report_requested_at));

  const toggle = async () => {
    onToggle();
    if (!open) setReport(await institutionReport(i.id).catch(() => []));
  };
  const refresh = async () => { await reload(); setReport(await institutionReport(i.id).catch(() => [])); };

  const invite = async () => {
    const list = splitEmails(emails);
    if (!list.length) return say('Email addresses', 'Paste the addresses, one per line or separated by commas.');
    setBusy(true);
    try {
      const r = await inviteToInstitution(i.id, list);
      setEmails('');
      await refresh();
      const lines = [
        r.added ? `${r.added} invited${r.opened ? ` (${r.opened} already ${r.opened === 1 ? 'a Co-Designer: the course is' : 'Co-Designers: the course is'} open for them now)` : ''}.` : '',
        r.already ? `${r.already} already on the list.` : '',
        r.full ? `${r.full} not added: all ${i.places} places are taken. Raise the number of places with Edit, or move a place.` : '',
        r.bad.length ? `Not an email address: ${r.bad.join(', ')}.` : '',
      ].filter(Boolean);
      say(r.added ? 'Invitations on their way' : 'Nobody new was invited', lines.join('\n') + (r.added - r.opened > 0 ? '\n\nThe invitation emails go out within five minutes.' : ''));
    } catch (e) { say('Could not invite', (e as Error).message); } finally { setBusy(false); }
  };

  const byEmail = new Map((report ?? []).map((r) => [r.email, r]));

  return (
    <View style={cst.card}>
      <Pressable onPress={toggle} style={{ gap: 3 }}>
        <View style={[cst.row, { marginTop: 0, justifyContent: 'space-between' }]}>
          <Text style={[cst.code, { fontSize: 21, letterSpacing: 0, flex: 1 }]}>{i.name}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={C.earth} />
        </View>
        <Text style={cst.what}>{i.course?.title}</Text>
        <Text style={cst.meta}>
          <Text style={{ fontFamily: F.bodySemi, color: C.earth }}>{joined} of {i.places} places taken</Text>
          {people.length - joined ? ` · ${people.length - joined} invited` : ''}{free > 0 ? ` · ${free} free` : ''}
          {i.price_usd != null ? ` · ${usd(i.price_usd)}` : ''}{i.code ? ` · code ${i.code}` : ''}
        </Text>
        {i.lead_name || i.lead_email ? <Text style={cst.meta}>Lead: {[i.lead_name, i.lead_email].filter(Boolean).join(', ')}</Text> : null}
        {i.join_by ? <Text style={cst.meta}>Places can be taken until {longDate(i.join_by)}</Text> : null}
      </Pressable>
      <View style={cst.row}>
        <Pressable onPress={async () => { try { await setInstitution(i.id, { invoice: NEXT[i.invoice] }); await reload(); } catch (e) { say('Could not save', (e as Error).message); } }}
          style={[cst.chip, i.invoice === 'paid' && cst.chipOn]}>
          <Text style={[cst.chipT, i.invoice === 'paid' && { color: C.depth }]}>{INVOICE[i.invoice]}  ›</Text>
        </Pressable>
        {!open ? <Btn small label="Invite and follow" onPress={toggle} /> : null}
      </View>

      {open ? (
        <View style={{ marginTop: 8, gap: 6 }}>
          <Text style={cst.lab}>Invite participants</Text>
          <TextInput value={emails} onChangeText={setEmails} multiline placeholder={'Paste the email addresses, one per line\nor separated by commas'} placeholderTextColor={C.muted}
            autoCapitalize="none" autoCorrect={false} keyboardType="email-address" style={[cst.in, { minHeight: 80, textAlignVertical: 'top' }]} />
          <View style={[cst.row, { marginTop: 0 }]}>
            <Btn small label={busy ? 'Inviting…' : 'Send the invitations'} onPress={invite} disabled={busy || !emails.trim()} />
            <Text style={cst.meta}>{free > 0 ? `${free} ${free === 1 ? 'place' : 'places'} left` : 'All places are taken'}</Text>
          </View>

          <Text style={[cst.lab, { marginTop: 8 }]}>Participants ({people.length})</Text>
          {!people.length ? <Text style={cst.none}>Nobody invited yet.</Text> : null}
          {people.map((v) => {
            const r = byEmail.get(v.email);
            return (
              <View key={v.id} style={st.person}>
                <Ionicons name={v.status === 'joined' ? (r && r.total && r.done >= r.total ? 'ribbon' : 'person-circle') : 'mail-outline'} size={20} color={v.status === 'joined' ? C.goldDeep : C.muted} />
                <View style={{ flex: 1 }}>
                  <Text style={st.who}>{r?.name ?? v.email}</Text>
                  {r?.name ? <Text style={cst.meta}>{v.email}</Text> : null}
                  <Text style={cst.meta}>
                    {v.status === 'joined'
                      ? `Joined ${v.joined_at ? shortDate(v.joined_at) : ''} · ${r ? `${r.done} of ${r.total} lessons` : ''}${r?.out_of ? ` · quiz ${r.score ?? 0} of ${r.out_of}` : ''}`
                      : v.emailed_at ? `Invited · email sent ${shortDate(v.emailed_at)}` : 'Invited · email on its way'}
                  </Text>
                </View>
                {v.status === 'invited' ? (
                  <Pressable hitSlop={8} onPress={() => confirmThen('Move this place?', `${v.email} has not taken the place yet. It becomes free for someone else.`, 'Move it', async () => {
                    try { await removeInvite(v.id); await refresh(); } catch (e) { say('Could not change', (e as Error).message); }
                  })}><Text style={st.move}>Move</Text></Pressable>
                ) : null}
              </View>
            );
          })}

          <Text style={[cst.lab, { marginTop: 8 }]}>Progress report</Text>
          <Text style={cst.meta}>
            {!i.lead_email ? 'Add the lead’s email address with Edit to send reports.'
              : sending ? `On its way to ${i.lead_email} (within five minutes).`
              : i.report_sent_at ? `Last sent to ${i.lead_email} on ${shortDate(i.report_sent_at)}.` : `Each person, their lessons and quiz results, to ${i.lead_email}.`}
          </Text>
          <View style={[cst.row, { marginTop: 2 }]}>
            <Btn small label="Email the report to the lead" disabled={!i.lead_email || sending}
              onPress={async () => { try { await setInstitution(i.id, { report_requested_at: new Date().toISOString() }); await reload(); } catch (e) { say('Could not save', (e as Error).message); } }} />
            <Btn small kind="line" label="Edit the order" onPress={onEdit} />
            {joined === 0 ? (
              <Btn small kind="line" label="Delete" onPress={() => confirmThen(`Delete the order of ${i.name}?`, 'Nobody has taken a place yet. Waiting invitations are withdrawn.', 'Delete', async () => {
                try { await deleteInstitution(i.id); await reload(); } catch (e) { say('Could not delete', (e as Error).message); }
              })} />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line },
  who: { fontFamily: F.bodySemi, fontSize: 15.5, color: C.earth },
  move: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep, textDecorationLine: 'underline' },
});
