// Community: what members share, in words and photos, the questions they ask and the polls they start. The Question
// of the Day leads. Everyone, or only your connections. New posts arrive live.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, dayText, tint } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { fetchMyPostLikes, fetchPosts, fetchQuestionOfDay, fetchStories, nations, POST_SELECT, withExtras } from '../../lib/data';
import type { StoryGroup } from '../../lib/data';
import { StoriesRow } from '../../components/Stories';
import { PeopleStrip } from '../../components/PeopleStrip';
import { myConnections } from '../../lib/people';
import { togglePostLike } from '../../lib/actions';
import type { Nation, Post } from '../../lib/types';
import { PostCard } from '../../components/PostCard';
import { assetPhotos, PostPhotos, visiblePhotos } from '../../components/Photos';
import { Avatar, Btn, Empty, Loading } from '../../components/ui';
import { fetchNextEvent, type EventCardData } from '../../lib/events';
import { NextEvent } from '../../components/EventBits';

const VIEWS = ['Everyone', 'My connections', 'Co-Designers'] as const;

export default function Community() {
  const { session, me } = useAuth();
  const [view, setView] = useState<(typeof VIEWS)[number]>('Everyone');
  const [posts, setPosts] = useState<Post[]>([]);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [bySlug, setBySlug] = useState<Map<string, Nation> | undefined>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [qotd, setQotd] = useState<Post | null>(null);
  const [nextEv, setNextEv] = useState<EventCardData | null>(null);
  const loadStories = useCallback(async () => { if (session) setStories(await fetchStories(session.user.id)); }, [session]);
  const circle = useRef<string[] | null>(null);
  const more = useRef({ busy: false, end: false });

  const authors = useCallback(async () => {
    if (view === 'Everyone' || view === 'Co-Designers' || !session) return undefined;
    if (!circle.current) circle.current = (await myConnections(session.user.id)).filter((c) => c.status === 'accepted').map((c) => c.other.id);
    return circle.current;
  }, [view, session]);

  // A post shows when it has words, or at least one photo the reader may see.
  const shown = useCallback((ps: Post[]) => ps.filter((p) => p.body || p.repost_of || visiblePhotos(p.photos, p.author_id === session?.user.id).length), [session]);

  const load = useCallback(async () => {
    if (!session) { setLoading(false); return; }
    const [ps, n, q, ev] = await Promise.all([fetchPosts({ size: 20, authors: await authors(), audience: view === 'Co-Designers' ? 'co_designers' : 'all' }), nations(), fetchQuestionOfDay(),
      fetchNextEvent(session.user.id).catch(() => null)]);
    setBySlug(n.bySlug);
    setQotd(q);
    setNextEv(ev);
    setPosts(ps);
    more.current = { busy: false, end: false };
    setLiked(await fetchMyPostLikes(session.user.id, ps.map((p) => p.id)));
    setLoading(false);
    loadStories();
  }, [session, authors, loadStories, view]);
  useEffect(() => { setLoading(true); load(); }, [load]);
  // Coming back to the tab (after posting, or from another screen) reads the feed and the Question of the Day again,
  // quietly. Preeti Sinha, 17 Dec 2026, 5.55 pm: "I posed the question, but I don't see it in the community feed."
  const focused = useRef(false);
  const latest = useRef(load);
  latest.current = load;
  useFocusEffect(useCallback(() => {
    if (focused.current) latest.current();
    focused.current = true;
  }, []));

  useEffect(() => {
    if (!session) return;
    const add = async (id: string) => {
      const { data } = await supabase.from('posts').select(POST_SELECT).eq('id', id).eq('is_hidden', false).maybeSingle();
      if (!data) return;
      const p = (await withExtras([data as unknown as Post]))[0];
      if (p.featured === 'question_of_day') { setQotd(p); return; }
      if (p.wire_id || p.deal_id) return; // comments on deals stay under their deals (20 Dec 2026)
      if (circle.current && view !== 'Everyone' && !circle.current.includes(p.author_id) && p.author_id !== session.user.id) return;
      setPosts((o) => (o.some((x) => x.id === p.id) ? o.map((x) => (x.id === p.id ? p : x)) : [p, ...o]));
    };
    const ch = supabase.channel(`community-${Math.random().toString(36).slice(2, 10)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, (pl) => add((pl.new as { id: string }).id))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'post_photos' }, (pl) => add((pl.new as { post_id: string }).post_id))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, () => loadStories())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [session, view, loadStories]);

  const loadMore = async () => {
    if (!session || more.current.busy || more.current.end || !posts.length) return;
    more.current.busy = true;
    const ps = await fetchPosts({ before: posts[posts.length - 1].created_at, size: 20, authors: await authors(), audience: view === 'Co-Designers' ? 'co_designers' : 'all' });
    if (!ps.length) more.current.end = true;
    setPosts((o) => [...o, ...ps.filter((p) => !o.some((x) => x.id === p.id))]);
    const l = await fetchMyPostLikes(session.user.id, ps.map((p) => p.id));
    setLiked((o) => new Set([...o, ...l]));
    more.current.busy = false;
  };

  const like = async (p: Post) => {
    if (!session) return;
    const was = liked.has(p.id);
    setLiked((o) => { const n = new Set(o); was ? n.delete(p.id) : n.add(p.id); return n; });
    setPosts((o) => o.map((x) => (x.id === p.id ? { ...x, likes: [{ count: Math.max(0, (x.likes?.[0]?.count ?? 0) + (was ? -1 : 1)) }] } : x)));
    await togglePostLike(session.user.id, p.id, was);
  };

  if (!session) {
    return (
      <View style={{ flex: 1 }}>
        <View style={st.hero}>
          <Text style={st.heroK}>The Perfect Nations Design Studio</Text>
          <Text style={st.heroH}>Updates, photos and lessons from the people who finance development.</Text>
          <Text style={st.heroL}>Members share what they see in the field, from new schools and clinics to the deals that build them.</Text>
          <Btn label="Join Perfect Nations" onPress={() => router.push('/sign-in')} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
        </View>
      </View>
    );
  }
  if (loading) return <Loading />;
  const data = shown(posts).filter((p) => p.id !== qotd?.id || view !== 'Everyone');
  return (
    <FlatList
      data={data}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ paddingBottom: 28 }}
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); circle.current = null; await load(); setRefreshing(false); }} tintColor={C.earth} />}
      ListHeaderComponent={
        <View>
          <StoriesRow groups={stories} me={me} meId={session.user.id} onChanged={loadStories} />
          <View style={st.share}>
            <Avatar m={me} size={40} />
            <Pressable style={st.shareBox} onPress={() => router.push('/compose')}>
              <Text style={st.shareT}>Share an update, {me?.display_name?.split(' ')[0] ?? 'friend'}</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/compose?photos=1')} hitSlop={8} style={st.photoBtn} accessibilityLabel="Share photos">
              <Ionicons name="images" size={22} color={C.depth} />
            </Pressable>
          </View>
          <View style={st.quick}>
            <Pressable style={st.qb} onPress={() => router.push('/compose?kind=question')}>
              <Ionicons name="help-circle" size={19} color={C.goldDeep} />
              <Text style={st.qbT}>Ask a question</Text>
            </Pressable>
            <Pressable style={st.qb} onPress={() => router.push('/compose?kind=poll')}>
              <Ionicons name="stats-chart" size={17} color={C.goldDeep} />
              <Text style={st.qbT}>Start a poll</Text>
            </Pressable>
            <Pressable style={st.qb} onPress={() => router.push('/saved')}>
              <Ionicons name="bookmark" size={17} color={C.goldDeep} />
              <Text style={st.qbT}>Saved</Text>
            </Pressable>
          </View>
          {view === 'Everyone' && nextEv ? <NextEvent e={nextEv} /> : null}
          {view === 'Everyone' && qotd ? <QuestionOfDay q={qotd} /> : null}
          {view === 'Everyone' && !qotd && me?.is_admin ? (
            <Pressable style={st.choose} onPress={() => router.push('/daily-question')}>
              <Ionicons name="sunny-outline" size={18} color={C.terracotta} />
              <Text style={st.chooseT}>Choose today’s Question of the Day ›</Text>
            </Pressable>
          ) : null}
          <PeopleStrip />
          <View style={st.seg}>
            {VIEWS.filter((v) => v !== 'Co-Designers' || me?.is_co_designer || me?.is_admin).map((v) => (
              <Pressable key={v} onPress={() => { circle.current = null; setView(v); }} style={[st.segB, view === v && st.segOn]}>
                <Text style={[st.segT, view === v && st.segTOn]}>{v}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={
        <Empty title={view === 'Everyone' ? 'No posts yet' : 'Nothing from your connections yet'}
          line={view === 'Everyone' ? 'Be the first: share an update or a photo from the field.' : 'Connect with members to see their updates here.'}
          action={<Btn label="Share an update" onPress={() => router.push('/compose')} />} />
      }
      renderItem={({ item }) => (
        <PostCard p={item} meId={session.user.id} isAdmin={me?.is_admin} liked={liked.has(item.id)} onLike={() => like(item)} bySlug={bySlug}
          onGone={() => setPosts((o) => o.filter((x) => x.id !== item.id))} />
      )}
    />
  );
}

// The Question of the Day, chosen by the Steward-General: the day's question, how many have answered, and Answer.
function QuestionOfDay({ q }: { q: Post }) {
  const answers = q.comments?.[0]?.count ?? 0;
  return (
    <Pressable style={st.q} onPress={() => router.push(`/post/${q.id}`)} accessibilityRole="button">
      <View style={st.qHead}>
        <Ionicons name="sunny" size={16} color={C.gold} />
        <Text style={st.qK}>Question of the Day · {dayText(q.featured_on)}</Text>
      </View>
      {q.pictures?.length ? <PostPhotos photos={assetPhotos(q.pictures)} /> : null}
      <Text style={st.qT}>{q.body_en && q.lang && q.lang !== 'en' ? q.body_en : q.body}</Text>
      <View style={st.qFoot}>
        <Text style={st.qN}>{answers ? `${answers} ${answers === 1 ? 'answer' : 'answers'} so far` : 'Be the first to answer'}</Text>
        <View style={st.qBtn}><Text style={st.qBtnT}>Answer</Text></View>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  quick: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 10 },
  qb: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, borderRadius: 19, borderWidth: 1, borderColor: tint(C.gold, 0.8), backgroundColor: C.paper },
  qbT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  q: { margin: 12, marginBottom: 0, padding: 16, borderRadius: 20, backgroundColor: C.earth, borderWidth: 2, borderColor: C.gold },
  qHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.5, textTransform: 'uppercase', color: C.gold },
  qT: { fontFamily: F.head, fontSize: 25, lineHeight: 28, color: C.ivory, marginTop: 8 },
  qFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  qN: { fontFamily: F.bodyMed, fontSize: 14, color: 'rgba(244,236,216,0.82)' },
  qBtn: { paddingHorizontal: 18, minHeight: 36, borderRadius: 18, backgroundColor: C.gold, justifyContent: 'center' },
  qBtnT: { fontFamily: F.head, fontSize: 15, letterSpacing: 0.6, textTransform: 'uppercase', color: C.depth },
  choose: { flexDirection: 'row', alignItems: 'center', gap: 8, margin: 12, marginBottom: 0, padding: 12, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: C.terracotta, backgroundColor: C.paper },
  chooseT: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.terracotta },
  hero: { backgroundColor: C.earth, padding: 18, paddingBottom: 22 },
  heroK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.6, textTransform: 'uppercase', color: C.gold },
  heroH: { fontFamily: F.head, fontSize: 29, lineHeight: 31, color: C.ivory, marginTop: 6 },
  heroL: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: 'rgba(244,236,216,0.86)', marginTop: 8 },
  share: { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 12, marginBottom: 0, padding: 10, borderRadius: 18, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold },
  shareBox: { flex: 1, minHeight: 40, borderRadius: 20, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: C.ivory },
  shareT: { fontFamily: F.bodyMed, fontSize: 15, color: C.muted },
  photoBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 12 },
  segB: { paddingHorizontal: 14, minHeight: 34, borderRadius: 17, borderWidth: 1, borderColor: C.line, justifyContent: 'center', backgroundColor: C.paper },
  segOn: { backgroundColor: C.earth, borderColor: C.earth },
  segT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  segTOn: { color: C.gold },
});
