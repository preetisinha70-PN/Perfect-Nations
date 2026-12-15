// Deals: the home feed. New development finance deals from the Capital Wire, and what members post about them.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { EMPTY_SEARCH, fetchActivity, fetchMyPostLikes, fetchMyWireLikes, fetchNotes, fetchPosts, fetchTopics, fetchWire, nations, POST_SELECT, searchActive, searchDeals } from '../../lib/data';
import type { Found, SearchParams, Topic } from '../../lib/data';
import { needSignIn, togglePostLike, toggleWireLike } from '../../lib/actions';
import type { Nation, NationLanguage, NoteLite, Post, Wire, WireActivity } from '../../lib/types';
import { DealCard } from '../../components/DealCard';
import { PostCard } from '../../components/PostCard';
import { Btn, Empty, Loading } from '../../components/ui';
import { SearchPanel } from '../../components/SearchPanel';

type Row = { key: string; t: number; w?: Wire; p?: Post; how?: string };
const VIEWS = ['For you', 'Deals', 'People'] as const;

export default function Feed() {
  const { session, me } = useAuth();
  const nav = useNavigation();
  const [view, setView] = useState<(typeof VIEWS)[number]>('For you');
  const [wires, setWires] = useState<Wire[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [act, setAct] = useState<Record<string, WireActivity>>({});
  const [notes, setNotes] = useState<Record<string, NoteLite>>({});
  const [sp, setSp] = useState<SearchParams>(EMPTY_SEARCH);
  const [text, setText] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  const [meaning, setMeaning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);
  const ticket = useRef(0);
  const [wl, setWl] = useState<Set<string>>(new Set());
  const [pl, setPl] = useState<Set<string>>(new Set());
  const [maps, setMaps] = useState<{ byName: Map<string, Nation>; bySlug: Map<string, Nation>; lang: Map<string, NationLanguage> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unread, setUnread] = useState(0);
  const more = useRef({ busy: false, end: false });

  const enrich = useCallback(async (ws: Wire[], ps: Post[]) => {
    fetchNotes(ws.map((w) => w.id)).then((n) => setNotes((o) => ({ ...o, ...n })));
    if (!session) return;
    const ids = ws.map((w) => w.id);
    const [a, l, p] = await Promise.all([fetchActivity(ids), fetchMyWireLikes(session.user.id, ids), fetchMyPostLikes(session.user.id, ps.map((x) => x.id))]);
    setAct((o) => ({ ...o, ...a }));
    setWl((o) => new Set([...o, ...l]));
    setPl((o) => new Set([...o, ...p]));
  }, [session]);

  const load = useCallback(async () => {
    const [ws, ps, n] = await Promise.all([fetchWire(0, 20), session ? fetchPosts({ size: 20 }) : Promise.resolve([] as Post[]), nations()]);
    setMaps(n);
    setWires(ws);
    setPosts(ps);
    more.current = { busy: false, end: false };
    await enrich(ws, ps);
    if (session) {
      const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null);
      setUnread(count ?? 0);
    }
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

  // Words and topic buttons answer at once; deals found by meaning follow a moment later.
  useEffect(() => {
    const my = ++ticket.current;
    if (!searchActive(sp)) { setFound(null); setMeaning(false); setBusy(false); return; }
    setBusy(true);
    (async () => {
      const quick = await searchDeals(sp, false);
      if (my !== ticket.current) return;
      setFound(quick.found);
      setMeaning(false);
      enrich(quick.found.map((f) => f.w), []);
      if (sp.q.trim().length >= 3) {
        const deep = await searchDeals(sp, true);
        if (my !== ticket.current) return;
        if (deep.meaning) { setFound(deep.found); setMeaning(true); enrich(deep.found.map((f) => f.w), []); }
      }
      if (my === ticket.current) setBusy(false);
    })();
  }, [sp, enrich]);

  useEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <Pressable onPress={() => (session ? router.push('/notifications') : router.push('/sign-in'))} style={{ marginRight: 16 }} hitSlop={10}>
          <Ionicons name="notifications-outline" size={23} color={C.ivory} />
          {unread ? <View style={st.dot}><Text style={st.dotT}>{unread > 9 ? '9+' : unread}</Text></View> : null}
        </Pressable>
      ),
    });
  }, [nav, session, unread]);

  useEffect(() => {
    if (!session) return;
    const ch = supabase.channel(`feed-posts-${Math.random().toString(36).slice(2, 10)}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, async (pl) => {
      const id = (pl.new as { id: string }).id;
      const { data } = await supabase.from('posts').select(POST_SELECT).eq('id', id).eq('is_hidden', false).maybeSingle();
      if (data) setPosts((o) => (o.some((x) => x.id === id) ? o : [data as unknown as Post, ...o]));
    }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [session]);

  const loadMore = async () => {
    if (more.current.busy || more.current.end) return;
    more.current.busy = true;
    const lastPost = posts[posts.length - 1];
    const [ws, ps] = await Promise.all([
      view === 'People' ? Promise.resolve([] as Wire[]) : fetchWire(wires.length, 20),
      session && view !== 'Deals' && lastPost ? fetchPosts({ before: lastPost.created_at, size: 20 }) : Promise.resolve([] as Post[]),
    ]);
    if (!ws.length && !ps.length) more.current.end = true;
    setWires((o) => [...o, ...ws.filter((w) => !o.some((x) => x.id === w.id))]);
    setPosts((o) => [...o, ...ps.filter((p) => !o.some((x) => x.id === p.id))]);
    await enrich(ws, ps);
    more.current.busy = false;
  };

  const rows: Row[] = useMemo(() => {
    const r: Row[] = [];
    if (found) return found.map((f, i) => ({ key: 'f' + f.w.id, t: -i, w: f.w, how: f.how }));
    if (view !== 'People') wires.forEach((w) => r.push({ key: 'w' + w.id, t: new Date(w.published_on + 'T12:00:00Z').getTime(), w }));
    if (view !== 'Deals') posts.forEach((p) => r.push({ key: 'p' + p.id, t: new Date(p.created_at).getTime(), p }));
    return r.sort((a, b) => b.t - a.t);
  }, [view, wires, posts, found]);

  const likeWire = async (w: Wire) => {
    if (needSignIn(!!session)) return;
    const liked = wl.has(w.id);
    setWl((o) => { const n = new Set(o); liked ? n.delete(w.id) : n.add(w.id); return n; });
    setAct((o) => ({ ...o, [w.id]: { ...(o[w.id] ?? { wire_id: w.id, likes: 0, room_messages: 0, posts: 0 }), likes: Math.max(0, (o[w.id]?.likes ?? 0) + (liked ? -1 : 1)) } }));
    await toggleWireLike(session!.user.id, w.id, liked);
  };
  const likePost = async (p: Post) => {
    if (needSignIn(!!session)) return;
    const liked = pl.has(p.id);
    setPl((o) => { const n = new Set(o); liked ? n.delete(p.id) : n.add(p.id); return n; });
    setPosts((o) => o.map((x) => (x.id === p.id ? { ...x, likes: [{ count: Math.max(0, (x.likes?.[0]?.count ?? 0) + (liked ? -1 : 1)) }] } : x)));
    await togglePostLike(session!.user.id, p.id, liked);
  };

  if (loading) return <Loading />;
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.key}
      contentContainerStyle={{ paddingBottom: 28 }}
      onEndReached={found ? undefined : loadMore}
      keyboardShouldPersistTaps="handled"
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={C.earth} />}
      ListHeaderComponent={
        <View>
          {!session ? (
            <View style={st.hero}>
              <Text style={st.heroK}>The deal flow of development finance</Text>
              <Text style={st.heroH}>Every new deal for the nations, and the people who make them.</Text>
              <Text style={st.heroL}>Follow nations, talk in each deal room, connect with the people behind the deals.</Text>
              <Btn label="Join Perfect Nations" onPress={() => router.push('/sign-in')} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
            </View>
          ) : (
            <Pressable style={st.compose} onPress={() => router.push('/compose')}>
              <Text style={st.composeT}>What are you discussing today, {me?.display_name?.split(' ')[0] ?? 'friend'}?</Text>
              <Ionicons name="create-outline" size={20} color={C.goldDeep} />
            </Pressable>
          )}
          <SearchPanel sp={sp} setSp={setSp} text={text} setText={setText} signedIn={!!session} topics={topics} reloadTopics={reloadTopics}
            count={found ? found.length : null} meaning={meaning} busy={busy} />
          {!found ? (
            <View style={st.seg}>
              {VIEWS.map((v) => (
                <Pressable key={v} onPress={() => setView(v)} style={[st.segB, view === v && st.segOn]}>
                  <Text style={[st.segT, view === v && st.segTOn]}>{v}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        view === 'People' ? (
          <Empty title="No posts yet" line={session ? 'Be the first: share a deal, a question or a lesson from the field.' : 'Sign in to see what members are saying.'}
            action={<Btn label={session ? 'Write a post' : 'Sign in'} onPress={() => router.push(session ? '/compose' : '/sign-in')} />} />
        ) : found ? <Empty title="No deals match yet" line="Try fewer words or fewer topics, or save this as a topic to hear when a deal arrives." /> : <Empty title="No deals yet" />
      }
      renderItem={({ item }) =>
        item.w ? (
          <DealCard w={item.w} tag={item.how === 'meaning' ? 'Found by meaning' : undefined} note={notes[item.w.id]} act={act[item.w.id]} liked={wl.has(item.w.id)} onLike={() => likeWire(item.w!)} byName={maps?.byName} lang={maps?.lang} />
        ) : (
          <PostCard p={item.p!} meId={session?.user.id} isAdmin={me?.is_admin} liked={pl.has(item.p!.id)} onLike={() => likePost(item.p!)} bySlug={maps?.bySlug}
            onGone={() => setPosts((o) => o.filter((x) => x.id !== item.p!.id))} />
        )
      }
    />
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, padding: 18, paddingBottom: 20 },
  heroK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.6, textTransform: 'uppercase', color: C.gold },
  heroH: { fontFamily: F.head, fontSize: 30, lineHeight: 32, color: C.ivory, marginTop: 6 },
  heroL: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: 'rgba(244,236,216,0.86)', marginTop: 8 },
  compose: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', margin: 12, marginBottom: 0, padding: 14, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold },
  composeT: { fontFamily: F.bodyMed, fontSize: 15.5, color: C.muted, flex: 1 },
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
  dot: { position: 'absolute', top: -5, right: -8, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotT: { fontFamily: F.head, fontSize: 11, color: C.depth },
});
