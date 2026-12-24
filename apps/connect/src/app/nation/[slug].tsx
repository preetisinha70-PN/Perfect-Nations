// A nation's page, in the nation's own language (with English one tap away): its deals, its news, its community.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { C, F, dayText } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { type DealText, fetchDealText, fetchPosts, fetchWire, nations, pageLangs, translateTexts } from '../../lib/data';
import { needSignIn } from '../../lib/actions';
import type { Nation, NationLanguage, Post, Wire } from '../../lib/types';
import { DealCard } from '../../components/DealCard';
import { PostCard } from '../../components/PostCard';
import { QUIZ_WORDS } from '../../components/Quiz';
import { isQuizAbout, NationQuestion } from '../../components/NationQuestions';
import { useLang } from '../../lib/lang';
import { Btn, Chip, Flag, Kicker, Loading } from '../../components/ui';
import { fetchEvents, phase, type EventCardData } from '../../lib/events';
import { EventCard } from '../../components/EventBits';

type News = { id: string; published_on: string; title: string; source: string; url: string };
const LABELS = ['Follow', 'Following', 'followers', 'Latest deals', 'In the news', 'From the community', 'Write a post about', 'Open the blueprint',
  'Furthest from reach', 'Coming up', 'No deals on the wire for this nation yet.', 'No posts yet. Start the conversation.', 'Deal room', 'Every deal', 'follower', 'More languages', ...QUIZ_WORDS];
// A nation with more national languages than this keeps the others behind "More languages" (24 Dec 2026).
const SHOWN = 4;

export default function NationPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const nav = useNavigation();
  const { session, me } = useAuth();
  const { lang: ui } = useLang();
  const [n, setN] = useState<Nation | null>(null);
  const [l, setL] = useState<NationLanguage | null>(null);
  const [wires, setWires] = useState<Wire[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [followers, setFollowers] = useState(0);
  const [on, setOn] = useState(false);
  const [pick, setPick] = useState<string | null>(null); // the language chosen; null: the one the page opens in
  const [allLangs, setAllLangs] = useState(false);
  const [heads, setHeads] = useState<{ lang: string; by: Record<string, DealText> }>({ lang: '', by: {} });
  const [tr, setTr] = useState<Map<string, string>>(new Map());
  const [trNote, setTrNote] = useState('');
  const [maps, setMaps] = useState<Awaited<ReturnType<typeof nations>> | null>(null);
  const [events, setEvents] = useState<EventCardData[]>([]);

  const load = useCallback(async () => {
    const all = await nations();
    setMaps(all);
    const nat = all.bySlug.get(slug) ?? null;
    setN(nat);
    setL(all.lang.get(slug) ?? null);
    setPick(null);
    setAllLangs(false);
    if (!nat) return;
    nav.setOptions({ title: nat.name });
    const [ws, nw, ps] = await Promise.all([
      fetchWire(0, 12, nat.name),
      supabase.from('newswire_trusted').select('id, published_on, title, source, url').eq('nation_slug', slug).order('published_on', { ascending: false }).limit(8),
      session ? fetchPosts({ nation: slug, size: 20 }) : Promise.resolve([] as Post[]),
    ]);
    setWires(ws);
    setNews((nw.data as News[]) ?? []);
    fetchEvents(session?.user.id, { nation: slug, limit: 20 }).then((ev) => setEvents(ev.filter((e) => e.status !== 'draft' && phase(e) !== 'past'))).catch(() => setEvents([]));
    setPosts(ps);
    if (session) {
      const [{ data: a }, { data: f }] = await Promise.all([
        supabase.from('nation_activity').select('followers').eq('nation_slug', slug).maybeSingle(),
        supabase.from('nation_follows').select('nation_slug').eq('member_id', session.user.id).eq('nation_slug', slug),
      ]);
      setFollowers((a as { followers: number } | null)?.followers ?? 0);
      setOn(!!f?.length);
    }
  }, [slug, session, nav]);
  useEffect(() => { load(); }, [load]);

  const langs = useMemo(() => pageLangs(l), [l]);
  const cur = pick ?? l?.lang ?? 'en';
  const now = langs.find((x) => x.lang === cur);
  const local = !!now;
  // Headlines come in English, French or Spanish from the deal texts, whatever language they were published in
  // (24 Dec 2026: a French headline showed on Belgium's page with English chosen). The translator does the others.
  const headLang = cur === 'fr' || cur === 'es' ? cur : 'en';
  useEffect(() => {
    if (!wires.length) return;
    let alive = true;
    fetchDealText(wires.map((w) => w.id), headLang).then((by) => { if (alive) setHeads({ lang: headLang, by }); }).catch(() => { if (alive) setHeads({ lang: headLang, by: {} }); });
    return () => { alive = false; };
  }, [wires, headLang]);
  const headOf = useCallback((w: Wire) => (heads.lang === headLang ? heads.by[w.id]?.title : null) ?? w.title, [heads, headLang]);
  const texts = useMemo(() => {
    if (!n) return [] as string[];
    return [...LABELS, n.name, n.gap_text ?? '', ...(headLang === 'en' && heads.lang === 'en' ? wires.map(headOf) : []), ...wires.map((w) => w.deal_type), ...news.map((x) => x.title),
      ...posts.filter((p) => p.lang !== cur && p.featured !== 'question_of_day').map((p) => p.body), ...posts.filter((p) => isQuizAbout(p, slug)).flatMap((p) => (p.pictures ?? []).map((a) => a.name))].filter(Boolean);
  }, [n, wires, news, posts, cur, slug, headLang, heads, headOf]);

  useEffect(() => {
    if (!now || !texts.length) return;
    let alive = true;
    translateTexts(now.lang, texts).then(({ out, available }) => {
      if (!alive) return;
      const m = new Map<string, string>();
      texts.forEach((t, i) => m.set(t, out[i] ?? t));
      setTr(m);
      setTrNote(available ? '' : `${now.native}: ${session ? 'translation starts once the translator is switched on' : 'sign in to read this page in ' + now.en}.`);
    });
    return () => { alive = false; };
  }, [texts, now, session]);

  const t = (s: string) => (local ? tr.get(s) ?? s : s);
  if (!n) return <Loading />;
  // Tell me about my nation's asset has its own place near the top. The Question of the Day stays in the Community.
  const said = (p: Post) => (local && p.lang !== cur ? { ...p, body: t(p.body), body_en: null, lang: null } : p);
  const gone = (id: string) => setPosts((o) => o.filter((x) => x.id !== id));
  const questions = posts.filter((p) => isQuizAbout(p, slug));
  const others = posts.filter((p) => !isQuizAbout(p, slug) && p.featured !== 'question_of_day');

  const choose = (lang: string) => { if (lang !== cur) { setTr(new Map()); setTrNote(''); setPick(lang); } };
  const toggle = async () => {
    if (needSignIn(!!session)) return;
    setOn(!on);
    setFollowers((x) => Math.max(0, x + (on ? -1 : 1)));
    if (on) await supabase.from('nation_follows').delete().eq('member_id', session!.user.id).eq('nation_slug', slug);
    else await supabase.from('nation_follows').insert({ member_id: session!.user.id, nation_slug: slug });
  };

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={st.hero}>
        <Flag iso2={l?.iso2} size={64} />
        <Text style={st.name}>{t(n.name)}</Text>
        {local && t(n.name) !== n.name ? <Text style={st.sub}>{n.name}</Text> : null}
        <View style={st.row}>
          <Btn small kind={on ? 'earth' : 'gold'} label={t(on ? 'Following' : 'Follow')} onPress={toggle} />
          {session ? <Text style={st.count}>{followers} {t(followers === 1 ? 'follower' : 'followers')}</Text> : null}
        </View>
        {langs.length ? (
          <View style={st.langs}>
            {langs.filter((x, i) => allLangs || i < SHOWN || x.lang === cur).map((x) => (
              <Chip key={x.lang} label={x.label} tone={x.lang === cur ? 'solid' : 'line'} onPress={() => choose(x.lang)} />
            ))}
            <Chip label="English" tone={!local ? 'solid' : 'line'} onPress={() => choose('en')} />
            {langs.length > SHOWN && !allLangs ? <Chip label={t('More languages')} onPress={() => setAllLangs(true)} /> : null}
          </View>
        ) : null}
        {local && trNote ? <Text style={st.trNote}>{trNote}</Text> : null}
      </View>

      {n.gap_text ? (
        <View style={st.gap}>
          <Kicker>{t('Furthest from reach')}{n.weakest_standard ? ` · ${n.weakest_standard}` : ''}</Kicker>
          {n.gap ? <Text style={st.gapV}>{n.gap}</Text> : null}
          <Text style={st.gapT}>{t(n.gap_text)}</Text>
        </View>
      ) : null}
      <View style={[st.row, { marginHorizontal: 12, flexWrap: 'wrap' }]}>
        {n.url ? <Btn small label={t('Open the blueprint')} onPress={() => router.push(`/blueprint/${slug}`)} /> : null}
        <Btn small kind="line" label={t('Every deal')} onPress={() => router.push({ pathname: '/register', params: { nation: slug, name: n.name } })} />
        <Btn small kind="line" label={`Perfect ${n.name} Design Studio`} onPress={() => router.push(`/dataroom/${slug}`)} />
      </View>

      {events.length ? (
        <>
          <Text style={st.h}>{t('Coming up')}</Text>
          <View style={{ marginHorizontal: 12, marginTop: 6, gap: 10 }}>{events.map((e) => <EventCard key={e.id} e={e} maps={maps} />)}</View>
        </>
      ) : null}

      {questions.length ? <Text style={st.h}>{t('Tell me about my nation\u2019s asset')}</Text> : null}
      {questions.map((p) => <NationQuestion key={p.id} p={{ ...said(p), pictures: p.pictures?.map((a) => ({ ...a, name: t(a.name), nation: t(a.nation) })) }} bySlug={maps?.bySlug} onGone={() => gone(p.id)}
        local={now ? { lang: now.lang, t } : undefined} />)}

      <Text style={st.h}>{t('Latest deals')}</Text>
      {wires.length ? wires.map((w) => (
        <DealCard key={w.id} w={w} compact byName={maps?.byName} lang={maps?.lang} title={headLang === 'en' ? t(headOf(w)) : headOf(w)} />
      )) : <Text style={st.none}>{t('No deals on the wire for this nation yet.')}</Text>}

      {news.length ? <Text style={st.h}>{t('In the news')}</Text> : null}
      {news.map((x) => (
        <Pressable key={x.id} style={st.news} onPress={() => WebBrowser.openBrowserAsync(x.url)}>
          <Text style={st.newsT}>{t(x.title)}</Text>
          <Text style={st.newsS}>{x.source} {'·'} {dayText(x.published_on, ui)}</Text>
        </Pressable>
      ))}

      <Text style={st.h}>{t('From the community')}</Text>
      {session ? <Btn small kind="line" label={`${t('Write a post about')} ${t(n.name)}`} onPress={() => router.push(`/compose?nation=${slug}`)} style={{ marginHorizontal: 12, alignSelf: 'flex-start' }} />
        : <Btn small label="Sign in" onPress={() => router.push('/sign-in')} style={{ marginHorizontal: 12, alignSelf: 'flex-start' }} />}
      {others.length ? others.map((p) => (
        <PostCard key={p.id} p={said(p)} meId={session?.user.id} isAdmin={me?.is_admin} bySlug={maps?.bySlug} onGone={() => gone(p.id)} />
      )) : <Text style={st.none}>{t('No posts yet. Start the conversation.')}</Text>}

      {n.url ? <Btn label={t('Open the blueprint')} onPress={() => router.push(`/blueprint/${slug}`)} style={{ margin: 16 }} /> : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, alignItems: 'center', padding: 20, gap: 6 },
  name: { fontFamily: F.head, fontSize: 34, color: C.ivory, textAlign: 'center', marginTop: 6 },
  sub: { fontFamily: F.bodyMed, fontSize: 14, color: 'rgba(244,236,216,0.75)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  count: { fontFamily: F.bodySemi, fontSize: 14, color: C.gold },
  langs: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 10 },
  trNote: { fontFamily: F.body, fontSize: 12.5, color: 'rgba(244,236,216,0.75)', textAlign: 'center', marginTop: 4 },
  gap: { margin: 12, padding: 14, borderRadius: 14, backgroundColor: C.paper, borderLeftWidth: 4, borderColor: C.terracotta, gap: 4 },
  gapV: { fontFamily: F.head, fontSize: 30, lineHeight: 32, color: C.terracotta },
  gapT: { fontFamily: F.bodyMed, fontSize: 15.5, lineHeight: 21, color: C.ink },
  h: { fontFamily: F.head, fontSize: 24, color: C.earth, marginHorizontal: 14, marginTop: 22, marginBottom: 4 },
  none: { fontFamily: F.body, fontSize: 14.5, color: C.muted, marginHorizontal: 14, marginTop: 8 },
  news: { marginHorizontal: 12, marginTop: 8, padding: 12, borderRadius: 12, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  newsT: { fontFamily: F.bodySemi, fontSize: 15.5, lineHeight: 20, color: C.earth },
  newsS: { fontFamily: F.body, fontSize: 12.5, color: C.muted, marginTop: 4 },
});
