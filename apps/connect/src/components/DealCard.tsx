// A deal on the Perfect Nations Wire, as a post in the feed.
// 19 Dec 2026, Preeti Sinha, President and CEO: "Can we make the deals more like Instagram with videos and images in
// addition to the facts and termsheet" (in the app's deal feed, with motion cards Perfect Nations designs; the
// newsletter stays text only). Each deal is a post of four slides to swipe: the motion card (the deal in its BASE
// standard's colour, its figure counting up, its nation's flag in moving rings), the term sheet, why it matters, and
// where it comes from. A news report is never named or linked: the source shows only when it is trusted, else the
// Perfect Nations Auditor's check. Then the actions: like, discuss in the Community, share, the full deal.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, STANDARDS, STD_ICON, dayText, moneyParts, stdColor, stdKey, tint } from '../lib/theme';
import type { Nation, NationLanguage, NoteLite, Wire, WireActivity } from '../lib/types';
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
            <Ionicons name={verified ? 'shield-checkmark' : 'shield-outline'} size={d * 0.44} color={color} />
          </View>
        </View>
      ) : null}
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
};

// A photo card: an illustrative image from the library, the deal's figure on a small tag, and the word Illustrative,
// so no one takes it for a photo of the deal itself. The caption under the card says what it shows.
function PhotoSlide({ uri, size, fig, label }: { uri: string; size: number; fig: string | null; label: string }) {
  return (
    <View style={[st.slide, { width: size, height: size, backgroundColor: C.earth }]}>
      <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={200} accessibilityLabel={label} />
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
export function Rings({ col }: { col: string }) {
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
          style={[st.ring, { borderColor: tint(col === C.gold ? C.ivory : C.gold, 0.7),
            opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.75, 0] }),
            transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 2.1] }) }] }]} />
      ))}
    </>
  );
}

export function Rise({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 650, delay, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}

function MotionSlide({ w, size, col, iso2, title, fig, run, type }: { w: Wire; size: number; col: string; iso2?: string; title: string; fig: string | null; run: boolean; type: string }) {
  const t = useT();
  const { lang } = useLang();
  const icon = STD_ICON[stdKey(w.standard)];
  return (
    <View style={[st.slide, { width: size, height: size, backgroundColor: col }]}>
      <View style={[st.band, { backgroundColor: tint('#FFFFFF', 0.07) }]} />
      <View style={[st.shade, { backgroundColor: tint(C.depth, 0.55) }]} />
      {icon ? <Ionicons name={icon as any} size={size * 0.55} color={tint('#FFFFFF', 0.06)} style={{ position: 'absolute', right: -size * 0.08, top: size * 0.06 }} /> : null}
      <View style={st.mTop}>
        <Text style={st.mKick} numberOfLines={1}>{type}</Text>
        {w.sovereign ? <Text style={st.mNl}>{t('Nation-led')}</Text> : null}
      </View>
      <View style={[st.mMid, { height: size * 0.36 }]}>
        <Rings col={col} />
        <View style={st.mFlag}><Flag iso2={iso2} size={Math.round(size * 0.17)} /></View>
      </View>
      <Rise delay={120} style={st.mFigBox}>
        {fig ? <CountUp text={fig} run={run} style={[st.mFig, { fontSize: Math.round(size * 0.15), lineHeight: Math.round(size * 0.16) }]} />
          : <Text style={[st.mFig, { fontSize: Math.round(size * 0.1), lineHeight: Math.round(size * 0.11) }]} numberOfLines={1} adjustsFontSizeToFit>{w.standard ? t(w.standard) : w.region ? t(w.region) : t('New deal')}</Text>}
      </Rise>
      <Rise delay={260} style={st.mFoot}>
        <Text style={[st.mTitle, { fontSize: size > 380 ? 21 : 19, lineHeight: size > 380 ? 24 : 22 }]} numberOfLines={3}>
          {moneyParts(title).map((x, i) => (x.money ? <Text key={i} style={{ color: C.gold }}>{x.t}</Text> : x.t))}
        </Text>
        <Text style={st.mBrand}>{t('Perfect Nations Wire').toUpperCase()}{'  ·  '}{longDate(w.published_on, locale(lang)).toUpperCase()}</Text>
      </Rise>
    </View>
  );
}

function TermSlide({ w, size, col, note }: { w: Wire; size: number; col: string; note?: NoteLite }) {
  const t = useT();
  // the Deal Note's own term sheet when there is one, else the one written from the facts of the deal
  const terms = ((note?.terms?.length ? note.terms : w.terms) ?? []).filter((t) => t && t[0] && t[1] && t[0] !== 'Announced').slice(0, 7);
  const un = ((note?.terms?.length ? note.unstated : w.unstated) ?? []).filter(Boolean);
  return (
    <View style={[st.slide, st.paperSlide, { width: size, height: size }]}>
      <Ionicons name="document-text" size={size * 0.42} color={tint(col, 0.07)} style={st.ghost} />
      <View style={[st.sBand, { backgroundColor: col }]} />
      <Text style={[st.sKick, { color: col === C.gold ? C.goldDeep : col }]}>{t('The term sheet')}</Text>
      <View style={{ marginTop: 6 }}>
        {terms.map(([k, v], i) => (
          <View key={i} style={[st.tRow, i % 2 === 1 && { backgroundColor: tint(col, 0.06) }]}>
            <Text style={[st.tK, { color: col === C.gold ? C.goldDeep : col }]} numberOfLines={1}>{t(k)}</Text>
            <Text style={st.tV} numberOfLines={2}>{v}</Text>
          </View>
        ))}
      </View>
      {un.length ? <Text style={st.tUn}>{t('Not yet stated: {x}.', { x: un.map((u) => t(u)).join(', ') })}</Text> : null}
      <Text style={st.tNote}>{note ? t('Deal Note No. {n} sets out the full terms.', { n: note.no }) : t('Set out by Perfect Nations from the facts of the deal. Not an offer or investment advice.')}</Text>
    </View>
  );
}

function WhySlide({ w, size, col, home, stds }: { w: Wire; size: number; col: string; home: Nation | null; stds: string[] }) {
  const t = useT();
  const { lang } = useLang();
  const std = stds[0] ?? stdKey(w.standard);
  const many = stds.length > 1;
  const where = (w.nations ?? []).length === 1 ? w.nations![0] : w.region ?? 'the nations';
  return (
    <View style={[st.slide, { width: size, height: size, backgroundColor: C.earth, padding: 18 }]}>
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

function SourceSlide({ w, size, note }: { w: Wire; size: number; note?: NoteLite }) {
  const t = useT();
  const { lang } = useLang();
  const loc = locale(lang);
  const v = w.verified && w.verified.on ? w.verified : null;
  return (
    <View style={[st.slide, st.paperSlide, { width: size, height: size }]}>
      <View style={[st.sBand, { backgroundColor: C.lagoon }]} />
      <Text style={[st.sKick, { color: C.lagoon }]}>{t('Where it comes from')}</Text>
      {w.url ? (
        <>
          <Text style={st.srcName}>{w.source ?? t('The source')}</Text>
          <Text style={st.srcP}>{t('A trusted source: a development bank, a government, the UN family or a major news agency.')}</Text>
          <Pressable onPress={() => WebBrowser.openBrowserAsync(w.url!)} style={st.srcBtn} hitSlop={6}>
            <Ionicons name="open-outline" size={17} color={C.depth} />
            <Text style={st.srcBtnT}>{t('Open the source')}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={[st.badge, v ? st.badgeOk : null]}>
            <Ionicons name={v ? 'shield-checkmark' : 'time-outline'} size={16} color={v ? C.ivory : C.lagoon} />
            <Text style={[st.badgeT, v ? { color: C.ivory } : null]}>{v ? t('Verified by Perfect Nations Auditor') : t('Perfect Nations Wire')}</Text>
          </View>
          <Text style={st.srcP}>
            {v ? t('Checked on {d} against the report of the deal, which Perfect Nations holds on file.', { d: longDate(v.on, loc) })
              : t('Reported in the news. Perfect Nations holds the report on file, and the Perfect Nations Auditor checks the deal against it.')}
          </Text>
        </>
      )}
      {note ? <Text style={st.srcP}>{t('Deal Note No. {n} sets out the deal from its sources.', { n: note.no })}</Text> : null}
      <Seal verified={!!v} />
      <Text style={st.srcP}>{t('Announced {d}.', { d: longDate(w.published_on, loc) })}</Text>
    </View>
  );
}

export function DealCard({ w, act, liked, onLike, byName, lang, title, compact, note, open, tag, text, photo }: Props) {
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
  const pic = photo && !open ? dealPhoto(w) : null;
  const slides = pic ? 5 : 4;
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
                <PhotoSlide uri={pic.uri} size={width} fig={note?.figure ?? w.figure ?? null} label={t('Illustrative image')} />
              </Pressable>
            ) : null}
            <Pressable onPress={open ? undefined : go} disabled={open}>
              <MotionSlide w={w} size={width} col={w.standard ? col : C.lagoon} iso2={iso2} title={noteTitle ?? head} fig={note?.figure ?? w.figure ?? null} run type={type} />
            </Pressable>
            <TermSlide w={w} size={width} col={col} note={note} />
            <WhySlide w={w} size={width} col={col} home={home} stds={stds} />
            <SourceSlide w={w} size={width} note={note} />
          </ScrollView>
        ) : <View style={{ aspectRatio: 1 }} />}
        <View style={st.count}><Text style={st.countT}>{page + 1}/{slides}</Text></View>
      </View>

      <View style={st.bar}>
        <Pressable style={st.act} onPress={onLike} hitSlop={8} accessibilityLabel={t(liked ? 'Unlike' : 'Like')}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={27} color={liked ? C.terracotta : C.earth} />
        </Pressable>
        <Pressable style={st.act} onPress={() => router.push(`/compose?wire=${w.id}`)} hitSlop={8} accessibilityLabel={t('Discuss in the Community')}>
          <Ionicons name="chatbubble-outline" size={24} color={C.earth} />
        </Pressable>
        <Pressable style={st.act} onPress={share} hitSlop={8} accessibilityLabel={t('Share')}>
          <Ionicons name="paper-plane-outline" size={24} color={C.earth} />
        </Pressable>
        <View style={st.dots}>
          {Array.from({ length: slides }, (_, i) => i).map((i) => <View key={i} style={[st.dot, i === page && { backgroundColor: col, width: 7, height: 7 }]} />)}
        </View>
        <View style={[st.act, st.full, { gap: 14 }]}>
          {/* Deal Stories (19 Dec 2026): the deal as a story of six slides */}
          <Pressable onPress={() => router.push(`/deal-story/${w.id}`)} hitSlop={8} accessibilityLabel={t('Watch the Deal Story')}>
            <Ionicons name="play-circle-outline" size={27} color={C.earth} />
          </Pressable>
          {open ? null : (
            <Pressable style={st.act} onPress={go} hitSlop={8}>
              <Ionicons name="document-text-outline" size={18} color={C.earth} />
              <Text style={st.fullT}>{t('Full deal')}</Text>
            </Pressable>
          )}
        </View>
      </View>
      <Text style={st.likes}>
        {act?.likes ? t(act.likes === 1 ? '1 like' : '{n} likes', { n: act.likes }) : t('Be the first to like this')}
        {act?.posts ? ` · ${t(act.posts === 1 ? '1 post in the Community' : '{n} posts in the Community', { n: act.posts })}` : ''}
      </Text>
      <Text style={st.caption} numberOfLines={open ? undefined : 2}>
        <Text style={st.capB}>{note ? `${t('Deal Note No. {n}', { n: note.no })} ` : `${t('Perfect Nations Wire')} `}</Text>
        {noteTitle ?? head}
      </Text>
      {pic ? (
        <Text style={st.pCap}>
          <Text style={st.capB}>{t('Pictured')}</Text> {pic.pictured} <Text style={st.pCapI}>{t('Illustrative image, made for Perfect Nations.')}</Text>
        </Text>
      ) : null}
      <View style={st.chips}>
        {stds.map((k) => <StdChip key={k} s={k} small />)}
        {nations.slice(0, 3).map((n) => {
          const nat = byName?.get(n);
          const iso = nat ? lang?.get(nat.slug)?.iso2 : undefined;
          return <Chip key={n} label={nn(n, iso)} left={<Flag iso2={iso} size={16} />} onPress={nat ? () => router.push(`/nation/${nat.slug}`) : undefined} />;
        })}
      </View>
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
  mMid: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 2 },
  mFlag: { padding: 4, borderRadius: 999, backgroundColor: tint('#FFFFFF', 0.85) },
  mFigBox: { paddingHorizontal: 16 },
  mFig: { fontFamily: F.head, color: C.gold, textAlign: 'center' },
  mFoot: { position: 'absolute', left: 16, right: 16, bottom: 14 },
  mTitle: { fontFamily: F.head, color: C.ivory },
  mBrand: { fontFamily: F.head, fontSize: 11, letterSpacing: 1.6, color: tint(C.ivory, 0.75), marginTop: 8 },

  paperSlide: { backgroundColor: C.ivory, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14 },
  sBand: { position: 'absolute', top: 0, left: 0, right: 0, height: 6 },
  sKick: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase' },
  tRow: { flexDirection: 'row', gap: 10, paddingVertical: 6, paddingHorizontal: 6, borderBottomWidth: 1, borderColor: C.line },
  tK: { width: 112, fontFamily: F.head, fontSize: 12.5, letterSpacing: 1, textTransform: 'uppercase', paddingTop: 2 },
  tV: { flex: 1, fontFamily: F.bodyMed, fontSize: 15, lineHeight: 19, color: C.ink },
  tUn: { fontFamily: F.body, fontStyle: 'italic', fontSize: 13.5, color: C.muted, marginTop: 8 },
  tNote: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.muted, marginTop: 10 },
  ghost: { position: 'absolute', right: -10, bottom: -10 },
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
  pCap: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.ink, paddingHorizontal: 12, paddingTop: 4 },
  pCapI: { fontFamily: F.body, fontStyle: 'italic', color: C.muted },
  count: { position: 'absolute', top: 10, right: 10, backgroundColor: tint(C.depth, 0.6), paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  countT: { fontFamily: F.bodySemi, fontSize: 12, color: C.ivory },

  bar: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 12, paddingTop: 10 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dots: { position: 'absolute', left: 0, right: 0, top: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, pointerEvents: 'none' },
  dot: { width: 6, height: 6, borderRadius: 4, backgroundColor: tint(C.earth, 0.22) },
  full: { marginLeft: 'auto' },
  fullT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  likes: { fontFamily: F.bodySemi, fontSize: 14, color: C.ink, paddingHorizontal: 12, paddingTop: 8 },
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
