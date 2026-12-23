// After joining, or on the next visit of a member whose profile is not complete, the app opens "Introduce yourself"
// once: photo and short bio, and title and organization if they are missing. Not now is always possible; the app asks
// again a week later (Preeti Sinha, 22 Dec 2026: "in thr sign up we need title and organization and a short bio").
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, usePathname } from 'expo-router';
import { useAuth } from '../lib/auth';

export const introKey = (id: string) => 'pn-intro-asked-' + id;
const WEEK = 7 * 86400000;
const STAY = ['/sign-in', '/rules', '/welcome', '/edit-profile'];

export function ProfileGate() {
  const { ready, me } = useAuth();
  const path = usePathname();
  const complete = !!(me?.headline && me?.institution && me?.bio);
  useEffect(() => {
    if (!ready || !me || complete || STAY.includes(path)) return;
    let alive = true;
    AsyncStorage.getItem(introKey(me.id)).then((v) => {
      if (!alive || (v && Date.now() - Number(v) < WEEK)) return;
      AsyncStorage.setItem(introKey(me.id), String(Date.now())).catch(() => {});
      router.push('/welcome');
    }).catch(() => {});
    return () => { alive = false; };
  }, [ready, me?.id, complete, path]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
