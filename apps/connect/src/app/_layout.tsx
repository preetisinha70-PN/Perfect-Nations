// Perfect Nations app: the root. Fonts, sign-in state, and the screens above the tabs.
import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import type { ErrorBoundaryProps } from 'expo-router';
import { Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import { BarlowSemiCondensed_400Regular, BarlowSemiCondensed_500Medium, BarlowSemiCondensed_600SemiBold } from '@expo-google-fonts/barlow-semi-condensed';
import { AuthProvider } from '../lib/auth';
import { C, F } from '../lib/theme';
import { chatNames } from '../lib/rooms';
import { LogoTitle } from '../components/LogoTitle';
import { LangProvider } from '../lib/lang';
import { WideShell } from '../components/WideShell';
import { Opening } from '../components/Opening';
import { NationPopProvider } from '../components/NationPop';
import { ProfileGate } from '../components/ProfileGate';

SplashScreen.preventAutoHideAsync().catch(() => {});

// A link straight to a deal or a blueprint still has the feed underneath, so the back arrow always leads home.
export const unstable_settings = { initialRouteName: '(tabs)' };

// If a screen fails, say so (with the reason, to send to Perfect Nations) in place of a blank page.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  // On the web, a page left open while a new version is published asks for a file that has been replaced: load the
  // new version once, quietly, instead of showing an error.
  const msg = String(error?.message ?? error);
  useEffect(() => {
    if (Platform.OS !== 'web' || !/Loading module|ChunkLoadError|dynamically imported module|Importing a module script failed/i.test(msg)) return;
    try {
      const w = globalThis as unknown as { sessionStorage: Storage; location: Location };
      if (w.sessionStorage.getItem('pn-reloaded') !== msg) { w.sessionStorage.setItem('pn-reloaded', msg); w.location.reload(); }
    } catch { /* storage closed: show the screen below */ }
  }, [msg]);
  const b = { minHeight: 46, borderRadius: 23, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 18 };
  return (
    <View style={{ flex: 1, backgroundColor: C.ivory, padding: 24, justifyContent: 'center', gap: 14 }}>
      <Text style={{ fontSize: 24, fontWeight: '700', color: C.earth }}>This screen could not open</Text>
      <Text selectable style={{ fontSize: 14, color: C.muted }}>{String(error?.message ?? error)}</Text>
      <Pressable onPress={retry} style={[b, { backgroundColor: C.gold }]}><Text style={{ fontWeight: '700', color: C.depth }}>TRY AGAIN</Text></Pressable>
      <Pressable onPress={() => router.replace('/')} style={[b, { borderWidth: 1.5, borderColor: C.earth }]}><Text style={{ fontWeight: '700', color: C.earth }}>BACK TO DEALS</Text></Pressable>
    </View>
  );
}

export default function Root() {
  // Phones that draw under the Android navigation bar: keep every screen's bottom edge (and its buttons) above it.
  const insets = useSafeAreaInsets();
  const [loaded] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowSemiCondensed_400Regular, BarlowSemiCondensed_500Medium, BarlowSemiCondensed_600SemiBold });
  useEffect(() => { if (loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if (!loaded) return null;
  const header = {
    headerStyle: { backgroundColor: C.earth },
    headerTintColor: C.ivory,
    headerTitleStyle: { fontFamily: F.head, fontSize: 20, color: C.ivory },
    headerTitle: (p: { children?: React.ReactNode }) => <LogoTitle>{p.children}</LogoTitle>,
    headerShadowVisible: false,
    contentStyle: { backgroundColor: C.ivory, paddingBottom: insets.bottom },
  };
  return (
    <LangProvider>
    <AuthProvider>
      <StatusBar style="light" />
      <NationPopProvider>
      <WideShell>
      <Stack screenOptions={header}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, contentStyle: { backgroundColor: C.ivory } }} />
        <Stack.Screen name="deal/[id]" options={{ title: 'The deal' }} />
        {/* Deal Stories (19 Dec 2026): full screen, on dark, no header */}
        <Stack.Screen name="deal-story/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="landmark/[key]" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade', contentStyle: { backgroundColor: C.depth } }} />
        <Stack.Screen name="register" options={{ title: 'Every deal' }} />
        <Stack.Screen name="dataroom/[slug]" options={{ title: 'Design Studio' }} />
        <Stack.Screen name="reg/[id]" options={{ title: 'The deal' }} />
        <Stack.Screen name="blueprint/[slug]" options={{ title: 'Blueprint' }} />
        <Stack.Screen name="nation/[slug]" options={{ title: '' }} />
        <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
        <Stack.Screen name="chat/[id]" options={({ route }) => ({ title: chatNames.get(String((route.params as { id?: string } | undefined)?.id)) ?? 'Messages' })} />
        <Stack.Screen name="member/[id]" options={{ title: '' }} />
        <Stack.Screen name="compose" options={{ title: 'New post', presentation: 'modal' }} />
        <Stack.Screen name="story-new" options={{ title: 'New story', presentation: 'modal' }} />
        <Stack.Screen name="sign-in" options={{ title: 'Join or sign in', presentation: 'modal' }} />
        <Stack.Screen name="rules" options={{ title: 'Community Rules' }} />
        <Stack.Screen name="edit-profile" options={{ title: 'Your profile' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="connections" options={{ title: 'Connections' }} />
        <Stack.Screen name="people" options={{ title: 'Co-Designers' }} />
        <Stack.Screen name="email-settings" options={{ title: 'Email notifications' }} />
        <Stack.Screen name="co-designer" options={{ title: 'Co-Designers' }} />
        <Stack.Screen name="welcome" options={{ title: 'Your profile', presentation: 'modal' }} />
        <Stack.Screen name="new-room" options={{ title: 'Create a private group', presentation: 'modal' }} />
        <Stack.Screen name="new-message" options={{ title: 'New message', presentation: 'modal' }} />
        <Stack.Screen name="admin" options={{ title: 'Moderation' }} />
        <Stack.Screen name="pipeline" options={{ title: 'PN Pipeline' }} />
        <Stack.Screen name="saved" options={{ title: 'Saved posts' }} />
        <Stack.Screen name="tag/[tag]" options={{ title: 'Hashtag' }} />
        <Stack.Screen name="daily-question" options={{ title: 'Questions' }} />
        <Stack.Screen name="course/[id]" options={{ title: 'Course' }} />
        <Stack.Screen name="lesson/[id]" options={{ title: 'Lesson' }} />
        <Stack.Screen name="courses-live" options={{ title: 'Teach it live', presentation: 'modal' }} />
        <Stack.Screen name="courses-admin" options={{ title: 'Courses (admin)' }} />
        <Stack.Screen name="events" options={{ title: 'Events' }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Event' }} />
        <Stack.Screen name="event-edit" options={{ title: 'Event (admin)' }} />
      </Stack>
      </WideShell>
      </NationPopProvider>
      <ProfileGate />
      <Opening />
    </AuthProvider>
    </LangProvider>
  );
}
