// Join Perfect Nations (new members) or sign in (members who have joined). New members give their name, their city and
// country (required), their title and organization (optional), and accept the Community Rules.
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { notice, openLegal } from '../lib/actions';
import { Btn } from '../components/ui';
import { nations } from '../lib/data';
import { TierRings } from '../components/TierRings';

export default function SignIn() {
  const params = useLocalSearchParams<{ as?: string }>();
  const [mode, setMode] = useState<'join' | 'in'>('join');
  // v17 Dec 2026: join as a member, or as a member who then asks to become a Co-Designer
  const [asCo, setAsCo] = useState(params.as === 'co');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [all, setAll] = useState<string[]>([]);
  useEffect(() => { nations().then((n) => setAll(n.list.map((x) => x.name).sort((a, b) => a.localeCompare(b)))); }, []);
  const exact = useMemo(() => all.find((n) => n.toLowerCase() === country.trim().toLowerCase()), [all, country]);
  const hints = useMemo(() => {
    const q = country.trim().toLowerCase();
    if (!q || exact) return [];
    return [...all.filter((n) => n.toLowerCase().startsWith(q)), ...all.filter((n) => !n.toLowerCase().startsWith(q) && n.toLowerCase().includes(q))].slice(0, 5);
  }, [all, country, exact]);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [rules, setRules] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const go = async () => {
    setBusy(true);
    if (mode === 'join') {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pw, options: { data: { display_name: name.trim(), title: title.trim(), organization: org.trim(), city: city.trim(), country: exact ?? country.trim(), wants_co_designer: asCo }, emailRedirectTo: Platform.OS === 'web' ? window.location.origin + window.location.pathname.replace(/sign-in\/?$/, '') : Linking.createURL('/') } });
      setBusy(false);
      if (error) return notice('Could not join', error.message);
      if (data.session) {
        await supabase.from('members').update({ accepted_rules_at: new Date().toISOString() }).eq('id', data.session.user.id);
        router.back();
      } else setSent(true);
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
      setBusy(false);
      if (error) return notice('Could not sign in', error.message);
      const { data: m } = await supabase.from('members').select('accepted_rules_at').eq('id', data.user.id).maybeSingle();
      if (m && !m.accepted_rules_at) router.replace('/rules');
      else router.back();
    }
  };

  if (sent) {
    return (
      <View style={{ padding: 24, gap: 12 }}>
        <Text style={st.h}>Check your email</Text>
        <Text style={st.l}>A link to confirm {email.trim()} is on its way. Open it on this phone, then sign in here.{asCo ? ' After you sign in, the app opens your request to become a Co-Designer.' : ''}</Text>
        <Btn label="Sign in" onPress={() => { setSent(false); setMode('in'); }} />
      </View>
    );
  }
  const ok = mode === 'in' ? email.includes('@') && pw.length >= 8 : name.trim().length > 1 && city.trim().length > 1 && !!exact && email.includes('@') && pw.length >= 8 && rules;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={st.k}>Perfect Nations</Text>
      <Text style={st.h}>{mode === 'join' ? 'Join Perfect Nations.' : 'Welcome back.'}</Text>
      <Text style={st.lead}>{mode === 'join' ? 'Joining is for new members, and free. Already a member? Tap Sign in.' : 'For members who have already joined. New here? Tap New member.'}</Text>
      {/* 19 Dec 2026: the three circles of the community, as rings (her request) */}
      {mode === 'join' ? <TierRings onCo={() => setAsCo(true)} /> : null}
      <View style={st.tabs}>
        <Pressable onPress={() => setMode('join')} style={[st.tab, mode === 'join' && st.tabOn]}><Text style={[st.tabT, mode === 'join' && st.tabTOn]}>New member</Text></Pressable>
        <Pressable onPress={() => setMode('in')} style={[st.tab, mode === 'in' && st.tabOn]}><Text style={[st.tabT, mode === 'in' && st.tabTOn]}>Sign in</Text></Pressable>
      </View>
      {mode === 'join' ? (
        <>
          <Text style={st.asK}>Join as</Text>
          <View style={st.asRow}>
            <Pressable onPress={() => setAsCo(false)} style={[st.as, !asCo && st.asOn]}>
              <Text style={[st.asH, !asCo && st.asHOn]}>A member</Text>
              <Text style={[st.asL, !asCo && st.asLOn]}>Free, at once</Text>
            </Pressable>
            <Pressable onPress={() => setAsCo(true)} style={[st.as, asCo && st.asOn]}>
              <Text style={[st.asH, asCo && st.asHOn]}>A Co-Designer</Text>
              <Text style={[st.asL, asCo && st.asLOn]}>Join, then ask</Text>
            </Pressable>
          </View>
          {asCo ? <Text style={st.small2}>You join free as a member first. Once you are in, the app asks who you are and why you want to co-design, and Perfect Nations replies in the app and by email.</Text> : null}
          <TextInput value={name} onChangeText={setName} placeholder="Your full name" placeholderTextColor={C.muted} style={st.input} autoComplete="name" maxLength={80} />
          <TextInput value={title} onChangeText={setTitle} placeholder="Title (optional), for example Director of Debt" placeholderTextColor={C.muted} style={st.input} autoComplete="organization-title" maxLength={120} />
          <TextInput value={org} onChangeText={setOrg} placeholder="Organization (optional)" placeholderTextColor={C.muted} style={st.input} autoComplete="organization" maxLength={120} />
          <TextInput value={city} onChangeText={setCity} placeholder="City" placeholderTextColor={C.muted} style={st.input} maxLength={80} />
          <TextInput value={country} onChangeText={setCountry} placeholder="Country" placeholderTextColor={C.muted} style={[st.input, exact ? st.okIn : null]} autoComplete="country" maxLength={80} />
          {hints.length ? (
            <View style={st.hints}>
              {hints.map((h) => <Pressable key={h} onPress={() => setCountry(h)} style={st.hint}><Text style={st.hintT}>{h}</Text></Pressable>)}
            </View>
          ) : country.trim() && !exact ? <Text style={st.small2}>Choose your country from the list as it appears.</Text> : null}
          <Text style={st.small2}>City and country are required. Title and organization help members find you.</Text>
        </>
      ) : null}
      <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={C.muted} style={st.input} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <View style={st.pwBox}>
        <TextInput value={pw} onChangeText={setPw} placeholder="Password (8 characters or more)" placeholderTextColor={C.muted} style={[st.input, st.pwInput]}
          secureTextEntry={!showPw} autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'join' ? 'new-password' : 'current-password'} />
        <Pressable onPress={() => setShowPw(!showPw)} style={st.eye} hitSlop={10} accessibilityLabel={showPw ? 'Hide the password' : 'Show the password'}>
          <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={22} color={C.earth} />
        </Pressable>
      </View>
      {mode === 'join' ? (
        <Pressable style={st.check} onPress={() => setRules(!rules)}>
          <Ionicons name={rules ? 'checkbox' : 'square-outline'} size={24} color={rules ? C.goldDeep : C.muted} />
          <Text style={st.checkT}>I accept the <Text style={st.link} onPress={() => router.push('/rules')}>Community Rules</Text>, the <Text style={st.link} onPress={() => openLegal('terms')}>Terms of Use</Text> and the <Text style={st.link} onPress={() => openLegal('privacy')}>Privacy Policy</Text>: no gibberish, spam, scams, harassment, hate, threats or sexual content. Breaking them pauses posting.</Text>
        </Pressable>
      ) : null}
      <Btn label={busy ? 'One moment…' : mode === 'join' ? 'Join Perfect Nations' : 'Sign in'} onPress={go} disabled={!ok || busy} />
      <Text style={st.small}>Membership is free. Your email is never shown to other members. <Text style={st.link} onPress={() => openLegal('privacy')}>Privacy Policy</Text></Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  asK: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  asRow: { flexDirection: 'row', gap: 10 },
  as: { flex: 1, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  asOn: { backgroundColor: C.earth, borderColor: C.earth },
  asH: { fontFamily: F.head, fontSize: 18, color: C.earth },
  asHOn: { color: C.gold },
  asL: { fontFamily: F.body, fontSize: 13.5, color: C.muted, marginTop: 2 },
  asLOn: { color: 'rgba(244,236,216,0.85)' },
  k: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.8, textTransform: 'uppercase', color: C.terracotta },
  h: { fontFamily: F.head, fontSize: 30, lineHeight: 32, color: C.earth },
  lead: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink, marginTop: -4 },
  l: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  tabs: { flexDirection: 'row', gap: 8, marginVertical: 4 },
  tab: { flex: 1, minHeight: 40, borderRadius: 20, borderWidth: 1, borderColor: C.earth, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.earth },
  tabT: { fontFamily: F.head, fontSize: 16, color: C.earth, textTransform: 'uppercase', letterSpacing: 0.6 },
  tabTOn: { color: C.gold },
  input: { minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 18, fontFamily: F.body, fontSize: 16.5, color: C.ink },
  pwBox: { justifyContent: 'center' },
  pwInput: { paddingRight: 48 },
  eye: { position: 'absolute', right: 14, height: 44, justifyContent: 'center' },
  check: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  checkT: { flex: 1, fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.ink },
  link: { color: C.goldDeep, fontFamily: F.bodySemi, textDecorationLine: 'underline' },
  small: { fontFamily: F.body, fontSize: 13, color: C.muted, textAlign: 'center' },
  tiers: { padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  small2: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: -4 },
  okIn: { borderColor: C.gold },
  hints: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -4 },
  hint: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: C.earth, backgroundColor: C.paper },
  hintT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
});
