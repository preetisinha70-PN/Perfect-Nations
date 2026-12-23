// Co-Designer: a gold badge that Perfect Nations awards for what a member brings to the Design Studio (22 Dec 2026).
// It opens nothing: every member has the same Design Studio. Old links and emails to requests still land here.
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
        <Badges m={{ is_co_designer: true, is_founding: me?.is_co_designer ? me.is_founding : false }} size="md" />
        <Text style={st.h}>{t(me?.is_co_designer ? 'You are a Co-Designer' : 'The Co-Designer badge')}</Text>
        <Text style={st.l}>{t('Perfect Nations awards this badge to members for what they bring to the Design Studio: ideas, expertise and help to others.')}</Text>
        <Text style={st.l}>{t('It is an honor, not a key. Every member sees every deal and every Data Room, and can open a private room.')}</Text>
        {!session ? <Btn label={t('Join the Design Studio, free')} onPress={() => router.push('/sign-in')} />
          : <Btn label={t('Open the Design Studio')} onPress={() => router.navigate('/community')} />}
        {me?.is_admin ? <Text style={st.s}>To award the badge, open a member’s profile and tap Award the Co-Designer badge.</Text> : null}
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
