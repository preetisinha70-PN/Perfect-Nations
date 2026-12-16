// The opening screen: the Perfect Nations logo (the gold cup, laurels and seven stars), the name and the line, for a
// moment as the app opens, then a soft fade. On the web, once a visit. (The golden planet heads the Nations tab.)
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { C, F } from '../lib/theme';

const LOGO = require('../../assets/logo-512.png');

export function Opening() {
  const [show, setShow] = useState(() => {
    if (Platform.OS !== 'web') return true;
    try { return (globalThis as unknown as { sessionStorage: Storage }).sessionStorage.getItem('pn-opened') !== '1'; } catch { return true; }
  });
  const fade = useRef(new Animated.Value(1)).current;
  const grow = useRef(new Animated.Value(0.9)).current;
  useEffect(() => {
    if (!show) return;
    Animated.timing(grow, { toValue: 1, duration: 900, useNativeDriver: Platform.OS !== 'web' }).start();
    try { if (Platform.OS === 'web') (globalThis as unknown as { sessionStorage: Storage }).sessionStorage.setItem('pn-opened', '1'); } catch { /* fine */ }
    const t = setTimeout(() => {
      Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: Platform.OS !== 'web' }).start(() => setShow(false));
    }, 1300);
    return () => clearTimeout(t);
  }, [show, fade, grow]);
  if (!show) return null;
  return (
    <Animated.View style={[st.wrap, { opacity: fade }]} pointerEvents="none">
      <View style={st.glow} />
      <Animated.View style={{ transform: [{ scale: grow }] }}>
        <Image source={LOGO} style={st.logo} contentFit="contain" accessibilityLabel="Perfect Nations logo" />
      </Animated.View>
      <Text style={st.name}>Perfect Nations</Text>
      <Text style={st.line}>The deal flow of development finance</Text>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.earth, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  glow: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(227,194,88,0.08)', marginTop: -70 },
  logo: { width: 190, height: 190 },
  name: { fontFamily: F.head, fontSize: 34, color: C.gold, marginTop: 22, letterSpacing: 0.5 },
  line: { fontFamily: F.body, fontSize: 15.5, color: 'rgba(244,236,216,0.85)', marginTop: 4 },
});
