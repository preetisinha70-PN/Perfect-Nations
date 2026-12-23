// One conversation, live. The Co-Designers' Circle (19 Dec 2026) says it is private, and on the phone apps blocks
// screenshots and screen recording while it is open (not possible on the web).
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { C, F } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Room } from '../../components/Room';

function NoScreenshots() {
  usePreventScreenCapture();
  return null;
}

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const { session } = useAuth();
  const [circle, setCircle] = useState(false);
  useEffect(() => {
    if (!session) return;
    supabase.from('conversation_members').update({ last_read_at: new Date().toISOString() }).eq('conversation_id', id).eq('member_id', session.user.id).then(() => {});
    supabase.from('conversations').select('title, is_group, kind, conversation_members(member_id, member:members(display_name))').eq('id', id).maybeSingle().then(({ data }) => {
      const d = data as unknown as { title: string | null; kind?: string | null; conversation_members: { member_id: string; member: { display_name: string } | null }[] } | null;
      if (!d) return;
      if (d.kind === 'co_designers') { setCircle(true); nav.setOptions({ title: 'Co-Designers\u2019 Circle' }); return; }
      const others = d.conversation_members.filter((m) => m.member_id !== session.user.id).map((m) => m.member?.display_name).filter(Boolean);
      nav.setOptions({ title: d.title || others.join(', ') || 'Messages' });
    });
  }, [id, session, nav]);
  if (circle) {
    return (
      <View style={{ flex: 1 }}>
        {Platform.OS !== 'web' ? <NoScreenshots /> : null}
        <View style={st.band}>
          <Ionicons name="lock-closed" size={14} color={C.gold} />
          <Text style={st.bandT}>Private to Co-Designers. Nothing here reaches the Design Studio feed, and no message is sent by email.</Text>
        </View>
        <Room table="messages" field="conversation_id" value={id} emptyLine="The Circle is open. Write to every Co-Designer, in any language: it is shown in English to the others." />
      </View>
    );
  }
  return <Room table="messages" field="conversation_id" value={id} emptyLine="Say hello. Write in any language: it is shown in English to the others." />;
}

const st = StyleSheet.create({
  band: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: C.earth },
  bandT: { fontFamily: F.bodyMed, fontSize: 13, lineHeight: 17, color: 'rgba(244,236,216,0.9)', flex: 1 },
});
