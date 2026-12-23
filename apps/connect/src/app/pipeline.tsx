// The PN Pipeline, for the Chief Designer alone (Preeti Sinha, 23 Dec 2026): every nation in one screen, what is coming
// to market, what falls due and what compares, with three suggestions each Monday: one for a bank, one for a government
// and one for a story. The database gives the Pipeline to the administrator only (row-level rule on public.pipeline).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, NO_OUTLINE } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Chip, Empty, Loading } from '../components/ui';

type Line = { id: string; list: string; nation_slug: string | null; nation_name: string | null; product: string | null; product_label: string | null; when_label: string | null; deal: string;
  url: string | null; detail: string | null; amount: string | null; status: string | null; parties: string | null; due_year: number | null; deal_id: string | null; position: number };
type List = 'coming' | 'falling_due' | 'comparable';
const COLS = 'id, list, nation_slug, nation_name, product, product_label, when_label, deal, url, detail, amount, status, parties, due_year, deal_id, position';
const LISTS: [List, string][] = [['coming', 'Coming'], ['falling_due', 'Falling due'], ['comparable', 'Comparable']];
const PAGE = 40;

// Suggestions leave out nations where an approach needs care first (sanctions, war or a hotspot); every list keeps them.
const CARE = new Set(['Afghanistan', 'Belarus', 'Cuba', 'Eritrea', 'Haiti', 'Iran', 'Myanmar', 'Nicaragua', 'North Korea', 'Russia', 'South Sudan', 'Sudan', 'Syria', 'Venezuela', 'Yemen', 'Palestine', 'Ukraine', 'Israel', 'Lebanon', 'Libya', 'Somalia']);
const BANK = /^(GSS\+ bonds|Guarantees|Sustainable loans|Project finance|Sukuk)/i;
const STORY = /^(Outcome funds|Debt-for-nature|Disaster risk|Carbon|Results-based)|coral|blue bond/i;

// The Monday of this week, New York time, as a day number: the three suggestions change with it.
function week() {
  const ny = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const day = Math.floor(Date.UTC(ny.getFullYear(), ny.getMonth(), ny.getDate()) / 86400000);
  return { n: Math.floor((day - 4) / 7), monday: new Date((day - ((ny.getDay() + 6) % 7)) * 86400000) };
}
export function threePicks(all: Line[], n: number): { who: string; why: string; line: Line }[] {
  const ok = all.filter((l) => l.nation_name && !CARE.has(l.nation_name) && l.amount);
  const taken = new Set<string>();
  const pick = (pool: Line[]) => {
    const free = pool.filter((l) => !taken.has(l.nation_name!));
    if (!free.length) return null;
    const l = free[((n % free.length) + free.length) % free.length];
    taken.add(l.nation_name!);
    return l;
  };
  const coming = ok.filter((l) => l.list === 'coming').sort((a, b) => a.position - b.position);
  const due = ok.filter((l) => l.list === 'falling_due').sort((a, b) => a.position - b.position);
  const first = due[0]?.due_year;
  // the nation's own bonds first: those of a ministry, a treasury or the state
  const own = due.filter((l) => l.due_year === first && /ministry|treasury|government|republic|kingdom|govern\b|debt (management|office)|minist[èe]re|ministerio/i.test(l.parties ?? '') && !/bank/i.test(l.parties ?? ''));
  const out = [
    { who: 'For a bank', why: 'A deal a sustainable finance desk could join or learn from.', line: pick(coming.filter((l) => BANK.test(l.product_label ?? '')).slice(0, 20)) },
    { who: 'For a government', why: 'A bond falling due. What should follow it: a sustainability-linked bond, or a guarantee?', line: pick(own.length ? own : due.filter((l) => l.due_year === first)) },
    { who: 'For a story', why: 'An op-ed, a course example or a roundtable.', line: pick(coming.filter((l) => STORY.test(l.product_label ?? '') || STORY.test(l.deal)).slice(0, 20)) },
  ];
  return out.filter((x): x is { who: string; why: string; line: Line } => !!x.line);
}

const openLine = (l: Line) => (l.deal_id ? router.push(`/reg/${encodeURIComponent(l.deal_id)}`) : l.url && /^https:\/\//.test(l.url) ? WebBrowser.openBrowserAsync(l.url) : undefined);

export default function Pipeline() {
  const { ready, me } = useAuth();
  const admin = !!me?.is_admin;
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [front, setFront] = useState<Line[] | null>(null);
  const [list, setList] = useState<List>('coming');
  const [product, setProduct] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [rows, setRows] = useState<Line[] | null>(null);
  const [total, setTotal] = useState(0);
  const run = useRef(0);
  const more = useRef(false);

  // What is coming and what falls due, once: for the chips, the counts and the three suggestions.
  useEffect(() => {
    if (!admin) return;
    (async () => {
      const got: Line[] = [];
      for (let from = 0; ; from += 1000) {
        const { data } = await supabase.from('pipeline').select(COLS).in('list', ['coming', 'falling_due']).order('id').range(from, from + 999);
        got.push(...((data as Line[] | null) ?? []));
        if (!data || data.length < 1000) break;
      }
      setFront(got);
      const { count } = await supabase.from('pipeline').select('id', { count: 'exact', head: true }).eq('list', 'comparable');
      setCounts({ coming: got.filter((l) => l.list === 'coming').length, falling_due: got.filter((l) => l.list === 'falling_due').length, comparable: count ?? 0 });
    })();
  }, [admin]);
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 350); return () => clearTimeout(t); }, [q]);

  const fetchPage = useCallback(async (from: number) => {
    let s = supabase.from('pipeline').select(COLS, { count: 'exact' }).eq('list', list);
    if (product && list !== 'falling_due') s = s.eq('product_label', product);
    if (year && list === 'falling_due') s = s.eq('due_year', year);
    // each word must be in the nation, the deal, its detail or its parties
    for (const w of term.replace(/[%_,()"'\\*:.]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 5)) s = s.or(`nation_name.ilike.%${w}%,deal.ilike.%${w}%,parties.ilike.%${w}%,detail.ilike.%${w}%`);
    return s.order('position').order('id').range(from, from + PAGE - 1);
  }, [list, product, year, term]);
  useEffect(() => {
    if (!admin) return;
    const id = ++run.current;
    setRows(null);
    fetchPage(0).then(({ data, count }) => { if (id === run.current) { setRows((data as Line[] | null) ?? []); setTotal(count ?? 0); } });
  }, [admin, fetchPage]);
  const loadMore = async () => {
    if (!rows || rows.length >= total || more.current) return;
    more.current = true;
    const id = run.current;
    const { data } = await fetchPage(rows.length);
    if (id === run.current) setRows((o) => [...(o ?? []), ...(((data as Line[] | null) ?? []).filter((x) => !(o ?? []).some((y) => y.id === x.id)))]);
    more.current = false;
  };

  const w = useMemo(week, []);
  const picks = useMemo(() => (front ? threePicks(front, w.n) : []), [front, w.n]);
  const products = useMemo(() => {
    const m = new Map<string, number>();
    (front ?? []).filter((l) => l.list === 'coming' && l.product_label).forEach((l) => m.set(l.product_label!, (m.get(l.product_label!) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [front]);
  const years = useMemo(() => [...new Set((front ?? []).map((l) => l.due_year).filter((x): x is number => !!x))].sort(), [front]);

  if (!ready) return <Loading />;
  if (!admin) return <Empty title="This page is private" line="The PN Pipeline is kept by the Chief Designer." />;

  const top = (
    <View>
      <View style={st.hero}>
        <View style={st.priv}><Ionicons name="lock-closed" size={13} color={C.gold} /><Text style={st.privT}>Private to you</Text></View>
        <Text style={st.h}>Three for this week</Text>
        <Text style={st.sub}>Week of {w.monday.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}. Suggested by rule, not advice: open the source before you quote a deal.</Text>
        {picks.map(({ who, why, line }) => (
          <Pressable key={who} style={st.pick} onPress={() => openLine(line)}>
            <Text style={st.pickW}>{who} · {line.nation_name}</Text>
            <Text style={st.pickD}>{line.deal}</Text>
            <Text style={st.pickM}>{[line.amount, line.due_year ? `due ${line.due_year}` : line.when_label, line.due_year ? null : line.status].filter(Boolean).join(' · ')}</Text>
            <Text style={st.pickY}>{why}</Text>
          </Pressable>
        ))}
        {front && !picks.length ? <Text style={st.sub}>No suggestion this week.</Text> : null}
      </View>
      <View style={st.tabs}>
        {LISTS.map(([k, label]) => (
          <Pressable key={k} onPress={() => { setList(k); setProduct(null); setYear(null); }} style={[st.tab, list === k && st.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: list === k }}>
            <Text style={[st.tabT, list === k && { color: C.gold }]}>{label}</Text>
            <Text style={[st.tabN, list === k && { color: C.ivory }]}>{counts[k] == null ? ' ' : counts[k].toLocaleString('en-US')}</Text>
          </Pressable>
        ))}
      </View>
      <View style={st.bar}>
        <Ionicons name="search" size={18} color={C.earth} />
        <TextInput value={q} onChangeText={setQ} placeholder="A nation, a deal, an institution" placeholderTextColor={C.muted} style={[st.input, NO_OUTLINE]} autoCorrect={false} />
        {q ? <Pressable onPress={() => setQ('')} hitSlop={8} accessibilityLabel="Clear the search"><Ionicons name="close-circle" size={18} color={C.muted} /></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
        {list === 'falling_due'
          ? years.map((y) => <Chip key={y} label={String(y)} tone={year === y ? 'earth' : 'line'} onPress={() => setYear(year === y ? null : y)} />)
          : products.map(([p, n]) => <Chip key={p} label={list === 'coming' ? `${p} · ${n}` : p} tone={product === p ? 'earth' : 'line'} onPress={() => setProduct(product === p ? null : p)} />)}
      </ScrollView>
      <Text style={st.count}>{rows === null ? 'Searching…' : total === 1 ? '1 line' : `${total.toLocaleString('en-US')} lines`}</Text>
      {rows === null ? <Loading /> : null}
    </View>
  );
  return (
    <FlatList
      data={rows ?? []}
      keyExtractor={(l) => l.id}
      ListHeaderComponent={top}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 30 }}
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      ListEmptyComponent={rows ? <Empty title="Nothing matches" line="Try fewer words, or another list." /> : undefined}
      renderItem={({ item: l }) => (
        <Pressable style={st.row} onPress={() => openLine(l)}>
          <Text style={st.rowK}>{[l.nation_name, l.product_label].filter(Boolean).join(' · ')}</Text>
          <Text style={st.rowD}>{l.deal}</Text>
          <Text style={st.rowM}>{[l.amount, l.due_year ? `due ${l.due_year}` : l.when_label, l.status].filter(Boolean).join(' · ')}</Text>
          {l.parties ? <Text style={st.rowP} numberOfLines={2}>{l.parties}</Text> : null}
        </Pressable>
      )}
    />
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, padding: 16, gap: 10 },
  priv: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  privT: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.3, textTransform: 'uppercase', color: C.gold },
  h: { fontFamily: F.head, fontSize: 28, lineHeight: 31, color: C.ivory, marginTop: -4 },
  sub: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: 'rgba(244,236,216,0.86)', marginTop: -4 },
  pick: { padding: 13, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(227,194,88,0.55)', backgroundColor: 'rgba(8,42,48,0.55)' },
  pickW: { fontFamily: F.bodySemi, fontSize: 14, color: C.gold },
  pickD: { fontFamily: F.head, fontSize: 19, lineHeight: 23, color: C.ivory, marginTop: 2 },
  pickM: { fontFamily: F.bodySemi, fontSize: 14, lineHeight: 19, color: C.gold, marginTop: 3 },
  pickY: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: 'rgba(244,236,216,0.82)', marginTop: 3 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 14 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: C.earth, backgroundColor: C.paper },
  tabOn: { backgroundColor: C.earth },
  tabT: { fontFamily: F.head, fontSize: 16, color: C.earth },
  tabN: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 10, paddingHorizontal: 14, minHeight: 46, borderRadius: 23, backgroundColor: C.paper, borderWidth: 1.5, borderColor: C.earth },
  input: { flex: 1, fontFamily: F.bodyMed, fontSize: 15.5, color: C.ink, paddingVertical: 10 },
  chips: { gap: 6, paddingHorizontal: 12, paddingTop: 10 },
  count: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth, marginHorizontal: 14, marginTop: 12, marginBottom: 6 },
  row: { marginHorizontal: 12, marginBottom: 8, padding: 13, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  rowK: { fontFamily: F.bodySemi, fontSize: 13, color: C.terracotta },
  rowD: { fontFamily: F.head, fontSize: 18, lineHeight: 22, color: C.earth, marginTop: 2 },
  rowM: { fontFamily: F.bodySemi, fontSize: 14, lineHeight: 19, color: C.goldDeep, marginTop: 3 },
  rowP: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted, marginTop: 2 },
});
