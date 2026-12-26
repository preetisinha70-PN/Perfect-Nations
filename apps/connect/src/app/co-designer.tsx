// Co-Designers and Principal Designers (23 Dec 2026): everyone who joins is a Co-Designer; Perfect Nations names
// Principal Designers. The title opens nothing. Old links and emails to requests still land here.
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/lang';
import { Badges } from '../components/Badges';
import { Btn } from '../components/ui';

export default function CoDesigner() {
  const t = useT();
  const { session, me } = useAuth();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={st.card}>
        <Badges m={me ?? {}} size="md" />
        <Text style={st.h}>{t(me?.is_chief ? 'You are the Chief Designer' : me?.is_principal ? 'You are a Principal Designer' : session ? 'You are a Co-Designer' : 'Everyone here is a Co-Designer')}</Text>
        <Text style={st.l}>{t('Everyone who joins the Design Studio is a Co-Designer. 100 Founding Co-Designers join by invitation.')}</Text>
        <Text style={st.l}>{t('The Chief Designer, Preeti Sinha, names Principal Designers for what they bring: ideas, expertise and help to others. Titles are an honor, not a key: every Co-Designer sees every deal and every nation’s Design Studio, and can open a private group.')}</Text>
        {!session ? <Btn label={t('Join the Design Studio, free')} onPress={() => router.push('/sign-in')} />
          : <Btn label={t('Open the Design Studio')} onPress={() => router.navigate('/community')} />}
        {me?.is_admin ? <Text style={st.s}>To give a title, open a profile, tap More, then Name Principal Designer or Invite as Founding Co-Designer.</Text> : null}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { padding: 18, borderRadius: 16, borderWidth: 1, borderColor: C.gold, backgroundColor: C.paper, gap: 12, alignItems: 'flex-start' },
  h: { fontFamily: F.head, fontSize: 26, lineHeight: 29, color: C.earth },
  l: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  s: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.muted },
});
