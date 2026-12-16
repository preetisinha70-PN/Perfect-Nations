// One conversation, live.
import React, { useEffect } from 'react';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { Room } from '../../components/Room';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const { session } = useAuth();
  useEffect(() => {
    if (!session) return;
    supabase.from('conversation_members').update({ last_read_at: new Date().toISOString() }).eq('conversation_id', id).eq('member_id', session.user.id).then(() => {});
    supabase.from('conversations').select('title, is_group, conversation_members(member_id, member:members(display_name))').eq('id', id).maybeSingle().then(({ data }) => {
      const d = data as unknown as { title: string | null; conversation_members: { member_id: string; member: { display_name: string } | null }[] } | null;
      if (!d) return;
      const others = d.conversation_members.filter((m) => m.member_id !== session.user.id).map((m) => m.member?.display_name).filter(Boolean);
      nav.setOptions({ title: d.title || others.join(', ') || 'Messages' });
    });
  }, [id, session, nav]);
  return <Room table="messages" field="conversation_id" value={id} emptyLine="Say hello. Write in any language: it is shown in English to the others." />;
}
