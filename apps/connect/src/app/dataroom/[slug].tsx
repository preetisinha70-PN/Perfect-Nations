// Perfect <Nation>: the nation's Data Room, in the app's Co-Designer tier (Preeti Sinha, 16 Dec 2026: "Move the Data
// Rooms into the app's Co-Designer tier"). Four rooms, as on the website: Capital already committed, The Living Line,
// The Asset Ledger and The PN Pipeline. public.data_room(slug) decides what each person sees: Co-Designers (and the
// administrator) every room in full, with what is still open and what could not be sourced; members and visitors the
// counts and the first lines, and the way in (Join Perfect Nations, or Become a Co-Designer).
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, STD_COLOR } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { useT } from '../../lib/lang';
import { Btn, Empty, Kicker, Loading } from '../../components/ui';
import { GoldLine } from '../../components/GoldLine';
import { goCoDesigner } from '../../components/TierRings';

type Std = { standard: string; value: number | null; display: string | null; note: string | null; source: string | null; url: string | null };
type Cap = { id: string; deal: string; amount: string | null; status: string | null; date_text: string | null; funders: string[] | null; url: string | null };
type Pl = { list: string; product_label: string | null; when_label: string | null; deal: string; amount: string | null; status: string | null; url: string | null; earlier?: boolean; tag?: 'new' | 'moved' | null; board_date?: string | null };
type LL = { rows: [string, number | null, number | null, string, string, string][]; perfect_capita?: string; price?: string; gap?: string;
  gap_share?: string; population?: string; currency?: string; notes?: string[] };
type Room = {
  slug: string; nation: string; full: boolean; signed_in: boolean; ready: boolean; priced: string | null;
  counts: { cap: number; ll: number; al: number; al_classes: number; pl: number };
  cap: Cap[]; standards: Std[]; living_line: LL | null; ledger: [string, string, string, string, string, string][];
  uncounted: Record<string, string> | null; open: string[] | null; gaps: string[] | null; pipeline: Pl[]; pipeline_locked?: boolean;
};

const usd = (n: number | null | undefined, d = 0) => (n == null ? '' : `US$${n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`);
const open = (u?: string | null) => { if (u && /^https:\/\//.test(u)) WebBrowser.openBrowserAsync(u); };

export default function DataRoom() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const nav = useNavigation();
  const { session, me } = useAuth();
  const t = useT();
  const [r, setR] = useState<Room | null | undefined>(undefined);
  const load = useCallback(async () => {
    const { data } = await supabase.rpc('data_room', { p_slug: slug });
    setR((data as Room | null) ?? null);
  }, [slug]);
  useEffect(() => { load(); }, [load, session?.user.id, me?.is_co_designer]);
  useEffect(() => { if (r) nav.setOptions({ title: `Perfect ${r.nation}` }); }, [r?.nation]); // eslint-disable-line react-hooks/exhaustive-deps

  if (r === undefined) return <Loading />;
  if (r === null) return <Empty title={t('No such nation')} action={<Btn label={t('Nations')} onPress={() => router.replace('/nations')} />} />;
  const locked = !r.full;
  const more = (n: number, shown: number) => (locked && n > shown ? <Text style={st.more}>{t('{n} more for Co-Designers', { n: n - shown })}</Text> : null);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={st.hero}>
        <Kicker style={{ color: C.gold }}>{t('Perfect Nations Design Studio')}</Kicker>
        <Text style={st.h1}>{`Perfect ${r.nation}`}</Text>
        <Text style={st.lead}>{t('The Data Room of {x}: who already finances it, what the BASE standards cost, what it owns and what is coming to market.', { x: r.nation })}</Text>
        <View style={st.kpis}>
          <Kpi n={r.counts.cap} l={t('lines of capital already committed')} />
          <Kpi n={r.counts.ll} l={t('BASE standards on the Living Line')} />
          <Kpi n={r.counts.al} l={t('assets in the asset ledger')} />
          <Kpi n={r.counts.pl} l={t('deals in the PN Pipeline')} />
        </View>
        {r.full ? (
          <View style={st.badge}><Ionicons name="key" size={15} color={C.depth} /><Text style={st.badgeT}>{t('Open to you as a Co-Designer')}</Text></View>
        ) : (
          <View style={st.gate}>
            <Ionicons name="lock-closed" size={18} color={C.gold} />
            <View style={{ flex: 1 }}>
              <Text style={st.gateH}>{t('The full Data Room is for Co-Designers')}</Text>
              <Text style={st.gateL}>{t('Visitors and members see the first lines of each room. Co-Designers, by invitation, see everything.')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {session ? <Btn small label={t('Become a Co-Designer')} onPress={() => router.push('/co-designer')} />
                  : <Btn small label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} />}
              </View>
            </View>
          </View>
        )}
        {!r.ready ? <Text style={st.prep}>{t('The asset ledger and the Living Line for {x} are being prepared.', { x: r.nation })}</Text> : null}
      </View>

      <Section no="01" title={t('Capital already committed')} line={t('Who already finances {x}, line by line, each with its source.', { x: r.nation })}>
        {r.cap.map((c) => (
          <Pressable key={c.id} style={st.item} onPress={() => router.push(`/reg/${encodeURIComponent(c.id)}`)}>
            <Text style={st.itemT}>{c.deal}</Text>
            <Text style={st.itemM}>{[c.amount, c.status, c.date_text, (c.funders ?? []).join(', ')].filter(Boolean).join(' · ')}</Text>
          </Pressable>
        ))}
        {more(r.counts.cap, r.cap.length)}
        <Btn small kind="line" label={t('Every deal in {x}', { x: r.nation })} onPress={() => router.push({ pathname: '/register', params: { nation: r.slug, name: r.nation } })} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
      </Section>

      <Section no="02" title={t('The Living Line')} line={t('Where {x} stands on each BASE standard; for Co-Designers, the cost of each standard a person a year, and the Gap.', { x: r.nation })}>
        {r.living_line?.perfect_capita ? (
          <View style={st.sum}>
            <SumFig v={r.living_line.perfect_capita} l={t('a person a year: the cost of the BASE standards for one citizen')} />
            {r.living_line.price ? <SumFig v={r.living_line.price} l={t('a year: the price of the Living Line for every citizen')} /> : null}
            {r.living_line.gap ? <SumFig v={r.living_line.gap} l={`${t('a year at most: the Gap')}${r.living_line.gap_share ? `, ${r.living_line.gap_share}` : ''}`} /> : null}
          </View>
        ) : null}
        {r.standards.map((s) => {
          const row = r.living_line?.rows?.find((x) => x[0] === s.standard);
          const v = Math.max(0, Math.min(100, Number(s.value ?? 0)));
          return (
            <View key={s.standard} style={st.std}>
              <View style={st.stdTop}>
                <Text style={[st.stdN, { color: STD_COLOR[s.standard] ?? C.earth }]}>{s.standard}</Text>
                <Text style={st.stdV}>{s.display ?? ''}</Text>
              </View>
              <View style={st.trk}><View style={[st.bar, { width: `${v}%`, backgroundColor: STD_COLOR[s.standard] ?? C.earth }]} /></View>
              {s.note ? <Text style={st.itemM}>{s.note}</Text> : null}
              {s.source ? <Text style={st.src} onPress={() => open(s.url)}>{s.source}</Text> : null}
              {row ? (
                row[1] != null
                  ? <Text style={st.cost}>{`${usd(row[1], 2)} ${t('a person a year')}${row[2] ? ` · ${t('Gap')} ${usd(row[2])}` : ''}`}<Text style={st.src} onPress={() => open(row[4])}>{row[3] ? `  ${row[3]}` : ''}</Text></Text>
                  : <Text style={st.itemM}>{row[3]}</Text>
              ) : null}
            </View>
          );
        })}
        {locked ? <Text style={st.more}>{t('The cost of each standard and the Gap are for Co-Designers.')}</Text> : null}
        {r.living_line?.notes?.length ? (
          <View style={{ marginTop: 6 }}>
            {r.living_line.notes.map((x, i) => <Text key={i} style={st.note}>{x}</Text>)}
            {r.living_line.population ? <Text style={st.note}>{`${t('Population')} ${r.living_line.population}; ${r.living_line.currency ?? ''}.`}</Text> : null}
          </View>
        ) : null}
      </Section>

      <Section no="03" title={t('The Asset Ledger')} line={t('What {x} owns, in {n} classes, each line with its primary source.', { x: r.nation, n: r.counts.al_classes || 8 })}>
        {r.ledger.map((a, i) => (
          <View key={i} style={st.item}>
            <Text style={st.cls}>{a[0]}</Text>
            <Text style={st.itemT}>{a[1]}</Text>
            <Text style={st.fig}>{a[2]}{a[3] ? <Text style={st.itemM}>{`  ${a[3]}`}</Text> : null}</Text>
            {a[4] ? <Text style={st.src} onPress={() => open(a[5])}>{a[4]}</Text> : null}
          </View>
        ))}
        {more(r.counts.al, r.ledger.length)}
        {r.uncounted && Object.keys(r.uncounted).length ? (
          <View style={st.box}>
            <Text style={st.boxH}>{t('What no balance sheet counts')}</Text>
            {Object.entries(r.uncounted).map(([k, v]) => <Text key={k} style={st.note}><Text style={{ fontFamily: F.bodySemi }}>{k}. </Text>{v}</Text>)}
          </View>
        ) : null}
        {r.open?.length ? (
          <View style={st.box}>
            <Text style={st.boxH}>{t('Two sources, both shown')}</Text>
            {r.open.map((x, i) => <Text key={i} style={st.note}>{x}</Text>)}
          </View>
        ) : null}
        {r.gaps?.length ? (
          <View style={st.box}>
            <Text style={st.boxH}>{t('Still to be sourced')}</Text>
            {r.gaps.map((x, i) => <Text key={i} style={st.note}>{x}</Text>)}
          </View>
        ) : null}
      </Section>

      <Section no="04" title={t('The PN Pipeline')} line={t('What is coming to market for {x}, what has closed, and comparable deals.', { x: r.nation })}>
        {r.pipeline.map((p, i) => (
          <React.Fragment key={i}>
            {/* Preeti Sinha, 19 Dec 2026: comparable deals from before 2017 stay, with their year, under Earlier deals. */}
            {p.earlier && !r.pipeline[i - 1]?.earlier ? <Text style={st.grpH}>{t('Earlier deals')}</Text> : null}
            <Pressable style={st.item} onPress={() => open(p.url)}>
              <Text style={st.cls}>{[p.product_label, p.when_label].filter(Boolean).join(' · ')}</Text>
              {p.tag || p.board_date ? (
                <View style={st.tags}>
                  {p.tag === 'new' ? <Text style={[st.tag, st.tagNew]}>{t('New')}</Text> : null}
                  {p.tag === 'moved' ? <Text style={[st.tag, st.tagMoved]}>{t('Moved')}</Text> : null}
                  {p.board_date ? <Text style={[st.tag, st.tagBoard]}>{boardVote(p.board_date, t)}</Text> : null}
                </View>
              ) : null}
              <Text style={st.itemT}>{p.deal}</Text>
              <Text style={st.itemM}>{[p.amount, p.status].filter(Boolean).join(' · ')}</Text>
            </Pressable>
          </React.Fragment>
        ))}
        {r.pipeline_locked ? (
          <View style={st.box}>
            <Text style={st.boxH}>{t('{n} deals in the PN Pipeline, for Co-Designers', { n: r.counts.pl.toLocaleString('en-US') })}</Text>
            <Text style={st.note}>{t('Deals coming to market, debts falling due and comparable deals: the PN Pipeline is in the Co-Designer space.')}</Text>
            <Btn small label={t(session ? 'Ask to become a Co-Designer' : 'Join, then ask')} onPress={() => goCoDesigner(!!session)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
          </View>
        ) : (
          <>
            {!r.pipeline.length ? <Text style={st.itemM}>{t('No deals in the PN Pipeline for {x} yet.', { x: r.nation })}</Text> : null}
            {more(r.counts.pl, r.pipeline.length)}
          </>
        )}
      </Section>

      <GoldLine style={{ marginTop: 20, marginBottom: -11, zIndex: 2 }} />
      <Pressable style={st.out} onPress={() => router.push(`/nation/${r.slug}`)}>
        <Ionicons name="flag-outline" size={20} color={C.gold} />
        <Text style={st.outT}>{r.nation}</Text>
        <Ionicons name="chevron-forward" size={18} color={C.gold} style={{ marginLeft: 'auto' }} />
      </Pressable>
    </ScrollView>
  );
}

// 19 Dec 2026: a World Bank Board date still to come, as days when it is near and as a date when it is further off.
function boardVote(d: string, t: (s: string, v?: Record<string, string | number>) => string) {
  const days = Math.round((new Date(`${d}T12:00:00Z`).getTime() - Date.now()) / 86400000);
  if (days <= 0) return t('Board vote today');
  if (days <= 60) return t(days === 1 ? 'Board vote tomorrow' : 'Board vote in {n} days', { n: days });
  const [y, m] = d.split('-');
  return t('Board vote {m} {y}', { m: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1], y });
}

function Kpi({ n, l }: { n: number; l: string }) {
  return <View style={st.kpi}><Text style={st.kpiN}>{n.toLocaleString('en-US')}</Text><Text style={st.kpiL}>{l}</Text></View>;
}
function SumFig({ v, l }: { v: string; l: string }) {
  return <View style={st.sumF}><Text style={st.sumV}>{v}</Text><Text style={st.kpiLd}>{l}</Text></View>;
}
function Section({ no, title, line, children }: { no: string; title: string; line: string; children: React.ReactNode }) {
  return (
    <View style={st.sec}>
      <Text style={st.secNo}>{no}</Text>
      <Text style={st.secH}>{title}</Text>
      <Text style={st.secL}>{line}</Text>
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, padding: 16, paddingTop: 18 },
  h1: { fontFamily: F.head, fontSize: 34, lineHeight: 38, color: C.ivory, marginTop: 2 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: 'rgba(244,236,216,0.88)', marginTop: 6 },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  kpi: { flexBasis: '47%', flexGrow: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(227,194,88,0.35)' },
  kpiN: { fontFamily: F.head, fontSize: 26, color: C.gold },
  kpiL: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: 'rgba(244,236,216,0.85)' },
  kpiLd: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: C.gold },
  badgeT: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.depth },
  gate: { flexDirection: 'row', gap: 10, marginTop: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(227,194,88,0.5)', backgroundColor: 'rgba(8,42,48,0.5)' },
  gateH: { fontFamily: F.head, fontSize: 18, color: C.ivory },
  gateL: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: 'rgba(244,236,216,0.86)', marginTop: 2 },
  prep: { fontFamily: F.body, fontSize: 13.5, color: 'rgba(244,236,216,0.8)', marginTop: 10, fontStyle: 'italic' },
  sec: { marginHorizontal: 12, marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  secNo: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.4, color: C.terracotta },
  secH: { fontFamily: F.head, fontSize: 22, color: C.ink, marginTop: 2 },
  secL: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.muted, marginTop: 2, marginBottom: 6 },
  item: { paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.line },
  grpH: { fontFamily: F.head, fontSize: 17, color: C.earth, marginTop: 14, marginBottom: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 3, marginBottom: 1 },
  tag: { fontFamily: F.bodySemi, fontSize: 12, lineHeight: 16, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 9, overflow: 'hidden' },
  tagNew: { backgroundColor: C.gold, color: C.depth },
  tagMoved: { backgroundColor: C.terracotta, color: C.paper },
  tagBoard: { backgroundColor: 'rgba(11,61,69,0.09)', color: C.earth },
  itemT: { fontFamily: F.bodySemi, fontSize: 15.5, lineHeight: 20, color: C.ink },
  itemM: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted, marginTop: 2 },
  cls: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.1, color: C.terracotta, textTransform: 'uppercase' },
  fig: { fontFamily: F.head, fontSize: 18, color: C.goldDeep, marginTop: 2 },
  src: { fontFamily: F.body, fontSize: 12.5, color: C.earth, textDecorationLine: 'underline', marginTop: 2 },
  more: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.goldDeep, marginTop: 8 },
  sum: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  sumF: { flexBasis: '30%', flexGrow: 1, padding: 10, borderRadius: 12, backgroundColor: '#FBF3DC' },
  sumV: { fontFamily: F.head, fontSize: 21, color: C.goldDeep },
  std: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line },
  stdTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  stdN: { fontFamily: F.head, fontSize: 17 },
  stdV: { fontFamily: F.head, fontSize: 17, color: C.ink },
  trk: { height: 6, borderRadius: 3, backgroundColor: 'rgba(11,61,69,0.1)', marginTop: 4, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
  cost: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep, marginTop: 4 },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.ink, marginTop: 4 },
  box: { marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: '#F7F1E1' },
  boxH: { fontFamily: F.head, fontSize: 15, color: C.earth },
  out: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 14, backgroundColor: C.earth },
  outT: { fontFamily: F.head, fontSize: 18, color: C.ivory },
});
