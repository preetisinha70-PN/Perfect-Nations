// One conversation, live. A private room (22 Dec 2026) shows its band and, on a tap, who is in it: the person who runs
// it invites and removes; anyone may leave. On the phone apps a private room blocks screenshots and screen recording
// while it is open (not possible on the web).
import React, { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { C, F } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { MEMBER_LITE, nations } from '../../lib/data';
import type { MemberLite } from '../../lib/types';
import { useAuth } from '../../lib/auth';
import { useT } from '../../lib/lang';
import { notice } from '../../lib/actions';
import { markConversationRead, pendingInvites, removeFromRoom } from '../../lib/rooms';
import type { PendingInvite } from '../../lib/rooms';
import { Avatar, Btn, Empty, Loading, Sheet } from '../../components/ui';
import { Room } from '../../components/Room';

type Conv = { title: string | null; kind: string | null; purpose: string | null; nation_slug: string | null; created_by: string | null; conversation_members: { member_id: string; member: MemberLite | null }[] };

function NoScreenshots() {
  usePreventScreenCapture();
  return null;
}

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const t = useT();
  const { ready, session } = useAuth();
  const [c, setC] = useState<Conv | null | undefined>(undefined);
  const [nation, setNation] = useState('');
  const [wait, setWait] = useState<PendingInvite[]>([]);
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<{ title: string; label: string; go: () => void } | null>(null);
  const uid = session?.user.id;

  const load = useCallback(async () => {
    if (!uid) return;
    markConversationRead(id, uid);
    const { data } = await supabase.from('conversations')
      .select(`title, kind, purpose, nation_slug, created_by, conversation_members(member_id, member:members(${MEMBER_LITE}))`).eq('id', id).maybeSingle();
    const d = (data as unknown as Conv | null) ?? null;
    setC(d);
    if (!d) return;
    const others = d.conversation_members.filter((m) => m.member_id !== uid).map((m) => m.member?.display_name).filter(Boolean);
    nav.setOptions({ title: d.title || others.join(', ') || 'Messages' });
    if (d.kind === 'private_room') {
      if (d.created_by === uid) pendingInvites(id).then(setWait);
      if (d.nation_slug) nations().then((n) => setNation(n.bySlug.get(d.nation_slug!)?.name ?? ''));
    }
  }, [id, uid, nav]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (ready && !session) return <Empty title={t('Messages')} line={t('Sign in to open this conversation.')} action={<Btn label={t('Sign in')} onPress={() => router.replace('/sign-in')} />} />;
  if (c === undefined) return <Loading />;
  // the Co-Designers' Circle is closed for now (22 Dec 2026: one open community)
  if (!c || c.kind === 'co_designers') return <Empty title={t('This conversation is not open to you')} action={<Btn label={t('Messages')} onPress={() => router.replace('/messages')} />} />;
  if (c.kind !== 'private_room') return <Room table="messages" field="conversation_id" value={id} emptyLine="Say hello. Write in any language: it is shown in English to the others." />;

  const runs = c.created_by === uid;
  const out = async (member: string) => {
    const { error } = await removeFromRoom(id, member);
    if (error) notice(t('Not saved'), error.message);
    load();
  };
  const leave = async () => {
    const { error } = await supabase.from('conversation_members').delete().eq('conversation_id', id).eq('member_id', uid!);
    if (error) return notice(t('Not saved'), error.message);
    router.replace('/messages');
  };
  const person = (m: MemberLite | null, mid: string, note: string, act?: { label: string; go: () => void }) => (
    <View key={mid} style={st.row}>
      <Pressable style={st.who} onPress={() => router.push(`/member/${mid}`)}>
        <Avatar m={m} size={36} />
        <View style={{ flex: 1 }}>
          <Text style={st.name} numberOfLines={1}>{m?.display_name ?? t('A Co-Designer')}</Text>
          {note ? <Text style={st.note} numberOfLines={1}>{note}</Text> : null}
        </View>
      </Pressable>
      {act ? <Pressable onPress={act.go} hitSlop={8}><Text style={st.act}>{act.label}</Text></Pressable> : null}
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      {Platform.OS !== 'web' ? <NoScreenshots /> : null}
      <Pressable style={st.band} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Ionicons name="lock-closed" size={16} color={C.gold} />
        <View style={{ flex: 1 }}>
          <Text style={st.bandH}>{[t('Private group'), nation, c.conversation_members.length === 1 ? t('1 Co-Designer') : t('{n} Co-Designers', { n: c.conversation_members.length })].filter(Boolean).join(' · ')}</Text>
          {c.purpose ? <Text style={st.bandT}>{c.purpose}</Text> : null}
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={C.gold} />
      </Pressable>
      {open ? (
        <ScrollView style={st.panel} contentContainerStyle={{ padding: 14, gap: 10 }}>
          {c.conversation_members.map((m) => person(m.member, m.member_id, m.member_id === c.created_by ? t('Runs this group') : m.member?.headline ?? '',
            runs && m.member_id !== uid ? { label: t('Remove'), go: () => setAsk({ title: t('Remove {x} from the group?', { x: m.member?.display_name ?? '' }), label: t('Remove'), go: () => out(m.member_id) }) } : undefined))}
          {runs ? wait.map((w) => person(w.member, w.member_id, t('Invited, not yet answered'), { label: t('Withdraw'), go: () => out(w.member_id) })) : null}
          <View style={st.btns}>
            {runs ? <Btn small label={t('Invite')} onPress={() => router.push(`/new-room?room=${id}`)} /> : null}
            <Btn small kind="line" label={t('Leave the group')} onPress={() => setAsk({
              title: c.conversation_members.length === 1 ? t('Leave? You are the only Co-Designer, so the group and its messages will be deleted.') : runs ? t('Leave? The Co-Designer who has been here longest will run the group.') : t('Leave this group?'),
              label: t('Leave the group'), go: leave })} />
          </View>
          <Text style={st.fine}>{t('Only the people in this group can read it. As everywhere in the app, an automated check reads each message for safety and translates it, and a message that someone reports is seen by Perfect Nations.')}</Text>
        </ScrollView>
      ) : null}
      <Room table="messages" field="conversation_id" value={id} emptyLine="The group is open. Write in any language: it is shown in English to the others." />
      <Sheet open={!!ask} onClose={() => setAsk(null)} title={ask?.title} items={ask ? [{ label: ask.label, danger: true, onPress: ask.go }] : []} />
    </View>
  );
}

const st = StyleSheet.create({
  band: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: C.earth },
  bandH: { fontFamily: F.bodySemi, fontSize: 14.5, lineHeight: 19, color: C.gold },
  bandT: { fontFamily: F.body, fontSize: 14, lineHeight: 18, color: 'rgba(244,236,216,0.9)' },
  panel: { maxHeight: 380, flexGrow: 0, backgroundColor: C.paper, borderBottomWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: F.head, fontSize: 16.5, color: C.earth },
  note: { fontFamily: F.body, fontSize: 13, color: C.muted },
  act: { fontFamily: F.bodySemi, fontSize: 14, color: C.terracotta },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  fine: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
});
