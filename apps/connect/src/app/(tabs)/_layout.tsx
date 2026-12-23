// The bottom bar: Deals, Design Studio, Post, Nations, Courses, Messages (You is reached from the header).
// Preeti Sinha, 22 Dec 2026: the Community tab is the Design Studio, and its header reads Perfect Nations Design Studio.
// Its place in the bar is a little wider, so the name shows whole. The address stays /community, so old links open.
import React from 'react';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import { LogoTitle } from '../../components/LogoTitle';
import { HeaderRight } from '../../components/HeaderRight';
import { useWide } from '../../components/WideShell';

export default function TabsLayout() {
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const pad = Math.max(insets.bottom, 8);
  const wide = useWide(); // on a laptop the menu is the left-hand column
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.earth },
        headerTintColor: C.ivory,
        headerTitleStyle: { fontFamily: F.head, fontSize: 21, color: C.ivory, letterSpacing: 0.4 },
        headerTitle: (p) => <LogoTitle>{p.children}</LogoTitle>,
        headerRight: () => <HeaderRight />,
        headerShadowVisible: false,
        tabBarStyle: wide ? { display: 'none' } : { backgroundColor: C.depth, borderTopColor: 'rgba(227,194,88,0.35)', height: 64 + pad, paddingTop: 6, paddingBottom: pad },
        tabBarItemStyle: { height: 58 },
        tabBarIconStyle: { marginTop: 0 },
        tabBarActiveTintColor: C.gold,
        tabBarInactiveTintColor: 'rgba(244,236,216,0.72)',
        tabBarLabelStyle: { fontFamily: F.bodySemi, fontSize: 12, lineHeight: 18, marginTop: 0, marginHorizontal: -4, flexShrink: 0 },
        sceneStyle: { backgroundColor: C.ivory },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Deals', headerTitle: () => <LogoTitle>Perfect Nations</LogoTitle>, tabBarIcon: ({ color, size }) => <Ionicons name="trending-up" size={size} color={color as string} /> }} />
      <Tabs.Screen name="community" options={{ title: 'Design Studio', headerTitle: () => <LogoTitle over="Perfect Nations">Design Studio</LogoTitle>, tabBarItemStyle: { height: 58, flex: 1.4 }, tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color as string} /> }} />
      <Tabs.Screen
        name="post"
        options={{
          title: 'Post',
          tabBarIcon: () => (
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', marginTop: -2 }}>
              <Ionicons name="add" size={28} color={C.depth} />
            </View>
          ),
          tabBarLabel: () => null,
        }}
        listeners={{ tabPress: (e) => { e.preventDefault(); router.push(session ? '/compose' : '/sign-in'); } }}
      />
      <Tabs.Screen name="nations" options={{ title: 'Nations', tabBarIcon: ({ color, size }) => <Ionicons name="earth" size={size} color={color as string} /> }} />
      <Tabs.Screen name="courses" options={{ title: 'Courses', tabBarIcon: ({ color, size }) => <Ionicons name="school" size={size} color={color as string} /> }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarItemStyle: { height: 58, flex: 1.12 }, tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles" size={size} color={color as string} /> }} />
      <Tabs.Screen name="me" options={{ title: 'You', href: null }} />
    </Tabs>
  );
}
