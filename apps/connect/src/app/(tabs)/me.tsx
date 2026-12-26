// You: your profile, connections, notifications, standing, and the account.
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase';
import { notice, openLegal, removeMyFiles } from '../../lib/actions';
import { Btn, Empty, Sheet } from '../../components/ui';
import { Badges } from '../../components/Badges';
import { ProfilePhoto } from '../../components/ProfilePhoto';
import { PhotoGrid } from '../../components/Photos';
import { fetchMemberPhotos } from '../../lib/data';
import type { Photo } from '../../lib/types';

export default function Me() {
  const { session, me, signOut, refresh } = useAuth();
  const [standing, setStanding] = useState<{ strikes: number; posting_blocked_until: string | null } | null>(null);
  const [counts, setCounts] = useState({ conn: 0, req: 0, notes: 0, nations: 0 });
  const [del, setDel] = useState(false);
  const [pics, setPics] = useState<Photo[]>([]);

  useFocusEffect(useCallback(() => {
    if (!session) return;
    refresh();
    (async () => {
      const id = session.user.id;
      fetchMemberPhotos(id, true).then(setPics);
      const [{ data: s }, c, r, n, f] = await Promise.all([
        supabase.rpc('my_standing'),
        supabase.from('connections').select('requester', { count: 'exact', head: true }).eq('status', 'accepted').or(`requester.eq.${id},addressee.eq.${id}`),
        supabase.from('connections').select('requester', { count: 'exact', head: true }).eq('status', 'pending').eq('addressee', id),
        supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null),
        supabase.from('nation_follows').select('nation_slug', { count: 'exact', head: true }).eq('member_id', id),
      ]);
      setStanding((s as { strikes: number; posting_blocked_until: string | null }[] | null)?.[0] ?? null);
      setCounts({ conn: c.count ?? 0, req: r.count ?? 0, notes: n.count ?? 0, nations: f.count ?? 0 });
    })();
  }, [session]));

  if (!session) return <Empty title="Your Perfect Nations" line="Join to follow nations, discuss deals in the Design Studio and connect with the people behind the deals." action={<View style={{ alignItems: 'center', gap: 12 }}><Btn label="Join or sign in" onPress={() => router.push('/sign-in')} /><Text style={st.legal}><Text onPress={() => openLegal('privacy')}>Privacy Policy</Text>{'  ·  '}<Text onPress={() => openLegal('terms')}>Terms of Use</Text></Text></View>} />;
  const paused = standing?.posting_blocked_until && new Date(standing.posting_blocked_until) > new Date();
  const row = (icon: keyof typeof Ionicons.glyphMap, label: string, onPress: () => void, badge?: number) => (
    <Pressable style={st.row} onPress={onPress}>
      <Ionicons name={icon} size={21} color={C.earth} />
      <Text style={st.rowT}>{label}</Text>
      {badge ? <View style={st.badge}><Text style={st.badgeT}>{badge}</Text></View> : null}
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Pressable>
  );
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={st.hero}>
        <ProfilePhoto size={84} />
        <Text style={st.name}>{me?.display_name}</Text>
        <Text style={st.sub}>{[me?.headline, me?.institution].filter(Boolean).join(' · ') || `@${me?.handle}`}</Text>
        <Badges m={me} size="md" dark />
        <Btn small kind="gold" label="Edit profile" onPress={() => router.push('/edit-profile')} style={{ marginTop: 10 }} />
      </View>
      <View style={st.stats}>
        <View style={st.stat}><Text style={st.statN}>{counts.conn}</Text><Text style={st.statL}>Connections</Text></View>
        <View style={st.stat}><Text style={st.statN}>{counts.nations}</Text><Text style={st.statL}>Nations followed</Text></View>
        <View style={st.stat}><Text style={[st.statN, (standing?.strikes ?? 0) > 0 && { color: C.danger }]}>{standing?.strikes ?? 0}</Text><Text style={st.statL}>Strikes (30 days)</Text></View>
      </View>
      <View style={st.list}>
        {me?.is_admin ? row('trending-up-outline', 'PN Pipeline (private to you)', () => router.push('/pipeline')) : null}
        {me?.is_admin ? row('shield-checkmark-outline', 'Deals to check (admin)', () => router.push('/verify')) : null}
        {row('person-outline', 'See my profile as Co-Designers see it', () => router.push(`/member/${session.user.id}`))}
      </View>
      {pics.length ? (
        <View style={{ marginHorizontal: 12, marginTop: 12 }}>
          <Text style={st.ph}>My photos</Text>
          <View style={{ borderRadius: 14, overflow: 'hidden', marginTop: 6 }}>
            <PhotoGrid photos={pics.slice(0, 12)} onOpen={(p) => router.push(`/post/${p.post_id}`)} />
          </View>
        </View>
      ) : null}
      {paused ? <Text style={st.paused}>Posting is paused{standing!.posting_blocked_until!.startsWith('infinity') ? '. To appeal, write to contact@perfectnations.com.' : ` until ${new Date(standing!.posting_blocked_until!).toLocaleDateString('en-GB')}.`}</Text> : null}
      <View style={st.list}>
        {row('notifications-outline', 'Notifications', () => router.push('/notifications'), counts.notes)}
        {row('mail-outline', 'Email notifications', () => router.push('/email-settings'))}
        {row('people-outline', 'Connections and requests', () => router.push('/connections'), counts.req)}
        {row('search-outline', 'Find Co-Designers', () => router.push('/people'))}
        {row('calendar-outline', 'Events and your places', () => router.push('/events'))}
        {row('bookmark-outline', 'Saved posts', () => router.push('/saved'))}
        {row('lock-closed-outline', 'Create a private group', () => router.push('/new-room'))}
        {row('chatbubbles-outline', 'Messages and private groups', () => router.push('/messages'))}
        {row('ribbon-outline', 'Co-Designers and Principal Designers', () => router.push('/co-designer'))}
        {row('shield-checkmark-outline', 'Community Rules', () => router.push('/rules'))}
        {row('eye-off-outline', 'Privacy Policy', () => openLegal('privacy'))}
        {row('document-text-outline', 'Terms of Use', () => openLegal('terms'))}
        {me?.is_admin ? row('hammer-outline', 'Moderation (admin)', () => router.push('/admin')) : null}
        {me?.is_admin ? row('sunny-outline', 'Questions to post', () => router.push('/daily-question')) : null}
      </View>
      <View style={st.list}>
        {row('log-out-outline', 'Sign out', () => signOut())}
        <Pressable style={st.row} onPress={() => setDel(true)}>
          <Ionicons name="trash-outline" size={21} color={C.danger} />
          <Text style={[st.rowT, { color: C.danger }]}>Delete my account</Text>
        </Pressable>
      </View>
      <Sheet open={del} onClose={() => setDel(false)} title="Delete your account?" items={[{
        label: 'Delete my account, posts and messages for good', danger: true,
        onPress: async () => { await removeMyFiles(session.user.id).catch(() => undefined); const { error } = await supabase.rpc('delete_my_account'); if (error) return notice('Could not delete', error.message); await signOut(); },
      }]} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.earth, alignItems: 'center', padding: 22, gap: 4 },
  name: { fontFamily: F.head, fontSize: 30, color: C.ivory, marginTop: 8 },
  sub: { fontFamily: F.body, fontSize: 15, color: 'rgba(244,236,216,0.85)', textAlign: 'center' },
  co: { fontFamily: F.head, fontSize: 14, color: C.gold, letterSpacing: 1, textTransform: 'uppercase' },
  stats: { flexDirection: 'row', margin: 12, backgroundColor: C.paper, borderRadius: 16, borderWidth: 1, borderColor: C.line },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  statN: { fontFamily: F.head, fontSize: 26, color: C.earth },
  statL: { fontFamily: F.body, fontSize: 12.5, color: C.muted, textAlign: 'center' },
  ph: { fontFamily: F.head, fontSize: 20, color: C.earth },
  paused: { marginHorizontal: 12, padding: 12, borderRadius: 12, backgroundColor: 'rgba(155,44,44,0.08)', color: C.danger, fontFamily: F.bodySemi, fontSize: 14.5 },
  list: { marginHorizontal: 12, marginTop: 12, backgroundColor: C.paper, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 52, borderBottomWidth: 1, borderColor: C.line },
  rowT: { flex: 1, fontFamily: F.bodySemi, fontSize: 16, color: C.earth },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeT: { fontFamily: F.head, fontSize: 12.5, color: C.depth },
  legal: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep, textDecorationLine: 'underline' },
});
