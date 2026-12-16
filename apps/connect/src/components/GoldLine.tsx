// The gold line, the section break of perfectnations.com (the Steward-General chose it on 8 Nov 2026 in place of the
// painted botanical seams): one fine gold line, brightest at its centre, where a small gold diamond sits inside an
// outlined one.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { C } from '../lib/theme';

const FADE = [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.74, 0.86, 0.95, 1];
export function GoldLine({ bg = C.ivory, style }: { bg?: string; style?: ViewStyle }) {
  const half = FADE.map((o, i) => <View key={i} style={{ flex: 1, backgroundColor: C.gold, opacity: o }} />);
  return (
    <View style={[st.wrap, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={st.line}>
        {half}
        <View style={{ flex: 2, backgroundColor: '#FBE7A6' }} />
        {[...half].reverse().map((v, i) => React.cloneElement(v, { key: 'r' + i }))}
      </View>
      <View style={[st.outer, { backgroundColor: bg }]} />
      <View style={st.inner} />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { height: 22, justifyContent: 'center', alignItems: 'center' },
  line: { position: 'absolute', left: 0, right: 0, height: 1, flexDirection: 'row' },
  outer: { position: 'absolute', width: 16, height: 16, borderWidth: 1, borderColor: 'rgba(227,194,88,0.85)', transform: [{ rotate: '45deg' }] },
  inner: { position: 'absolute', width: 7, height: 7, backgroundColor: C.gold, transform: [{ rotate: '45deg' }] },
});
