// Introduce yourself: the second step of joining (22 Dec 2026). A photo and a short bio, both optional; title and
// organization too when the profile does not have them yet.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { useT } from '../lib/lang';
import { Btn, Loading } from '../components/ui';
import { ProfilePhoto } from '../components/ProfilePhoto';

export const BIO_MAX = 200;

export default function Welcome() {
  const t = useT();
  const { ready, session, me } = useAuth();
  if (!ready || (session && !me)) return <Loading />;
  if (!session || !me) return <View style={{ padding: 24 }}><Btn label={t('Join Perfect Nations')} onPress={() => router.replace('/sign-in')} /></View>;
  return <Intro key={me.id} />;
}

function Intro() {
  const t = useT();
  const { me, refresh } = useAuth();
  // what was missing when the screen opened stays on the screen until it closes
  const [ask] = useState({ title: !me!.headline, org: !me!.institution });
  const [title, setTitle] = useState(me!.headline ?? '');
  const [org, setOrg] = useState(me!.institution ?? '');
  const [bio, setBio] = useState(me!.bio ?? '');
  const [busy, setBusy] = useState(false);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from('members').update({
      headline: title.trim() || null, institution: org.trim() || null, bio: bio.trim() || null, updated_at: new Date().toISOString(),
    }).eq('id', me!.id);
    setBusy(false);
    if (error) return notice(t('Not saved'), error.message);
    await refresh();
    leave();
  };
  const any = !!bio.trim() || (ask.title && !!title.trim()) || (ask.org && !!org.trim());
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={st.h}>{t('Introduce yourself.')}</Text>
      <Text style={st.l}>{t('A photo and a few words help the right people find you in the Design Studio.')}</Text>
      <View style={st.photo}>
        <ProfilePhoto size={104} dark={false} />
        <Text style={st.small}>{t('Tap to add your photo')}</Text>
      </View>
      {ask.title ? <TextInput value={title} onChangeText={setTitle} placeholder={t('Title, for example Director of Debt')} placeholderTextColor={C.muted} style={st.input} maxLength={120} /> : null}
      {ask.org ? <TextInput value={org} onChangeText={setOrg} placeholder={t('Organization')} placeholderTextColor={C.muted} style={st.input} maxLength={120} /> : null}
      <Text style={st.label}>{t('What do you work on, and which nations do you care about?')}</Text>
      <TextInput value={bio} onChangeText={setBio} maxLength={BIO_MAX} multiline placeholderTextColor={C.muted} style={[st.input, st.area]}
        placeholder={t('For example: I finance water utilities in East Africa, and care most about Kenya and Malawi.')} />
      <Text style={st.small}>{t('{n} characters left', { n: String(Math.max(0, BIO_MAX - bio.length)) })}</Text>
      <Btn label={busy ? t('One moment…') : t('Save')} onPress={save} disabled={busy || !any} />
      <Btn kind="line" label={t('Not now')} onPress={leave} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.head, fontSize: 30, lineHeight: 32, color: C.earth },
  l: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  photo: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  label: { fontFamily: F.bodySemi, fontSize: 15.5, lineHeight: 20, color: C.earth, marginTop: 2 },
  input: { minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 18, fontFamily: F.body, fontSize: 16.5, color: C.ink },
  area: { minHeight: 104, borderRadius: 18, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  small: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
