// A member's post: words, photos, a post it reposts, reactions, comments, reposts, and the menu to save, report,
// block or delete. A question or a poll (17 Dec 2026) shows as one, and every nation it names is a chip with its flag
// that opens the nation's Nation Portrait card.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, ago, dayText, tint } from '../lib/theme';
import type { Nation, Post } from '../lib/types';
import { Badges } from './Badges';
import { Avatar, Chip, Flag, Sheet, SheetItem } from './ui';
import { Said } from './Said';
import { block, needSignIn, notice, report } from '../lib/actions';
import { supabase } from '../lib/supabase';
import { setReaction, setSaved } from '../lib/data';
import { nationsIn } from '../lib/rich';
import { useNationPop } from './NationPop';
import { Poll } from './Poll';
import { Quiz, QUIZ_NAME, type QuizLang } from './Quiz';
import { PostPhotos, postPhotos } from './Photos';
import { ReactButton, ReactionSummary } from './Reactions';

type Props = { p: Post; meId?: string; isAdmin?: boolean; liked?: boolean; onLike?: () => void; bySlug?: Map<string, Nation>; onGone?: () => void; full?: boolean; local?: QuizLang; };

export function PostCard({ p, meId, isAdmin, bySlug, onGone, full, local }: Props) {
  const [menu, setMenu] = useState(false);
  const [share, setShare] = useState(false);
  const [mine, setMine] = useState<string | null>(p.my_reaction ?? null);
  const [counts, setCounts] = useState<Record<string, number>>(p.reactions ?? {});
  const [saved, setSavedState] = useState(!!p.saved);
  useEffect(() => { setMine(p.my_reaction ?? null); setCounts(p.reactions ?? {}); }, [p.my_reaction, p.reactions]);
  useEffect(() => { setSavedState(!!p.saved); }, [p.saved]);
  const pop = useNationPop();

  const a = p.author;
  const comments = p.comments?.[0]?.count ?? 0;
  const isMine = meId === p.author_id;
  const photos = postPhotos(p, isMine);
  const quick = !!p.repost_of && !p.body && !photos.length; // a repost with no words of its own
  const target = quick && p.original ? p.original : p; // what a repost of this card applies to

  const items: SheetItem[] = [];
  if (meId && !quick) items.push({ label: saved ? 'Remove from saved posts' : 'Save this post', onPress: async () => {
    setSavedState(!saved);
    const { error } = await setSaved(p.id, !saved);
    if (error && !/duplicate/i.test(error.message)) { setSavedState(saved); notice('Not saved', error.message); }
  } });
  if (isMine) items.push({ label: 'Delete this post', danger: true, onPress: async () => {
    const files = (p.photos ?? []).map((x) => x.path);
    if (files.length) await supabase.storage.from('post-photos').remove(files);
    await supabase.from('posts').delete().eq('id', p.id);
    onGone?.();
  } });
  if (!isMine) {
    items.push({ label: 'Report this post', onPress: () => report('post', p.id) });
    if (a) items.push({ label: `Block ${a.display_name}`, danger: true, onPress: () => block(a.id, a.display_name) });
  }
  if (isAdmin && !isMine) items.push({ label: 'Hide this post (admin)', danger: true, onPress: async () => { await supabase.rpc('moderate', { target_kind: 'post', target_id: p.id, hide: true, reason: 'harmful' }); onGone?.(); } });

  const react = async (r: string | null) => {
    if (needSignIn(!!meId)) return;
    const before = mine;
    setMine(r);
    setCounts((c) => {
      const n = { ...c };
      if (before) n[before] = Math.max(0, (n[before] ?? 1) - 1);
      if (r) n[r] = (n[r] ?? 0) + 1;
      return n;
    });
    await setReaction(p.id, r, before);
  };
  const repostNow = async () => {
    if (needSignIn(!!meId)) return;
    const { error } = await supabase.from('posts').insert({ author_id: meId, body: '', repost_of: target.id });
    if (error) return notice('Not reposted', /row-level security/i.test(error.message) ? 'Posting is paused for this account, or the Community Rules have not been accepted yet.' : error.message);
    notice('Reposted', 'It is on your profile and in the Design Studio feed.');
  };
  // The nations this post is about or names: the one it was written about first, then the ones in its words.
  const named = (p.nations?.length ? p.nations : nationsIn(`${p.body}\n${p.body_en ?? ''}`, pop.list));
  const chips = [...new Set([...(p.nation_slug ? [p.nation_slug] : []), ...named])].slice(0, 6);
  const kind = p.kind ?? 'post';
  const qotd = p.featured === 'question_of_day';
  const quiz = p.featured === 'asset_quiz';

  return (
    <View style={st.card}>
      {quick ? (
        <View style={st.reposted}>
          <Ionicons name="repeat" size={15} color={C.muted} />
          <Pressable onPress={() => a && router.push(`/member/${a.id}`)} style={{ flexShrink: 1 }}>
            <Text style={st.repostedT} numberOfLines={1}>{a?.display_name ?? 'A Co-Designer'} reposted {'·'} {ago(p.created_at)}</Text>
          </Pressable>
          {isMine ? <Pressable onPress={() => setMenu(true)} hitSlop={10} style={{ marginLeft: 'auto' }}><Ionicons name="ellipsis-horizontal" size={18} color={C.muted} /></Pressable> : null}
        </View>
      ) : (
        <View style={st.head}>
          <Pressable onPress={() => a && router.push(`/member/${a.id}`)} style={st.who}>
            <Avatar m={a} size={42} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Text style={[st.name, { flexShrink: 1 }]} numberOfLines={1}>{a?.display_name ?? 'Co-Designer'}</Text>
                <Badges m={a} />
              </View>
              <Text style={st.line} numberOfLines={1}>{[a?.headline, a?.institution].filter(Boolean).join(' · ') || `@${a?.handle ?? ''}`} {'·'} {ago(p.created_at)}</Text>
            </View>
          </Pressable>
          <Pressable onPress={() => setMenu(true)} hitSlop={10}><Ionicons name="ellipsis-horizontal" size={20} color={C.muted} /></Pressable>
        </View>
      )}

      {quick ? (
        p.original ? <Original o={p.original} meId={meId} flat /> : <Text style={st.gone}>This post is no longer available.</Text>
      ) : (
        <>
          {kind !== 'post' ? (
            <View style={st.kindRow}>
              <Ionicons name={quiz ? 'diamond' : kind === 'poll' ? (p.poll_style === 'hotcold' ? 'thermometer' : p.poll_style === 'percent' ? 'pie-chart' : 'stats-chart') : qotd ? 'sunny' : 'help-circle'} size={15} color={qotd ? C.terracotta : C.goldDeep} />
              <Text style={[st.kindT, qotd && { color: C.terracotta }]}>{qotd ? `Question of the Day · ${dayText(p.featured_on)}` : quiz ? local?.t(QUIZ_NAME) ?? QUIZ_NAME : kind === 'poll' ? (p.poll_style === 'hotcold' ? 'Poll · Hot or cold' : p.poll_style === 'percent' ? 'Poll · Percentage' : 'Poll') : 'Question for the community'}</Text>
            </View>
          ) : null}
          <Pressable onPress={() => !full && router.push(`/post/${p.id}`)} disabled={full}>
            {p.body ? <Said body={p.body} body_en={p.body_en} lang={p.lang} lines={full ? undefined : 8}
              style={kind === 'post' ? { paddingHorizontal: 14, paddingTop: 10 } : { paddingHorizontal: 14, paddingTop: 6, fontFamily: F.headSemi, fontSize: 22, lineHeight: 26, color: C.earth }} /> : null}
          </Pressable>
          {kind === 'poll' && !quiz ? <Poll p={p} meId={meId} /> : null}
          <PostPhotos photos={photos} />
          {quiz ? <Quiz p={p} meId={meId} local={local} /> : null}
          {p.repost_of ? (p.original ? <Original o={p.original} meId={meId} /> : <Text style={st.gone}>The post shared here is no longer available.</Text>) : null}
        </>
      )}

      {!quick && (chips.length || p.wire_id || p.deal_id || p.audience === 'co_designers') ? (
        <View style={st.tags}>
          {p.audience === 'co_designers' ? <Chip label="Co-Designers’ room" tone="gold" /> : null}
          {chips.map((slug) => (
            <Chip key={slug} label={bySlug?.get(slug)?.name ?? pop.name(slug)} tone="gold"
              left={<Flag iso2={pop.iso(slug)} size={16} />} onPress={() => pop.open(slug)} />
          ))}
          {p.wire_id ? <Chip label="On a deal" tone="gold" onPress={() => router.push(`/deal/${p.wire_id}`)} /> : null}
          {p.deal_id ? <Chip label={p.deal_title ? `On a deal: ${p.deal_title.length > 40 ? p.deal_title.slice(0, 40) + '…' : p.deal_title}` : 'On a deal'} tone="gold" onPress={() => router.push(`/reg/${p.deal_id}`)} /> : null}
        </View>
      ) : null}

      {!quick && (Object.values(counts).some(Boolean) || comments || p.repost_count) ? (
        <View style={st.stats}>
          <ReactionSummary counts={counts} />
          <Text style={st.statsT}>
            {[comments ? `${comments} ${kind === 'question' ? (comments === 1 ? 'answer' : 'answers') : comments === 1 ? 'comment' : 'comments'}` : '', p.repost_count ? `${p.repost_count} ${p.repost_count === 1 ? 'repost' : 'reposts'}` : ''].filter(Boolean).join(' · ')}
          </Text>
        </View>
      ) : null}

      <View style={st.bar}>
        {quick ? (
          <Pressable style={st.act} onPress={() => p.original && router.push(`/post/${p.original.id}`)} hitSlop={8}>
            <Ionicons name="open-outline" size={19} color={C.earth} />
            <Text style={st.actT}>Open the post</Text>
          </Pressable>
        ) : (
          <>
            <ReactButton mine={mine} onChange={react} />
            <Pressable style={st.act} onPress={() => router.push(`/post/${p.id}`)} hitSlop={8}>
              <Ionicons name={kind === 'question' ? 'create-outline' : 'chatbubble-outline'} size={19} color={C.earth} />
              <Text style={st.actT}>{kind === 'question' ? 'Answer' : 'Comment'}</Text>
            </Pressable>
          </>
        )}
        {p.audience === 'co_designers' ? null : (
          <Pressable style={st.act} onPress={() => setShare(true)} hitSlop={8}>
            <Ionicons name="repeat" size={20} color={C.earth} />
            <Text style={st.actT}>Repost</Text>
          </Pressable>
        )}
      </View>
      <Sheet open={menu} onClose={() => setMenu(false)} title="This post" items={items} />
      <Sheet open={share} onClose={() => setShare(false)} title="Repost" items={[
        { label: 'Repost now', onPress: repostNow },
        { label: 'Repost with your thoughts', onPress: () => router.push(`/compose?repost=${target.id}`) },
      ]} />
    </View>
  );
}

// The post being reposted, inside the card: its author, words and photos.
export function Original({ o, meId, flat }: { o: Post; meId?: string; flat?: boolean }) {
  const photos = postPhotos(o, meId === o.author_id);
  return (
    <Pressable onPress={() => router.push(`/post/${o.id}`)} style={flat ? st.origFlat : st.orig}>
      <View style={[st.head, { paddingTop: 10 }]}>
        <Avatar m={o.author} size={32} />
        <View style={{ flex: 1 }}>
          <Text style={[st.name, { fontSize: 16 }]} numberOfLines={1}>{o.author?.display_name ?? 'Co-Designer'}</Text>
          <Text style={st.line} numberOfLines={1}>{[o.author?.headline, o.author?.institution].filter(Boolean).join(' · ')} {'·'} {ago(o.created_at)}</Text>
        </View>
      </View>
      {o.body ? <Said body={o.body} body_en={o.body_en} lang={o.lang} lines={6} style={{ paddingHorizontal: 14, paddingTop: 8 }} /> : null}
      <PostPhotos photos={photos} />
      <View style={{ height: 10 }} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: 18, marginHorizontal: 12, marginTop: 12, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  kindRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 14, marginTop: 12, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: tint(C.gold, 0.18) },
  kindT: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.3, textTransform: 'uppercase', color: C.goldDeep },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 12 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: F.head, fontSize: 18, color: C.earth },
  line: { fontFamily: F.body, fontSize: 13, color: C.muted },
  reposted: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 2 },
  repostedT: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.muted },
  orig: { marginHorizontal: 12, marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory, overflow: 'hidden' },
  origFlat: { marginTop: 2 },
  gone: { fontFamily: F.body, fontSize: 14, color: C.muted, paddingHorizontal: 14, paddingTop: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingTop: 10 },
  stats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 10 },
  statsT: { fontFamily: F.body, fontSize: 13, color: C.muted },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 11, marginTop: 10, borderTopWidth: 1, borderColor: C.line },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
});
