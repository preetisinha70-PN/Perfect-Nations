// Notifications: likes, comments, mentions, connection requests, and notices from the Community Rules. The
// Steward-General is also told when the morning's Question of the Day drafts are ready.
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, ago } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { MEMBER_LITE } from '../lib/data';
import type { MemberLite } from '../lib/types';
import { Avatar, Empty, Loading } from '../components/ui';
import { decideCoDesigner, pendingRequests } from '../lib/tiers';
import type { CoRequest } from '../lib/tiers';

type Note = { id: number; kind: string; post_id: string | null; wire_id: string | null; event_id: string | null; nation_slug?: string | null; body: string | null; created_at: string; read_at: string | null; actor: MemberLite | null };
const WORDS: Record<string, string> = { like: 'reacted to your post', repost: 'reposted your post', comment: 'commented on your post', connect_request: 'asked to connect', connect_accept: 'accepted your request to connect', room_reply: 'replied in a deal room', co_designer_request: 'asked to become a Co-Designer', mention: 'mentioned you', course_request: 'asked about a course', event_request: 'registered for an event' };

export default function Notifications() {
  const { session, me } = useAuth();
  const [rows, setRows] = useState<Note[] | null>(null);
  // Co-Designer requests are answered right here (her choice, 19 Dec 2026): pending requests by member.
  // Only the Steward-General (an admin) decides, so only she sees the buttons.
  const [reqs, setReqs] = useState<Map<string, CoRequest>>(new Map());
  const [done, setDone] = useState<Record<string, 'approved' | 'declined'>>({});
  useEffect(() => {
    if (!session || !me?.is_admin) return;
    pendingRequests().then((r) => setReqs(new Map(r.map((q) => [q.member_id, q]))));
  }, [session, me?.is_admin]);
  const decide = async (memberId: string, approve: boolean) => {
    const q = reqs.get(memberId);
    if (!q) return;
    setDone((o) => ({ ...o, [memberId]: approve ? 'approved' : 'declined' }));
    const { error } = await decideCoDesigner(q.id, approve);
    if (error) setDone((o) => { const n = { ...o }; delete n[memberId]; return n; });
  };
  useEffect(() => {
    if (!session) return;
    supabase.from('notifications').select(`id, kind, post_id, wire_id, event_id, nation_slug, body, created_at, read_at, actor:members!notifications_actor_id_fkey(${MEMBER_LITE})`)
      .order('created_at', { ascending: false }).limit(100)
      .then(async ({ data }) => {
        setRows((data as unknown as Note[]) ?? []);
        await supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null).eq('member_id', session.user.id);
      });
  }, [session]);
  if (!rows) return <Loading />;
  return (
    <FlatList
      data={rows}
      keyExtractor={(n) => String(n.id)}
      ListHeaderComponent={
        <Pressable onPress={() => router.push('/email-settings')} style={st.mail}>
          <Ionicons name="mail-outline" size={18} color={C.goldDeep} />
          <Text style={st.mailT}>Your notifications also come by email. Change how often ›</Text>
        </Pressable>
      }
      ListEmptyComponent={<Empty title="Nothing yet" line="Likes, comments, requests to connect, new deals for your topics and event reminders appear here." />}
      renderItem={({ item: n }) => (
        <Pressable style={[st.row, !n.read_at && { backgroundColor: 'rgba(227,194,88,0.14)' }]}
          onPress={() => (n.kind === 'pipeline' && n.nation_slug ? router.push(`/dataroom/${n.nation_slug}`) : n.event_id ? router.push(`/event/${n.event_id}`) : n.post_id ? router.push(`/post/${n.post_id}`) : n.wire_id ? router.push(`/deal/${n.wire_id}`) : n.kind.startsWith('connect') ? router.push('/connections') : n.kind.startsWith('co_designer') ? router.push('/co-designer') : n.kind === 'daily_question' ? router.push('/daily-question') : n.kind === 'course_request' ? router.push('/courses-admin') : n.kind === 'course_place' ? router.push('/courses') : null)}>
          {n.kind === 'moderation' ? <View style={st.mod}><Ionicons name="shield-checkmark" size={20} color={C.paper} /></View>
            : n.kind === 'topic' ? <View style={[st.mod, { backgroundColor: C.gold }]}><Ionicons name="notifications" size={20} color={C.depth} /></View>
            : n.kind === 'pipeline' ? <View style={[st.mod, { backgroundColor: C.gold }]}><Ionicons name="trending-up" size={20} color={C.depth} /></View>
            : n.kind === 'co_designer' ? <View style={[st.mod, { backgroundColor: C.gold }]}><Ionicons name="ribbon" size={20} color={C.depth} /></View>
            : n.kind === 'daily_question' ? <View style={[st.mod, { backgroundColor: C.gold }]}><Ionicons name="sunny" size={20} color={C.depth} /></View>
            : n.kind === 'course_place' ? <View style={[st.mod, { backgroundColor: C.gold }]}><Ionicons name="school" size={20} color={C.depth} /></View>
            : n.kind.startsWith('event_') && n.kind !== 'event_request' ? <View style={[st.mod, { backgroundColor: n.kind === 'event_cancelled' ? C.terracotta : C.gold }]}><Ionicons name={n.kind === 'event_reminder' ? 'alarm' : n.kind === 'event_after' ? 'document-text' : n.kind === 'event_cancelled' ? 'close' : 'calendar'} size={20} color={n.kind === 'event_cancelled' ? C.paper : C.depth} /></View>
            : <Avatar m={n.actor} size={40} />}
          <View style={{ flex: 1 }}>
            <Text style={st.t}>{n.kind === 'moderation' || n.kind === 'topic' || n.kind === 'pipeline' || n.kind === 'co_designer' || n.kind === 'daily_question' || n.kind === 'course_place' || (n.kind.startsWith('event_') && n.kind !== 'event_request') ? n.body : <><Text style={st.b}>{n.actor?.display_name ?? 'A member'}</Text> {n.kind === 'co_designer_request' || n.kind === 'course_request' || n.kind === 'event_request' ? (n.body ?? WORDS[n.kind]) : (WORDS[n.kind] ?? '')}</>}</Text>
            <Text style={st.time}>{ago(n.created_at)}</Text>
            {n.kind === 'co_designer_request' && n.actor && done[n.actor.id] ? (
              <Text style={st.decided}>{done[n.actor.id] === 'approved' ? 'Approved: now a Co-Designer' : 'Declined'}</Text>
            ) : n.kind === 'co_designer_request' && n.actor && reqs.has(n.actor.id) ? (
              <>
                {reqs.get(n.actor.id)?.note ? <Text style={st.why} numberOfLines={4}>{reqs.get(n.actor.id)!.note}</Text> : null}
                <View style={st.acts}>
                  <Pressable style={[st.act, st.actYes]} onPress={() => decide(n.actor!.id, true)} accessibilityLabel={`Approve ${n.actor.display_name}`}>
                    <Ionicons name="checkmark" size={16} color={C.depth} /><Text style={st.actYesT}>Approve</Text>
                  </Pressable>
                  <Pressable style={st.act} onPress={() => decide(n.actor!.id, false)} accessibilityLabel={`Decline ${n.actor.display_name}`}>
                    <Text style={st.actT}>Decline</Text>
                  </Pressable>
                </View>
              </>
            ) : null}
          </View>
        </Pressable>
      )}
    />
  );
}

const st = StyleSheet.create({
  mail: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#FBF3DC', borderBottomWidth: 1, borderColor: C.line },
  mailT: { fontFamily: F.bodyMed, fontSize: 14, color: C.goldDeep, flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line },
  mod: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.terracotta, alignItems: 'center', justifyContent: 'center' },
  t: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.ink },
  b: { fontFamily: F.bodySemi, color: C.earth },
  time: { fontFamily: F.body, fontSize: 12, color: C.muted, marginTop: 2 },
  why: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.ink, marginTop: 6, padding: 8, borderRadius: 10, backgroundColor: C.ivory },
  acts: { flexDirection: 'row', gap: 8, marginTop: 8 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, minHeight: 34, borderRadius: 17, borderWidth: 1.5, borderColor: C.earth },
  actYes: { backgroundColor: C.gold, borderColor: C.gold },
  actYesT: { fontFamily: F.bodySemi, fontSize: 14, color: C.depth },
  actT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  decided: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.goldDeep, marginTop: 6 },
});
