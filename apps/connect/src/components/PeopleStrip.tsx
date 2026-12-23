// People you may know, as a row of round photos with the name underneath, like Instagram's stories row
// (her request, 19 Dec 2026). The ring is gold for Co-Designers and earth for members; the small gold +
// on each photo asks to connect, and the photo opens the member's profile.
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/lang';
import { suggestPeople } from '../lib/data';
import type { Suggestion } from '../lib/data';
import { askToConnect } from '../lib/members';
import { Avatar } from './ui';

const RING = 74;   // outer size of the ring
const EDGE = 2.5;  // ring thickness
const GAP = 3;     // paper gap between ring and photo, as on Instagram
const PHOTO = RING - 2 * (EDGE + GAP);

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
        {seeAll ? <Pressable onPress={() => router.push('/people')} hitSlop={8}><Text style={st.all}>{t('See all Co-Designers')} ›</Text></Pressable> : null}
      </View>
      {people.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 12 }}>
          {people.map((p) => {
            const sent = asked.has(p.id);
            return (
              <View key={p.id} style={st.item}>
                <View>
                  <Pressable onPress={() => router.push(`/member/${p.id}`)} accessibilityLabel={p.display_name}
                    style={[st.ring, { borderColor: p.is_principal ? C.gold : C.earth }]}>
                    <Avatar m={{ ...p, is_principal: false }} size={PHOTO} />
                  </Pressable>
                  <Pressable disabled={sent} hitSlop={8} style={[st.badge, sent && st.badgeSent]}
                    accessibilityLabel={sent ? t('Asked') : t('Connect')}
                    onPress={async () => { setAsked((o) => new Set([...o, p.id])); await askToConnect(session.user.id, p.id); }}>
                    <Ionicons name={sent ? 'checkmark' : 'add'} size={16} color={sent ? C.gold : C.earth} />
                  </Pressable>
                </View>
                <Text style={st.name} numberOfLines={1}>{p.display_name}</Text>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <Pressable onPress={() => router.push('/people')} style={st.empty}>
          <Text style={st.emptyT}>{t('Find Co-Designers by name, institution or country.')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { paddingVertical: 12, backgroundColor: C.paper, borderBottomWidth: 1, borderColor: C.line },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 14, marginBottom: 10 },
  h: { fontFamily: F.head, fontSize: 17, color: C.earth },
  all: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep },
  item: { width: RING + 10, alignItems: 'center' },
  ring: { width: RING, height: RING, borderRadius: RING / 2, borderWidth: EDGE, padding: GAP, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: 0, bottom: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: C.gold, borderWidth: 2, borderColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  badgeSent: { backgroundColor: C.earth },
  name: { fontFamily: F.bodyMed, fontSize: 12.5, lineHeight: 16, color: C.earth, marginTop: 5, textAlign: 'center', alignSelf: 'stretch' },
  empty: { marginHorizontal: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory },
  emptyT: { fontFamily: F.body, fontSize: 14.5, color: C.earth },
});
