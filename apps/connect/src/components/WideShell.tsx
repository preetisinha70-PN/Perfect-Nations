// On a laptop (a wide web window) the app has three columns, as LinkedIn, Facebook and Instagram do: a menu on the
// left, the app in the middle and people on the right. Narrower web windows get one centred column; phones are unchanged.
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { suggestPeople } from '../lib/data';
import type { Suggestion } from '../lib/data';
import { useT } from '../lib/lang';
import { Avatar, Btn } from './ui';

export function useWide() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 1080;
}

const SITE = 'https://perfectnations.com';
const open = (url: string) => Linking.openURL(url);

type Item = { icon: string; label: string; go: () => void; on?: boolean };

function LeftNav() {
  const t = useT();
  const path = usePathname();
  const { session, me } = useAuth();
  const app: Item[] = [
    { icon: 'trending-up', label: 'Deals', go: () => router.navigate('/'), on: path === '/' },
    { icon: 'albums-outline', label: 'Every deal', go: () => router.navigate('/register'), on: path === '/register' },
    ...(me?.is_admin ? [{ icon: 'lock-closed-outline', label: 'PN Pipeline', go: () => router.navigate('/pipeline'), on: path === '/pipeline' }] : []),
    { icon: 'people', label: 'Design Studio', go: () => router.navigate('/community'), on: path === '/community' },
    { icon: 'person-add-outline', label: 'Co-Designers', go: () => router.navigate('/people'), on: path === '/people' },
    { icon: 'earth', label: 'Nations', go: () => router.navigate('/nations'), on: path === '/nations' },
    { icon: 'school', label: 'Courses', go: () => router.navigate('/courses'), on: path === '/courses' || path.startsWith('/course') || path.startsWith('/lesson') },
    { icon: 'calendar', label: 'Events', go: () => router.navigate('/events'), on: path === '/events' || path.startsWith('/event') },
    { icon: 'chatbubbles', label: 'Messages', go: () => router.navigate('/messages'), on: path === '/messages' },
    { icon: 'notifications-outline', label: 'Notifications', go: () => router.navigate('/notifications'), on: path === '/notifications' },
    session
      ? { icon: 'person-circle-outline', label: 'Profile', go: () => router.navigate('/me'), on: path === '/me' }
      : { icon: 'log-in-outline', label: 'Join or sign in', go: () => router.push('/sign-in') },
  ];
  const site: Item[] = [
    { icon: 'globe-outline', label: 'perfectnations.com', go: () => open(SITE) },
    { icon: 'map-outline', label: 'Blueprints', go: () => open(`${SITE}/blueprints/`) },
    { icon: 'newspaper-outline', label: 'State of Nations', go: () => open(`${SITE}/state-of-nations/`) },
    { icon: 'shield-checkmark-outline', label: 'Community Rules', go: () => router.push('/rules') },
  ];
  const row = (i: Item) => (
    <Pressable key={i.label} onPress={i.go} style={(state) => [st.item, i.on && st.itemOn, (state as { hovered?: boolean }).hovered && !i.on ? st.itemHover : null]}>
      <Ionicons name={i.icon as never} size={22} color={i.on ? C.gold : C.ivory} />
      <Text style={[st.itemT, i.on && { color: C.gold }]}>{t(i.label)}</Text>
    </Pressable>
  );
  return (
    <ScrollView style={st.left} contentContainerStyle={{ paddingVertical: 18 }}>
      <Pressable onPress={() => router.navigate('/')} style={st.brand}>
        <Text style={st.brandT}>Perfect Nations</Text>
        <Text style={st.brandL}>{t('The deal flow of development finance')}</Text>
      </Pressable>
      {app.map(row)}
      <Btn label={t('Write a post')} onPress={() => (session ? router.push('/compose') : router.push('/sign-in'))} style={{ marginHorizontal: 12, marginTop: 14 }} />
      <Text style={st.sect}>{t('On the website')}</Text>
      {site.map(row)}
    </ScrollView>
  );
}

const AUDIENCE: [string, string, string][] = [
  ['business-outline', 'Government officials', 'Share what your nation needs to finance its own way to the BASE standards.'],
  ['briefcase-outline', 'Bankers and investors', 'Follow every deal, its terms and the people behind it.'],
  ['school-outline', 'Students', 'Learn how capital is made to do good, one real deal at a time.'],
];

function RightRail() {
  const t = useT();
  const { session } = useAuth();
  const [people, setPeople] = useState<Suggestion[] | null>(null);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const load = useCallback(() => { if (session) suggestPeople(6).then(setPeople); else setPeople(null); }, [session]);
  useEffect(() => { load(); }, [load]);
  const connect = async (id: string) => {
    if (!session) return router.push('/sign-in');
    setAsked((o) => new Set([...o, id]));
    await supabase.from('connections').insert({ requester: session.user.id, addressee: id });
  };
  return (
    <ScrollView style={st.right} contentContainerStyle={{ paddingVertical: 18, gap: 14 }}>
      {session ? (
        <View style={st.box}>
          <Text style={st.boxH}>{t('People you may know')}</Text>
          {people === null ? null : people.length ? people.map((p) => (
            <View key={p.id} style={st.person}>
              <Pressable onPress={() => router.push(`/member/${p.id}`)} style={st.personL}>
                <Avatar m={{ ...p, is_principal: !!p.is_principal }} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={st.pName} numberOfLines={2}>{p.display_name}</Text>
                  {p.headline || p.institution ? <Text style={st.pLine} numberOfLines={1}>{p.headline || p.institution}</Text> : null}
                  <Text style={st.pWhy} numberOfLines={1}>{t(p.reason)}</Text>
                </View>
              </Pressable>
              {asked.has(p.id) ? <Text style={st.sent}>{t('Asked')}</Text> : (
                <Pressable onPress={() => connect(p.id)} style={st.conn} hitSlop={6}><Text style={st.connT}>{t('Connect')}</Text></Pressable>
              )}
            </View>
          )) : <Text style={st.boxL}>{t('As Co-Designers join and follow nations, people you may know appear here.')}</Text>}
          <Pressable onPress={() => router.push('/people')} hitSlop={6} style={{ marginTop: 10 }}><Text style={st.pWhy}>{t('See all Co-Designers')} ›</Text></Pressable>
        </View>
      ) : (
        <View style={[st.box, { backgroundColor: C.earth }]}>
          <Text style={[st.boxH, { color: C.ivory }]}>{t('Meet the people behind the deals')}</Text>
          <Text style={[st.boxL, { color: 'rgba(244,236,216,0.86)' }]}>{t('Join Perfect Nations, free, to connect with officials, bankers and students in 195 nations.')}</Text>
          <Btn small label={t('Join Perfect Nations')} onPress={() => router.push('/sign-in')} style={{ alignSelf: 'flex-start', marginTop: 10 }} />
        </View>
      )}
      <View style={st.box}>
        <Text style={st.boxH}>{t('Who the Design Studio is for')}</Text>
        {AUDIENCE.map(([icon, h, l]) => (
          <View key={h} style={st.aud}>
            <Ionicons name={icon as never} size={20} color={C.goldDeep} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={st.audH}>{t(h)}</Text>
              <Text style={st.audL}>{t(l)}</Text>
            </View>
          </View>
        ))}
      </View>
      <Text style={st.foot}>Perfect Nations · perfectnations.com</Text>
    </ScrollView>
  );
}

export function WideShell({ children }: { children: React.ReactNode }) {
  const wide = useWide();
  if (Platform.OS !== 'web') return <View style={{ flex: 1 }}>{children}</View>;
  if (!wide) {
    return (
      <View style={{ flex: 1, backgroundColor: C.depth }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', overflow: 'hidden' }}>{children}</View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.depth }}>
      <View style={st.row}>
        <LeftNav />
        <View style={st.center}>{children}</View>
        <RightRail />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', width: '100%', maxWidth: 1340, alignSelf: 'center', gap: 18, paddingHorizontal: 12 },
  center: { flex: 1, maxWidth: 700, overflow: 'hidden', borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(227,194,88,0.25)' },
  left: { width: 250, flexGrow: 0 },
  brand: { paddingHorizontal: 14, paddingBottom: 16 },
  brandT: { fontFamily: F.head, fontSize: 28, color: C.gold },
  brandL: { fontFamily: F.body, fontSize: 13.5, color: 'rgba(244,236,216,0.7)', marginTop: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, minHeight: 48, borderRadius: 14 },
  itemOn: { backgroundColor: 'rgba(227,194,88,0.14)' },
  itemHover: { backgroundColor: 'rgba(244,236,216,0.07)' },
  itemT: { fontFamily: F.bodySemi, fontSize: 17, color: C.ivory },
  sect: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.6, textTransform: 'uppercase', color: C.gold, paddingHorizontal: 14, marginTop: 22, marginBottom: 4 },
  right: { width: 320, flexGrow: 0 },
  box: { backgroundColor: C.paper, borderRadius: 16, padding: 14 },
  boxH: { fontFamily: F.head, fontSize: 19, color: C.earth, marginBottom: 6 },
  boxL: { fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.muted },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderColor: C.line },
  personL: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  pName: { fontFamily: F.bodySemi, fontSize: 15, color: C.earth },
  pLine: { fontFamily: F.body, fontSize: 13, color: C.ink },
  pWhy: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  conn: { paddingHorizontal: 12, minHeight: 32, borderRadius: 16, borderWidth: 1.5, borderColor: C.earth, justifyContent: 'center' },
  connT: { fontFamily: F.head, fontSize: 13.5, letterSpacing: 0.5, color: C.earth, textTransform: 'uppercase' },
  sent: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  aud: { flexDirection: 'row', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: C.line },
  audH: { fontFamily: F.bodySemi, fontSize: 15, color: C.earth },
  audL: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.ink },
  foot: { fontFamily: F.body, fontSize: 12.5, color: 'rgba(244,236,216,0.6)', paddingHorizontal: 4 },
});
