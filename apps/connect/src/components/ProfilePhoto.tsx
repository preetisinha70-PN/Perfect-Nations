// The member's own photo on You and Edit profile: tap it (or the gold camera) to add, change or remove it.
// A new photo shows at once for the member, marked "Being checked" until the AI check passes (19 Dec 2026).
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { notice } from '../lib/actions';
import { chooseProfilePhoto, removeProfilePhoto } from '../lib/profilePhoto';
import { Avatar, Sheet } from './ui';

export function ProfilePhoto({ size = 84, dark = true }: { size?: number; dark?: boolean }) {
  const { session, me, myNewPhoto, setMyNewPhoto, refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!session || !me) return <Avatar m={me} size={size} />;
  const has = !!(me.avatar_path || myNewPhoto);

  const choose = async () => {
    setBusy(true);
    try {
      const uri = await chooseProfilePhoto(session.user.id);
      if (uri) { setMyNewPhoto(uri); await refresh(); }
    } catch (e) {
      notice('Photo not added', (e as Error)?.message || 'Try again.');
    }
    setBusy(false);
  };
  const remove = async () => {
    setBusy(true);
    try { await removeProfilePhoto(); setMyNewPhoto(null); await refresh(); } catch (e) { notice('Photo not removed', (e as Error)?.message); }
    setBusy(false);
  };
  const cam = Math.max(28, Math.round(size * 0.34));

  return (
    <View style={{ alignItems: 'center' }}>
      <Pressable onPress={() => (has ? setOpen(true) : choose())} disabled={busy} accessibilityRole="button"
        accessibilityLabel={has ? 'Change or remove your profile photo' : 'Add a profile photo'}>
        <Avatar m={me} size={size} uri={myNewPhoto} />
        <View style={[st.cam, { width: cam, height: cam, borderRadius: cam / 2, borderColor: dark ? C.earth : C.paper }]}>
          {busy ? <ActivityIndicator size="small" color={C.depth} /> : <Ionicons name="camera" size={Math.round(cam * 0.52)} color={C.depth} />}
        </View>
      </Pressable>
      {myNewPhoto ? (
        <View style={st.wait}>
          <Ionicons name="shield-checkmark-outline" size={13} color={dark ? C.gold : C.earth} />
          <Text style={[st.waitT, { color: dark ? 'rgba(244,236,216,0.9)' : C.muted }]}>Being checked: others see it within about a minute</Text>
        </View>
      ) : !has ? (
        <Text style={[st.add, { color: dark ? C.gold : C.earth }]} onPress={choose}>Add a profile photo</Text>
      ) : null}
      <Sheet open={open} onClose={() => setOpen(false)} title="Profile photo" items={[
        { label: 'Choose a new photo', onPress: choose },
        { label: 'Remove photo', danger: true, onPress: remove },
      ]} />
    </View>
  );
}

const st = StyleSheet.create({
  cam: { position: 'absolute', right: -2, bottom: -2, backgroundColor: C.gold, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  wait: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  waitT: { fontFamily: F.body, fontSize: 12.5 },
  add: { fontFamily: F.bodySemi, fontSize: 14, marginTop: 8, textDecorationLine: 'underline' },
});
