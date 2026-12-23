// The top right of every tab: the bell with unread notifications, and your picture, which opens your profile.
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { Avatar } from './ui';

export function HeaderRight() {
  const { session, me, myNewPhoto } = useAuth();
  const [unread, setUnread] = useState(0);
  const count = useCallback(async () => {
    if (!session) { setUnread(0); return; }
    const { count: n } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null);
    setUnread(n ?? 0);
  }, [session]);
  useFocusEffect(useCallback(() => { count(); }, [count]));
  useEffect(() => {
    if (!session) return;
    const ch = supabase.channel(`bell-${Math.random().toString(36).slice(2, 10)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `member_id=eq.${session.user.id}` }, () => setUnread((n) => n + 1))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [session]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginRight: 14 }}>
      <Pressable onPress={() => router.push(session ? '/people' : '/sign-in')} hitSlop={10} accessibilityLabel="Co-Designers">
        <Ionicons name="people-outline" size={24} color={C.ivory} />
      </Pressable>
      <Pressable onPress={() => router.push(session ? '/notifications' : '/sign-in')} hitSlop={10} accessibilityLabel="Notifications">
        <Ionicons name="notifications-outline" size={23} color={C.ivory} />
        {unread ? (
          <View style={{ position: 'absolute', top: -5, right: -8, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
            <Text style={{ fontFamily: F.head, fontSize: 11, color: C.depth }}>{unread > 9 ? '9+' : unread}</Text>
          </View>
        ) : null}
      </Pressable>
      <Pressable onPress={() => router.push(session ? '/me' : '/sign-in')} hitSlop={8} accessibilityLabel="Your profile">
        {session && me ? <Avatar m={me} size={30} uri={myNewPhoto} /> : <Ionicons name="person-circle-outline" size={28} color={C.ivory} />}
      </Pressable>
    </View>
  );
}
