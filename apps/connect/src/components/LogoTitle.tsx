// The Perfect Nations logo (the gold cup, laurels and seven stars) beside the title, in every header of the app.
// `over` sets the first words of a long name on a small gold line above the rest (Perfect Nations / Design Studio), so
// the whole name shows on a phone; on a laptop the name runs on one line.
import React from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { C, F } from '../lib/theme';
import { useWide } from './WideShell';

const LOGO = require('../../assets/logo-gold.png');

export function LogoTitle({ children, over }: { children?: React.ReactNode; over?: string }) {
  const wide = useWide();
  const words = typeof children === 'string' ? children : '';
  const stacked = !!over && !wide;
  const title = over && wide ? `${over} ${words}` : words;
  return (
    <View accessible={!!over} accessibilityRole="header" accessibilityLabel={over ? `${over} ${words}` : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 300 }}>
      <Image source={LOGO} style={{ width: 30, height: 30 }} contentFit="contain" accessibilityLabel="Perfect Nations logo" />
      {title ? (
        <View style={{ flexShrink: 1 }}>
          {stacked ? <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontFamily: F.head, fontSize: 13, lineHeight: 16, color: C.gold, letterSpacing: 0.5 }}>{over}</Text> : null}
          <Text numberOfLines={1} maxFontSizeMultiplier={stacked ? 1.2 : undefined} style={[{ fontFamily: F.head, fontSize: 20, color: C.ivory, flexShrink: 1, letterSpacing: 0.3 }, stacked && { lineHeight: 23 }]}>{title}</Text>
        </View>
      ) : null}
    </View>
  );
}
