// The Community Rules, and accepting them.
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Btn } from '../components/ui';

const RULES: [string, string][] = [
  ['Write to be read', 'Posts, comments and messages must be readable words. Gibberish, keyboard mashing and empty posts are not published.'],
  ['No spam or scams', 'No unsolicited promotion, get-rich offers, or requests for money, bank details or passwords.'],
  ['Respect every member', 'No harassment, personal attacks or hate against people for who they are.'],
  ['No threats', 'No threats or incitement to violence, in any language. One threat stops an account from posting.'],
  ['No sexual content', 'Perfect Nations is a professional network.'],
  ['Disagree on the deal, not the person', 'Criticism of governments, institutions and deals is welcome. Argue with facts and sources.'],
];

export default function Rules() {
  const { session, me, refresh } = useAuth();
  const accept = async () => {
    if (!session) return router.replace('/sign-in');
    await supabase.from('members').update({ accepted_rules_at: new Date().toISOString() }).eq('id', session.user.id);
    await refresh();
    router.back();
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
      <Text style={st.h}>Solutions, not blame.</Text>
      <Text style={st.l}>Perfect Nations brings together the people who finance food, water, shelter, energy, education, health and livelihood for every nation. These rules keep it worth reading.</Text>
      {RULES.map(([h, l], i) => (
        <View key={h} style={st.rule}>
          <Text style={st.no}>{String(i + 1).padStart(2, '0')}</Text>
          <View style={{ flex: 1 }}><Text style={st.rh}>{h}</Text><Text style={st.rl}>{l}</Text></View>
        </View>
      ))}
      <Text style={st.h2}>How it is kept</Text>
      <Text style={st.l}>Every item is checked twice: once by the database before it appears, then within about a minute by an AI reviewer that reads every language. Members can report anything; three reports from different members hide an item until Perfect Nations reviews it.</Text>
      <Text style={st.l}>Each item that is refused or hidden is a strike. Three strikes in 30 days pause posting for 30 days. One threat or hateful item pauses posting until Perfect Nations lifts it. The same rules apply to every member, Observers and Co-Designers alike. To appeal, write to contact@perfectnations.com.</Text>
      <Text style={st.l}>Posts, comments and messages are read by the automated reviewer and translated into English for other members. Your email is never shown. You can delete your account at any time from your profile.</Text>
      {session && !me?.accepted_rules_at ? <Btn label="I accept the Community Rules" onPress={accept} /> : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.head, fontSize: 32, color: C.earth },
  h2: { fontFamily: F.head, fontSize: 22, color: C.earth, marginTop: 8 },
  l: { fontFamily: F.body, fontSize: 15.5, lineHeight: 22, color: C.ink },
  rule: { flexDirection: 'row', gap: 12, backgroundColor: C.paper, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.line },
  no: { fontFamily: F.head, fontSize: 24, color: C.goldDeep },
  rh: { fontFamily: F.head, fontSize: 18, color: C.earth },
  rl: { fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.ink, marginTop: 2 },
});
