// Edit your public profile.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { Btn, Chip, Kicker } from '../components/ui';
import { ProfilePhoto } from '../components/ProfilePhoto';

const ROLES = ['government', 'development bank', 'investor', 'bank', 'company', 'foundation', 'civil society', 'academia', 'media', 'student', 'other'];

export default function EditProfile() {
  const { session, me, refresh } = useAuth();
  const [f, setF] = useState({ display_name: '', handle: '', headline: '', institution: '', city: '', country: '', bio: '', role_kind: '' });
  useEffect(() => { if (me) setF({ display_name: me.display_name, handle: me.handle, headline: me.headline ?? '', institution: me.institution ?? '', city: me.city ?? '', country: me.country ?? '', bio: me.bio ?? '', role_kind: me.role_kind ?? '' }); }, [me]);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));
  const save = async () => {
    if (!session) return;
    const handle = f.handle.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,30}$/.test(handle)) return notice('Handle', 'Use 3 to 30 lower-case letters, numbers or underscores.');
    const { error } = await supabase.from('members').update({
      display_name: f.display_name.trim() || me?.display_name, handle, headline: f.headline.trim() || null, institution: f.institution.trim() || null,
      city: f.city.trim() || null, country: f.country.trim() || null, bio: f.bio.trim() || null, role_kind: f.role_kind || null, updated_at: new Date().toISOString(),
    }).eq('id', session.user.id);
    if (error) return notice('Not saved', /duplicate/i.test(error.message) ? 'That handle is taken.' : error.message);
    await refresh();
    router.back();
  };
  const field = (label: string, k: keyof typeof f, max: number, multi = false) => (
    <>
      <Kicker>{label}</Kicker>
      <TextInput value={f[k]} onChangeText={set(k)} maxLength={max} multiline={multi} style={[st.input, multi && { minHeight: 110, textAlignVertical: 'top', paddingTop: 12 }]} placeholderTextColor={C.muted} />
    </>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Kicker>Profile photo</Kicker>
      <View style={st.photo}>
        <ProfilePhoto size={96} dark={false} />
        <Text style={st.tip}>Tap the photo to add or change it. Square photos work best; every photo is checked before others see it.</Text>
      </View>
      {field('Name', 'display_name', 80)}
      {field('Handle', 'handle', 30)}
      {field('Title', 'headline', 120)}
      {field('Organization', 'institution', 120)}
      {field('City', 'city', 80)}
      {field('Country', 'country', 80)}
      <Kicker>You work in</Kicker>
      <Text style={st.tip}>Tap one.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {ROLES.map((r) => <Chip key={r} label={r} tone={f.role_kind === r ? 'earth' : 'line'} onPress={() => set('role_kind')(f.role_kind === r ? '' : r)} />)}
      </ScrollView>
      {field('Short bio', 'bio', 200, true)}
      <Text style={st.tip}>What you work on, and the nations you care about. Up to 200 characters.</Text>
      <Btn label="Save" onPress={save} style={{ marginTop: 10 }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  input: { minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 14, fontFamily: F.body, fontSize: 16, color: C.ink, marginBottom: 6 },
  tip: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: -4 },
  photo: { alignItems: 'center', gap: 12, paddingVertical: 8, marginBottom: 6 },
});
