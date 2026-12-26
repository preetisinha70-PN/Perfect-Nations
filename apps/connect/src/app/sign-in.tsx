// Join Perfect Nations (new members) or sign in (members who have joined). New members give their name, title,
// organization, city and country, all required, as LinkedIn asks (22 Dec 2026); a student gives a university or school, and
// someone who works alone chooses Independent. Photo and short bio come next, on /welcome.
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { notice, openLegal } from '../lib/actions';
import { Btn } from '../components/ui';
import { nations } from '../lib/data';

type Work = 'org' | 'student' | 'independent';
const WORK: [Work, string][] = [['org', 'At an organization'], ['student', 'Student'], ['independent', 'Independent']];

export default function SignIn() {
  const [mode, setMode] = useState<'join' | 'in'>('join');
  const [work, setWork] = useState<Work>('org');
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
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pw, options: { data: { display_name: name.trim(), title: work === 'student' ? title.trim() || 'Student' : title.trim(), organization: work === 'independent' ? 'Independent' : org.trim(), role_kind: work === 'student' ? 'student' : undefined, city: city.trim(), country: exact ?? country.trim() }, emailRedirectTo: Platform.OS === 'web' ? window.location.origin + window.location.pathname.replace(/sign-in\/?$/, '') : Linking.createURL('/') } });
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
        <Text style={st.l}>A link to confirm {email.trim()} is on its way. Open it on this phone, then sign in here.</Text>
        <Btn label="Sign in" onPress={() => { setSent(false); setMode('in'); }} />
      </View>
    );
  }
  const ok = mode === 'in' ? email.includes('@') && pw.length >= 8 : name.trim().length > 1 && (work === 'student' || title.trim().length > 1) && (work === 'independent' || org.trim().length > 1) && city.trim().length > 1 && !!exact && email.includes('@') && pw.length >= 8 && rules;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={st.k}>Perfect Nations</Text>
      <Text style={st.h}>{mode === 'join' ? 'Join the Design Studio.' : 'Welcome back.'}</Text>
      <Text style={st.lead}>{mode === 'join' ? 'Become a Co-Designer, free: every deal of 195 nations, posts, messages and private groups. Already joined? Tap Sign in.' : 'For Co-Designers who have already joined. Not joined yet? Tap New here.'}</Text>
      <View style={st.tabs}>
        <Pressable onPress={() => setMode('join')} style={[st.tab, mode === 'join' && st.tabOn]}><Text style={[st.tabT, mode === 'join' && st.tabTOn]}>New here</Text></Pressable>
        <Pressable onPress={() => setMode('in')} style={[st.tab, mode === 'in' && st.tabOn]}><Text style={[st.tabT, mode === 'in' && st.tabTOn]}>Sign in</Text></Pressable>
      </View>
      {mode === 'join' ? (
        <>
          <TextInput value={name} onChangeText={setName} placeholder="Your full name" placeholderTextColor={C.muted} style={st.input} autoComplete="name" maxLength={80} />
          <Text style={st.asK}>Your work or study</Text>
          <View style={st.asRow}>
            {WORK.map(([k, label]) => (
              <Pressable key={k} onPress={() => setWork(k)} style={[st.as, work === k && st.asOn]} accessibilityRole="radio" accessibilityState={{ checked: work === k }}>
                <Text style={[st.asH, work === k && st.asHOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={title} onChangeText={setTitle} placeholder={work === 'student' ? 'What you study (optional)' : work === 'independent' ? 'Title, for example Economist' : 'Title, for example Director of Debt'} placeholderTextColor={C.muted} style={st.input} autoComplete="organization-title" maxLength={120} />
          {work !== 'independent' ? <TextInput value={org} onChangeText={setOrg} placeholder={work === 'student' ? 'University or school' : 'Organization'} placeholderTextColor={C.muted} style={st.input} autoComplete="organization" maxLength={120} /> : null}
          <TextInput value={city} onChangeText={setCity} placeholder="City" placeholderTextColor={C.muted} style={st.input} maxLength={80} />
          <TextInput value={country} onChangeText={setCountry} placeholder="Country" placeholderTextColor={C.muted} style={[st.input, exact ? st.okIn : null]} autoComplete="country" maxLength={80} />
          {hints.length ? (
            <View style={st.hints}>
              {hints.map((h) => <Pressable key={h} onPress={() => setCountry(h)} style={st.hint}><Text style={st.hintT}>{h}</Text></Pressable>)}
            </View>
          ) : country.trim() && !exact ? <Text style={st.small2}>Choose your country from the list as it appears.</Text> : null}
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
      <Btn label={busy ? 'One moment…' : mode === 'join' ? 'Join the Design Studio' : 'Sign in'} onPress={go} disabled={!ok || busy} />
      <Text style={st.small}>Membership is free. Your email is never shown to other Co-Designers. <Text style={st.link} onPress={() => openLegal('privacy')}>Privacy Policy</Text></Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  asK: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  asRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  as: { paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  asOn: { backgroundColor: C.earth, borderColor: C.earth },
  asH: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.earth },
  asHOn: { color: C.gold },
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
  small2: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: -4 },
  okIn: { borderColor: C.gold },
  hints: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -4 },
  hint: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: C.earth, backgroundColor: C.paper },
  hintT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
});
