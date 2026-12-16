// People you may know, as a row of cards to swipe: the phone's version of the laptop's right-hand column.
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/lang';
import { suggestPeople } from '../lib/data';
import type { Suggestion } from '../lib/data';
import { askToConnect } from '../lib/members';
import { Avatar } from './ui';

export function PeopleStrip({ title = 'People you may know', seeAll = true }: { title?: string; seeAll?: boolean }) {
  const t = useT();
  const { session } = useAuth();
  const [people, setPeople] = useState<Suggestion[]>([]);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  useFocusEffect(useCallback(() => { if (session) suggestPeople(12).then(setPeople); }, [session]));
  if (!session || (!seeAll && !people.length)) return null;
  return (
    <View style={st.wrap}>
      <View style={st.head}>
        <Text style={st.h}>{t(title)}</Text>
        {seeAll ? <Pressable onPress={() => router.push('/people')} hitSlop={8}><Text style={st.all}>{t('See all members')} ›</Text></Pressable> : null}
      </View>
      {people.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 12 }}>
          {people.map((p) => (
            <View key={p.id} style={st.card}>
              <Pressable onPress={() => router.push(`/member/${p.id}`)} style={{ alignItems: 'center', alignSelf: 'stretch' }}>
                <Avatar m={p} size={56} />
                <Text style={st.name} numberOfLines={2}>{p.display_name}</Text>
                <Text style={st.line} numberOfLines={2}>{p.headline || p.institution || t(p.reason)}</Text>
              </Pressable>
              {asked.has(p.id) ? <Text style={st.sent}>{t('Asked')}</Text> : (
                <Pressable style={st.btn} onPress={async () => { setAsked((o) => new Set([...o, p.id])); await askToConnect(session.user.id, p.id); }}>
                  <Text style={st.btnT}>{t('Connect')}</Text>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>
      ) : (
        <Pressable onPress={() => router.push('/people')} style={st.empty}>
          <Text style={st.emptyT}>{t('Find members by name, institution or country.')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { paddingVertical: 12, backgroundColor: C.paper, borderBottomWidth: 1, borderColor: C.line },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 8 },
  h: { fontFamily: F.head, fontSize: 17, color: C.earth },
  all: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep },
  card: { width: 142, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory, alignItems: 'center', justifyContent: 'space-between' },
  name: { fontFamily: F.head, fontSize: 15.5, lineHeight: 18, color: C.earth, marginTop: 6, textAlign: 'center', alignSelf: 'stretch' },
  line: { fontFamily: F.body, fontSize: 12.5, lineHeight: 16, color: C.muted, textAlign: 'center', marginTop: 2, minHeight: 32, alignSelf: 'stretch' },
  btn: { marginTop: 8, alignSelf: 'stretch', paddingVertical: 7, borderRadius: 18, borderWidth: 1.5, borderColor: C.earth, alignItems: 'center' },
  btnT: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.earth },
  sent: { marginTop: 8, paddingVertical: 8, fontFamily: F.bodySemi, fontSize: 13.5, color: C.muted },
  empty: { marginHorizontal: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory },
  emptyT: { fontFamily: F.body, fontSize: 14.5, color: C.earth },
});
