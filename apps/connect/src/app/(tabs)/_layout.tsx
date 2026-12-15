// The bottom bar: Deals, Nations, Post, Messages, You.
import React from 'react';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { C, F } from '../../lib/theme';
import { useAuth } from '../../lib/auth';

export default function TabsLayout() {
  const { session } = useAuth();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.earth },
        headerTintColor: C.ivory,
        headerTitleStyle: { fontFamily: F.head, fontSize: 21, color: C.ivory, letterSpacing: 0.4 },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: C.depth, borderTopColor: 'rgba(227,194,88,0.35)', paddingTop: 4 },
        tabBarActiveTintColor: C.gold,
        tabBarInactiveTintColor: 'rgba(244,236,216,0.72)',
        tabBarLabelStyle: { fontFamily: F.bodySemi, fontSize: 11.5 },
        sceneStyle: { backgroundColor: C.ivory },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Deals', headerTitle: 'Perfect Nations', tabBarIcon: ({ color, size }) => <Ionicons name="trending-up" size={size} color={color as string} /> }} />
      <Tabs.Screen name="nations" options={{ title: 'Nations', tabBarIcon: ({ color, size }) => <Ionicons name="earth" size={size} color={color as string} /> }} />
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
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles" size={size} color={color as string} /> }} />
      <Tabs.Screen name="me" options={{ title: 'You', tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" size={size} color={color as string} /> }} />
    </Tabs>
  );
}
