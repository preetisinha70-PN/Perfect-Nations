// A new story: one photo and a short caption, seen by members for 24 hours once the AI check has passed.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { Btn } from '../components/ui';

export default function NewStory() {
  const { session, me } = useAuth();
  const [ph, setPh] = useState<{ uri: string; width: number; height: number } | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled) { if (!ph) router.back(); return; }
    const a = r.assets[0];
    setPh({ uri: a.uri, width: a.width, height: a.height });
  };
  useEffect(() => {
    if (!session) { router.replace('/sign-in'); return; }
    if (!me?.accepted_rules_at) { router.replace('/rules'); return; }
    pick();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const share = async () => {
    if (!session || !ph) return;
    setBusy(true);
    try {
      const long = Math.max(ph.width || 0, ph.height || 0);
      const resize = long > 1600 ? [{ resize: ph.width >= ph.height ? { width: 1600 } : { height: 1600 } }] : [];
      const out = await manipulateAsync(ph.uri, resize, { compress: 0.8, format: SaveFormat.JPEG, base64: true });
      const bin = atob(out.base64 ?? '');
      const bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      const path = `${session.user.id}/stories/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const up = await supabase.storage.from('post-photos').upload(path, bytes.buffer, { contentType: 'image/jpeg', upsert: false });
      if (up.error) throw up.error;
      const ins = await supabase.from('stories').insert({ path, width: out.width, height: out.height, caption: caption.trim() });
      if (ins.error) {
        await supabase.storage.from('post-photos').remove([path]);
        throw ins.error;
      }
      notice('Added to your story', 'It is checked before others see it, usually within a minute, and it disappears after 24 hours.');
      router.back();
    } catch (e) {
      notice('Not shared', /row-level security/i.test(String((e as Error)?.message)) ? 'Posting is paused for this account, or you have shared 20 stories today.' : 'The photo could not be uploaded. Check the connection and try again.');
    }
    setBusy(false);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      {ph ? <Image source={{ uri: ph.uri }} style={[st.pic, { aspectRatio: Math.max(0.56, Math.min(1.6, (ph.width || 1) / (ph.height || 1))) }]} contentFit="cover" /> : <View style={[st.pic, { aspectRatio: 0.8 }]} />}
      <Btn small kind="line" label={ph ? 'Choose another photo' : 'Choose a photo'} onPress={pick} style={{ alignSelf: 'flex-start' }} />
      <TextInput value={caption} onChangeText={setCaption} maxLength={200} placeholder="Add a caption (optional)" placeholderTextColor={C.muted} style={st.cap} multiline />
      <Text style={st.note}>Stories stay for 24 hours. Every story is checked before others see it, like every post.</Text>
      <Btn label={busy ? 'Sharing…' : 'Share to your story'} onPress={share} disabled={busy || !ph} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  pic: { width: '100%', borderRadius: 16, backgroundColor: C.depth },
  cap: { minHeight: 60, borderRadius: 14, borderWidth: 1, borderColor: C.gold, backgroundColor: C.paper, padding: 12, fontFamily: F.body, fontSize: 16, color: C.ink, textAlignVertical: 'top' },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.muted },
});
