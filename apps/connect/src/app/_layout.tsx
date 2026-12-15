// Perfect Nations app: the root. Fonts, sign-in state, and the screens above the tabs.
import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import { BarlowSemiCondensed_400Regular, BarlowSemiCondensed_500Medium, BarlowSemiCondensed_600SemiBold } from '@expo-google-fonts/barlow-semi-condensed';
import { AuthProvider } from '../lib/auth';
import { C, F } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const [loaded] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowSemiCondensed_400Regular, BarlowSemiCondensed_500Medium, BarlowSemiCondensed_600SemiBold });
  useEffect(() => { if (loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if (!loaded) return null;
  const header = {
    headerStyle: { backgroundColor: C.earth },
    headerTintColor: C.ivory,
    headerTitleStyle: { fontFamily: F.head, fontSize: 20, color: C.ivory },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: C.ivory },
  };
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack screenOptions={header}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="deal/[id]" options={{ title: 'Deal room' }} />
        <Stack.Screen name="nation/[slug]" options={{ title: '' }} />
        <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Messages' }} />
        <Stack.Screen name="member/[id]" options={{ title: '' }} />
        <Stack.Screen name="compose" options={{ title: 'New post', presentation: 'modal' }} />
        <Stack.Screen name="sign-in" options={{ title: 'Join Perfect Nations', presentation: 'modal' }} />
        <Stack.Screen name="rules" options={{ title: 'Community Rules' }} />
        <Stack.Screen name="edit-profile" options={{ title: 'Your profile' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="connections" options={{ title: 'Connections' }} />
        <Stack.Screen name="new-message" options={{ title: 'New message', presentation: 'modal' }} />
        <Stack.Screen name="admin" options={{ title: 'Moderation' }} />
      </Stack>
    </AuthProvider>
  );
}
