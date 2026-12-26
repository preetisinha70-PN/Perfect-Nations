// Create a private group: at the top of the Design Studio and of Messages, for every Co-Designer.
// Preeti Sinha, 25 Dec 2026: "make it clear to every codesigner that they can create private group". What the app
// called a private room is a private group on every screen; the code and the database keep the word room.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { useT } from '../lib/lang';

export function GroupCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <Pressable style={[st.card, style]} onPress={() => router.push('/new-room')} accessibilityRole="button" accessibilityLabel={t('Create a private group')}>
      <View style={st.icon}><Ionicons name="lock-closed" size={18} color={C.depth} /></View>
      <View style={{ flex: 1 }}>
        <Text style={st.h}>{t('Create a private group')}</Text>
        <Text style={st.l}>{t('Invite your connections to talk in private. Only the people you invite can see it.')}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={C.gold} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: C.earth, borderWidth: 1.5, borderColor: C.gold },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  h: { fontFamily: F.head, fontSize: 19, lineHeight: 22, color: C.ivory },
  l: { fontFamily: F.body, fontSize: 14, lineHeight: 18, color: 'rgba(244,236,216,0.88)', marginTop: 1 },
});
