// Landmark deals (19 Dec 2026): the instruments that changed how nations pay for what their people need, as cards between
// the deals of Latest news and as full-screen stories. They take the place of the Deal Stories, which repeated the deal
// posts (her words: "I like the format, but the content seems repetitive").
// A story: the deal; 1 The problem; 2 The idea (who puts the money in, who it goes to, who checks the results, who pays);
// 3 What happened; 4 Could it work in your nation?; 5 What would you do differently?
// Watched like Instagram stories: tap the right side for the next slide, the left side to go back, hold to pause, swipe
// sideways for the next landmark, swipe down to close; on a laptop the arrow keys, the space bar and Escape.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, LayoutChangeEvent, PanResponder, Platform, Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, STD_ICON, moneyParts, stdColor, stdKey, tint } from '../lib/theme';
import { nations } from '../lib/data';
import type { Nation, NationLanguage } from '../lib/types';
import { useT } from '../lib/lang';
import { useAuth } from '../lib/auth';
import { needSignIn } from '../lib/actions';
import { fetchLandmarks } from '../lib/landmarks';
import type { Landmark } from '../lib/landmarks';
import { CountUp, Rings, Rise } from './DealCard';
import { Flag } from './ui';

const APP = 'https://app.perfectnations.com';
const SLIDES = 6;
const STEPS = ['The problem', 'The idea', 'What happened', 'Could it work in your nation?', 'What would you do differently?'];
type Maps = { byName: Map<string, Nation>; lang: Map<string, NationLanguage> };

const colOf = (l: Landmark) => (l.standards[0] ? stdColor(l.standards[0]) : C.lagoon);
const iso2Of = (l: Landmark, maps: Maps | null) => {
  const n = l.nations.length === 1 ? maps?.byName.get(l.nations[0]) : undefined;
  return n ? maps?.lang.get(n.slug)?.iso2 : undefined;
};
const yearsOf = (l: Landmark) => /(\d{4}(\s*[–-]\s*\d{4})?)/.exec(l.kicker)?.[1] ?? '';
export const openLandmark = (all: Landmark[], key: string) => {
  const i = all.findIndex((x) => x.key === key);
  const after = [...all.slice(i + 1), ...all.slice(0, Math.max(0, i))].map((x) => x.key);
  router.push(`/landmark/${key}?q=${after.join(',')}`);
};

// ---------------------------------------------------------------------------------------------------------------
// The card between the deals of Latest news.
export function LandmarkCard({ l, all, maps }: { l: Landmark; all: Landmark[]; maps: Maps | null }) {
  const t = useT();
  const col = colOf(l);
  const iso2 = iso2Of(l, maps);
  // shorter pictures on a laptop (19 Dec 2026: "on the laptop, these cards are too big")
  const ratio = useWindowDimensions().width > 900 ? 2.4 : 16 / 9;
  return (
    <Pressable onPress={() => openLandmark(all, l.key)} style={({ pressed }) => [lc.card, pressed && { opacity: 0.92 }]} accessibilityLabel={`${t('Landmark deal')}: ${l.title}`}>
      {l.image ? (
        <View>
          <Image source={{ uri: l.image }} style={[lc.img, { aspectRatio: ratio }]} contentFit="cover" accessibilityLabel={l.imageAlt} />
          <View style={lc.imgTag}><Ionicons name="play-circle" size={16} color={C.depth} /><Text style={lc.imgTagT}>{t('Landmark deal')}</Text></View>
        </View>
      ) : (
        <View style={[lc.art, { backgroundColor: col, aspectRatio: ratio }]}>
          <View style={[lc.artBand, { backgroundColor: tint('#FFFFFF', 0.08) }]} />
          {STD_ICON[stdKey(l.standards[0])] ? <Ionicons name={STD_ICON[stdKey(l.standards[0])] as any} size={170} color={tint('#FFFFFF', 0.1)} style={lc.artIcon} /> : null}
          <View style={lc.imgTag}><Ionicons name="play-circle" size={16} color={C.depth} /><Text style={lc.imgTagT}>{t('Landmark deal')}</Text></View>
          <Text style={lc.artFig} numberOfLines={1} adjustsFontSizeToFit>{l.figure}</Text>
        </View>
      )}
      <View style={lc.body}>
        <Text style={lc.kick} numberOfLines={1}>{l.instrument}{yearsOf(l) ? ` · ${yearsOf(l)}` : ''}</Text>
        <Text style={lc.title} numberOfLines={3}>
          {moneyParts(l.title).map((x, i) => (x.money ? <Text key={i} style={{ color: C.gold }}>{x.t}</Text> : x.t))}
        </Text>
        {l.image ? (
          <View style={lc.figRow}>
            <Text style={lc.fig}>{l.figure}</Text>
            <Text style={lc.figL} numberOfLines={2}>{l.figureLabel}</Text>
          </View>
        ) : <Text style={lc.figL2} numberOfLines={2}>{l.figureLabel}</Text>}
        <View style={lc.foot}>
          {iso2 ? <Flag iso2={iso2} size={22} /> : <Ionicons name="globe-outline" size={20} color={tint(C.ivory, 0.8)} />}
          <Text style={lc.where} numberOfLines={1}>{l.nation}</Text>
          <Text style={lc.cta}>{t('Watch the story')} ›</Text>
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// The player: the landmark opened, then the ones after it (?q=key,key,...).
export function LandmarkPlayer({ start, queue }: { start: string; queue: string[] }) {
  const t = useT();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const ids = useMemo(() => [start, ...queue.filter((x) => x && x !== start)], [start, queue.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [pos, setPos] = useState(0);
  const [slide, setSlide] = useState(0);
  const [all, setAll] = useState<Landmark[] | null>(null);
  const [maps, setMaps] = useState<Maps | null>(null);
  const [paused, setPaused] = useState(false);
  const [stageH, setStageH] = useState(0);

  useEffect(() => { fetchLandmarks().then(setAll); nations().then(setMaps); }, []);
  const l = all?.find((x) => x.key === ids[pos]) ?? null;
  const missing = !!all && !l;
  useEffect(() => { setSlide(0); }, [pos]);
  useEffect(() => { if (missing && pos + 1 < ids.length) setPos(pos + 1); }, [missing, pos, ids.length]);

  // how long each slide plays: enough to read it
  const durs = useMemo(() => {
    if (!l) return [];
    const words = (...xs: (string | null | undefined)[]) => xs.join(' ').split(/\s+/).filter(Boolean).length;
    const secs = (n: number) => Math.min(16, Math.max(6, 4.5 + n * 0.3)) * 1000;
    return [6000, secs(words(l.problem) + 4), secs(words(l.idea, ...l.roles.map((r) => `${r.k} ${r.v}`))), secs(words(l.status, ...l.results.flat(), ...l.notYet) + 4), secs(words(l.how, l.elsewhere, l.kick)), Infinity];
  }, [l]);

  const prog = useRef(new Animated.Value(0)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const at = useRef(0);
  const pausedRef = useRef(false);
  const live = useRef({ slide, pos, durs, ids });
  live.current = { slide, pos, durs, ids };
  const runFrom = (from: number) => {
    anim.current?.stop();
    const ms = live.current.durs[live.current.slide] ?? 6000;
    if (!isFinite(ms)) { prog.setValue(1); return; } // the last slide waits for the reader
    prog.setValue(from);
    anim.current = Animated.timing(prog, { toValue: 1, duration: Math.max(60, ms * (1 - from)), easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => { if (finished) go.current.next(); });
  };
  useEffect(() => {
    if (!l) return;
    at.current = 0;
    if (pausedRef.current) prog.setValue(0); else runFrom(0);
    return () => anim.current?.stop();
  }, [l, slide]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { if (router.canGoBack()) router.back(); else router.replace('/'); };
  const go = useRef({
    next: () => {}, prev: () => {}, nextOne: () => {}, prevOne: () => {}, close: () => {},
    pause: () => {}, resume: () => {}, unpause: () => {}, toggle: () => {}, frame: { x: 0, w: 1 },
  });
  go.current.close = close;
  go.current.nextOne = () => { const { pos: p, ids: xs } = live.current; if (p + 1 < xs.length) setPos(p + 1); else close(); };
  go.current.prevOne = () => {
    const { pos: p, slide: s } = live.current;
    if (p > 0) setPos(p - 1); else if (s > 0) setSlide(0); else runFrom(0);
  };
  go.current.next = () => { const s = live.current.slide; if (s + 1 < SLIDES) setSlide(s + 1); else go.current.nextOne(); };
  go.current.prev = () => { const s = live.current.slide; if (s > 0) setSlide(s - 1); else go.current.prevOne(); };
  go.current.pause = () => {
    if (pausedRef.current) return;
    pausedRef.current = true;
    setPaused(true);
    anim.current?.stop();
    prog.stopAnimation((v) => { at.current = v; });
  };
  go.current.unpause = () => { pausedRef.current = false; setPaused(false); };
  go.current.resume = () => { if (!pausedRef.current) return; go.current.unpause(); runFrom(at.current); };
  go.current.toggle = () => (pausedRef.current ? go.current.resume() : go.current.pause());

  const downAt = useRef(0);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8,
    onPanResponderGrant: () => { downAt.current = Date.now(); go.current.pause(); },
    onPanResponderRelease: (_e, g) => {
      const h = go.current;
      const held = Date.now() - downAt.current;
      if (Math.abs(g.dx) > 60 && Math.abs(g.dx) > Math.abs(g.dy)) { h.unpause(); return g.dx < 0 ? h.nextOne() : h.prevOne(); }
      if (g.dy > 90 && g.dy > Math.abs(g.dx)) return h.close();
      if (held < 350 && Math.abs(g.dx) < 12 && Math.abs(g.dy) < 12) {
        h.unpause();
        return g.x0 - h.frame.x < h.frame.w * 0.3 ? h.prev() : h.next();
      }
      h.resume();
    },
    onPanResponderTerminate: () => go.current.resume(),
  }), []);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const g = globalThis as unknown as { addEventListener?: (k: string, f: (e: { key: string; preventDefault: () => void }) => void) => void; removeEventListener?: (k: string, f: any) => void };
    const f = (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'ArrowRight') { go.current.unpause(); go.current.next(); }
      else if (e.key === 'ArrowLeft') { go.current.unpause(); go.current.prev(); }
      else if (e.key === 'ArrowDown') { go.current.unpause(); go.current.nextOne(); }
      else if (e.key === 'ArrowUp') { go.current.unpause(); go.current.prevOne(); }
      else if (e.key === 'Escape') go.current.close();
      else if (e.key === ' ') { e.preventDefault(); go.current.toggle(); }
    };
    g.addEventListener?.('keydown', f);
    return () => g.removeEventListener?.('keydown', f);
  }, []);

  const W = Math.min(box.w, 520);
  const frameRef = useRef<any>(null);
  const onFrame = () => frameRef.current?.measureInWindow?.((x: number, _y: number, w: number) => { go.current.frame = { x, w: w || W || 1 }; });
  const share = async () => {
    if (!l) return;
    const url = `${APP}/landmark/${l.key}`;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !(navigator as any).share) { await (navigator as any).clipboard?.writeText(url); return; }
      await Share.share({ message: `${l.title} ${url}`, url });
    } catch { /* the member closed the share sheet */ }
  };
  const col = l ? colOf(l) : C.lagoon;
  const iso2 = l ? iso2Of(l, maps) : undefined;

  return (
    <View style={st.root} onLayout={(e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {W ? (
        <View ref={frameRef} onLayout={onFrame} style={[st.frame, { width: W, paddingTop: insets.top + 8, paddingBottom: insets.bottom }]}>
          <View style={st.bars}>
            {Array.from({ length: SLIDES }).map((_, k) => (
              <View key={k} style={st.bar}>
                <Animated.View style={[st.barFill, {
                  width: k < slide ? '100%' : k > slide ? '0%' : prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                }]} />
              </View>
            ))}
          </View>
          <View style={st.who}>
            <View style={[st.whoRing, { borderColor: col }]}>
              {iso2 ? <Flag iso2={iso2} size={30} /> : <Ionicons name="globe-outline" size={22} color={C.ivory} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.whoT} numberOfLines={1}>{l?.nation ?? ' '}</Text>
              <Text style={st.whoS} numberOfLines={1}>{t('Landmark deal')}{l && yearsOf(l) ? ` · ${yearsOf(l)}` : ''}</Text>
            </View>
            {paused ? <Ionicons name="pause" size={18} color={tint(C.ivory, 0.8)} accessibilityLabel={t('Paused')} /> : null}
            <Pressable onPress={close} hitSlop={12} accessibilityLabel={t('Close')} style={{ marginLeft: 4 }}>
              <Ionicons name="close" size={30} color={C.ivory} />
            </Pressable>
          </View>

          <View style={st.stage} {...pan.panHandlers} onLayout={(e: LayoutChangeEvent) => setStageH(e.nativeEvent.layout.height)}>
            {l ? (
              <View key={`${pos}-${slide}`} style={[st.slideBox, { backgroundColor: slideBg(slide, col) }]}>
                <SlideBody l={l} n={slide} col={col} iso2={iso2} width={W} compact={stageH > 0 && stageH < 620} signedIn={!!session} share={share}
                  next={pos + 1 < ids.length ? () => { go.current.unpause(); go.current.nextOne(); } : null} close={close} />
              </View>
            ) : missing ? (
              <View style={st.center}>
                <Text style={st.missing}>{t('This story is no longer available.')}</Text>
                <Pressable onPress={close} style={[st.btn, st.btnGold]}><Text style={st.btnGoldT}>{t('Close')}</Text></Pressable>
              </View>
            ) : (
              <View style={st.center}><ActivityIndicator color={C.gold} /></View>
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const slideBg = (n: number, col: string) => (n === 0 ? col : n === 2 ? C.ivory : n === 3 ? C.depth : n === 5 ? col : C.earth);

// A soft fade into the depth, in fine steps (no gradient library in the app).
function Fade({ from = 0.38, max = 0.82, steps = 28 }: { from?: number; max?: number; steps?: number }) {
  const h = (1 - from) / steps;
  const a = 1 - Math.pow(1 - max, 1 / steps);
  return (
    <>
      {Array.from({ length: steps }).map((_, i) => (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: `${(from + i * h) * 100}%`, backgroundColor: tint(C.depth, a) }} />
      ))}
    </>
  );
}

function Step({ n, dark, col }: { n: number; dark: boolean; col: string }) {
  const t = useT();
  return (
    <Rise>
      <Text style={[st.qNo, { color: dark ? C.gold : col === C.gold ? C.goldDeep : col }]}>{t('Step {n} of 5', { n })}</Text>
      <Text style={[st.q, { color: dark ? C.ivory : C.earth }]}>{t(STEPS[n - 1])}</Text>
      <View style={[st.qRule, { backgroundColor: dark ? C.gold : col }]} />
    </Rise>
  );
}

function SlideBody({ l, n, col, iso2, width, compact, signedIn, share, next, close }: {
  l: Landmark; n: number; col: string; iso2?: string; width: number; compact: boolean; signedIn: boolean; share: () => void; next: (() => void) | null; close: () => void;
}) {
  const t = useT();
  const gold = (s: string) => moneyParts(s).map((x, i) => (x.money ? <Text key={i} style={{ color: C.gold }}>{x.t}</Text> : x.t));

  if (n === 0) {
    const big = Math.round(width * 0.15);
    return (
      <View style={st.fill}>
        {l.image ? (
          <>
            <Image source={{ uri: l.image }} style={[StyleSheet.absoluteFill, { height: '62%' }]} contentFit="cover" contentPosition={{ left: `${l.imageFocus ?? 50}%` }} accessibilityLabel={l.imageAlt} />
            <Fade from={0.2} max={0.97} steps={30} />
          </>
        ) : (
          <>
            <View style={[st.band, { backgroundColor: tint('#FFFFFF', 0.07) }]} />
            {STD_ICON[stdKey(l.standards[0])] ? <Ionicons name={STD_ICON[stdKey(l.standards[0])] as any} size={width * 0.62} color={tint('#FFFFFF', 0.06)} style={{ position: 'absolute', right: -width * 0.1, top: width * 0.04 }} /> : null}
            <Fade />
          </>
        )}
        <View style={[st.pad, { paddingBottom: 0 }]}>
          <View style={st.lmTag}><Ionicons name="star" size={12} color={C.depth} /><Text style={st.lmTagT}>{t('Landmark deal')}</Text></View>
          <Text style={st.coverType} numberOfLines={2}>{l.kicker}</Text>
        </View>
        <View style={st.coverCenter}>
          {!l.image ? (
            <View style={[st.coverMid, { height: width * 0.42 }]}>
              <Rings col={col} />
              <View style={st.coverFlag}>{iso2 ? <Flag iso2={iso2} size={Math.round(width * 0.2)} /> : <Ionicons name="globe-outline" size={Math.round(width * 0.17)} color={C.earth} />}</View>
            </View>
          ) : null}
        </View>
        <Rise delay={200} style={st.coverFoot}>
          {l.figure ? <CountUp text={l.figure} run style={[st.coverFig, { fontSize: big, lineHeight: big + 4, textAlign: 'left' }]} /> : null}
          {l.figureLabel ? <Text style={st.figLabel} numberOfLines={2}>{l.figureLabel}</Text> : null}
          <Text style={st.coverTitle} numberOfLines={4}>{gold(l.title)}</Text>
          <View style={st.coverHint}>
            <Text style={st.coverHintT} numberOfLines={2}>{t('The story behind the capital')}</Text>
            <Text style={st.coverTap} numberOfLines={1}>{t('Tap to begin')} ›</Text>
          </View>
        </Rise>
      </View>
    );
  }

  if (n === 1) {
    return (
      <View style={[st.fill, st.pad]}>
        {STD_ICON[stdKey(l.standards[0])] ? <Ionicons name={STD_ICON[stdKey(l.standards[0])] as any} size={width * 0.7} color={tint(col === C.gold ? C.gold : '#FFFFFF', 0.06)} style={{ position: 'absolute', right: -width * 0.12, bottom: -width * 0.08 }} /> : null}
        <Step n={1} dark col={col} />
        <Rise delay={140}><Text style={st.problem} numberOfLines={compact ? 8 : 11}>{gold(l.problem)}</Text></Rise>
        <Rise delay={320} style={[st.chipRow, { marginTop: 'auto', paddingTop: 14 }]}>
          {l.standards.map((k) => (
            <View key={k} style={[st.stdTag, { backgroundColor: stdColor(k) }]}>
              <Ionicons name={(STD_ICON[stdKey(k)] ?? 'globe') as any} size={14} color={C.paper} />
              <Text style={st.stdTagT}>{t(k)}</Text>
            </View>
          ))}
        </Rise>
      </View>
    );
  }

  if (n === 2) {
    const ink = col === C.gold ? C.goldDeep : col;
    return (
      <View style={[st.fill, st.pad]}>
        <Step n={2} dark={false} col={col} />
        {l.idea ? <Rise delay={120}><Text style={st.idea} numberOfLines={compact ? 6 : 9}>{l.idea}</Text></Rise> : null}
        <Rise delay={260} style={{ marginTop: 12 }}>
          {l.roles.slice(0, compact ? 3 : 4).map((r, i) => (
            <View key={r.k}>
              {i ? <View style={[st.stemLight, { backgroundColor: tint(ink, 0.5) }]} /> : null}
              <View style={[st.nodeLight, { borderColor: ink, backgroundColor: tint(ink, 0.07) }]}>
                <Text style={[st.nodeKLight, { color: ink }]}>{t(r.k)}</Text>
                <Text style={st.nodeVLight} numberOfLines={3}>{r.v}</Text>
              </View>
            </View>
          ))}
        </Rise>
      </View>
    );
  }

  if (n === 3) {
    return (
      <View style={[st.fill, st.pad]}>
        <Step n={3} dark col={col} />
        {l.status ? <Rise delay={120}><Text style={st.status}>{l.status}</Text></Rise> : null}
        <Rise delay={240} style={st.tiles}>
          {l.results.map(([v, k], i) => (
            <View key={i} style={st.tile}>
              <Text style={st.tileV} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
              <Text style={st.tileK} numberOfLines={compact ? 2 : 3}>{k}</Text>
            </View>
          ))}
        </Rise>
        {l.notYet.length ? <Text style={st.notYet} numberOfLines={compact ? 2 : 3}>{t('Not yet reported: {x}.', { x: l.notYet.map((x, i) => (i && /^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x)).join('; ') })}</Text> : null}
      </View>
    );
  }

  if (n === 4) {
    return (
      <View style={[st.fill, st.pad]}>
        <Step n={4} dark col={col} />
        {l.how ? (
          <Rise delay={120} style={st.howBox}>
            <Text style={st.boxK} numberOfLines={1}>{t('How it works: {x}', { x: l.instrument })}</Text>
            <Text style={st.howT} numberOfLines={compact ? 5 : 8}>{l.how}</Text>
          </Rise>
        ) : null}
        {l.elsewhere ? <Rise delay={260}><Text style={st.elsewhere} numberOfLines={compact ? 6 : 10}>{l.elsewhere}</Text></Rise> : null}
        {l.kick ? <Rise delay={400} style={{ marginTop: 'auto' }}><Text style={st.kick} numberOfLines={3}>{l.kick}</Text></Rise> : null}
      </View>
    );
  }

  // 5: the reader's turn
  // Comments sit under the deal (20 Dec 2026); a landmark written for the Capital Architecture page has no deal record
  // to hang them on, so it shows no comment button.
  const discuss = () => { if (needSignIn(signedIn)) return; if (l.wire) router.push(`/deal/${l.wire}?c=write`); };
  return (
    <View style={st.fill}>
      <Fade from={0} max={0.72} />
      <View style={[st.fill, st.pad]}>
        <Step n={5} dark col={col} />
        <Rise delay={120}><Text style={st.turn}>{l.wire ? t('Your turn. Could your nation use this instrument, and what would you change? Bankers, officials and students comment under every deal.') : t('Your turn. Could your nation use this instrument, and what would you change?')}</Text></Rise>
        <Rise delay={240} style={{ gap: 10, marginTop: 14 }}>
          {l.wire ? (
            <Pressable onPress={discuss} style={({ pressed }) => [st.btn, st.btnGold, pressed && { opacity: 0.85 }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={C.depth} />
              <Text style={st.btnGoldT}>{t('Comment on this deal')}</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => router.push('/courses')} style={({ pressed }) => [st.btn, st.btnLine, pressed && { opacity: 0.85 }]}>
            <Ionicons name="school-outline" size={18} color={C.gold} />
            <Text style={st.btnLineT}>{t('Learn it in Courses')}</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {l.wire ? (
              <Pressable onPress={() => router.push(`/deal/${l.wire}`)} style={({ pressed }) => [st.btn, st.btnLine, { flex: 1 }, pressed && { opacity: 0.85 }]}>
                <Ionicons name="document-text-outline" size={18} color={C.gold} />
                <Text style={st.btnLineT} numberOfLines={1}>{t('Read the full analysis')}</Text>
              </Pressable>
            ) : l.source?.url ? (
              <Pressable onPress={() => WebBrowser.openBrowserAsync(l.source!.url!)} style={({ pressed }) => [st.btn, st.btnLine, { flex: 1 }, pressed && { opacity: 0.85 }]}>
                <Ionicons name="open-outline" size={18} color={C.gold} />
                <Text style={st.btnLineT} numberOfLines={1}>{t('Open the source')}</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={share} style={({ pressed }) => [st.btn, st.btnLine, pressed && { opacity: 0.85 }]} accessibilityLabel={t('Share')}>
              <Ionicons name="paper-plane-outline" size={18} color={C.gold} />
              <Text style={st.btnLineT}>{t('Share')}</Text>
            </Pressable>
          </View>
        </Rise>
        <View style={{ flex: 1 }} />
        {l.source ? <Text style={st.src} numberOfLines={2}>{t('Source: {x}', { x: l.source.label })}</Text> : null}
        <Text style={st.disc}>{l.note ? t('Perfect Nations Analysis, audited. Not an offer or investment advice.') : t('Set out by Perfect Nations from its sources. Not an offer or investment advice.')}</Text>
        <Pressable onPress={next ?? close} style={({ pressed }) => [st.nextBtn, pressed && { opacity: 0.85 }]}>
          <Text style={st.nextT}>{next ? t('Next landmark') : t('Close')}</Text>
          <Ionicons name={next ? 'chevron-forward' : 'close'} size={18} color={C.ivory} />
        </Pressable>
      </View>
    </View>
  );
}

const lc = StyleSheet.create({
  card: { marginHorizontal: 12, marginTop: 14, borderRadius: 18, overflow: 'hidden', backgroundColor: C.depth },
  img: { width: '100%', aspectRatio: 16 / 9 },
  imgTag: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, minHeight: 28, borderRadius: 14, backgroundColor: C.gold },
  imgTagT: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: C.depth },
  art: { width: '100%', aspectRatio: 16 / 9, overflow: 'hidden', justifyContent: 'flex-end', padding: 14 },
  artBand: { position: 'absolute', width: '170%', height: '46%', top: '-8%', left: '-35%', transform: [{ rotate: '-12deg' }] },
  artIcon: { position: 'absolute', right: -20, top: 6 },
  artFig: { fontFamily: F.head, fontSize: 58, lineHeight: 62, color: C.gold },
  body: { padding: 14, paddingTop: 12 },
  kick: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.4, textTransform: 'uppercase', color: C.gold },
  title: { fontFamily: F.head, fontSize: 22, lineHeight: 26, color: C.ivory, marginTop: 4 },
  figRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  fig: { fontFamily: F.head, fontSize: 30, lineHeight: 34, color: C.gold },
  figL: { flex: 1, fontFamily: F.bodyMed, fontSize: 14, lineHeight: 18, color: tint(C.ivory, 0.85) },
  figL2: { fontFamily: F.bodyMed, fontSize: 14.5, lineHeight: 19, color: tint(C.ivory, 0.85), marginTop: 6 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderColor: tint(C.gold, 0.35) },
  where: { flex: 1, fontFamily: F.bodySemi, fontSize: 14, color: tint(C.ivory, 0.9) },
  cta: { fontFamily: F.head, fontSize: 15, letterSpacing: 0.6, color: C.gold },
});

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.depth, alignItems: 'center' },
  frame: { flex: 1, backgroundColor: C.depth },
  bars: { flexDirection: 'row', gap: 4, paddingHorizontal: 10 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: tint(C.ivory, 0.28), overflow: 'hidden' },
  barFill: { height: 3, backgroundColor: C.ivory },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 10 },
  whoRing: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  whoT: { fontFamily: F.head, fontSize: 18, color: C.ivory },
  whoS: { fontFamily: F.bodyMed, fontSize: 12.5, letterSpacing: 0.4, color: tint(C.ivory, 0.75) },
  stage: { flex: 1, paddingHorizontal: 6, paddingBottom: 6 },
  slideBox: { flex: 1, borderRadius: 18, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  missing: { fontFamily: F.head, fontSize: 22, color: C.ivory, textAlign: 'center' },

  fill: { flex: 1 },
  pad: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 14 },
  band: { position: 'absolute', width: '170%', height: '30%', top: '-4%', left: '-35%', transform: [{ rotate: '-14deg' }] },

  lmTag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, minHeight: 26, borderRadius: 13, backgroundColor: C.gold },
  lmTagT: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.depth },
  coverType: { fontFamily: F.headSemi, fontSize: 15, lineHeight: 19, letterSpacing: 0.4, color: C.ivory, marginTop: 8, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6 },
  coverCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coverMid: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  coverFlag: { padding: 5, borderRadius: 999, backgroundColor: tint('#FFFFFF', 0.88) },
  coverFig: { fontFamily: F.head, color: C.gold },
  figLabel: { fontFamily: F.bodySemi, fontSize: 15, lineHeight: 19, color: tint(C.ivory, 0.9), marginBottom: 10 },
  coverFoot: { paddingHorizontal: 18, paddingBottom: 16 },
  coverTitle: { fontFamily: F.head, fontSize: 25, lineHeight: 28, color: C.ivory },
  coverHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderColor: tint(C.gold, 0.45) },
  coverHintT: { flex: 1, fontFamily: F.headSemi, fontSize: 14, letterSpacing: 1.2, textTransform: 'uppercase', color: C.gold },
  coverTap: { flexShrink: 0, fontFamily: F.bodySemi, fontSize: 13.5, color: tint(C.ivory, 0.8) },

  qNo: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.8, textTransform: 'uppercase' },
  q: { fontFamily: F.head, fontSize: 30, lineHeight: 33, marginTop: 4 },
  qRule: { width: 54, height: 2, marginTop: 10, marginBottom: 4 },

  problem: { fontFamily: F.headSemi, fontSize: 23, lineHeight: 30, color: C.ivory, marginTop: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  stdTag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, minHeight: 28, borderRadius: 14 },
  stdTagT: { fontFamily: F.bodySemi, fontSize: 13, color: C.paper },

  idea: { fontFamily: F.bodyMed, fontSize: 16, lineHeight: 22, color: C.ink, marginTop: 12 },
  nodeLight: { padding: 10, borderRadius: 12, borderLeftWidth: 3 },
  nodeKLight: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase' },
  nodeVLight: { fontFamily: F.headSemi, fontSize: 16.5, lineHeight: 21, color: C.earth, marginTop: 2 },
  stemLight: { width: 2, height: 12, marginLeft: 18 },

  status: { fontFamily: F.headSemi, fontSize: 19, lineHeight: 24, color: C.ivory, marginTop: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  tile: { width: '47.5%', padding: 12, borderRadius: 14, backgroundColor: tint('#FFFFFF', 0.08), borderLeftWidth: 3, borderColor: C.gold },
  tileV: { fontFamily: F.head, fontSize: 30, lineHeight: 34, color: C.gold },
  tileK: { fontFamily: F.bodyMed, fontSize: 14, lineHeight: 18, color: tint(C.ivory, 0.88), marginTop: 2 },
  notYet: { fontFamily: F.body, fontStyle: 'italic', fontSize: 14, lineHeight: 19, color: tint(C.ivory, 0.7), marginTop: 14 },

  howBox: { marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: tint('#FFFFFF', 0.07), borderWidth: 1, borderColor: tint(C.gold, 0.35) },
  boxK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.3, textTransform: 'uppercase', color: C.gold },
  howT: { fontFamily: F.bodyMed, fontSize: 15.5, lineHeight: 21, color: C.ivory, marginTop: 4 },
  elsewhere: { fontFamily: F.bodyMed, fontSize: 16.5, lineHeight: 23, color: C.ivory, marginTop: 14 },
  kick: { fontFamily: F.headSemi, fontSize: 21, lineHeight: 26, color: C.gold, paddingTop: 12 },

  turn: { fontFamily: F.bodyMed, fontSize: 17.5, lineHeight: 24, color: C.ivory, marginTop: 12 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, borderRadius: 23, paddingHorizontal: 16 },
  btnGold: { backgroundColor: C.gold },
  btnGoldT: { fontFamily: F.head, fontSize: 16, letterSpacing: 0.8, textTransform: 'uppercase', color: C.depth },
  btnLine: { borderWidth: 1.5, borderColor: C.gold },
  btnLineT: { fontFamily: F.head, fontSize: 15, letterSpacing: 0.8, textTransform: 'uppercase', color: C.gold },
  src: { fontFamily: F.bodySemi, fontSize: 13, lineHeight: 17, color: tint(C.ivory, 0.85), textAlign: 'center' },
  disc: { fontFamily: F.body, fontSize: 12.5, lineHeight: 16, color: tint(C.ivory, 0.72), textAlign: 'center', marginTop: 4 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, alignSelf: 'center', marginTop: 10, paddingHorizontal: 16, minHeight: 38, borderRadius: 19, backgroundColor: tint('#FFFFFF', 0.14) },
  nextT: { fontFamily: F.head, fontSize: 15, letterSpacing: 1, textTransform: 'uppercase', color: C.ivory },
});
