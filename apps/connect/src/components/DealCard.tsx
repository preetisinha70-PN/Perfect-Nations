// A deal on the Perfect Nations Wire, as a post in the feed.
// 19 Dec 2026, Preeti Sinha, President and CEO: "Can we make the deals more like Instagram with videos and images in
// addition to the facts and termsheet" (in the app's deal feed, with motion cards Perfect Nations designs; the
// newsletter stays text only). Each deal is a post of slides to swipe: the motion card (the deal in its BASE
// standard's colour, its figure counting up, its nation's flag in moving rings), the term sheet, why it matters, and
// where it comes from. A news report is never named or linked: the source shows only when it is trusted, else the
// Perfect Nations Auditor's check. Then the actions: like, comment, share, the full deal.
// 20 Dec 2026: comments sit under the deal (the bubble opens them on the deal's page), and the newest show under the
// card; the term sheet is shown whole, over two pages when it must be (see TermSlide).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, STANDARDS, STD_ICON, dayText, moneyParts, stdColor, stdKey, tint } from '../lib/theme';
import type { DealTalk, Nation, NationLanguage, NoteLite, Wire, WireActivity } from '../lib/types';
import type { DealText } from '../lib/data';
import { locale, useDealType, useLang, useNationName, useT } from '../lib/lang';
import { Image } from 'expo-image';
import { Chip, Flag, MoneyText, StdChip } from './ui';
import { dealPhoto } from '../lib/dealImages';

// The laurels and seven stars of the Perfect Nations logo, without the cup: the seal around the
// Auditor's shield on the source slide (her request, 19 Dec 2026).
const WREATH = require('../../assets/seal-wreath.png');

// The seal: laurels and stars, the shield in the middle, with the check mark once the Perfect Nations
// Auditor has verified the deal. It sizes itself to the free space of the slide and hides if there is none.
export function Seal({ verified, color = C.lagoon }: { verified: boolean; color?: string }) {
  const t = useT();
  const [h, setH] = useState(0);
  const d = Math.min(132, h - 6);
  return (
    <View style={st.sealBox} onLayout={(e: LayoutChangeEvent) => setH(e.nativeEvent.layout.height)}>
      {d >= 64 ? (
        <View style={{ width: d, height: d * 0.98 }} accessibilityLabel={verified ? t('Verified by Perfect Nations Auditor') : t('Not yet verified by the Perfect Nations Auditor')}>
          <Image source={WREATH} style={{ width: d, height: d * 0.98 }} contentFit="contain" />
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingTop: d * 0.1 }]}>
            <Ionicons name={verified ? 'shield-checkmark' : 'shield-outline'} size={d * 0.44} color={verified ? C.verified : color} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

// The Auditor's seal, small, for the row of like and share (19 Dec 2026, her words: "We can just have the badge with
// laurels and stars small on the right of the line with share and like and just have the shield ticked or not").
// Verified: a green shield with its check mark; not yet verified: the plain outline (her request, 19 Dec 2026, about 5 pm).
function SealBadge({ verified, size = 32 }: { verified: boolean; size?: number }) {
  const t = useT();
  return (
    <View style={{ width: size, height: size * 0.98 }} accessibilityLabel={verified ? t('Verified by Perfect Nations Auditor') : t('Not yet verified by the Perfect Nations Auditor')}>
      <Image source={WREATH} style={{ width: size, height: size * 0.98 }} contentFit="contain" />
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingTop: size * 0.1 }]}>
        <Ionicons name={verified ? 'shield-checkmark' : 'shield-outline'} size={size * 0.46} color={verified ? C.verified : C.lagoon} />
      </View>
    </View>
  );
}

type Props = {
  w: Wire;
  act?: WireActivity;
  liked?: boolean;
  onLike?: () => void;
  byName?: Map<string, Nation>;
  lang?: Map<string, NationLanguage>;
  title?: string;
  compact?: boolean;
  note?: NoteLite;
  open?: boolean;
  tag?: string;
  text?: DealText;
  photo?: boolean; // open with a photo from the deal image library (19 Dec 2026)
  talk?: DealTalk[]; // the newest comments under the deal, shown under the card like Instagram (20 Dec 2026)
};

// A photo card: an image from the library (made with an image generator, not a photograph), the deal's figure on a small
// tag, and the credit "Image: Perfect Nations" (her choice, 19 Dec 2026, replacing "Illustrative image"),
// so no one takes it for a photo of the deal itself.
// No caption under the card (her request, 19 Dec 2026, 5.18 pm: "take out that whole line, pictured"); what the image
// shows is kept only for screen readers.
function PhotoSlide({ uri, size, h, fig, label, alt }: { uri: string; size: number; h: number; fig: string | null; label: string; alt?: string }) {
  return (
    <View style={[st.slide, { width: size, height: h, backgroundColor: C.earth }]}>
      <Image source={{ uri }} style={{ width: size, height: h }} contentFit="cover" transition={200} accessibilityLabel={alt ? `${alt} ${label}` : label} />
      {fig ? <View style={st.pFig}><Text style={st.pFigT} numberOfLines={1}>{fig}</Text></View> : null}
      <View style={st.pIll}><Text style={st.pIllT}>{label}</Text></View>
    </View>
  );
}

const NATIVE = Platform.OS !== 'web';
const APP = 'https://app.perfectnations.com';

// What each BASE standard means for the people of a nation, in a line.
export const WHY: Record<string, string> = {
  Food: 'Food a nation can grow, store and afford, for every family.',
  Water: 'Clean, safe water within reach of every home.',
  Shelter: 'Safe, decent homes, and the streets and services around them.',
  Energy: 'Power for homes, clinics, schools and work.',
  Education: 'Schooling and skills for every child and every worker.',
  Health: 'Care within reach, and the clinics and medicines to give it.',
  Livelihood: 'Work, enterprise and income that lift families for good.',
  Transport: 'Rail, roads and ports that carry people to work, school and care.',
};

// Every standard a deal serves: the wire's own first, then the others its Deal Note names (19 Dec 2026; Preeti Sinha,
// President and CEO: "In Bangladesh this deal is not just about education. Can you add the agriculture and railway
// elements").
export const dealStandards = (w: Wire, note?: NoteLite) => {
  const out: string[] = [];
  for (const x of [w.standard, ...(note?.standards ?? [])]) {
    const k = stdKey(x);
    if (k && !out.includes(k)) out.push(k);
  }
  return out;
};
const listWords = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const NUM_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
// Transport is an Enabler, not a BASE standard: it is named as the ground the standards stand on.
function whyMany(stds: string[], where: string) {
  const base = stds.filter((k) => STANDARDS.includes(k)).map((k) => k.toLowerCase());
  const rest = stds.filter((k) => !STANDARDS.includes(k)).map((k) => k.toLowerCase());
  const head = base.length > 1 ? `This deal moves ${NUM_WORDS[base.length]} BASE standards at once in ${where}: ${listWords(base)}`
    : `This deal moves the BASE standard of ${base[0] ?? 'living'} in ${where}`;
  return rest.length ? `${head}, and the ${listWords(rest)} they stand on` : head;
}

const longDate = (iso?: string | null, loc = 'en-GB') =>
  iso ? new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// "US$1.25bn" -> { pre: 'US$', n: 1.25, dp: 2, post: 'bn' }, so the figure can count up.
function figParts(f?: string | null) {
  const m = /^(\D*?)(\d+(?:\.\d+)?)(\D*)$/.exec(String(f ?? '').replace(/,/g, ''));
  if (!m) return null;
  return { pre: m[1], n: parseFloat(m[2]), dp: (m[2].split('.')[1] ?? '').length, post: m[3] };
}

export function CountUp({ text, style, run }: { text: string; style: any; run: boolean }) {
  const p = useMemo(() => figParts(text), [text]);
  const v = useRef(new Animated.Value(0)).current;
  const fmt = (x: number) => (p ? `${p.pre}${x.toLocaleString('en-US', { minimumFractionDigits: p.dp, maximumFractionDigits: p.dp })}${p.post}` : text);
  const [shown, setShown] = useState(fmt(0));
  useEffect(() => {
    if (!p) { setShown(text); return; }
    const id = v.addListener(({ value }) => setShown(fmt(p.n * value)));
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: run ? 1300 : 0, delay: run ? 250 : 0, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => { a.stop(); v.removeListener(id); };
  }, [text, run]);
  return <Text style={style} numberOfLines={1} adjustsFontSizeToFit>{shown}</Text>;
}

// Rings that widen and fade behind the flag, without end: the motion of the card.
export function Rings({ col, d = 120, to = 2.1 }: { col: string; d?: number; to?: number }) {
  const vals = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const loops = vals.map((v, i) =>
      Animated.loop(Animated.sequence([
        Animated.delay(i * 900),
        Animated.timing(v, { toValue: 1, duration: 2700, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: NATIVE }),
      ])),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, []);
  return (
    <>
      {vals.map((v, i) => (
        <Animated.View key={i} pointerEvents="none"
          style={[st.ring, { width: d, height: d, borderRadius: d / 2, borderColor: tint(col === C.gold ? C.ivory : C.gold, 0.7),
            opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.75, 0] }),
            transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, to] }) }] }]} />
      ))}
    </>
  );
}

export function Rise({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 650, delay, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}

// The motion card (19 Dec 2026, 6.05 pm, her words: "I would rather have the headline in the middle in the bigger
// font and maybe 100 million below it ... for all the cards"): the kind of deal at the top, the flag small in its
// rings, the headline large in the middle, the figure counting up below it, the wire and date at the foot.
function MotionSlide({ w, size, h, col, iso2, title, fig, run, type }: { w: Wire; size: number; h: number; col: string; iso2?: string; title: string; fig: string | null; run: boolean; type: string }) {
  const t = useT();
  const { lang } = useLang();
  const icon = STD_ICON[stdKey(w.standard)];
  const wide = size > 520;
  const head = Math.round(Math.min(wide ? 33 : 30, Math.max(22, size * 0.07)));
  const big = Math.round(Math.min(wide ? 58 : 60, Math.max(38, size * 0.125)));
  const flag = wide ? 40 : Math.round(Math.min(48, size * 0.11));
  return (
    <View style={[st.slide, { width: size, height: h, backgroundColor: col }]}>
      <View style={[st.band, { backgroundColor: tint('#FFFFFF', 0.07) }]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint(C.depth, 0.42) }]} />
      {icon ? <Ionicons name={icon as any} size={h * 0.6} color={tint('#FFFFFF', 0.05)} style={{ position: 'absolute', right: -size * 0.06, top: h * 0.04 }} /> : null}
      <View style={st.mTop}>
        <Text style={st.mKick} numberOfLines={1}>{type}</Text>
        {w.sovereign ? <Text style={st.mNl}>{t('Nation-led')}</Text> : null}
      </View>
      <View style={st.mCenter}>
        <View style={[st.mMid, { height: flag + 26 }]}>
          <Rings col={col} d={flag + 18} to={1.8} />
          <View style={st.mFlag}><Flag iso2={iso2} size={flag} /></View>
        </View>
        <Rise delay={80}>
          <Text style={[st.mTitle, { fontSize: head, lineHeight: Math.round(head * 1.14) }]} numberOfLines={wide ? 3 : 4}>
            {moneyParts(title).map((x, i) => (x.money ? <Text key={i} style={{ color: C.gold }}>{x.t}</Text> : x.t))}
          </Text>
        </Rise>
        <Rise delay={220} style={{ marginTop: 6 }}>
          {fig ? <CountUp text={fig} run={run} style={[st.mFig, { fontSize: big, lineHeight: Math.round(big * 1.08) }]} />
            : <Text style={[st.mFig, { fontSize: Math.round(big * 0.6), lineHeight: Math.round(big * 0.68) }]} numberOfLines={1} adjustsFontSizeToFit>{w.standard ? t(w.standard) : w.region ? t(w.region) : t('New deal')}</Text>}
        </Rise>
      </View>
      <Text style={st.mBrand} numberOfLines={1}>{t('Perfect Nations Wire').toUpperCase()}{'  ·  '}{longDate(w.published_on, locale(lang)).toUpperCase()}</Text>
    </View>
  );
}

// The term sheet, whole. 20 Dec 2026, Preeti Sinha: "can the entire term sheet be there in print small to match the
// space available ... It's a little annoying to not be able to complete the sentences", then "Or we could split the
// term sheets onto 2 slides and call them term sheet and say page 1 and page 2 at the bottom". So no row is ever cut:
// the type shrinks step by step (15 px down to 12.5 px) until every row fits one slide; a sheet that still does not
// fit is set at the largest size (down to 12 px) that fits two slides (then three), with whole rows on each,
// "Page 1 of 2" at the bottom of each, and "Not yet stated" and the note on the last page. A hidden copy measures
// the rows first.
const TERM_SIZES = [15, 14.5, 14, 13.5, 13, 12.5, 12];
const ONE_PAGE_FLOOR = 12.5; // one slide down to 12.5 px; a sheet set over two pages may go to 12 px
type TermFit = { size: number; pages: number[][] };
type TermDims = { rows: number[]; kick: number; un: number; note: number };
const PAGE_LABEL = 20; // "Page 1 of 2" and its gap

const termRows = (w: Wire, note?: NoteLite) => ((note?.terms?.length ? note.terms : w.terms) ?? []).filter((x) => x && x[0] && x[1] && x[0] !== 'Announced');
const termUnstated = (w: Wire, note?: NoteLite) => ((note?.terms?.length ? note.unstated : w.unstated) ?? []).filter(Boolean);
const tSizes = (size: number) => ({
  v: { fontSize: size, lineHeight: Math.round(size * 1.27) },
  k: { fontSize: Math.max(10.5, Math.round(size * 0.8 * 2) / 2), lineHeight: Math.round(Math.max(10.5, size * 0.8) * 1.25), width: Math.round(size * 6.6) },
  row: { paddingVertical: size >= 14 ? 6 : size >= 13 ? 4 : 3 },
});

// Whole rows into pages of the slide's height; the last page also holds "Not yet stated" and the note.
function packTerms(d: TermDims, h: number): number[][] {
  const avail = h - 16 - d.kick - 6 - 14;
  const last = (d.un ? d.un + 8 : 0) + d.note + 10;
  const all = d.rows.map((_, i) => i);
  if (d.rows.reduce((a, b) => a + b, 0) + last <= avail) return [all];
  const pages: number[][] = [];
  let cur: number[] = [];
  let used = 0;
  d.rows.forEach((rh, i) => {
    if (cur.length && used + rh > avail - PAGE_LABEL) { pages.push(cur); cur = []; used = 0; }
    cur.push(i);
    used += rh;
  });
  // the last page needs room for its foot: move its first rows on to a page of their own until it fits
  while (cur.length > 1 && used + last > avail - PAGE_LABEL) {
    const moved: number[] = [];
    while (cur.length > 1 && used + last > avail - PAGE_LABEL) { const j = cur.shift()!; used -= d.rows[j]; moved.push(j); }
    pages.push(moved);
  }
  pages.push(cur);
  return pages;
}

// The hidden copy: lays the rows out at each size in turn (largest first) and reports the fit.
function TermMeasure({ w, note, col, width, h, onFit }: { w: Wire; note?: NoteLite; col: string; width: number; h: number; onFit: (f: TermFit) => void }) {
  const t = useT();
  const rows = termRows(w, note);
  const un = termUnstated(w, note);
  const [i, setI] = useState(0);
  const got = useRef<Record<string, number>>({});
  const dims = useRef<TermDims[]>([]);
  const done = useRef(false);
  const size = TERM_SIZES[i];
  const z = tSizes(size);
  const kc = col === C.gold ? C.goldDeep : col;
  const want = rows.length + 2 + (un.length ? 1 : 0);
  const record = (key: string, v: number) => {
    if (done.current) return;
    got.current[key] = Math.ceil(v);
    if (Object.keys(got.current).length < want) return;
    const g = got.current;
    const d: TermDims = { rows: rows.map((_, j) => g['r' + j] ?? 0), kick: g.k ?? 0, un: g.u ?? 0, note: g.n ?? 0 };
    dims.current[i] = d;
    if (size >= ONE_PAGE_FLOOR && packTerms(d, h).length === 1) { done.current = true; onFit({ size, pages: [rows.map((_, j) => j)] }); return; }
    if (i < TERM_SIZES.length - 1) { got.current = {}; setI(i + 1); return; }
    done.current = true;
    for (let k = 2; k <= 8; k++) {
      for (let s = 0; s < TERM_SIZES.length; s++) {
        const pg = dims.current[s] ? packTerms(dims.current[s], h) : null;
        if (pg && pg.length <= k) { onFit({ size: TERM_SIZES[s], pages: pg }); return; }
      }
    }
  };
  const on = (key: string) => (e: LayoutChangeEvent) => record(key, e.nativeEvent.layout.height);
  return (
    <View key={i} pointerEvents="none" style={[st.measure, { width: width - 32 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Text onLayout={on('k')} style={[st.sKick, { color: kc }]}>{t('The term sheet')}</Text>
      {rows.map(([k, v], j) => (
        <View key={j} onLayout={on('r' + j)} style={[st.tRow, z.row]}>
          <Text style={[st.tK, z.k, { color: kc }]}>{t(k)}</Text>
          <Text style={[st.tV, z.v]}>{v}</Text>
        </View>
      ))}
      {un.length ? <Text onLayout={on('u')} style={st.tUn}>{t('Not yet stated: {x}.', { x: un.map((u) => t(u)).join(', ') })}</Text> : null}
      <Text onLayout={on('n')} style={st.tNote}>{note ? t('Deal Note No. {n} sets out the full terms.', { n: note.no }) : t('Set out by Perfect Nations from the facts of the deal. Not an offer or investment advice.')}</Text>
    </View>
  );
}

function TermSlide({ w, size, h, col, note, fit, page = 0 }: { w: Wire; size: number; h: number; col: string; note?: NoteLite; fit?: TermFit | null; page?: number }) {
  const t = useT();
  // the Deal Note's own term sheet when there is one, else the one written from the facts of the deal
  const all = termRows(w, note);
  const un = termUnstated(w, note);
  const pages = fit?.pages ?? [all.map((_, i) => i)];
  const z = tSizes(fit?.size ?? TERM_SIZES[0]);
  const rows = (pages[page] ?? []).map((i) => all[i]).filter(Boolean);
  const first = pages.slice(0, page).reduce((a, p) => a + p.length, 0);
  const last = page === pages.length - 1;
  const kc = col === C.gold ? C.goldDeep : col;
  return (
    <View style={[st.slide, st.paperSlide, { width: size, height: h }]}>
      <Ionicons name="document-text" size={h * 0.42} color={tint(col, 0.07)} style={st.ghost} />
      <View style={[st.sBand, { backgroundColor: col }]} />
      <Text style={[st.sKick, { color: kc }]}>{t('The term sheet')}</Text>
      <View style={{ marginTop: 6 }}>
        {rows.map(([k, v], i) => (
          <View key={i} style={[st.tRow, z.row, (first + i) % 2 === 1 && { backgroundColor: tint(col, 0.06) }]}>
            <Text style={[st.tK, z.k, { color: kc }]}>{t(k)}</Text>
            <Text style={[st.tV, z.v]}>{v}</Text>
          </View>
        ))}
      </View>
      {last && un.length ? <Text style={st.tUn}>{t('Not yet stated: {x}.', { x: un.map((u) => t(u)).join(', ') })}</Text> : null}
      {last ? <Text style={st.tNote}>{note ? t('Deal Note No. {n} sets out the full terms.', { n: note.no }) : t('Set out by Perfect Nations from the facts of the deal. Not an offer or investment advice.')}</Text> : null}
      {pages.length > 1 ? <Text style={st.tPage}>{t('Page {a} of {b}', { a: page + 1, b: pages.length })}</Text> : null}
    </View>
  );
}

function WhySlide({ w, size, h, col, home, stds }: { w: Wire; size: number; h: number; col: string; home: Nation | null; stds: string[] }) {
  const t = useT();
  const { lang } = useLang();
  const std = stds[0] ?? stdKey(w.standard);
  const many = stds.length > 1;
  const where = (w.nations ?? []).length === 1 ? w.nations![0] : w.region ?? 'the nations';
  return (
    <View style={[st.slide, { width: size, height: h, backgroundColor: C.earth, padding: 18 }]}>
      <Text style={[st.sKick, { color: C.gold }]}>{t('Why it matters')}</Text>
      {many ? (
        <View style={{ marginTop: 14, gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {stds.map((k) => (
              <View key={k} style={[st.whyIconS, { backgroundColor: stdColor(k) }]}>
                <Ionicons name={(STD_ICON[k] ?? 'globe') as any} size={22} color={C.paper} />
              </View>
            ))}
          </View>
          <Text style={st.whyStdS} numberOfLines={2}>{stds.map((k) => t(k)).join(' · ')}</Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
          <View style={[st.whyIcon, { backgroundColor: col }]}>
            <Ionicons name={(STD_ICON[std] ?? 'globe') as any} size={30} color={C.paper} />
          </View>
          <Text style={st.whyStd}>{std ? t(std) : t('Development')}</Text>
        </View>
      )}
      {many ? null : <Text style={st.whyLine}>{t(WHY[std] ?? 'Capital for the basic standards of living, for everyone.')}</Text>}
      {lang === 'en' ? (
        <Text style={st.whyP}>
          {many
            ? whyMany(stds, where)
            : `This deal moves the BASE standard of ${std ? std.toLowerCase() : 'living'} in ${where}`}
          {w.capital === 'private' ? ', with private capital' : w.capital === 'public' ? ', with public capital' : ''}.
          {w.sovereign ? ' The nation raised or committed this money itself.' : ''}
        </Text>
      ) : (
        <Text style={st.whyP}>{t(w.capital === 'private' ? 'Private capital' : w.capital === 'public' ? 'Public capital' : 'Development')}{w.sovereign ? ` · ${t('Nation-led')}` : ''}</Text>
      )}
      {home?.gap_text ? (
        <View style={st.whyGap}>
          <Text style={st.whyGapK}>{t('The widest gap: {x}', { x: home.name })}</Text>
          <Text style={st.whyGapT} numberOfLines={3}>{home.gap ? `${home.gap} ${home.gap_text.charAt(0).toLowerCase()}${home.gap_text.slice(1)}` : home.gap_text}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function DealCard({ w, act, liked, onLike, byName, lang, title, compact, note, open, tag, text, photo, talk }: Props) {
  const t = useT();
  const { lang: ui } = useLang();
  const dt = useDealType();
  const nn = useNationName();
  const type = dt(w.deal_type, text?.deal_type);
  const head = title ?? text?.title ?? w.title;
  const noteTitle = (text?.note?.title as string | undefined) ?? note?.title;
  const nations = (w.nations ?? []).slice(0, compact ? 3 : 6);
  const more = (w.nations?.length ?? 0) - nations.length;
  const col = stdColor(w.standard);
  const stds = dealStandards(w, note);
  const first = (w.nations ?? []).map((n) => byName?.get(n)).find(Boolean) ?? null;
  const iso2 = first ? lang?.get(first.slug)?.iso2 : undefined;
  // A nation's widest gap is shown only when this deal moves that standard (19 Dec 2026, Preeti Sinha: a pension-reform
  // loan in Pakistan was shown beside the gap in children's reading, which the deal does not touch).
  const home = (w.nations ?? []).map((n) => byName?.get(n)).find((n) => n?.gap_text && !!n.weakest_standard && stds.includes(stdKey(n.weakest_standard))) ?? null;
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const [fit, setFit] = useState<TermFit | null>(null);
  const go = () => router.push(`/deal/${w.id}`);

  if (compact) return <CompactCard {...{ w, col, title: head, note, tag, nations, more, byName, lang, type }} />;

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const p = Math.round(e.nativeEvent.contentOffset.x / width);
    if (p !== page) setPage(p);
  };
  const share = async () => {
    const url = `${APP}/deal/${w.id}`;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !(navigator as any).share) {
        await (navigator as any).clipboard?.writeText(url);
        return;
      }
      await Share.share({ message: `${head} ${url}`, url });
    } catch { /* the member closed the share sheet */ }
  };
  // On a laptop the slides are wider than tall (her request, 19 Dec 2026, 6.05 pm: "on the laptop, these cards are too
  // big and needs to be a bit more compact"); on a phone they stay square.
  const H = width > 520 ? Math.round(width * 0.58) : width;
  const pic = photo && !open ? dealPhoto(w) : null;
  const termPages = fit?.pages.length ?? 1;
  const slides = (pic ? 2 : 1) + termPages + 1;
  const termKey = `${w.id}:${note?.no ?? ''}:${width}:${H}:${ui}`;
  const where = nations.length ? nations.map((n) => nn(n, byName?.get(n) ? lang?.get(byName.get(n)!.slug)?.iso2 : undefined)).join(', ') + (more > 0 ? ` +${more}` : '') : w.region ? t(w.region) : t('Perfect Nations Wire');
  const v = w.verified && w.verified.on ? w.verified : null;

  return (
    <View style={[st.card, open && { marginTop: 0, borderRadius: 0, marginHorizontal: 0, borderWidth: 0 }]}>
      <View style={st.head}>
        <View style={[st.avRing, { borderColor: col }]}><Flag iso2={iso2} size={32} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.headName} numberOfLines={1}>{where}</Text>
          <Text style={st.headSub} numberOfLines={1}>{type}{' · '}{dayText(w.published_on, ui)}</Text>
        </View>
        {tag ? <Text style={st.tag}>{t(tag)}</Text> : null}
        {v ? <Ionicons name="shield-checkmark" size={19} color={C.lagoon} accessibilityLabel={t('Verified by Perfect Nations Auditor')} /> : null}
      </View>

      <View onLayout={onLayout}>
        {width ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32}
            decelerationRate="fast" snapToInterval={width} snapToAlignment="start">
            {pic ? (
              <Pressable onPress={open ? undefined : go} disabled={open}>
                <PhotoSlide uri={pic.uri} size={width} h={H} fig={note?.figure ?? w.figure ?? null} label={t('Image: Perfect Nations')} alt={pic.pictured} />
              </Pressable>
            ) : null}
            <Pressable onPress={open ? undefined : go} disabled={open}>
              <MotionSlide w={w} size={width} h={H} col={w.standard ? col : C.lagoon} iso2={iso2} title={noteTitle ?? head} fig={note?.figure ?? w.figure ?? null} run type={type} />
            </Pressable>
            {Array.from({ length: termPages }, (_, i) => <TermSlide key={i} w={w} size={width} h={H} col={col} note={note} fit={fit} page={i} />)}
            <WhySlide w={w} size={width} h={H} col={col} home={home} stds={stds} />
          </ScrollView>
        ) : <View style={{ aspectRatio: 1 }} />}
        {width ? <TermMeasure key={termKey} w={w} note={note} col={col} width={width} h={H} onFit={setFit} /> : null}
        <View style={st.count}><Text style={st.countT}>{page + 1}/{slides}</Text></View>
      </View>

      <View style={st.bar}>
        <Pressable style={st.act} onPress={onLike} hitSlop={8} accessibilityLabel={t(liked ? 'Unlike' : 'Like')}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={27} color={liked ? C.terracotta : C.earth} />
        </Pressable>
        <Pressable style={st.act} onPress={() => router.push(`/deal/${w.id}?c=write`)} hitSlop={8} accessibilityLabel={t('Comment')}>
          <Ionicons name="chatbubble-outline" size={24} color={C.earth} />
        </Pressable>
        <Pressable style={st.act} onPress={share} hitSlop={8} accessibilityLabel={t('Share')}>
          <Ionicons name="paper-plane-outline" size={24} color={C.earth} />
        </Pressable>
        <View style={st.dots}>
          {Array.from({ length: slides }, (_, i) => i).map((i) => <View key={i} style={[st.dot, i === page && { backgroundColor: col, width: 7, height: 7 }]} />)}
        </View>
        <View style={[st.act, st.full, { gap: 12 }]}>
          {open ? null : (
            <Pressable onPress={go} hitSlop={8}>
              <Text style={st.fullT}>{t('Full deal')}</Text>
            </Pressable>
          )}
          <SealBadge verified={!!v} />
        </View>
      </View>
      <Text style={st.likes}>
        {act?.likes ? t(act.likes === 1 ? '1 like' : '{n} likes', { n: act.likes }) : t('Be the first to like this')}
        {act?.posts ? ` · ${t(act.posts === 1 ? '1 comment' : '{n} comments', { n: act.posts })}` : ''}
      </Text>
      <Text style={st.caption} numberOfLines={open ? undefined : 2}>
        <Text style={st.capB}>{note ? `${t('Deal Note No. {n}', { n: note.no })} ` : `${t('Perfect Nations Wire')} `}</Text>
        {noteTitle ?? head}
      </Text>
      <View style={st.chips}>
        {stds.map((k) => <StdChip key={k} s={k} small />)}
        {nations.slice(0, 3).map((n) => {
          const nat = byName?.get(n);
          const iso = nat ? lang?.get(nat.slug)?.iso2 : undefined;
          return <Chip key={n} label={nn(n, iso)} left={<Flag iso2={iso} size={16} />} onPress={nat ? () => router.push(`/nation/${nat.slug}`) : undefined} />;
        })}
      </View>
      {!open && act?.posts ? (
        <View style={st.talk}>
          {act.posts > (talk?.length ?? 0) ? (
            <Pressable onPress={() => router.push(`/deal/${w.id}?c=read`)} hitSlop={6}>
              <Text style={st.talkAll}>{t(act.posts === 1 ? 'View the comment' : 'View all {n} comments', { n: act.posts })}</Text>
            </Pressable>
          ) : null}
          {(talk ?? []).map((c) => (
            <Pressable key={c.id} onPress={() => router.push(`/deal/${w.id}?c=read`)}>
              <Text style={st.talkT} numberOfLines={2}><Text style={st.talkN}>{c.name} </Text>{c.body}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// The small card in nation pages and under a deal: the headline, the term sheet's figure, the standard.
function CompactCard({ w, col, title, note, tag, nations, more, byName, lang, type }: any) {
  const t = useT();
  const { lang: ui } = useLang();
  const nn = useNationName();
  const fig = note?.figure ?? w.figure;
  return (
    <Pressable onPress={() => router.push(`/deal/${w.id}`)} style={({ pressed }) => [st.cCard, pressed && { opacity: 0.92 }]}>
      <View style={[st.cBand, { backgroundColor: col }]} />
      <View style={[st.cHead, { backgroundColor: tint(col, 0.07) }]}>
        <View style={st.cTop}>
          <Text style={[st.cType, { color: w.standard ? col : C.terracotta }]} numberOfLines={1}>{type}</Text>
          {w.sovereign ? <Chip label={t('Nation-led')} tone="gold" /> : null}
          {tag ? <Text style={st.tag}>{t(tag)}</Text> : null}
          <Text style={st.cDate}>{dayText(w.published_on, ui)}</Text>
        </View>
        <MoneyText text={title ?? note?.title ?? w.title} style={st.cTitle} numberOfLines={3} />
        {fig ? <Text style={st.cFig}>{fig}</Text> : null}
      </View>
      <View style={st.chips}>
        {dealStandards(w, note).slice(0, 3).map((k: string) => <StdChip key={k} s={k} small />)}
        {nations.map((n: string) => {
          const nat = byName?.get(n);
          const iso = nat ? lang?.get(nat.slug)?.iso2 : undefined;
          return <Chip key={n} label={nn(n, iso)} left={<Flag iso2={iso} size={16} />} />;
        })}
        {more > 0 ? <Chip label={`+${more}`} /> : null}
      </View>
      <View style={{ height: 12 }} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: 18, marginHorizontal: 12, marginTop: 12, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  avRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  headName: { fontFamily: F.bodySemi, fontSize: 15.5, color: C.ink },
  headSub: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 1 },
  tag: { fontFamily: F.bodySemi, fontSize: 11.5, color: C.lagoon, backgroundColor: 'rgba(15,76,92,0.10)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },

  slide: { overflow: 'hidden' },
  band: { position: 'absolute', width: '160%', height: '38%', top: '-8%', left: '-30%', transform: [{ rotate: '-14deg' }] },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '48%' },
  mTop: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 14 },
  mKick: { flexShrink: 1, fontFamily: F.head, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase', color: C.gold },
  mNl: { fontFamily: F.head, fontSize: 11.5, letterSpacing: 1.2, textTransform: 'uppercase', color: C.depth, backgroundColor: C.gold, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  mCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, gap: 6 },
  mMid: { alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  ring: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 2 },
  mFlag: { padding: 3, borderRadius: 999, backgroundColor: tint('#FFFFFF', 0.85) },
  mFig: { fontFamily: F.head, color: C.gold, textAlign: 'center' },
  mTitle: { fontFamily: F.head, color: C.ivory, textAlign: 'center' },
  mBrand: { fontFamily: F.head, fontSize: 11, letterSpacing: 1.6, color: tint(C.ivory, 0.78), textAlign: 'center', paddingHorizontal: 16, paddingBottom: 14 },

  paperSlide: { backgroundColor: C.ivory, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  sBand: { position: 'absolute', top: 0, left: 0, right: 0, height: 6 },
  sKick: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase' },
  tRow: { flexDirection: 'row', gap: 10, paddingVertical: 6, paddingHorizontal: 6, borderBottomWidth: 1, borderColor: C.line },
  tK: { width: 99, fontFamily: F.head, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', paddingTop: 2 },
  tV: { flex: 1, fontFamily: F.bodyMed, fontSize: 15, lineHeight: 19, color: C.ink },
  tUn: { fontFamily: F.body, fontStyle: 'italic', fontSize: 13.5, color: C.muted, marginTop: 8 },
  tNote: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted, marginTop: 10 },
  ghost: { position: 'absolute', right: -10, bottom: -10 },
  tPage: { position: 'absolute', right: 16, bottom: 12, fontFamily: F.head, fontSize: 12, letterSpacing: 1.3, textTransform: 'uppercase', color: C.muted },
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0, zIndex: -1 },
  sealBox: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', marginTop: 6 },

  whyIcon: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  whyStd: { fontFamily: F.head, fontSize: 34, color: C.ivory },
  whyIconS: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(244,236,216,0.35)' },
  whyStdS: { fontFamily: F.head, fontSize: 22, lineHeight: 26, color: C.ivory },
  whyLine: { fontFamily: F.headSemi, fontSize: 23, lineHeight: 26, color: C.gold, marginTop: 14 },
  whyP: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: tint(C.ivory, 0.9), marginTop: 10 },
  whyGap: { marginTop: 'auto', padding: 10, borderRadius: 12, backgroundColor: tint('#FFFFFF', 0.08) },
  whyGapK: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.3, textTransform: 'uppercase', color: C.gold },
  whyGapT: { fontFamily: F.body, fontSize: 14, lineHeight: 18, color: C.ivory, marginTop: 3 },

  srcName: { fontFamily: F.head, fontSize: 30, lineHeight: 32, color: C.earth, marginTop: 14 },
  srcP: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink, marginTop: 10 },
  srcBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 14, backgroundColor: C.gold, paddingHorizontal: 16, minHeight: 42, borderRadius: 21 },
  srcBtnT: { fontFamily: F.head, fontSize: 15, letterSpacing: 1.2, textTransform: 'uppercase', color: C.depth },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', marginTop: 16, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: tint(C.lagoon, 0.4) },
  badgeOk: { backgroundColor: C.earth, borderColor: C.earth },
  badgeT: { fontFamily: F.head, fontSize: 13.5, letterSpacing: 1.1, textTransform: 'uppercase', color: C.lagoon },

  pFig: { position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(8,42,48,0.78)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  pFigT: { fontFamily: F.head, fontSize: 22, color: C.gold },
  pIll: { position: 'absolute', right: 10, bottom: 12, backgroundColor: 'rgba(8,42,48,0.55)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  pIllT: { fontFamily: F.bodyMed, fontSize: 11.5, color: 'rgba(244,236,216,0.92)' },
  count: { position: 'absolute', top: 10, right: 10, backgroundColor: tint(C.depth, 0.6), paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  countT: { fontFamily: F.bodySemi, fontSize: 12, color: C.ivory },

  bar: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 12, paddingTop: 10 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dots: { position: 'absolute', left: 0, right: 0, top: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, pointerEvents: 'none' },
  dot: { width: 6, height: 6, borderRadius: 4, backgroundColor: tint(C.earth, 0.22) },
  full: { marginLeft: 'auto' },
  fullT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  likes: { fontFamily: F.bodySemi, fontSize: 14, color: C.ink, paddingHorizontal: 12, paddingTop: 8 },
  talk: { paddingHorizontal: 12, paddingTop: 2, paddingBottom: 12, gap: 3, marginTop: -4 },
  talkAll: { fontFamily: F.body, fontSize: 14.5, color: C.muted },
  talkT: { fontFamily: F.body, fontSize: 14.5, lineHeight: 19, color: C.ink },
  talkN: { fontFamily: F.bodySemi, color: C.ink },
  caption: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.ink, paddingHorizontal: 12, paddingTop: 4 },
  capB: { fontFamily: F.bodySemi, color: C.earth },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12 },

  cCard: { backgroundColor: C.paper, borderRadius: 18, marginHorizontal: 12, marginTop: 12, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  cBand: { height: 6 },
  cHead: { paddingBottom: 6 },
  cTop: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12 },
  cType: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', flexShrink: 1 },
  cDate: { marginLeft: 'auto', fontFamily: F.bodyMed, fontSize: 13, color: C.muted },
  cTitle: { fontFamily: F.head, fontSize: 19, lineHeight: 22, color: C.earth, paddingHorizontal: 14, paddingTop: 6 },
  cFig: { fontFamily: F.head, fontSize: 22, color: C.goldDeep, paddingHorizontal: 14, paddingTop: 6 },
});
