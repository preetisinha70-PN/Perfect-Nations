// Write a post, ask the community a question, or start a poll (multiple choice, hot or cold, or a percentage).
// A post can carry words and up to 10 photos, about anything, a nation, or a deal. Words are checked as they are
// posted; photos are checked by AI before anyone else sees them. @ names a member (they are told); # adds a hashtag;
// a nation named in the words opens its Nation Portrait for every reader.
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F, tint } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { findMembers, nations, POST_SELECT, REASON_WORDS } from '../lib/data';
import { notice } from '../lib/actions';
import { nationsIn } from '../lib/rich';
import type { MemberLite, PollStyle, Post, Wire } from '../lib/types';
import { Original } from '../components/PostCard';
import { useNationPop } from '../components/NationPop';
import { Avatar, Btn, Chip, Flag, Kicker } from '../components/ui';

type Kind = 'post' | 'question' | 'poll';
const KINDS: { k: Kind; label: string; icon: string }[] = [
  { k: 'post', label: 'Post', icon: 'create-outline' },
  { k: 'question', label: 'Question', icon: 'help-circle-outline' },
  { k: 'poll', label: 'Poll', icon: 'stats-chart-outline' },
];
const STYLES: { s: PollStyle; label: string; line: string }[] = [
  { s: 'choice', label: 'Multiple choice', line: 'Members choose one of 2 to 6 answers.' },
  { s: 'hotcold', label: 'Hot or cold', line: 'Members say how they feel, from cold to hot.' },
  { s: 'percent', label: 'Percentage', line: 'Members answer with a number from 0 to 100%.' },
];
const ASK_MAX = 300;

export default function Compose() {
  const { session, me } = useAuth();
  const params = useLocalSearchParams<{ nation?: string; wire?: string; deal?: string; photos?: string; repost?: string; audience?: string; kind?: string }>();
  // A post on a deal is now a comment under the deal (20 Dec 2026): old links to compose with a deal open its comments.
  useEffect(() => {
    if (params.wire) router.replace(`/deal/${params.wire}?c=write`);
    else if (params.deal) router.replace(`/reg/${encodeURIComponent(params.deal)}?c=write`);
  }, [params.wire, params.deal]);
  const [kind, setKind] = useState<Kind>(params.kind === 'question' || params.kind === 'poll' ? params.kind : 'post');
  const [style, setStyle] = useState<PollStyle>('choice');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [audience, setAudience] = useState<'all' | 'co_designers'>(params.audience === 'co_designers' ? 'co_designers' : 'all');
  const [body, setBody] = useState('');
  const [nation, setNation] = useState<{ slug: string; name: string } | null>(null);
  const [wire, setWire] = useState<Wire | null>(null);
  const [deal, setDeal] = useState<{ id: string; deal: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<{ uri: string; width: number; height: number }[]>([]);
  const [orig, setOrig] = useState<Post | null>(null);
  const [step, setStep] = useState('');
  const [people, setPeople] = useState<MemberLite[]>([]);
  const pop = useNationPop();

  // The word being written: @someone opens the list of members to name.
  const atWord = useMemo(() => /(^|\s)@([A-Za-z0-9_]{1,24})$/.exec(body)?.[2] ?? null, [body]);
  useEffect(() => {
    let live = true;
    if (atWord === null || !atWord.length) { setPeople([]); return; }
    findMembers(atWord).then((r) => { if (live) setPeople(r); });
    return () => { live = false; };
  }, [atWord]);
  const pickPerson = (m: MemberLite) => {
    setBody((b) => b.replace(/(^|\s)@[A-Za-z0-9_]{0,24}$/, `$1@${m.handle} `));
    setPeople([]);
  };
  const named = useMemo(() => nationsIn(body, pop.list).slice(0, 6), [body, pop.list]);

  const pick = async () => {
    const left = 10 - photos.length;
    if (left <= 0) return notice('Ten photos at most', 'Remove one to add another.');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: left, quality: 1 });
    if (r.canceled) return;
    setPhotos((o) => [...o, ...r.assets.slice(0, left).map((a) => ({ uri: a.uri, width: a.width, height: a.height }))].slice(0, 10));
  };

  // Each photo is made at most 1600 pixels on its long side and saved as a JPEG, then uploaded under the member's folder.
  const upload = async (postId: string, uid: string) => {
    let failed = 0;
    for (let i = 0; i < photos.length; i++) {
      setStep(`Adding photo ${i + 1} of ${photos.length}…`);
      try {
        const ph = photos[i];
        const long = Math.max(ph.width || 0, ph.height || 0);
        const resize = long > 1600 ? [{ resize: ph.width >= ph.height ? { width: 1600 } : { height: 1600 } }] : [];
        const out = await manipulateAsync(ph.uri, resize, { compress: 0.8, format: SaveFormat.JPEG, base64: true });
        const bin = atob(out.base64 ?? '');
        const bytes = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
        const path = `${uid}/${postId}/${i}-${Date.now().toString(36)}.jpg`;
        const up = await supabase.storage.from('post-photos').upload(path, bytes.buffer, { contentType: 'image/jpeg', upsert: false });
        if (up.error) throw up.error;
        const ins = await supabase.from('post_photos').insert({ post_id: postId, path, width: out.width, height: out.height, position: i });
        if (ins.error) throw ins.error;
      } catch {
        failed++;
      }
    }
    setStep('');
    return failed;
  };

  useEffect(() => {
    if (!session) { router.replace('/sign-in'); return; }
    (async () => {
      if (params.nation) { const n = (await nations()).bySlug.get(params.nation); if (n) setNation({ slug: n.slug, name: n.name }); }
      if (params.wire) { const { data } = await supabase.from('wire_cards').select('*').eq('id', params.wire).maybeSingle(); setWire(data as Wire); }
      if (params.deal) { const { data } = await supabase.from('deals').select('id, deal').eq('id', params.deal).maybeSingle(); setDeal(data as { id: string; deal: string } | null); }
      if (params.photos) pick();
      if (params.repost) { const { data } = await supabase.from('posts').select(POST_SELECT).eq('id', params.repost).maybeSingle(); if (data) setOrig(data as unknown as Post); }
    })();
  }, [session, params.nation, params.wire, params.deal]);

  const needsRules = me && !me.accepted_rules_at;
  const paused = me?.posting_blocked_until && new Date(me.posting_blocked_until) > new Date();
  const asking = kind !== 'post' && !orig;
  const filled = options.map((o) => o.trim()).filter(Boolean);
  const ready = asking
    ? body.trim().length >= 3 && body.trim().length <= ASK_MAX && (kind !== 'poll' || style !== 'choice' || filled.length >= 2)
    : !!(body.trim() || photos.length || orig);

  const refused = (msg: string) => notice('Not posted', /row-level security/i.test(msg) ? 'Posting is paused for this account, or the Community Rules have not been accepted yet.' : msg);
  const hidden = (reason: string | null) => notice('Not published', `This ${kind === 'post' ? 'post' : kind} was not published because ${REASON_WORDS[reason ?? ''] ?? 'it broke the Community Rules'}. It counts as a strike: three in 30 days pause posting for 30 days.`);

  const post = async () => {
    if (!session || !ready) return;
    setBusy(true);
    if (asking && kind === 'poll') {
      const { data, error } = await supabase.rpc('create_poll', { p_body: body.trim(), p_style: style, p_options: style === 'choice' ? filled : [], p_audience: audience, p_nation: nation?.slug ?? null });
      setBusy(false);
      if (error) return refused(error.message);
      const row = (data as { id: string; is_hidden: boolean; hidden_reason: string | null }[] | null)?.[0];
      if (!row) return notice('Not posted', 'Please try again.');
      if (row.is_hidden) return hidden(row.hidden_reason);
      router.replace(`/post/${row.id}`);
      return;
    }
    const { data, error } = await supabase.from('posts')
      .insert({ author_id: session.user.id, body: body.trim(), kind: asking ? 'question' : 'post', nation_slug: nation?.slug ?? null, wire_id: wire?.id ?? null, deal_id: deal?.id ?? null, repost_of: orig?.id ?? null, audience: orig ? 'all' : audience })
      .select('id, is_hidden, hidden_reason').single();
    if (error) { setBusy(false); return refused(error.message); }
    if (data.is_hidden) { setBusy(false); return hidden(data.hidden_reason); }
    const failed = !asking && photos.length ? await upload(data.id, session.user.id) : 0;
    setBusy(false);
    if (failed) notice('Some photos were not added', `${failed} of ${photos.length} photos could not be uploaded. Check the connection and add them again in a new post.`);
    router.replace(`/post/${data.id}`);
  };

  if (needsRules) {
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Text style={st.h}>One step first</Text>
        <Text style={st.l}>Accept the Community Rules to post, comment and message.</Text>
        <Btn label="Read the Community Rules" onPress={() => router.push('/rules')} />
      </View>
    );
  }
  if (paused) {
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Text style={st.h}>Posting is paused</Text>
        <Text style={st.l}>Items from this account broke the Community Rules. {me?.posting_blocked_until?.startsWith('infinity') ? 'To appeal, write to contact@perfectnations.com.' : `Posting opens again on ${new Date(me!.posting_blocked_until!).toLocaleDateString('en-GB')}.`}</Text>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      {!orig ? (
        <View style={st.kinds}>
          {KINDS.map((x) => (
            <Pressable key={x.k} onPress={() => setKind(x.k)} style={[st.kindB, kind === x.k && st.kindOn]} accessibilityRole="tab" accessibilityState={{ selected: kind === x.k }}>
              <Ionicons name={x.icon as never} size={18} color={kind === x.k ? C.depth : C.earth} />
              <Text style={[st.kindT, kind === x.k && { color: C.depth }]}>{x.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <TextInput value={body} onChangeText={setBody} multiline autoFocus={!params.photos} maxLength={asking ? ASK_MAX : 3000}
        placeholder={kind === 'question' ? 'Ask the community. What would you like bankers, officials and students to tell you?'
          : kind === 'poll' ? 'Your poll question, for example: Should the next sovereign bond be a green bond?'
          : 'Share an update, a deal, a question or a lesson from the field. Write in any language.'}
        placeholderTextColor={C.muted} style={[st.input, asking && st.inputAsk]} />
      <Text style={st.count}>{body.length} / {asking ? ASK_MAX : 3000}{'  ·  '}@ to name a member, # for a topic</Text>

      {people.length ? (
        <View style={st.people}>
          {people.map((m) => (
            <Pressable key={m.id} onPress={() => pickPerson(m)} style={st.person}>
              <Avatar m={m} size={30} />
              <View style={{ flex: 1 }}>
                <Text style={st.pName} numberOfLines={1}>{m.display_name}</Text>
                <Text style={st.pLine} numberOfLines={1}>@{m.handle}{m.institution ? ` · ${m.institution}` : ''}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}

      {named.length ? (
        <View style={{ gap: 6 }}>
          <Kicker>Nations in your words</Kicker>
          <View style={st.wrap}>
            {named.map((slug) => <Chip key={slug} tone="gold" label={pop.name(slug)} left={<Flag iso2={pop.iso(slug)} size={16} />} onPress={() => pop.open(slug)} />)}
          </View>
          <Text style={st.note}>Readers can tap each one to see its Nation Portrait.</Text>
        </View>
      ) : null}

      {kind === 'poll' && !orig ? (
        <View style={st.pollBox}>
          <Kicker>Kind of poll</Kicker>
          <View style={st.wrap}>
            {STYLES.map((x) => <Chip key={x.s} label={x.label} tone={style === x.s ? 'solid' : undefined} onPress={() => setStyle(x.s)} />)}
          </View>
          <Text style={st.note}>{STYLES.find((x) => x.s === style)?.line} Only totals are shown; how each member votes stays private.</Text>
          {style === 'choice' ? (
            <View style={{ gap: 8, marginTop: 4 }}>
              {options.map((o, i) => (
                <View key={i} style={st.optRow}>
                  <TextInput value={o} onChangeText={(v) => setOptions((x) => x.map((y, k) => (k === i ? v : y)))} maxLength={80}
                    placeholder={`Answer ${i + 1}`} placeholderTextColor={C.muted} style={st.optIn} />
                  {options.length > 2 ? (
                    <Pressable onPress={() => setOptions((x) => x.filter((_, k) => k !== i))} hitSlop={8} accessibilityLabel={`Remove answer ${i + 1}`}>
                      <Ionicons name="close-circle" size={24} color={C.muted} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
              {options.length < 6 ? (
                <Pressable onPress={() => setOptions((x) => [...x, ''])} style={st.addOpt}>
                  <Ionicons name="add-circle-outline" size={20} color={C.goldDeep} />
                  <Text style={st.addOptT}>Add an answer ({options.length} of 6)</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <View style={[st.preview, style === 'percent' && { backgroundColor: tint(C.gold, 0.35) }]}>
              {style === 'hotcold' ? ['#1F6FA3', '#5E9BB8', '#C8A75A', '#D9772E', '#B0382A'].map((c) => <View key={c} style={{ flex: 1, backgroundColor: c }} />) : null}
            </View>
          )}
        </View>
      ) : null}

      {photos.length && !asking ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {photos.map((ph, i) => (
            <View key={ph.uri + i}>
              <Image source={{ uri: ph.uri }} style={st.thumb} contentFit="cover" />
              <Pressable onPress={() => setPhotos((o) => o.filter((_, k) => k !== i))} hitSlop={8} style={st.x}>
                <Ionicons name="close" size={16} color={C.paper} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : null}
      {orig ? <View><Kicker>Reposting</Kicker><Original o={orig} meId={session?.user.id} /></View> : null}
      {!asking ? (
        <Pressable onPress={pick} style={st.add} disabled={busy}>
          <Ionicons name="images-outline" size={22} color={C.earth} />
          <Text style={st.addT}>{photos.length ? `Add more photos (${photos.length} of 10)` : 'Add photos'}</Text>
        </Pressable>
      ) : null}
      {(me?.is_co_designer || me?.is_admin) && !orig ? (
        <View style={{ gap: 6 }}>
          <Kicker>Who sees it</Kicker>
          <View style={st.wrap}>
            <Chip label="Everyone" tone={audience === 'all' ? 'gold' : undefined} onPress={() => setAudience('all')} />
            <Chip label="Co-Designers only" tone={audience === 'co_designers' ? 'gold' : undefined} onPress={() => setAudience('co_designers')} />
          </View>
        </View>
      ) : null}
      {(nation || wire || deal) ? (
        <View style={{ gap: 6 }}>
          <Kicker>About</Kicker>
          <View style={st.wrap}>
            {nation ? <Chip label={`${nation.name}  ✕`} onPress={() => setNation(null)} /> : null}
            {wire && !asking ? <Chip tone="gold" label={`${wire.title.slice(0, 48)}${wire.title.length > 48 ? '…' : ''}  ✕`} onPress={() => setWire(null)} /> : null}
            {deal && !asking ? <Chip tone="gold" label={`${deal.deal.slice(0, 48)}${deal.deal.length > 48 ? '…' : ''}  ✕`} onPress={() => setDeal(null)} /> : null}
          </View>
        </View>
      ) : null}
      <Text style={st.note}>Every post is checked: gibberish, spam, harassment, hate, threats and scams are not published, and count as strikes. Posts in other languages are shown in English to everyone. Photos are checked before anyone else sees them, usually within a minute.</Text>
      <Btn label={busy ? (step || 'Posting…') : kind === 'question' && !orig ? 'Ask the community' : kind === 'poll' && !orig ? 'Start the poll' : 'Post'} onPress={post} disabled={busy || !ready} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.head, fontSize: 26, color: C.earth },
  l: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  kinds: { flexDirection: 'row', gap: 8 },
  kindB: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 42, borderRadius: 21, borderWidth: 1.5, borderColor: C.earth, backgroundColor: C.paper },
  kindOn: { backgroundColor: C.gold, borderColor: C.gold },
  kindT: { fontFamily: F.head, fontSize: 15, letterSpacing: 0.6, textTransform: 'uppercase', color: C.earth },
  input: { minHeight: 160, textAlignVertical: 'top', borderRadius: 16, borderWidth: 1, borderColor: C.gold, backgroundColor: C.paper, padding: 14, fontFamily: F.body, fontSize: 17, lineHeight: 24, color: C.ink },
  inputAsk: { minHeight: 110, fontFamily: F.headSemi, fontSize: 21, lineHeight: 26, color: C.earth },
  count: { fontFamily: F.body, fontSize: 12.5, color: C.muted, alignSelf: 'flex-end', marginTop: -6 },
  people: { borderRadius: 14, borderWidth: 1, borderColor: C.gold, backgroundColor: C.paper, overflow: 'hidden' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line },
  pName: { fontFamily: F.bodySemi, fontSize: 15, color: C.earth },
  pLine: { fontFamily: F.body, fontSize: 13, color: C.muted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pollBox: { gap: 8, padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: tint(C.gold, 0.7) },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optIn: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory, paddingHorizontal: 12, fontFamily: F.body, fontSize: 16, color: C.ink },
  addOpt: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 6 },
  addOptT: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.goldDeep },
  preview: { height: 26, borderRadius: 13, overflow: 'hidden', flexDirection: 'row', marginTop: 4, borderWidth: 1, borderColor: C.line },
  thumb: { width: 92, height: 92, borderRadius: 12, backgroundColor: C.ivory },
  x: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(8,42,48,0.8)', alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 1.5, borderColor: C.earth, backgroundColor: C.paper },
  addT: { fontFamily: F.bodySemi, fontSize: 15, color: C.earth },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.muted },
});
