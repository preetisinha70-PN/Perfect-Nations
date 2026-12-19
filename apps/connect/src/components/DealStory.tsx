// Deal Stories: every deal on the Perfect Nations Wire told as a story of six slides, in the order of the five questions
// every deal should answer. 19 Dec 2026, Preeti Sinha, President and CEO: "build the deal stories" (the first of her
// priorities for the deal feed, with Deal Films and Events).
// The slides: the deal, then 1 What is being financed? 2 How is it being financed? 3 How does this deal work? (who
// provides the money, who receives it, and how the instrument works and why it is used) 4 What would you do differently?
// Same day, 3.22 pm, her words: "take out whose lives .. and for best way.. try to explain the deal or the instrument".
// Every slide is built from the facts Perfect Nations holds on the deal (the wire, its term sheet and its Deal Note),
// never invented; the instrument lines are general explanations (lib/instruments.ts).
// Watched like Instagram stories: each slide plays for a few seconds (longer when there is more to read); tap the right
// side for the next, the left side to go back, hold to pause, swipe sideways for the next deal, swipe down to close.
// On a laptop: the arrow keys, the space bar to pause, Escape to close.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, LayoutChangeEvent, PanResponder, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, STD_ICON, dayText, moneyParts, stdColor, stdKey, tint } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { fetchDealText, fetchNote, nations } from '../lib/data';
import type { DealText } from '../lib/data';
import type { DealNote, Nation, NationLanguage, Wire } from '../lib/types';
import { useDealType, useLang, useNationName, useT } from '../lib/lang';
import type { Lang } from '../lib/lang';
import { useAuth } from '../lib/auth';
import { needSignIn } from '../lib/actions';
import { CountUp, Rings, Rise, Seal, dealStandards } from './DealCard';
import { scrubNote } from './DealSheet';
import { howItWorks, whyUsed } from '../lib/instruments';
import { Flag } from './ui';

const APP = 'https://app.perfectnations.com';
const SLIDES = 5;
const QUESTIONS = [
  'What is being financed?',
  'How is it being financed?',
  'How does this deal work?',
  'What would you do differently?',
];
type Maps = { byName: Map<string, Nation>; lang: Map<string, NationLanguage> };

// ---------------------------------------------------------------------------------------------------------------
// Which stories this phone has watched: a gold ring until then, as on Instagram. Kept on the phone, not in the database.
const SEEN_KEY = 'pn-deal-stories-seen';
let seenCache: Set<string> | null = null;
const seenListeners = new Set<() => void>();
async function loadSeen(): Promise<Set<string>> {
  if (seenCache) return seenCache;
  try {
    const v = await AsyncStorage.getItem(SEEN_KEY);
    seenCache = new Set(v ? (JSON.parse(v) as string[]) : []);
  } catch { seenCache = new Set(); }
  return seenCache;
}
export async function markDealStorySeen(id: string) {
  const s = await loadSeen();
  if (s.has(id)) return;
  const arr = [...s, id].slice(-400);
  seenCache = new Set(arr);
  AsyncStorage.setItem(SEEN_KEY, JSON.stringify(arr)).catch(() => {});
  seenListeners.forEach((f) => f());
}
function useSeenStories() {
  const [seen, setSeen] = useState<Set<string>>(seenCache ?? new Set());
  useEffect(() => {
    let alive = true;
    const f = () => { loadSeen().then((x) => { if (alive) setSeen(new Set(x)); }); };
    f();
    seenListeners.add(f);
    return () => { alive = false; seenListeners.delete(f); };
  }, []);
  return seen;
}

const iso2Of = (w: Wire, maps?: Maps | null) => {
  const first = (w.nations ?? []).map((n) => maps?.byName.get(n)).find(Boolean);
  return first ? maps?.lang.get(first.slug)?.iso2 : undefined;
};

// ---------------------------------------------------------------------------------------------------------------
// The row of circles at the top of Latest news: one for each of the newest deals, unwatched first.
export function DealStoriesRow({ wires, maps }: { wires: Wire[]; maps: Maps | null }) {
  const t = useT();
  const nn = useNationName();
  const seen = useSeenStories();
  const list = wires.slice(0, 15);
  if (!list.length) return null;
  const ordered = [...list.filter((w) => !seen.has(w.id)), ...list.filter((w) => seen.has(w.id))];
  const open = (i: number) => router.push(`/deal-story/${ordered[i].id}?q=${ordered.slice(i + 1).map((w) => w.id).join(',')}`);
  return (
    <View style={st.rowWrap}>
      <View style={st.rowHead}>
        <Ionicons name="play-circle" size={18} color={C.goldDeep} />
        <Text style={st.rowK}>{t('Deal Stories')}</Text>
        <Text style={st.rowL} numberOfLines={1}>{t('The story behind the capital')}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
        {ordered.map((w, i) => {
          const iso2 = iso2Of(w, maps);
          const col = w.standard ? stdColor(w.standard) : C.lagoon;
          const icon = STD_ICON[stdKey(w.standard)];
          const done = seen.has(w.id);
          const many = (w.nations?.length ?? 0) > 1;
          const label = w.nations?.length ? nn(w.nations[0], iso2) + (many ? ' +' : '') : w.region ? t(w.region) : t('Global');
          return (
            <Pressable key={w.id} style={st.item} onPress={() => open(i)} accessibilityLabel={`${t('Deal Story')}: ${label}`}>
              <View style={[st.ring, { borderColor: done ? tint(C.muted, 0.35) : C.gold }]}>
                <View style={[st.inner, { backgroundColor: col }]}>
                  {iso2 ? <Flag iso2={iso2} size={54} /> : <Ionicons name="globe-outline" size={30} color={C.ivory} />}
                </View>
                {icon ? <View style={[st.badge, { backgroundColor: col }]}><Ionicons name={icon as any} size={11} color={C.paper} /></View> : null}
              </View>
              <Text style={[st.name, done && { color: C.muted }]} numberOfLines={1}>{label}</Text>
              <Text style={st.fig} numberOfLines={1}>{w.figure ?? ' '}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// A deal, its Deal Note and its words in the chosen language. Kept while the app is open, by reader: a Co-Designer
// reads the full Perfect Nations view, others its first sentence.
export type StoryDeal = { w: Wire; note: DealNote | null; text?: DealText };
const storyCache = new Map<string, Promise<StoryDeal | null>>();
export function loadDealStory(id: string, lang: Lang, who: string): Promise<StoryDeal | null> {
  const key = `${id}:${lang}:${who}`;
  let p = storyCache.get(key);
  if (!p) {
    p = (async () => {
      const [{ data }, note, texts] = await Promise.all([
        supabase.from('wire_cards').select('*').eq('id', id).maybeSingle(),
        fetchNote(id),
        fetchDealText([id], lang),
      ]);
      return data ? { w: data as Wire, note, text: texts[id] } : null;
    })().catch(() => null).then((r) => { if (!r) storyCache.delete(key); return r; });
    storyCache.set(key, p);
  }
  return p;
}

// The kinds of line in a term sheet, read from the English names (a translated sheet keeps the same order).
const WHAT_KEYS = /^(use of proceeds|uses? of (the )?funds?|project|projects|scope|programme|program|purpose)$/i;
// who provides the money, who receives it, and who backs it, for the third slide
const FROM_KEYS = /^(lenders?|funders?|financiers?|investors?|arrangers?|arranged by|lead arrangers?|guarantors?)$/i;
const TO_KEYS = /^(borrowers?|issuers?|recipients?|obligors?)$/i;
const HOW_SKIP = /^(nation|nations|region|base standard|announced|dates?|signatories|signed by|record|instrument|capital|reach|use of proceeds|scope|project|projects|programme|program|purpose|beneficiaries|impact|targets?|lenders?|funders?|financiers?|investors?|arrangers?|arranged by|lead arrangers?|guarantors?|borrowers?|issuers?|recipients?|obligors?)$/i;
type Term = { en: string; k: string; v: string };
function pairs(base?: [string, string][] | null, tr?: [string, string][] | null, auto?: boolean, t?: (s: string) => string): Term[] {
  const b = base ?? [];
  const same = tr && tr.length === b.length ? tr : null;
  return b.map((x, i) => {
    const en = x?.[0] ?? '';
    const k = same?.[i]?.[0] ?? (auto && t ? t(en) : en);
    const v = same?.[i]?.[1] ?? x?.[1] ?? '';
    return { en, k, v };
  }).filter((p) => p.en && p.v);
}
const words = (...xs: (string | null | undefined)[]) => xs.join(' ').split(/\s+/).filter(Boolean).length;
// Seconds a slide plays: enough to read it.
const secs = (n: number) => Math.min(15, Math.max(6, 4.5 + n * 0.3));

// Everything a story shows, worked out once per deal.
function useStory(d: StoryDeal | null | undefined, maps: Maps | null) {
  const t = useT();
  const dt = useDealType();
  const nn = useNationName();
  const { lang } = useLang();
  return useMemo(() => {
    if (!d) return null;
    const { w, note: base, text } = d;
    const tn = scrubNote((text?.note ?? null) as Partial<DealNote> | null, base?.held ?? null);
    const note: DealNote | null = base && tn ? ({ ...base, ...Object.fromEntries(Object.entries(tn).filter(([, v]) => v !== null && v !== undefined)) } as DealNote) : base;
    const iso2 = iso2Of(w, maps);
    const isoOf = (n: string) => { const x = maps?.byName.get(n); return x ? maps?.lang.get(x.slug)?.iso2 : undefined; };
    const ns = w.nations ?? [];
    const where = ns.length ? ns.slice(0, 2).map((n) => nn(n, isoOf(n))).join(', ') + (ns.length > 2 ? ` +${ns.length - 2}` : '') : w.region ? t(w.region) : t('Global');
    const auto = !base?.terms?.length;
    const autoTerms = pairs(w.terms, null, true, t);
    const terms = auto ? autoTerms : pairs(base!.terms, note?.terms, false);
    const what = terms.find((p) => WHAT_KEYS.test(p.en)) ?? null;
    const fig = note?.figure ?? w.figure ?? null;
    const how = terms.filter((p) => !HOW_SKIP.test(p.en) && !(auto && p.en === 'Amount' && p.v === fig)).slice(0, 5);
    // the third slide: who provides the money, who receives it, who backs it
    const giver = terms.find((p) => FROM_KEYS.test(p.en))?.v ?? autoTerms.find((p) => /^(funder|lender|guarantor|investor)s?$/i.test(p.en))?.v ?? null;
    const backerT = autoTerms.find((p) => /^guarantors?$/i.test(p.en)) ?? terms.find((p) => /^guarantors?$/i.test(p.en));
    const backer = backerT && backerT.v !== giver ? backerT.v : null;
    const receiver = terms.find((p) => TO_KEYS.test(p.en))?.v ?? where;
    const explain = howItWorks(w.deal_type, lang);
    const why = whyUsed(w.deal_type, lang);
    const stds = dealStandards(w, note ?? undefined);
    const col = w.standard ? stdColor(w.standard) : stds[0] ? stdColor(stds[0]) : C.lagoon;
    const title = (text?.note?.title as string | undefined) ?? note?.title ?? text?.title ?? w.title;
    const standfirst = note?.standfirst ?? null;
    const unstated = ((note && base?.terms?.length ? note.unstated : w.unstated) ?? []).filter(Boolean);
    const verified = w.verified && w.verified.on ? w.verified : null;
    const durs = [
      5500,
      secs(words(standfirst ?? title, what?.v)) * 1000,
      secs(words(...how.map((p) => `${p.k} ${p.v}`), unstated.join(' ')) + 4) * 1000,
      secs(words(giver, receiver, backer, explain, why) + 6) * 1000,
      Infinity,
    ];
    return {
      w, note, base, iso2, where, col, stds, title, fig, standfirst, what, how, unstated, giver, backer, receiver, explain, why,
      verified, durs, type: dt(w.deal_type, text?.deal_type), date: dayText(w.published_on, lang),
    };
  }, [d, maps, lang]); // eslint-disable-line react-hooks/exhaustive-deps
}
type Story = NonNullable<ReturnType<typeof useStory>>;

// ---------------------------------------------------------------------------------------------------------------
// The player: one deal after another (the deal opened, then the ones queued after it).
export function DealStoryPlayer({ start, queue }: { start: string; queue: string[] }) {
  const t = useT();
  const { lang } = useLang();
  const { session, me } = useAuth();
  const insets = useSafeAreaInsets();
  const ids = useMemo(() => [start, ...queue.filter((x) => x && x !== start)], [start, queue.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const who = me?.is_co_designer || me?.is_admin ? 'co' : session ? 'member' : 'visitor';
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [pos, setPos] = useState(0);
  const [slide, setSlide] = useState(0);
  const [deal, setDeal] = useState<StoryDeal | null | undefined>(undefined);
  const [maps, setMaps] = useState<Maps | null>(null);
  const [paused, setPaused] = useState(false);
  const [stageH, setStageH] = useState(0);
  const story = useStory(deal, maps);

  useEffect(() => { nations().then(setMaps); }, []);
  useEffect(() => {
    let alive = true;
    setDeal(undefined);
    setSlide(0);
    loadDealStory(ids[pos], lang, who).then((d) => {
      if (!alive) return;
      if (!d && pos + 1 < ids.length) { setPos(pos + 1); return; } // a deal no longer on the wire: on to the next
      setDeal(d);
      if (d) markDealStorySeen(d.w.id);
    });
    if (ids[pos + 1]) loadDealStory(ids[pos + 1], lang, who);
    return () => { alive = false; };
  }, [pos, lang, who, ids]);

  // The progress of the slide that is playing, and what happens when it fills.
  const prog = useRef(new Animated.Value(0)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const at = useRef(0);
  const pausedRef = useRef(false);
  const live = useRef({ slide, pos, story, ids });
  live.current = { slide, pos, story, ids };
  const runFrom = (from: number) => {
    anim.current?.stop();
    const ms = live.current.story?.durs[live.current.slide] ?? 6000;
    if (!isFinite(ms)) { prog.setValue(1); return; } // the last slide waits for the reader
    prog.setValue(from);
    anim.current = Animated.timing(prog, { toValue: 1, duration: Math.max(60, ms * (1 - from)), easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => { if (finished) go.current.next(); });
  };
  useEffect(() => {
    if (!story) return;
    at.current = 0;
    if (pausedRef.current) prog.setValue(0); else runFrom(0);
    return () => anim.current?.stop();
  }, [story, slide]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { if (router.canGoBack()) router.back(); else router.replace('/'); };
  const go = useRef({
    next: () => {}, prev: () => {}, nextDeal: () => {}, prevDeal: () => {}, close: () => {},
    pause: () => {}, resume: () => {}, unpause: () => {}, toggle: () => {}, frame: { x: 0, w: 1 },
  });
  go.current.close = close;
  go.current.nextDeal = () => { const { pos: p, ids: xs } = live.current; if (p + 1 < xs.length) setPos(p + 1); else close(); };
  go.current.prevDeal = () => {
    const { pos: p, slide: s } = live.current;
    if (p > 0) setPos(p - 1);
    else if (s > 0) setSlide(0);
    else runFrom(0);
  };
  go.current.next = () => { const s = live.current.slide; if (s + 1 < SLIDES) setSlide(s + 1); else go.current.nextDeal(); };
  go.current.prev = () => { const s = live.current.slide; if (s > 0) setSlide(s - 1); else go.current.prevDeal(); };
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

  // Tap, hold, swipe: one handler for the whole slide; buttons on a slide take their own taps first.
  const downAt = useRef(0);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8,
    onPanResponderGrant: () => { downAt.current = Date.now(); go.current.pause(); },
    onPanResponderRelease: (_e, g) => {
      const h = go.current;
      const held = Date.now() - downAt.current;
      if (Math.abs(g.dx) > 60 && Math.abs(g.dx) > Math.abs(g.dy)) { h.unpause(); return g.dx < 0 ? h.nextDeal() : h.prevDeal(); }
      if (g.dy > 90 && g.dy > Math.abs(g.dx)) return h.close();
      if (held < 350 && Math.abs(g.dx) < 12 && Math.abs(g.dy) < 12) {
        h.unpause();
        return g.x0 - h.frame.x < h.frame.w * 0.3 ? h.prev() : h.next();
      }
      h.resume();
    },
    onPanResponderTerminate: () => go.current.resume(),
  }), []);

  // On a laptop: arrows, space and Escape.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const g = globalThis as unknown as { addEventListener?: (k: string, f: (e: { key: string; preventDefault: () => void }) => void) => void; removeEventListener?: (k: string, f: any) => void };
    const f = (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'ArrowRight') { go.current.unpause(); go.current.next(); }
      else if (e.key === 'ArrowLeft') { go.current.unpause(); go.current.prev(); }
      else if (e.key === 'ArrowDown') { go.current.unpause(); go.current.nextDeal(); }
      else if (e.key === 'ArrowUp') { go.current.unpause(); go.current.prevDeal(); }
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
    const url = `${APP}/deal-story/${ids[pos]}`;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !(navigator as any).share) { await (navigator as any).clipboard?.writeText(url); return; }
      await Share.share({ message: `${story?.title ?? ''} ${url}`, url });
    } catch { /* the member closed the share sheet */ }
  };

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
            <View style={[st.whoRing, { borderColor: story?.col ?? C.gold }]}>
              {story?.iso2 ? <Flag iso2={story.iso2} size={30} /> : <Ionicons name="globe-outline" size={22} color={C.ivory} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.whoT} numberOfLines={1}>{story?.where ?? ' '}</Text>
              <Text style={st.whoS} numberOfLines={1}>{t('Deal Story')}{story ? ` · ${story.date}` : ''}</Text>
            </View>
            {story?.verified ? <Ionicons name="shield-checkmark" size={20} color={C.gold} accessibilityLabel={t('Verified by Perfect Nations Auditor')} /> : null}
            {paused ? <Ionicons name="pause" size={18} color={tint(C.ivory, 0.8)} accessibilityLabel={t('Paused')} /> : null}
            <Pressable onPress={close} hitSlop={12} accessibilityLabel={t('Close')} style={{ marginLeft: 4 }}>
              <Ionicons name="close" size={30} color={C.ivory} />
            </Pressable>
          </View>

          <View style={st.stage} {...pan.panHandlers} onLayout={(e: LayoutChangeEvent) => setStageH(e.nativeEvent.layout.height)}>
            {story ? (
              <View key={`${pos}-${slide}`} style={[st.slideBox, { backgroundColor: slideBg(slide, story.col) }]}>
                <SlideBody s={story} n={slide} width={W} compact={stageH > 0 && stageH < 620} signedIn={!!session} share={share}
                  next={pos + 1 < ids.length ? () => { go.current.unpause(); go.current.nextDeal(); } : null} close={close} />
              </View>
            ) : deal === null ? (
              <View style={st.center}>
                <Text style={st.missing}>{t('This deal is no longer on the wire.')}</Text>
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

function Fade({ from = 0.38, max = 0.82, steps = 28 }: { from?: number; max?: number; steps?: number }) {
  const h = (1 - from) / steps;
  const a = 1 - Math.pow(1 - max, 1 / steps); // each layer adds a little; together they reach max at the bottom
  return (
    <>
      {Array.from({ length: steps }).map((_, i) => (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: `${(from + i * h) * 100}%`, backgroundColor: tint(C.depth, a) }} />
      ))}
    </>
  );
}

// The question mark behind each question, faint, as the deal card's ghost icons are.
function Ghost({ dark, col }: { dark: boolean; col: string }) {
  return <Text pointerEvents="none" style={[st.ghost, { color: dark ? tint('#FFFFFF', 0.05) : tint(col === C.gold ? C.goldDeep : col, 0.07) }]}>?</Text>;
}

const slideBg = (n: number, col: string) => (n === 0 ? col : n === 2 ? C.ivory : n === 3 ? C.depth : n === 4 ? col : C.earth);

// ---------------------------------------------------------------------------------------------------------------
function Question({ n, dark, col }: { n: number; dark: boolean; col: string }) {
  const t = useT();
  return (
    <Rise>
      <Text style={[st.qNo, { color: dark ? C.gold : col === C.gold ? C.goldDeep : col }]}>{t('Question {n} of 4', { n })}</Text>
      <Text style={[st.q, { color: dark ? C.ivory : C.earth }]}>{t(QUESTIONS[n - 1])}</Text>
      <View style={[st.qRule, { backgroundColor: dark ? C.gold : col }]} />
    </Rise>
  );
}

function SlideBody({ s, n, width, compact, signedIn, share, next, close }: { s: Story; n: number; width: number; compact: boolean; signedIn: boolean; share: () => void; next: (() => void) | null; close: () => void }) {
  const t = useT();
  const id = s.w.id;
  const write = () => { if (needSignIn(signedIn)) return; router.push(`/compose?wire=${id}`); };

  if (n === 0) {
    const big = Math.round(width * 0.16);
    return (
      <View style={st.fill}>
        <View style={[st.band, { backgroundColor: tint('#FFFFFF', 0.07) }]} />
        {STD_ICON[stdKey(s.w.standard)] ? <Ionicons name={STD_ICON[stdKey(s.w.standard)] as any} size={width * 0.62} color={tint('#FFFFFF', 0.06)} style={{ position: 'absolute', right: -width * 0.1, top: width * 0.04 }} /> : null}
        <Fade />
        <View style={[st.pad, { paddingBottom: 0 }]}>
          <Text style={st.coverKick} numberOfLines={1}>{t('Deal Story')}{s.note ? ` · ${t('Deal Note No. {n}', { n: s.note.no })}` : ''}</Text>
          <Text style={st.coverType} numberOfLines={1}>{s.type}{s.w.sovereign ? ` · ${t('Nation-led')}` : ''}</Text>
        </View>
        <View style={st.coverCenter}>
          <View style={[st.coverMid, { height: width * 0.46 }]}>
            <Rings col={s.col} />
            <View style={st.coverFlag}>{s.iso2 ? <Flag iso2={s.iso2} size={Math.round(width * 0.21)} /> : <Ionicons name="globe-outline" size={Math.round(width * 0.17)} color={C.earth} />}</View>
          </View>
          {s.fig ? (
            <Rise delay={120} style={{ paddingHorizontal: 18, alignSelf: 'stretch' }}>
              <CountUp text={s.fig} run style={[st.coverFig, { fontSize: big, lineHeight: big + 4 }]} />
            </Rise>
          ) : null}
        </View>
        <Rise delay={260} style={st.coverFoot}>
          <Text style={st.coverTitle} numberOfLines={4}>
            {moneyParts(s.title).map((x, i) => (x.money ? <Text key={i} style={{ color: C.gold }}>{x.t}</Text> : x.t))}
          </Text>
          <Text style={st.coverWhere} numberOfLines={1}>{s.where.toUpperCase()}{'  ·  '}{s.date.toUpperCase()}</Text>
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
        <Ghost dark col={s.col} />
        <Question n={1} dark col={s.col} />
        <Rise delay={140}>
          <Text style={st.lead} numberOfLines={compact ? 5 : 7}>
            {moneyParts(s.standfirst ?? s.title).map((x, i) => (x.money ? <Text key={i} style={{ color: C.gold }}>{x.t}</Text> : x.t))}
          </Text>
        </Rise>
        {s.what ? (
          <Rise delay={280} style={st.darkBox}>
            <Text style={st.boxK}>{s.what.k}</Text>
            <Text style={st.boxV} numberOfLines={compact ? 3 : 6}>{s.what.v}</Text>
          </Rise>
        ) : null}
        <Rise delay={380} style={[st.chipRow, { marginTop: 'auto', paddingTop: 14 }]}>
          <View style={[st.tag, { borderColor: tint(C.ivory, 0.4) }]}><Text style={st.tagT}>{s.type}</Text></View>
          {s.stds.map((k) => (
            <View key={k} style={[st.stdTag, { backgroundColor: stdColor(k) }]}>
              <Ionicons name={(STD_ICON[k] ?? 'globe') as any} size={14} color={C.paper} />
              <Text style={st.stdTagT}>{t(k)}</Text>
            </View>
          ))}
        </Rise>
      </View>
    );
  }

  if (n === 2) {
    const ink = s.col === C.gold ? C.goldDeep : s.col;
    return (
      <View style={[st.fill, st.pad]}>
        <Ghost dark={false} col={s.col} />
        <Question n={2} dark={false} col={s.col} />
        <Rise delay={120} style={st.figPill}>
          {s.fig ? <CountUp text={s.fig} run style={[st.figPillT, compact && { fontSize: 34, lineHeight: 38 }]} /> : <Text style={[st.figPillT, { fontSize: 22 }]}>{t('Amount not yet stated')}</Text>}
          <Text style={st.figPillL} numberOfLines={2}>{s.note?.caption ?? s.type}</Text>
        </Rise>
        <Rise delay={240} style={{ marginTop: 8 }}>
          {s.how.slice(0, compact ? 4 : 5).map((p, i) => (
            <View key={i} style={[st.tRow, i % 2 === 1 && { backgroundColor: tint(s.col, 0.07) }]}>
              <Text style={[st.tK, { color: ink }]} numberOfLines={2}>{p.k}</Text>
              <Text style={st.tV} numberOfLines={compact ? 2 : 3}>{p.v}</Text>
            </View>
          ))}
        </Rise>
        <Rise delay={360} style={st.chipRow}>
          {s.w.capital ? <View style={[st.tag, { borderColor: tint(C.earth, 0.4) }]}><Text style={[st.tagT, { color: C.earth }]}>{t(s.w.capital === 'private' ? 'Private capital' : 'Public capital')}</Text></View> : null}
          {s.w.sovereign ? <View style={[st.tag, { borderColor: C.goldDeep }]}><Text style={[st.tagT, { color: C.goldDeep }]}>{t('Nation-led')}</Text></View> : null}
        </Rise>
        {s.unstated.length ? <Text style={st.unstated} numberOfLines={compact ? 1 : 3}>{t('Not yet stated: {x}.', { x: s.unstated.map((u) => t(u)).join(', ') })}</Text> : null}
      </View>
    );
  }

  if (n === 3) {
    const lines = compact ? 2 : 3;
    const tag = [s.fig, s.type].filter(Boolean).join(' · ');
    return (
      <View style={[st.fill, st.pad]}>
        <Ghost dark col={s.col} />
        <Question n={3} dark col={s.col} />
        <Rise delay={120} style={{ marginTop: 12 }}>
          <View style={st.node}>
            <Text style={st.nodeK}>{t('Who provides the money')}</Text>
            <Text style={[st.nodeV, !s.giver && st.nodeMuted]} numberOfLines={lines}>{s.giver ?? t('Not yet named')}</Text>
          </View>
          <View style={st.arrowRow}>
            <View style={st.stemCol}>
              <View style={st.stem} />
              <Ionicons name="caret-down" size={16} color={C.gold} style={{ marginTop: -5 }} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.arrowT} numberOfLines={1}>{tag}</Text>
              {s.backer ? <Text style={st.arrowB} numberOfLines={1}>{t('Backed by {x}', { x: s.backer })}</Text> : null}
            </View>
          </View>
          <View style={st.node}>
            <Text style={st.nodeK}>{t('Who receives it')}</Text>
            <Text style={st.nodeV} numberOfLines={lines}>{s.receiver}</Text>
          </View>
        </Rise>
        {s.explain ? (
          <Rise delay={300} style={st.howDark}>
            <Text style={st.boxK} numberOfLines={1}>{t('How it works: {x}', { x: s.type })}</Text>
            <Text style={st.howDarkT} numberOfLines={compact ? 3 : 4}>{s.explain}</Text>
            {s.why ? (
              <>
                <Text style={[st.boxK, { marginTop: 10 }]}>{t('Why it is used')}</Text>
                <Text style={st.howDarkT} numberOfLines={compact ? 2 : 3}>{s.why}</Text>
              </>
            ) : null}
          </Rise>
        ) : null}
      </View>
    );
  }

  // 4: the reader's turn
  return (
    <View style={st.fill}>
      <Fade from={0} max={0.72} />
      <View style={[st.fill, st.pad]}>
        <Ghost dark col={s.col} />
        <Question n={4} dark col={s.col} />
        <Rise delay={120}>
          <Text style={st.turn}>{t('Your turn. Would you structure this deal another way? Bankers, officials and students weigh every deal in the Community.')}</Text>
        </Rise>
        <Rise delay={240} style={{ gap: 10, marginTop: 14 }}>
          <Pressable onPress={write} style={({ pressed }) => [st.btn, st.btnGold, pressed && { opacity: 0.85 }]}>
            <Ionicons name="create-outline" size={20} color={C.depth} />
            <Text style={st.btnGoldT}>{t('Write a post about this deal')}</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={() => router.push(`/deal/${id}`)} style={({ pressed }) => [st.btn, st.btnLine, { flex: 1 }, pressed && { opacity: 0.85 }]}>
              <Ionicons name="document-text-outline" size={18} color={C.gold} />
              <Text style={st.btnLineT}>{t('Open the full deal')}</Text>
            </Pressable>
            <Pressable onPress={share} style={({ pressed }) => [st.btn, st.btnLine, pressed && { opacity: 0.85 }]} accessibilityLabel={t('Share this Deal Story')}>
              <Ionicons name="paper-plane-outline" size={18} color={C.gold} />
              <Text style={st.btnLineT}>{t('Share')}</Text>
            </Pressable>
          </View>
        </Rise>
        <View style={st.sealWrap}><Seal verified={!!s.verified} color={C.gold} /></View>
        <Text style={st.audit}>
          {s.verified ? t('Verified by Perfect Nations Auditor') : t('The Perfect Nations Auditor checks every deal against its source.')}
        </Text>
        <Text style={st.disc}>{t('Set out by Perfect Nations from the facts of the deal. Not an offer or investment advice.')}</Text>
        <Pressable onPress={next ?? close} style={({ pressed }) => [st.nextBtn, pressed && { opacity: 0.85 }]}>
          <Text style={st.nextT}>{next ? t('Next Deal Story') : t('Close')}</Text>
          <Ionicons name={next ? 'chevron-forward' : 'close'} size={18} color={C.ivory} />
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  // the row on Deals
  rowWrap: { paddingTop: 12 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14 },
  rowK: { fontFamily: F.head, fontSize: 14, letterSpacing: 1.6, textTransform: 'uppercase', color: C.goldDeep },
  rowL: { flexShrink: 1, fontFamily: F.bodyMed, fontSize: 13.5, color: C.muted, marginLeft: 4 },
  row: { gap: 10, paddingHorizontal: 12, paddingTop: 8 },
  item: { width: 74, alignItems: 'center' },
  ring: { padding: 2.5, borderRadius: 40, borderWidth: 2.5 },
  inner: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badge: { position: 'absolute', right: -1, bottom: -1, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.ivory },
  name: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.earth, marginTop: 4, maxWidth: 74 },
  fig: { fontFamily: F.head, fontSize: 12.5, color: C.goldDeep, maxWidth: 74 },

  // the player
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
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '52%' },

  coverKick: { flexShrink: 1, fontFamily: F.head, fontSize: 14, letterSpacing: 1.8, textTransform: 'uppercase', color: C.gold },
  coverType: { fontFamily: F.headSemi, fontSize: 15, letterSpacing: 0.6, color: tint(C.ivory, 0.88), marginTop: 4 },
  coverCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coverMid: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  coverFlag: { padding: 5, borderRadius: 999, backgroundColor: tint('#FFFFFF', 0.88) },
  coverFig: { fontFamily: F.head, color: C.gold, textAlign: 'center' },
  coverFoot: { paddingHorizontal: 18, paddingBottom: 16 },
  coverTitle: { fontFamily: F.head, fontSize: 27, lineHeight: 30, color: C.ivory },
  coverWhere: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.6, color: tint(C.ivory, 0.78), marginTop: 8 },
  coverHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderColor: tint(C.gold, 0.45) },
  coverHintT: { flex: 1, fontFamily: F.headSemi, fontSize: 14, letterSpacing: 1.2, textTransform: 'uppercase', color: C.gold },
  coverTap: { flexShrink: 0, fontFamily: F.bodySemi, fontSize: 13.5, color: tint(C.ivory, 0.8) },

  qNo: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.8, textTransform: 'uppercase' },
  q: { fontFamily: F.head, fontSize: 31, lineHeight: 33, marginTop: 4 },
  qRule: { width: 54, height: 2, marginTop: 10, marginBottom: 4 },

  lead: { fontFamily: F.bodyMed, fontSize: 20, lineHeight: 28, color: C.ivory, marginTop: 12 },
  ghost: { position: 'absolute', right: -14, bottom: -70, fontFamily: F.head, fontSize: 380, lineHeight: 400 },
  darkBox: { marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: tint('#FFFFFF', 0.08) },
  boxK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.gold },
  boxV: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ivory, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  tag: { paddingHorizontal: 10, minHeight: 28, borderRadius: 14, borderWidth: 1, justifyContent: 'center' },
  tagT: { fontFamily: F.bodySemi, fontSize: 13, color: C.ivory },
  stdTag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, minHeight: 28, borderRadius: 14 },
  stdTagT: { fontFamily: F.bodySemi, fontSize: 13, color: C.paper },

  figPill: { marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: C.earth },
  figPillT: { fontFamily: F.head, fontSize: 40, lineHeight: 44, color: C.gold },
  figPillL: { fontFamily: F.headSemi, fontSize: 16, letterSpacing: 0.5, color: C.ivory, marginTop: 2 },
  tRow: { flexDirection: 'row', gap: 10, paddingVertical: 7, paddingHorizontal: 6, borderBottomWidth: 1, borderColor: C.line },
  tK: { width: 104, fontFamily: F.head, fontSize: 12.5, letterSpacing: 1, textTransform: 'uppercase', paddingTop: 2 },
  tV: { flex: 1, fontFamily: F.bodyMed, fontSize: 15, lineHeight: 19, color: C.ink },
  unstated: { fontFamily: F.body, fontStyle: 'italic', fontSize: 14, color: C.muted, marginTop: 10 },

  node: { padding: 11, borderRadius: 12, borderLeftWidth: 3, borderColor: C.gold, backgroundColor: tint('#FFFFFF', 0.08) },
  nodeK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.3, textTransform: 'uppercase', color: C.gold },
  nodeV: { fontFamily: F.headSemi, fontSize: 18.5, lineHeight: 23, color: C.ivory, marginTop: 2 },
  nodeMuted: { fontFamily: F.bodyMed, fontSize: 16, color: tint(C.ivory, 0.65) },
  arrowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  stemCol: { width: 16, alignItems: 'center', marginLeft: 12, marginRight: 12 },
  stem: { width: 2, height: 30, backgroundColor: C.gold },
  arrowT: { fontFamily: F.head, fontSize: 16, letterSpacing: 0.4, color: C.gold },
  arrowB: { fontFamily: F.bodySemi, fontSize: 13.5, color: tint(C.ivory, 0.8), marginTop: 1 },
  howDark: { marginTop: 18, padding: 13, borderRadius: 14, backgroundColor: tint('#FFFFFF', 0.07), borderWidth: 1, borderColor: tint(C.gold, 0.35) },
  howDarkT: { fontFamily: F.bodyMed, fontSize: 15.5, lineHeight: 21, color: C.ivory, marginTop: 4 },

  turn: { fontFamily: F.bodyMed, fontSize: 18, lineHeight: 25, color: C.ivory, marginTop: 12 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, borderRadius: 23, paddingHorizontal: 16 },
  btnGold: { backgroundColor: C.gold },
  btnGoldT: { fontFamily: F.head, fontSize: 16, letterSpacing: 0.8, textTransform: 'uppercase', color: C.depth },
  btnLine: { borderWidth: 1.5, borderColor: C.gold },
  btnLineT: { fontFamily: F.head, fontSize: 15, letterSpacing: 0.8, textTransform: 'uppercase', color: C.gold },
  sealWrap: { flex: 1, minHeight: 0 },
  audit: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: C.gold, textAlign: 'center' },
  disc: { fontFamily: F.body, fontSize: 12.5, lineHeight: 16, color: tint(C.ivory, 0.72), textAlign: 'center', marginTop: 4 },
  nextBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, alignSelf: 'center', marginTop: 10, paddingHorizontal: 16, minHeight: 38, borderRadius: 19, backgroundColor: tint('#FFFFFF', 0.14) },
  nextT: { fontFamily: F.head, fontSize: 15, letterSpacing: 1, textTransform: 'uppercase', color: C.ivory },
});
