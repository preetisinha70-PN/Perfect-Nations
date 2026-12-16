// Reactions on a post, as on LinkedIn: Like, Celebrate, Insightful, Support. Tap to like (or to take your reaction
// back); press and hold to choose another reaction.
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';

export const REACTIONS: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  like: { label: 'Like', icon: 'thumbs-up', color: '#1F6FA3' },
  celebrate: { label: 'Celebrate', icon: 'sparkles', color: '#7E5A0C' },
  insightful: { label: 'Insightful', icon: 'bulb', color: '#B26B00' },
  support: { label: 'Support', icon: 'heart', color: '#A23B4C' },
};
const ORDER = ['like', 'celebrate', 'insightful', 'support'];

export function ReactionSummary({ counts }: { counts: Record<string, number> }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (!total) return null;
  const top = ORDER.filter((k) => counts[k]).sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0)).slice(0, 3);
  return (
    <View style={st.sum}>
      <View style={{ flexDirection: 'row' }}>
        {top.map((k, i) => (
          <View key={k} style={[st.bub, { backgroundColor: REACTIONS[k].color, marginLeft: i ? -6 : 0, zIndex: 3 - i }]}>
            <Ionicons name={REACTIONS[k].icon} size={11} color="#fff" />
          </View>
        ))}
      </View>
      <Text style={st.sumT}>{total}</Text>
    </View>
  );
}

export function ReactButton({ mine, onChange }: { mine: string | null; onChange: (r: string | null) => void }) {
  const [pick, setPick] = useState(false);
  const r = mine ? REACTIONS[mine] : null;
  return (
    <>
      <Pressable style={st.act} onPress={() => onChange(mine ? null : 'like')} onLongPress={() => setPick(true)} delayLongPress={300} hitSlop={8}
        accessibilityLabel={r ? `${r.label}. Press and hold for other reactions` : 'Like. Press and hold for other reactions'}>
        <Ionicons name={r ? r.icon : 'thumbs-up-outline'} size={20} color={r ? r.color : C.earth} />
        <Text style={[st.actT, r ? { color: r.color } : null]}>{r ? r.label : 'Like'}</Text>
      </Pressable>
      <Modal visible={pick} transparent animationType="fade" onRequestClose={() => setPick(false)}>
        <Pressable style={st.scrim} onPress={() => setPick(false)}>
          <View style={st.picker}>
            {ORDER.map((k) => (
              <Pressable key={k} onPress={() => { setPick(false); onChange(mine === k ? null : k); }} style={[st.opt, mine === k && { backgroundColor: 'rgba(227,194,88,0.25)' }]}>
                <View style={[st.big, { backgroundColor: REACTIONS[k].color }]}><Ionicons name={REACTIONS[k].icon} size={22} color="#fff" /></View>
                <Text style={st.optT}>{REACTIONS[k].label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  sum: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bub: { width: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.paper },
  sumT: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.muted },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actT: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  scrim: { flex: 1, backgroundColor: 'rgba(8,42,48,0.35)', justifyContent: 'center', alignItems: 'center' },
  picker: { flexDirection: 'row', gap: 4, padding: 8, borderRadius: 40, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold },
  opt: { alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 24 },
  big: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  optT: { fontFamily: F.bodySemi, fontSize: 12, color: C.earth },
});
