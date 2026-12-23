// A member's profile: who they are, the nations they follow, their posts; connect, message, block or report.
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { fetchMemberPhotos, fetchPosts, nations } from '../../lib/data';
import { PhotoGrid } from '../../components/Photos';
import { block, notice, report } from '../../lib/actions';
import type { Photo, Member, Nation, NationLanguage, Post } from '../../lib/types';
import { PostCard } from '../../components/PostCard';
import { Avatar, Btn, Chip, Flag, Kicker, Loading, Sheet } from '../../components/ui';
import { Badges } from '../../components/Badges';
import { chatNames } from '../../lib/rooms';
import { setTitle, setVerifiedOfficial } from '../../lib/tiers';

export default function MemberPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const { session, me, ready } = useAuth();
  const [m, setM] = useState<Member | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [pics, setPics] = useState<Photo[]>([]);
  const [follows, setFollows] = useState<string[]>([]);
  const [conn, setConn] = useState<{ status: string; requester: string } | null>(null);
  const [maps, setMaps] = useState<{ bySlug: Map<string, Nation>; lang: Map<string, NationLanguage> } | null>(null);
  const [menu, setMenu] = useState(false);

  const load = useCallback(async () => {
    if (!ready) return; // sign-in still being read
    if (!session) { router.replace('/sign-in'); return; }
    const [{ data }, ps, { data: f }, { data: c }, n] = await Promise.all([
      supabase.from('members').select('*').eq('id', id).maybeSingle(),
      fetchPosts({ author: id, size: 20 }),
      supabase.from('nation_follows').select('nation_slug').eq('member_id', id),
      supabase.from('connections').select('status, requester').or(`and(requester.eq.${session.user.id},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${session.user.id})`).maybeSingle(),
      nations(),
    ]);
    setM(data as Member);
    fetchMemberPhotos(id, id === session.user.id).then(setPics);
    if (data) nav.setOptions({ title: (data as Member).display_name });
    setPosts(ps);
    setFollows((f ?? []).map((r: { nation_slug: string }) => r.nation_slug));
    setConn(c as { status: string; requester: string } | null);
    setMaps(n);
  }, [id, session, nav, ready]);
  useEffect(() => { load(); }, [load]);

  if (!m) return <Loading />;
  const self = session?.user.id === id;
  const connect = async () => {
    const { error } = await supabase.from('connections').insert({ requester: session!.user.id, addressee: id });
    if (error) return notice('Could not send the request', error.message);
    setConn({ status: 'pending', requester: session!.user.id });
  };
  const accept = async () => {
    await supabase.from('connections').update({ status: 'accepted', responded_at: new Date().toISOString() }).eq('requester', id).eq('addressee', session!.user.id);
    setConn({ status: 'accepted', requester: id });
  };
  const title = async (kind: 'principal' | 'founding', award: boolean) => {
    const { error } = await setTitle(m.id, kind, award);
    if (error) return notice('Not saved', error.message);
    setM({ ...m, ...(kind === 'principal' ? { is_principal: award } : { is_founding: award }) });
    if (award) notice(`${m.display_name} is now a ${kind === 'principal' ? 'Principal Designer' : 'Founding Co-Designer'}`);
  };
  const message = async () => {
    const { data, error } = await supabase.rpc('start_conversation', { member_ids: [id] });
    if (error) return notice('Could not open a conversation', error.message);
    chatNames.set(String(data), m.display_name);
    router.push(`/chat/${data}`);
  };
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={st.hero}>
        <Avatar m={m} size={88} />
        <Text style={st.name}>{m.display_name}</Text>
        <Text style={st.sub}>{[m.headline, m.institution].filter(Boolean).join(' · ')}</Text>
        <Text style={st.handle}>@{m.handle}{m.country ? ` · ${m.country}` : ''}{m.role_kind ? ` · ${m.role_kind}` : ''}</Text>
        <Badges m={m} size="md" dark />
        {!self ? (
          <View style={st.acts}>
            {!conn ? <Btn small label="Connect" onPress={connect} /> : null}
            {conn?.status === 'pending' && conn.requester === session?.user.id ? <Btn small kind="gline" label="Request sent" disabled style={{ borderColor: C.ivory }} /> : null}
            {conn?.status === 'pending' && conn.requester === id ? <Btn small label="Accept" onPress={accept} /> : null}
            {conn?.status === 'accepted' || me?.is_admin ? <Btn small kind="gold" label="Message" onPress={message} /> : null}
            <Btn small kind="gline" label="More" onPress={() => setMenu(true)} style={{ borderColor: C.ivory }} />
          </View>
        ) : <Btn small label="Edit profile" onPress={() => router.push('/edit-profile')} style={{ marginTop: 10 }} />}
      </View>
      {m.bio ? <Text style={st.bio}>{m.bio}</Text> : null}
      {follows.length ? (
        <View style={{ paddingHorizontal: 14, paddingTop: 14, gap: 8 }}>
          <Kicker>Follows</Kicker>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {follows.map((s) => <Chip key={s} label={maps?.bySlug.get(s)?.name ?? s} left={<Flag iso2={maps?.lang.get(s)?.iso2} size={16} />} onPress={() => router.push(`/nation/${s}`)} />)}
          </View>
        </View>
      ) : null}
      {pics.length ? (
        <View>
          <Text style={st.h}>Photos</Text>
          <View style={{ marginHorizontal: 12, marginTop: 8, borderRadius: 14, overflow: 'hidden' }}>
            <PhotoGrid photos={pics} onOpen={(p) => router.push(`/post/${p.post_id}`)} />
          </View>
        </View>
      ) : null}
      <Text style={st.h}>Posts</Text>
      {posts.length ? posts.map((p) => <PostCard key={p.id} p={p} meId={session?.user.id} isAdmin={me?.is_admin} bySlug={maps?.bySlug} />) : <Text style={st.none}>No posts yet.</Text>}
      <Sheet open={menu} onClose={() => setMenu(false)} title={m.display_name} items={[
        { label: 'Report this Co-Designer', onPress: () => report('member', m.id) },
        { label: `Block ${m.display_name}`, danger: true, onPress: () => block(m.id, m.display_name) },
        ...(conn ? [{ label: conn.status === 'accepted' ? 'Remove connection' : 'Withdraw the request', danger: true, onPress: async () => {
          await supabase.from('connections').delete().or(`and(requester.eq.${session!.user.id},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${session!.user.id})`);
          setConn(null);
        } }] : []),
        ...(me?.is_admin && !self ? [
          { label: 'Pause posting for 30 days (admin)', danger: true, onPress: async () => { await supabase.rpc('set_member_block', { member: m.id, until: new Date(Date.now() + 30 * 86400000).toISOString(), reason: 'admin' }); notice('Posting paused for 30 days'); } },
          { label: 'Lift any pause (admin)', onPress: async () => { await supabase.rpc('set_member_block', { member: m.id, until: null }); notice('Pause lifted'); } },
          { label: m.is_principal ? 'Remove Principal Designer (admin)' : 'Name Principal Designer (admin)', onPress: () => title('principal', !m.is_principal) },
          { label: m.is_founding ? 'Remove Founding Co-Designer (admin)' : 'Invite as Founding Co-Designer (admin)', onPress: () => title('founding', !m.is_founding) },
          { label: m.is_verified_official ? 'Remove Verified official (admin)' : 'Mark as Verified official (admin)', onPress: async () => { const v = !m.is_verified_official; const { error } = await setVerifiedOfficial(m.id, v); if (error) return notice('Not saved', error.message); setM({ ...m, is_verified_official: v }); } },
        ] : []),
      ]} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, alignItems: 'center', padding: 22, gap: 4 },
  name: { fontFamily: F.head, fontSize: 30, color: C.ivory, marginTop: 8, textAlign: 'center' },
  sub: { fontFamily: F.bodyMed, fontSize: 15.5, color: 'rgba(244,236,216,0.9)', textAlign: 'center' },
  handle: { fontFamily: F.body, fontSize: 13.5, color: 'rgba(244,236,216,0.7)' },
  co: { fontFamily: F.head, fontSize: 14, color: C.gold, letterSpacing: 1, textTransform: 'uppercase' },
  acts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 },
  bio: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink, padding: 16 },
  h: { fontFamily: F.head, fontSize: 24, color: C.earth, marginHorizontal: 14, marginTop: 20 },
  none: { fontFamily: F.body, fontSize: 14.5, color: C.muted, marginHorizontal: 14, marginTop: 6 },
});
