// The Perfect Nations Auditor's exceptions, for the Steward-General (17 Dec 2026; named 18 Dec 2026). Each deal whose source page did not
// confirm it (mismatch, not found, or only part of the record) appears here with what the source says. Confirm marks
// the deal Verified by the Steward-General; Needs a fix sends it to the Stewards' list for correction.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { C, F, ago } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Btn, Empty, Kicker, Loading } from '../components/ui';

type Row = {
  deal: { id: string; deal: string; amount: string | null; date: string | null; url: string | null; source: string; nation: string | null };
  verdict: 'mismatch' | 'not_found' | 'partial'; issues: string[]; found: Record<string, unknown> | null; note: string | null; checked_at: string;
};
type Status = { checks?: Record<string, number>; to_read?: number; verified_marks?: number };
const LABEL: Record<string, string> = { mismatch: 'The source differs', not_found: 'Not in the source', partial: 'Partly confirmed' };

export default function Verify() {
  const { me } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(async () => {
    const [{ data }, { data: s }] = await Promise.all([supabase.rpc('verify_review', { lim: 200 }), supabase.rpc('verify_status')]);
    setRows((data as Row[]) ?? []);
    setStatus((s as Status) ?? null);
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!me?.is_admin) return <Empty title="For the Steward-General" />;
  if (!rows) return <Loading />;
  const decide = async (id: string, decision: 'confirm' | 'fix') => {
    setBusy(id);
    await supabase.rpc('verify_decide', { p_id: id, p_decision: decision, p_note: notes[id] ?? null });
    setBusy(null);
    setRows((o) => (o ?? []).filter((r) => r.deal.id !== id));
  };
  const c = status?.checks ?? {};
  const head = (
    <View style={st.head}>
      <Kicker>Perfect Nations Auditor</Kicker>
      <Text style={st.h}>Deals to check</Text>
      <Text style={st.line}>
        {(status?.verified_marks ?? 0).toLocaleString('en-US')} Verified {'·'} {(c.official ?? 0).toLocaleString('en-US')} from official records {'·'} {(status?.to_read ?? 0).toLocaleString('en-US')} still to read {'·'} {(c.unreachable ?? 0).toLocaleString('en-US')} sources not reachable
      </Text>
      <Text style={st.muted}>The Perfect Nations Auditor read each deal below against its source and could not confirm all of it. Confirm it if the record is right, or ask for a fix.</Text>
    </View>
  );
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.deal.id}
      ListHeaderComponent={head}
      ListEmptyComponent={<Empty title="Nothing to check" line="Deals the Perfect Nations Auditor cannot confirm appear here." />}
      renderItem={({ item: r }) => {
        const f = r.found ?? {};
        return (
          <View style={st.card}>
            <Kicker>{LABEL[r.verdict]} {'·'} {r.deal.nation ?? ''} {'·'} {ago(r.checked_at)}</Kicker>
            <Text style={st.t}>{r.deal.deal}</Text>
            <Text style={st.muted}>Recorded: {r.deal.amount || 'no amount'}{r.deal.date ? ` · ${r.deal.date}` : ''} {'·'} {r.deal.source}</Text>
            {f.amount || f.date ? <Text style={st.muted}>Source: {String(f.amount || 'no amount')}{f.date ? ` · ${String(f.date)}` : ''}</Text> : null}
            {r.issues?.map((x, i) => <Text key={i} style={st.issue}>{'•'} {x}</Text>)}
            {r.note ? <Text style={st.note}>{r.note}</Text> : null}
            {r.deal.url ? (
              <Pressable onPress={() => WebBrowser.openBrowserAsync(r.deal.url!)} hitSlop={6}><Text style={st.link}>Open the source</Text></Pressable>
            ) : null}
            <TextInput value={notes[r.deal.id] ?? ''} onChangeText={(v) => setNotes((o) => ({ ...o, [r.deal.id]: v }))}
              placeholder="A note (optional): what is right, or what to fix" placeholderTextColor={C.muted} style={st.input} multiline />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Btn small label="Confirm" disabled={busy === r.deal.id} onPress={() => decide(r.deal.id, 'confirm')} />
              <Btn small kind="line" label="Needs a fix" disabled={busy === r.deal.id} onPress={() => decide(r.deal.id, 'fix')} />
            </View>
          </View>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  head: { padding: 16, gap: 4 },
  h: { fontFamily: F.head, fontSize: 26, color: C.ink },
  line: { fontFamily: F.body, fontSize: 14, color: C.ink },
  card: { marginHorizontal: 12, marginBottom: 12, padding: 14, borderRadius: 14, backgroundColor: C.ivory, borderWidth: 1, borderColor: C.line, gap: 4 },
  t: { fontFamily: F.bodySemi, fontSize: 16, lineHeight: 21, color: C.ink },
  muted: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted },
  issue: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.terracotta },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.ink, fontStyle: 'italic' },
  link: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep, marginTop: 2 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, marginTop: 8, fontFamily: F.body, fontSize: 14, color: C.ink, minHeight: 40 },
});
