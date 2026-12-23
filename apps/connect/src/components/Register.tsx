// Every deal: the capital instruments registers of 195 nations and the deal database (IFC and DFC, from open data) in
// one list, newest first, with search by words and meaning, and the BASE standards, regions, private or public capital
// and the source as buttons. Members see every deal; visitors see the preview and Join.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, FILTER_STANDARDS, NO_OUTLINE } from '../lib/theme';
import { EMPTY_REG, REG_REGIONS, REG_SCOPES, REG_SOURCES, nations, registerCount, registerSources, searchRegister } from '../lib/data';
import type { RegFound, RegParams, RegSources } from '../lib/data';
import type { NationLanguage } from '../lib/types';
import { useT } from '../lib/lang';
import { Btn, Chip, Empty, Loading, StdChip } from './ui';
import { RegisterCard } from './RegisterCard';
import { useAuth } from '../lib/auth';
import { notice } from '../lib/actions';
import { downloadRegister } from '../lib/tiers';

const toggle = (a: string[], x: string) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
const PAGE = 30;

// grants: the Grants tab, the same list and search over plain grants (22 Dec 2026).
export function Register({ header, nation, q0, sources0, capital0, grants }: { grants?: boolean; header?: React.ReactElement; nation?: string | null; q0?: string; sources0?: string[]; capital0?: 'private' | 'public' | null }) {
  const { me } = useAuth();
  const t = useT();
  const [p, setP] = useState<RegParams>({ ...EMPTY_REG, grants, nation: nation ?? null, q: q0 ?? '', sources: sources0 ?? [], capital: capital0 ?? null });
  const [text, setText] = useState(q0 ?? '');
  const [rows, setRows] = useState<RegFound[] | null>(null);
  const [total, setTotal] = useState(0);
  const [meaning, setMeaning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState<{ deals: number; nations: number; preview: number; full: boolean; grants?: number } | null>(null);
  const [iso, setIso] = useState<Map<string, NationLanguage> | null>(null);
  const [srcN, setSrcN] = useState<RegSources | null>(null);
  const ticket = useRef(0);
  const more = useRef({ busy: false });

  useEffect(() => { registerCount().then(setCount); registerSources().then(setSrcN); nations().then((n) => setIso(n.lang)); }, []);
  useEffect(() => {
    const h = setTimeout(() => setP((o) => (o.q === text ? o : { ...o, q: text })), 250);
    return () => clearTimeout(h);
  }, [text]);

  // Words answer at once; deals found by meaning follow a moment later.
  useEffect(() => {
    const my = ++ticket.current;
    setBusy(true);
    (async () => {
      const quick = await searchRegister(p, 0, false, PAGE);
      if (my !== ticket.current) return;
      setRows(quick.rows); setTotal(quick.total); setMeaning(false);
      if (p.q.trim().length >= 3) {
        const deep = await searchRegister(p, 0, true, PAGE);
        if (my !== ticket.current) return;
        if (deep.meaning) { setRows(deep.rows); setTotal(deep.total); setMeaning(true); }
      }
      if (my === ticket.current) setBusy(false);
    })();
  }, [p]);

  const loadMore = useCallback(async () => {
    if (!rows || more.current.busy || rows.length >= total) return;
    more.current.busy = true;
    const my = ticket.current;
    const next = await searchRegister(p, rows.length, meaning, PAGE);
    if (my === ticket.current) setRows((o) => [...(o ?? []), ...next.rows.filter((r) => !(o ?? []).some((x) => x.d.id === r.d.id))]);
    more.current.busy = false;
  }, [rows, total, p, meaning]);

  const active = !!(p.q.trim() || p.standards.length || p.regions.length || p.capital || p.sources.length);
  const n = (x?: number) => (x ? ` · ${x.toLocaleString('en-US')}` : '');
  const visitor = count && !count.full;

  const top = (
    <View>
      {header}
      <View style={st.bar}>
        <Ionicons name="search" size={19} color={C.muted} />
        <TextInput value={text} onChangeText={setText} placeholder={t(grants ? 'Search the grants: a nation, a funder, an idea' : 'Search every deal: a nation, a funder, an idea')} placeholderTextColor={C.muted}
          style={[st.input, NO_OUTLINE]} returnKeyType="search" autoCorrect={false} />
        {text ? <Pressable onPress={() => setText('')} hitSlop={10}><Ionicons name="close-circle" size={19} color={C.muted} /></Pressable> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
        <Pressable onPress={() => { setText(''); setP({ ...EMPTY_REG, grants, nation: nation ?? null }); }} style={[st.all, !active && st.allOn]}>
          <Text style={[st.allT, !active && { color: C.gold }]}>{t(grants ? 'All grants' : 'All deals')}</Text>
        </Pressable>
        <Text style={st.lab}>BASE</Text>
        {FILTER_STANDARDS.map((s) => <StdChip key={s} s={s} on={p.standards.includes(s)} onPress={() => setP({ ...p, standards: toggle(p.standards, s) })} />)}
      </ScrollView>
      {nation ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
          {REG_SCOPES.map(([slug, label]) => (
            <Chip key={slug} label={t(label)} tone={p.regions.includes(slug) ? 'earth' : 'line'} onPress={() => setP({ ...p, regions: toggle(p.regions, slug) })} />
          ))}
          {REG_REGIONS.map(([slug, label]) => (
            <Chip key={slug} label={t(label)} tone={p.regions.includes(slug) ? 'earth' : 'line'} onPress={() => setP({ ...p, regions: toggle(p.regions, slug) })} />
          ))}
        </ScrollView>
      )}
      {grants ? null : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
        <Text style={st.lab}>{t('CAPITAL')}</Text>
        {(['private', 'public'] as const).map((c) => (
          <Chip key={c} label={t(c === 'private' ? 'Private capital' : 'Public capital') + n(count?.full ? srcN?.[c] : undefined)}
            tone={p.capital === c ? 'earth' : 'line'} onPress={() => setP({ ...p, capital: p.capital === c ? null : c })} />
        ))}
        <Text style={[st.lab, { marginLeft: 8 }]}>{t('SOURCE')}</Text>
        {REG_SOURCES.map(([slug, label]) => (
          <Chip key={slug} label={t(label) + n(count?.full ? srcN?.sources?.[slug] : undefined)}
            tone={p.sources.includes(slug) ? 'earth' : 'line'} onPress={() => setP({ ...p, sources: toggle(p.sources, slug) })} />
        ))}
      </ScrollView>}
      <View style={st.sumRow}>
        <Text style={[st.sum, { flex: 1 }]}>
          {/* Only the number (her words, 19 Dec 2026: "Just say the number of deals found"); never 0 */}
          {total > 0 ? grants ? t(total === 1 ? '1 grant' : '{n} grants', { n: total.toLocaleString('en-US') }) : t(active ? (total === 1 ? '1 deal found' : '{n} deals found') : (total === 1 ? '1 deal' : '{n} deals'), { n: total.toLocaleString('en-US') }) : busy ? t('Searching…') : ''}
        </Text>
        {!visitor && total > 0 ? (
          <Pressable style={st.dl} hitSlop={6} onPress={async () => {
            const r = await downloadRegister(p);
            if (r.error === 'web') notice(t('Download on a computer'), t('Open app.perfectnations.com in a browser to download the spreadsheet.'));
            else if (r.error) notice(t('Not downloaded'), t(r.error));
            else if (r.n < total) notice(t('{n} deals downloaded', { n: r.n.toLocaleString('en-US') }), t('The most in one day is 2,000 deals. Narrow the search to a nation or a standard, or come back tomorrow for more.'));
          }}>
            <Ionicons name="download-outline" size={16} color={C.goldDeep} />
            <Text style={st.dlT}>{t('Download')}</Text>
          </Pressable>
        ) : null}
      </View>
      {visitor ? (
        <View style={st.join}>
          <Text style={st.joinH}>{grants ? t('{n} grants, open to Co-Designers.', { n: (count!.grants ?? 0).toLocaleString('en-US') }) : t('You are seeing {a} of {b} deals.', { a: count!.preview, b: count!.deals.toLocaleString('en-US') })}</Text>
          <Text style={st.joinL}>{grants ? t('Join Perfect Nations, free, to see who gives grants, and to which nations.') : t('Join Perfect Nations, free, to see every deal of {n} nations.', { n: count!.nations })}</Text>
          <Btn small label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} style={{ alignSelf: 'flex-start', marginTop: 10 }} />
        </View>
      ) : null}
    </View>
  );

  if (rows === null) return <View style={{ flex: 1 }}>{top}<Loading /></View>;
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.d.id}
      contentContainerStyle={{ paddingBottom: 28 }}
      keyboardShouldPersistTaps="handled"
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={top}
      ListEmptyComponent={grants && visitor ? undefined : <Empty title={t(grants ? 'No grants match yet' : 'No deals match yet')} line={t('Try fewer words or fewer topics.')} />}
      renderItem={({ item }) => (
        <RegisterCard d={item.d} iso2={(item.d.nation_slug ? iso?.get(item.d.nation_slug)?.iso2 : undefined)} tag={item.how === 'meaning' ? 'Found by meaning' : undefined} />
      )}
    />
  );
}

const st = StyleSheet.create({
  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dl: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: C.gold, marginRight: 12, marginTop: 12 },
  dlT: { fontFamily: F.bodySemi, fontSize: 13, color: C.goldDeep },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 12, paddingHorizontal: 14, minHeight: 46, borderRadius: 23, backgroundColor: C.paper, borderWidth: 1.5, borderColor: C.earth },
  input: { flex: 1, fontFamily: F.bodyMed, fontSize: 15.5, color: C.ink, paddingVertical: 10 },
  row: { gap: 6, paddingHorizontal: 12, paddingTop: 10, alignItems: 'center' },
  lab: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.3, color: C.goldDeep, marginLeft: 2 },
  all: { paddingHorizontal: 12, minHeight: 28, borderRadius: 14, borderWidth: 1, borderColor: C.earth, justifyContent: 'center', backgroundColor: C.paper },
  allOn: { backgroundColor: C.earth },
  allT: { fontFamily: F.bodySemi, fontSize: 13, color: C.earth },
  sum: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth, marginHorizontal: 14, marginTop: 12 },
  join: { margin: 12, marginBottom: 2, padding: 14, borderRadius: 16, backgroundColor: C.earth },
  joinH: { fontFamily: F.head, fontSize: 20, color: C.ivory },
  joinL: { fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: 'rgba(244,236,216,0.86)', marginTop: 4 },
});
