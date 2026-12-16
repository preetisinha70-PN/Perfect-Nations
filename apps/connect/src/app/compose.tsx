// Write a post: words, up to 10 photos, or both; about anything, a nation, or a deal. Words are checked as they are
// posted; photos are checked by AI before anyone else sees them.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { nations, POST_SELECT, REASON_WORDS } from '../lib/data';
import { notice } from '../lib/actions';
import type { Post, Wire } from '../lib/types';
import { Original } from '../components/PostCard';
import { Btn, Chip, Kicker } from '../components/ui';

export default function Compose() {
  const { session, me } = useAuth();
  const params = useLocalSearchParams<{ nation?: string; wire?: string; deal?: string; photos?: string; repost?: string; audience?: string }>();
  const [audience, setAudience] = useState<'all' | 'co_designers'>(params.audience === 'co_designers' ? 'co_designers' : 'all');
  const [body, setBody] = useState('');
  const [nation, setNation] = useState<{ slug: string; name: string } | null>(null);
  const [wire, setWire] = useState<Wire | null>(null);
  const [deal, setDeal] = useState<{ id: string; deal: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<{ uri: string; width: number; height: number }[]>([]);
  const [orig, setOrig] = useState<Post | null>(null);
  const [step, setStep] = useState('');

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
      if (params.wire) { const { data } = await supabase.from('capital_wire').select('*').eq('id', params.wire).maybeSingle(); setWire(data as Wire); }
      if (params.deal) { const { data } = await supabase.from('deals').select('id, deal').eq('id', params.deal).maybeSingle(); setDeal(data as { id: string; deal: string } | null); }
      if (params.photos) pick();
      if (params.repost) { const { data } = await supabase.from('posts').select(POST_SELECT).eq('id', params.repost).maybeSingle(); if (data) setOrig(data as unknown as Post); }
    })();
  }, [session, params.nation, params.wire, params.deal]);

  const needsRules = me && !me.accepted_rules_at;
  const paused = me?.posting_blocked_until && new Date(me.posting_blocked_until) > new Date();

  const post = async () => {
    if (!session || (!body.trim() && !photos.length && !orig)) return;
    setBusy(true);
    const { data, error } = await supabase.from('posts')
      .insert({ author_id: session.user.id, body: body.trim(), nation_slug: nation?.slug ?? null, wire_id: wire?.id ?? null, deal_id: deal?.id ?? null, repost_of: orig?.id ?? null, audience: orig ? 'all' : audience })
      .select('id, is_hidden, hidden_reason').single();
    if (error) { setBusy(false); return notice('Not posted', /row-level security/i.test(error.message) ? 'Posting is paused for this account, or the Community Rules have not been accepted yet.' : error.message); }
    if (data.is_hidden) { setBusy(false); return notice('Not published', `This post was not published because ${REASON_WORDS[data.hidden_reason ?? ''] ?? 'it broke the Community Rules'}. It counts as a strike: three in 30 days pause posting for 30 days.`); }
    const failed = photos.length ? await upload(data.id, session.user.id) : 0;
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
      <TextInput value={body} onChangeText={setBody} multiline autoFocus={!params.photos} maxLength={3000} placeholder="Share an update, a deal, a question or a lesson from the field. Write in any language." placeholderTextColor={C.muted} style={st.input} />
      <Text style={st.count}>{body.length} / 3000</Text>
      {photos.length ? (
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
      <Pressable onPress={pick} style={st.add} disabled={busy}>
        <Ionicons name="images-outline" size={22} color={C.earth} />
        <Text style={st.addT}>{photos.length ? `Add more photos (${photos.length} of 10)` : 'Add photos'}</Text>
      </Pressable>
      {(me?.is_co_designer || me?.is_admin) && !orig ? (
        <View style={{ gap: 6 }}>
          <Kicker>Who sees it</Kicker>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Chip label="Everyone" tone={audience === 'all' ? 'gold' : undefined} onPress={() => setAudience('all')} />
            <Chip label="Co-Designers only" tone={audience === 'co_designers' ? 'gold' : undefined} onPress={() => setAudience('co_designers')} />
          </View>
        </View>
      ) : null}
      {(nation || wire || deal) ? (
        <View style={{ gap: 6 }}>
          <Kicker>About</Kicker>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {nation ? <Chip label={`${nation.name}  ✕`} onPress={() => setNation(null)} /> : null}
            {wire ? <Chip tone="gold" label={`${wire.title.slice(0, 48)}${wire.title.length > 48 ? '…' : ''}  ✕`} onPress={() => setWire(null)} /> : null}
            {deal ? <Chip tone="gold" label={`${deal.deal.slice(0, 48)}${deal.deal.length > 48 ? '…' : ''}  ✕`} onPress={() => setDeal(null)} /> : null}
          </View>
        </View>
      ) : null}
      <Text style={st.note}>Every post is checked: gibberish, spam, harassment, hate, threats and scams are not published, and count as strikes. Posts in other languages are shown in English to everyone. Photos are checked before anyone else sees them, usually within a minute.</Text>
      <Btn label={busy ? (step || 'Posting…') : 'Post'} onPress={post} disabled={busy || (!body.trim() && !photos.length && !orig)} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.head, fontSize: 26, color: C.earth },
  l: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  input: { minHeight: 180, textAlignVertical: 'top', borderRadius: 16, borderWidth: 1, borderColor: C.gold, backgroundColor: C.paper, padding: 14, fontFamily: F.body, fontSize: 17, lineHeight: 24, color: C.ink },
  count: { fontFamily: F.body, fontSize: 12.5, color: C.muted, alignSelf: 'flex-end', marginTop: -6 },
  thumb: { width: 92, height: 92, borderRadius: 12, backgroundColor: C.ivory },
  x: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(8,42,48,0.8)', alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 1.5, borderColor: C.earth, backgroundColor: C.paper },
  addT: { fontFamily: F.bodySemi, fontSize: 15, color: C.earth },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.muted },
});
