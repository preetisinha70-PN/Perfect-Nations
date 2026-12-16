// Email notifications: how often a member's notifications and topic alerts also come by email, from
// contact@perfectnations.com. As they happen (bundled), once a day at 8 am New York time, or never.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { useT } from '../lib/lang';
import { Btn, Empty } from '../components/ui';

const CHOICES: [string, string, string][] = [
  ['instant', 'As they happen', 'New notifications arrive in one email, at most one every five minutes.'],
  ['daily', 'Once a day', 'One summary each morning at 8 am New York time.'],
  ['off', 'Never', 'Notifications stay in the app only.'],
];

export default function EmailSettings() {
  const t = useT();
  const { session } = useAuth();
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    if (!session) return;
    supabase.from('members').select('email_notes').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => setV((data as { email_notes: string } | null)?.email_notes ?? 'instant'));
  }, [session]);
  if (!session) return <Empty title={t('Email notifications')} line={t('Join Perfect Nations to choose your email notifications.')} action={<Btn label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} />} />;
  const pick = async (k: string) => {
    const before = v;
    setV(k);
    const { error } = await supabase.from('members').update({ email_notes: k }).eq('id', session.user.id);
    if (error) { setV(before); notice(t('Not saved'), error.message); }
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>
      <Text style={st.lead}>{t('Your notifications and topic alerts also come by email from contact@perfectnations.com, to {e}.', { e: session.user.email ?? '' })}</Text>
      {CHOICES.map(([k, h, l]) => (
        <Pressable key={k} onPress={() => pick(k)} style={[st.opt, v === k && st.on]}>
          <Ionicons name={v === k ? 'radio-button-on' : 'radio-button-off'} size={22} color={v === k ? C.goldDeep : C.muted} />
          <View style={{ flex: 1 }}>
            <Text style={st.h}>{t(h)}</Text>
            <Text style={st.l}>{t(l)}</Text>
          </View>
        </Pressable>
      ))}
      <Text style={st.note}>{t('Emails say who did what and link to the app. The words of your messages are never sent by email.')}</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  lead: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink, marginBottom: 4 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  on: { borderColor: C.gold, backgroundColor: '#FBF3DC' },
  h: { fontFamily: F.head, fontSize: 18, color: C.earth },
  l: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.muted, marginTop: 1 },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.muted, marginTop: 6 },
});
