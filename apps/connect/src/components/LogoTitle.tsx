// The Perfect Nations logo (the gold cup, laurels and seven stars) beside the title, in every header of the app.
import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { C, F } from '../lib/theme';

const LOGO = require('../../assets/logo-gold.png');

export function LogoTitle({ children }: { children?: React.ReactNode }) {
  const title = typeof children === 'string' ? children : '';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 300 }}>
      <Image source={LOGO} style={{ width: 30, height: 30 }} contentFit="contain" accessibilityLabel="Perfect Nations logo" />
      {title ? <Text numberOfLines={1} style={{ fontFamily: F.head, fontSize: 20, color: C.ivory, flexShrink: 1, letterSpacing: 0.3 }}>{title}</Text> : null}
    </View>
  );
}
