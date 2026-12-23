// A nation's blueprint, inside the app: read from the same public file the website reads, so the two always agree.
// Every figure shows the source it came from. No composite score is shown. The BASE standards come last.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, stdColor, tint } from '../../lib/theme';
import { fetchBlueprint, nations } from '../../lib/data';
import type { NationLanguage } from '../../lib/types';
import { Btn, Empty, Flag, Kicker, Loading, StdChip } from '../../components/ui';
import { GoldLine } from '../../components/GoldLine';

type Src = { source?: string; url?: string };
const isMoney = (v?: string) => !!v && /^(US\$|\$|€|£|¥|[A-Z]{3}\s?\d)/.test(v.trim());

function Source({ s }: { s: Src }) {
  if (!s.source && !s.url) return null;
  return (
    <Pressable onPress={s.url ? () => WebBrowser.openBrowserAsync(s.url!) : undefined} disabled={!s.url} hitSlop={4} style={st.src}>
      <Ionicons name="link-outline" size={13} color={C.lagoon} />
      <Text style={[st.srcT, s.url ? { textDecorationLine: 'underline' } : null]}>{s.source ?? 'Source'}</Text>
    </Pressable>
  );
}

function Section({ k, h, children, col }: { k: string; h?: string; children: React.ReactNode; col?: string }) {
  return (
    <View>
    <GoldLine style={{ marginTop: 14, marginHorizontal: 12 }} />
    <View style={st.sec}>
      <Kicker style={col ? { color: col } : undefined}>{k}</Kicker>
      {h ? <Text style={st.h}>{h}</Text> : null}
      {children}
    </View>
    </View>
  );
}

export default function Blueprint() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const nav = useNavigation();
  const [bp, setBp] = useState<any>(undefined);
  const [lang, setLang] = useState<Map<string, NationLanguage> | null>(null);
  const [showSrc, setShowSrc] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchBlueprint(slug).then((j) => alive && setBp(j));
    nations().then((n) => alive && setLang(n.lang));
    return () => { alive = false; };
  }, [slug]);
  useEffect(() => { if (bp?.nation) nav.setOptions({ title: `${bp.nation} Blueprint` }); }, [bp, nav]);

  if (bp === undefined) return <Loading />;
  if (!bp) return <Empty title="This blueprint could not be opened" line="Check the connection and try again." action={<Btn label="Try again" onPress={() => { setBp(undefined); fetchBlueprint(slug).then(setBp); }} />} />;

  const name: string = bp.nation ?? slug;
  const cov = bp.coverage ?? {};
  const furthest: string | undefined = cov.set_by;
  const g: any[] = Array.isArray(bp.guarantees) ? bp.guarantees : [];
  const record: any[] = bp.capital?.record ?? [];
  const landmarks: any[] = bp.capital?.landmarks ?? [];
  const assets: any[] = bp.assets?.items ?? [];
  const ent: any[] = bp.enterprises?.items ?? [];
  const brief = bp.brief ?? {};

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 36 }}>
      <View style={st.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Flag iso2={lang?.get(slug)?.iso2} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={st.heroK}>The {name} Blueprint</Text>
            <Text style={st.heroH}>{brief.heading ?? name}</Text>
          </View>
        </View>
        {bp.hero?.lead ? <Text style={st.heroL}>{bp.hero.lead}</Text> : null}
        {bp.hero?.stats?.length ? (
          <View style={st.stats}>
            {bp.hero.stats.map((x: any, i: number) => (
              <View key={i} style={st.stat}>
                <Text style={[st.statV, isMoney(x.value) && { color: C.gold }]}>{x.value}</Text>
                <Text style={st.statL}>{x.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
          <Btn small label={`Follow ${name}`} onPress={() => router.push(`/nation/${slug}`)} />
        </View>
      </View>

      {brief.text ? (
        <Section k="In brief">
          <Text style={st.p}>{brief.text}</Text>
          {brief.sources?.length ? (
            <Pressable onPress={() => setShowSrc(!showSrc)} style={{ marginTop: 6 }} hitSlop={6}>
              <Text style={st.more}>{showSrc ? 'Hide the sources' : `Sources (${brief.sources.length})`}</Text>
            </Pressable>
          ) : null}
          {showSrc ? brief.sources.map((s: any, i: number) => <Source key={i} s={{ source: s.text, url: s.url }} />) : null}
        </Section>
      ) : null}

      {record.length ? (
        <Section k="Capital" h={bp.capital?.heading} col={C.goldDeep}>
          {record.map((x, i) => (
            <View key={i} style={st.rec}>
              <Text style={[st.recV, x.money ? { color: C.goldDeep } : null]}>{x.value}</Text>
              <Text style={st.p}>{x.text}</Text>
              <Source s={x} />
            </View>
          ))}
        </Section>
      ) : null}

      {landmarks.length ? (
        <Section k="Landmarks" h="The deals that shaped it">
          {landmarks.map((x, i) => (
            <View key={i} style={st.land}>
              <View style={st.year}><Text style={st.yearT}>{x.year}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={st.landH}>{x.title}{x.figure ? <Text style={x.money ? { color: C.goldDeep } : null}>{`  ${x.figure}`}</Text> : null}</Text>
                <Text style={st.small}>{x.text}</Text>
                <Source s={x} />
              </View>
            </View>
          ))}
        </Section>
      ) : null}

      {assets.length ? (
        <Section k="Assets" h={bp.assets?.heading}>
          {assets.map((x, i) => {
            const pic = x.thumb ?? x.images?.[0];
            const col = x.tint?.[0] ?? C.lagoon;
            return (
              <View key={i} style={[st.asset, { borderColor: tint(col, 0.5) }]}>
                {pic ? <Image source={{ uri: pic }} style={st.assetImg} contentFit="cover" /> : null}
                <View style={{ padding: 12 }}>
                  <Text style={[st.assetN, { color: col }]}>{x.name}</Text>
                  {x.figure ? <Text style={st.assetF}>{x.figure} <Text style={st.small}>{x.label}</Text></Text> : null}
                  {x.text ? <Text style={st.p}>{x.text}</Text> : null}
                </View>
              </View>
            );
          })}
        </Section>
      ) : null}

      {ent.length ? (
        <Section k="Enterprises" h={bp.enterprises?.heading}>
          {ent.map((x, i) => (
            <View key={i} style={st.rec}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {x.standard ? <StdChip s={x.standard} small /> : null}
                <Text style={st.landH}>{x.name}</Text>
              </View>
              <Text style={st.p}>{x.text}</Text>
              <Source s={x} />
            </View>
          ))}
        </Section>
      ) : null}

      {g.length ? (
        <Section k="The BASE standards" h={`Where ${name} stands`}>
          <Text style={[st.p, { marginBottom: 8 }]}>The BASE standards are the basic standards of living for everyone: food, water, shelter, energy, education, health and livelihood.</Text>
          {furthest ? (
            <View style={[st.far, { borderColor: stdColor(furthest, C.terracotta), backgroundColor: tint(stdColor(furthest, C.terracotta), 0.08) }]}>
              <Text style={[st.farK, { color: stdColor(furthest, C.terracotta) }]}>Furthest from reach: {furthest}</Text>
              {cov.gap ? <Text style={[st.farV, { color: stdColor(furthest, C.terracotta) }]}>{cov.gap}</Text> : null}
              {cov.gap_text ? <Text style={st.p}>{cov.gap_text}</Text> : null}
            </View>
          ) : null}
          {g.map((x, i) => {
            const col = stdColor(x.name, C.earth);
            const v = typeof x.value === 'number' ? Math.max(0, Math.min(100, x.value)) : null;
            return (
              <View key={i} style={st.std}>
                <View style={st.stdTop}>
                  <StdChip s={x.name} small />
                  {x.name === furthest ? <Text style={st.farTag}>Furthest</Text> : null}
                  <Text style={[st.stdV, { color: col }]}>{x.display ?? ''}</Text>
                </View>
                {v !== null ? (
                  <View style={st.track}><View style={[st.fill, { width: `${v}%`, backgroundColor: col }]} /></View>
                ) : null}
                {x.note ? <Text style={st.small}>{x.note}</Text> : null}
                <Source s={x} />
              </View>
            );
          })}
        </Section>
      ) : null}

      <View style={{ padding: 16, gap: 10 }}>
        <Btn label={`Talk about ${name} with Co-Designers`} onPress={() => router.push(`/nation/${slug}`)} />
        {bp.updated ? <Text style={[st.small, { textAlign: 'center' }]}>Blueprint updated {bp.updated}</Text> : null}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, padding: 18, paddingBottom: 20 },
  heroK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.5, textTransform: 'uppercase', color: C.gold },
  heroH: { fontFamily: F.head, fontSize: 27, lineHeight: 30, color: C.ivory, marginTop: 2 },
  heroL: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: 'rgba(244,236,216,0.9)', marginTop: 12 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 14 },
  stat: { flex: 1, padding: 10, borderRadius: 12, backgroundColor: 'rgba(244,236,216,0.08)', borderWidth: 1, borderColor: 'rgba(227,194,88,0.3)' },
  statV: { fontFamily: F.head, fontSize: 24, color: C.ivory },
  statL: { fontFamily: F.body, fontSize: 12.5, lineHeight: 16, color: 'rgba(244,236,216,0.8)', marginTop: 2 },
  sec: { marginHorizontal: 12, marginTop: 6, padding: 14, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, gap: 4 },
  h: { fontFamily: F.head, fontSize: 23, lineHeight: 26, color: C.earth, marginBottom: 4 },
  p: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink },
  small: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted },
  more: { fontFamily: F.bodySemi, fontSize: 14, color: C.lagoon, textDecorationLine: 'underline' },
  src: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, alignSelf: 'flex-start' },
  srcT: { fontFamily: F.bodyMed, fontSize: 12.5, color: C.lagoon },
  far: { padding: 12, borderRadius: 12, borderLeftWidth: 4, marginBottom: 8 },
  farK: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase' },
  farV: { fontFamily: F.head, fontSize: 34, lineHeight: 36 },
  farTag: { fontFamily: F.head, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase', color: C.terracotta },
  std: { paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
  stdTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stdV: { marginLeft: 'auto', fontFamily: F.head, fontSize: 22 },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(11,61,69,0.09)', marginVertical: 6, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  rec: { paddingVertical: 10, borderTopWidth: 1, borderColor: C.line, gap: 2 },
  recV: { fontFamily: F.head, fontSize: 26, color: C.earth },
  land: { flexDirection: 'row', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
  year: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: C.earth, alignSelf: 'flex-start' },
  yearT: { fontFamily: F.head, fontSize: 14, color: C.gold },
  landH: { fontFamily: F.headSemi, fontSize: 18, lineHeight: 21, color: C.earth, flexShrink: 1 },
  asset: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginTop: 8, backgroundColor: C.paper },
  assetImg: { width: '100%', aspectRatio: 768 / 420, backgroundColor: C.ivory },
  assetN: { fontFamily: F.head, fontSize: 21 },
  assetF: { fontFamily: F.head, fontSize: 22, color: C.earth },
});
