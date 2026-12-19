// Posts that break up the run of deals in Latest news (her request, 19 Dec 2026: "It's very monotonous to have
// one deal after the other"; she chose Number of the day, Weekly round-ups and Nation spotlights, with photo cards).
// Each is built from the deals already loaded, so it costs no extra call: the week is the seven days up to the
// newest deal on the wire.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { C, F, STD_ICON, stdColor, tint } from '../lib/theme';
import { useNationName, useT } from '../lib/lang';
import type { Nation, NationLanguage, Wire } from '../lib/types';
import { Flag, MoneyText } from './ui';
import { portraitOf, useNationPop } from './NationPop';

export type Extra =
  | { kind: 'number'; key: string; w: Wire }
  | { kind: 'roundup'; key: string; std: string; ws: Wire[] }
  | { kind: 'spotlight'; key: string; nation: Nation; ws: Wire[] };

type Maps = { byName: Map<string, Nation>; lang: Map<string, NationLanguage> } | null | undefined;

const DAY = 86400000;
// A deal's size in US dollars, from its figure ("USD 750m", "US$1.2 billion"); null when it is not in dollars.
export function usd(f?: string | null): number | null {
  const m = /(?:USD|US\$)\s*([\d.,]+)\s*(bn|billion|b|m|million|k|thousand)?/i.exec(String(f ?? ''));
  if (!m) return null;
  const n = parseFloat(m[1].replace(/,/g, ''));
  if (!isFinite(n)) return null;
  const u = (m[2] ?? '').toLowerCase();
  return n * (u.startsWith('b') ? 1e9 : u.startsWith('m') ? 1e6 : u.startsWith('k') || u.startsWith('t') ? 1e3 : 1);
}

// The extra posts for the deals loaded so far, in the order they are mixed in.
export function buildExtras(ws: Wire[], maps: Maps): Extra[] {
  if (ws.length < 4) return [];
  const newest = Math.max(...ws.map((w) => Date.parse(w.published_on) || 0));
  const week = ws.filter((w) => (Date.parse(w.published_on) || 0) > newest - 7 * DAY);
  const out: Extra[] = [];
  // Number of the day: the largest deal of the week, in dollars
  const big = week.map((w) => ({ w, v: usd(w.figure ?? w.capital) })).filter((x) => x.v).sort((a, b) => b.v! - a.v!)[0];
  // Round-ups: each BASE standard with three deals or more this week, the busiest first
  const byStd = new Map<string, Wire[]>();
  week.forEach((w) => { if (w.standard) byStd.set(w.standard, [...(byStd.get(w.standard) ?? []), w]); });
  const rounds = [...byStd.entries()].filter(([, v]) => v.length >= 3).sort((a, b) => b[1].length - a[1].length)
    .map(([std, v]) => ({ kind: 'roundup' as const, key: 'r-' + std, std, ws: v.slice(0, 6) }));
  // Spotlights: each nation with two deals or more this week
  const byNation = new Map<string, Wire[]>();
  week.forEach((w) => (w.nations ?? []).forEach((n) => { if (maps?.byName.get(n)) byNation.set(n, [...(byNation.get(n) ?? []), w]); }));
  const spots = [...byNation.entries()].filter(([, v]) => v.length >= 2).sort((a, b) => b[1].length - a[1].length)
    .map(([n, v]) => ({ kind: 'spotlight' as const, key: 's-' + n, nation: maps!.byName.get(n)!, ws: v.slice(0, 3) }));
  if (big) out.push({ kind: 'number', key: 'n-' + big.w.id, w: big.w });
  for (let i = 0; i < Math.max(rounds.length, spots.length); i++) {
    if (rounds[i]) out.push(rounds[i]);
    if (spots[i]) out.push(spots[i]);
  }
  return out;
}

const iso = (maps: Maps, name?: string) => { const n = name ? maps?.byName.get(name) : undefined; return n ? maps?.lang.get(n.slug)?.iso2 : undefined; };

export function ExtraCard({ x, maps, titleOf }: { x: Extra; maps: Maps; titleOf: (w: Wire) => string }) {
  if (x.kind === 'number') return <NumberCard w={x.w} maps={maps} titleOf={titleOf} />;
  if (x.kind === 'roundup') return <RoundupCard std={x.std} ws={x.ws} maps={maps} titleOf={titleOf} />;
  return <SpotlightCard nation={x.nation} ws={x.ws} maps={maps} titleOf={titleOf} />;
}

function NumberCard({ w, maps, titleOf }: { w: Wire; maps: Maps; titleOf: (w: Wire) => string }) {
  const t = useT();
  const nn = useNationName();
  const first = w.nations?.[0];
  return (
    <Pressable onPress={() => router.push(`/deal/${w.id}`)} style={[st.card, st.numCard]} accessibilityLabel={t('Number of the day')}>
      <View style={st.kickRow}>
        <Ionicons name="sparkles" size={15} color={C.gold} />
        <Text style={[st.kick, { color: C.gold }]}>{t('Number of the day')}</Text>
      </View>
      <Text style={st.bigFig} adjustsFontSizeToFit numberOfLines={1}>{w.figure ?? w.capital}</Text>
      <Text style={st.numTitle} numberOfLines={3}>{titleOf(w)}</Text>
      <View style={st.numFoot}>
        {first ? <Flag iso2={iso(maps, first)} size={22} /> : null}
        <Text style={st.numWhere} numberOfLines={1}>{first ? nn(first, iso(maps, first)) : w.region ? t(w.region) : ''}</Text>
        <Text style={st.numMore}>{t('See the deal')} ›</Text>
      </View>
    </Pressable>
  );
}

function RoundupCard({ std, ws, maps, titleOf }: { std: string; ws: Wire[]; maps: Maps; titleOf: (w: Wire) => string }) {
  const t = useT();
  const nn = useNationName();
  const col = stdColor(std);
  return (
    <View style={st.card}>
      <View style={[st.rHead, { backgroundColor: col }]}>
        <Ionicons name={(STD_ICON[std] ?? 'albums') as any} size={22} color={C.paper} />
        <View style={{ flex: 1 }}>
          <Text style={[st.kick, { color: tint(C.paper, 0.85) }]}>{t('Weekly round-up')}</Text>
          <Text style={st.rTitle}>{t('This week in {s}', { s: t(std) })}</Text>
        </View>
        <Text style={st.rCount}>{t('{n} deals', { n: ws.length })}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, padding: 12 }}>
        {ws.map((w) => {
          const first = w.nations?.[0];
          return (
            <Pressable key={w.id} onPress={() => router.push(`/deal/${w.id}`)} style={[st.mini, { borderColor: tint(col, 0.35) }]}>
              <View style={st.miniHead}>
                {first ? <Flag iso2={iso(maps, first)} size={20} /> : null}
                <Text style={st.miniWhere} numberOfLines={1}>{first ? nn(first, iso(maps, first)) : w.region ? t(w.region) : ''}</Text>
              </View>
              <Text style={st.miniTitle} numberOfLines={4}>{titleOf(w)}</Text>
              {w.figure ? <MoneyText text={w.figure} style={st.miniFig} numberOfLines={1} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function SpotlightCard({ nation, ws, maps, titleOf }: { nation: Nation; ws: Wire[]; maps: Maps; titleOf: (w: Wire) => string }) {
  const t = useT();
  const nn = useNationName();
  const pop = useNationPop();
  const iso2 = maps?.lang.get(nation.slug)?.iso2;
  const pic = portraitOf(nation.slug, iso2);
  return (
    <View style={st.card}>
      <Pressable onPress={() => pop.open(nation.slug)} style={st.sTop} accessibilityLabel={nn(nation.name, iso2)}>
        {pic.uri ? <Image source={{ uri: pic.uri }} style={st.portrait} contentFit="cover" transition={150} /> : <View style={[st.portrait, { backgroundColor: C.earth }]} />}
        <View style={st.sShade}>
          <Text style={[st.kick, { color: C.gold }]}>{t('Nation spotlight')}</Text>
          <Text style={st.sName}>{nn(nation.name, iso2)}</Text>
          <Text style={st.sCount}>{t('{n} deals this week', { n: ws.length })}</Text>
        </View>
      </Pressable>
      {ws.map((w) => (
        <Pressable key={w.id} onPress={() => router.push(`/deal/${w.id}`)} style={st.sRow}>
          <View style={[st.dot, { backgroundColor: stdColor(w.standard, C.lagoon) }]} />
          <Text style={st.sDeal} numberOfLines={2}>{titleOf(w)}</Text>
          {w.figure ? <MoneyText text={w.figure} style={st.sFig} numberOfLines={1} /> : null}
        </Pressable>
      ))}
      <Pressable onPress={() => pop.open(nation.slug)} style={st.sBtn}>
        <Text style={st.sBtnT}>{t('Open the nation portrait')} ›</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: 18, marginHorizontal: 12, marginTop: 12, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  kickRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kick: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.6, textTransform: 'uppercase' },
  // Number of the day
  numCard: { backgroundColor: C.earth, borderColor: C.earth, padding: 18 },
  bigFig: { fontFamily: F.head, fontSize: 64, lineHeight: 70, color: C.gold, marginTop: 8 },
  numTitle: { fontFamily: F.head, fontSize: 19, lineHeight: 23, color: C.ivory, marginTop: 4 },
  numFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  numWhere: { fontFamily: F.bodySemi, fontSize: 14.5, color: tint(C.ivory, 0.85), flex: 1 },
  numMore: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.gold },
  // Weekly round-up
  rHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  rTitle: { fontFamily: F.head, fontSize: 20, lineHeight: 24, color: C.paper },
  rCount: { fontFamily: F.head, fontSize: 15, color: C.paper },
  mini: { width: 200, padding: 12, borderRadius: 14, borderWidth: 1.5, backgroundColor: C.ivory },
  miniHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniWhere: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.earth, flex: 1 },
  miniTitle: { fontFamily: F.bodyMed, fontSize: 14.5, lineHeight: 19, color: C.ink, marginTop: 6, minHeight: 76 },
  miniFig: { fontFamily: F.head, fontSize: 18, color: C.earth, marginTop: 6 },
  // Nation spotlight
  sTop: { height: 200, backgroundColor: C.earth },
  portrait: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sShade: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingTop: 30, paddingBottom: 12, backgroundColor: 'rgba(8,42,48,0.62)' },
  sName: { fontFamily: F.head, fontSize: 28, lineHeight: 31, color: C.ivory },
  sCount: { fontFamily: F.bodySemi, fontSize: 14, color: tint(C.ivory, 0.88) },
  sRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
  dot: { width: 10, height: 10, borderRadius: 5 },
  sDeal: { fontFamily: F.bodyMed, fontSize: 14.5, lineHeight: 19, color: C.ink, flex: 1 },
  sFig: { fontFamily: F.head, fontSize: 15, color: C.earth },
  sBtn: { paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: C.line },
  sBtnT: { fontFamily: F.bodySemi, fontSize: 15, color: C.goldDeep },
});
