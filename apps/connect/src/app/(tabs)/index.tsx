// Deals: the home feed. Latest news: new development finance deals from the Capital Wire, with search by words, meaning
// and topics. Every deal: the capital instruments registers of 195 nations (components/Register).
// What members share (words and photos) is on the Community tab.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { EMPTY_SEARCH, registerCount, registerOverlap, searchRegister, fetchActivity, fetchDealTalk, fetchDealText, fetchMyWireLikes, fetchNotes, fetchTopics, fetchWire, logSearch, nations, regParamsOf, searchActive, searchDeals, searchTerms } from '../../lib/data';
import type { DealText, RegFound } from '../../lib/data';
import { LANGS, useLang, useT } from '../../lib/lang';
import type { Found, SearchParams, Topic } from '../../lib/data';
import { needSignIn, toggleWireLike } from '../../lib/actions';
import type { DealTalk, Nation, NationLanguage, NoteLite, Wire, WireActivity } from '../../lib/types';
import { DealCard } from '../../components/DealCard';
import { Btn, Empty, Loading } from '../../components/ui';
import { RegisterCard } from '../../components/RegisterCard';
import { SearchPanel } from '../../components/SearchPanel';
import { Register } from '../../components/Register';
import { GoldLine } from '../../components/GoldLine';
import { pendingRequests } from '../../lib/tiers';
import { ExtraCard, buildExtras } from '../../components/FeedExtras';
import { LandmarkCard } from '../../components/Landmarks';
import { fetchLandmarks, landmarksFor } from '../../lib/landmarks';
import type { Landmark } from '../../lib/landmarks';
import type { Extra } from '../../components/FeedExtras';

type Row = { key: string; w: Wire; how?: string; photo?: boolean; x?: undefined; l?: undefined; r?: undefined; div?: undefined }
  | { key: string; x: Extra; w?: undefined; how?: undefined; l?: undefined; r?: undefined; div?: undefined }
  | { key: string; l: Landmark; w?: undefined; x?: undefined; how?: undefined; r?: undefined; div?: undefined }
  // a deal of Every deal found by a search in Latest news (19 Dec 2026)
  | { key: string; r: RegFound; w?: undefined; x?: undefined; l?: undefined; how?: undefined; div?: undefined }
  | { key: string; div: 'every' | 'join'; w?: undefined; x?: undefined; l?: undefined; r?: undefined; how?: undefined };
const REG_PAGE = 30;

export default function Feed() {
  const { session, me } = useAuth();
  // a new member who joined as a Co-Designer is taken once to the request, after the first sign-in (17 Dec 2026)
  useEffect(() => {
    const u = session?.user;
    if (!u || !u.user_metadata?.wants_co_designer || me?.is_co_designer) return;
    const key = 'pn-co-prompted-' + u.id;
    AsyncStorage.getItem(key).then((v) => {
      if (v) return;
      AsyncStorage.setItem(key, '1').catch(() => {});
      router.push('/co-designer');
    }).catch(() => {});
  }, [session, me?.is_co_designer]);
  const { lang, setLang } = useLang();
  const t = useT();
  const [texts, setTexts] = useState<Record<string, DealText>>({});
  const [wires, setWires] = useState<Wire[]>([]);
  const [act, setAct] = useState<Record<string, WireActivity>>({});
  const [talk, setTalk] = useState<Record<string, DealTalk[]>>({});
  const [notes, setNotes] = useState<Record<string, NoteLite>>({});
  const [sp, setSp] = useState<SearchParams>(EMPTY_SEARCH);
  const [text, setText] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  // Every deal's matches, shown in Latest news below its own deals (her words, 19 Dec 2026: "improve the search so you
  // get the results here. I don't want it to say 0 deals found in latest news or deals. Just say the number of deals found.")
  const [reg, setReg] = useState<{ rows: RegFound[]; total: number; meaning: boolean } | null>(null);
  const [same, setSame] = useState<string[]>([]);
  const [alts, setAlts] = useState<string[]>([]);
  const regMore = useRef(false);
  const [regQ, setRegQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);
  const ticket = useRef(0);
  const [wl, setWl] = useState<Set<string>>(new Set());
  const [lms, setLms] = useState<Landmark[]>([]);
  useEffect(() => { fetchLandmarks().then(setLms).catch(() => {}); }, []);
  const [maps, setMaps] = useState<{ byName: Map<string, Nation>; bySlug: Map<string, Nation>; lang: Map<string, NationLanguage> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const more = useRef({ busy: false, end: false });
  const wide = useWindowDimensions().width >= 520; // icons on the three buttons only where they fit
  const [mode, setMode] = useState<'news' | 'all' | 'grants'>('news');
  const [regN, setRegN] = useState<number | null>(null);
  // the Steward-General's list from the Perfect Nations Auditor (the verification machine, named 18 Dec 2026), at the top of Deals (17 Dec 2026: "I don't see the deals to verify")
  const [toCheck, setToCheck] = useState<number | null>(null);
  useFocusEffect(useCallback(() => {
    if (!me?.is_admin) { setToCheck(null); return; }
    let alive = true;
    supabase.rpc('verify_review', { lim: 500 }).then(({ data }) => { if (alive) setToCheck(Array.isArray(data) ? data.length : null); });
    return () => { alive = false; };
  }, [me?.is_admin]));
  // Co-Designer requests waiting for her, counted at the top of Deals (her choice, 19 Dec 2026: "Both")
  const [coReq, setCoReq] = useState(0);
  useFocusEffect(useCallback(() => {
    if (!me?.is_admin) { setCoReq(0); return; }
    let alive = true;
    pendingRequests().then((r) => { if (alive) setCoReq(r.length); });
    return () => { alive = false; };
  }, [me?.is_admin]));
  useEffect(() => { registerCount().then((c) => setRegN(c.deals)); }, [session]);

  const enrich = useCallback(async (ws: Wire[]) => {
    fetchNotes(ws.map((w) => w.id)).then((n) => setNotes((o) => ({ ...o, ...n })));
    if (!session) return;
    const ids = ws.map((w) => w.id);
    const [a, l, c] = await Promise.all([fetchActivity(ids), fetchMyWireLikes(session.user.id, ids), fetchDealTalk(ids)]);
    setAct((o) => ({ ...o, ...a }));
    setTalk((o) => ({ ...o, ...c }));
    setWl((o) => new Set([...o, ...l]));
  }, [session]);

  // Back on Deals after commenting under a deal: the counts and the newest comments are read again, quietly.
  const shown = useRef<Wire[]>([]);
  shown.current = wires;
  const back = useRef(false);
  useFocusEffect(useCallback(() => {
    if (!back.current) { back.current = true; return; }
    const ids = shown.current.slice(0, 80).map((w) => w.id);
    if (!session || !ids.length) return;
    Promise.all([fetchActivity(ids), fetchDealTalk(ids)]).then(([a, c]) => { setAct((o) => ({ ...o, ...a })); setTalk((o) => ({ ...o, ...c })); });
  }, [session]));

  const load = useCallback(async () => {
    const [ws, n] = await Promise.all([fetchWire(0, 20), nations()]);
    setMaps(n);
    setWires(ws);
    more.current = { busy: false, end: false };
    await enrich(ws);
    setLoading(false);
  }, [session, enrich]);

  useEffect(() => { load(); }, [load]);

  const reloadTopics = useCallback(() => { if (session) fetchTopics().then(setTopics); else setTopics([]); }, [session]);
  useEffect(() => { reloadTopics(); }, [reloadTopics]);

  // Typing settles for a quarter of a second before the search runs.
  useEffect(() => {
    const t = setTimeout(() => setSp((o) => (o.q === text ? o : { ...o, q: text })), 250);
    return () => clearTimeout(t);
  }, [text]);

  // Words and topic buttons answer at once, in Latest news and in Every deal together; deals found by meaning follow a
  // moment later. Every deal's matches come below the news deals, so a search always shows what the record holds.
  useEffect(() => {
    const my = ++ticket.current;
    if (!searchActive(sp)) { setFound(null); setReg(null); setSame([]); setAlts([]); setBusy(false); return; }
    setBusy(true);
    const q = sp.q.trim();
    const rp = regParamsOf(sp);
    const none = { rows: [] as RegFound[], total: 0, meaning: false };
    (async () => {
      const [quick, rq, al] = await Promise.all([
        searchDeals(sp, false),
        rp ? searchRegister(rp, 0, false, REG_PAGE).catch(() => none) : Promise.resolve(none),
        searchTerms(q).catch(() => [] as string[]),
      ]);
      // Every deal rows that are the news deals found (her words: "it should say found 111 deals", not 112)
      const sm = rp && rq.total ? await registerOverlap(rp, quick.found.map((f) => f.w.id)).catch(() => [] as string[]) : [];
      if (my !== ticket.current) return;
      setFound(quick.found); setReg(rq); setAlts(al); setSame(sm);
      enrich(quick.found.map((f) => f.w));
      if (q.length >= 3) {
        const [deep, rd] = await Promise.all([
          searchDeals(sp, true),
          rp ? searchRegister(rp, 0, true, REG_PAGE).catch(() => none) : Promise.resolve(none),
        ]);
        if (my !== ticket.current) return;
        const regNow = rd.meaning && rd.total >= rq.total ? rd : rq;
        const sm2 = deep.meaning && rp && regNow.total ? await registerOverlap(rp, deep.found.map((f) => f.w.id)).catch(() => sm) : sm;
        if (my !== ticket.current) return;
        if (deep.meaning) { setFound(deep.found); enrich(deep.found.map((f) => f.w)); }
        if (rd.meaning && rd.total >= rq.total) setReg(rd);
        setSame(sm2);
      }
      if (my === ticket.current) setBusy(false);
    })();
  }, [sp, enrich]);

  // More of Every deal's matches as the reader scrolls.
  const loadMoreReg = async () => {
    const rp = regParamsOf(sp);
    if (!rp || !reg || regMore.current || reg.rows.length >= reg.total) return;
    regMore.current = true;
    const my = ticket.current;
    const next = await searchRegister(rp, reg.rows.length, reg.meaning, REG_PAGE).catch(() => null);
    if (next && my === ticket.current) setReg((o) => (o ? { ...o, rows: [...o.rows, ...next.rows.filter((r) => !o.rows.some((x) => x.d.id === r.d.id))] } : o));
    regMore.current = false;
  };

  const loadMore = async () => {
    if (more.current.busy || more.current.end) return;
    more.current.busy = true;
    const ws = await fetchWire(wires.length, 20);
    if (!ws.length) more.current.end = true;
    setWires((o) => [...o, ...ws.filter((w) => !o.some((x) => x.id === w.id))]);
    await enrich(ws);
    more.current.busy = false;
  };

  // Headlines (and, in French or Spanish, instruments and term sheets) in the chosen language.
  useEffect(() => {
    const ids = [...new Set([...wires.map((w) => w.id), ...(found ?? []).map((f) => f.w.id)])].filter((id) => !texts[id + ':' + lang]);
    if (!ids.length) return;
    let alive = true;
    fetchDealText(ids, lang).then((m) => {
      if (!alive) return;
      setTexts((o) => { const n = { ...o }; ids.forEach((id) => { n[id + ':' + lang] = m[id] ?? { wire_id: id, title: null }; }); return n; });
    });
    return () => { alive = false; };
  }, [wires, found, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  // Latest news mixes a different post in after every fourth deal (19 Dec 2026): Number of the day, weekly round-ups
  // by BASE standard and nation spotlights. Search results stay deals only.
  // A search shows the landmark deals it names first (19 Dec 2026: "why is there no outcome bond in the deals?"), then
  // the news deals, then Every deal's (a news deal told as a landmark shows once, as the landmark).
  const marks = useMemo(() => (found ? landmarksFor(lms, sp, alts) : []), [found, lms, sp, alts]);
  const news = useMemo(() => {
    const told = new Set(marks.map((l) => l.wire).filter(Boolean));
    return (found ?? []).filter((f) => !told.has(f.w.id));
  }, [found, marks]);
  // Every deal's part of the search, without the deals already shown above as news deals (each deal once)
  const regRows = useMemo(() => {
    if (!reg) return [];
    const shownIds = new Set((found ?? []).map((f) => f.w.id));
    return reg.rows.filter((r) => {
      const wid = (r.d as { wire?: { id?: string } | null }).wire?.id;
      return !same.includes(r.d.id) && !(wid && shownIds.has(wid));
    });
  }, [reg, same, found]);
  const everyN = reg ? Math.max(0, reg.total - same.length) : 0;
  const total = found ? marks.length + news.length + everyN : null;
  // the words of each settled search and what it found, for improving the search
  useEffect(() => {
    if (busy || !found || sp.q.trim().length < 3) return;
    const h = setTimeout(() => logSearch(sp.q, lang, marks.length + news.length, everyN), 2500);
    return () => clearTimeout(h);
  }, [busy, found, everyN, marks, news, sp.q, lang]);
  const rows: Row[] = useMemo(() => {
    if (found) {
      const out: Row[] = [...marks.map((l): Row => ({ key: 'l' + l.key, l })), ...news.map((f): Row => ({ key: 'f' + f.w.id, w: f.w, how: f.how }))];
      if (regRows.length) {
        if (out.length) out.push({ key: 'div-every', div: 'every' });
        regRows.forEach((r) => out.push({ key: 'r' + r.d.id, r }));
      }
      if (!session && (regRows.length || out.length)) out.push({ key: 'div-join', div: 'join' });
      return out;
    }
    const xs = buildExtras(wires, maps);
    // Landmark deals (19 Dec 2026): the instruments that changed development finance (Rhino Bond, M-Akiba, Educate
    // Girls, Ecuador's social bond, Chile's sustainability-linked bond and the rest), one after every sixth deal,
    // starting at a different landmark each day.
    const day = Math.floor(Date.now() / 86400000);
    const ls = lms.length ? [...lms.slice(day % lms.length), ...lms.slice(0, day % lms.length)] : [];
    const out: Row[] = [];
    wires.forEach((w, i) => {
      // a deal opens on a photo only when a library image is its own (one photo, one deal, 20 Dec 2026; dealImages.ts)
      out.push({ key: 'w' + w.id, w, photo: true });
      if (i % 6 === 2 && ls.length) { const l = ls.shift()!; out.push({ key: 'l' + l.key, l }); }
      if ((i + 1) % 4 === 0 && xs.length) { const x = xs.shift()!; out.push({ key: 'x' + x.key, x }); }
    });
    return out;
  }, [wires, found, maps, lms, marks, news, regRows, session]);
  const titleOf = (w: Wire) => texts[w.id + ':' + lang]?.title ?? w.title;

  const likeWire = async (w: Wire) => {
    if (needSignIn(!!session)) return;
    const liked = wl.has(w.id);
    setWl((o) => { const n = new Set(o); liked ? n.delete(w.id) : n.add(w.id); return n; });
    setAct((o) => ({ ...o, [w.id]: { ...(o[w.id] ?? { wire_id: w.id, likes: 0, room_messages: 0, posts: 0 }), likes: Math.max(0, (o[w.id]?.likes ?? 0) + (liked ? -1 : 1)) } }));
    await toggleWireLike(session!.user.id, w.id, liked);
  };
  const top = (
    <View>
      {/* The Deals page opens on her headline for everyone (19 Dec 2026); visitors also get the Join buttons. */}
      <View style={[st.hero, !!session && st.heroMember]}>
        <View style={st.heroTop}>
          {/* the seven stars of the Perfect Nations logo, in their arc */}
          <View style={st.stars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {[9, 11, 13, 16, 13, 11, 9].map((z, i) => (
              <Ionicons key={i} name="star" size={z} color={C.gold} style={{ marginTop: [8, 4, 1, 0, 1, 4, 8][i] }} />
            ))}
          </View>
          <Text style={st.heroH}>{t('Civilization Redefined')}</Text>
          <View style={st.heroRule} />
          <Text style={st.heroH2}>{t('Designing the Prosperity of Nations')}</Text>
        </View>
        {!session ? (
          <>
            <Text style={st.heroL}>{t('Follow nations, comment on every deal, connect with the people behind the deals.')}</Text>
            <View style={st.joinRow}>
              <Btn label={t('Join as a member, free')} onPress={() => router.push('/sign-in')} />
              <Btn kind="gline" label={t('Become a Co-Designer')} onPress={() => router.push('/co-designer')} />
            </View>
            <Text style={st.heroS}>{t('Co-Designers are members approved by Perfect Nations to design deals with each nation. Join free, then ask, saying why you want to co-design.')}</Text>
          </>
        ) : null}
      </View>
      <GoldLine bg={C.earth} style={{ marginTop: -11, marginBottom: -11, zIndex: 2 }} />
      {me?.is_admin && coReq > 0 ? (
        <Pressable onPress={() => router.push('/co-designer')} style={[st.hint, { marginTop: 12, marginBottom: 0 }]} accessibilityLabel="Co-Designer requests">
          <Ionicons name="ribbon-outline" size={22} color={C.depth} />
          <View style={{ flex: 1 }}>
            <Text style={st.hintH}>{`Co-Designer requests \u00b7 ${coReq}`}</Text>
            <Text style={st.hintL}>{coReq === 1 ? 'One member is waiting for your answer. Approve or decline ›' : `${coReq} members are waiting for your answer. Approve or decline ›`}</Text>
          </View>
        </Pressable>
      ) : null}
      {me?.is_admin ? (
        <Pressable onPress={() => router.push('/verify')} style={[st.hint, { marginTop: 12, marginBottom: 0 }]} accessibilityLabel="Deals to check">
          <Ionicons name="shield-checkmark-outline" size={22} color={C.depth} />
          <View style={{ flex: 1 }}>
            <Text style={st.hintH}>{toCheck ? `Deals to check \u00b7 ${toCheck.toLocaleString('en-US')}${toCheck >= 500 ? '+' : ''}` : 'Deals to check'}</Text>
            <Text style={st.hintL}>{toCheck === 0 ? 'Nothing waits for you. The Perfect Nations Auditor keeps reading every deal against its source.' : 'Deals the Perfect Nations Auditor could not fully confirm against their source. Confirm or ask for a fix ›'}</Text>
          </View>
        </Pressable>
      ) : null}
      <View style={st.langs}>
        <Ionicons name="language" size={18} color={C.earth} />
        {LANGS.map((l) => (
          <Pressable key={l.code} onPress={() => setLang(l.code)} style={[st.lang, lang === l.code && st.langOn]} accessibilityLabel={l.label}>
            <Text style={[st.langT, lang === l.code && { color: C.gold }]}>{l.label}</Text>
          </Pressable>
        ))}
      </View>
          <View style={st.modes}>
        <Pressable onPress={() => setMode('news')} style={[st.mode, mode === 'news' && st.modeOn]}>
          {wide ? <Ionicons name="pulse-outline" size={17} color={mode === 'news' ? C.gold : C.earth} /> : null}
          <Text style={[st.modeT, mode === 'news' && { color: C.gold }]}>{t('Latest news')}</Text>
        </Pressable>
        <Pressable onPress={() => { setRegQ(''); setMode('all'); }} style={[st.mode, mode === 'all' && st.modeOn]}>
          {wide ? <Ionicons name="albums-outline" size={17} color={mode === 'all' ? C.gold : C.earth} /> : null}
          <Text style={[st.modeT, mode === 'all' && { color: C.gold }]}>{regN ? t('Every deal · {n}', { n: regN.toLocaleString('en-US') }) : t('Every deal')}</Text>
        </Pressable>
        <Pressable onPress={() => setMode('grants')} style={[st.mode, mode === 'grants' && st.modeOn]}>
          {wide ? <Ionicons name="gift-outline" size={17} color={mode === 'grants' ? C.gold : C.earth} /> : null}
          <Text style={[st.modeT, mode === 'grants' && { color: C.gold }]}>{t('Grants')}</Text>
        </Pressable>
      </View>
          <Text style={st.modeLine}>{mode === 'news' ? t('Deals in detail since March 2026.') : mode === 'grants' ? t('Aid, gifts and relief, kept apart from the deals and never counted as deals. Grants that unlock investment stay in Every deal.') : t('Every deal of 195 nations since 2006: the capital instruments registers, every impact bond, and IFC and DFC investments in private companies.')}</Text>
    </View>
  );
  if (mode === 'grants') return <Register key="grants" header={top} grants />;
  if (mode === 'all') return <Register key={regQ} header={top} q0={regQ} />;
  if (loading) return <Loading />;
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.key}
      contentContainerStyle={{ paddingBottom: 28 }}
      onEndReached={found ? loadMoreReg : loadMore}
      keyboardShouldPersistTaps="handled"
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.earth} />}
      ListHeaderComponent={
        <View>
          {top}
          <SearchPanel sp={sp} setSp={setSp} text={text} setText={setText} signedIn={!!session} topics={topics} reloadTopics={reloadTopics}
            count={total} busy={busy} />
        </View>
      }
      ListEmptyComponent={
        found ? <Empty title={t('No deals match yet')} line={t('Try fewer words or fewer topics, or save this as a topic to hear when a deal arrives.')} /> : <Empty title={t('No deals yet')} />
      }
      renderItem={({ item }) => item.div ? (item.div === 'every' ? (
        <View style={st.div}>
          <Ionicons name="albums-outline" size={15} color={C.goldDeep} />
          <Text style={st.divT}>{t('From Every deal')}</Text>
          <View style={st.divLine} />
        </View>
      ) : (
        <Pressable onPress={() => router.push('/sign-in')} style={[st.hint, { marginTop: 10 }]}>
          <Ionicons name="lock-open-outline" size={22} color={C.depth} />
          <View style={{ flex: 1 }}>
            <Text style={st.hintH}>{t('Join Perfect Nations, free, to see every deal of {n} nations.', { n: 195 })}</Text>
            <Text style={st.hintL}>{t('Join as a member, free')} ›</Text>
          </View>
        </Pressable>
      )) : item.r ? (
        <RegisterCard d={item.r.d} iso2={item.r.d.nation_slug ? maps?.lang.get(item.r.d.nation_slug)?.iso2 : undefined} tag={item.r.how === 'meaning' ? 'Found by meaning' : undefined} />
      ) : item.l ? <LandmarkCard l={item.l} all={lms} maps={maps} /> : item.x ? <ExtraCard x={item.x} maps={maps} titleOf={titleOf} /> : !item.w ? null : (
        <DealCard w={item.w} photo={'photo' in item ? item.photo : undefined} tag={item.how === 'meaning' ? 'Found by meaning' : undefined} note={notes[item.w.id]} text={texts[item.w.id + ':' + lang]} act={act[item.w.id]} talk={talk[item.w.id]} liked={wl.has(item.w.id)} onLike={() => item.w && likeWire(item.w)} byName={maps?.byName} lang={maps?.lang} />
      )}
    />
  );
}

const st = StyleSheet.create({
  hint: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 12, marginTop: 4, marginBottom: 8, padding: 14, borderRadius: 16, backgroundColor: C.gold },
  div: { flexDirection: 'row', alignItems: 'center', gap: 7, marginHorizontal: 14, marginTop: 16, marginBottom: 2 },
  divT: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.2, color: C.goldDeep, textTransform: 'uppercase' },
  divLine: { flex: 1, height: 1, backgroundColor: 'rgba(196,154,44,0.45)' },
  hintH: { fontFamily: F.head, fontSize: 17, color: C.depth },
  hintL: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.depth, marginTop: 2 },
  hero: { backgroundColor: C.earth, padding: 18, paddingBottom: 20 },
  heroMember: { paddingTop: 12, paddingBottom: 18 },
  heroTop: { alignItems: 'center' },
  stars: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, height: 20, marginBottom: 4 },
  heroH: { fontFamily: F.head, fontSize: 32, lineHeight: 35, color: C.ivory, textAlign: 'center', letterSpacing: 0.4 },
  heroRule: { width: 56, height: 1.5, backgroundColor: 'rgba(227,194,88,0.7)', marginVertical: 7 },
  heroH2: { fontFamily: F.head, fontSize: 14, lineHeight: 18, color: 'rgba(244,236,216,0.88)', textAlign: 'center', letterSpacing: 2.2, textTransform: 'uppercase' },
  heroL: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: 'rgba(244,236,216,0.86)', marginTop: 8 },
  compose: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', margin: 12, marginBottom: 0, padding: 14, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold },
  composeT: { fontFamily: F.bodyMed, fontSize: 15.5, color: C.muted, flex: 1 },
  modes: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingTop: 12 },
  mode: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 42, borderRadius: 21, borderWidth: 1.5, borderColor: C.earth, backgroundColor: C.paper },
  modeOn: { backgroundColor: C.earth },
  modeT: { fontFamily: F.head, fontSize: 15.5, letterSpacing: 0.4, color: C.earth, textAlign: 'center' },
  joinRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  heroS: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: 'rgba(244,236,216,0.82)', marginTop: 10, maxWidth: 560 },
  modeLine: { fontFamily: F.bodyMed, fontSize: 13.5, lineHeight: 18, color: C.muted, paddingHorizontal: 14, paddingTop: 8 },
  seg: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 12 },
  segB: { paddingHorizontal: 14, minHeight: 34, borderRadius: 17, borderWidth: 1, borderColor: C.line, justifyContent: 'center', backgroundColor: C.paper },
  segOn: { backgroundColor: C.earth, borderColor: C.earth },
  segT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  segTOn: { color: C.gold },
  stds: { gap: 6, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 2 },
  all: { paddingHorizontal: 12, minHeight: 28, borderRadius: 14, borderWidth: 1, borderColor: C.earth, justifyContent: 'center', backgroundColor: C.paper },
  allOn: { backgroundColor: C.earth },
  base: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.4, color: C.goldDeep, alignSelf: 'center', marginLeft: 4 },
  allT: { fontFamily: F.bodySemi, fontSize: 13, color: C.earth },
  langs: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingTop: 12 },
  lang: { paddingHorizontal: 12, minHeight: 30, borderRadius: 15, borderWidth: 1, borderColor: C.earth, justifyContent: 'center', backgroundColor: C.paper },
  langOn: { backgroundColor: C.earth },
  langT: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.earth },
  dot: { position: 'absolute', top: -5, right: -8, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotT: { fontFamily: F.head, fontSize: 11, color: C.depth },
});
